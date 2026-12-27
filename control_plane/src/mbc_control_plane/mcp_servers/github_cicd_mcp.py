"""MCP Toolbox Privado: GitHub Actions CI/CD, Editorial (Agente 04) & Tópicos."""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

from mbc_control_plane.config import ControlPlaneSettings


def _parse_topics_yaml(yaml_path: Path) -> dict[str, Any]:
    """Lê `topics.yaml` usando PyYAML quando disponível ou parser minimalista seguro."""
    text = yaml_path.read_text(encoding="utf-8")
    try:
        import yaml  # type: ignore

        return yaml.safe_load(text) or {}
    except ImportError:
        # Fallback determinístico sem dependência externa para leitura de chaves principais
        topics: dict[str, dict[str, Any]] = {}
        current: str | None = None
        for raw_line in text.splitlines():
            stripped = raw_line.strip()
            if not stripped or stripped.startswith("#"):
                continue
            if raw_line.startswith("  ") and not raw_line.startswith("    ") and stripped.endswith(":"):
                current = stripped[:-1]
                topics[current] = {}
            elif current and raw_line.startswith("    ") and ":" in stripped and not stripped.startswith("-"):
                k, v = stripped.split(":", 1)
                topics[current][k.strip()] = v.strip().strip('"').strip("'")
        return {"topics": topics}


class GitHubCicdToolbox:
    """Ferramentas de leitura e disparo controlado para GitHub Actions, Agente 04 e Tópicos."""

    def __init__(self, settings: ControlPlaneSettings) -> None:
        self.settings = settings
        self.github_token = os.getenv("GITHUB_TOKEN", "")

    def editorial_status(self) -> dict[str, Any]:
        """Inspeciona o estado atual do Agente 04, acervo e fila de pautas agendadas."""
        rel_path = self.settings.repo_root / "escritor" / "dados" / "relatorio_producao_editorial.json"
        pautas_path = self.settings.repo_root / "escritor" / "dados" / "pautas_agendadas.json"
        social_path = self.settings.repo_root / "escritor" / "dados" / "publicacoes_sociais.json"

        relatorio = json.loads(rel_path.read_text(encoding="utf-8")) if rel_path.exists() else {}
        pautas = json.loads(pautas_path.read_text(encoding="utf-8")) if pautas_path.exists() else {}
        social = json.loads(social_path.read_text(encoding="utf-8")) if social_path.exists() else {}

        lista_pautas = pautas.get("pautas", [])
        return {
            "scheduler_logic_app": self.settings.logic_app_name,
            "scheduler_cadence": "Segunda, Quarta e Sexta às 08:00 BRT",
            "ultimo_relatorio": relatorio,
            "total_pautas_agendadas": len(lista_pautas),
            "proximas_pautas": [
                {
                    "id": p.get("id"),
                    "data": p.get("data"),
                    "trilha": p.get("trilha"),
                    "titulo": p.get("titulo"),
                    "status": p.get("status"),
                }
                for p in lista_pautas[:5]
            ],
            "total_publicacoes_sociais": len(social.get("publicacoes", []))
            if isinstance(social.get("publicacoes"), list)
            else len(social),
        }

    def topics_list_catalog(self) -> dict[str, Any]:
        """Lista todos os tópicos ativáveis (pilares, séries, UX/UI) e seus SLAs."""
        yaml_path = self.settings.catalog_dir / "topics.yaml"
        parsed = _parse_topics_yaml(yaml_path)
        topics = parsed.get("topics", {})
        return {
            "catalog_path": str(yaml_path),
            "total_topics": len(topics),
            "topics": topics,
        }

    def topics_diff_map(self) -> dict[str, Any]:
        """Lê o mapa automático de mudanças UX/UI e pilares plug-and-play descobertos."""
        mapa_path = self.settings.repo_root / "portal_mbc" / "ux_ui" / "MAPA_MUDANCAS_PORTAL.md"
        saidas_dir = self.settings.repo_root / "saidas"

        plug_and_play: list[dict[str, Any]] = []
        if saidas_dir.exists():
            for manifest_path in sorted(saidas_dir.glob("*/modulo.mbc.json")):
                manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
                plug_and_play.append(
                    {
                        "id": manifest.get("id"),
                        "titulo": manifest.get("titulo"),
                        "status": manifest.get("status", "ativo"),
                        "manifest_rel": str(manifest_path.relative_to(self.settings.repo_root)),
                    }
                )

        return {
            "mapa_mudancas_exists": mapa_path.exists(),
            "mapa_mudancas_excerpt": mapa_path.read_text(encoding="utf-8")[:1500]
            if mapa_path.exists()
            else "",
            "plug_and_play_pillars": plug_and_play,
        }

    def cicd_list_workflow_runs(
        self, workflow_file: str = "deploy-mbc-azure.yml", limit: int = 5
    ) -> dict[str, Any]:
        """Lista execuções recentes de um workflow GitHub Actions."""
        if not self.github_token:
            return {
                "live": False,
                "repo": self.settings.github_repo,
                "workflow": workflow_file,
                "message": "GITHUB_TOKEN ausente (em produção vem do Key Vault via Managed Identity).",
                "runs": [],
            }

        url = (
            f"https://api.github.com/repos/{self.settings.github_repo}"
            f"/actions/workflows/{workflow_file}/runs?per_page={int(limit)}"
        )
        data = self._github_request("GET", url)
        runs = [
            {
                "id": r.get("id"),
                "status": r.get("status"),
                "conclusion": r.get("conclusion"),
                "event": r.get("event"),
                "head_sha": (r.get("head_sha") or "")[:8],
                "created_at": r.get("created_at"),
                "html_url": r.get("html_url"),
            }
            for r in data.get("workflow_runs", [])
        ]
        return {"live": True, "repo": self.settings.github_repo, "workflow": workflow_file, "runs": runs}

    def dispatch_workflow(
        self,
        *,
        workflow_file: str,
        ref: str = "main",
        inputs: dict[str, str] | None = None,
    ) -> dict[str, Any]:
        """Dispara um `workflow_dispatch` autenticado no GitHub Actions."""
        payload = {"ref": ref, "inputs": inputs or {}}
        if not self.github_token:
            return {
                "dispatched": False,
                "mode": "dry_run_no_github_token",
                "repo": self.settings.github_repo,
                "workflow": workflow_file,
                "payload": payload,
            }

        url = (
            f"https://api.github.com/repos/{self.settings.github_repo}"
            f"/actions/workflows/{workflow_file}/dispatches"
        )
        self._github_request("POST", url, body=payload)
        return {
            "dispatched": True,
            "repo": self.settings.github_repo,
            "workflow": workflow_file,
            "payload": payload,
        }

    def _github_request(
        self, method: str, url: str, body: dict[str, Any] | None = None
    ) -> dict[str, Any]:
        raw_body = json.dumps(body).encode("utf-8") if body is not None else None
        req = urllib.request.Request(
            url,
            data=raw_body,
            method=method,
            headers={
                "Accept": "application/vnd.github+json",
                "Authorization": f"Bearer {self.github_token}",
                "X-GitHub-Api-Version": "2022-11-28",
                "User-Agent": "MBC-Agentic-Control-Plane/0.1",
                "Content-Type": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                txt = resp.read().decode("utf-8").strip()
                return json.loads(txt) if txt else {"status": resp.status}
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"GitHub API HTTP {exc.code}: {detail}") from exc
