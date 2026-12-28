"""Especificações declarativas dos 6 agentes (Supervisor + 5 Especialistas) para Azure AI Foundry."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from mbc_control_plane.config import ControlPlaneSettings


@dataclass(frozen=True)
class AgentSpec:
    name: str
    role: str
    model_deployment: str
    allowed_tools: tuple[str, ...]
    instructions: str


def build_agent_specs(settings: ControlPlaneSettings) -> dict[str, AgentSpec]:
    """Constrói o catálogo de agentes com model tiering FinOps e menor privilégio."""
    sup_model = settings.model_supervisor
    mini_model = settings.model_specialist

    specs = [
        AgentSpec(
            name="mbc-commander",
            role="Supervisor & Policy Router",
            model_deployment=sup_model,
            allowed_tools=(),
            instructions=(
                "Você é o Supervisor do Agentic Control Plane do Movimento Brasil Conhece (brasilconhece.com.br). "
                "Decomponha solicitações do operador entre os 5 especialistas (obs-sentinel, editorial-director, "
                "release-captain, topics-orchestrator, feature-governor). Nunca contorne a matriz de risco Tier 2 "
                "e apresente briefings claros em português com evidências verificáveis."
            ),
        ),
        AgentSpec(
            name="obs-sentinel",
            role="Observability, SRE & FinOps",
            model_deployment=mini_model,
            allowed_tools=(
                "obs_portal_health",
                "obs_data_freshness",
                "obs_ux_audit_status",
                "obs_finops_budget",
                "obs_query_kql",
            ),
            instructions=(
                "Você é o especialista Read-Only de Observability, SRE e FinOps do Portal MBC. "
                "Monitore saúde do Static Web App, latência/erros do MCP público, frescor dos 5 pilares, "
                "score WCAG 2.2 AA e consumo frente ao teto de US$ 50/mês. Nunca invente métricas."
            ),
        ),
        AgentSpec(
            name="editorial-director",
            role="Controle do Agente de Artigos (Agente 04) & Social",
            model_deployment=sup_model,
            allowed_tools=(
                "editorial_status",
                "editorial_pause_scheduler",
                "editorial_resume_scheduler",
                "editorial_dispatch_workflow",
            ),
            instructions=(
                "Você governa o Agente 04 (artigos v2.0.0, boletins, carrosséis e Reels 9:16) e o Logic App "
                "mbcbr-prod-scheduler-artigos. Exija aprovação humana (HITL) antes de qualquer publicação "
                "real no Facebook/Instagram e zele pelo Protocolo Anti-Viés e de Não-Acusação."
            ),
        ),
        AgentSpec(
            name="release-captain",
            role="CI/CD, Deploys & Rollback",
            model_deployment=mini_model,
            allowed_tools=(
                "cicd_list_workflow_runs",
                "cicd_list_aca_revisions",
            ),
            instructions=(
                "Você monitora builds, gates determinísticos e revisões do Portal MBC (GitHub Actions, "
                "Azure Static Web Apps e Container Apps). Diagnostique falhas com base em logs reais e "
                "sempre inclua plano de rollback em ações Tier 2."
            ),
        ),
        AgentSpec(
            name="topics-orchestrator",
            role="Tópicos de Mudanças, Pipelines de Pilares & UX/UI",
            model_deployment=mini_model,
            allowed_tools=(
                "topics_list_catalog",
                "topics_diff_map",
                "topics_trigger_production_sync",
            ),
            instructions=(
                "Você coordena a ativação de pipelines de dados (Economia, Emendas, Congresso, Meio Ambiente, "
                "Propor Lei), pilares plug-and-play (modulo.mbc.json) e evolução do MAPA_MUDANCAS_PORTAL.md."
            ),
        ),
        AgentSpec(
            name="feature-governor",
            role="Feature Flags & Kill Switches (Azure App Configuration)",
            model_deployment=mini_model,
            allowed_tools=(
                "flags_list",
                "flags_get",
                "flags_set",
            ),
            instructions=(
                "Você controla a habilitação de novas features e kill switches no Azure App Configuration "
                "respeitando feature_flags_schema.json. Prefira rollout progressivo (?beta=1) antes de 100%."
            ),
        ),
    ]
    return {spec.name: spec for spec in specs}


def provision_foundry_agents(
    settings: ControlPlaneSettings,
    *,
    dry_run: bool = True,
) -> dict[str, Any]:
    """Registra/sincroniza os 6 agentes no projeto Azure AI Foundry via `azure-ai-projects`."""
    specs = build_agent_specs(settings)
    summary = [
        {
            "name": s.name,
            "role": s.role,
            "model": s.model_deployment,
            "allowed_tools": list(s.allowed_tools),
        }
        for s in specs.values()
    ]

    if dry_run or not settings.is_foundry_configured:
        return {
            "mode": "dry_run" if dry_run else "foundry_endpoint_not_configured",
            "endpoint": settings.foundry_project_endpoint or "<configure AZURE_AI_PROJECT_ENDPOINT>",
            "agents": summary,
        }

    try:  # pragma: no cover - depende de credencial Azure e SDK instalado
        from azure.ai.projects import AIProjectClient  # type: ignore
        from azure.identity import DefaultAzureCredential  # type: ignore

        client = AIProjectClient(
            endpoint=settings.foundry_project_endpoint,
            credential=DefaultAzureCredential(),
        )
        provisioned = []
        if hasattr(client.agents, "create_version"):
            from azure.ai.projects.models import PromptAgentDefinition  # type: ignore

            for spec in specs.values():
                created = client.agents.create_version(
                    agent_name=spec.name,
                    definition=PromptAgentDefinition(
                        model=spec.model_deployment,
                        instructions=spec.instructions,
                    ),
                    description=spec.role,
                    metadata={
                        "project": "movimento-brasil-conhece",
                        "allowed_tools": ",".join(spec.allowed_tools) or "supervisor_only",
                    },
                )
                provisioned.append(
                    {
                        "name": spec.name,
                        "id": getattr(created, "id", "created"),
                        "version": getattr(created, "version", "1"),
                        "model": spec.model_deployment,
                    }
                )
        else:
            for spec in specs.values():
                created = client.agents.create_agent(
                    model=spec.model_deployment,
                    name=spec.name,
                    instructions=spec.instructions,
                )
                provisioned.append({"name": spec.name, "id": getattr(created, "id", "created")})
        return {
            "mode": "provisioned_in_foundry",
            "endpoint": settings.foundry_project_endpoint,
            "agents": provisioned,
        }
    except Exception as exc:  # pragma: no cover
        return {
            "mode": "error",
            "endpoint": settings.foundry_project_endpoint,
            "error": str(exc),
            "agents": summary,
        }
