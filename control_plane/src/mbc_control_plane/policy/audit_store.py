"""Trilha de auditoria append-only (local JSONL + Azure Blob Storage opcional)."""

from __future__ import annotations

import hashlib
import json
import uuid
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def compute_payload_sha256(payload: dict[str, Any]) -> str:
    canonical = json.dumps(payload, sort_keys=True, ensure_ascii=False, default=str).encode("utf-8")
    return hashlib.sha256(canonical).hexdigest()


@dataclass(frozen=True)
class AuditEvent:
    event_id: str
    timestamp_utc: str
    agent_name: str
    tool_name: str
    risk_tier: str
    status: str
    payload_sha256: str
    actor_oid: str = "system"
    action_id: str = ""
    summary: str = ""
    details: dict[str, Any] = field(default_factory=dict)


class AuditLogger:
    """Registra todas as decisões e execuções em log append-only auditável."""

    def __init__(
        self,
        local_audit_file: Path,
        storage_account_name: str = "",
        audit_container: str = "control-plane-audit",
        enable_azure_blob: bool = False,
    ) -> None:
        self.local_audit_file = local_audit_file
        self.storage_account_name = storage_account_name
        self.audit_container = audit_container
        self.enable_azure_blob = enable_azure_blob

    def record(
        self,
        *,
        agent_name: str,
        tool_name: str,
        risk_tier: str,
        status: str,
        payload: dict[str, Any],
        actor_oid: str = "system",
        action_id: str = "",
        summary: str = "",
        details: dict[str, Any] | None = None,
    ) -> AuditEvent:
        event = AuditEvent(
            event_id=f"evt_{uuid.uuid4().hex[:12]}",
            timestamp_utc=_utc_now_iso(),
            agent_name=agent_name,
            tool_name=tool_name,
            risk_tier=risk_tier,
            status=status,
            payload_sha256=compute_payload_sha256(payload),
            actor_oid=actor_oid,
            action_id=action_id,
            summary=summary,
            details=details or {},
        )
        self._append_local(event)
        if self.enable_azure_blob and self.storage_account_name:
            self._upload_blob_best_effort(event)
        return event

    def list_recent(self, limit: int = 20) -> list[dict[str, Any]]:
        if not self.local_audit_file.exists():
            return []
        lines = self.local_audit_file.read_text(encoding="utf-8").splitlines()
        items = [json.loads(line) for line in lines if line.strip()]
        return list(reversed(items[-limit:]))

    def _append_local(self, event: AuditEvent) -> None:
        self.local_audit_file.parent.mkdir(parents=True, exist_ok=True)
        with self.local_audit_file.open("a", encoding="utf-8") as fp:
            fp.write(json.dumps(asdict(event), ensure_ascii=False, default=str) + "\n")

    def _upload_blob_best_effort(self, event: AuditEvent) -> None:  # pragma: no cover
        try:
            from azure.identity import DefaultAzureCredential  # type: ignore
            from azure.storage.blob import BlobServiceClient  # type: ignore

            account_url = f"https://{self.storage_account_name}.blob.core.windows.net"
            client = BlobServiceClient(account_url=account_url, credential=DefaultAzureCredential())
            day_prefix = event.timestamp_utc[:10]
            blob_name = f"{day_prefix}/{event.event_id}.json"
            blob_client = client.get_blob_client(container=self.audit_container, blob=blob_name)
            blob_client.upload_blob(
                json.dumps(asdict(event), ensure_ascii=False, indent=2, default=str),
                overwrite=False,
            )
        except Exception:
            # Em ambiente local/offline nunca quebra o fluxo principal; log local já foi persistido.
            return
