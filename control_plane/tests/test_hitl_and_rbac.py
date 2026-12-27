"""Testes de RBAC por agente, fluxo HITL pause/resume e trilha de auditoria imutável."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from mbc_control_plane.agents.commander import MBCCommander, UnauthorizedToolError
from mbc_control_plane.config import ControlPlaneSettings


class TestHitlAndRbac(unittest.TestCase):
    def _make_commander(self, tmp: Path) -> MBCCommander:
        settings = ControlPlaneSettings(
            environment="test",
            local_audit_file=tmp / "audit.jsonl",
            local_flags_override_file=tmp / "flags_override.json",
            app_config_endpoint="",
        )
        return MBCCommander(settings)

    def test_obs_sentinel_cannot_mutate_flags_or_editorial(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            cmd = self._make_commander(Path(td))
            with self.assertRaises(UnauthorizedToolError):
                cmd.execute_as_agent(
                    agent_name="obs-sentinel",
                    tool_name="flags_set",
                    payload={"flag_key": "ui.dark_mode", "enabled": True},
                )
            events = cmd.audit_logger.list_recent(limit=5)
            self.assertEqual(len(events), 1)
            self.assertEqual(events[0]["status"], "denied_rbac")

    def test_tier_2_flag_pauses_and_executes_after_human_approval(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            cmd = self._make_commander(Path(td))
            first = cmd.execute_as_agent(
                agent_name="feature-governor",
                tool_name="flags_set",
                payload={"flag_key": "ui.dark_mode", "enabled": True, "rollout_pct": 100},
                impact_summary="Habilitar modo escuro para 100% do portal",
                actor_oid="user-entra-001",
            )
            self.assertEqual(first["status"], "awaiting_approval")
            action_id = first["action_id"]
            self.assertEqual(len(cmd.approval_store.list_pending()), 1)

            # Antes da aprovação, a flag ainda deve estar false
            before = cmd.execute_as_agent(
                agent_name="feature-governor",
                tool_name="flags_get",
                payload={"flag_key": "ui.dark_mode"},
            )
            self.assertFalse(before["result"]["flag"]["enabled"])

            # Aprovação humana
            resumed = cmd.resolve_approval(
                action_id=action_id,
                decision="approved",
                approver_oid="admin-entra-oid",
                comment="Testado em beta, aprovado para produção",
            )
            self.assertEqual(resumed["status"], "executed")
            self.assertTrue(resumed["result"]["ok"])

            # Depois da aprovação, flag ativa e idempotência garantida
            after = cmd.execute_as_agent(
                agent_name="feature-governor",
                tool_name="flags_get",
                payload={"flag_key": "ui.dark_mode"},
            )
            self.assertTrue(after["result"]["flag"]["enabled"])

            replay = cmd.resolve_approval(
                action_id=action_id,
                decision="approved",
                approver_oid="admin-entra-oid",
            )
            self.assertEqual(replay["status"], "already_resolved")

    def test_tier_2_rejection_does_not_execute_mutation(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            cmd = self._make_commander(Path(td))
            pending = cmd.execute_as_agent(
                agent_name="topics-orchestrator",
                tool_name="topics_trigger_production_sync",
                payload={"topic": "emendas", "publish_to_main": "true"},
            )
            self.assertEqual(pending["status"], "awaiting_approval")

            rejected = cmd.resolve_approval(
                action_id=pending["action_id"],
                decision="rejected",
                approver_oid="admin-entra-oid",
                comment="Aguardar fim do expediente",
            )
            self.assertEqual(rejected["status"], "rejected")
            self.assertEqual(len(cmd.approval_store.list_pending()), 0)


if __name__ == "__main__":
    unittest.main()
