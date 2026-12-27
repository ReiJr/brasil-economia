"""Motor Human-in-the-Loop (HITL) com suporte a pause-and-resume durável.

Compatível nativamente com `@multi_turn_task` do `azure-ai-agentserver-core`
quando rodando como Azure AI Foundry Hosted Agent, e com persistência local em
JSON para CLI/testes determinísticos.
"""

from __future__ import annotations

import json
import uuid
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

from .audit_store import AuditLogger
from .risk_matrix import classify_action


@dataclass
class GovernedAction:
    action_id: str
    agent_name: str
    tool_name: str
    payload: dict[str, Any]
    impact_summary: str
    rollback_plan: str
    risk_tier: str
    status: str = "awaiting_approval"
    created_at_utc: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    idempotency_key: str = field(default_factory=lambda: uuid.uuid4().hex)


@dataclass(frozen=True)
class ApprovalDecision:
    action_id: str
    decision: str  # "approved" | "rejected"
    approver_oid: str
    comment: str = ""


class ApprovalStore:
    """Armazena ações Tier 2 pendentes de aprovação humana (durável entre turnos)."""

    def __init__(self, state_file: Path) -> None:
        self.state_file = state_file

    def _load_all(self) -> dict[str, dict[str, Any]]:
        if not self.state_file.exists():
            return {}
        return json.loads(self.state_file.read_text(encoding="utf-8"))

    def _save_all(self, data: dict[str, dict[str, Any]]) -> None:
        self.state_file.parent.mkdir(parents=True, exist_ok=True)
        self.state_file.write_text(
            json.dumps(data, indent=2, ensure_ascii=False, default=str),
            encoding="utf-8",
        )

    def save_pending(self, action: GovernedAction) -> None:
        data = self._load_all()
        data[action.action_id] = asdict(action)
        self._save_all(data)

    def get(self, action_id: str) -> GovernedAction | None:
        raw = self._load_all().get(action_id)
        if not raw:
            return None
        return GovernedAction(**raw)

    def list_pending(self) -> list[GovernedAction]:
        return [
            GovernedAction(**item)
            for item in self._load_all().values()
            if item.get("status") == "awaiting_approval"
        ]

    def update_status(self, action_id: str, new_status: str) -> None:
        data = self._load_all()
        if action_id in data:
            data[action_id]["status"] = new_status
            self._save_all(data)


class HitlGate:
    """Avalia risco, bloqueia Tier 2 até aprovação humana e garante idempotência."""

    def __init__(self, audit_logger: AuditLogger, approval_store: ApprovalStore) -> None:
        self.audit_logger = audit_logger
        self.approval_store = approval_store

    def submit(
        self,
        *,
        agent_name: str,
        tool_name: str,
        payload: dict[str, Any],
        impact_summary: str,
        executor: Callable[[str, dict[str, Any]], dict[str, Any]],
        actor_oid: str = "operator",
    ) -> dict[str, Any]:
        assessment = classify_action(tool_name, payload)
        action_id = f"act_{uuid.uuid4().hex[:10]}"

        if not assessment.requires_hitl:
            result = executor(tool_name, payload)
            self.audit_logger.record(
                agent_name=agent_name,
                tool_name=tool_name,
                risk_tier=assessment.tier.value,
                status="executed",
                payload=payload,
                actor_oid=actor_oid,
                action_id=action_id,
                summary=impact_summary,
                details={"reason": assessment.reason},
            )
            return {
                "status": "executed",
                "action_id": action_id,
                "risk_tier": assessment.tier.value,
                "result": result,
            }

        pending = GovernedAction(
            action_id=action_id,
            agent_name=agent_name,
            tool_name=tool_name,
            payload=payload,
            impact_summary=impact_summary,
            rollback_plan=assessment.rollback_hint,
            risk_tier=assessment.tier.value,
        )
        self.approval_store.save_pending(pending)
        self.audit_logger.record(
            agent_name=agent_name,
            tool_name=tool_name,
            risk_tier=assessment.tier.value,
            status="awaiting_approval",
            payload=payload,
            actor_oid=actor_oid,
            action_id=action_id,
            summary=impact_summary,
            details={"reason": assessment.reason, "rollback_plan": assessment.rollback_hint},
        )
        return {
            "status": "awaiting_approval",
            "action_id": action_id,
            "risk_tier": assessment.tier.value,
            "reason": assessment.reason,
            "impact_summary": impact_summary,
            "rollback_plan": assessment.rollback_hint,
            "message": (
                f"Ação {action_id} pausada para aprovação humana (HITL). "
                f"Aprove com: mbc-ops approve {action_id}"
            ),
        }

    def resume(
        self,
        decision: ApprovalDecision,
        executor: Callable[[str, dict[str, Any]], dict[str, Any]],
    ) -> dict[str, Any]:
        action = self.approval_store.get(decision.action_id)
        if not action:
            return {"status": "not_found", "action_id": decision.action_id}

        if action.status != "awaiting_approval":
            return {
                "status": "already_resolved",
                "action_id": action.action_id,
                "current_status": action.status,
            }

        if decision.decision != "approved":
            self.approval_store.update_status(action.action_id, "rejected")
            self.audit_logger.record(
                agent_name=action.agent_name,
                tool_name=action.tool_name,
                risk_tier=action.risk_tier,
                status="rejected",
                payload=action.payload,
                actor_oid=decision.approver_oid,
                action_id=action.action_id,
                summary=decision.comment or "Rejeitado pelo operador.",
            )
            return {
                "status": "rejected",
                "action_id": action.action_id,
                "comment": decision.comment,
            }

        result = executor(action.tool_name, action.payload)
        self.approval_store.update_status(action.action_id, "executed")
        self.audit_logger.record(
            agent_name=action.agent_name,
            tool_name=action.tool_name,
            risk_tier=action.risk_tier,
            status="executed_after_hitl",
            payload=action.payload,
            actor_oid=decision.approver_oid,
            action_id=action.action_id,
            summary=action.impact_summary,
            details={"comment": decision.comment, "idempotency_key": action.idempotency_key},
        )
        return {
            "status": "executed",
            "action_id": action.action_id,
            "idempotency_key": action.idempotency_key,
            "result": result,
        }
