"""Instrumentação OpenTelemetry para os Agentes e MCP Toolboxes do MBC.

Quando `azure-monitor-opentelemetry` e `APPLICATIONINSIGHTS_CONNECTION_STRING`
estão presentes, exporta spans GenAI diretamente para o `mbcbr-prod-appi` e
para o painel de Tracing do Azure AI Foundry. Em modo local/offline, emite logs
estruturados em JSON sem falhar.
"""

from __future__ import annotations

import json
import logging
import time
from contextlib import contextmanager
from typing import Any, Iterator

logger = logging.getLogger("mbc.control_plane.telemetry")
_CONFIGURED = False


def configure_telemetry(
    connection_string: str | None = None,
    service_name: str = "mbc-agentic-control-plane",
) -> dict[str, Any]:
    """Inicializa OpenTelemetry (Azure Monitor se configurado, fallback stdout JSON)."""
    global _CONFIGURED
    if _CONFIGURED:
        return {"status": "already_configured", "service_name": service_name}

    logging.basicConfig(
        level=logging.INFO,
        format="%(message)s",
    )

    if connection_string:
        try:
            from azure.monitor.opentelemetry import configure_azure_monitor  # type: ignore

            configure_azure_monitor(
                connection_string=connection_string,
                logger_name="mbc.control_plane",
            )
            _CONFIGURED = True
            return {
                "status": "azure_monitor_enabled",
                "service_name": service_name,
            }
        except Exception as exc:  # pragma: no cover - depende de SDK Azure instalado
            logger.warning(
                json.dumps(
                    {
                        "event": "telemetry_fallback",
                        "reason": str(exc),
                        "service_name": service_name,
                    }
                )
            )

    _CONFIGURED = True
    return {"status": "local_structured_json", "service_name": service_name}


@contextmanager
def trace_operation(
    span_name: str,
    *,
    agent_name: str = "mbc-commander",
    attributes: dict[str, Any] | None = None,
) -> Iterator[dict[str, Any]]:
    """Context manager leve que registra duração, status e atributos GenAI/Ops."""
    started = time.perf_counter()
    span_meta: dict[str, Any] = {
        "event": "control_plane_span",
        "span": span_name,
        "agent": agent_name,
        "attributes": dict(attributes or {}),
        "ok": True,
    }
    try:
        yield span_meta
    except Exception as exc:
        span_meta["ok"] = False
        span_meta["error"] = str(exc)
        raise
    finally:
        span_meta["latency_ms"] = round((time.perf_counter() - started) * 1000.0, 2)
        logger.info(json.dumps(span_meta, ensure_ascii=False, default=str))
