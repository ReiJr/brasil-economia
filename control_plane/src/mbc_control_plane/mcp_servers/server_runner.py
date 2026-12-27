"""Servidor HTTP privado dos MCP Toolboxes do Control Plane (ACA Ingress Interno).

Expõe:
  - `GET /health`
  - `GET /api/internal/flags` (snapshot normalizado das feature flags)
  - `POST /mcp` (JSON-RPC 2.0 compatível com Azure AI Foundry HostedMCPTool)

Apenas tools aprovadas pelo catálogo interno ficam registradas aqui; mutações
Tier 2 exigem invocação governada pelo `HitlGate` do Control Plane.
"""

from __future__ import annotations

import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

from mbc_control_plane.config import ControlPlaneSettings
from mbc_control_plane.mcp_servers.azure_ops_mcp import AzureOpsToolbox
from mbc_control_plane.mcp_servers.feature_flags_mcp import FeatureFlagsToolbox
from mbc_control_plane.mcp_servers.github_cicd_mcp import GitHubCicdToolbox
from mbc_control_plane.observability import configure_telemetry, trace_operation


class ControlPlaneToolRegistry:
    """Agrega os MCP toolboxes privados num despachante JSON-RPC 2.0 único."""

    def __init__(self, settings: ControlPlaneSettings) -> None:
        self.settings = settings
        self.azure_ops = AzureOpsToolbox(settings)
        self.flags = FeatureFlagsToolbox(settings)
        self.github = GitHubCicdToolbox(settings)

    def list_tools(self) -> list[dict[str, Any]]:
        return [
            {
                "name": "obs_portal_health",
                "description": "Verifica saúde dos artefatos do Portal MBC e probes HTTP opcionais.",
                "inputSchema": {
                    "type": "object",
                    "properties": {"probe_remote": {"type": "boolean", "default": False}},
                },
            },
            {
                "name": "obs_data_freshness",
                "description": "Verifica frescor dos 5 pilares, KPIs e última edição do Agente 04.",
                "inputSchema": {"type": "object", "properties": {}},
            },
            {
                "name": "obs_ux_audit_status",
                "description": "Retorna o score determinístico WCAG 2.2 AA e achados UX/UI.",
                "inputSchema": {"type": "object", "properties": {}},
            },
            {
                "name": "obs_finops_budget",
                "description": "Retorna configuração FinOps, cap de Log Analytics e roteamento de modelos.",
                "inputSchema": {"type": "object", "properties": {}},
            },
            {
                "name": "obs_query_kql",
                "description": "Executa consulta KQL read-only no mbcbr-prod-law (Log Analytics).",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "kql_query": {"type": "string"},
                        "timespan_hours": {"type": "integer", "default": 24},
                    },
                    "required": ["kql_query"],
                },
            },
            {
                "name": "editorial_status",
                "description": "Inspeciona Agente 04, cadência do Logic App e pautas agendadas.",
                "inputSchema": {"type": "object", "properties": {}},
            },
            {
                "name": "editorial_pause_scheduler",
                "description": "Pausa o Logic App agendador de artigos (kill switch reversível).",
                "inputSchema": {"type": "object", "properties": {}},
            },
            {
                "name": "editorial_resume_scheduler",
                "description": "Retoma o Logic App agendador de artigos (Tier 2 HITL).",
                "inputSchema": {"type": "object", "properties": {}},
            },
            {
                "name": "editorial_dispatch_workflow",
                "description": "Dispara workflow editorial no GitHub Actions com controle de Reels e Social.",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "coletar_congresso_ao_vivo": {"type": "string", "enum": ["true", "false"]},
                        "gerar_reels": {"type": "string", "enum": ["true", "false"]},
                        "publicar_redes_sociais": {
                            "type": "string",
                            "enum": ["false", "verificar_credenciais", "publicar"],
                        },
                    },
                },
            },
            {
                "name": "cicd_list_workflow_runs",
                "description": "Lista execuções recentes dos workflows GitHub Actions do MBC.",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "workflow_file": {"type": "string", "default": "deploy-mbc-azure.yml"},
                        "limit": {"type": "integer", "default": 5},
                    },
                },
            },
            {
                "name": "cicd_list_aca_revisions",
                "description": "Lista revisões ativas do Container App público ou privado.",
                "inputSchema": {
                    "type": "object",
                    "properties": {"app_name": {"type": "string", "default": "mbcbr-prod-mcp-api"}},
                },
            },
            {
                "name": "topics_list_catalog",
                "description": "Lista o catálogo declarativo de tópicos e pipelines ativáveis do MBC.",
                "inputSchema": {"type": "object", "properties": {}},
            },
            {
                "name": "topics_diff_map",
                "description": "Lê MAPA_MUDANCAS_PORTAL.md e pilares plug-and-play (modulo.mbc.json).",
                "inputSchema": {"type": "object", "properties": {}},
            },
            {
                "name": "topics_trigger_production_sync",
                "description": "Dispara pipeline parametrizado (run-topic-pipeline.yml) para um tópico (Tier 2 HITL).",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "topic": {"type": "string"},
                        "publish_to_main": {"type": "string", "enum": ["false", "true"]},
                    },
                    "required": ["topic"],
                },
            },
            {
                "name": "flags_list",
                "description": "Lista todas as feature flags dinâmicas e estado atual.",
                "inputSchema": {"type": "object", "properties": {}},
            },
            {
                "name": "flags_get",
                "description": "Consulta uma feature flag específica pelo nome.",
                "inputSchema": {
                    "type": "object",
                    "properties": {"flag_key": {"type": "string"}},
                    "required": ["flag_key"],
                },
            },
            {
                "name": "flags_set",
                "description": "Atualiza feature flag (beta-only = Tier 1; produção = Tier 2 HITL).",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "flag_key": {"type": "string"},
                        "enabled": {"type": "boolean"},
                        "rollout_pct": {"type": "integer", "default": 100},
                        "beta_only": {"type": "boolean", "default": False},
                    },
                    "required": ["flag_key", "enabled"],
                },
            },
        ]

    def call_tool(self, name: str, args: dict[str, Any] | None = None) -> dict[str, Any]:
        params = args or {}
        with trace_operation(f"mcp.tool.{name}", agent_name="mcp-toolbox", attributes={"args_keys": list(params.keys())}):
            if name == "obs_portal_health":
                return self.azure_ops.obs_portal_health(probe_remote=bool(params.get("probe_remote", False)))
            if name == "obs_data_freshness":
                return self.azure_ops.obs_data_freshness()
            if name == "obs_ux_audit_status":
                return self.azure_ops.obs_ux_audit_status()
            if name == "obs_finops_budget":
                return self.azure_ops.obs_finops_budget()
            if name == "obs_query_kql":
                return self.azure_ops.obs_query_kql(
                    kql_query=str(params["kql_query"]),
                    timespan_hours=int(params.get("timespan_hours", 24)),
                )
            if name == "editorial_status":
                return self.github.editorial_status()
            if name == "editorial_pause_scheduler":
                return self.azure_ops.editorial_set_scheduler_state("Disabled")
            if name == "editorial_resume_scheduler":
                return self.azure_ops.editorial_set_scheduler_state("Enabled")
            if name == "editorial_dispatch_workflow":
                return self.github.dispatch_workflow(
                    workflow_file="deploy-mbc-azure.yml",
                    inputs={
                        "coletar_congresso_ao_vivo": str(params.get("coletar_congresso_ao_vivo", "true")),
                        "gerar_reels": str(params.get("gerar_reels", "true")),
                        "publicar_redes_sociais": str(
                            params.get("publicar_redes_sociais", "verificar_credenciais")
                        ),
                    },
                )
            if name == "cicd_list_workflow_runs":
                return self.github.cicd_list_workflow_runs(
                    workflow_file=str(params.get("workflow_file", "deploy-mbc-azure.yml")),
                    limit=int(params.get("limit", 5)),
                )
            if name == "cicd_list_aca_revisions":
                return self.azure_ops.cicd_list_aca_revisions(
                    app_name=str(params.get("app_name", "mbcbr-prod-mcp-api"))
                )
            if name == "topics_list_catalog":
                return self.github.topics_list_catalog()
            if name == "topics_diff_map":
                return self.github.topics_diff_map()
            if name == "topics_trigger_production_sync":
                return self.github.dispatch_workflow(
                    workflow_file="run-topic-pipeline.yml",
                    inputs={
                        "topic": str(params["topic"]),
                        "publish_to_main": str(params.get("publish_to_main", "false")),
                    },
                )
            if name == "flags_list":
                return self.flags.flags_list()
            if name == "flags_get":
                return self.flags.flags_get(str(params["flag_key"]))
            if name == "flags_set":
                return self.flags.flags_set(
                    flag_key=str(params["flag_key"]),
                    enabled=bool(params["enabled"]),
                    rollout_pct=int(params.get("rollout_pct", 100)),
                    beta_only=bool(params.get("beta_only", False)),
                    payload=params.get("payload"),
                )
            raise KeyError(f"Ferramenta privada desconhecida: {name}")

    def handle_jsonrpc(self, payload: dict[str, Any]) -> dict[str, Any]:
        req_id = payload.get("id")
        method = payload.get("method")
        if payload.get("jsonrpc") != "2.0" or not isinstance(method, str):
            return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32600, "message": "Invalid JSON-RPC"}}
        try:
            if method == "initialize":
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "protocolVersion": "2024-11-05",
                        "capabilities": {"tools": {"listChanged": False}},
                        "serverInfo": {"name": "mbc-control-plane-mcp", "version": "0.1.0"},
                    },
                }
            if method == "tools/list":
                return {"jsonrpc": "2.0", "id": req_id, "result": {"tools": self.list_tools()}}
            if method == "tools/call":
                params = payload.get("params") or {}
                res = self.call_tool(str(params.get("name", "")), params.get("arguments") or {})
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {"content": [{"type": "text", "text": json.dumps(res, ensure_ascii=False, indent=2)}], "isError": False},
                }
            return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": f"Method not found: {method}"}}
        except Exception as exc:
            return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32603, "message": str(exc)}}


def serve() -> None:  # pragma: no cover
    settings = ControlPlaneSettings()
    configure_telemetry(settings.app_insights_connection_string, service_name="mbc-ctrl-mcp-toolbox")
    registry = ControlPlaneToolRegistry(settings)
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8090"))

    class Handler(BaseHTTPRequestHandler):
        def _send(self, status: int, body: dict[str, Any]) -> None:
            raw = json.dumps(body, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

        def do_GET(self) -> None:
            if self.path == "/health":
                self._send(200, {"status": "ok", "service": "mbc-ctrl-mcp-toolbox", "tools": len(registry.list_tools())})
                return
            if self.path == "/api/internal/flags":
                self._send(200, registry.flags.export_public_runtime_json())
                return
            self._send(404, {"error": "not_found"})

        def do_POST(self) -> None:
            if self.path != "/mcp":
                self._send(404, {"error": "not_found"})
                return
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(min(length, 1024 * 1024)).decode("utf-8")
            req = json.loads(raw or "{}")
            self._send(200, registry.handle_jsonrpc(req))

        def log_message(self, format: str, *args: Any) -> None:
            return

    server = ThreadingHTTPServer((host, port), Handler)
    print(f"MBC Private Control MCP Toolbox ouvindo em http://{host}:{port}")
    server.serve_forever()


if __name__ == "__main__":  # pragma: no cover
    serve()
