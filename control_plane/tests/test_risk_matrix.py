"""Testes determinísticos da matriz de risco (Tier 0 / Tier 1 / Tier 2 / fail-closed)."""

from __future__ import annotations

import unittest

from mbc_control_plane.policy.risk_matrix import RiskTier, classify_action


class TestRiskMatrix(unittest.TestCase):
    def test_read_only_tools_are_tier_0_and_no_hitl(self) -> None:
        for tool in (
            "obs_portal_health",
            "obs_data_freshness",
            "obs_ux_audit_status",
            "obs_query_kql",
            "editorial_status",
            "topics_list_catalog",
            "flags_list",
        ):
            res = classify_action(tool)
            self.assertEqual(res.tier, RiskTier.TIER_0_READ_ONLY)
            self.assertFalse(res.requires_hitl)

    def test_beta_ui_flag_is_tier_1_reversible(self) -> None:
        res = classify_action(
            "flags_set",
            {"flag_key": "ui.dark_mode", "enabled": True, "beta_only": True, "rollout_pct": 0},
        )
        self.assertEqual(res.tier, RiskTier.TIER_1_REVERSIBLE)
        self.assertFalse(res.requires_hitl)

    def test_production_or_pillar_flag_requires_hitl(self) -> None:
        res_prod = classify_action(
            "flags_set",
            {"flag_key": "ui.dark_mode", "enabled": True, "beta_only": False, "rollout_pct": 100},
        )
        self.assertEqual(res_prod.tier, RiskTier.TIER_2_PRODUCTION)
        self.assertTrue(res_prod.requires_hitl)

        res_pillar = classify_action(
            "flags_set",
            {"flag_key": "pillar.stf", "enabled": True, "beta_only": True, "rollout_pct": 0},
        )
        self.assertEqual(res_pillar.tier, RiskTier.TIER_2_PRODUCTION)
        self.assertTrue(res_pillar.requires_hitl)

    def test_editorial_dispatch_elevates_when_publishing_social(self) -> None:
        safe = classify_action(
            "editorial_dispatch_workflow",
            {"publicar_redes_sociais": "verificar_credenciais"},
        )
        self.assertEqual(safe.tier, RiskTier.TIER_1_REVERSIBLE)
        self.assertFalse(safe.requires_hitl)

        pub = classify_action(
            "editorial_dispatch_workflow",
            {"publicar_redes_sociais": "publicar"},
        )
        self.assertEqual(pub.tier, RiskTier.TIER_2_PRODUCTION)
        self.assertTrue(pub.requires_hitl)

    def test_unknown_tool_is_fail_closed_tier_2(self) -> None:
        res = classify_action("drop_database_unknown")
        self.assertEqual(res.tier, RiskTier.TIER_2_PRODUCTION)
        self.assertTrue(res.requires_hitl)


if __name__ == "__main__":
    unittest.main()
