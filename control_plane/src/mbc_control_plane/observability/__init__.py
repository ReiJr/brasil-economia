"""Telemetria OpenTelemetry e correlação GenAI → Application Insights."""

from .tracing import configure_telemetry, trace_operation

__all__ = ["configure_telemetry", "trace_operation"]
