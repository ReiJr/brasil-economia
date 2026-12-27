"""Configuração centralizada do MBC Agentic Control Plane (sem segredos hardcoded)."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path


def _default_repo_root() -> Path:
    env_root = os.getenv("MBC_REPO_ROOT")
    if env_root:
        return Path(env_root).resolve()
    # control_plane/src/mbc_control_plane/config.py -> repo root (4 níveis acima)
    candidate = Path(__file__).resolve().parents[3]
    if (candidate / "portal_mbc").exists():
        return candidate
    return Path.cwd().resolve()


def _default_catalog_dir() -> Path:
    # control_plane/catalog
    candidate = Path(__file__).resolve().parents[2] / "catalog"
    if candidate.exists():
        return candidate
    return _default_repo_root() / "control_plane" / "catalog"


@dataclass(frozen=True)
class ControlPlaneSettings:
    """Parâmetros operacionais carregados de variáveis de ambiente / Managed Identity."""

    environment: str = field(default_factory=lambda: os.getenv("MBC_ENVIRONMENT", "dev"))
    repo_root: Path = field(default_factory=_default_repo_root)
    catalog_dir: Path = field(default_factory=_default_catalog_dir)

    portal_url: str = field(
        default_factory=lambda: os.getenv("MBC_PORTAL_URL", "https://brasilconhece.com.br")
    )
    public_mcp_url: str = field(
        default_factory=lambda: os.getenv("MBC_PUBLIC_MCP_URL", "")
    )
    private_mcp_base_url: str = field(
        default_factory=lambda: os.getenv("MBC_PRIVATE_MCP_BASE_URL", "http://127.0.0.1:8090")
    )
    github_repo: str = field(
        default_factory=lambda: os.getenv("MBC_GITHUB_REPO", "ReiJr/brasil-economia")
    )

    # Azure AI Foundry
    foundry_project_endpoint: str = field(
        default_factory=lambda: os.getenv("AZURE_AI_PROJECT_ENDPOINT", "")
    )
    model_supervisor: str = field(
        default_factory=lambda: os.getenv("AZURE_AI_MODEL_SUPERVISOR", "gpt-4.1")
    )
    model_specialist: str = field(
        default_factory=lambda: os.getenv("AZURE_AI_MODEL_SPECIALIST", "gpt-4.1-mini")
    )

    # Azure Monitor / Observability / FinOps
    azure_subscription_id: str = field(
        default_factory=lambda: os.getenv("AZURE_SUBSCRIPTION_ID", "")
    )
    azure_resource_group: str = field(
        default_factory=lambda: os.getenv("AZURE_RESOURCE_GROUP", "rg-mbc-prod")
    )
    log_analytics_workspace_id: str = field(
        default_factory=lambda: os.getenv("AZURE_LOG_ANALYTICS_WORKSPACE_ID", "")
    )
    app_insights_connection_string: str = field(
        default_factory=lambda: os.getenv("APPLICATIONINSIGHTS_CONNECTION_STRING", "")
    )
    monthly_budget_usd: float = field(
        default_factory=lambda: float(os.getenv("MBC_MONTHLY_BUDGET_USD", "50"))
    )

    # App Configuration, Storage Audit & Logic App
    app_config_endpoint: str = field(
        default_factory=lambda: os.getenv("AZURE_APPCONFIG_ENDPOINT", "")
    )
    storage_account_name: str = field(
        default_factory=lambda: os.getenv("AZURE_STORAGE_ACCOUNT_NAME", "mbcbrprodvmuizfuh")
    )
    audit_container: str = field(
        default_factory=lambda: os.getenv("AZURE_AUDIT_CONTAINER", "control-plane-audit")
    )
    logic_app_name: str = field(
        default_factory=lambda: os.getenv("AZURE_LOGIC_APP_NAME", "mbcbr-prod-scheduler-artigos")
    )
    local_audit_file: Path = field(
        default_factory=lambda: Path(
            os.getenv(
                "MBC_LOCAL_AUDIT_FILE",
                str(_default_catalog_dir().parent / ".state" / "audit_trail.jsonl"),
            )
        )
    )
    local_flags_override_file: Path = field(
        default_factory=lambda: Path(
            os.getenv(
                "MBC_LOCAL_FLAGS_FILE",
                str(_default_catalog_dir().parent / ".state" / "flags_override.json"),
            )
        )
    )

    # Limites de proteção contra loop / FinOps
    max_agent_steps: int = field(
        default_factory=lambda: int(os.getenv("MBC_MAX_AGENT_STEPS", "8"))
    )

    @property
    def is_foundry_configured(self) -> bool:
        return bool(self.foundry_project_endpoint.strip())

    @property
    def is_app_config_configured(self) -> bool:
        return bool(self.app_config_endpoint.strip())
