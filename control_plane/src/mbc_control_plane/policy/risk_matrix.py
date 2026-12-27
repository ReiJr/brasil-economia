"""Matriz determinística de risco (Tier 0 / Tier 1 / Tier 2).

Regra de ouro de engenharia agentic: nunca delegar ao prompt do LLM a decisão
de se uma ferramenta mutável exige aprovação humana (HITL). Essa classificação
é aplicada deterministicamente em código antes de qualquer execução.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Any


class RiskTier(str, Enum):
    TIER_0_READ_ONLY = "tier_0_read_only"
    TIER_1_REVERSIBLE = "tier_1_reversible"
    TIER_2_PRODUCTION = "tier_2_production"


@dataclass(frozen=True)
class RiskAssessment:
    tier: RiskTier
    requires_hitl: bool
    reason: str
    rollback_hint: str


READ_ONLY_TOOLS: frozenset[str] = frozenset(
    {
        "obs_portal_health",
        "obs_data_freshness",
        "obs_ux_audit_status",
        "obs_query_kql",
        "obs_finops_budget",
        "editorial_status",
        "editorial_list_pautas",
        "editorial_dry_run_validate",
        "cicd_list_workflow_runs",
        "cicd_get_run_logs",
        "cicd_list_aca_revisions",
        "topics_list_catalog",
        "topics_diff_map",
        "flags_list",
        "flags_get",
        "mbc_public_summary",
    }
)

REVERSIBLE_TOOLS: frozenset[str] = frozenset(
    {
        "editorial_propose_pauta_pr",
        "editorial_pause_scheduler",
        "topics_open_ux_pr",
        "topics_trigger_staging_sync",
        "flags_set_beta",
        "cicd_trigger_dry_run",
    }
)

PRODUCTION_HITL_TOOLS: frozenset[str] = frozenset(
    {
        "editorial_publish_social",
        "editorial_resume_scheduler",
        "editorial_trigger_full_edition",
        "cicd_promote_production",
        "cicd_rollback_revision",
        "cicd_rollback_swa",
        "topics_trigger_production_sync",
        "topics_activate_pillar",
        "flags_set_production",
    }
)


def classify_action(tool_name: str, payload: dict[str, Any] | None = None) -> RiskAssessment:
    """Classifica deterministicamente o nível de risco de uma tool + payload."""
    args = payload or {}

    if tool_name in READ_ONLY_TOOLS:
        return RiskAssessment(
            tier=RiskTier.TIER_0_READ_ONLY,
            requires_hitl=False,
            reason="Operação estritamente de leitura/auditoria sem mutação de estado.",
            rollback_hint="Não aplicável (read-only).",
        )

    # Regras contextuais dinâmicas: payload pode elevar risco para Tier 2!
    if tool_name == "flags_set":
        rollout_pct = int(args.get("rollout_pct", 100))
        flag_key = str(args.get("flag_key", ""))
        beta_only = bool(args.get("beta_only", False))
        is_critical_namespace = flag_key.startswith(("pillar.", "ops.editorial_auto_social", "ai."))
        if beta_only and rollout_pct == 0 and not is_critical_namespace:
            return RiskAssessment(
                tier=RiskTier.TIER_1_REVERSIBLE,
                requires_hitl=False,
                reason=f"Flag '{flag_key}' restrita ao modo preview (?beta=1).",
                rollback_hint=f"flags_set(flag_key='{flag_key}', enabled=False)",
            )
        return RiskAssessment(
            tier=RiskTier.TIER_2_PRODUCTION,
            requires_hitl=True,
            reason=(
                f"Alteração de feature flag '{flag_key}' com impacto em produção "
                f"(rollout_pct={rollout_pct}%)."
            ),
            rollback_hint=f"Reverter '{flag_key}' no Azure App Configuration ao snapshot anterior.",
        )

    if tool_name == "editorial_dispatch_workflow":
        social_mode = str(args.get("publicar_redes_sociais", "verificar_credenciais"))
        if social_mode == "publicar":
            return RiskAssessment(
                tier=RiskTier.TIER_2_PRODUCTION,
                requires_hitl=True,
                reason="Publicação pública em Facebook e Instagram (Meta Graph API) exige HITL.",
                rollback_hint="Remoção manual no Meta Business Suite + ajuste em publicacoes_sociais.json.",
            )
        return RiskAssessment(
            tier=RiskTier.TIER_1_REVERSIBLE,
            requires_hitl=False,
            reason=f"Disparo editorial em modo seguro ({social_mode}), sem publicação social.",
            rollback_hint="Reverter commit automático de rascunho/artigo se necessário.",
        )

    if tool_name in REVERSIBLE_TOOLS:
        return RiskAssessment(
            tier=RiskTier.TIER_1_REVERSIBLE,
            requires_hitl=False,
            reason="Ação isolada em PR/staging ou kill switch defensivo reversível.",
            rollback_hint="Fechar PR ou reativar configuração anterior.",
        )

    if tool_name in PRODUCTION_HITL_TOOLS:
        return RiskAssessment(
            tier=RiskTier.TIER_2_PRODUCTION,
            requires_hitl=True,
            reason="Ação mutável de produção/público exige aprovação explícita (HITL).",
            rollback_hint="Executar rollback via release-captain ou restaurar revisão/snapshot anterior.",
        )

    # Fail-closed: qualquer tool desconhecida é tratada como Tier 2 HITL obrigatório!
    return RiskAssessment(
        tier=RiskTier.TIER_2_PRODUCTION,
        requires_hitl=True,
        reason=f"Ferramenta '{tool_name}' não catalogada — política fail-closed exige HITL.",
        rollback_hint="Revisão manual do operador antes de executar.",
    )
