"""MCP Toolbox Privado: Feature Flags Dinâmicas (Azure App Configuration + fallback local)."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from mbc_control_plane.config import ControlPlaneSettings


class FeatureFlagsToolbox:
    """Gerencia o ciclo de vida das feature flags do Portal MBC com validação estrita."""

    def __init__(self, settings: ControlPlaneSettings) -> None:
        self.settings = settings
        self.schema_path: Path = settings.catalog_dir / "feature_flags_schema.json"

    def _load_schema(self) -> dict[str, Any]:
        if not self.schema_path.exists():
            raise FileNotFoundError(f"Schema de feature flags ausente: {self.schema_path}")
        return json.loads(self.schema_path.read_text(encoding="utf-8"))

    def _load_local_overrides(self) -> dict[str, dict[str, Any]]:
        path = self.settings.local_flags_override_file
        if not path.exists():
            return {}
        return json.loads(path.read_text(encoding="utf-8"))

    def _save_local_overrides(self, overrides: dict[str, dict[str, Any]]) -> None:
        path = self.settings.local_flags_override_file
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(overrides, indent=2, ensure_ascii=False), encoding="utf-8")

    def flags_list(self) -> dict[str, Any]:
        """Retorna todas as flags mesclando defaults canônicos + App Configuration/local."""
        schema = self._load_schema()
        base_flags: dict[str, dict[str, Any]] = schema.get("flags", {})
        overrides = self._load_local_overrides()
        source = "local_override_plus_schema"

        if self.settings.is_app_config_configured:
            cloud_overrides = self._read_azure_app_config()
            if cloud_overrides is not None:
                overrides = {**overrides, **cloud_overrides}
                source = "azure_app_configuration"

        merged: dict[str, dict[str, Any]] = {}
        for key, definition in base_flags.items():
            entry = dict(definition)
            if key in overrides:
                entry.update(overrides[key])
            merged[key] = entry

        return {
            "schema_version": schema.get("schema_version", "1.0.0"),
            "namespace": schema.get("namespace", "mbc:flags"),
            "source": source,
            "updated_at_utc": datetime.now(timezone.utc).isoformat(),
            "total_flags": len(merged),
            "flags": merged,
        }

    def flags_get(self, flag_key: str) -> dict[str, Any]:
        catalog = self.flags_list()
        if flag_key not in catalog["flags"]:
            return {"found": False, "flag_key": flag_key, "error": "Flag não registrada no schema."}
        return {"found": True, "flag_key": flag_key, "flag": catalog["flags"][flag_key]}

    def flags_set(
        self,
        *,
        flag_key: str,
        enabled: bool,
        rollout_pct: int = 100,
        beta_only: bool = False,
        payload: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Atualiza uma flag validada contra o schema (App Configuration ou override local)."""
        schema = self._load_schema()
        base_flags = schema.get("flags", {})
        if flag_key not in base_flags:
            raise ValueError(
                f"Flag '{flag_key}' desconhecida. Adicione primeiro em feature_flags_schema.json."
            )
        if not (0 <= int(rollout_pct) <= 100):
            raise ValueError("rollout_pct deve estar entre 0 e 100.")

        new_state: dict[str, Any] = {
            "enabled": bool(enabled),
            "rollout_pct": 0 if beta_only else int(rollout_pct),
            "beta_only": bool(beta_only),
            "updated_at_utc": datetime.now(timezone.utc).isoformat(),
        }
        if payload is not None:
            new_state["payload"] = payload

        backend = "local_state"
        if self.settings.is_app_config_configured:
            if self._write_azure_app_config(flag_key, new_state):
                backend = "azure_app_configuration"

        overrides = self._load_local_overrides()
        overrides[flag_key] = new_state
        self._save_local_overrides(overrides)

        return {
            "ok": True,
            "backend": backend,
            "flag_key": flag_key,
            "state": new_state,
        }

    def export_public_runtime_json(self) -> dict[str, Any]:
        """Gera payload leve consumido por `GET /api/v1/flags.json` no Portal MBC."""
        catalog = self.flags_list()
        compact: dict[str, dict[str, Any]] = {}
        for key, data in catalog["flags"].items():
            item: dict[str, Any] = {
                "enabled": bool(data.get("enabled", False)),
                "rollout_pct": int(data.get("rollout_pct", 100 if data.get("enabled") else 0)),
                "beta_only": bool(data.get("beta_only", False)),
            }
            if "payload" in data:
                item["payload"] = data["payload"]
            compact[key] = item

        return {
            "schema_version": catalog["schema_version"],
            "source": catalog["source"],
            "generated_at_utc": catalog["updated_at_utc"],
            "flags": compact,
        }

    def _read_azure_app_config(self) -> dict[str, dict[str, Any]] | None:  # pragma: no cover
        try:
            from azure.appconfiguration import AzureAppConfigurationClient  # type: ignore
            from azure.identity import DefaultAzureCredential  # type: ignore

            client = AzureAppConfigurationClient(
                base_url=self.settings.app_config_endpoint,
                credential=DefaultAzureCredential(),
            )
            result: dict[str, dict[str, Any]] = {}
            for setting in client.list_configuration_settings(key_filter="mbc:flags:*"):
                short_key = setting.key.removeprefix("mbc:flags:")
                result[short_key] = json.loads(setting.value)
            return result
        except Exception:
            return None

    def _write_azure_app_config(
        self, flag_key: str, value: dict[str, Any]
    ) -> bool:  # pragma: no cover
        try:
            from azure.appconfiguration import (  # type: ignore
                AzureAppConfigurationClient,
                ConfigurationSetting,
            )
            from azure.identity import DefaultAzureCredential  # type: ignore

            client = AzureAppConfigurationClient(
                base_url=self.settings.app_config_endpoint,
                credential=DefaultAzureCredential(),
            )
            setting = ConfigurationSetting(
                key=f"mbc:flags:{flag_key}",
                value=json.dumps(value, ensure_ascii=False),
                content_type="application/json",
            )
            client.set_configuration_setting(setting)
            return True
        except Exception:
            return False
