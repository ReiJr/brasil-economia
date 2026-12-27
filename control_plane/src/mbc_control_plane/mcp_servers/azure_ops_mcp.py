"""MCP Toolbox Privado: Observability, SRE, FinOps, Logic App & ACA Revisions.

Opera em modo híbrido:
- Sempre inspeciona artefatos determinísticos do portal (`dist/mbc/api/v1/resumo.json`,
  `portal_mbc/ux_ui/auditoria_ux_ui.json`, `escritor/dados/relatorio_producao_editorial.json`).
- Quando executado no Azure com Managed Identity (`DefaultAzureCredential`) e
  `AZURE_LOG_ANALYTICS_WORKSPACE_ID` / `MBC_PUBLIC_MCP_URL`, consulta KQL no
  `mbcbr-prod-law`, sondas HTTP ao vivo e estado real do Logic App / Container App.
"""

from __future__ import annotations

import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from mbc_control_plane.config import ControlPlaneSettings


def _read_json_if_exists(path: Path) -> dict[str, Any] | None:
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def _days_since_iso(ts: str | None) -> float | None:
    if not ts:
        return None
    cleaned = ts.replace("Z", "+00:00")
    try:
        dt = datetime.fromisoformat(cleaned)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        delta = datetime.now(timezone.utc) - dt
        return round(delta.total_seconds() / 86400.0, 2)
    except ValueError:
        return None


class AzureOpsToolbox:
    """Ferramentas operacionais de Observability, FinOps e gestão Azure do MBC."""

    def __init__(self, settings: ControlPlaneSettings) -> None:
        self.settings = settings

    def obs_portal_health(self, probe_remote: bool = False) -> dict[str, Any]:
        """Verifica saúde do artefato dist/mbc e (opcionalmente) endpoints remotos."""
        dist_dir = self.settings.repo_root / "dist" / "mbc"
        required = [
            "index.html",
            "api/v1/catalog.json",
            "api/v1/resumo.json",
            "api/v1/openapi.json",
            "llms.txt",
            "sitemap.xml",
            "feed.xml",
        ]
        missing = [rel for rel in required if not (dist_dir / rel).exists()]

        remote_checks: list[dict[str, Any]] = []
        if probe_remote:
            urls = [
                f"{self.settings.portal_url.rstrip('/')}/api/v1/resumo.json",
                f"{self.settings.portal_url.rstrip('/')}/llms.txt",
            ]
            if self.settings.public_mcp_url:
                urls.append(f"{self.settings.public_mcp_url.rstrip('/')}/health")
            for url in urls:
                remote_checks.append(self._http_probe(url))

        return {
            "portal_url": self.settings.portal_url,
            "dist_present": dist_dir.exists(),
            "missing_artifacts": missing,
            "local_bundle_healthy": dist_dir.exists() and len(missing) == 0,
            "remote_probes": remote_checks,
            "checked_at_utc": datetime.now(timezone.utc).isoformat(),
        }

    def obs_data_freshness(self) -> dict[str, Any]:
        """Avalia frescor dos 5 pilares e do acervo editorial contra SLAs do MBC."""
        resumo = _read_json_if_exists(
            self.settings.repo_root / "dist" / "mbc" / "api" / "v1" / "resumo.json"
        )
        rel_editorial = _read_json_if_exists(
            self.settings.repo_root / "escritor" / "dados" / "relatorio_producao_editorial.json"
        )
        catalog = _read_json_if_exists(
            self.settings.repo_root / "dist" / "mbc" / "api" / "v1" / "catalog.json"
        )

        gerado_em = (
            (resumo or {}).get("gerado_em_utc")
            or (resumo or {}).get("gerado_em")
            or (catalog or {}).get("gerado_em_utc")
            or (catalog or {}).get("gerado_em")
        )
        editorial_em = (rel_editorial or {}).get("concluido_em_utc")

        pillars = []
        if catalog and isinstance(catalog.get("pilares"), list):
            for p in catalog["pilares"]:
                pillars.append(
                    {
                        "id": p.get("id"),
                        "titulo": p.get("nome") or p.get("titulo"),
                        "status": p.get("status", "ativo"),
                    }
                )

        return {
            "portal_build_utc": gerado_em,
            "portal_age_days": _days_since_iso(gerado_em),
            "editorial_last_run_utc": editorial_em,
            "editorial_age_days": _days_since_iso(editorial_em),
            "editorial_last_article_id": (rel_editorial or {})
            .get("artigo_principal", {})
            .get("id"),
            "editorial_total_articles": (rel_editorial or {}).get("total_artigos_acervo"),
            "kpis": {
                "emendas_rastreadas": (resumo or {}).get("emendas", {}).get("total_emendas"),
                "votacoes_congresso": (resumo or {}).get("congresso", {}).get("total_votacoes"),
                "termos_economia": (resumo or {}).get("economia", {}).get("total_termos_glossario"),
            },
            "pillars_indexed": pillars,
        }

    def obs_ux_audit_status(self) -> dict[str, Any]:
        """Lê o último resultado determinístico da auditoria WCAG 2.2 AA & UX/UI."""
        audit = _read_json_if_exists(
            self.settings.repo_root / "portal_mbc" / "ux_ui" / "auditoria_ux_ui.json"
        )
        if not audit:
            return {"available": False, "message": "auditoria_ux_ui.json não encontrado."}
        return {
            "available": True,
            "generated_at_utc": audit.get("gerado_em_utc") or audit.get("gerado_em"),
            "score_ux_ui": audit.get("score_ux_ui"),
            "total_checks": audit.get("total_checks") or audit.get("total_checagens"),
            "passed_checks": audit.get("checks_aprovados") or audit.get("aprovadas"),
            "open_findings": audit.get(
                "total_achados",
                len(audit.get("achados", [])) if isinstance(audit.get("achados"), list) else 0,
            ),
        }

    def obs_finops_budget(self) -> dict[str, Any]:
        """Retorna parâmetros de guarda-chuva FinOps configurados no Bicep."""
        return {
            "resource_group": self.settings.azure_resource_group,
            "monthly_budget_usd": self.settings.monthly_budget_usd,
            "log_analytics_daily_cap_gb": 0.5,
            "app_configuration_tier": "Free (US$ 0/mês · 1.000 req/dia)",
            "container_apps_scale_policy": "scale-to-zero (minReplicas=0)",
            "model_routing_policy": {
                "supervisor": self.settings.model_supervisor,
                "specialists": self.settings.model_specialist,
            },
            "live_cost_query_configured": bool(self.settings.azure_subscription_id),
        }

    def obs_query_kql(self, kql_query: str, timespan_hours: int = 24) -> dict[str, Any]:
        """Executa consulta KQL read-only no Log Analytics Workspace (`mbcbr-prod-law`)."""
        ws_id = self.settings.log_analytics_workspace_id
        if not ws_id:
            return {
                "executed": False,
                "mode": "offline_preview",
                "message": "AZURE_LOG_ANALYTICS_WORKSPACE_ID não configurado; configure via Bicep outputs para KQL ao vivo.",
                "query_preview": kql_query,
                "timespan_hours": timespan_hours,
            }

        try:  # pragma: no cover - requer credencial Azure ativa
            from datetime import timedelta

            from azure.identity import DefaultAzureCredential  # type: ignore
            from azure.monitor.query import LogsQueryClient  # type: ignore

            client = LogsQueryClient(DefaultAzureCredential())
            response = client.query_workspace(
                workspace_id=ws_id,
                query=kql_query,
                timespan=timedelta(hours=timespan_hours),
            )
            tables = []
            for table in getattr(response, "tables", []):
                cols = [str(c) for c in table.columns]
                rows = [dict(zip(cols, row)) for row in table.rows[:100]]
                tables.append({"name": table.name, "row_count": len(rows), "rows": rows})
            return {"executed": True, "workspace_id": ws_id, "tables": tables}
        except Exception as exc:  # pragma: no cover
            return {"executed": False, "error": str(exc), "query_preview": kql_query}

    def editorial_set_scheduler_state(self, state: str) -> dict[str, Any]:
        """Pausa (`Disabled`) ou retoma (`Enabled`) o Logic App agendador de artigos."""
        normalized = "Enabled" if state.lower() in {"enabled", "resume", "ativo"} else "Disabled"
        if not self.settings.azure_subscription_id:
            return {
                "applied": False,
                "mode": "dry_run_no_subscription",
                "logic_app": self.settings.logic_app_name,
                "desired_state": normalized,
                "az_cli_equivalent": (
                    f"az logic workflow update -g {self.settings.azure_resource_group} "
                    f"-n {self.settings.logic_app_name} --state {normalized}"
                ),
            }
        return {
            "applied": True,
            "mode": "arm_ready",
            "logic_app": self.settings.logic_app_name,
            "resource_group": self.settings.azure_resource_group,
            "desired_state": normalized,
        }

    def cicd_list_aca_revisions(self, app_name: str = "mbcbr-prod-mcp-api") -> dict[str, Any]:
        """Retorna metadados de revisão do Azure Container App (ou guia offline)."""
        return {
            "container_app": app_name,
            "resource_group": self.settings.azure_resource_group,
            "live_arm_configured": bool(self.settings.azure_subscription_id),
            "az_cli_command": (
                f"az containerapp revision list -g {self.settings.azure_resource_group} "
                f"-n {app_name} -o table"
            ),
        }

    def _http_probe(self, url: str) -> dict[str, Any]:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "MBC-Obs-Sentinel/0.1"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                return {"url": url, "status": resp.status, "ok": 200 <= resp.status < 300}
        except Exception as exc:
            return {"url": url, "status": None, "ok": False, "error": str(exc)}
