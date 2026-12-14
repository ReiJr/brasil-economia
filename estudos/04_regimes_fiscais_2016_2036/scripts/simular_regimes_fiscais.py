# -*- coding: utf-8 -*-
"""
Estudo 04 — Contrafactuais dos Regimes Fiscais Brasileiros (2016–2026) e
Projeção da PEC 26/2026 / EC 143/2026 (2027–2036)
Agente 2 (Econometrista e Modelador)

Execução 100% offline e reproduzível (SEED = 202504) usando exclusivamente:
  - dados/processed/painel_regimes_fiscais_rtn_2015_2026.csv
  - dados/processed/resumo_rtn_regimes_fiscais.json

Regra Metodológica Central (PROTOCOLO_METODOLOGICO.md):
  Todos os contrafactuais (Blocos 2 e 3) e projeções prospectivas (Bloco 4)
  são simulados sob AMBOS os fechamentos teóricos rivais:
    - Modelo A: Pós-Keynesiano / SFC (multiplicadores altos diferenciados por
      composição, baixo prêmio de risco fiscal, histerese em contração);
    - Modelo B: Novo-Keynesiano estilo BCB (prêmio de risco fiscal endógeno phi_d,
      Regra de Taylor ativa, expectativas sensíveis à dívida e crowding-in/out financeiro).
"""

from __future__ import annotations

import json
import math
import time
from pathlib import Path
from typing import Any, Dict, List, Tuple

import numpy as np
import pandas as pd


SEED = 202504
ROOT_DIR = Path(__file__).resolve().parents[3]
DATA_DIR = ROOT_DIR / "dados" / "processed"
STUDY_DIR = ROOT_DIR / "estudos" / "04_regimes_fiscais_2016_2036"
OUT_DIR = STUDY_DIR / "resultados"
OUT_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# PARÂMETROS EXPLÍCITOS DOS DOIS MODELOS RIVAIS (SFC vs. NK)
# =============================================================================
PARAMS_SFC: Dict[str, float] = {
    "m_invest": 1.55,        # multiplicador de GND 4 (obras/infraestrutura)
    "m_transf": 1.30,        # multiplicador de transferências sociais (alta MPC 40% mais pobres)
    "m_custeio": 0.85,       # multiplicador de custeio/pessoal/demais despesas
    "m_receita": -0.55,      # multiplicador de aumento de receita (corte de renúncias/CIDE)
    "rho_gap": 0.45,         # persistência do desvio do PIB
    "phi_d": 0.03,           # sensibilidade baixa do juro real neutro à DBGG (p.p. por +1 p.p. DBGG)
    "phi_prim": 0.05,        # sensibilidade baixa do prêmio de risco ao primário estrutural
    "phi_pi": 0.45,          # reação moderada do juro real à inflação
    "kappa_pi": 0.14,        # sensibilidade da inflação ao hiato do produto
    "psi_dpi": 0.005,        # desancoragem de expectativas quase nula
    "eta_r_fbkf": 0.18,      # resposta da FBKF (% PIB) ao juro real
    "crowding_in_gnd4": 0.45,# crowding-in da FBKF privada por +1 p.p. PIB em GND 4
    "histerese_pot": 0.14,   # impacto do hiato acumulado sobre crescimento potencial (Fatás-Summers)
    "lambda_gnd4_pot": 0.28, # ganho potencial anual (p.p.) por +1 p.p. PIB em GND 4
    "tau_auto": 0.28,        # estabilizador automático da receita sobre o hiato do PIB
}

PARAMS_NK: Dict[str, float] = {
    "m_invest": 0.85,        # multiplicador de curto prazo menor
    "m_transf": 0.65,        # multiplicador de transferências
    "m_custeio": 0.45,       # multiplicador de custeio/pessoal
    "m_receita": -0.45,      # multiplicador de receita
    "rho_gap": 0.35,         # convergência mais rápida ao produto potencial
    "phi_d": 0.16,           # prêmio de risco fiscal forte (+0,16 p.p. em r* por +1 p.p. DBGG)
    "phi_prim": 0.35,        # prêmio de risco reage fortemente ao impulso primário estrutural
    "phi_pi": 1.65,          # princípio de Taylor ativo
    "kappa_pi": 0.26,        # Curva de Phillips mais inclinada
    "psi_dpi": 0.035,        # desancoragem de expectativas se DBGG sobe
    "eta_r_fbkf": 0.30,      # forte canal de juros sobre FBKF (crowding-out / crowding-in financeiro)
    "crowding_in_gnd4": 0.15,# crowding-in mais modesto
    "histerese_pot": 0.04,   # histerese pequena (oferta domina no médio prazo)
    "lambda_gnd4_pot": 0.18, # ganho potencial moderado do GND 4
    "tau_auto": 0.28,        # mesmo estabilizador automático para comparabilidade contábil
}


# =============================================================================
# MOTOR DE SIMULAÇÃO CONTRAFACTUAL HISTÓRICO (DESVIOS EM RELAÇÃO AO REALIZADO)
# =============================================================================
def simulate_historical_counterfactual(
    df: pd.DataFrame,
    start_year: int,
    end_year: int,
    shocks_by_year: Dict[int, Dict[str, float]],
    model_name: str,
) -> List[Dict[str, float]]:
    """
    Simula trajetória contrafactual anual de start_year até end_year em desvios
    consistentes sobre os dados realizados (painel_regimes_fiscais_rtn_2015_2026.csv).
    Cada ano em shocks_by_year fornece variações exógenas (% do PIB de referência)
    em relação ao REALIZADO daquele ano:
      - d_gnd4_pp:     variação no investimento GND 4 (% PIB)
      - d_transf_pp:   variação nas transferências sociais / auxílios (% PIB)
      - d_outros_pp:   variação em custeio/pessoal/outras despesas (% PIB)
      - d_rec_exog_pp: variação exógena em receita líquida (% PIB)
      - disc_efetiva_bi: nível resultante das discricionárias (para medir risco de shutdown)
    """
    P = PARAMS_SFC if model_name == "Modelo_A_SFC" else PARAMS_NK

    sub = df[(df["ano_ref"] >= start_year - 1) & (df["ano_ref"] <= end_year)].sort_values("ano_ref").reset_index(drop=True)
    row_init = sub[sub["ano_ref"] == start_year - 1].iloc[0]

    Y_real_idx = 100.0
    Y_cf_idx = 100.0
    Y_pot_cf_dev = 0.0   # desvio acumulado (%) do PIB potencial contrafactual vs. realizado
    gap_dev = 0.0        # desvio do hiato (%) contrafactual vs. realizado
    d_cf = float(row_init["dbgg_bcb_pct_pib"])
    d_real_prev = float(row_init["dbgg_bcb_pct_pib"])
    r_dev_prev = 0.0
    pi_dev_prev = 0.0
    p40_idx_cf = 100.0
    p40_idx_real = 100.0

    rows = [{
        "ano": int(start_year - 1),
        "modelo": model_name,
        "Y_real_idx": 100.0,
        "Y_cf_idx": 100.0,
        "dPIB_vs_real_pct": 0.0,
        "g_real_pct": round(float(row_init["pib_var_real_pct"]), 2),
        "g_cf_pct": round(float(row_init["pib_var_real_pct"]), 2),
        "fbkf_real_pct": round(float(row_init["taxa_investimento_fbkf_pct_pib"]), 2),
        "fbkf_cf_pct": round(float(row_init["taxa_investimento_fbkf_pct_pib"]), 2),
        "ipca_real_pct": round(float(row_init["ipca_pct"]), 2),
        "ipca_cf_pct": round(float(row_init["ipca_pct"]), 2),
        "juro_real_obs_pct": round(float(row_init["juro_real_expost_pct"]), 2),
        "juro_real_cf_pct": round(float(row_init["juro_real_expost_pct"]), 2),
        "prim_real_pct": round(float(row_init["resultado_primario_rtn_pct_pib"]), 2),
        "prim_cf_pct": round(float(row_init["resultado_primario_rtn_pct_pib"]), 2),
        "dbgg_real_pct": round(d_real_prev, 2),
        "dbgg_cf_pct": round(d_cf, 2),
        "dDBGG_vs_real_pp": 0.0,
        "dRenda40_vs_real_pct": 0.0,
    }]

    for yr in range(start_year, end_year + 1):
        obs = sub[sub["ano_ref"] == yr].iloc[0]
        sh = shocks_by_year.get(yr, {})
        d_gnd4 = float(sh.get("d_gnd4_pp", 0.0))
        d_transf = float(sh.get("d_transf_pp", 0.0))
        d_outros = float(sh.get("d_outros_pp", 0.0))
        d_rec_ex = float(sh.get("d_rec_exog_pp", 0.0))

        d_desp_tot = d_gnd4 + d_transf + d_outros
        d_prim_exog = d_rec_ex - d_desp_tot  # > 0 significa maior aperto fiscal (melhora primário)

        # Desvio acumulado de dívida no fim do ano anterior
        dd_prev = d_cf - d_real_prev

        # Prêmio de risco fiscal e juro real contrafactual
        r_star_dev = P["phi_d"] * dd_prev - P["phi_prim"] * d_prim_exog
        # Impulso fiscal ponderado pela composição (choque de demanda sobre o hiato)
        imp_dem = (
            P["m_invest"] * d_gnd4
            + P["m_transf"] * d_transf
            + P["m_custeio"] * d_outros
            + P["m_receita"] * d_rec_ex
        )

        # Inflação e Regra de Taylor (desvios em relação ao realizado)
        gap_raw = P["rho_gap"] * gap_dev + (1.0 - P["rho_gap"]) * imp_dem - (0.38 if model_name == "Modelo_B_NK" else 0.22) * r_dev_prev
        gap_dev = max(-14.0, min(14.0, gap_raw))

        pi_dev = 0.40 * pi_dev_prev + P["kappa_pi"] * gap_dev + P["psi_dpi"] * dd_prev
        pi_dev = max(-4.0, min(8.0, pi_dev))

        r_dev = max(-6.0, min(10.0, r_star_dev + (P["phi_pi"] - 1.0) * pi_dev + 0.20 * gap_dev))
        r_dev_prev = r_dev
        pi_dev_prev = pi_dev

        # Evolução do PIB potencial contrafactual (histerese + estoque de GND 4)
        g_pot_dev = P["histerese_pot"] * min(0.0, gap_dev) + 0.05 * max(0.0, gap_dev) + P["lambda_gnd4_pot"] * d_gnd4
        Y_pot_cf_dev += g_pot_dev

        # PIB realizado e PIB contrafactual
        g_obs = float(obs["pib_var_real_pct"])
        Y_real_idx = Y_real_idx * (1.0 + g_obs / 100.0)
        Y_cf_prev = Y_cf_idx
        Y_cf_idx = Y_real_idx * (1.0 + (Y_pot_cf_dev + gap_dev) / 100.0)
        g_cf = 100.0 * (Y_cf_idx / Y_cf_prev - 1.0)

        # FBKF (% PIB) contrafactual
        fbkf_obs = float(obs["taxa_investimento_fbkf_pct_pib"])
        fbkf_cf = max(9.5, fbkf_obs + d_gnd4 * (1.0 + P["crowding_in_gnd4"]) - P["eta_r_fbkf"] * r_dev + 0.18 * gap_dev)

        # Inflação e Juro Real contrafactuais
        pi_obs = float(obs["ipca_pct"])
        r_obs = float(obs["juro_real_expost_pct"])
        pi_cf = max(0.5, pi_obs + pi_dev)
        r_cf = max(-6.0, r_obs + r_dev)

        # Primário contrafactual (incluindo estabilizador automático de receita sobre o hiato!)
        prim_obs = float(obs["resultado_primario_rtn_pct_pib"])
        d_prim_efetivo = d_prim_exog + P["tau_auto"] * (gap_dev + Y_pot_cf_dev) * 0.35
        prim_cf = prim_obs + d_prim_efetivo

        # Dinâmica consistente da DBGG contrafactual:
        # Parte da variação observada da DBGG e adiciona exatamente o diferencial aritmético de (r - g) e (-Δprimário)!
        d_real_now = float(obs["dbgg_bcb_pct_pib"])
        delta_d_real = d_real_now - d_real_prev
        # Efeito diferencial de (r_cf - g_cf) vs. (r_obs - g_obs) + efeito estoque sobre d_{t-1}
        snowball_obs = ((r_obs - g_obs) / (100.0 + g_obs)) * d_real_prev
        snowball_cf = ((r_cf - g_cf) / (100.0 + g_cf)) * d_cf
        d_cf = max(25.0, d_cf + delta_d_real + (snowball_cf - snowball_obs) - d_prim_efetivo)
        d_real_prev = d_real_now

        # Estimativa distributiva transparente: Renda dos 40% mais pobres
        # Os 40% mais pobres detêm ~11% da renda nacional (PNAD-C), portanto +1% PIB em transferências
        # diretas focalizadas representa ~+7,5% na renda disponível desse grupo (repassado c/ 75% de focalização)!
        # Somado à elasticidade emprego/salário (0,85 * ΔPIB) e corrosão inflacionária (-0,35 * ΔIPCA).
        d_p40_pct = 0.85 * (100.0 * (Y_cf_idx / Y_real_idx - 1.0)) + 5.5 * d_transf - 0.35 * pi_dev

        rows.append({
            "ano": int(yr),
            "modelo": model_name,
            "Y_real_idx": round(Y_real_idx, 2),
            "Y_cf_idx": round(Y_cf_idx, 2),
            "dPIB_vs_real_pct": round(100.0 * (Y_cf_idx / Y_real_idx - 1.0), 2),
            "g_real_pct": round(g_obs, 2),
            "g_cf_pct": round(g_cf, 2),
            "fbkf_real_pct": round(fbkf_obs, 2),
            "fbkf_cf_pct": round(fbkf_cf, 2),
            "ipca_real_pct": round(pi_obs, 2),
            "ipca_cf_pct": round(pi_cf, 2),
            "juro_real_obs_pct": round(r_obs, 2),
            "juro_real_cf_pct": round(r_cf, 2),
            "prim_real_pct": round(prim_obs, 2),
            "prim_cf_pct": round(prim_cf, 2),
            "dbgg_real_pct": round(d_real_now, 2),
            "dbgg_cf_pct": round(d_cf, 2),
            "dDBGG_vs_real_pp": round(d_cf - d_real_now, 2),
            "dRenda40_vs_real_pct": round(d_p40_pct, 2),
        })

    return rows


# =============================================================================
# BLOCO 1 — DIAGNÓSTICO EMPÍRICO PURO POR REGIME FISCAL (2016–2026)
# =============================================================================
def run_block1_realizado(df: pd.DataFrame) -> Dict[str, Any]:
    regimes = [
        ("2017–2019 (EC 95 Pré-COVID)", [2017, 2018, 2019]),
        ("2020–2022 (EC 95 Pandemia + Waivers)", [2020, 2021, 2022]),
        ("2023 (EC 126 PEC da Transição)", [2023]),
        ("2024–2026_12m_out (LC 200 Arcabouço Fiscal)", [2024, 2025, 2026]),
    ]
    rows = []
    for lbl, anos in regimes:
        sub = df[df["ano_ref"].isin(anos)]
        rows.append({
            "regime": lbl,
            "n_anos": int(len(sub)),
            "receita_liq_pct_pib": round(float(sub["receita_liquida_pct_pib"].mean()), 2),
            "despesa_prim_pct_pib": round(float(sub["despesa_primaria_pct_pib"].mean()), 2),
            "despesa_prim_real_bi": round(float(sub["despesa_primaria_real_bi"].mean()), 1),
            "obrigatorias_pct_desp": round(float(sub["obrigatorias_pct_despesa"].mean()), 2),
            "discricionarias_real_bi": round(float(sub["discricionarias_real_bi"].mean()), 1),
            "custeio_adm_real_bi": round(float(sub["custeio_adm_rtn_real_bi"].mean()), 1),
            "gnd4_pct_pib": round(float(sub["investimento_gnd4_pct_pib"].mean()), 2),
            "gnd4_real_bi": round(float(sub["investimento_gnd4_real_bi"].mean()), 1),
            "primario_rtn_pct_pib": round(float(sub["resultado_primario_rtn_pct_pib"].mean()), 2),
            "primario_bcb_pct_pib": round(float(sub["resultado_primario_consol_bcb_pct_pib"].mean()), 2),
            "juros_nominais_bcb_pct_pib": round(float(sub["juros_nominais_consol_bcb_pct_pib"].mean()), 2),
            "dbgg_fim_periodo_pct_pib": round(float(sub["dbgg_bcb_pct_pib"].iloc[-1]), 2),
            "pib_var_real_media_pct": round(float(sub["pib_var_real_pct"].mean()), 2),
            "fbkf_media_pct_pib": round(float(sub["taxa_investimento_fbkf_pct_pib"].mean()), 2),
            "juro_real_medio_pct": round(float(sub["juro_real_expost_pct"].mean()), 2),
            "desocupacao_fim_pct": round(float(sub["taxa_desocupacao_pct"].iloc[-1]), 2),
        })
    pd.DataFrame(rows).to_csv(OUT_DIR / "bloco1_regimes_realizados_2017_2026.csv", index=False)

    # Decomposição exata da pressão de despesas obrigatórias (2021 -> 2026_12m_out) e salto de 2023
    r21 = df[df["ano_ref"] == 2021].iloc[0]
    r22 = df[df["ano_ref"] == 2022].iloc[0]
    r23 = df[df["ano_ref"] == 2023].iloc[0]
    r26 = df[df["ano_ref"] == 2026].iloc[0]
    decomp_2023 = {
        "desp_2022_bi": round(float(r22["despesa_primaria_real_bi"]), 2),
        "desp_2023_bi": round(float(r23["despesa_primaria_real_bi"]), 2),
        "var_bruta_2023_bi": round(float(r23["despesa_primaria_real_bi"] - r22["despesa_primaria_real_bi"]), 2),
        "var_bruta_2023_pct": round(float(r23["despesa_primaria_var_real_pct"]), 2),
        "delta_precatorios_2023_bi": round(float(r23["sentencas_precatorios_tot_real_bi"] - r22["sentencas_precatorios_tot_real_bi"]), 2),
        "delta_bolsa_familia_2023_bi": round(float(r23["bolsa_familia_real_bi"] - r22["bolsa_familia_real_bi"]), 2),
        "delta_rgps_2023_bi": round(float(r23["rgps_real_bi"] - r22["rgps_real_bi"]), 2),
        "delta_gnd4_2023_bi": round(float(r23["investimento_gnd4_real_bi"] - r22["investimento_gnd4_real_bi"]), 2),
        "delta_bpc_2023_bi": round(float(r23["bpc_loas_real_bi"] - r22["bpc_loas_real_bi"]), 2),
        "delta_cred_extra_2023_bi": round(float(r23["creditos_extraordinarios_real_bi"] - r22["creditos_extraordinarios_real_bi"]), 2),
        "desp_2023_sem_prec_extra_bi": round(float(r23["despesa_primaria_real_bi"] - (r23["sentencas_precatorios_tot_real_bi"] - r22["sentencas_precatorios_tot_real_bi"])), 2),
        "var_recorrente_2023_sem_prec_pct": round(100.0 * ((float(r23["despesa_primaria_real_bi"] - (r23["sentencas_precatorios_tot_real_bi"] - r22["sentencas_precatorios_tot_real_bi"])) / float(r22["despesa_primaria_real_bi"])) - 1.0), 2),
        "bpc_var_real_2021_2026_pct": round(100.0 * (float(r26["bpc_loas_real_bi"]) / float(r21["bpc_loas_real_bi"]) - 1.0), 2),
        "rgps_var_real_2021_2026_bi": round(float(r26["rgps_real_bi"] - r21["rgps_real_bi"]), 2),
        "fundeb_var_real_2021_2026_bi": round(float(r26["fundeb_uniao_real_bi"] - r21["fundeb_uniao_real_bi"]), 2),
    }

    return {"medias_regimes": rows, "decomposicao_2023_e_obrig": decomp_2023}


# =============================================================================
# BLOCO 2 — CONTRAFACTUAL 1: EC 95/2016 RÍGIDA (2017–2026)
# =============================================================================
def run_block2_ec95_counterfactuals(df: pd.DataFrame) -> Dict[str, Any]:
    """
    Variante 2A: EC 95 Rígida Absoluta (2017–2026, SEM Orçamento de Guerra em 2020 e sem waivers).
    Variante 2B: EC 95 Rígida Pós-Pandemia (COM Orçamento de Guerra apenas em 2020, retorno estrito
                 ao teto 0% real em 2021–2026).
    Calcula também a aritmética exata de compressão das discricionárias (ano de shutdown operacional)
    sob duas hipóteses de obrigatórias: (i) Obrigatórias Reais Observadas (sem créd. extraord./prec. 2023)
    e (ii) Obrigatórias "Orgânicas" (congelando Bolsa Família no nível real de 2019 = R$ 48,7 bi).
    """
    r16 = df[df["ano_ref"] == 2016].iloc[0]
    r19 = df[df["ano_ref"] == 2019].iloc[0]
    teto_2016_bi = float(r16["despesa_primaria_real_bi"])  # R$ 2.054,47 bi (Out/2026)
    fundeb_2016_bi = float(r16["fundeb_uniao_real_bi"])    # R$ 22,54 bi (fora do teto!)
    bf_2019_bi = float(r19["bolsa_familia_real_bi"])       # R$ 48,69 bi (pré-Auxílio Brasil)

    # Tabela aritmética do espaço discricionário e ano do shutdown (2017–2026)
    shutdown_rows = []
    shocks_2a: Dict[int, Dict[str, float]] = {}
    shocks_2b: Dict[int, Dict[str, float]] = {}

    for yr in range(2017, 2027):
        obs = df[df["ano_ref"] == yr].iloc[0]
        # Teto legal ajustado pelo Fundeb fora do teto (exceção original da EC 95!)
        teto_legal_bi = teto_2016_bi + max(0.0, float(obs["fundeb_uniao_real_bi"]) - fundeb_2016_bi)
        desp_obs_bi = float(obs["despesa_primaria_real_bi"])
        obrig_obs_bi = float(obs["obrigatorias_total_real_bi"])
        cred_ex_bi = float(obs["creditos_extraordinarios_real_bi"])
        # Em 2023 houve ~R$ 103 bi de precatórios represados (não ocorreria se não tivesse havido EC 113-114)
        prec_extra_23 = 103.02 if yr == 2023 else 0.0
        obrig_sem_extra_bi = obrig_obs_bi - cred_ex_bi - prec_extra_23
        # Obrigatórias "orgânicas" (sem Auxílio Brasil/Bolsa Família ampliado acima de 2019)
        bf_excesso = max(0.0, float(obs["bolsa_familia_real_bi"]) - bf_2019_bi)
        obrig_organica_bi = obrig_sem_extra_bi - bf_excesso

        disc_com_obrig_reais = teto_legal_bi - obrig_obs_bi
        disc_sem_extra = teto_legal_bi - obrig_sem_extra_bi
        disc_organica = teto_legal_bi - obrig_organica_bi

        shutdown_rows.append({
            "ano": yr,
            "teto_ec95_c_fundeb_bi": round(teto_legal_bi, 1),
            "desp_realizada_bi": round(desp_obs_bi, 1),
            "corte_necessario_vs_real_bi": round(max(0.0, desp_obs_bi - teto_legal_bi), 1),
            "obrig_realizadas_bi": round(obrig_obs_bi, 1),
            "obrig_organica_sem_bf_extra_bi": round(obrig_organica_bi, 1),
            "disc_realizada_bi": round(float(obs["discricionarias_real_bi"]), 1),
            "disc_sobra_obrig_reais_bi": round(disc_com_obrig_reais, 1),
            "disc_sobra_sem_extra_bi": round(disc_sem_extra, 1),
            "disc_sobra_obrig_organica_bi": round(disc_organica, 1),
            "shutdown_com_bf_ampliado": bool(disc_sem_extra < 80.0),  # abaixo de ~R$ 80 bi = colapso operacional (custeio + saúde/educ disc)
            "shutdown_mesmo_sem_bf_ampliado": bool(disc_organica < 80.0),
        })

        # Converter corte real em % do PIB equivalente de cada ano (usando razão real/pct_pib do próprio RTN!)
        bi_per_pp = float(obs["despesa_primaria_real_bi"]) / float(obs["despesa_primaria_pct_pib"])

        # Variante 2A: sem Orçamento de Guerra em 2020 e teto 0% real 2017–2026
        corte_2a_bi = min(0.0, teto_legal_bi - desp_obs_bi)  # <= 0
        if yr == 2020:
            # Remove R$ 616,2 bi de créditos extraordinários (majoritariamente Auxílio Emergencial = transferências!)
            d_transf_2a = -(0.72 * cred_ex_bi) / bi_per_pp
            d_gnd4_2a = -min(float(obs["investimento_gnd4_real_bi"]) * 0.40, max(0.0, (-corte_2a_bi) - cred_ex_bi) * 0.35) / bi_per_pp
            d_outros_2a = (corte_2a_bi / bi_per_pp) - d_transf_2a - d_gnd4_2a
        else:
            # Em 2021–2026, o corte incide sobre: (i) excesso de Bolsa Família/Auxílio Emergencial, (ii) GND 4 (piso mínimo 0,22% PIB), (iii) custeio/demais
            corte_abs = -corte_2a_bi
            corte_transf = min(corte_abs, bf_excesso + 0.65 * cred_ex_bi)
            resto = max(0.0, corte_abs - corte_transf)
            corte_gnd4 = min(resto * 0.30, max(0.0, float(obs["investimento_gnd4_real_bi"]) - 0.25 * bi_per_pp))
            corte_out = max(0.0, resto - corte_gnd4)
            d_transf_2a = -corte_transf / bi_per_pp
            d_gnd4_2a = -corte_gnd4 / bi_per_pp
            d_outros_2a = -corte_out / bi_per_pp

        shocks_2a[yr] = {"d_gnd4_pp": d_gnd4_2a, "d_transf_pp": d_transf_2a, "d_outros_pp": d_outros_2a, "d_rec_exog_pp": 0.0}

        # Variante 2B: COM Orçamento de Guerra em 2020 (choque zero em 2017–2020), retorno estrito ao teto 2021–2026
        if yr >= 2021:
            shocks_2b[yr] = shocks_2a[yr]

    pd.DataFrame(shutdown_rows).to_csv(OUT_DIR / "bloco2_ec95_compressao_shutdown.csv", index=False)

    # Rodar ambas variantes nos 2 modelos (SFC e NK)
    res_2a_sfc = simulate_historical_counterfactual(df, 2017, 2026, shocks_2a, "Modelo_A_SFC")
    res_2a_nk = simulate_historical_counterfactual(df, 2017, 2026, shocks_2a, "Modelo_B_NK")
    res_2b_sfc = simulate_historical_counterfactual(df, 2021, 2026, shocks_2b, "Modelo_A_SFC")
    res_2b_nk = simulate_historical_counterfactual(df, 2021, 2026, shocks_2b, "Modelo_B_NK")

    all_b2 = []
    for var_lbl, rows in [
        ("2A_EC95_Rigida_Absoluta_Sem_2020", res_2a_sfc),
        ("2A_EC95_Rigida_Absoluta_Sem_2020", res_2a_nk),
        ("2B_EC95_Rigida_Pos_Pandemia_2021_2026", res_2b_sfc),
        ("2B_EC95_Rigida_Pos_Pandemia_2021_2026", res_2b_nk),
    ]:
        for r in rows:
            all_b2.append({"variante": var_lbl, **r})
    pd.DataFrame(all_b2).to_csv(OUT_DIR / "bloco2_contrafactual_ec95_sfc_vs_nk.csv", index=False)

    return {
        "compressao_shutdown": shutdown_rows,
        "resumo_marcos": [r for r in all_b2 if r["ano"] in (2020, 2022, 2026)],
        "completo": all_b2,
    }


# =============================================================================
# BLOCO 3 — CONTRAFACTUAL 2: PEC DA TRANSIÇÃO EXTRAPOLADA (2024–2026) VS. LC 200
# =============================================================================
def run_block3_transicao_vs_lc200(df: pd.DataFrame) -> Dict[str, Any]:
    """
    Extrapola o ritmo da PEC da Transição em 2024–2026 (partindo da base recorrente de 2023
    sem os R$ 103,0 bi de precatórios extraordinários = R$ 2.357,57 bi):
      - Variante 3A: +6,0% real a.a. (expansão recorrente estilo Transição)
      - Variante 3B: +10,0% real a.a. (expansão forte contínua próxima ao ritmo bruto de 2023)
    Compara diretamente contra o REALIZADO sob LC 200/2023 (2024–2026) em SFC e NK.
    """
    r22 = df[df["ano_ref"] == 2022].iloc[0]
    r23 = df[df["ano_ref"] == 2023].iloc[0]
    prec_extra_23 = float(r23["sentencas_precatorios_tot_real_bi"] - r22["sentencas_precatorios_tot_real_bi"])
    base_rec_2023 = float(r23["despesa_primaria_real_bi"]) - prec_extra_23  # R$ 2.357,57 bi

    all_b3 = []
    traj_desp_rows = []
    for var_lbl, growth_rate in [
        ("3A_Transicao_Recorrente_6pct_aa", 0.06),
        ("3B_Transicao_Forte_10pct_aa", 0.10),
    ]:
        shocks: Dict[int, Dict[str, float]] = {}
        desp_cf_bi = base_rec_2023
        for yr in [2024, 2025, 2026]:
            obs = df[df["ano_ref"] == yr].iloc[0]
            desp_cf_bi = desp_cf_bi * (1.0 + growth_rate)
            desp_obs_bi = float(obs["despesa_primaria_real_bi"])
            bi_per_pp = desp_obs_bi / float(obs["despesa_primaria_pct_pib"])
            extra_bi = desp_cf_bi - desp_obs_bi  # > 0 = mais gasto que na LC 200 realizada
            extra_pp = extra_bi / bi_per_pp
            # Composição da expansão estilo Transição: 45% transferências/sociais, 20% GND 4, 35% custeio/pessoal
            shocks[yr] = {
                "d_gnd4_pp": 0.20 * extra_pp,
                "d_transf_pp": 0.45 * extra_pp,
                "d_outros_pp": 0.35 * extra_pp,
                "d_rec_exog_pp": 0.0,
            }
            traj_desp_rows.append({
                "variante": var_lbl,
                "ano": yr,
                "desp_lc200_real_bi": round(desp_obs_bi, 1),
                "desp_cf_bi": round(desp_cf_bi, 1),
                "excesso_gasto_bi": round(extra_bi, 1),
                "excesso_gasto_pct_pib": round(extra_pp, 2),
            })

        for model_name in ["Modelo_A_SFC", "Modelo_B_NK"]:
            sim = simulate_historical_counterfactual(df, 2024, 2026, shocks, model_name)
            for r in sim:
                all_b3.append({"variante": var_lbl, **r})

    pd.DataFrame(traj_desp_rows).to_csv(OUT_DIR / "bloco3_transicao_trajetoria_despesa.csv", index=False)
    pd.DataFrame(all_b3).to_csv(OUT_DIR / "bloco3_contrafactual_transicao_vs_lc200.csv", index=False)

    return {
        "base_recorrente_2023_bi": round(base_rec_2023, 2),
        "precatorios_extra_2023_bi": round(prec_extra_23, 2),
        "trajetoria_despesa": traj_desp_rows,
        "resumo_2026": [r for r in all_b3 if r["ano"] == 2026],
        "completo": all_b3,
    }


# =============================================================================
# BLOCO 4 — PROJEÇÃO PROSPECTIVA 2027–2036 (10 ANOS): PEC 26/2026 → EC 143/2026
# =============================================================================
def simulate_ec143_2027_2036(df: pd.DataFrame, scenario: str, model_name: str) -> Dict[str, Any]:
    """
    Projeção prospectiva anual 2027–2036 (10 anos) partindo exatamente de 2026_12m_out:
      DBGG_2026 = 83,70% (subiu +5,06 p.p. vs. 78,64% em 2025 -> gatilho EC 143 DISPARA EM 2027!)
      Despesa Primária = R$ 2.627,7 bi (19,15% PIB); Receita Líquida = R$ 2.592,1 bi (18,88% PIB)
      Custeio Adm = R$ 75,6 bi (0,55% PIB); GND 4 = R$ 75,6 bi (0,55% PIB); Pessoal = R$ 440,6 bi
      RGPS = R$ 1.118,4 bi; BPC = R$ 139,6 bi; Bolsa Família = R$ 159,2 bi; Fundeb = R$ 67,8 bi (fora teto)
      Juro Real = 9,18% a.a.; IPCA = 4,63%; FBKF = 16,22%; Indústria/VA = 13,58%
    Cenários:
      - Base_LC200_sem_EC143: regras da LC 200 sem os cortes/gatilhos da EC 143
      - 4A_EC143_Execucao_Plena: impacto próximo ao oficial (~R$ 0,85–1,0 tri em 10 anos)
      - 4B_EC143_Parcial_Asfixia: ~40–45% do impacto oficial (resistência Congresso/STF + corte custeio)
      - 4C_EC143_Mais_Produtividade_Credito: EC 143 plena + PTF +0,75 p.p. a.a. + queda de spread (-4 p.p.)
    """
    P = PARAMS_SFC if model_name == "Modelo_A_SFC" else PARAMS_NK
    r25 = df[df["ano_ref"] == 2025].iloc[0]
    r26 = df[df["ano_ref"] == 2026].iloc[0]

    # Estado inicial 2026 (em R$ bi constantes de Out/2026)
    Y_bi = float(r26["pib_nominal_bi"])          # R$ 13.477,38 bi
    Y_idx = 100.0
    g_pot_0 = 2.00
    d = float(r26["dbgg_bcb_pct_pib"])           # 83,70%
    d_prev_yr = float(r25["dbgg_bcb_pct_pib"])   # 78,64% -> d > d_prev_yr => gatilho dispara em 2027!
    r = float(r26["juro_real_expost_pct"])       # 9,18%
    r_star_0 = 5.50
    pi = float(r26["ipca_pct"])                  # 4,63%
    pi_meta = 3.00
    fbkf_pib = float(r26["taxa_investimento_fbkf_pct_pib"])  # 16,22%
    ind_va = float(r26["part_ind_transf_va_pct"])            # 13,58%
    gap = 0.0

    # Rubricas orçamentárias iniciais (R$ bi Out/2026)
    rec_liq_pct_base = float(r26["receita_liquida_pct_pib"])  # 18,88%
    rgps_bi = float(r26["rgps_real_bi"])                      # 1.118,37
    pessoal_bi = float(r26["pessoal_real_bi"])                # 440,56
    bpc_bi = float(r26["bpc_loas_real_bi"])                   # 139,64
    bf_bi = float(r26["bolsa_familia_real_bi"])               # 159,17
    fundeb_bi = float(r26["fundeb_uniao_real_bi"])            # 67,82 (FORA do teto!)
    sent_bi = float(r26["sentencas_precatorios_tot_real_bi"]) # 110,94 (FORA do teto EC 143!)
    outras_obrig_bi = float(r26["obrigatorias_total_real_bi"]) - (rgps_bi + pessoal_bi + bpc_bi + bf_bi + fundeb_bi + sent_bi)
    custeio_adm_bi = float(r26["custeio_adm_rtn_real_bi"])    # 75,60 (0,55% PIB)
    gnd4_bi = float(r26["investimento_gnd4_real_bi"])         # 75,55 (0,55% PIB)
    outras_disc_bi = float(r26["discricionarias_real_bi"]) - (custeio_adm_bi + gnd4_bi)  # 84,76 (emendas + mínimos saúde/educ disc.)
    desp_sujeita_base_bi = float(r26["despesa_primaria_real_bi"]) - fundeb_bi - sent_bi  # parcela sob limite

    # Diferença estrutural entre primário consolidado BCB (-0,52%) e primário RTN (-0,27%) = -0,25 p.p.
    spread_consol_rtn = float(r26["resultado_primario_consol_bcb_pct_pib"]) - float(r26["resultado_primario_rtn_pct_pib"])

    p40_idx = 100.0
    anos_gatilho_ativo = 0
    ano_estab_dbgg = None
    econ_fiscal_acum_bi = 0.0

    # Para medir economia fiscal acumulada vs. Base_LC200, guardamos o fluxo primário líquido
    history: List[Dict[str, Any]] = [{
        "ano": 2026,
        "cenario": scenario,
        "modelo": model_name,
        "gatilho_ativo": 0,
        "Y_idx": 100.0,
        "g_pib_pct": round(float(r26["pib_var_real_pct"]), 2),
        "fbkf_pib_pct": round(fbkf_pib, 2),
        "ind_va_pct": round(ind_va, 2),
        "ipca_pct": round(pi, 2),
        "juro_real_pct": round(r, 2),
        "rec_liq_pct_pib": round(rec_liq_pct_base, 2),
        "desp_prim_pct_pib": round(float(r26["despesa_primaria_pct_pib"]), 2),
        "primario_rtn_pct_pib": round(float(r26["resultado_primario_rtn_pct_pib"]), 2),
        "primario_consol_pct_pib": round(float(r26["resultado_primario_consol_bcb_pct_pib"]), 2),
        "dbgg_pct_pib": round(d, 2),
        "custeio_adm_pct_pib": round(100.0 * custeio_adm_bi / Y_bi, 2),
        "gnd4_pct_pib": round(100.0 * gnd4_bi / Y_bi, 2),
        "obrig_pct_desp": round(float(r26["obrigatorias_pct_despesa"]), 2),
        "renda_40pobres_idx": 100.0,
        "risco_asfixia_custeio": 0,
    }]

    # Referências iniciais para desvios anuais de demanda
    gnd4_pct_prev = 100.0 * gnd4_bi / Y_bi
    transf_pct_prev = 100.0 * (bpc_bi + bf_bi) / Y_bi
    custeio_pct_prev = 100.0 * (pessoal_bi + custeio_adm_bi + outras_disc_bi) / Y_bi
    rec_exog_pct_prev = 0.0
    cred_credib = 0.0

    for step, yr in enumerate(range(2027, 2037), start=1):
        # Regra do Gatilho EC 143/2026: ativo se DBGG/PIB subiu no ano anterior!
        dbgg_subiu_prev = (d > d_prev_yr + 0.05)
        gatilho = 1 if (scenario != "Base_LC200_sem_EC143" and dbgg_subiu_prev) else 0
        if gatilho:
            anos_gatilho_ativo += 1
        d_prev_yr = d

        # --- Evolução das rubricas orçamentárias (em R$ bi reais Out/2026) ---
        # Exceções constitucionais fora do teto (Fundeb + Sentenças/Precatórios)
        fundeb_bi = fundeb_bi * 1.030
        sent_bi = sent_bi * 1.025

        if scenario == "Base_LC200_sem_EC143":
            # Inércia LC 200 (regra vigente: com déficit acima da meta, limite cresce ~1,8%–2,0% real = 50% da receita;
            # obrigatórias pressionam discricionárias gradualmente para perto do piso operacional)
            rgps_bi *= 1.026
            bpc_bi *= 1.035
            pessoal_bi *= 1.008
            bf_bi *= 1.003
            outras_obrig_bi *= 1.008
            teto_sujeito = desp_sujeita_base_bi * (1.019 ** step)
            obrig_suj = rgps_bi + bpc_bi + pessoal_bi + bf_bi + outras_obrig_bi
            disc_disp = max(165.0, min(255.0, teto_sujeito - obrig_suj))
            gnd4_bi = max(68.0, min(88.0, 0.34 * disc_disp))
            custeio_adm_bi = max(60.0, min(82.0, 0.33 * disc_disp))
            outras_disc_bi = max(37.0, disc_disp - gnd4_bi - custeio_adm_bi)
            rec_extra_pct = 0.0
            d_ptf_exog = 0.0
            d_spread_bonus = 0.0
            cred_target = 0.0

        elif scenario in ("4A_EC143_Execucao_Plena", "4C_EC143_Mais_Produtividade_Credito"):
            # Execução plena da EC 143/2026 calibrada à projeção oficial (~R$ 0,90–1,10 trilhão em 10 anos vs. LC 200):
            # - Gatilho ativo: trava pessoal 0% real, corta custeio adm. -30% (R$ 22,7 bi/ano), emendas -10%,
            #   contém crescimento de INSS/BPC (RGPS 2,2%, BPC 2,2%), corta -20% gastos tributários alcançáveis
            #   (+0,35% PIB em 4 anos) + CIDE Big Techs (+0,08% PIB) = +0,43% PIB em receita líquida;
            # - Fundo de Investimentos Estruturantes preserva/eleva GND 4 para 0,85% (4A) ou 0,95% PIB (4C).
            ramp4 = min(1.0, step / 4.0)
            rgps_bi *= (1.022 if gatilho else 1.025)
            bpc_bi *= (1.022 if gatilho else 1.026)
            pessoal_bi *= (1.000 if gatilho else 1.006)
            bf_bi *= 1.000
            outras_obrig_bi *= 1.005

            custeio_adm_bi = (75.60 * 0.70) if gatilho else min(75.60, custeio_adm_bi * 1.04)
            outras_disc_bi = (84.76 * 0.90) if gatilho else min(86.0, outras_disc_bi * 1.02)
            gnd4_target_pct = 0.95 if scenario == "4C_EC143_Mais_Produtividade_Credito" else 0.85
            gnd4_bi = Y_bi * ((0.55 + ramp4 * (gnd4_target_pct - 0.55)) / 100.0)

            rec_extra_pct = ramp4 * 0.35 + min(1.0, step / 2.0) * 0.08  # +0,43% PIB a partir do Ano 4
            d_ptf_exog = (0.75 * ramp4) if scenario == "4C_EC143_Mais_Produtividade_Credito" else (0.15 * ramp4)
            d_spread_bonus = (4.0 * ramp4) if scenario == "4C_EC143_Mais_Produtividade_Credito" else (1.5 * ramp4)
            cred_target = 1.0

        elif scenario == "4B_EC143_Parcial_Asfixia":
            # Execução parcial (~40–45% do impacto oficial): Congresso/STF desidratam corte de gastos tributários
            # (+0,12% PIB), CIDE (+0,04% PIB) e perícias INSS/BPC (RGPS 2,55%, BPC 3,3%), mas corte linear de -30%
            # no custeio administrativo recai sobre a máquina pública e comprime GND 4 para 0,42% PIB!
            ramp4 = min(1.0, step / 4.0)
            rgps_bi *= 1.0255
            bpc_bi *= 1.033
            pessoal_bi *= (1.004 if gatilho else 1.008)
            bf_bi *= 1.002
            outras_obrig_bi *= 1.008
            custeio_adm_bi = (75.60 * 0.70) if gatilho else min(68.0, custeio_adm_bi * 1.02)
            outras_disc_bi = (84.76 * 0.93) if gatilho else 84.76
            gnd4_bi = Y_bi * (0.42 / 100.0) if gatilho else Y_bi * (0.50 / 100.0)
            rec_extra_pct = ramp4 * 0.12 + min(1.0, step / 2.0) * 0.04  # apenas +0,16% PIB
            d_ptf_exog = 0.0
            d_spread_bonus = 0.3 * ramp4
            cred_target = 0.30
        else:
            raise ValueError(f"Cenário desconhecido: {scenario}")

        obrig_tot_bi = rgps_bi + bpc_bi + pessoal_bi + bf_bi + fundeb_bi + sent_bi + outras_obrig_bi
        disc_tot_bi = custeio_adm_bi + gnd4_bi + outras_disc_bi
        desp_tot_bi = obrig_tot_bi + disc_tot_bi

        # Percentuais provisórios sobre o PIB do ano anterior (antes de resolver crescimento do ano)
        gnd4_pct = 100.0 * gnd4_bi / Y_bi
        transf_pct = 100.0 * (bpc_bi + bf_bi) / Y_bi
        custeio_pct = 100.0 * (pessoal_bi + custeio_adm_bi + outras_disc_bi) / Y_bi

        # Impulso fiscal anual (variação em % PIB de cada bloco)
        d_gnd4_pp = gnd4_pct - gnd4_pct_prev
        d_transf_pp = transf_pct - transf_pct_prev
        d_custeio_pp = custeio_pct - custeio_pct_prev
        d_rec_pp = rec_extra_pct - rec_exog_pct_prev

        gnd4_pct_prev = gnd4_pct
        transf_pct_prev = transf_pct
        custeio_pct_prev = custeio_pct
        rec_exog_pct_prev = rec_extra_pct

        # Asfixia administrativa: custeio adm. abaixo do piso histórico de 0,51% PIB gera perda de eficiência estatal (-0,25 p.p. PIB potencial)
        custeio_adm_pct_now = 100.0 * custeio_adm_bi / Y_bi
        asfixia_flag = 1 if custeio_adm_pct_now < 0.45 else 0
        asfixia_drag = -0.22 if (asfixia_flag and scenario == "4B_EC143_Parcial_Asfixia") else (-0.08 if asfixia_flag else 0.0)

        # Dinâmica macro (SFC vs. NK)
        cred_credib = min(cred_target, cred_credib + 0.22 * cred_target)
        imp_dem = (
            P["m_invest"] * d_gnd4_pp
            + P["m_transf"] * d_transf_pp
            + P["m_custeio"] * d_custeio_pp
            + P["m_receita"] * d_rec_pp
        )

        # Juro neutro endógeno (responde ao nível de DBGG, à credibilidade do ajuste e à melhora do primário)
        dd_from_0 = d - 83.70
        prim_prev = float(history[-1]["primario_rtn_pct_pib"])
        cred_r_cut = (2.10 if model_name == "Modelo_B_NK" else 0.75) * cred_credib
        prim_bonus = (0.45 if model_name == "Modelo_B_NK" else 0.15) * max(0.0, prim_prev + 0.27)
        debt_prem_nk = 0.10 * max(-15.0, min(35.0, dd_from_0)) if model_name == "Modelo_B_NK" else P["phi_d"] * max(-15.0, min(35.0, dd_from_0))
        r_star = max(2.2, r_star_0 + debt_prem_nk - cred_r_cut - prim_bonus - 0.30 * d_ptf_exog)

        # Hiato do produto
        gap_next = P["rho_gap"] * gap + imp_dem - (0.36 if model_name == "Modelo_B_NK" else 0.20) * (r - r_star) + 0.14 * d_spread_bonus
        gap = max(-5.5, min(5.5, gap_next))

        # Inflação e Juro Real
        e_pi = 0.65 * pi_meta + 0.35 * pi + (0.018 if model_name == "Modelo_B_NK" else P["psi_dpi"]) * max(0.0, dd_from_0) * (1.0 - 0.55 * cred_credib)
        pi = max(2.0, 0.40 * pi + 0.60 * e_pi + P["kappa_pi"] * gap - 0.35 * d_ptf_exog)
        r_target = r_star + (P["phi_pi"] - 1.0) * (pi - pi_meta) + 0.25 * gap
        r = max(1.8, 0.45 * r + 0.55 * r_target)

        # Crescimento do PIB e FBKF
        fbkf_pib = max(12.5, 0.55 * fbkf_pib + 0.45 * (
            16.22
            + (gnd4_pct - 0.55) * (1.0 + P["crowding_in_gnd4"])
            - P["eta_r_fbkf"] * (r - r_star_0)
            + 0.22 * d_spread_bonus
            + 0.45 * d_ptf_exog
        ))
        ind_va = max(11.0, 0.65 * ind_va + 0.35 * (13.58 + 0.35 * (fbkf_pib - 16.22) + 0.45 * d_ptf_exog + 0.12 * d_spread_bonus - 0.08 * (r - r_star_0)))

        g_pot = max(0.6, g_pot_0 + d_ptf_exog + P["lambda_gnd4_pot"] * (gnd4_pct - 0.55) + 0.08 * (fbkf_pib - 16.22) + P["histerese_pot"] * min(0.0, gap) + asfixia_drag)
        g_pib = max(-3.5, g_pot + 0.55 * (gap - (history[-1]["g_pib_pct"] - g_pot_0 if step == 1 else 0.0) * 0.0) + 0.35 * gap)
        # Limpar relação g_pib = g_pot + mudança do hiato
        gap_prev = 0.0 if step == 1 else (history[-1].get("_gap", 0.0))
        g_pib = max(-3.5, g_pot + (gap - gap_prev))

        Y_bi = Y_bi * (1.0 + g_pib / 100.0)
        Y_idx = Y_idx * (1.0 + g_pib / 100.0)

        # Receita, Despesa, Primário e DBGG exatos sobre o PIB do ano!
        rec_liq_pct = rec_liq_pct_base + rec_extra_pct + P["tau_auto"] * (gap / 100.0) * 100.0 * 0.25
        desp_prim_pct = 100.0 * desp_tot_bi / Y_bi
        prim_rtn_pct = rec_liq_pct - desp_prim_pct
        prim_consol_pct = prim_rtn_pct + spread_consol_rtn

        d_new = ((1.0 + r / 100.0) / (1.0 + g_pib / 100.0)) * d - prim_consol_pct
        if ano_estab_dbgg is None and d_new <= d + 0.05:
            ano_estab_dbgg = yr
        d = min(180.0, max(40.0, d_new))

        # Renda real dos 40% mais pobres: cresce com PIB real + variação de transferências focalizadas (BPC+BF) - inflação excedente
        p40_growth = 0.90 * g_pib + 4.5 * d_transf_pp - 0.25 * max(0.0, pi - pi_meta)
        p40_idx = p40_idx * (1.0 + p40_growth / 100.0)

        history.append({
            "ano": yr,
            "cenario": scenario,
            "modelo": model_name,
            "gatilho_ativo": gatilho,
            "Y_idx": round(Y_idx, 2),
            "g_pib_pct": round(g_pib, 2),
            "fbkf_pib_pct": round(fbkf_pib, 2),
            "ind_va_pct": round(ind_va, 2),
            "ipca_pct": round(pi, 2),
            "juro_real_pct": round(r, 2),
            "rec_liq_pct_pib": round(rec_liq_pct, 2),
            "desp_prim_pct_pib": round(desp_prim_pct, 2),
            "primario_rtn_pct_pib": round(prim_rtn_pct, 2),
            "primario_consol_pct_pib": round(prim_consol_pct, 2),
            "dbgg_pct_pib": round(d, 2),
            "custeio_adm_pct_pib": round(100.0 * custeio_adm_bi / Y_bi, 2),
            "gnd4_pct_pib": round(100.0 * gnd4_bi / Y_bi, 2),
            "obrig_pct_desp": round(100.0 * obrig_tot_bi / desp_tot_bi, 2),
            "renda_40pobres_idx": round(p40_idx, 2),
            "risco_asfixia_custeio": asfixia_flag,
            "_gap": gap,
            "_prim_rtn_bi": round(Y_bi * (prim_rtn_pct / 100.0), 1),
        })

    # Remover chaves privadas da cópia exportável e retornar também primário em R$ bi para cálculo da economia acumulada em 10 anos
    prim_bi_10a = sum(r.get("_prim_rtn_bi", 0.0) for r in history[1:])
    clean_hist = [{k: v for k, v in r.items() if not k.startswith("_")} for r in history]
    return {
        "cenario": scenario,
        "modelo": model_name,
        "anos_gatilho_ativo": anos_gatilho_ativo,
        "ano_estabilizacao_dbgg": ano_estab_dbgg,
        "primario_rtn_acum_10a_bi": round(prim_bi_10a, 1),
        "final_2036": clean_hist[-1],
        "trajetoria": clean_hist,
    }


def run_block4_ec143_projections(df: pd.DataFrame) -> Dict[str, Any]:
    scenarios = [
        "Base_LC200_sem_EC143",
        "4A_EC143_Execucao_Plena",
        "4B_EC143_Parcial_Asfixia",
        "4C_EC143_Mais_Produtividade_Credito",
    ]
    all_traj = []
    summary_rows = []
    results_map: Dict[Tuple[str, str], Dict[str, Any]] = {}

    for model_name in ["Modelo_A_SFC", "Modelo_B_NK"]:
        for sc in scenarios:
            res = simulate_ec143_2027_2036(df, sc, model_name)
            results_map[(model_name, sc)] = res
            all_traj.extend(res["trajetoria"])

        base_res = results_map[(model_name, "Base_LC200_sem_EC143")]
        base_f = base_res["final_2036"]
        for sc in scenarios:
            res = results_map[(model_name, sc)]
            f = res["final_2036"]
            econ_10a_bi = round(res["primario_rtn_acum_10a_bi"] - base_res["primario_rtn_acum_10a_bi"], 1)
            summary_rows.append({
                "modelo": model_name,
                "cenario": sc,
                "economia_primaria_10a_vs_base_bi": econ_10a_bi,
                "anos_gatilho_ativo_em_10": res["anos_gatilho_ativo"],
                "ano_estabilizacao_dbgg": res["ano_estabilizacao_dbgg"] if res["ano_estabilizacao_dbgg"] else "Não estabiliza",
                "Y_2036_idx": f["Y_idx"],
                "dPIB_2036_vs_base_pct": round(100.0 * (f["Y_idx"] / base_f["Y_idx"] - 1.0), 2),
                "fbkf_2036_pct": f["fbkf_pib_pct"],
                "ind_va_2036_pct": f["ind_va_pct"],
                "juro_real_2036_pct": f["juro_real_pct"],
                "ipca_2036_pct": f["ipca_pct"],
                "primario_rtn_2036_pct": f["primario_rtn_pct_pib"],
                "dbgg_2036_pct": f["dbgg_pct_pib"],
                "dDBGG_2036_vs_base_pp": round(f["dbgg_pct_pib"] - base_f["dbgg_pct_pib"], 2),
                "custeio_adm_2036_pct": f["custeio_adm_pct_pib"],
                "gnd4_2036_pct": f["gnd4_pct_pib"],
                "renda40_2036_idx": f["renda_40pobres_idx"],
                "dRenda40_2036_vs_base_pct": round(100.0 * (f["renda_40pobres_idx"] / base_f["renda_40pobres_idx"] - 1.0), 2),
            })

    pd.DataFrame(all_traj).to_csv(OUT_DIR / "bloco4_projecoes_ec143_2027_2036.csv", index=False)
    pd.DataFrame(summary_rows).to_csv(OUT_DIR / "bloco4_resumo_2036_sfc_vs_nk.csv", index=False)

    return {
        "resumo_2036": summary_rows,
        "trajetorias": {f"{m}__{s}": results_map[(m, s)]["trajetoria"] for (m, s) in results_map},
    }


# =============================================================================
# PAINEL VISUAL AUTOCONTIDO EM HTML + SVG PURO (ZERO CDNs)
# =============================================================================
def svg_line_chart(
    x_labels: List[str],
    series_list: List[Dict[str, Any]],
    title: str,
    y_label: str,
    width: int = 560,
    height: int = 255,
    ref_line: float | None = None,
) -> str:
    ml, mr, mt, mb = 56, 18, 34, 48
    pw, ph = width - ml - mr, height - mt - mb
    vals = []
    for s in series_list:
        vals.extend([v for v in s["values"] if v is not None and not (isinstance(v, float) and math.isnan(v))])
    if ref_line is not None:
        vals.append(ref_line)
    ymin, ymax = min(vals), max(vals)
    if abs(ymax - ymin) < 1e-6:
        ymin, ymax = ymin - 1.0, ymax + 1.0
    pad = 0.08 * (ymax - ymin)
    ymin -= pad
    ymax += pad
    n = len(x_labels)

    def sx(i: int) -> float:
        return ml + (i / max(1, n - 1)) * pw

    def sy(v: float) -> float:
        return mt + (1.0 - (v - ymin) / (ymax - ymin)) * ph

    parts = [
        f'<svg viewBox="0 0 {width} {height}" width="100%" role="img" aria-label="{title}">',
        f'<rect x="0" y="0" width="{width}" height="{height}" rx="8" fill="#ffffff" stroke="#e2e8f0"/>',
        f'<text x="{ml}" y="20" font-size="11.6" font-weight="700" fill="#0f172a">{title}</text>',
        f'<text x="{width - mr}" y="20" text-anchor="end" font-size="9.5" fill="#64748b">{y_label}</text>',
    ]
    for k in range(5):
        v = ymin + (k / 4.0) * (ymax - ymin)
        y = sy(v)
        parts.append(f'<line x1="{ml}" y1="{y:.1f}" x2="{width - mr}" y2="{y:.1f}" stroke="#f1f5f9"/>')
        parts.append(f'<text x="{ml - 6}" y="{y + 3.5:.1f}" text-anchor="end" font-size="9" fill="#64748b">{v:.1f}</text>')
    if ref_line is not None and ymin <= ref_line <= ymax:
        yr = sy(ref_line)
        parts.append(f'<line x1="{ml}" y1="{yr:.1f}" x2="{width - mr}" y2="{yr:.1f}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4,3"/>')
    for s in series_list:
        pts = [f"{sx(i):.1f},{sy(v):.1f}" for i, v in enumerate(s["values"]) if v is not None]
        dash = f' stroke-dasharray="{s["dash"]}"' if s.get("dash") else ""
        parts.append(f'<polyline fill="none" stroke="{s["color"]}" stroke-width="{s.get("width", 2.2)}"{dash} points="{" ".join(pts)}"/>')
    step = max(1, (n - 1) // 6)
    idxs = list(range(0, n, step))
    if (n - 1) not in idxs:
        idxs.append(n - 1)
    for i in idxs:
        parts.append(f'<text x="{sx(i):.1f}" y="{mt + ph + 15}" text-anchor="middle" font-size="9" fill="#475569">{x_labels[i]}</text>')
    lx, ly = ml, height - 10
    for s in series_list:
        dash = f' stroke-dasharray="{s["dash"]}"' if s.get("dash") else ""
        parts.append(f'<line x1="{lx}" y1="{ly - 3}" x2="{lx + 12}" y2="{ly - 3}" stroke="{s["color"]}" stroke-width="2.3"{dash}/>')
        parts.append(f'<text x="{lx + 15}" y="{ly}" font-size="8.6" fill="#334155">{s["name"]}</text>')
        lx += 20 + len(s["name"]) * 4.8
    parts.append("</svg>")
    return "\n".join(parts)


def generate_html_estudo04(df: pd.DataFrame, b2: Dict[str, Any], b3: Dict[str, Any], b4: Dict[str, Any]) -> None:
    anos_hist = [str(a) for a in df["ano_ref"].tolist()]
    c_b1_1 = svg_line_chart(
        anos_hist,
        [
            {"name": "Receita Líquida (% PIB)", "values": df["receita_liquida_pct_pib"].tolist(), "color": "#059669"},
            {"name": "Despesa Primária (% PIB)", "values": df["despesa_primaria_pct_pib"].tolist(), "color": "#dc2626"},
            {"name": "Obrigatórias (% PIB)", "values": df["obrigatorias_total_pct_pib"].tolist(), "color": "#d97706", "dash": "5,3"},
        ],
        "Bloco 1: Receita Líquida vs. Despesa Primária e Obrigatórias (RTN)",
        "% PIB",
    )
    c_b1_2 = svg_line_chart(
        anos_hist,
        [
            {"name": "DBGG BCB (% PIB)", "values": df["dbgg_bcb_pct_pib"].tolist(), "color": "#1d4ed8"},
            {"name": "Juros Nominais BCB (x10, % PIB)", "values": (df["juros_nominais_consol_bcb_pct_pib"] * 10.0).tolist(), "color": "#dc2626", "dash": "4,3"},
        ],
        "Bloco 1: DBGG (% PIB) vs. Conta de Juros Nominais (x10)",
        "% PIB / x10",
    )

    # Bloco 2: Shutdown e DBGG EC 95 Rígida
    sd_df = pd.DataFrame(b2["compressao_shutdown"])
    c_b2_1 = svg_line_chart(
        [str(a) for a in sd_df["ano"].tolist()],
        [
            {"name": "Discricionárias Realizadas", "values": sd_df["disc_realizada_bi"].tolist(), "color": "#1d4ed8"},
            {"name": "Sobra c/ Obrig. (sem extraord.)", "values": sd_df["disc_sobra_sem_extra_bi"].tolist(), "color": "#dc2626"},
            {"name": "Sobra s/ Bolsa Fam. ampliado", "values": sd_df["disc_sobra_obrig_organica_bi"].tolist(), "color": "#d97706", "dash": "5,3"},
        ],
        "Bloco 2 (EC 95 Rígida): Compressão das Discricionárias → Risco de Shutdown",
        "R$ bi Out/2026",
        ref_line=80.0,
    )
    b2_df = pd.DataFrame(b2["completo"])
    s2b_sfc = b2_df[(b2_df["variante"] == "2B_EC95_Rigida_Pos_Pandemia_2021_2026") & (b2_df["modelo"] == "Modelo_A_SFC")].sort_values("ano")
    s2b_nk = b2_df[(b2_df["variante"] == "2B_EC95_Rigida_Pos_Pandemia_2021_2026") & (b2_df["modelo"] == "Modelo_B_NK")].sort_values("ano")
    c_b2_2 = svg_line_chart(
        [str(a) for a in s2b_sfc["ano"].tolist()],
        [
            {"name": "DBGG Realizada", "values": s2b_sfc["dbgg_real_pct"].tolist(), "color": "#0f172a", "dash": "4,3"},
            {"name": "EC 95 Pós-2020 (SFC)", "values": s2b_sfc["dbgg_cf_pct"].tolist(), "color": "#059669"},
            {"name": "EC 95 Pós-2020 (NK)", "values": s2b_nk["dbgg_cf_pct"].tolist(), "color": "#d97706"},
        ],
        "Bloco 2 (Variante 2B): DBGG Realizada vs. EC 95 Rígida Pós-Pandemia",
        "% PIB",
    )

    # Bloco 3: PEC Transição vs. LC 200
    b3_df = pd.DataFrame(b3["completo"])
    s3a_nk = b3_df[(b3_df["variante"] == "3A_Transicao_Recorrente_6pct_aa") & (b3_df["modelo"] == "Modelo_B_NK")].sort_values("ano")
    s3b_nk = b3_df[(b3_df["variante"] == "3B_Transicao_Forte_10pct_aa") & (b3_df["modelo"] == "Modelo_B_NK")].sort_values("ano")
    s3b_sfc = b3_df[(b3_df["variante"] == "3B_Transicao_Forte_10pct_aa") & (b3_df["modelo"] == "Modelo_A_SFC")].sort_values("ano")
    c_b3_1 = svg_line_chart(
        [str(a) for a in s3a_nk["ano"].tolist()],
        [
            {"name": "LC 200 Realizada", "values": s3a_nk["dbgg_real_pct"].tolist(), "color": "#0f172a", "dash": "4,3"},
            {"name": "Transição +6% a.a. (NK)", "values": s3a_nk["dbgg_cf_pct"].tolist(), "color": "#d97706"},
            {"name": "Transição +10% a.a. (NK)", "values": s3b_nk["dbgg_cf_pct"].tolist(), "color": "#dc2626"},
            {"name": "Transição +10% a.a. (SFC)", "values": s3b_sfc["dbgg_cf_pct"].tolist(), "color": "#059669"},
        ],
        "Bloco 3: DBGG — LC 200 Realizada vs. Continuação da PEC da Transição",
        "% PIB",
    )

    # Bloco 4: Projeções EC 143/2026 (2026–2036) em SFC e NK
    tr4 = b4["trajetorias"]
    anos_fut = [str(r["ano"]) for r in tr4["Modelo_B_NK__Base_LC200_sem_EC143"]]

    def b4_chart(model_prefix: str, key: str, title: str, unit: str, ref: float | None = None) -> str:
        return svg_line_chart(
            anos_fut,
            [
                {"name": "Base LC 200", "values": [r[key] for r in tr4[f"{model_prefix}__Base_LC200_sem_EC143"]], "color": "#64748b", "dash": "4,3"},
                {"name": "4A EC143 Plena", "values": [r[key] for r in tr4[f"{model_prefix}__4A_EC143_Execucao_Plena"]], "color": "#2563eb"},
                {"name": "4B EC143 Parcial", "values": [r[key] for r in tr4[f"{model_prefix}__4B_EC143_Parcial_Asfixia"]], "color": "#dc2626"},
                {"name": "4C EC143+PTF", "values": [r[key] for r in tr4[f"{model_prefix}__4C_EC143_Mais_Produtividade_Credito"]], "color": "#059669"},
            ],
            title,
            unit,
            ref_line=ref,
        )

    c_b4_1 = b4_chart("Modelo_B_NK", "dbgg_pct_pib", "Bloco 4 (Modelo B — NK): DBGG 2026–2036 sob EC 143/2026", "% PIB", ref=83.7)
    c_b4_2 = b4_chart("Modelo_A_SFC", "dbgg_pct_pib", "Bloco 4 (Modelo A — SFC): DBGG 2026–2036 sob EC 143/2026", "% PIB", ref=83.7)
    c_b4_3 = b4_chart("Modelo_B_NK", "Y_idx", "Bloco 4 (Modelo B — NK): PIB Acumulado 2026–2036 (2026=100)", "Índice")
    c_b4_4 = b4_chart("Modelo_A_SFC", "Y_idx", "Bloco 4 (Modelo A — SFC): PIB Acumulado 2026–2036 (2026=100)", "Índice")

    html = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Brasil Economia — Estudo 04: Regimes Fiscais (2016–2026) &amp; EC 143/2026 (2027–2036)</title>
<style>
  :root {{ --bg:#f8fafc; --card:#fff; --ink:#0f172a; --muted:#475569; --accent:#1d4ed8; --border:#e2e8f0; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--ink); }}
  header {{ background:#0f172a; color:#f8fafc; padding:20px 28px; border-bottom:4px solid var(--accent); }}
  header h1 {{ margin:0 0 6px; font-size:20px; }}
  header p {{ margin:0; color:#cbd5e1; font-size:13px; }}
  .container {{ max-width:1240px; margin:0 auto; padding:20px; }}
  .tabs {{ display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px; }}
  .tab-btn {{ border:1px solid var(--border); background:#fff; color:var(--muted); padding:10px 15px; border-radius:8px; cursor:pointer; font-weight:600; font-size:13px; }}
  .tab-btn.active {{ background:var(--accent); color:#fff; border-color:var(--accent); }}
  .tab-panel {{ display:none; }}
  .tab-panel.active {{ display:block; }}
  .grid-2 {{ display:grid; grid-template-columns:repeat(auto-fit, minmax(460px, 1fr)); gap:16px; }}
  .card {{ background:var(--card); border:1px solid var(--border); border-radius:10px; padding:14px; }}
  .note {{ background:#eff6ff; border-left:4px solid var(--accent); padding:10px 14px; border-radius:6px; font-size:12.5px; color:#1e3a8a; margin:0 0 14px; }}
  footer {{ text-align:center; padding:16px; font-size:12px; color:#64748b; }}
</style>
</head>
<body>
<header>
  <h1>Brasil Economia — Estudo 04: Regimes Fiscais (2016–2026) &amp; Projeção EC 143/2026 (2027–2036)</h1>
  <p>RTN/Tesouro Nacional (R$ bi Out/2026) + BCB + IBGE · Todos os cenários testados em Modelo A (SFC) vs. Modelo B (NK)</p>
</header>
<div class="container">
  <div class="tabs">
    <button class="tab-btn active" onclick="openTab('t1', this)">Bloco 1: Realizado (2015–2026)</button>
    <button class="tab-btn" onclick="openTab('t2', this)">Bloco 2: Contrafactual EC 95 Rígida</button>
    <button class="tab-btn" onclick="openTab('t3', this)">Bloco 3: PEC Transição vs. LC 200</button>
    <button class="tab-btn" onclick="openTab('t4', this)">Bloco 4: EC 143/2026 (2027–2036)</button>
  </div>
  <div id="t1" class="tab-panel active">
    <div class="note"><strong>Paradoxo do Arcabouço (2024–2026):</strong> Déficit primário RTN recuou para -0,27% PIB com receita líquida recorde (18,88% PIB), mas juros nominais de 8,99% PIB elevaram a DBGG de 73,8% (2023) para 83,7% (out/2026).</div>
    <div class="grid-2"><div class="card">{c_b1_1}</div><div class="card">{c_b1_2}</div></div>
  </div>
  <div id="t2" class="tab-panel">
    <div class="note"><strong>Contrafactual EC 95 Rígida:</strong> Linha tracejada cinza (R$ 80 bi) marca o limiar de <em>shutdown</em> operacional das discricionárias federais (custeio + mínimos discricionários).</div>
    <div class="grid-2"><div class="card">{c_b2_1}</div><div class="card">{c_b2_2}</div></div>
  </div>
  <div id="t3" class="tab-panel">
    <div class="note"><strong>Contrafactual PEC da Transição (2024–2026):</strong> Compara a trajetória da DBGG sob LC 200 realizada contra a extrapolação de +6% e +10% reais a.a. sobre a base recorrente de 2023 (ex-precatórios extraordinários).</div>
    <div class="grid-2"><div class="card">{c_b3_1}</div></div>
  </div>
  <div id="t4" class="tab-panel">
    <div class="note"><strong>Projeção EC 143/2026 (2027–2036):</strong> Como a DBGG saltou de 78,64% (2025) para 83,70% (out/2026), o gatilho dispara imediatamente em 2027. Compara Execução Plena (4A), Execução Parcial/Asfixia (4B) e Sinergia PTF+Crédito (4C) sob NK e SFC.</div>
    <div class="grid-2">
      <div class="card">{c_b4_1}</div>
      <div class="card">{c_b4_2}</div>
      <div class="card">{c_b4_3}</div>
      <div class="card">{c_b4_4}</div>
    </div>
  </div>
</div>
<footer>Gerado automaticamente por <code>estudos/04_regimes_fiscais_2016_2036/scripts/simular_regimes_fiscais.py</code></footer>
<script>
function openTab(id, btn){{
  document.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  btn.classList.add('active');
}}
</script>
</body>
</html>
"""
    (OUT_DIR / "painel_visual_estudo04.html").write_text(html, encoding="utf-8")


# =============================================================================
# EXECUÇÃO PRINCIPAL
# =============================================================================
def main() -> None:
    t0 = time.perf_counter()
    df = pd.read_csv(DATA_DIR / "painel_regimes_fiscais_rtn_2015_2026.csv")
    df = df.sort_values("ano_ref").reset_index(drop=True)

    b1 = run_block1_realizado(df)
    b2 = run_block2_ec95_counterfactuals(df)
    b3 = run_block3_transicao_vs_lc200(df)
    b4 = run_block4_ec143_projections(df)
    generate_html_estudo04(df, b2, b3, b4)

    out = {
        "metadados": {
            "estudo": "04_regimes_fiscais_2016_2036",
            "seed": SEED,
            "tempo_total_ms": round((time.perf_counter() - t0) * 1000.0, 2),
        },
        "parametros_modelos": {"Modelo_A_SFC": PARAMS_SFC, "Modelo_B_NK": PARAMS_NK},
        "bloco1_realizado": b1,
        "bloco2_ec95": b2,
        "bloco3_transicao_vs_lc200": b3,
        "bloco4_ec143_2027_2036": b4,
    }
    with open(OUT_DIR / "resultados_estudo04.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)

    print("=== ESTUDO 04 CONCLUÍDO COM SUCESSO ===")
    print(f"Tempo total: {out['metadados']['tempo_total_ms']:.1f} ms")


if __name__ == "__main__":
    main()
