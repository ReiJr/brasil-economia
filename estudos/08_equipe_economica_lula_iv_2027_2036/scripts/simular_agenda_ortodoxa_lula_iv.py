# -*- coding: utf-8 -*-
"""
Estudo 08 — Agenda Liberal-Ortodoxa (Estilo Samuel Pessoa) e Equipe Economica
Plural de Lula IV (2027-2036): Simulacao Dual (SFC vs. NK), Decomposicao de
Pilares e Analise de Sensibilidade Monte Carlo (1.000 sorteios).

100% offline e reproduzivel (SEED = 202508).
Implementa o MESMO motor estrutural dual `simulateSingleModel()` da v6 do
Simulador Web (`saidas/simulador_web/app.js`), garantindo 100% de identidade
numerica entre este estudo e o simulador interativo.
"""

import json
import math
import time
from pathlib import Path

import numpy as np
import pandas as pd

SEED = 202508
RNG = np.random.default_rng(SEED)

BASE_DIR = Path(r"c:\Users\reina\brasil_economia")
ESTUDO_DIR = BASE_DIR / "estudos" / "08_equipe_economica_lula_iv_2027_2036"
RES_DIR = ESTUDO_DIR / "resultados"
RES_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# BASELINE REAL DE FIM DE 2026 & PARAMETROS CANONICOS (IDENTICOS A v6 DO SIMULADOR)
# =============================================================================

BASELINE_2026 = {
    "ano_base": 2026,
    "dbgg_2025": 78.64,
    "dbgg0": 83.70,          # out/2026 BCB 13762
    "fbkf0": 16.68,          # 2025 fechado (16,22% no 3T26 4T)
    "ind_va0": 13.81,        # 2025 fechado (13,58% no 3T26 4T)
    "juro_real0": 9.18,      # out/2026 ex-post 12m
    "ipca0": 4.63,           # out/2026 (4,82% nov/2026)
    "selic0": 13.75,         # dez/2026
    "primario0": -0.27,      # RTN 12m out/2026
    "juros_nominais0": 8.99, # BCB 12m out/2026
    "spread0": 20.88,        # media 2025-26 BCB
    "inadimplencia0": 5.10,  # out/2026 BCB
    "custeio_adm0_pct": 0.55,
    "gnd4_0_pct": 0.55,
}

SCHOOL_DEFAULTS = {
    "SFC": {
        "phi_d": 0.03,
        "lambda_infra": 0.14,
        "k_mult": 1.45,
        "phi_prim": 0.05,
        "phi_pi": 0.45,
        "kappa_pi": 0.13,
        "eta_y_r": 0.16,
        "eta_r_fbkf": 0.18,
        "crowding_in": 0.45,
        "histerese": 0.16,
        "el_fx_ind": 0.13,
        "el_fx_y": 0.07,
        "el_fx_pi": 0.05,
        "r_star_base": 5.4,
        "cred_max": 0.45,
    },
    "NK": {
        "phi_d": 0.16,
        "lambda_infra": 0.08,
        "k_mult": 0.80,
        "phi_prim": 0.38,
        "phi_pi": 1.65,
        "kappa_pi": 0.25,
        "eta_y_r": 0.30,
        "eta_r_fbkf": 0.32,
        "crowding_in": 0.16,
        "histerese": 0.04,
        "el_fx_ind": 0.07,
        "el_fx_y": 0.03,
        "el_fx_pi": 0.11,
        "r_star_base": 5.6,
        "cred_max": 1.55,
    },
}

CENARIOS = [
    {
        "id": "L0_Inercia",
        "nome": "L0: Inercia (LC 200 sem reformas)",
        "descricao": "Piloto automatico sob o Arcabouco atual sem entrega da EC 143, sem reforma microeconomica e sem reducao de spread.",
        "inputs": {"aperto": 0, "gnd4": 0.55, "ptf": 0.00, "spread": 0.0, "cambio": 0},
    },
    {
        "id": "L1_Ortodoxa_Pessoa",
        "nome": "L1: Agenda Liberal-Ortodoxa Pura (Estilo Samuel Pessoa)",
        "descricao": "Entrega fiscal plena (corte de subsidios/renuncias e revisao de obrigatorias), GND 4 federal enxuto (PPPs/concessoes), forte agenda de PTF (Reforma Tributaria + abertura), queda de spread e cambio livre.",
        "inputs": {"aperto": 100, "gnd4": 0.60, "ptf": 0.70, "spread": -4.5, "cambio": 0},
    },
    {
        "id": "L2_Ortodoxa_Travada",
        "nome": "L2: Teste de Estresse — Ortodoxa Travada no Congresso",
        "descricao": "Congresso barra reformas microeconomicas e parte do corte de renuncias, restando aperto fiscal incompleto (65%), GND 4 comprimido (0,48%) e ganho minimo de PTF (0,10 p.p.).",
        "inputs": {"aperto": 65, "gnd4": 0.48, "ptf": 0.10, "spread": -1.0, "cambio": 0},
    },
    {
        "id": "L3_Plural_Lula_IV",
        "nome": "L3: Equipe Plural Lula IV em Convergencia",
        "descricao": "Trabuco + Salto + Santoro + Pessoa + Laura Carvalho + Barreirinhas: disciplina fiscal (95%) + PTF/Tributaria (0,65) + Fundo Estruturante/Transicao Verde (GND 4 = 1,05%) + queda de spread (-5,5 p.p.) + leve competitividade cambial (+2%).",
        "inputs": {"aperto": 95, "gnd4": 1.05, "ptf": 0.65, "spread": -5.5, "cambio": 2},
    },
]

PILARES_DECOMP = [
    ("L0_Base_Inercia", "L0: Inercia (Baseline)", {"aperto": 0, "gnd4": 0.55, "ptf": 0.00, "spread": 0.0, "cambio": 0}),
    ("P1_Fiscal_Credibilidade", "+ Pilar 1: Fiscal & Credibilidade (EC 143 + GND 4=0,60%)", {"aperto": 100, "gnd4": 0.60, "ptf": 0.00, "spread": 0.0, "cambio": 0}),
    ("P2_Mais_PTF_Tributaria", "+ Pilar 2: Produtividade / Tributaria (+0,70 p.p. PTF)", {"aperto": 100, "gnd4": 0.60, "ptf": 0.70, "spread": 0.0, "cambio": 0}),
    ("P3_Mais_Spread_L1_Completo", "+ Pilar 3: Credito / Spread (-4,5 p.p.) = L1 Completo", {"aperto": 100, "gnd4": 0.60, "ptf": 0.70, "spread": -4.5, "cambio": 0}),
    ("P4_Convergencia_Plural_L3", "Diferencial Plural L3 (GND 4=1,05%, Spread -5,5, Cambio +2%)", {"aperto": 95, "gnd4": 1.05, "ptf": 0.65, "spread": -5.5, "cambio": 2}),
]


def clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, float(v)))


def simulate_single_model(inputs: dict, school_key: str, custom_params: dict | None = None, b: dict = BASELINE_2026) -> dict:
    """
    Replica EXATAMENTE `simulateSingleModel()` de `saidas/simulador_web/app.js` (v6),
    garantindo identidade numerica 100% entre o Estudo 08 e o Simulador Web.
    """
    p = dict(SCHOOL_DEFAULTS[school_key])
    ptf_eff = 1.0
    if custom_params:
        for k in ("phi_d", "lambda_infra", "k_mult"):
            if custom_params.get(k) is not None:
                p[k] = float(custom_params[k])
        if custom_params.get("ptf_eff") is not None:
            ptf_eff = float(custom_params["ptf_eff"])

    a = clamp(inputs["aperto"] / 100.0, 0.0, 1.0)
    gnd4_target = clamp(inputs["gnd4"], 0.40, 1.80)
    ptf_target = clamp(inputs["ptf"] * ptf_eff, 0.0, 1.50)
    spread_target = clamp(inputs["spread"], -8.0, 0.0)
    cambio_target = clamp(inputs["cambio"], -5.0, 15.0)
    ec143_ativo = inputs["aperto"] >= 25

    Y = 100.0
    Y_trend = 100.0
    d = float(b["dbgg0"])
    d_prev = float(b["dbgg_2025"])
    r = float(b["juro_real0"])
    pi = float(b["ipca0"])
    fbkf = float(b["fbkf0"])
    ind = float(b["ind_va0"])
    renda40 = 100.0
    custeio = float(b["custeio_adm0_pct"])
    hiato = 0.0
    s_prev = -0.27
    gnd4_prev = float(b["gnd4_0_pct"])
    cambio_prev = 0.0

    anos_gatilho_ativo = 0
    ano_desligou_gatilho = None
    min_custeio = custeio

    series = [
        {
            "ano": 2026,
            "Y": 100.0,
            "g": 2.01,
            "dbgg": round(d, 2),
            "r": round(r, 2),
            "pi": round(pi, 2),
            "primario": -0.27,
            "fbkf": round(fbkf, 2),
            "ind": round(ind, 2),
            "gnd4": round(gnd4_prev, 2),
            "custeio": round(custeio, 2),
            "renda40": 100.0,
            "gatilho": bool(ec143_ativo),
        }
    ]

    for step in range(1, 11):
        ano = 2026 + step
        ramp3 = min(1.0, step / 3.0)
        ramp4 = min(1.0, step / 4.0)
        ramp5 = min(1.0, step / 5.0)

        gatilho = bool(ec143_ativo and d > d_prev + 0.02)
        if gatilho:
            anos_gatilho_ativo += 1
        elif ec143_ativo and ano_desligou_gatilho is None:
            ano_desligou_gatilho = ano

        gnd4_t = b["gnd4_0_pct"] + (gnd4_target - b["gnd4_0_pct"]) * ramp3
        spread_t = spread_target * ramp4
        cambio_t = cambio_target * ramp3
        d_cambio = cambio_t - cambio_prev

        if ec143_ativo:
            if gatilho:
                alvo_custeio = 0.33 if a < 0.70 else 0.35
                custeio = custeio + 0.55 * (alvo_custeio - custeio)
            else:
                custeio = min(0.54, custeio + 0.055)
        elif gnd4_target >= 0.80:
            custeio = b["custeio_adm0_pct"] + 0.04 * ramp3 * min(1.0, gnd4_target - 0.55)
        else:
            custeio = max(0.53, b["custeio_adm0_pct"] - 0.002 * step)
        if custeio < min_custeio:
            min_custeio = custeio

        base_prim_drift = -0.30 - 0.02 * step
        effort_direto = ramp4 * 1.85 * (a ** 1.48)
        fator_custo_gnd4 = 0.75 if a >= 0.75 else 0.95
        custo_obras = fator_custo_gnd4 * (gnd4_t - b["gnd4_0_pct"])
        y_ratio_pct = ((Y / Y_trend) - 1.0) * 100.0
        auto_rev = clamp(0.28 * y_ratio_pct * 0.25, -1.2, 1.6)
        s_t = clamp(base_prim_drift + effort_direto - custo_obras + auto_rev, -3.5, 4.2)

        dd_from_26 = clamp(d - b["dbgg0"], -20.0, 40.0)
        eff_phi_d = p["phi_d"] * 0.65 if school_key == "NK" else p["phi_d"]
        cred_strength = (min(1.0, (a - 0.55) / 0.45) * ramp3) if a >= 0.70 else (0.25 * a * ramp3)
        ptf_eff_mult = (
            1.0
            if school_key == "NK"
            else clamp(0.42 + 0.70 * (gnd4_t - b["gnd4_0_pct"]) - 0.12 * a + 0.015 * max(0.0, cambio_t), 0.30, 1.05)
        )
        cred_r_cut = (2.25 if school_key == "NK" else 0.30) * cred_strength
        prim_bonus = (0.55 if school_key == "NK" else 0.07) * max(0.0, s_t + 0.27)
        ptf_bonus = (0.45 if school_key == "NK" else 0.65 * ptf_eff_mult) * ptf_target * ramp4
        spread_r_bonus = (
            0.14
            if school_key == "NK"
            else (0.06 + 0.14 * min(1.0, max(0.0, (gnd4_t - 0.55) / 0.65)))
        ) * (-spread_t)
        r_star_0 = 6.0 if school_key == "NK" else 5.6
        r_star = clamp(
            r_star_0 + eff_phi_d * dd_from_26 - cred_r_cut - prim_bonus - ptf_bonus - spread_r_bonus,
            2.0,
            12.0,
        )

        fx_pressao_r = (0.08 if school_key == "NK" else 0.025) * max(0.0, d_cambio)
        r_target = clamp(r_star + p["phi_pi"] * (pi - 3.0) + fx_pressao_r, 1.8, 13.5)
        r = clamp(0.45 * r + 0.55 * r_target, 1.8, 13.5)

        gnd4_pot = p["lambda_infra"] * (gnd4_t - b["gnd4_0_pct"]) * 2.0
        spread_pot = (-spread_t) * (
            0.042 if school_key == "NK" else (0.026 + 0.022 * min(1.0, max(0.0, gnd4_t - 0.55)))
        )
        if school_key == "NK":
            asfixia_drag = (
                (0.24 + (0.10 if gnd4_t < 0.50 else 0.0))
                if (custeio < 0.49 and a < 0.75)
                else (0.06 if custeio < 0.45 else 0.0)
            )
        else:
            asfixia_drag = (
                (0.28 + (0.12 if gnd4_t < 0.50 else 0.0))
                if (custeio < 0.49 and a < 0.75)
                else ((0.22 if gnd4_t < 0.80 else 0.08) if custeio < 0.45 else 0.0)
            )
        hist_drag = p["histerese"] * max(0.0, -hiato)
        g_pot = clamp(
            1.95 + ptf_target * ptf_eff_mult * ramp5 + gnd4_pot + spread_pot - asfixia_drag - hist_drag,
            0.5,
            4.6,
        )

        d_gnd4 = gnd4_t - gnd4_prev
        d_prim_nao_obra = (s_t - s_prev) + fator_custo_gnd4 * d_gnd4
        auster_level_drag = (
            0.18 * max(0.0, s_t - 0.30) * max(0.0, 1.0 - (gnd4_t - 0.55) * 1.4)
            if school_key == "SFC"
            else 0.0
        )
        impulso_fiscal = p["k_mult"] * (1.15 * d_gnd4 - 0.62 * d_prim_nao_obra) - auster_level_drag

        r_gap = r - 6.0
        hiato_novo = clamp(
            0.44 * hiato
            + impulso_fiscal
            - p["eta_y_r"] * r_gap * 0.34
            + (-spread_t) * (0.07 if school_key == "NK" else 0.05)
            + p["el_fx_y"] * d_cambio,
            -5.5,
            5.5,
        )

        g = clamp(g_pot + 0.55 * (hiato_novo - hiato) + 0.15 * hiato_novo, -3.5, 5.8)
        hiato = hiato_novo

        fiscal_pi = (
            0.028 * max(0.0, d - 95.0) + 0.22 * max(0.0, -s_t)
            if school_key == "NK"
            else 0.006 * max(0.0, d - 110.0) + 0.06 * max(0.0, -s_t)
        )
        fx_level_pi = (0.035 if school_key == "NK" else 0.015) * max(0.0, cambio_t)
        pi_target = clamp(
            3.1
            + p["kappa_pi"] * hiato
            + p["el_fx_pi"] * d_cambio
            + fx_level_pi
            - 0.32 * ptf_target * ptf_eff_mult * ramp4
            + fiscal_pi,
            2.0,
            9.5,
        )
        pi = clamp(0.45 * pi + 0.55 * pi_target, 2.0, 9.5)

        Y = Y * (1.0 + g / 100.0)
        Y_trend = Y_trend * 1.0195

        d_atual = d
        d_next = clamp(d * ((1.0 + r / 100.0) / (1.0 + g / 100.0)) - s_t + 0.25, 35.0, 210.0)
        d_prev = d_atual
        d = d_next

        fbkf_target = clamp(
            b["fbkf0"]
            + (1.0 + p["crowding_in"]) * (gnd4_t - b["gnd4_0_pct"])
            - p["eta_r_fbkf"] * (r - 6.8) * 0.65
            + (-spread_t) * 0.18
            + 0.35 * ptf_target * ptf_eff_mult * ramp4
            + (0.04 if school_key == "SFC" else -0.02) * cambio_t,
            12.5,
            24.5,
        )
        fbkf = 0.5 * fbkf + 0.5 * fbkf_target

        ind_target = clamp(
            b["ind_va0"]
            + p["el_fx_ind"] * cambio_t
            + 0.35 * (gnd4_t - b["gnd4_0_pct"])
            + (-spread_t) * 0.11
            + 0.65 * ptf_target * ptf_eff_mult * ramp4
            - 0.12 * max(0.0, r - 7.5),
            10.5,
            19.5,
        )
        ind = 0.55 * ind + 0.45 * ind_target

        if ec143_ativo and gatilho:
            if a < 0.70:
                corte_social_efetivo = -0.42
            elif school_key == "SFC" and gnd4_t < 0.80:
                corte_social_efetivo = -0.38
            else:
                corte_social_efetivo = -0.18
        elif school_key == "SFC" and a >= 0.85 and gnd4_t < 0.70:
            corte_social_efetivo = -0.14
        else:
            corte_social_efetivo = 0.0
        ganho_social_gnd4 = 0.28 * max(0.0, gnd4_t - b["gnd4_0_pct"])
        imposto_inflac = -0.28 * max(0.0, pi - 4.5)
        renda40 = renda40 * (1.0 + (0.90 * g + corte_social_efetivo + ganho_social_gnd4 + imposto_inflac) / 100.0)

        s_prev = s_t
        gnd4_prev = gnd4_t
        cambio_prev = cambio_t

        series.append(
            {
                "ano": ano,
                "Y": round(Y, 2),
                "g": round(g, 2),
                "dbgg": round(d, 2),
                "r": round(r, 2),
                "pi": round(pi, 2),
                "primario": round(s_t, 2),
                "fbkf": round(fbkf, 2),
                "ind": round(ind, 2),
                "gnd4": round(gnd4_t, 2),
                "custeio": round(custeio, 2),
                "renda40": round(renda40, 2),
                "gatilho": gatilho,
            }
        )

    final_pt = series[-1]
    if ec143_ativo and final_pt["custeio"] < 0.51:
        custeio_status = "asfixia"
    elif ec143_ativo and min_custeio < 0.51 and final_pt["custeio"] >= 0.51:
        custeio_status = "aperto"
    else:
        custeio_status = "normal"

    return {
        "school": school_key,
        "ec143_ativo": ec143_ativo,
        "anos_gatilho_ativo": anos_gatilho_ativo,
        "ano_desligou_gatilho": ano_desligou_gatilho,
        "min_custeio": round(min_custeio, 2),
        "custeio_status": custeio_status,
        "asfixia_real": custeio_status == "asfixia",
        "final": final_pt,
        "series": series,
    }


def main():
    t0 = time.perf_counter()

    # 1. Rodar os 4 cenarios sob SFC e NK
    base_res = {
        "SFC": simulate_single_model(CENARIOS[0]["inputs"], "SFC"),
        "NK": simulate_single_model(CENARIOS[0]["inputs"], "NK"),
    }

    rows_traj = []
    rows_resumo = []
    cenarios_dict = {}

    for cen in CENARIOS:
        cen_id = cen["id"]
        cenarios_dict[cen_id] = {}
        for esc in ("SFC", "NK"):
            res = simulate_single_model(cen["inputs"], esc)
            b_ser = {x["ano"]: x for x in base_res[esc]["series"]}
            s_map = {x["ano"]: x for x in res["series"]}
            cenarios_dict[cen_id][esc] = res

            for pt in res["series"]:
                bp = b_ser[pt["ano"]]
                rows_traj.append(
                    {
                        "cenario_id": cen_id,
                        "cenario_nome": cen["nome"],
                        "escola": esc,
                        "ano": pt["ano"],
                        "pib_idx": pt["Y"],
                        "pib_cresc_aa_pct": pt["g"],
                        "dPIB_vs_L0_pct": round(((pt["Y"] / bp["Y"]) - 1.0) * 100.0, 2),
                        "dbgg_pct_pib": pt["dbgg"],
                        "dDBGG_vs_L0_pp": round(pt["dbgg"] - bp["dbgg"], 2),
                        "juro_real_pct": pt["r"],
                        "ipca_pct": pt["pi"],
                        "primario_pct_pib": pt["primario"],
                        "fbkf_pct_pib": pt["fbkf"],
                        "ind_va_pct": pt["ind"],
                        "gnd4_pct_pib": pt["gnd4"],
                        "custeio_adm_pct_pib": pt["custeio"],
                        "renda40_idx": pt["renda40"],
                        "dRenda40_vs_L0_pct": round(((pt["renda40"] / bp["renda40"]) - 1.0) * 100.0, 2),
                        "gatilho_ec143": int(pt["gatilho"]),
                    }
                )

            # Marcos obrigatorios: Curto Prazo (2029 / Ano 3), Fim de Mandato Lula IV (2030 / Ano 4), Longo Prazo (2036 / Ano 10)
            g_27_29 = round(float(np.mean([s_map[a]["g"] for a in (2027, 2028, 2029)])), 2)
            g_27_30 = round(float(np.mean([s_map[a]["g"] for a in (2027, 2028, 2029, 2030)])), 2)
            g_27_36 = round(float(np.mean([s_map[a]["g"] for a in range(2027, 2037)])), 2)

            for horizonte, ano_ref, g_med in [
                ("Curto_Prazo_2029_Ano3", 2029, g_27_29),
                ("Fim_Mandato_2030_Ano4", 2030, g_27_30),
                ("Longo_Prazo_2036_Ano10", 2036, g_27_36),
            ]:
                pt = s_map[ano_ref]
                bp = b_ser[ano_ref]
                rows_resumo.append(
                    {
                        "cenario_id": cen_id,
                        "cenario_nome": cen["nome"],
                        "escola": esc,
                        "horizonte": horizonte,
                        "ano": ano_ref,
                        "pib_idx": pt["Y"],
                        "pib_cresc_medio_periodo_pct": g_med,
                        "dPIB_vs_L0_pct": round(((pt["Y"] / bp["Y"]) - 1.0) * 100.0, 2),
                        "dbgg_pct_pib": pt["dbgg"],
                        "dDBGG_vs_L0_pp": round(pt["dbgg"] - bp["dbgg"], 2),
                        "juro_real_pct": pt["r"],
                        "ipca_pct": pt["pi"],
                        "primario_pct_pib": pt["primario"],
                        "fbkf_pct_pib": pt["fbkf"],
                        "ind_va_pct": pt["ind"],
                        "gnd4_pct_pib": pt["gnd4"],
                        "custeio_adm_pct_pib": pt["custeio"],
                        "custeio_status_2036": res["custeio_status"],
                        "asfixia_real_2036": int(res["asfixia_real"]),
                        "renda40_idx": pt["renda40"],
                        "dRenda40_vs_L0_pct": round(((pt["renda40"] / bp["renda40"]) - 1.0) * 100.0, 2),
                        "gatilho_ativo_no_ano": int(pt["gatilho"]),
                        "ano_desligou_gatilho": res["ano_desligou_gatilho"],
                        "anos_gatilho_ativo_10a": res["anos_gatilho_ativo"],
                    }
                )

    df_traj = pd.DataFrame(rows_traj)
    df_resumo = pd.DataFrame(rows_resumo)
    df_traj.to_csv(RES_DIR / "estudo08_trajetorias_2026_2036.csv", index=False)
    df_resumo.to_csv(RES_DIR / "estudo08_resumo_cenarios.csv", index=False)

    # 2. Decomposicao dos Pilares da Agenda Samuel Pessoa (+ diferencial L3)
    rows_decomp = []
    for esc in ("SFC", "NK"):
        prev_map = None
        base_map = None
        for idx, (pid, plabel, pinp) in enumerate(PILARES_DECOMP):
            res = simulate_single_model(pinp, esc)
            cur_map = {x["ano"]: x for x in res["series"]}
            if idx == 0:
                base_map = cur_map
            for ano_ref in (2029, 2030, 2036):
                pt = cur_map[ano_ref]
                bp = base_map[ano_ref]
                if prev_map is None:
                    marg_pib = 0.0
                    marg_dbgg = 0.0
                    marg_r = 0.0
                    marg_r40 = 0.0
                else:
                    pp = prev_map[ano_ref]
                    marg_pib = round(((pt["Y"] / bp["Y"]) - (pp["Y"] / bp["Y"])) * 100.0, 2)
                    marg_dbgg = round(pt["dbgg"] - pp["dbgg"], 2)
                    marg_r = round(pt["r"] - pp["r"], 2)
                    marg_r40 = round(((pt["renda40"] / bp["renda40"]) - (pp["renda40"] / bp["renda40"])) * 100.0, 2)
                rows_decomp.append(
                    {
                        "escola": esc,
                        "passo_ordem": idx,
                        "pilar_id": pid,
                        "pilar_nome": plabel,
                        "ano": ano_ref,
                        "pib_idx": pt["Y"],
                        "dPIB_acum_vs_L0_pct": round(((pt["Y"] / bp["Y"]) - 1.0) * 100.0, 2),
                        "contrib_marg_PIB_pp": marg_pib,
                        "dbgg_pct_pib": pt["dbgg"],
                        "dDBGG_acum_vs_L0_pp": round(pt["dbgg"] - bp["dbgg"], 2),
                        "contrib_marg_DBGG_pp": marg_dbgg,
                        "juro_real_pct": pt["r"],
                        "contrib_marg_Juro_pp": marg_r,
                        "renda40_idx": pt["renda40"],
                        "dRenda40_acum_vs_L0_pct": round(((pt["renda40"] / bp["renda40"]) - 1.0) * 100.0, 2),
                        "contrib_marg_Renda40_pp": marg_r40,
                        "custeio_adm_pct_pib": pt["custeio"],
                        "ano_desligou_gatilho": res["ano_desligou_gatilho"],
                    }
                )
            prev_map = cur_map

    df_decomp = pd.DataFrame(rows_decomp)
    df_decomp.to_csv(RES_DIR / "estudo08_decomposicao_pilares_pessoa.csv", index=False)

    # 3. Analise de Sensibilidade Monte Carlo (1.000 sorteios por escola x cenario)
    N_MC = 1000
    draws_school = {}
    for esc in ("SFC", "NK"):
        if esc == "SFC":
            phi_d_arr = RNG.uniform(0.01, 0.07, N_MC)
            lam_arr = RNG.uniform(0.10, 0.18, N_MC)
            k_arr = RNG.uniform(1.15, 1.75, N_MC)
        else:
            phi_d_arr = RNG.uniform(0.10, 0.22, N_MC)
            lam_arr = RNG.uniform(0.04, 0.12, N_MC)
            k_arr = RNG.uniform(0.55, 1.05, N_MC)
        ptf_eff_arr = RNG.uniform(0.55, 1.25, N_MC)
        draws_school[esc] = list(zip(phi_d_arr, lam_arr, k_arr, ptf_eff_arr))

    # Rodar baseline L0 em cada sorteio para deltas pareados!
    mc_base = {"SFC": [], "NK": []}
    for esc in ("SFC", "NK"):
        for phi_d, lam, km, pe in draws_school[esc]:
            cp = {"phi_d": phi_d, "lambda_infra": lam, "k_mult": km, "ptf_eff": pe}
            mc_base[esc].append(simulate_single_model(CENARIOS[0]["inputs"], esc, cp))

    rows_mc = []
    for cen in CENARIOS:
        cen_id = cen["id"]
        for esc in ("SFC", "NK"):
            dpib_30, dpib_36 = [], []
            dbgg_30, dbgg_36 = [], []
            juro_36, r40_36, cust_36 = [], [], []
            gat_off = 0
            asfixia_cnt = 0
            for i, (phi_d, lam, km, pe) in enumerate(draws_school[esc]):
                cp = {"phi_d": phi_d, "lambda_infra": lam, "k_mult": km, "ptf_eff": pe}
                res = simulate_single_model(cen["inputs"], esc, cp)
                b_res = mc_base[esc][i]
                s30, b30 = res["series"][4], b_res["series"][4]   # 2030 (indice 4)
                s36, b36 = res["series"][10], b_res["series"][10] # 2036 (indice 10)
                dpib_30.append(((s30["Y"] / b30["Y"]) - 1.0) * 100.0)
                dpib_36.append(((s36["Y"] / b36["Y"]) - 1.0) * 100.0)
                dbgg_30.append(s30["dbgg"])
                dbgg_36.append(s36["dbgg"])
                juro_36.append(s36["r"])
                r40_36.append(((s36["renda40"] / b36["renda40"]) - 1.0) * 100.0)
                cust_36.append(s36["custeio"])
                if res["ec143_ativo"] and res["ano_desligou_gatilho"] is not None:
                    gat_off += 1
                if res["asfixia_real"]:
                    asfixia_cnt += 1

            def qstats(arr):
                a = np.asarray(arr, dtype=float)
                return {
                    "p05": round(float(np.percentile(a, 5)), 2),
                    "p25": round(float(np.percentile(a, 25)), 2),
                    "p50": round(float(np.percentile(a, 50)), 2),
                    "p75": round(float(np.percentile(a, 75)), 2),
                    "p95": round(float(np.percentile(a, 95)), 2),
                }

            q_p30 = qstats(dpib_30)
            q_p36 = qstats(dpib_36)
            q_d30 = qstats(dbgg_30)
            q_d36 = qstats(dbgg_36)
            q_j36 = qstats(juro_36)
            q_r36 = qstats(r40_36)

            rows_mc.append(
                {
                    "cenario_id": cen_id,
                    "cenario_nome": cen["nome"],
                    "escola": esc,
                    "n_sorteios": N_MC,
                    "dPIB_2030_p50": q_p30["p50"],
                    "dPIB_2030_p05": q_p30["p05"],
                    "dPIB_2030_p95": q_p30["p95"],
                    "dPIB_2036_p50": q_p36["p50"],
                    "dPIB_2036_p05": q_p36["p05"],
                    "dPIB_2036_p25": q_p36["p25"],
                    "dPIB_2036_p75": q_p36["p75"],
                    "dPIB_2036_p95": q_p36["p95"],
                    "dbgg_2030_p50": q_d30["p50"],
                    "dbgg_2036_p50": q_d36["p50"],
                    "dbgg_2036_p05": q_d36["p05"],
                    "dbgg_2036_p95": q_d36["p95"],
                    "juro_2036_p50": q_j36["p50"],
                    "juro_2036_p05": q_j36["p05"],
                    "juro_2036_p95": q_j36["p95"],
                    "dRenda40_2036_p50": q_r36["p50"],
                    "dRenda40_2036_p05": q_r36["p05"],
                    "dRenda40_2036_p95": q_r36["p95"],
                    "prob_dbgg_2036_lt100_pct": round(float(np.mean(np.array(dbgg_36) < 100.0) * 100.0), 1),
                    "prob_pib_2036_gt_L0_pct": round(float(np.mean(np.array(dpib_36) > 0.0) * 100.0), 1),
                    "prob_gatilho_off_pct": round(float(gat_off / N_MC * 100.0), 1),
                    "prob_asfixia_2036_pct": round(float(asfixia_cnt / N_MC * 100.0), 1),
                }
            )

    df_mc = pd.DataFrame(rows_mc)
    df_mc.to_csv(RES_DIR / "estudo08_sensibilidade_mc.csv", index=False)

    t_ms = (time.perf_counter() - t0) * 1000.0

    def to_records(df: pd.DataFrame):
        return json.loads(df.to_json(orient="records"))

    payload = {
        "meta": {
            "estudo": "08_equipe_economica_lula_iv_2027_2036",
            "data_contexto": "2026-12-23",
            "seed": SEED,
            "n_monte_carlo": N_MC,
            "tempo_execucao_ms": round(t_ms, 2),
            "coerencia_motor": "Identico a simulateSingleModel() v6 de saidas/simulador_web/app.js",
            "equipe_fazenda_lula_iv": [
                {"cargo": "Ministro da Fazenda", "nome": "Luiz Carlos Trabuco", "foco": "Coordenacao macroeconomica, credibilidade financeira e agenda de credito/spread"},
                {"cargo": "Secretario-Executivo", "nome": "George Santoro", "foco": "Gestao fiscal operacional, concessoes e PPPs"},
                {"cargo": "Secretario do Tesouro Nacional", "nome": "Felipe Salto", "foco": "Gestao da divida publica (DBGG), transparencia fiscal e cumprimento de metas"},
                {"cargo": "Secretario de Politica Economica (SPE)", "nome": "Samuel Pessoa", "foco": "Ancora fiscal, corte de subsidios/renuncias, revisao de obrigatorias, PTF e queda de r*"},
                {"cargo": "Secretaria de Reformas Economicas (SRE)", "nome": "Laura Carvalho", "foco": "Obras estruturantes (GND 4), transicao verde, progressividade tributaria e protecao da renda da base"},
                {"cargo": "Receita Federal / PGFN", "nome": "Robinson Barreirinhas & Anelize Almeida", "foco": "Implementacao operacional da Reforma Tributaria (CBS) e contencioso fiscal"},
            ],
        },
        "baseline_2026": BASELINE_2026,
        "cenarios_def": CENARIOS,
        "resumo_cenarios": to_records(df_resumo),
        "trajetorias": to_records(df_traj),
        "decomposicao_pilares": to_records(df_decomp),
        "sensibilidade_mc": to_records(df_mc),
    }

    with open(RES_DIR / "resultados_estudo08.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    print(f"=== ESTUDO 08 CONCLUIDO em {t_ms:.1f} ms (SEED={SEED}, MC={N_MC}) ===")
    print("\n--- RESUMO DOS 4 CENARIOS (2029, 2030 E 2036) ---")
    print(
        df_resumo[
            [
                "cenario_id",
                "escola",
                "ano",
                "dPIB_vs_L0_pct",
                "pib_cresc_medio_periodo_pct",
                "dbgg_pct_pib",
                "dDBGG_vs_L0_pp",
                "juro_real_pct",
                "ipca_pct",
                "fbkf_pct_pib",
                "custeio_adm_pct_pib",
                "dRenda40_vs_L0_pct",
                "ano_desligou_gatilho",
            ]
        ].to_string(index=False)
    )

    print("\n--- DECOMPOSICAO DOS PILARES SAMUEL PESSOA (2030 E 2036) ---")
    print(
        df_decomp[df_decomp["ano"].isin([2030, 2036])][
            [
                "escola",
                "ano",
                "pilar_id",
                "dPIB_acum_vs_L0_pct",
                "contrib_marg_PIB_pp",
                "dbgg_pct_pib",
                "contrib_marg_DBGG_pp",
                "juro_real_pct",
                "contrib_marg_Juro_pp",
                "dRenda40_acum_vs_L0_pct",
                "contrib_marg_Renda40_pp",
            ]
        ].to_string(index=False)
    )

    print("\n--- SENSIBILIDADE MONTE CARLO (1.000 SORTEIOS · 2036) ---")
    print(
        df_mc[
            [
                "cenario_id",
                "escola",
                "dPIB_2036_p50",
                "dPIB_2036_p05",
                "dPIB_2036_p95",
                "dbgg_2036_p50",
                "dbgg_2036_p05",
                "dbgg_2036_p95",
                "prob_dbgg_2036_lt100_pct",
                "prob_gatilho_off_pct",
                "prob_asfixia_2036_pct",
            ]
        ].to_string(index=False)
    )


if __name__ == "__main__":
    main()
