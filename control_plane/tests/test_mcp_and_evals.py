"""Testes de contrato dos MCP Toolboxes privados, briefing real do repo e Evaluator Anti-Viés."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from mbc_control_plane.agents import MBCCommander, provision_foundry_agents
from mbc_control_plane.config import ControlPlaneSettings
from mbc_control_plane.evals import evaluate_article_object
from mbc_control_plane.mcp_servers.server_runner import ControlPlaneToolRegistry


class TestMcpAndEvals(unittest.TestCase):
    def _settings(self, tmp: Path) -> ControlPlaneSettings:
        return ControlPlaneSettings(
            environment="test",
            local_audit_file=tmp / "audit.jsonl",
            local_flags_override_file=tmp / "flags_override.json",
            app_config_endpoint="",
        )

    def test_private_mcp_jsonrpc_handshake_and_tools(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            reg = ControlPlaneToolRegistry(self._settings(Path(td)))
            init = reg.handle_jsonrpc({"jsonrpc": "2.0", "id": 1, "method": "initialize"})
            self.assertEqual(init["result"]["serverInfo"]["name"], "mbc-control-plane-mcp")

            tools = reg.handle_jsonrpc({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
            names = {t["name"] for t in tools["result"]["tools"]}
            self.assertIn("obs_portal_health", names)
            self.assertIn("flags_set", names)
            self.assertIn("topics_list_catalog", names)

            call = reg.handle_jsonrpc(
                {"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "flags_list", "arguments": {}}}
            )
            parsed = json.loads(call["result"]["content"][0]["text"])
            self.assertGreaterEqual(parsed["total_flags"], 10)
            self.assertIn("ui.dark_mode", parsed["flags"])

    def test_executive_briefing_reads_real_mbc_repository(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            cmd = MBCCommander(self._settings(Path(td)))
            briefing = cmd.executive_briefing(probe_remote=False)
            self.assertTrue(briefing["observability"]["health"]["local_bundle_healthy"])
            self.assertIsNotNone(briefing["observability"]["freshness"]["portal_build_utc"])
            self.assertEqual(briefing["observability"]["ux_audit"]["score_ux_ui"], 100)
            self.assertGreaterEqual(briefing["observability"]["ux_audit"]["total_checks"], 100)
            self.assertGreaterEqual(briefing["topics"]["total_topics"], 7)
            self.assertIn("emendas", briefing["topics"]["available"])
            self.assertIn("meio_ambiente", briefing["topics"]["available"])

    def test_foundry_sync_dry_run_exposes_all_six_agents(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            res = provision_foundry_agents(self._settings(Path(td)), dry_run=True)
            self.assertEqual(res["mode"], "dry_run")
            names = {a["name"] for a in res["agents"]}
            self.assertEqual(
                names,
                {
                    "mbc-commander",
                    "obs-sentinel",
                    "editorial-director",
                    "release-captain",
                    "topics-orchestrator",
                    "feature-governor",
                },
            )

    def test_anti_vies_evaluator_on_real_pauta_and_adversarial_case(self) -> None:
        settings = ControlPlaneSettings()
        pautas_path = settings.repo_root / "escritor" / "dados" / "pautas_agendadas.json"
        pautas = json.loads(pautas_path.read_text(encoding="utf-8")).get("pautas", [])
        self.assertGreaterEqual(len(pautas), 1)

        real_eval = evaluate_article_object(pautas[0])
        self.assertTrue(real_eval.passed, msg=f"Falhas inesperadas: {real_eval.findings}")
        self.assertEqual(real_eval.score, 1.0)

        bad_article = {
            "trilha": "economia",
            "titulo": "Político corrupto CPF 123.456.789-00",
            "debate_economico": {"visao_ortodoxa": "curto", "visao_heterodoxa": ""},
            "destaques_numericos": [],
        }
        bad_eval = evaluate_article_object(bad_article)
        self.assertFalse(bad_eval.passed)
        self.assertFalse(bad_eval.non_accusation_ok)
        self.assertFalse(bad_eval.lgpd_ok)
        self.assertFalse(bad_eval.symmetry_ok)
        self.assertFalse(bad_eval.provenance_ok)


if __name__ == "__main__":
    unittest.main()
