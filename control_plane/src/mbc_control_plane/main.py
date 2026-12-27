"""Entrypoint HTTP do Hosted Agent Runtime (Azure AI Foundry / ACA Privado).

Expõe:
  - `GET /health`
  - `GET /briefing` (painel consolidado Observability + Editorial + Tópicos + Flags)
  - `GET /approvals` (ações Tier 2 pendentes de aprovação HITL)
  - `POST /invocations` e `POST /responses` (contrato compatível com Foundry Hosted Agents)
  - `POST /approvals/resume` (retomada explícita HITL com ID do aprovador Entra ID)
"""

from __future__ import annotations

import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

from mbc_control_plane.agents import MBCCommander
from mbc_control_plane.config import ControlPlaneSettings
from mbc_control_plane.observability import configure_telemetry


def create_server(
    settings: ControlPlaneSettings | None = None,
    *,
    host: str = "0.0.0.0",
    port: int = 8088,
) -> ThreadingHTTPServer:
    cfg = settings or ControlPlaneSettings()
    configure_telemetry(cfg.app_insights_connection_string, service_name="mbc-agentic-control-plane")
    commander = MBCCommander(cfg)

    class Handler(BaseHTTPRequestHandler):
        def _send(self, status: int, body: Any) -> None:
            raw = json.dumps(body, ensure_ascii=False, default=str).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

        def do_GET(self) -> None:
            if self.path == "/health":
                self._send(
                    200,
                    {
                        "status": "ok",
                        "service": "mbc-agentic-control-plane",
                        "environment": cfg.environment,
                        "foundry_configured": cfg.is_foundry_configured,
                    },
                )
                return
            if self.path == "/briefing":
                self._send(200, commander.executive_briefing(probe_remote=False))
                return
            if self.path == "/approvals":
                self._send(200, {"pending": [a.__dict__ for a in commander.approval_store.list_pending()]})
                return
            self._send(404, {"error": "not_found"})

        def do_POST(self) -> None:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(min(length, 1024 * 1024)).decode("utf-8")
            body = json.loads(raw or "{}")

            try:
                if self.path in {"/invocations", "/responses"}:
                    agent_name = str(body.get("agent", "obs-sentinel"))
                    tool_name = str(body.get("tool", "obs_portal_health"))
                    payload = body.get("arguments") or {}
                    actor_oid = self.headers.get("X-MS-CLIENT-PRINCIPAL-ID", "foundry-operator")
                    result = commander.execute_as_agent(
                        agent_name=agent_name,
                        tool_name=tool_name,
                        payload=payload,
                        impact_summary=str(body.get("impact_summary", "")),
                        actor_oid=actor_oid,
                    )
                    self._send(200, result)
                    return

                if self.path == "/approvals/resume":
                    actor_oid = self.headers.get("X-MS-CLIENT-PRINCIPAL-ID", "foundry-operator")
                    res = commander.resolve_approval(
                        action_id=str(body["action_id"]),
                        decision=str(body["decision"]),
                        approver_oid=actor_oid,
                        comment=str(body.get("comment", "")),
                    )
                    self._send(200, res)
                    return

                self._send(404, {"error": "not_found"})
            except PermissionError as exc:
                self._send(403, {"error": "forbidden_rbac", "message": str(exc)})
            except Exception as exc:
                self._send(400, {"error": "bad_request", "message": str(exc)})

        def log_message(self, format: str, *args: Any) -> None:
            return

    return ThreadingHTTPServer((host, port), Handler)


def main() -> None:  # pragma: no cover
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8088"))
    server = create_server(host=host, port=port)
    print(f"MBC Agentic Control Plane ouvindo em http://{host}:{port}")
    server.serve_forever()


if __name__ == "__main__":  # pragma: no cover
    main()
