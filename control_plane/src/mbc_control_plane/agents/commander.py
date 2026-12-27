"""Supervisor runtime (`mbc-commander`) com enforcement de RBAC por agente e HITL."""

from __future__ import annotations

from typing import Any

from mbc_control_plane.agents.specs import build_agent_specs
from mbc_control_plane.config import ControlPlaneSettings
from mbc_control_plane.mcp_servers.server_runner import ControlPlaneToolRegistry
from mbc_control_plane.observability import trace_operation
from mbc_control_plane.policy import ApprovalDecision, ApprovalStore, AuditLogger, HitlGate


class UnauthorizedToolError(PermissionError):
    """Disparado quando um agente tenta invocar ferramenta fora do seu escopo RBAC."""


class MBCCommander:
    """Orquestrador central que media todas as chamadas de ferramentas com policy + HITL."""

    def __init__(self, settings: ControlPlaneSettings | None = None) -> None:
        self.settings = settings or ControlPlaneSettings()
        self.specs = build_agent_specs(self.settings)
        self.registry = ControlPlaneToolRegistry(self.settings)
        self.audit_logger = AuditLogger(
            local_audit_file=self.settings.local_audit_file,
            storage_account_name=self.settings.storage_account_name,
            audit_container=self.settings.audit_container,
            enable_azure_blob=self.settings.environment == "prod",
        )
        self.approval_store = ApprovalStore(
            self.settings.local_audit_file.parent / "pending_approvals.json"
        )
        self.hitl_gate = HitlGate(self.audit_logger, self.approval_store)

    def execute_as_agent(
        self,
        *,
        agent_name: str,
        tool_name: str,
        payload: dict[str, Any] | None = None,
        impact_summary: str = "",
        actor_oid: str = "operator",
    ) -> dict[str, Any]:
        """Executa uma tool validando RBAC do especialista + matriz de risco + HITL."""
        spec = self.specs.get(agent_name)
        if not spec:
            raise ValueError(f"Agente desconhecido: {agent_name}")

        if tool_name not in spec.allowed_tools:
            self.audit_logger.record(
                agent_name=agent_name,
                tool_name=tool_name,
                risk_tier="policy_violation",
                status="denied_rbac",
                payload=payload or {},
                actor_oid=actor_oid,
                summary=f"Agente '{agent_name}' sem permissão para '{tool_name}'.",
            )
            raise UnauthorizedToolError(
                f"Agente '{agent_name}' não tem permissão RBAC para invocar '{tool_name}'."
            )

        with trace_operation(
            f"commander.delegate.{tool_name}",
            agent_name=agent_name,
            attributes={"actor_oid": actor_oid},
        ):
            return self.hitl_gate.submit(
                agent_name=agent_name,
                tool_name=tool_name,
                payload=payload or {},
                impact_summary=impact_summary or f"{agent_name} -> {tool_name}",
                executor=self.registry.call_tool,
                actor_oid=actor_oid,
            )

    def resolve_approval(
        self,
        *,
        action_id: str,
        decision: str,
        approver_oid: str = "operator",
        comment: str = "",
    ) -> dict[str, Any]:
        """Retoma uma ação Tier 2 pausada após decisão humana (approved / rejected)."""
        with trace_operation(
            "commander.hitl.resume",
            agent_name="mbc-commander",
            attributes={"action_id": action_id, "decision": decision},
        ):
            return self.hitl_gate.resume(
                ApprovalDecision(
                    action_id=action_id,
                    decision=decision,
                    approver_oid=approver_oid,
                    comment=comment,
                ),
                executor=self.registry.call_tool,
            )

    def executive_briefing(self, *, probe_remote: bool = False) -> dict[str, Any]:
        """Consolida painel completo (Observability + Editorial + Tópicos + Flags + HITL)."""
        with trace_operation("commander.executive_briefing", agent_name="mbc-commander"):
            health = self.execute_as_agent(
                agent_name="obs-sentinel",
                tool_name="obs_portal_health",
                payload={"probe_remote": probe_remote},
                impact_summary="Checagem de saúde do Portal MBC",
            )["result"]
            freshness = self.execute_as_agent(
                agent_name="obs-sentinel",
                tool_name="obs_data_freshness",
                impact_summary="Checagem de frescor dos 5 pilares",
            )["result"]
            ux_audit = self.execute_as_agent(
                agent_name="obs-sentinel",
                tool_name="obs_ux_audit_status",
                impact_summary="Checagem de score WCAG 2.2 AA",
            )["result"]
            finops = self.execute_as_agent(
                agent_name="obs-sentinel",
                tool_name="obs_finops_budget",
                impact_summary="Checagem de política FinOps",
            )["result"]
            editorial = self.execute_as_agent(
                agent_name="editorial-director",
                tool_name="editorial_status",
                impact_summary="Status do Agente 04 e fila editorial",
            )["result"]
            topics = self.execute_as_agent(
                agent_name="topics-orchestrator",
                tool_name="topics_list_catalog",
                impact_summary="Catálogo de tópicos ativáveis",
            )["result"]
            flags = self.execute_as_agent(
                agent_name="feature-governor",
                tool_name="flags_list",
                impact_summary="Estado atual das feature flags",
            )["result"]

            return {
                "control_plane": {
                    "environment": self.settings.environment,
                    "foundry_configured": self.settings.is_foundry_configured,
                    "app_config_configured": self.settings.is_app_config_configured,
                    "pending_approvals": len(self.approval_store.list_pending()),
                },
                "observability": {
                    "health": health,
                    "freshness": freshness,
                    "ux_audit": ux_audit,
                    "finops": finops,
                },
                "editorial": {
                    "scheduler": editorial.get("scheduler_cadence"),
                    "total_pautas_agendadas": editorial.get("total_pautas_agendadas"),
                    "ultimo_artigo": editorial.get("ultimo_relatorio", {}).get("artigo_principal"),
                },
                "topics": {
                    "total_topics": topics.get("total_topics"),
                    "available": sorted(topics.get("topics", {}).keys()),
                },
                "feature_flags": {
                    "source": flags.get("source"),
                    "total_flags": flags.get("total_flags"),
                    "enabled_flags": sorted(
                        k for k, v in flags.get("flags", {}).items() if v.get("enabled")
                    ),
                },
            }
