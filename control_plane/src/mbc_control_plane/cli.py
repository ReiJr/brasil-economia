"""CLI operacional `mbc-ops` — interface rápida de terminal para o Control Plane MBC."""

from __future__ import annotations

import argparse
import json
import sys
from typing import Sequence

from mbc_control_plane.agents import MBCCommander, provision_foundry_agents
from mbc_control_plane.config import ControlPlaneSettings
from mbc_control_plane.observability import configure_telemetry


def _print_json(data: object) -> None:
    print(json.dumps(data, indent=2, ensure_ascii=False, default=str))


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="mbc-ops",
        description="Movimento Brasil Conhece — CLI do Agentic Control Plane (Azure AI Foundry)",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_status = sub.add_parser("status", help="Briefing executivo (Observability, Editorial, Tópicos, Flags)")
    p_status.add_argument("--probe-remote", action="store_true", help="Faz probes HTTP ao vivo no portal")

    p_ed = sub.add_parser("editorial", help="Controla o Agente 04 (Artigos, Reels e Logic App)")
    ed_sub = p_ed.add_subparsers(dest="ed_cmd", required=True)
    ed_sub.add_parser("status", help="Status da última edição e fila de pautas")
    ed_sub.add_parser("pause", help="Pausa o Logic App agendador (Tier 1 reversível)")
    ed_sub.add_parser("resume", help="Retoma o Logic App agendador (Tier 2 HITL)")
    p_ed_disp = ed_sub.add_parser("dispatch", help="Dispara workflow editorial")
    p_ed_disp.add_argument("--congresso", choices=["true", "false"], default="true")
    p_ed_disp.add_argument("--reels", choices=["true", "false"], default="true")
    p_ed_disp.add_argument(
        "--social",
        choices=["false", "verificar_credenciais", "publicar"],
        default="verificar_credenciais",
    )

    p_topics = sub.add_parser("topics", help="Gerencia tópicos de mudança e pilares plug-and-play")
    tp_sub = p_topics.add_subparsers(dest="tp_cmd", required=True)
    tp_sub.add_parser("list", help="Lista catálogo de tópicos e SLAs")
    tp_sub.add_parser("map", help="Mostra MAPA_MUDANCAS_PORTAL.md e pilares plug-and-play")
    p_tp_trig = tp_sub.add_parser("trigger", help="Dispara pipeline de um tópico (Tier 2 HITL)")
    p_tp_trig.add_argument("topic", help="Nome do tópico (ex.: emendas, meio_ambiente, pl_participativa)")
    p_tp_trig.add_argument("--publish-to-main", choices=["false", "true"], default="false")

    p_flags = sub.add_parser("flags", help="Habilita/desabilita Feature Flags dinâmicas")
    fl_sub = p_flags.add_subparsers(dest="fl_cmd", required=True)
    fl_sub.add_parser("list", help="Lista todas as flags e estado atual")
    p_fl_get = fl_sub.add_parser("get", help="Consulta uma flag específica")
    p_fl_get.add_argument("flag_key")
    p_fl_set = fl_sub.add_parser("set", help="Altera estado de uma flag (beta=Tier 1, prod=Tier 2 HITL)")
    p_fl_set.add_argument("flag_key")
    grp = p_fl_set.add_mutually_exclusive_group(required=True)
    grp.add_argument("--enabled", action="store_true")
    grp.add_argument("--disabled", action="store_true")
    p_fl_set.add_argument("--beta-only", action="store_true")
    p_fl_set.add_argument("--rollout-pct", type=int, default=100)

    p_app = sub.add_parser("approvals", help="Gerencia aprovações Human-in-the-Loop (Tier 2)")
    ap_sub = p_app.add_subparsers(dest="ap_cmd", required=True)
    ap_sub.add_parser("list", help="Lista ações Tier 2 aguardando aprovação")
    p_ap_ok = ap_sub.add_parser("approve", help="Aprova e executa uma ação Tier 2")
    p_ap_ok.add_argument("action_id")
    p_ap_ok.add_argument("--comment", default="Aprovado via mbc-ops CLI")
    p_ap_no = ap_sub.add_parser("reject", help="Rejeita uma ação Tier 2")
    p_ap_no.add_argument("action_id")
    p_ap_no.add_argument("--comment", default="Rejeitado via mbc-ops CLI")

    p_audit = sub.add_parser("audit", help="Consulta trilha de auditoria imutável")
    p_audit.add_argument("--limit", type=int, default=15)

    p_foundry = sub.add_parser("foundry-sync", help="Provisiona/valida agentes no Azure AI Foundry")
    p_foundry.add_argument("--apply", action="store_true", help="Aplica de fato no Foundry (sem flag = dry-run)")

    return parser


def main(argv: Sequence[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    settings = ControlPlaneSettings()
    configure_telemetry(settings.app_insights_connection_string)
    commander = MBCCommander(settings)

    if args.command == "status":
        _print_json(commander.executive_briefing(probe_remote=args.probe_remote))
        return 0

    if args.command == "editorial":
        if args.ed_cmd == "status":
            _print_json(commander.execute_as_agent(agent_name="editorial-director", tool_name="editorial_status"))
        elif args.ed_cmd == "pause":
            _print_json(
                commander.execute_as_agent(
                    agent_name="editorial-director",
                    tool_name="editorial_pause_scheduler",
                    impact_summary="Pausar Logic App agendador de artigos",
                )
            )
        elif args.ed_cmd == "resume":
            _print_json(
                commander.execute_as_agent(
                    agent_name="editorial-director",
                    tool_name="editorial_resume_scheduler",
                    impact_summary="Retomar Logic App agendador de artigos",
                )
            )
        elif args.ed_cmd == "dispatch":
            _print_json(
                commander.execute_as_agent(
                    agent_name="editorial-director",
                    tool_name="editorial_dispatch_workflow",
                    payload={
                        "coletar_congresso_ao_vivo": args.congresso,
                        "gerar_reels": args.reels,
                        "publicar_redes_sociais": args.social,
                    },
                    impact_summary=f"Disparar edição Agente 04 (social={args.social}, reels={args.reels})",
                )
            )
        return 0

    if args.command == "topics":
        if args.tp_cmd == "list":
            _print_json(commander.execute_as_agent(agent_name="topics-orchestrator", tool_name="topics_list_catalog"))
        elif args.tp_cmd == "map":
            _print_json(commander.execute_as_agent(agent_name="topics-orchestrator", tool_name="topics_diff_map"))
        elif args.tp_cmd == "trigger":
            _print_json(
                commander.execute_as_agent(
                    agent_name="topics-orchestrator",
                    tool_name="topics_trigger_production_sync",
                    payload={"topic": args.topic, "publish_to_main": args.publish_to_main},
                    impact_summary=f"Disparar pipeline do tópico '{args.topic}'",
                )
            )
        return 0

    if args.command == "flags":
        if args.fl_cmd == "list":
            _print_json(commander.execute_as_agent(agent_name="feature-governor", tool_name="flags_list"))
        elif args.fl_cmd == "get":
            _print_json(
                commander.execute_as_agent(
                    agent_name="feature-governor",
                    tool_name="flags_get",
                    payload={"flag_key": args.flag_key},
                )
            )
        elif args.fl_cmd == "set":
            enabled = bool(args.enabled)
            rollout_pct = 0 if args.beta_only else args.rollout_pct
            _print_json(
                commander.execute_as_agent(
                    agent_name="feature-governor",
                    tool_name="flags_set",
                    payload={
                        "flag_key": args.flag_key,
                        "enabled": enabled,
                        "beta_only": bool(args.beta_only),
                        "rollout_pct": rollout_pct,
                    },
                    impact_summary=f"Alterar flag '{args.flag_key}' -> enabled={enabled} (rollout={rollout_pct}%)",
                )
            )
        return 0

    if args.command == "approvals":
        if args.ap_cmd == "list":
            _print_json([a.__dict__ for a in commander.approval_store.list_pending()])
        elif args.ap_cmd == "approve":
            _print_json(
                commander.resolve_approval(
                    action_id=args.action_id,
                    decision="approved",
                    comment=args.comment,
                )
            )
        elif args.ap_cmd == "reject":
            _print_json(
                commander.resolve_approval(
                    action_id=args.action_id,
                    decision="rejected",
                    comment=args.comment,
                )
            )
        return 0

    if args.command == "audit":
        _print_json(commander.audit_logger.list_recent(limit=args.limit))
        return 0

    if args.command == "foundry-sync":
        _print_json(provision_foundry_agents(settings, dry_run=not args.apply))
        return 0

    return 1


if __name__ == "__main__":
    sys.exit(main())
