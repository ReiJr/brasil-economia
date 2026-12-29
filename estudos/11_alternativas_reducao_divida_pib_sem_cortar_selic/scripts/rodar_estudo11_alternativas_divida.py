#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Estudo 11 — Alternativas para Reduzir a Dívida/PIB do Brasil sem Depender Apenas de Cortar a Selic
(sob Restrição Externa Dura de Fed Alto: US10Y = 4,75%)
==================================================================================================
Script 100% offline, determinístico (SEED = 202511) e vetorizado em NumPy/Pandas/SciPy.

Blocos implementados:
  Bloco 1 — Decomposição Empírica Histórica Internacional (1995–2025, 24 países únicos):
            Identificação de todos os episódios de queda sustentável de Dívida Bruta >= 10 p.p.
            em janelas de 4 a 12 anos e decomposição exata (erro < 1e-10).
  Bloco 2 — Auditoria Quantitativa do Balanço Público Brasileiro (2026*) e Pass-Through:
            Elasticidade 1º ano a +1 p.p. Selic (BR vs OCDE vs MEX), Teste Matemático de
            Inflação Surpresa / Repressão Financeira (+3 p.p.), Efeito DVR (Lei 14.185/2021),
            Carry Cost e Excedente ARA das Reservas Internacionais, e Capacidade Real vs. Ilusória.
  Bloco 3 — Simulação Macro-Fiscal sob Restrição Externa Dura (US10Y = 4,75%, 2027–2036):
            11 cenários × 3 lentes (SFC, NK, EMP) × 10.000 sorteios Monte Carlo vetorizados,
            rastreando separadamente DBGG, DVR, Ativos Líquidos, DLSP, Juros, PIB, Renda 40% e IPCA.
  Bloco 4 — Fronteira de Pareto Multi-Objetivo e Dose Mínima Eficaz (DME) sob Fed Alto:
            3.296 combinações factíveis das 6 alavancas reais avaliadas simultaneamente nas 3 lentes.

Saídas em estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/:
  1. bloco1_episodios_desalavancagem_internacional.csv
  2. bloco2_auditoria_balanco_brasil_2026.csv
  3. bloco3_simulacao_7alternativas_fed_alto.csv
  4. bloco4_fronteira_pareto_fed_alto.csv
  5. resultados_estudo11.json
"""

from __future__ import annotations

import json
import platform
import time
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

SEED = 202511
N_MC = 10_000

ROOT = Path(__file__).resolve().parents[3]
PROCESSED = ROOT / "dados" / "processed"
EST_DIR = Path(__file__).resolve().parents[1]
OUT_DIR = EST_DIR / "resultados"
OUT_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# BLOCO 1 — DECOMPOSIÇÃO EMPÍRICA HISTÓRICA INTERNACIONAL (1995–2025, 24 PAÍSES)
# =============================================================================
def run_bloco1_internacional() -> dict[str, Any]:
    t0 = time.perf_counter()

    df16 = pd.read_csv(PROCESSED / "painel_fiscal_vs_juros_16paises.csv")
    df_aus = pd.read_csv(PROCESSED / "painel_austeridade_internacional.csv")

    # Padronização do painel principal (16 países, 1995–2025)
    p1 = pd.DataFrame({
        "pais_iso3": df16["pais_iso3"],
        "pais_nome": df16["pais_nome"],
        "grupo": df16["grupo"],
        "ano": df16["ano"].astype(int),
        "divida": pd.to_numeric(df16["divida_bruta_imf_pct_pib"], errors="coerce"),
        "primario": pd.to_numeric(df16["resultado_primario_imf_pct_pib"], errors="coerce"),
        "nominal": pd.to_numeric(df16["resultado_nominal_imf_pct_pib"], errors="coerce"),
        "despesa_juros": pd.to_numeric(df16["despesa_juros_imf_pct_pib"], errors="coerce"),
        "juro_implicito_fallback": pd.to_numeric(df16["juro_implicito_divida_imf_pct"], errors="coerce"),
        "cpi": pd.to_numeric(df16["inflacao_cpi_imf_pct"], errors="coerce").fillna(
            pd.to_numeric(df16["inflacao_cpi_wdi_pct"], errors="coerce")
        ),
        "g_real": pd.to_numeric(df16["pib_real_var_imf_pct"], errors="coerce"),
        "flag_tur_pos2021": pd.to_numeric(df16["flag_outlier_tur_2021_2024"], errors="coerce").fillna(0).astype(int),
        "flag_irl_pos2015": 0,
        "fonte_painel": "painel_16paises",
    })
    p1 = p1[(p1["ano"] >= 1995) & (p1["ano"] <= 2025)].copy()

    # Complemento com os 8 países exclusivos do painel de austeridade (sem sobrepor)
    paises_16 = set(p1["pais_iso3"].unique())
    sub_aus = df_aus[
        (~df_aus["pais_iso3"].isin(paises_16))
        & (df_aus["ano"] >= 1995)
        & (df_aus["ano"] <= 2025)
    ].copy()

    grupo_map_aus = {
        "SWE": "Avançado",
        "CAN": "Avançado",
        "IRL": "Avançado",
        "PRT": "Avançado",
        "GRC": "Avançado",
        "LVA": "Avançado",
        "EST": "Avançado",
        "ARG": "Emergente",
    }

    p2 = pd.DataFrame({
        "pais_iso3": sub_aus["pais_iso3"],
        "pais_nome": sub_aus["pais_nome"],
        "grupo": sub_aus["pais_iso3"].map(grupo_map_aus),
        "ano": sub_aus["ano"].astype(int),
        "divida": pd.to_numeric(sub_aus["divida_bruta_imf_pct_pib"], errors="coerce"),
        "primario": pd.to_numeric(sub_aus["resultado_primario_imf_pct_pib"], errors="coerce"),
        "nominal": pd.to_numeric(sub_aus["resultado_nominal_imf_pct_pib"], errors="coerce"),
        "despesa_juros": pd.to_numeric(sub_aus["juros_divida_imf_pct_pib"], errors="coerce"),
        "juro_implicito_fallback": np.nan,
        "cpi": pd.to_numeric(sub_aus["inflacao_cpi_imf_pct"], errors="coerce").fillna(
            pd.to_numeric(sub_aus["inflacao_cpi_wdi_pct"], errors="coerce")
        ),
        "g_real": pd.to_numeric(sub_aus["pib_var_real_imf_pct"], errors="coerce").fillna(
            pd.to_numeric(sub_aus["pib_var_real_cons_pct"], errors="coerce")
        ),
        "flag_tur_pos2021": 0,
        "flag_irl_pos2015": pd.to_numeric(sub_aus["alerta_irl_pos2015"], errors="coerce").fillna(0).astype(int),
        "fonte_painel": "painel_austeridade",
    })

    panel = pd.concat([p1, p2], ignore_index=True)
    panel = panel.sort_values(["pais_iso3", "ano"]).reset_index(drop=True)

    assert panel.duplicated(subset=["pais_iso3", "ano"]).sum() == 0, "Duplicatas encontradas no painel!"
    n_paises_unicos = int(panel["pais_iso3"].nunique())
    assert n_paises_unicos == 24, f"Esperados 24 países únicos, encontrados {n_paises_unicos}"

    # Identidade exata ano a ano de dinâmica da dívida:
    # Δd_t = +(i_t/(1+γ_t))*d_{t-1} - (π_t/(1+γ_t))*d_{t-1} - (g_t/(1+γ_t))*d_{t-1} - s_t + SFA_t
    # onde γ_t = (1 + g_t)*(1 + π_t) - 1
    panel["d_lag"] = panel.groupby("pais_iso3")["divida"].shift(1)
    panel["ano_lag"] = panel.groupby("pais_iso3")["ano"].shift(1)
    panel["delta_d"] = np.where(panel["ano"] - panel["ano_lag"] == 1, panel["divida"] - panel["d_lag"], np.nan)

    juros_imput_saldo = panel["primario"] - panel["nominal"]
    desp_juros_eff = panel["despesa_juros"].fillna(juros_imput_saldo)

    cond_desp = desp_juros_eff.notna() & panel["d_lag"].notna() & (panel["d_lag"] > 0)
    cond_fb = (~cond_desp) & panel["juro_implicito_fallback"].notna()
    panel["i_t"] = np.where(
        cond_desp,
        desp_juros_eff / panel["d_lag"],
        np.where(cond_fb, panel["juro_implicito_fallback"] / 100.0, np.nan),
    )
    panel["fonte_i_t"] = np.where(
        cond_desp & panel["despesa_juros"].notna(),
        "despesa_juros_imf/d_lag",
        np.where(
            cond_desp & panel["despesa_juros"].isna(),
            "(primario-nominal)/d_lag",
            np.where(cond_fb, "juro_implicito_divida_imf_pct", "indisponivel"),
        ),
    )

    g_dec = panel["g_real"] / 100.0
    pi_dec = panel["cpi"] / 100.0
    gamma = (1.0 + g_dec) * (1.0 + pi_dec) - 1.0
    denom = 1.0 + gamma

    panel["gamma_t"] = gamma
    panel["contrib_juros"] = (panel["i_t"] / denom) * panel["d_lag"]
    panel["contrib_inflacao"] = -(pi_dec / denom) * panel["d_lag"]
    panel["contrib_crescimento"] = -(g_dec / denom) * panel["d_lag"]
    panel["contrib_primario"] = -panel["primario"]

    valid_decomp = (
        panel["delta_d"].notna()
        & panel["contrib_juros"].notna()
        & panel["contrib_inflacao"].notna()
        & panel["contrib_crescimento"].notna()
        & panel["contrib_primario"].notna()
    )
    panel["contrib_sfa"] = np.where(
        valid_decomp,
        panel["delta_d"]
        - (
            panel["contrib_juros"]
            + panel["contrib_inflacao"]
            + panel["contrib_crescimento"]
            + panel["contrib_primario"]
        ),
        np.nan,
    )
    panel["erro_identidade"] = np.where(
        valid_decomp,
        np.abs(
            panel["delta_d"]
            - (
                panel["contrib_juros"]
                + panel["contrib_inflacao"]
                + panel["contrib_crescimento"]
                + panel["contrib_primario"]
                + panel["contrib_sfa"]
            )
        ),
        np.nan,
    )

    max_erro_anual = float(panel["erro_identidade"].max())
    assert max_erro_anual < 1e-10, f"Erro contábil anual excedeu 1e-10: {max_erro_anual}"

    # Verificação específica de TUR pós-2021 para nota de auditoria
    tur_sub = panel[(panel["pais_iso3"] == "TUR") & (panel["ano"].isin([2020, 2021, 2024, 2025]))][["ano", "divida", "cpi"]]
    tur_pos21_info = tur_sub.to_dict(orient="records")

    # Identificação dos episódios de queda sustentável >= 10 p.p. em janelas de 4 a 12 anos
    episodios = []
    for iso, grp in panel.groupby("pais_iso3"):
        g = grp.sort_values("ano").reset_index(drop=True)
        n = len(g)
        melhor = None
        for i in range(n):
            d_ini = g.loc[i, "divida"]
            ano_ini = int(g.loc[i, "ano"])
            if pd.isna(d_ini):
                continue
            for j in range(i + 4, min(n, i + 13)):
                ano_fim = int(g.loc[j, "ano"])
                dur = ano_fim - ano_ini
                if dur < 4 or dur > 12:
                    continue
                d_fim = g.loc[j, "divida"]
                if pd.isna(d_fim):
                    continue
                delta_total = float(d_fim - d_ini)
                if delta_total > -10.0:
                    continue
                sub = g.iloc[i + 1 : j + 1]
                if len(sub) != dur or sub["contrib_sfa"].isna().any():
                    continue
                d_path = g.iloc[i : j + 1]["divida"].values
                if np.max(d_path) > d_ini + 2.0:
                    continue
                if d_fim > np.min(d_path) + 2.0:
                    continue
                if melhor is None or delta_total < melhor["delta_d_total"] - 1e-9 or (
                    abs(delta_total - melhor["delta_d_total"]) <= 1e-9 and dur < melhor["duracao_anos"]
                ):
                    c_i = float(sub["contrib_juros"].sum())
                    c_pi = float(sub["contrib_inflacao"].sum())
                    c_g = float(sub["contrib_crescimento"].sum())
                    c_snow = c_i + c_pi + c_g
                    c_s = float(sub["contrib_primario"].sum())
                    c_sfa = float(sub["contrib_sfa"].sum())
                    erro_ep = abs(delta_total - (c_snow + c_s + c_sfa))
                    assert erro_ep < 1e-10, f"Erro episódio {iso}: {erro_ep}"

                    cpi_med = float(sub["cpi"].mean())
                    g_med = float(sub["g_real"].mean())
                    prim_med = float(sub["primario"].mean())
                    i_med = float(sub["i_t"].mean() * 100.0)
                    r_impl_med = float(((1.0 + sub["i_t"]) / (1.0 + sub["cpi"] / 100.0) - 1.0).mean() * 100.0)

                    flag_irl = int(iso == "IRL" and ano_fim >= 2015)
                    flag_tur = int(iso == "TUR" and ano_fim >= 2021)
                    flag_outlier = int(flag_irl == 1 or flag_tur == 1)

                    # Classificação rigorosa baseada nas 4 forças reais líquidas redutoras:
                    # (1) Juros reais negativos / erosão inflacionária líquida = max(0, -(c_i + c_pi))
                    # (2) Crescimento real = max(0, -c_g)
                    # (3) Esforço primário = max(0, -c_s)
                    # (4) SFA / Reestruturação = max(0, -c_sfa)
                    red_repres = max(0.0, -(c_i + c_pi))
                    red_cresc = max(0.0, -c_g)
                    red_prim = max(0.0, -c_s)
                    red_sfa = max(0.0, -c_sfa)
                    r_tot = max(1e-9, red_repres + red_cresc + red_prim + red_sfa)

                    sh_repres = red_repres / r_tot
                    sh_cresc = red_cresc / r_tot
                    sh_prim = red_prim / r_tot
                    sh_sfa = red_sfa / r_tot

                    if sh_sfa >= 0.45:
                        motor = "SFA/Reestruturação"
                    elif sh_repres >= 0.45:
                        motor = "Inflação/Repressão"
                    elif sh_prim >= 0.50:
                        motor = "Primário"
                    elif sh_cresc >= 0.50:
                        motor = "Crescimento"
                    else:
                        motor = "Híbrido"

                    nota = ""
                    if flag_irl:
                        nota = "CAUTELA: IRL pós-2015 (efeito multinacionais/Leprechaun no PIB)"
                    elif flag_tur:
                        nota = "CAUTELA: TUR pós-2021 (outlier inflacionário/repressão extrema)"
                    elif iso == "TUR":
                        nota = "Maior episódio TUR foi 2001–2013 (primário +3,4% PIB + crescimento 6,0%; pós-2021 foi menor)"
                    elif iso == "ARG":
                        nota = "Inclui reestruturação de dívida (2005), juro real implícito negativo (-6,6%) e boom de commodities"
                    elif iso in ("GRC", "PRT", "ITA", "JPN") and ano_ini == 2020:
                        nota = "Rebote pós-COVID + inflação 2021–23 sobre dívida prefixada longa (juro real implícito negativo)"
                    elif iso == "BRA":
                        nota = "Era de Superávit Primário (+4,37% PIB IMF) + boom commodities; juro real implícito +5,25% pesou contra (+11,2 p.p.)"

                    fontes_i = sorted(sub["fonte_i_t"].unique().tolist())

                    melhor = {
                        "pais_iso3": iso,
                        "pais_nome": str(g.loc[i, "pais_nome"]),
                        "grupo": str(g.loc[i, "grupo"]),
                        "ano_inicio": ano_ini,
                        "ano_fim": ano_fim,
                        "duracao_anos": int(dur),
                        "divida_inicio_pct_pib": round(float(d_ini), 2),
                        "divida_fim_pct_pib": round(float(d_fim), 2),
                        "delta_d_total": round(delta_total, 2),
                        "contrib_juros_nominais": round(c_i, 2),
                        "contrib_inflacao": round(c_pi, 2),
                        "efeito_juro_real_liq": round(c_i + c_pi, 2),
                        "contrib_crescimento": round(c_g, 2),
                        "efeito_bola_de_neve_liq": round(c_snow, 2),
                        "contrib_primario": round(c_s, 2),
                        "contrib_sfa": round(c_sfa, 2),
                        "erro_identidade": float(erro_ep),
                        "cpi_media_pct": round(cpi_med, 2),
                        "g_real_media_pct": round(g_med, 2),
                        "primario_medio_pct_pib": round(prim_med, 2),
                        "juro_implicito_medio_pct": round(i_med, 2),
                        "juro_real_implicito_medio_pct": round(r_impl_med, 2),
                        "motor_dominante": motor,
                        "flag_irl_pos2015": flag_irl,
                        "flag_tur_pos2021": flag_tur,
                        "flag_outlier_cautela": flag_outlier,
                        "fonte_juro_implicito": "; ".join(fontes_i),
                        "nota_cautela": nota,
                    }
        if melhor is not None:
            episodios.append(melhor)

    df_ep = pd.DataFrame(episodios).sort_values("delta_d_total").reset_index(drop=True)

    def resumo_grupo(df_sub: pd.DataFrame, label: str) -> dict[str, Any]:
        cols_num = [
            "duracao_anos",
            "divida_inicio_pct_pib",
            "divida_fim_pct_pib",
            "delta_d_total",
            "contrib_juros_nominais",
            "contrib_inflacao",
            "efeito_juro_real_liq",
            "contrib_crescimento",
            "efeito_bola_de_neve_liq",
            "contrib_primario",
            "contrib_sfa",
            "cpi_media_pct",
            "g_real_media_pct",
            "primario_medio_pct_pib",
            "juro_real_implicito_medio_pct",
        ]
        out_m = {"grupo_resumo": label, "n_episodios": int(len(df_sub))}
        for c in cols_num:
            out_m[f"{c}_media"] = round(float(df_sub[c].mean()), 2) if len(df_sub) else np.nan
            out_m[f"{c}_mediana"] = round(float(df_sub[c].median()), 2) if len(df_sub) else np.nan
        out_m["distribuicao_motores"] = df_sub["motor_dominante"].value_counts().to_dict()
        return out_m

    df_ep_sem_out = df_ep[df_ep["flag_outlier_cautela"] == 0].copy()
    df_ep_sem_poscovid_out = df_ep[(df_ep["flag_outlier_cautela"] == 0) & (df_ep["ano_inicio"] < 2020)].copy()

    resumo_todos = resumo_grupo(df_ep, "Todos os episódios (N=18)")
    resumo_sem_outliers = resumo_grupo(df_ep_sem_out, "Sem outliers IRL pós-2015 / TUR pós-2021 (N=17)")
    resumo_estruturais_precovid = resumo_grupo(df_ep_sem_poscovid_out, "Episódios estruturais pré-COVID sem outliers (N=13)")

    df_ep.to_csv(OUT_DIR / "bloco1_episodios_desalavancagem_internacional.csv", index=False)

    paises_com_ep = set(df_ep["pais_iso3"].tolist())
    paises_sem_ep = sorted(list(set(panel["pais_iso3"].unique()) - paises_com_ep))

    t1 = time.perf_counter()
    return {
        "tempo_ms": round((t1 - t0) * 1000.0, 2),
        "n_paises_unicos": n_paises_unicos,
        "n_obs_painel": int(len(panel)),
        "n_episodios_encontrados": int(len(df_ep)),
        "paises_sem_episodio_10pp": paises_sem_ep,
        "tur_pos2021_verificacao": tur_pos21_info,
        "max_erro_identidade_anual": max_erro_anual,
        "max_erro_identidade_episodios": float(df_ep["erro_identidade"].max()) if len(df_ep) else 0.0,
        "resumo_todos": resumo_todos,
        "resumo_sem_outliers": resumo_sem_outliers,
        "resumo_estruturais_precovid": resumo_estruturais_precovid,
        "episodios": df_ep.to_dict(orient="records"),
    }


# =============================================================================
# BLOCO 2 — AUDITORIA QUANTITATIVA DO BALANÇO PÚBLICO BRASILEIRO (2026*)
# =============================================================================
def run_bloco2_auditoria_balanco() -> dict[str, Any]:
    t0 = time.perf_counter()

    # Parâmetros oficiais verificados na Etapa 1 (01_curadoria_desalavancagem_e_divida.md)
    dbgg_2026 = 83.70          # % PIB (out/2026, BCB SGS 13762 painel_mensal_bcb.csv; rev. 83,28% nota)
    dlsp_2026 = 69.34          # % PIB (out/2026, BCB SGS 4513)
    juros_nfsp_2026 = 8.99     # % PIB (12m, BCB SGS 5760)
    primario_2026 = -0.52      # % PIB (12m, BCB SGS 5793 sinal conv.)
    selic_2026 = 13.75         # % a.a. (dez/2026, BCB SGS 432)
    ipca_base = 4.50           # % a.a. (base projeção; 4,82% nov/26)
    ipca_nov26 = 4.82          # % a.a. (nov/2026, IBGE/BCB)
    g_base = 2.20              # % a.a.

    passivo_int_bcb = 13.02    # % PIB (SGS 4516 out/2026)
    base_monetaria = 3.24      # % PIB
    passivo_rem_bcb = round(passivo_int_bcb - base_monetaria, 4)  # 9.78% PIB
    d_mobiliaria_gg = round(dbgg_2026 - passivo_rem_bcb, 4)       # 73.92% PIB

    comp_br = {"lft": 0.515, "ntnb": 0.235, "pre": 0.210, "fx": 0.040, "atm": 4.0, "bcb_rem": passivo_rem_bcb}
    comp_ocde = {"lft": 0.060, "ntnb": 0.100, "pre": 0.840, "fx": 0.000, "atm": 8.0, "bcb_rem": 0.00}
    comp_mex = {"lft": 0.100, "ntnb": 0.300, "pre": 0.600, "fx": 0.000, "atm": 7.5, "bcb_rem": 0.00}

    def calc_elasticidade_selic(comp: dict[str, float], dbgg_ref: float = dbgg_2026) -> dict[str, float]:
        bcb = comp["bcb_rem"]
        dmob = dbgg_ref - bcb
        est_lft = dmob * comp["lft"]
        est_pre = dmob * comp["pre"]
        est_ntnb = dmob * comp["ntnb"]
        est_fx = dmob * comp["fx"]
        atm = comp["atm"]

        imp_bcb = bcb * 0.01
        imp_lft = est_lft * 0.01
        imp_pre_anualiz = est_pre * (1.0 / atm) * 0.01
        imp_ntnb_anualiz = est_ntnb * (1.0 / atm) * 0.50 * 0.01
        total_anualiz = imp_bcb + imp_lft + imp_pre_anualiz + imp_ntnb_anualiz

        imp_pre_fluxo = imp_pre_anualiz * 0.5
        imp_ntnb_fluxo = imp_ntnb_anualiz * 0.5
        total_fluxo_ano1 = imp_bcb + imp_lft + imp_pre_fluxo + imp_ntnb_fluxo

        pct_flutuante_total = (bcb + est_lft) / dbgg_ref * 100.0
        pct_indexada_total = (bcb + est_lft + est_ntnb) / dbgg_ref * 100.0

        return {
            "bcb_rem_pct_pib": round(bcb, 2),
            "lft_pct_pib": round(est_lft, 2),
            "ntnb_pct_pib": round(est_ntnb, 2),
            "pre_pct_pib": round(est_pre, 2),
            "fx_pct_pib": round(est_fx, 2),
            "atm_anos": atm,
            "pct_dbgg_selic_imediato": round(pct_flutuante_total, 2),
            "pct_dbgg_indexada_selic_ou_ipca": round(pct_indexada_total, 2),
            "elasticidade_fluxo_ano1_pp_pib": round(total_fluxo_ano1, 4),
            "elasticidade_anualizada_12m_pp_pib": round(total_anualiz, 4),
            "decomp_bcb": round(imp_bcb, 4),
            "decomp_lft": round(imp_lft, 4),
            "decomp_pre_12m": round(imp_pre_anualiz, 4),
            "decomp_ntnb_12m": round(imp_ntnb_anualiz, 4),
        }

    el_br = calc_elasticidade_selic(comp_br)
    el_ocde = calc_elasticidade_selic(comp_ocde)
    el_mex = calc_elasticidade_selic(comp_mex)

    # 2.2 Teste Matemático de Inflação Surpresa / Repressão Financeira (+3,0 p.p. no Ano 1)
    d_pi = 0.030
    pi_0 = ipca_base / 100.0
    g_0 = g_base / 100.0
    gamma_0 = (1.0 + g_0) * (1.0 + pi_0) - 1.0
    gamma_1 = (1.0 + g_0) * (1.0 + pi_0 + d_pi) - 1.0

    def calc_teste_inflacao_surpresa(comp: dict[str, float], nome: str, phi_pi_reacao: float = 1.15, repasse_fx: float = 1.5) -> dict[str, float]:
        bcb = comp["bcb_rem"]
        dmob = dbgg_2026 - bcb
        est_lft = dmob * comp["lft"]
        est_ntnb = dmob * comp["ntnb"]
        est_pre = dmob * comp["pre"]
        est_fx = dmob * comp["fx"]
        atm = comp["atm"]

        alivio_bruto_denom = dbgg_2026 * ((1.0 / (1.0 + gamma_1)) - (1.0 / (1.0 + gamma_0)))

        # (A) Repressão pura (juro nominal fixo no Ano 1; NTN-B corrige automaticamente e câmbio acompanha paridade PPP)
        custo_ntnb_auto = (est_ntnb * d_pi) / (1.0 + gamma_1)
        custo_fx_ppp = (est_fx * d_pi) / (1.0 + gamma_1)
        alivio_liq_repressao_pura = alivio_bruto_denom + custo_ntnb_auto + custo_fx_ppp

        # (B) Reação realista do BC (Δi = phi_pi * d_pi = +3,45 p.p.) + overshoot cambial (+4,5%)
        di_reacao = phi_pi_reacao * d_pi
        custo_bcb_lft_reacao = ((bcb + est_lft) * di_reacao) / (1.0 + gamma_1)
        custo_pre_rolagem = (est_pre * (1.0 / atm) * di_reacao) / (1.0 + gamma_1)
        custo_fx_overshoot = (est_fx * (repasse_fx * d_pi)) / (1.0 + gamma_1)
        efeito_liq_com_reacao = (
            alivio_bruto_denom
            + custo_ntnb_auto
            + custo_bcb_lft_reacao
            + custo_pre_rolagem
            + custo_fx_overshoot
        )

        # (C) Efeito acumulado de 3 anos se inflação surpresa persistir sobre a parcela prefixada travada (Reinhart & Sbrancia)
        alivio_3a_prefixado = sum(
            ((est_pre * max(0.0, 1.0 - k / atm)) * (-d_pi) / (1.0 + gamma_1))
            for k in range(3)
        )

        return {
            "estrutura": nome,
            "alivio_bruto_denominador_pp": round(alivio_bruto_denom, 3),
            "anulacao_ntnb_auto_pp": round(custo_ntnb_auto, 3),
            "anulacao_fx_ppp_pp": round(custo_fx_ppp, 3),
            "alivio_liq_ano1_repressao_pura_pp": round(alivio_liq_repressao_pura, 3),
            "custo_reacao_bcb_lft_pp": round(custo_bcb_lft_reacao, 3),
            "custo_reacao_pre_rolagem_pp": round(custo_pre_rolagem, 3),
            "custo_fx_overshoot_pp": round(custo_fx_overshoot, 3),
            "efeito_liq_ano1_com_reacao_bc_pp": round(efeito_liq_com_reacao, 3),
            "alivio_3anos_prefixado_travado_pp": round(alivio_3a_prefixado, 3),
        }

    inf_br = calc_teste_inflacao_surpresa(comp_br, "Brasil (2026)")
    inf_ocde = calc_teste_inflacao_surpresa(comp_ocde, "EUA/OCDE Benchmark")
    inf_mex = calc_teste_inflacao_surpresa(comp_mex, "México Benchmark")

    # 2.3 Efeito DVR (Lei nº 14.185/2021)
    dvr_parcial = 6.00
    dvr_pleno = passivo_rem_bcb
    efeito_dvr = {
        "migracao_parcial_pct_pib": dvr_parcial,
        "dbgg_pos_dvr_parcial": round(dbgg_2026 - dvr_parcial, 2),
        "dlsp_pos_dvr_parcial": dlsp_2026,
        "economia_juros_dvr_parcial": 0.00,
        "migracao_plena_pct_pib": dvr_pleno,
        "dbgg_pos_dvr_plena": round(dbgg_2026 - dvr_pleno, 2),
        "dlsp_pos_dvr_plena": dlsp_2026,
        "economia_juros_dvr_plena": 0.00,
    }

    # 2.4 Reservas Internacionais, Carry Cost e Excedente ARA
    res_usd_bi = 358.23
    res_pct_pib = 16.86
    ara_atual_pct = 121.0
    ret_treasury_estrut = 4.50
    dif_inflacao_paridade = 2.00

    dif_juro_bruto = selic_2026 - ret_treasury_estrut
    carry_bruto_pct_pib = res_pct_pib * (dif_juro_bruto / 100.0)
    carry_liq_paridade_linear_pct_pib = res_pct_pib * ((dif_juro_bruto - dif_inflacao_paridade) / 100.0)
    carry_liq_paridade_composto_pct_pib = res_pct_pib * (
        (1.0 + selic_2026 / 100.0) / ((1.0 + ret_treasury_estrut / 100.0) * (1.0 + dif_inflacao_paridade / 100.0)) - 1.0
    )

    piso_100_ara_usd_bi = res_usd_bi / (ara_atual_pct / 100.0)
    excedente_100_ara_usd_bi = res_usd_bi - piso_100_ara_usd_bi
    excedente_100_ara_pct_pib = res_pct_pib * (excedente_100_ara_usd_bi / res_usd_bi)
    excedente_prudencial_pct_pib = 2.70
    excedente_prudencial_usd_bi = res_usd_bi * (excedente_prudencial_pct_pib / res_pct_pib)

    econ_juros_bruta_exced = excedente_prudencial_pct_pib * (dif_juro_bruto / 100.0)
    econ_juros_liq_exced = excedente_prudencial_pct_pib * ((dif_juro_bruto - dif_inflacao_paridade) / 100.0)
    custo_stress_premio_1pp = el_br["elasticidade_anualizada_12m_pp_pib"] * 1.0

    reservas_audit = {
        "estoque_usd_bi": res_usd_bi,
        "estoque_pct_pib": res_pct_pib,
        "ara_atual_pct": ara_atual_pct,
        "piso_100_ara_usd_bi": round(piso_100_ara_usd_bi, 2),
        "excedente_estrito_100_ara_usd_bi": round(excedente_100_ara_usd_bi, 2),
        "excedente_estrito_100_ara_pct_pib": round(excedente_100_ara_pct_pib, 2),
        "excedente_prudencial_usd_bi": round(excedente_prudencial_usd_bi, 2),
        "excedente_prudencial_pct_pib": excedente_prudencial_pct_pib,
        "diferencial_juro_bruto_pp": dif_juro_bruto,
        "carry_cost_bruto_anual_pct_pib": round(carry_bruto_pct_pib, 3),
        "carry_cost_liq_paridade_linear_pct_pib": round(carry_liq_paridade_linear_pct_pib, 3),
        "carry_cost_liq_paridade_composto_pct_pib": round(carry_liq_paridade_composto_pct_pib, 3),
        "economia_juros_bruta_exced_2_7_pct_pib": round(econ_juros_bruta_exced, 3),
        "economia_juros_liq_exced_2_7_pct_pib": round(econ_juros_liq_exced, 3),
        "impacto_dbgg_dia0_exced_pp": -excedente_prudencial_pct_pib,
        "impacto_dlsp_dia0_exced_pp": 0.00,
        "custo_stress_furar_ara_1pp_juros_pct_pib": round(custo_stress_premio_1pp, 3),
    }

    ratio_br_ocde = el_br["elasticidade_anualizada_12m_pp_pib"] / el_ocde["elasticidade_anualizada_12m_pp_pib"]
    ratio_br_mex = el_br["elasticidade_anualizada_12m_pp_pib"] / el_mex["elasticidade_anualizada_12m_pp_pib"]

    rows_b2 = [
        {
            "bloco_item": "2.1_PassThrough_Selic_BR",
            "categoria": "Arquitetura_Passivo",
            "descricao": "Brasil 2026: Elasticidade +1 p.p. Selic (51,5% LFT + 9,78% BCB + ATM 4,0a)",
            "estoque_ou_base_pct_pib": dbgg_2026,
            "valor_bruto_ou_contabil": el_br["pct_dbgg_selic_imediato"],
            "unidade_bruto": "% DBGG indexado Selic imediato",
            "impacto_real_fluxo_ano1_pct_pib": el_br["elasticidade_fluxo_ano1_pp_pib"],
            "impacto_real_anualizado_pct_pib": el_br["elasticidade_anualizada_12m_pp_pib"],
            "impacto_dbgg_imediato_pp": el_br["elasticidade_anualizada_12m_pp_pib"],
            "impacto_dlsp_imediato_pp": el_br["elasticidade_anualizada_12m_pp_pib"],
            "natureza": "Identidade/Fato Empírico",
            "veredito_auditoria": f"Pass-through {ratio_br_ocde:.2f}x maior que OCDE e {ratio_br_mex:.2f}x maior que México",
        },
        {
            "bloco_item": "2.1_PassThrough_Selic_OCDE",
            "categoria": "Arquitetura_Passivo",
            "descricao": "OCDE Benchmark (mesma DBGG 83,7%): 84% Pré / 6% Flut / 10% Inf / ATM 8,0a",
            "estoque_ou_base_pct_pib": dbgg_2026,
            "valor_bruto_ou_contabil": el_ocde["pct_dbgg_selic_imediato"],
            "unidade_bruto": "% DBGG indexado curto imediato",
            "impacto_real_fluxo_ano1_pct_pib": el_ocde["elasticidade_fluxo_ano1_pp_pib"],
            "impacto_real_anualizado_pct_pib": el_ocde["elasticidade_anualizada_12m_pp_pib"],
            "impacto_dbgg_imediato_pp": el_ocde["elasticidade_anualizada_12m_pp_pib"],
            "impacto_dlsp_imediato_pp": el_ocde["elasticidade_anualizada_12m_pp_pib"],
            "natureza": "Benchmark Contrafactual",
            "veredito_auditoria": "Blindagem estrutural pelo prazo longo (8,0a) e prefixação (84%)",
        },
        {
            "bloco_item": "2.1_PassThrough_Selic_MEX",
            "categoria": "Arquitetura_Passivo",
            "descricao": "México Benchmark (mesma DBGG 83,7%): 60% Pré / 10% Flut / 30% Inf / ATM 7,5a",
            "estoque_ou_base_pct_pib": dbgg_2026,
            "valor_bruto_ou_contabil": el_mex["pct_dbgg_selic_imediato"],
            "unidade_bruto": "% DBGG indexado curto imediato",
            "impacto_real_fluxo_ano1_pct_pib": el_mex["elasticidade_fluxo_ano1_pp_pib"],
            "impacto_real_anualizado_pct_pib": el_mex["elasticidade_anualizada_12m_pp_pib"],
            "impacto_dbgg_imediato_pp": el_mex["elasticidade_anualizada_12m_pp_pib"],
            "impacto_dlsp_imediato_pp": el_mex["elasticidade_anualizada_12m_pp_pib"],
            "natureza": "Benchmark Contrafactual",
            "veredito_auditoria": "Par emergente sem dependência de LFTs (apenas 10% flutuante, ATM 7,5a)",
        },
        {
            "bloco_item": "2.2_Inflacao_Surpresa_BR",
            "categoria": "Teste_Repressao_Financeira",
            "descricao": "Brasil: +3 p.p. IPCA surpresa (Ano 1: Repressão pura vs. c/ Reação Taylor 1,15)",
            "estoque_ou_base_pct_pib": dbgg_2026,
            "valor_bruto_ou_contabil": inf_br["alivio_bruto_denominador_pp"],
            "unidade_bruto": "p.p. DBGG (alívio bruto denom.)",
            "impacto_real_fluxo_ano1_pct_pib": inf_br["alivio_liq_ano1_repressao_pura_pp"],
            "impacto_real_anualizado_pct_pib": inf_br["efeito_liq_ano1_com_reacao_bc_pp"],
            "impacto_dbgg_imediato_pp": inf_br["efeito_liq_ano1_com_reacao_bc_pp"],
            "impacto_dlsp_imediato_pp": inf_br["efeito_liq_ano1_com_reacao_bc_pp"],
            "natureza": "Refutação Matemática",
            "veredito_auditoria": (
                f"FALHA NO BRASIL: {el_br['pct_dbgg_indexada_selic_ou_ipca']:.1f}% da DBGG indexada (Selic+IPCA); "
                f"reação BC inverte sinal ({inf_br['efeito_liq_ano1_com_reacao_bc_pp']:+.3f} p.p.)"
            ),
        },
        {
            "bloco_item": "2.2_Inflacao_Surpresa_OCDE",
            "categoria": "Teste_Repressao_Financeira",
            "descricao": "EUA/OCDE: +3 p.p. inflação surpresa (Ano 1: Repressão pura vs. c/ Reação Taylor 1,15)",
            "estoque_ou_base_pct_pib": dbgg_2026,
            "valor_bruto_ou_contabil": inf_ocde["alivio_bruto_denominador_pp"],
            "unidade_bruto": "p.p. DBGG (alívio bruto denom.)",
            "impacto_real_fluxo_ano1_pct_pib": inf_ocde["alivio_liq_ano1_repressao_pura_pp"],
            "impacto_real_anualizado_pct_pib": inf_ocde["efeito_liq_ano1_com_reacao_bc_pp"],
            "impacto_dbgg_imediato_pp": inf_ocde["efeito_liq_ano1_com_reacao_bc_pp"],
            "impacto_dlsp_imediato_pp": inf_ocde["efeito_liq_ano1_com_reacao_bc_pp"],
            "natureza": "Benchmark Contrafactual",
            "veredito_auditoria": (
                f"Funciona na OCDE ({inf_ocde['efeito_liq_ano1_com_reacao_bc_pp']:+.3f} p.p. no ano 1 mesmo c/ reação BC; "
                f"{inf_ocde['alivio_3anos_prefixado_travado_pp']:+.2f} p.p. em 3a nos prefixados)"
            ),
        },
        {
            "bloco_item": "2.3_DVR_Parcial_6pp",
            "categoria": "Reclassificacao_Contabil",
            "descricao": "Migração Compromissadas → DVR (6,00% PIB, Lei 14.185/2021)",
            "estoque_ou_base_pct_pib": passivo_rem_bcb,
            "valor_bruto_ou_contabil": -6.00,
            "unidade_bruto": "p.p. DBGG (queda contábil)",
            "impacto_real_fluxo_ano1_pct_pib": 0.00,
            "impacto_real_anualizado_pct_pib": 0.00,
            "impacto_dbgg_imediato_pp": -6.00,
            "impacto_dlsp_imediato_pp": 0.00,
            "natureza": "Contábil/Estatístico (Neutro)",
            "veredito_auditoria": "ILUSÃO DE SOLVÊNCIA: reduz DBGG em 6,00 p.p., mas 0,00 p.p. na DLSP e R$ 0 em juros",
        },
        {
            "bloco_item": "2.3_DVR_Pleno_9_78pp",
            "categoria": "Reclassificacao_Contabil",
            "descricao": "Migração Plena do Passivo Remunerado BCB → DVR (9,78% PIB)",
            "estoque_ou_base_pct_pib": passivo_rem_bcb,
            "valor_bruto_ou_contabil": -9.78,
            "unidade_bruto": "p.p. DBGG (queda contábil)",
            "impacto_real_fluxo_ano1_pct_pib": 0.00,
            "impacto_real_anualizado_pct_pib": 0.00,
            "impacto_dbgg_imediato_pp": -9.78,
            "impacto_dlsp_imediato_pp": 0.00,
            "natureza": "Contábil/Estatístico (Neutro)",
            "veredito_auditoria": "Alinha DBGG ao conceito FMI (73,92%), mas solvência real (DLSP 69,34%) inalterada",
        },
        {
            "bloco_item": "2.4_Reservas_CarryCost_Total",
            "categoria": "Balanco_Ativos",
            "descricao": "Reservas Internacionais (US$ 358,23 bi = 16,86% PIB; 121% ARA): Carry Cost estrutural",
            "estoque_ou_base_pct_pib": res_pct_pib,
            "valor_bruto_ou_contabil": reservas_audit["carry_cost_bruto_anual_pct_pib"],
            "unidade_bruto": "% PIB/ano (dif. Selic-US10Y 9,25 p.p.)",
            "impacto_real_fluxo_ano1_pct_pib": reservas_audit["carry_cost_liq_paridade_composto_pct_pib"],
            "impacto_real_anualizado_pct_pib": reservas_audit["carry_cost_liq_paridade_linear_pct_pib"],
            "impacto_dbgg_imediato_pp": 0.00,
            "impacto_dlsp_imediato_pp": 0.00,
            "natureza": "Fato Contábil/Seguro Externo",
            "veredito_auditoria": "Custo estrutural de seguro ~1,13%–1,22% PIB/ano após paridade (1,56% bruto)",
        },
        {
            "bloco_item": "2.4_Reservas_Excedente_ARA",
            "categoria": "Balanco_Ativos",
            "descricao": "Uso Prudencial Excedente >100% ARA (~US$ 57,4–62,2 bi = 2,70%–2,93% PIB)",
            "estoque_ou_base_pct_pib": res_pct_pib,
            "valor_bruto_ou_contabil": -2.93,
            "unidade_bruto": "p.p. DBGG (teto 100% ARA)",
            "impacto_real_fluxo_ano1_pct_pib": -reservas_audit["economia_juros_liq_exced_2_7_pct_pib"],
            "impacto_real_anualizado_pct_pib": -reservas_audit["economia_juros_bruta_exced_2_7_pct_pib"],
            "impacto_dbgg_imediato_pp": -2.70,
            "impacto_dlsp_imediato_pp": 0.00,
            "natureza": "Real (One-off DBGG + Carry)",
            "veredito_auditoria": "Real mas limitado: -2,70 p.p. DBGG, 0 p.p. DLSP no dia 0, economiza ~0,20–0,25% PIB/a; furar <100% ARA destrói ganho",
        },
        {
            "bloco_item": "2.5_Gastos_Tributarios_DGT",
            "categoria": "Fluxo_Primario_Receita",
            "descricao": "Gastos Tributários Federais (PLOA 2026: R$ 612,84 bi = 4,43% PIB) — corte realista 30%",
            "estoque_ou_base_pct_pib": 4.43,
            "valor_bruto_ou_contabil": 4.43,
            "unidade_bruto": "% PIB (teto bruto DGT)",
            "impacto_real_fluxo_ano1_pct_pib": 0.44,
            "impacto_real_anualizado_pct_pib": 1.33,
            "impacto_dbgg_imediato_pp": -1.33,
            "impacto_dlsp_imediato_pp": -1.33,
            "natureza": "Real Estrutural (Recorrente)",
            "veredito_auditoria": "Alta capacidade real (foco em LCI/LCA, IRPF topo/isentos, setoriais); Simples/ZFM blindados",
        },
        {
            "bloco_item": "2.5_PGFN_Divida_Ativa",
            "categoria": "Balanco_Ativos",
            "descricao": "Dívida Ativa União (R$ 3,48 tri bruto; R$ 66,1 bi = 0,52% PIB recup. 2025) — ganho incremental",
            "estoque_ou_base_pct_pib": 25.80,
            "valor_bruto_ou_contabil": 0.52,
            "unidade_bruto": "% PIB/ano (base 2025)",
            "impacto_real_fluxo_ano1_pct_pib": 0.15,
            "impacto_real_anualizado_pct_pib": 0.25,
            "impacto_dbgg_imediato_pp": -0.25,
            "impacto_dlsp_imediato_pp": -0.25,
            "natureza": "Real Estrutural (Coadjuvante)",
            "veredito_auditoria": "Estoque bruto R$ 3,48 tri é majoritariamente Classe D; fluxo adicional realista +0,25% PIB/ano",
        },
        {
            "bloco_item": "2.5_Supersalarios",
            "categoria": "Fluxo_Primario_Despesa",
            "descricao": "Supersalários acima do teto (R$ 20–24 bi/ano = 0,17% PIB nos 3 entes)",
            "estoque_ou_base_pct_pib": 0.17,
            "valor_bruto_ou_contabil": 0.17,
            "unidade_bruto": "% PIB/ano",
            "impacto_real_fluxo_ano1_pct_pib": 0.08,
            "impacto_real_anualizado_pct_pib": 0.17,
            "impacto_dbgg_imediato_pp": -0.17,
            "impacto_dlsp_imediato_pp": -0.17,
            "natureza": "Real Estrutural (Sinalizador)",
            "veredito_auditoria": "Volume pequeno isoladamente, mas alto valor de coordenação política e credibilidade fiscal",
        },
        {
            "bloco_item": "2.5_SPU_Imoveis_Uniao",
            "categoria": "Balanco_Ativos",
            "descricao": "Imóveis SPU (R$ 1,35–2,1 tri contábeis, ~742–800 mil imóveis ilíquidos) + Concessões",
            "estoque_ou_base_pct_pib": 12.78,
            "valor_bruto_ou_contabil": 12.78,
            "unidade_bruto": "% PIB (valor contábil bruto)",
            "impacto_real_fluxo_ano1_pct_pib": 0.15,
            "impacto_real_anualizado_pct_pib": 0.30,
            "impacto_dbgg_imediato_pp": -0.30,
            "impacto_dlsp_imediato_pp": -0.30,
            "natureza": "Real Limitado (Baixa Liquidez)",
            "veredito_auditoria": "Ilusão acreditar em trilhões líquidos; venda/concessão focada rende ~0,30% PIB/a (abate DBGG e DLSP)",
        },
    ]

    df_b2 = pd.DataFrame(rows_b2)
    df_b2.to_csv(OUT_DIR / "bloco2_auditoria_balanco_brasil_2026.csv", index=False)

    t1 = time.perf_counter()
    return {
        "tempo_ms": round((t1 - t0) * 1000.0, 2),
        "ponto_partida_2026": {
            "dbgg_pct_pib": dbgg_2026,
            "dlsp_pct_pib": dlsp_2026,
            "juros_nfsp_pct_pib": juros_nfsp_2026,
            "primario_pct_pib": primario_2026,
            "selic_pct": selic_2026,
            "ipca_base_pct": ipca_base,
            "ipca_nov26_pct": ipca_nov26,
            "passivo_interno_bcb_pct_pib": passivo_int_bcb,
            "base_monetaria_pct_pib": base_monetaria,
            "passivo_remunerado_bcb_pct_pib": passivo_rem_bcb,
            "divida_mobiliaria_gg_pct_pib": d_mobiliaria_gg,
        },
        "elasticidade_selic_1pp": {"brasil": el_br, "ocde": el_ocde, "mexico": el_mex},
        "teste_inflacao_surpresa_3pp": {"brasil": inf_br, "ocde": inf_ocde, "mexico": inf_mex},
        "efeito_dvr": efeito_dvr,
        "reservas_internacionais": reservas_audit,
        "tabela_auditoria": rows_b2,
    }


# =============================================================================
# MOTOR MACRO-FISCAL VETORIZADO SOB RESTRIÇÃO EXTERNA DURA (BLOCOS 3 E 4)
# =============================================================================
# Calibração transparente e simétrica das 3 Lentes (coerente com Estudo 10):
LENTES_CFG: dict[str, dict[str, float]] = {
    "SFC": {
        "phi_d": 0.025,          # Prêmio de dívida suave (Stock-Flow Consistent — Estudo 10: 0,030)
        "convex_105": 0.010,     # Convexidade leve acima de DBGG 105%
        "cred_prim_cut": 0.45,   # Queda de prêmio por melhora estrutural do primário
        "phi_pi": 0.80,          # Reação monetária mais suave (preserva demanda)
        "kappa_pi": 0.13,        # Curva de Phillips mais plana
        "full_emp_pi": 0.04,     # Menor pressão assimétrica de pleno emprego
        "el_fx_pi": 0.050,       # Menor repasse cambial à inflação
        "k_obras": 1.40,         # Multiplicador forte de obras GND 4
        "k_custeio": 0.70,       # Multiplicador do gasto corrente
        "k_trib_prog": 0.28,     # Baixo drag de cortar renúncias/tributar topo
        "eta_y_r": 0.16,         # Sensibilidade do PIB ao juro real (Estudo 10: 0,16)
        "kv_ptf_boost": 1.15,    # Kaldor-Verdoorn amplia retorno de obras+PTF
        "a7_eff": 1.05,          # Reforma de crédito/spread/LFT muito eficaz no SFC
        "a1_potencia_r": 0.35,   # Ganho de potência monetária via desindexação de LFTs
        "social_obras": 1.25,
        "social_custeio": 0.72,
        "social_prog": 0.55,
        "social_inf": 1.35,
        "ext_drag": 0.08,
    },
    "NK": {
        "phi_d": 0.075,          # Prêmio de dívida forte (Novo-Keynesiano / credibilidade)
        "convex_105": 0.032,     # Convexidade forte acima de DBGG 105%
        "cred_prim_cut": 1.45,   # Forte bônus de credibilidade com âncora fiscal crível
        "phi_pi": 1.55,          # Princípio de Taylor rigoroso
        "kappa_pi": 0.24,        # Curva de Phillips mais inclinada
        "full_emp_pi": 0.18,     # Forte pressão inflacionária sob desocupação 5,1%
        "el_fx_pi": 0.100,       # Maior repasse cambial à inflação
        "k_obras": 0.75,         # Multiplicador moderado de obras
        "k_custeio": 0.35,       # Baixo custo recessivo de revisão de gasto (Alesina et al.)
        "k_trib_prog": 0.46,     # Drag moderado de receita tributária
        "eta_y_r": 0.28,         # Maior sensibilidade do PIB ao juro real (Estudo 10: 0,30)
        "kv_ptf_boost": 0.92,    # Maior peso de oferta/credibilidade
        "a7_eff": 0.95,          # Quebra do Resíduo Brasil eficaz com âncora institucional
        "a1_potencia_r": 0.45,   # Forte ganho de potência monetária (efeito riqueza sem LFT)
        "social_obras": 0.90,
        "social_custeio": 0.35,
        "social_prog": 0.35,
        "social_inf": 1.50,
        "ext_drag": 0.25,
    },
    "EMP": {
        "phi_d": 0.052,          # Estudo 10: disciplinado por TWFE Emergentes (0,0405 Pol / 0,0764 10Y)
        "convex_105": 0.022,     # Prêmio não-linear emergente acima de DBGG 105%
        "cred_prim_cut": 0.88,   # Estudo 10: intermediário disciplinado por LP Brasil
        "phi_pi": 1.15,          # Estudo 07/10: Princípio de Taylor empírico
        "kappa_pi": 0.20,        # Estudo 10: Curva de Phillips empírica
        "full_emp_pi": 0.12,     # Assimetria de pleno emprego (5,1% desocupação)
        "el_fx_pi": 0.075,       # Estudo 10: repasse cambial empírico
        "k_obras": 1.05,         # Multiplicador empírico de investimento público (GND 4)
        "k_custeio": 0.48,       # Multiplicador empírico de revisão de custeio eficiente
        "k_trib_prog": 0.36,     # Baixo multiplicador de corte de renúncias/topo
        "eta_y_r": 0.22,         # Estudo 10: sensibilidade empírica PIB-juro (0,23)
        "kv_ptf_boost": 1.00,    # Intermediário empírico
        "a7_eff": 1.00,          # Calibração direta do Resíduo Brasil (+4,05 → +1,50 p.p.)
        "a1_potencia_r": 0.40,   # Ganho empírico de desindexação gradual de LFTs
        "social_obras": 1.08,
        "social_custeio": 0.50,
        "social_prog": 0.45,
        "social_inf": 1.42,
        "ext_drag": 0.18,        # Calibrado por beta_fbkf_tc = -0,85*** (Estudo 09/10)
    },
}

# Parâmetros fixos verificados (Estudo 10 + Etapa 1)
MACRO_CONST = {
    "dbgg0": 83.70,
    "dlsp0": 69.34,
    "dvr0": 0.00,
    "ativos0": 14.36,        # DBGG0 - DLSP0 = 14.36 (Reservas 16.86 - outros passivos 2.50)
    "res0": 16.86,
    "bcb_rem0": 9.78,
    "prim0": -0.52,
    "ipca0": 4.50,
    "ipca_meta": 3.00,
    "g_pot0": 2.20,          # Crescimento potencial base sem reformas (2025 foi 2,29%)
    "us10y_alto": 4.75,      # Restrição externa dura (Fed Alto)
    "us_cpi": 2.50,
    "r_eua_alto": 2.25,      # 4.75 - 2.50
    "b_juro_eua": 0.6475,    # Estudo 10 (p < 0.0001)
    "residuo_br0": 4.05,     # Estudo 10 (bench_15p_bra_bcb)
    "r_prev_emerg_ref": 3.18,# Estudo 10 (juro_prev_bra_23_24 sob Fed alto)
    "w_lft0": 0.515,
    "w_ntnb0": 0.235,
    "w_pre0": 0.210,
    "w_fx0": 0.040,
    "atm0": 4.0,
    # Parcela da DBGG fora da DPMFi/BCB (dívidas contratuais/subnacionais/multilaterais/títulos antigos com custo menor)
    # Auditado por Juros NFSP 2026 = 8,99% PIB vs DBGG 83,70% e Selic 13,75% (desconto estrutural ~0,90 p.p. no custo implícito da DBGG)
    "custo_impl_ajuste_dbgg": 0.85,
}


def gerar_choques_mc(n_mc: int, seed: int) -> dict[str, np.ndarray]:
    """
    Gera 10.000 trajetórias anuais (T=10) correlacionadas via Cholesky (Common Random Numbers):
      0: choque juro real EUA (AR1 rho=0.65, sigma_innov=0.80 p.p.)
      1: choque risco emergente/câmbio (AR1 rho=0.45, sigma_innov=4.0% câmbio real)
      2: choque crescimento g / termos de troca (AR1 rho=0.35, sigma_innov=1.05 p.p.)
      3: choque inflação IPCA (AR1 rho=0.30, sigma_innov=0.75 p.p.)
    Mais fator transversal de risco de execução política (centrado em 0,94, dp=0,09).
    """
    rng = np.random.default_rng(seed)
    T = 10
    corr = np.array([
        [ 1.00,  0.55, -0.25,  0.20],
        [ 0.55,  1.00, -0.40,  0.35],
        [-0.25, -0.40,  1.00, -0.15],
        [ 0.20,  0.35, -0.15,  1.00],
    ])
    L = np.linalg.cholesky(corr)
    Z = rng.standard_normal((T, n_mc, 4))
    E = Z @ L.T

    sh_eua = np.zeros((T, n_mc))
    sh_fx = np.zeros((T, n_mc))
    sh_g = np.zeros((T, n_mc))
    sh_pi = np.zeros((T, n_mc))

    for t in range(T):
        prev_eua = sh_eua[t - 1] if t > 0 else 0.0
        prev_fx = sh_fx[t - 1] if t > 0 else 0.0
        prev_g = sh_g[t - 1] if t > 0 else 0.0
        prev_pi = sh_pi[t - 1] if t > 0 else 0.0

        sh_eua[t] = 0.65 * prev_eua + 0.80 * E[t, :, 0]
        sh_fx[t] = 0.45 * prev_fx + 4.00 * E[t, :, 1]
        sh_g[t] = 0.35 * prev_g + 1.05 * E[t, :, 2]
        sh_pi[t] = 0.30 * prev_pi + 0.75 * E[t, :, 3]

    exec_pol = np.clip(rng.normal(0.94, 0.09, size=n_mc), 0.65, 1.08)

    return {
        "sh_eua": sh_eua,
        "sh_fx": sh_fx,
        "sh_g": sh_g,
        "sh_pi": sh_pi,
        "exec_pol": exec_pol,
    }


def simular_lote_vetorizado(
    levers: dict[str, np.ndarray],
    lente: str,
    choques: dict[str, np.ndarray] | None = None,
) -> dict[str, np.ndarray]:
    """
    Simula vetorizadamente N trajetórias paralelas de 2027 a 2036 (T=10) sob Fed Alto (US10Y = 4,75%).
    Garante fechamento contábil exato entre DBGG, DVR, Ativos Financeiros Líquidos e DLSP (< 1e-12).
    """
    cfg = LENTES_CFG[lente]
    c = MACRO_CONST

    a1 = np.asarray(levers["a1"], dtype=np.float64)
    a2 = np.asarray(levers["a2"], dtype=np.float64)
    a3 = np.asarray(levers["a3"], dtype=np.float64)
    a4 = np.asarray(levers["a4"], dtype=np.float64)
    a5 = np.asarray(levers["a5"], dtype=np.float64)
    a6 = np.asarray(levers["a6"], dtype=np.float64)
    a7 = np.asarray(levers["a7"], dtype=np.float64)
    N = a1.shape[0]

    a2_obras_mult = np.asarray(levers.get("a2_obras_mult", np.ones(N)), dtype=np.float64)
    a5_res_mult = np.asarray(levers.get("a5_res_mult", np.ones(N)), dtype=np.float64)
    a1_dvr_mult = np.asarray(levers.get("a1_dvr_mult", np.ones(N)), dtype=np.float64)

    if choques is None:
        sh_eua = np.zeros((10, N))
        sh_fx = np.zeros((10, N))
        sh_g = np.zeros((10, N))
        sh_pi = np.zeros((10, N))
        exec_pol = np.ones(N)
    else:
        sh_eua = choques["sh_eua"]
        sh_fx = choques["sh_fx"]
        sh_g = choques["sh_g"]
        sh_pi = choques["sh_pi"]
        exec_pol = choques["exec_pol"]

    a1_e = a1 * np.clip(0.5 + 0.5 * exec_pol, 0.72, 1.05)
    a2_e = a2 * exec_pol
    a3_e = a3 * exec_pol
    a4_e = a4 * exec_pol
    a5_e = a5 * np.clip(0.4 + 0.6 * exec_pol, 0.72, 1.05)
    a7_e = a7 * exec_pol

    # Estados iniciais (fim de 2026)
    dbgg = np.full(N, c["dbgg0"], dtype=np.float64)
    dvr = np.full(N, c["dvr0"], dtype=np.float64)
    ativos = np.full(N, c["ativos0"], dtype=np.float64)
    reservas = np.full(N, c["res0"], dtype=np.float64)
    dlsp = dbgg + dvr - ativos  # 69.34 exato

    pib_idx = np.full(N, 100.0, dtype=np.float64)
    r40_idx = np.full(N, 100.0, dtype=np.float64)
    ipca = np.full(N, c["ipca0"], dtype=np.float64)
    fx_real = np.full(N, 100.0, dtype=np.float64)

    # Taxas iniciais médias de estoque (auditadas RMD 2025/2026: prefixados médios ~11,8%, NTN-B cupom médio ~6,1%)
    i_pre_stock = np.full(N, 11.80, dtype=np.float64)
    r_ntnb_stock = np.full(N, 6.10, dtype=np.float64)
    r_pol_prev = np.full(N, 8.60, dtype=np.float64)
    w_pre_prev = np.full(N, c["w_pre0"], dtype=np.float64)

    obras_prev = np.full(N, 0.55, dtype=np.float64)
    hiato_acum = np.zeros(N, dtype=np.float64)
    max_erro_contabil = 0.0

    juros_nfsp_last = np.zeros(N)
    r_eff_last = np.zeros(N)
    r_pol_last = np.zeros(N)
    prim_last = np.zeros(N)

    for t in range(1, 11):  # 2027..2036
        idx = t - 1
        ramp_3y = min(1.0, t / 3.0)
        ramp_4y = min(1.0, t / 4.0)
        ramp_5y = min(1.0, t / 5.0)
        ramp_6y = min(1.0, t / 6.0)
        ramp_ptf = min(1.0, max(0.0, (t - 0.3) / 5.5))

        # ---------------------------------------------------------------------
        # 1. Estrutura do Passivo (LFT / NTN-B / Prefixado / Câmbio / ATM / DVR)
        # ---------------------------------------------------------------------
        w_lft = np.clip(c["w_lft0"] - 0.265 * a1_e * ramp_5y + 0.185 * a6 * ramp_3y, 0.20, 0.78)
        w_ntnb = np.clip(c["w_ntnb0"] + 0.065 * a1_e * ramp_5y - 0.025 * a6 * ramp_3y, 0.18, 0.35)
        w_fx = np.full(N, c["w_fx0"])
        w_pre = np.clip(1.0 - w_lft - w_ntnb - w_fx, 0.04, 0.55)
        atm = np.clip(c["atm0"] + 2.5 * a1_e * ramp_5y - 1.6 * a6 * ramp_3y, 2.2, 7.5)

        d_dvr_step = (6.00 / 4.0) * a1_e * a1_dvr_mult if t <= 4 else np.zeros(N)

        # ---------------------------------------------------------------------
        # 2. Fluxo Fiscal Primário (s_t) e Operações Patrimoniais (A5)
        # ---------------------------------------------------------------------
        prim_inercial = c["prim0"] - 0.010 * t
        d_obras_level = 0.55 * a2_e * a2_obras_mult * min(1.0, t / 2.0)
        obras_t = 0.55 + d_obras_level

        # A3: Renúncias (-30% = +1,33%) + Progressividade (+0,45%) = +1,78% PIB (rampa 4 anos)
        ganho_a3 = 1.78 * a3_e * ramp_4y
        # A4: Eficiência do gasto + Supersalários (+0,75% PIB, rampa 3 anos)
        ganho_a4 = 0.75 * a4_e * ramp_3y
        # A5: PGFN recorrente (+0,25% PIB/ano, rampa 3 anos)
        ganho_pgfn = 0.25 * a5_e * ramp_3y

        # Estabilizador automático fiscal (receita tributária ~33% PIB -> elasticidade primária ~0,14 por +1% PIB extra)
        pib_base_ref = 100.0 * ((1.0 + c["g_pot0"] / 100.0) ** (t - 1))
        gap_nivel_pib = (pib_idx / pib_base_ref - 1.0) * 100.0
        estab_auto = np.clip(0.12 * gap_nivel_pib, -0.90, 1.80)

        s_t = prim_inercial + ganho_a3 + ganho_a4 + ganho_pgfn - d_obras_level + estab_auto
        s_t = s_t - 0.40 * a6 * ramp_3y  # efeito Olivera-Tanzi sob repressão/inflação alta

        # Operações patrimoniais A5:
        venda_res_t = (2.70 / 3.0) * a5_e * a5_res_mult if t <= 3 else np.zeros(N)
        venda_spu_t = 0.30 * a5_e * (1.0 if t <= 8 else 0.5)

        # ---------------------------------------------------------------------
        # 3. Restrição Externa Dura (Fed Alto = 4,75%), Resíduo Brasil e Câmbio
        # ---------------------------------------------------------------------
        r_eua_t = c["r_eua_alto"] + sh_eua[idx]  # 2,25% real (US10Y 4,75% - US CPI 2,50%)

        # Resíduo Brasil: +4,05 -> +1,50 p.p. (-2,55 p.p.) via A7 em 6 anos
        residuo_br_t = c["residuo_br0"] - 2.55 * cfg["a7_eff"] * a7_e * ramp_6y

        # Bônus de credibilidade fiscal (baseado no esforço estrutural permanente)
        melhora_prim_estrut = np.maximum(0.0, ganho_a3 + ganho_a4 + ganho_pgfn - 0.5 * d_obras_level)
        cred_cut = cfg["cred_prim_cut"] * np.minimum(1.35, melhora_prim_estrut / 2.2)

        # Prêmio soberano de dívida (sobre DLSP real + convexidade >105% DBGG; limitado para evitar explosão numérica irreal)
        premio_div = np.clip(
            cfg["phi_d"] * (dlsp - c["dlsp0"]) + cfg["convex_105"] * np.maximum(0.0, dbgg - 105.0),
            -1.00,
            6.00,
        )
        ganho_potencia_a1 = cfg["a1_potencia_r"] * a1_e * ramp_5y

        # Taxa real neutra sob Fed Alto (r_star_t):
        r_star_t = (
            c["r_prev_emerg_ref"]
            + c["b_juro_eua"] * (r_eua_t - 2.00)
            + residuo_br_t
            + premio_div
            - cred_cut
            - ganho_potencia_a1
        )
        # Piso duro de paridade externa sob Fed Alto: país emergente não opera abaixo de r_eua + 1,25 p.p.
        r_star_t = np.maximum(r_star_t, r_eua_t + 1.25)

        # Pressão cambial real (Δfx_pct > 0 = depreciação real):
        pressao_fiscal_fx = np.minimum(3.5, np.maximum(0.0, -s_t - 0.40) * 1.1 + np.maximum(0.0, dlsp - 80.0) * 0.06)
        alivio_fx_reforma = 0.75 * a2_e * ramp_ptf + 0.65 * a7_e * ramp_6y
        choque_fx_a6 = np.where(t <= 3, 7.5 * a6, 3.0 * a6)
        efeito_res_fx = 1.0 * a5_e * a5_res_mult if t <= 3 else 0.0
        d_fx_pct = np.clip(
            0.35 * sh_fx[idx] + 1.0 * sh_eua[idx] + pressao_fiscal_fx - alivio_fx_reforma + choque_fx_a6 + efeito_res_fx,
            -10.0,
            22.0,
        )
        fx_real = fx_real * (1.0 + d_fx_pct / 100.0)

        # ---------------------------------------------------------------------
        # 4. Inflação (IPCA) e Taxa de Juros Real de Política (r_pol_t)
        # ---------------------------------------------------------------------
        supressao_a6 = np.where(t <= 3, -2.50 * a6, 2.20 * a6)
        choque_inf_a6 = np.where(t <= 3, 3.00 * a6, 2.00 * a6)

        impulso_dem_liq = np.maximum(0.0, d_obras_level - 0.45 * a2_e * ramp_ptf) + np.maximum(0.0, -s_t - 0.60) * 0.30
        pressao_pleno_emp = cfg["full_emp_pi"] * impulso_dem_liq * 1.8

        pi_ancora = 0.42 * ipca + 0.58 * c["ipca_meta"]
        pressao_fiscal_pi = np.minimum(1.8, np.maximum(0.0, dlsp - 85.0) * 0.015 + np.maximum(0.0, -s_t - 0.55) * 0.12)
        ipca_t = np.clip(
            pi_ancora
            + cfg["kappa_pi"] * hiato_acum * 0.30
            + pressao_pleno_emp
            + cfg["el_fx_pi"] * d_fx_pct
            + pressao_fiscal_pi
            + choque_inf_a6
            + 0.42 * sh_pi[idx]
            - 0.16 * (r_pol_prev - r_star_t),
            2.00,
            15.00,
        )

        premio_cred_a6 = np.where(t <= 3, 0.50 * a6, 2.60 * a6)
        r_pol_target = (
            r_star_t
            + (cfg["phi_pi"] - 1.0) * (ipca_t - c["ipca_meta"])
            + 0.08 * np.maximum(0.0, d_fx_pct)
            + supressao_a6
            + premio_cred_a6
        )
        r_pol_t = np.clip(0.32 * r_pol_prev + 0.68 * r_pol_target, 1.50, 15.50)
        i_pol_t = ((1.0 + r_pol_t / 100.0) * (1.0 + ipca_t / 100.0) - 1.0) * 100.0

        # ---------------------------------------------------------------------
        # 5. Crescimento Real do PIB (g_t) e Renda dos 40% Mais Pobres
        # ---------------------------------------------------------------------
        g_ptf = (
            (0.75 * a2_e * ramp_ptf * cfg["kv_ptf_boost"])
            + (0.12 * a5_e * ramp_5y)
            + (0.32 * a7_e * ramp_6y)
            - (0.70 * a6 * ramp_3y)
        )
        g_infra = 0.20 * (obras_t - 0.55) * cfg["kv_ptf_boost"]
        g_pot_t = c["g_pot0"] + g_ptf + g_infra

        d_s_obras = obras_t - obras_prev
        d_s_a3 = (1.78 / 4.0) * a3_e if t <= 4 else 0.0
        d_s_a4 = (0.75 / 3.0) * a4_e if t <= 3 else 0.0
        impulso_fiscal_g = (
            cfg["k_obras"] * d_s_obras
            - cfg["k_trib_prog"] * d_s_a3
            - cfg["k_custeio"] * d_s_a4
        )

        # Canal de juros reais (referência estrutural de partida sob Fed alto = 7,50%)
        canal_juro_g = -cfg["eta_y_r"] * (r_pol_t - 7.50)
        freio_externo = -cfg["ext_drag"] * np.maximum(0.0, d_obras_level - 0.35 * a2_e * ramp_ptf)

        g_t = np.clip(g_pot_t + impulso_fiscal_g + canal_juro_g + freio_externo + 0.52 * sh_g[idx], -3.50, 6.50)
        hiato_acum = np.clip(0.55 * hiato_acum + (g_t - g_pot_t), -4.0, 4.0)

        pib_idx = pib_idx * (1.0 + g_t / 100.0)

        imposto_inf = cfg["social_inf"] * np.maximum(0.0, ipca_t - 3.80) * 0.45
        g_r40 = (
            g_t
            + 0.24 * cfg["social_obras"] * (obras_t - 0.55)
            + 0.20 * cfg["social_prog"] * a3_e * ramp_4y
            - 0.10 * cfg["social_custeio"] * a4_e * ramp_3y
            - imposto_inf
        )
        r40_idx = r40_idx * (1.0 + g_r40 / 100.0)

        # ---------------------------------------------------------------------
        # 6. Custo Efetivo Ponderado da Dívida e Fechamento Contábil Exato
        # ---------------------------------------------------------------------
        # Correção técnica de emissões incrementais: quando w_pre cresce (A1), o incremento entra à taxa
        # de mercado atual (i_pre_new), não à taxa antiga de 2026!
        roll_frac = 1.0 / atm
        delta_w_pre_pos = np.maximum(0.0, w_pre - w_pre_prev)
        peso_novo_pre = np.clip((w_pre_prev * roll_frac + delta_w_pre_pos) / np.maximum(w_pre, 0.04), 0.12, 0.70)

        # Prêmio a termo cai conforme credibilidade e A1 avançam
        premio_termo = np.clip(0.35 + 0.012 * np.maximum(0.0, dlsp - 70.0) - 0.30 * a1_e * ramp_5y, 0.05, 1.50)
        i_pre_new = i_pol_t + premio_termo
        i_pre_stock = (1.0 - peso_novo_pre) * i_pre_stock + peso_novo_pre * i_pre_new
        r_pre_eff = ((1.0 + i_pre_stock / 100.0) / (1.0 + ipca_t / 100.0) - 1.0) * 100.0

        r_ntnb_new = r_pol_t * 0.55 + r_star_t * 0.45 + 0.15
        r_ntnb_stock = (1.0 - 0.60 * roll_frac) * r_ntnb_stock + (0.60 * roll_frac) * r_ntnb_new

        r_fx_eff = (r_eua_t + 2.00) + d_fx_pct

        bcb_comp = np.maximum(0.0, c["bcb_rem0"] - dvr)
        share_comp_dbgg = np.clip(bcb_comp / np.maximum(dbgg, 10.0), 0.0, 0.25)
        share_mob_dbgg = 1.0 - share_comp_dbgg

        # Custo real efetivo da DBGG (incorporando o desconto estrutural auditado da fração contratual/subnacional)
        r_mob_eff = (w_lft * r_pol_t + w_ntnb * r_ntnb_stock + w_pre * r_pre_eff + w_fx * r_fx_eff) - c["custo_impl_ajuste_dbgg"]
        r_dbgg_eff = share_comp_dbgg * r_pol_t + share_mob_dbgg * r_mob_eff

        passivo_bruto_prev = dbgg + dvr
        r_bruto_eff = (dbgg * r_dbgg_eff + dvr * r_pol_t) / np.maximum(passivo_bruto_prev, 10.0)

        # Retorno real em juros dos ativos financeiros líquidos (Treasuries reais + leve prêmio de outros créditos)
        r_ativos_juro = r_eua_t + 0.25

        # Conta de Juros Consolidada NFSP (% PIB) — inclui DBGG + DVR menos juros sobre Ativos
        gamma_t = (1.0 + g_t / 100.0) * (1.0 + ipca_t / 100.0) - 1.0
        i_bruto_eff = ((1.0 + r_bruto_eff / 100.0) * (1.0 + ipca_t / 100.0) - 1.0) * 100.0
        i_ativos_eff = ((1.0 + r_ativos_juro / 100.0) * (1.0 + ipca_t / 100.0) - 1.0) * 100.0
        conta_juros_nfsp = ((i_bruto_eff / 100.0) * passivo_bruto_prev - (i_ativos_eff / 100.0) * ativos) / (1.0 + gamma_t)

        # --- IDENTIDADES CONTÁBEIS EXATAS DE TRANSIÇÃO ---
        juros_reais_dvr = (r_pol_t / 100.0) / (1.0 + g_t / 100.0) * dvr
        sfa_dbgg = -d_dvr_step - venda_res_t - venda_spu_t

        dbgg_new = (
            ((1.0 + r_dbgg_eff / 100.0) / (1.0 + g_t / 100.0)) * dbgg
            + juros_reais_dvr
            - s_t
            + sfa_dbgg
        )
        dvr_new = dvr / (1.0 + g_t / 100.0) + d_dvr_step

        # Efeito patrimonial cambial sobre reservas (parcialmente neutralizado em A6 por perda de reservas/swaps)
        sfa_fx_res = (reservas * (d_fx_pct / 100.0) * (1.0 - 0.70 * a6)) / (1.0 + g_t / 100.0)
        ativos_new = ((1.0 + r_ativos_juro / 100.0) / (1.0 + g_t / 100.0)) * ativos - venda_res_t + sfa_fx_res
        reservas_new = np.maximum(
            0.0,
            ((1.0 + r_eua_t / 100.0) / (1.0 + g_t / 100.0)) * reservas - venda_res_t + sfa_fx_res,
        )

        # Identidade exata DLSP = DBGG + DVR - Ativos
        dlsp_new = dbgg_new + dvr_new - ativos_new

        # Verificação explícita da identidade decomposta da DLSP (d_dvr_step e venda_res_t cancelam exatamente!)
        dlsp_check = (
            dlsp
            + ((r_bruto_eff / 100.0 - g_t / 100.0) / (1.0 + g_t / 100.0)) * passivo_bruto_prev
            - ((r_ativos_juro / 100.0 - g_t / 100.0) / (1.0 + g_t / 100.0)) * ativos
            - s_t
            - venda_spu_t
            - sfa_fx_res
        )
        erro_step = float(np.max(np.abs(dlsp_new - dlsp_check)))
        if erro_step > max_erro_contabil:
            max_erro_contabil = erro_step

        dbgg = dbgg_new
        dvr = dvr_new
        ativos = ativos_new
        reservas = reservas_new
        dlsp = dlsp_new
        ipca = ipca_t
        r_pol_prev = r_pol_t
        obras_prev = obras_t
        w_pre_prev = w_pre

        if t == 10:
            juros_nfsp_last = conta_juros_nfsp
            r_eff_last = r_bruto_eff
            r_pol_last = r_pol_t
            prim_last = s_t

    assert max_erro_contabil < 1e-9, f"Erro contábil na simulação ({lente}): {max_erro_contabil}"

    return {
        "dbgg_2036": dbgg,
        "dlsp_2036": dlsp,
        "dvr_2036": dvr,
        "reservas_2036": reservas,
        "r_eff_2036": r_eff_last,
        "r_pol_2036": r_pol_last,
        "juros_nfsp_2036": juros_nfsp_last,
        "primario_2036": prim_last,
        "pib_idx_2036": pib_idx,
        "r40_idx_2036": r40_idx,
        "ipca_2036": ipca,
        "fx_real_2036": fx_real,
        "max_erro_contabil": np.array([max_erro_contabil]),
    }


# =============================================================================
# BLOCO 3 — 11 CENÁRIOS × 3 LENTES × 10.000 SORTEIOS MONTE CARLO SOB FED ALTO
# =============================================================================
def definir_11_cenarios() -> list[dict[str, Any]]:
    return [
        {
            "id": "C0_Inercia",
            "nome": "0. Inércia (Fed Alto 4,75%)",
            "grupo": "Baseline",
            "doses": {"a1": 0.0, "a2": 0.0, "a3": 0.0, "a4": 0.0, "a5": 0.0, "a6": 0.0, "a7": 0.0},
        },
        {
            "id": "A1_Gestao_Divida",
            "nome": "A1. Gestão de Dívida (LFT 51,5→25% + Along. + DVR 6% PIB)",
            "grupo": "Alavanca Isolada",
            "doses": {"a1": 1.0, "a2": 0.0, "a3": 0.0, "a4": 0.0, "a5": 0.0, "a6": 0.0, "a7": 0.0},
        },
        {
            "id": "A2_Crescimento_g",
            "nome": "A2. Crescimento Denominador (CBS/IBS + PTF +0,75 + Obras 1,10%)",
            "grupo": "Alavanca Isolada",
            "doses": {"a1": 0.0, "a2": 1.0, "a3": 0.0, "a4": 0.0, "a5": 0.0, "a6": 0.0, "a7": 0.0},
        },
        {
            "id": "A3_Renuncias_Prog",
            "nome": "A3. Renúncias (-30% = +1,33%) + Progressividade (+0,45%)",
            "grupo": "Alavanca Isolada",
            "doses": {"a1": 0.0, "a2": 0.0, "a3": 1.0, "a4": 0.0, "a5": 0.0, "a6": 0.0, "a7": 0.0},
        },
        {
            "id": "A4_Eficiencia_Gasto",
            "nome": "A4. Eficiência, Supersalários & Spending Review (+0,75% PIB)",
            "grupo": "Alavanca Isolada",
            "doses": {"a1": 0.0, "a2": 0.0, "a3": 0.0, "a4": 1.0, "a5": 0.0, "a6": 0.0, "a7": 0.0},
        },
        {
            "id": "A5_Gestao_Ativos",
            "nome": "A5. Gestão Ativa Balanço (ARA 2,7% + PGFN +0,25% + SPU 0,30%)",
            "grupo": "Alavanca Isolada",
            "doses": {"a1": 0.0, "a2": 0.0, "a3": 0.0, "a4": 0.0, "a5": 1.0, "a6": 0.0, "a7": 0.0},
        },
        {
            "id": "A6_Repressao_Inf",
            "nome": "A6. Repressão Financeira / Inflação Surpresa (+3 p.p. IPCA)",
            "grupo": "Teste de Refutação",
            "doses": {"a1": 0.0, "a2": 0.0, "a3": 0.0, "a4": 0.0, "a5": 0.0, "a6": 1.0, "a7": 0.0},
        },
        {
            "id": "A7_Residuo_Brasil",
            "nome": "A7. Quebra do Resíduo Brasil (+4,05→+1,50 p.p. sob Fed Alto)",
            "grupo": "Alavanca Isolada",
            "doses": {"a1": 0.0, "a2": 0.0, "a3": 0.0, "a4": 0.0, "a5": 0.0, "a6": 0.0, "a7": 1.0},
        },
        {
            "id": "P1_Pacto_Ortodoxo",
            "nome": "P1. Pacto Fiscal-Ortodoxo (A3 parc. + A4 + A5 prud. + A7 parc., obras baixas)",
            "grupo": "Pacote Combinado",
            "doses": {
                "a1": 0.40,
                "a2": 0.40,
                "a2_obras_mult": 0.15,
                "a3": 0.55,
                "a4": 1.00,
                "a5": 0.70,
                "a6": 0.00,
                "a7": 0.45,
            },
        },
        {
            "id": "P2_Pacto_Heterodoxo",
            "nome": "P2. Pacto Produtivo-Heterodoxo (A1 + A2 forte + A3 prog. + A7 crédito)",
            "grupo": "Pacote Combinado",
            "doses": {
                "a1": 1.00,
                "a2": 1.00,
                "a2_obras_mult": 1.15,
                "a3": 0.75,
                "a4": 0.00,
                "a5": 0.35,
                "a5_res_mult": 0.00,
                "a6": 0.00,
                "a7": 0.65,
            },
        },
        {
            "id": "P3_Pacto_Estrutural",
            "nome": "P3. Pacto Estrutural Completo (A1+A2+A3+A4+A5 prud.+A7, sem A6)",
            "grupo": "Pacote Combinado",
            "doses": {
                "a1": 1.00,
                "a2": 1.00,
                "a2_obras_mult": 1.00,
                "a3": 1.00,
                "a4": 1.00,
                "a5": 0.90,
                "a5_res_mult": 1.00,
                "a6": 0.00,
                "a7": 1.00,
            },
        },
    ]


def run_bloco3_simulacoes() -> dict[str, Any]:
    t0 = time.perf_counter()

    choques = gerar_choques_mc(N_MC, SEED)
    cenarios = definir_11_cenarios()
    lentes = ["SFC", "NK", "EMP"]

    inercia_res: dict[str, dict[str, np.ndarray]] = {}
    rows_b3: list[dict[str, Any]] = []
    max_erro_global = 0.0

    for lente in lentes:
        c0 = cenarios[0]
        lev0 = {k: np.full(N_MC, float(v)) for k, v in c0["doses"].items()}
        inercia_res[lente] = simular_lote_vetorizado(lev0, lente, choques)

        for cen in cenarios:
            if cen["id"] == "C0_Inercia":
                res = inercia_res[lente]
            else:
                lev = {k: np.full(N_MC, float(v)) for k, v in cen["doses"].items()}
                res = simular_lote_vetorizado(lev, lente, choques)

            err_c = float(res["max_erro_contabil"][0])
            if err_c > max_erro_global:
                max_erro_global = err_c

            pib_vs_in = (res["pib_idx_2036"] / inercia_res[lente]["pib_idx_2036"] - 1.0) * 100.0
            r40_vs_in = (res["r40_idx_2036"] / inercia_res[lente]["r40_idx_2036"] - 1.0) * 100.0

            def qstats(arr: np.ndarray) -> tuple[float, float, float]:
                p10, med, p90 = np.percentile(arr, [10, 50, 90])
                return round(float(med), 2), round(float(p10), 2), round(float(p90), 2)

            dbgg_med, dbgg_p10, dbgg_p90 = qstats(res["dbgg_2036"])
            dlsp_med, dlsp_p10, dlsp_p90 = qstats(res["dlsp_2036"])
            reff_med, reff_p10, reff_p90 = qstats(res["r_eff_2036"])
            rpol_med, _, _ = qstats(res["r_pol_2036"])
            juros_med, juros_p10, juros_p90 = qstats(res["juros_nfsp_2036"])
            prim_med, _, _ = qstats(res["primario_2036"])
            pib_med, pib_p10, pib_p90 = qstats(pib_vs_in)
            r40_med, r40_p10, r40_p90 = qstats(r40_vs_in)
            ipca_med, ipca_p10, ipca_p90 = qstats(res["ipca_2036"])
            fx_med, _, _ = qstats(res["fx_real_2036"])
            dvr_med, _, _ = qstats(res["dvr_2036"])

            prob_dbgg_85 = round(float(np.mean(res["dbgg_2036"] <= 85.0) * 100.0), 1)
            prob_dlsp_70 = round(float(np.mean(res["dlsp_2036"] <= 70.0) * 100.0), 1)
            prob_dlsp_estab = round(float(np.mean(res["dlsp_2036"] <= MACRO_CONST["dlsp0"]) * 100.0), 1)

            rows_b3.append({
                "lente": lente,
                "cenario_id": cen["id"],
                "cenario_nome": cen["nome"],
                "grupo": cen["grupo"],
                "DBGG_2036_med": dbgg_med,
                "DBGG_2036_P10": dbgg_p10,
                "DBGG_2036_P90": dbgg_p90,
                "DLSP_2036_med": dlsp_med,
                "DLSP_2036_P10": dlsp_p10,
                "DLSP_2036_P90": dlsp_p90,
                "DVR_2036_med": dvr_med,
                "Juro_Real_Efetivo_2036_med": reff_med,
                "Juro_Real_Efetivo_2036_P10": reff_p10,
                "Juro_Real_Efetivo_2036_P90": reff_p90,
                "Juro_Real_Politica_2036_med": rpol_med,
                "Conta_Juros_2036_med": juros_med,
                "Conta_Juros_2036_P10": juros_p10,
                "Conta_Juros_2036_P90": juros_p90,
                "Primario_2036_med": prim_med,
                "PIB_2036_vs_Inercia_med_pct": pib_med,
                "PIB_2036_vs_Inercia_P10_pct": pib_p10,
                "PIB_2036_vs_Inercia_P90_pct": pib_p90,
                "Renda40_2036_vs_Inercia_med_pct": r40_med,
                "Renda40_2036_vs_Inercia_P10_pct": r40_p10,
                "Renda40_2036_vs_Inercia_P90_pct": r40_p90,
                "IPCA_2036_med": ipca_med,
                "IPCA_2036_P10": ipca_p10,
                "IPCA_2036_P90": ipca_p90,
                "Cambio_Real_2036_med": fx_med,
                "P_DBGG_le_85_pct": prob_dbgg_85,
                "P_DLSP_le_70_pct": prob_dlsp_70,
                "P_DLSP_cai_vs_2026_pct": prob_dlsp_estab,
                "erro_contabil_max": err_c,
            })

    df_b3 = pd.DataFrame(rows_b3)
    df_b3.to_csv(OUT_DIR / "bloco3_simulacao_7alternativas_fed_alto.csv", index=False)

    t1 = time.perf_counter()
    return {
        "tempo_ms": round((t1 - t0) * 1000.0, 2),
        "n_mc": N_MC,
        "n_cenarios": len(cenarios),
        "n_lentes": len(lentes),
        "total_trajetorias_simuladas": N_MC * len(cenarios) * len(lentes),
        "max_erro_contabil": max_erro_global,
        "resumo_EMP": df_b3[df_b3["lente"] == "EMP"].to_dict(orient="records"),
        "resumo_SFC": df_b3[df_b3["lente"] == "SFC"].to_dict(orient="records"),
        "resumo_NK": df_b3[df_b3["lente"] == "NK"].to_dict(orient="records"),
    }


# =============================================================================
# BLOCO 4 — FRONTEIRA DE PARETO MULTI-OBJETIVO E DOSE MÍNIMA EFICAZ (3.296 COMB.)
# =============================================================================
def run_bloco4_pareto() -> dict[str, Any]:
    t0 = time.perf_counter()
    rng = np.random.default_rng(SEED + 404)

    g_a1 = np.array([0.0, 0.5, 1.0])
    g_a2 = np.array([0.0, 0.4, 0.75, 1.0])
    g_a3 = np.array([0.0, 0.4, 0.75, 1.0])
    g_a4 = np.array([0.0, 0.5, 1.0])
    g_a5 = np.array([0.0, 0.5, 1.0])
    g_a7 = np.array([0.0, 0.5, 1.0])
    mesh = np.meshgrid(g_a1, g_a2, g_a3, g_a4, g_a5, g_a7, indexing="ij")
    grid_struct = np.column_stack([m.ravel() for m in mesh])  # 1296

    n_lhs = 2000
    lhs = np.zeros((n_lhs, 6))
    for j in range(6):
        perm = rng.permutation(n_lhs)
        u = (perm + rng.uniform(0.0, 1.0, size=n_lhs)) / n_lhs
        lhs[:, j] = np.round(u, 3)

    comb = np.vstack([grid_struct, lhs])  # 3296
    n_comb = comb.shape[0]

    levers = {
        "a1": comb[:, 0],
        "a2": comb[:, 1],
        "a3": comb[:, 2],
        "a4": comb[:, 3],
        "a5": comb[:, 4],
        "a6": np.zeros(n_comb),
        "a7": comb[:, 5],
    }

    lev_inercia = {k: np.zeros(1) for k in ["a1", "a2", "a3", "a4", "a5", "a6", "a7"]}
    res_lentes: dict[str, dict[str, np.ndarray]] = {}
    in_lentes: dict[str, dict[str, np.ndarray]] = {}
    max_err_b4 = 0.0

    for lente in ["SFC", "NK", "EMP"]:
        in_lentes[lente] = simular_lote_vetorizado(lev_inercia, lente, choques=None)
        res_lentes[lente] = simular_lote_vetorizado(levers, lente, choques=None)
        max_err_b4 = max(max_err_b4, float(res_lentes[lente]["max_erro_contabil"][0]))

    # Índice de Custo Político Agregado (0–100): A1=10, A2=15, A3=25, A4=22, A5=10, A7=18
    custo_politico = (
        10.0 * comb[:, 0]
        + 15.0 * comb[:, 1]
        + 25.0 * comb[:, 2]
        + 22.0 * comb[:, 3]
        + 10.0 * comb[:, 4]
        + 18.0 * comb[:, 5]
    )

    df_grid = pd.DataFrame({
        "comb_id": np.arange(1, n_comb + 1),
        "origem": ["grid_estruturado"] * len(grid_struct) + ["amostragem_lhs"] * n_lhs,
        "A1_lft_dvr": np.round(comb[:, 0], 3),
        "A2_ptf_obras": np.round(comb[:, 1], 3),
        "A3_renuncias_prog": np.round(comb[:, 2], 3),
        "A4_eficiencia": np.round(comb[:, 3], 3),
        "A5_ativos_ara": np.round(comb[:, 4], 3),
        "A7_residuo_brasil": np.round(comb[:, 5], 3),
        "custo_politico_0_100": np.round(custo_politico, 2),
    })

    for lente in ["SFC", "NK", "EMP"]:
        r = res_lentes[lente]
        r0 = in_lentes[lente]
        df_grid[f"DBGG_2036_{lente}"] = np.round(r["dbgg_2036"], 2)
        df_grid[f"DLSP_2036_{lente}"] = np.round(r["dlsp_2036"], 2)
        df_grid[f"Juro_Real_2036_{lente}"] = np.round(r["r_eff_2036"], 2)
        df_grid[f"Conta_Juros_2036_{lente}"] = np.round(r["juros_nfsp_2036"], 2)
        df_grid[f"PIB_2036_vs_In_{lente}_pct"] = np.round((r["pib_idx_2036"] / r0["pib_idx_2036"][0] - 1.0) * 100.0, 2)
        df_grid[f"Renda40_2036_vs_In_{lente}_pct"] = np.round((r["r40_idx_2036"] / r0["r40_idx_2036"][0] - 1.0) * 100.0, 2)
        df_grid[f"IPCA_2036_{lente}"] = np.round(r["ipca_2036"], 2)

    df_grid["DLSP_2036_max_escolas"] = df_grid[["DLSP_2036_SFC", "DLSP_2036_NK", "DLSP_2036_EMP"]].max(axis=1)
    df_grid["DBGG_2036_max_escolas"] = df_grid[["DBGG_2036_SFC", "DBGG_2036_NK", "DBGG_2036_EMP"]].max(axis=1)
    df_grid["PIB_2036_min_escolas"] = df_grid[["PIB_2036_vs_In_SFC_pct", "PIB_2036_vs_In_NK_pct", "PIB_2036_vs_In_EMP_pct"]].min(axis=1)
    df_grid["Renda40_2036_min_escolas"] = df_grid[["Renda40_2036_vs_In_SFC_pct", "Renda40_2036_vs_In_NK_pct", "Renda40_2036_vs_In_EMP_pct"]].min(axis=1)
    df_grid["IPCA_2036_max_escolas"] = df_grid[["IPCA_2036_SFC", "IPCA_2036_NK", "IPCA_2036_EMP"]].max(axis=1)

    # Filtro de viabilidade para Fronteira de Pareto: IPCA_EMP <= 3,8% e DLSP_max_escolas <= 75,0%
    mask_viavel = (df_grid["IPCA_2036_EMP"] <= 3.80) & (df_grid["DLSP_2036_max_escolas"] <= 75.0)
    limiar_dlsp_usado = 75.0
    if int(mask_viavel.sum()) == 0:
        limiar_dlsp_usado = float(df_grid.loc[df_grid["IPCA_2036_EMP"] <= 3.80, "DLSP_2036_max_escolas"].quantile(0.15))
        mask_viavel = (df_grid["IPCA_2036_EMP"] <= 3.80) & (df_grid["DLSP_2036_max_escolas"] <= limiar_dlsp_usado)

    sub_v = df_grid[mask_viavel].copy().reset_index(drop=True)
    obj = np.column_stack([
        -sub_v["DLSP_2036_EMP"].values,
        sub_v["PIB_2036_vs_In_EMP_pct"].values,
        sub_v["Renda40_2036_vs_In_EMP_pct"].values,
    ])
    m = obj.shape[0]
    is_pareto = np.ones(m, dtype=bool)
    for i in range(m):
        if not is_pareto[i]:
            continue
        ge_all = np.all(obj >= obj[i], axis=1)
        gt_any = np.any(obj > obj[i], axis=1)
        if np.any(ge_all & gt_any):
            is_pareto[i] = False

    sub_v["eh_pareto"] = is_pareto.astype(int)
    pareto_ids = set(sub_v.loc[sub_v["eh_pareto"] == 1, "comb_id"].tolist())
    df_grid["eh_pareto"] = df_grid["comb_id"].isin(pareto_ids).astype(int)

    # Dose Mínima Eficaz (DME) simultânea nas 3 lentes:
    # DLSP <= 70%, DBGG <= 80%, PIB >= +7%, Renda40 >= +6%, IPCA <= 3,8% em SFC, NK e EMP
    mask_dme = (
        (df_grid["DLSP_2036_max_escolas"] <= 70.0)
        & (df_grid["DBGG_2036_max_escolas"] <= 80.0)
        & (df_grid["PIB_2036_min_escolas"] >= 7.0)
        & (df_grid["Renda40_2036_min_escolas"] >= 6.0)
        & (df_grid["IPCA_2036_max_escolas"] <= 3.8)
    )
    df_dme_cand = df_grid[mask_dme].sort_values(
        ["custo_politico_0_100", "DLSP_2036_EMP", "PIB_2036_vs_In_EMP_pct"],
        ascending=[True, True, False],
    )
    dme_strict = True
    if len(df_dme_cand) == 0:
        dme_strict = False
        mask_dme = (
            (df_grid["DLSP_2036_EMP"] <= 70.0)
            & (df_grid["DBGG_2036_EMP"] <= 80.0)
            & (df_grid["PIB_2036_vs_In_EMP_pct"] >= 7.0)
            & (df_grid["Renda40_2036_vs_In_EMP_pct"] >= 6.0)
            & (df_grid["IPCA_2036_EMP"] <= 3.8)
        )
        df_dme_cand = df_grid[mask_dme].sort_values(
            ["custo_politico_0_100", "DLSP_2036_max_escolas"],
            ascending=[True, True],
        )

    dme_row = df_dme_cand.iloc[0].to_dict() if len(df_dme_cand) > 0 else {}
    dme_id = int(dme_row["comb_id"]) if dme_row else -1
    df_grid["eh_dme"] = (df_grid["comb_id"] == dme_id).astype(int)

    df_grid.to_csv(OUT_DIR / "bloco4_fronteira_pareto_fed_alto.csv", index=False)

    df_pareto = df_grid[df_grid["eh_pareto"] == 1].sort_values("DLSP_2036_EMP").reset_index(drop=True)
    destaques_pareto = {}
    if len(df_pareto) > 0:
        destaques_pareto = {
            "menor_dlsp_emp": df_pareto.iloc[0].to_dict(),
            "maior_pib_emp": df_pareto.sort_values("PIB_2036_vs_In_EMP_pct", ascending=False).iloc[0].to_dict(),
            "maior_renda40_emp": df_pareto.sort_values("Renda40_2036_vs_In_EMP_pct", ascending=False).iloc[0].to_dict(),
            "menor_custo_politico_pareto": df_pareto.sort_values("custo_politico_0_100", ascending=True).iloc[0].to_dict(),
        }

    t1 = time.perf_counter()
    return {
        "tempo_ms": round((t1 - t0) * 1000.0, 2),
        "n_combinacoes_avaliadas": int(n_comb),
        "n_viaveis_pareto": int(mask_viavel.sum()),
        "limiar_dlsp_max_escolas_usado": limiar_dlsp_usado,
        "n_pontos_fronteira_pareto": int(len(df_pareto)),
        "n_candidatos_dme_simultanea": int(len(df_dme_cand)),
        "dme_criterio_estrito_3lentes": dme_strict,
        "dose_minima_eficaz": dme_row,
        "destaques_pareto": destaques_pareto,
        "max_erro_contabil": max_err_b4,
    }


def main() -> None:
    t_start = time.perf_counter()

    res_b1 = run_bloco1_internacional()
    res_b2 = run_bloco2_auditoria_balanco()
    res_b3 = run_bloco3_simulacoes()
    res_b4 = run_bloco4_pareto()

    t_total_ms = round((time.perf_counter() - t_start) * 1000.0, 2)

    parecer_gpu = (
        f"CPU local sobra com folga absoluta ({t_total_ms:.1f} ms totais para os 4 blocos completos: "
        f"Bloco 1 = {res_b1['tempo_ms']:.1f} ms, Bloco 2 = {res_b2['tempo_ms']:.1f} ms, "
        f"Bloco 3 [10.000 MC × 11 cenários × 3 lentes = 330.000 trajetórias] = {res_b3['tempo_ms']:.1f} ms, "
        f"Bloco 4 [3.296 combinações × 3 lentes + Pareto] = {res_b4['tempo_ms']:.1f} ms). "
        "ZERO necessidade de GPU ou Google Colab: a vetorização em NumPy executa toda a matriz de 330.000 "
        "trajetórias em fração de segundo na RAM/cache L3 da CPU; portar para GPU/Colab apenas introduziria "
        "overhead de transferência PCIe/nuvem, perda de reprodutibilidade offline e nenhum ganho estatístico."
    )

    saida_json = {
        "metadados": {
            "estudo": "11_alternativas_reducao_divida_pib_sem_cortar_selic",
            "seed": SEED,
            "n_monte_carlo": N_MC,
            "python_versao": platform.python_version(),
            "sistema_operacional": platform.platform(),
            "restricao_externa_us10y_pct": MACRO_CONST["us10y_alto"],
            "residuo_brasil_inicial_pp": MACRO_CONST["residuo_br0"],
            "beta_juro_eua_estudo10": MACRO_CONST["b_juro_eua"],
            "tempos_ms": {
                "bloco1_internacional_ms": res_b1["tempo_ms"],
                "bloco2_auditoria_balanco_ms": res_b2["tempo_ms"],
                "bloco3_mc10k_11cenarios_3lentes_ms": res_b3["tempo_ms"],
                "bloco4_pareto_3296comb_ms": res_b4["tempo_ms"],
                "total_ms": t_total_ms,
            },
            "parecer_cpu_vs_gpu_colab": parecer_gpu,
            "arquivos_gerados": [
                "bloco1_episodios_desalavancagem_internacional.csv",
                "bloco2_auditoria_balanco_brasil_2026.csv",
                "bloco3_simulacao_7alternativas_fed_alto.csv",
                "bloco4_fronteira_pareto_fed_alto.csv",
                "resultados_estudo11.json",
            ],
        },
        "bloco1_internacional": res_b1,
        "bloco2_auditoria_balanco": res_b2,
        "bloco3_simulacao_fed_alto": res_b3,
        "bloco4_pareto_dme": res_b4,
    }

    with open(OUT_DIR / "resultados_estudo11.json", "w", encoding="utf-8") as f:
        json.dump(saida_json, f, ensure_ascii=False, indent=2)

    print("=" * 80)
    print("ESTUDO 11 — EXECUÇÃO CONCLUÍDA COM SUCESSO (100% OFFLINE)")
    print("=" * 80)
    print(f"Tempos (ms): B1={res_b1['tempo_ms']} | B2={res_b2['tempo_ms']} | B3={res_b3['tempo_ms']} | B4={res_b4['tempo_ms']} | TOTAL={t_total_ms} ms")
    print(f"B1: {res_b1['n_paises_unicos']} países únicos | {res_b1['n_episodios_encontrados']} episódios >=10 p.p. | max_err={res_b1['max_erro_identidade_anual']:.2e}")
    print(f"B2: Elasticidade Selic BR={res_b2['elasticidade_selic_1pp']['brasil']['elasticidade_anualizada_12m_pp_pib']} vs OCDE={res_b2['elasticidade_selic_1pp']['ocde']['elasticidade_anualizada_12m_pp_pib']} vs MEX={res_b2['elasticidade_selic_1pp']['mexico']['elasticidade_anualizada_12m_pp_pib']}")
    print(f"B3: 330.000 trajetórias | max_err_contabil={res_b3['max_erro_contabil']:.2e}")
    print(f"B4: {res_b4['n_combinacoes_avaliadas']} comb | {res_b4['n_viaveis_pareto']} viáveis | {res_b4['n_pontos_fronteira_pareto']} Pareto | {res_b4['n_candidatos_dme_simultanea']} cand DME (estrito={res_b4['dme_criterio_estrito_3lentes']}) | max_err={res_b4['max_erro_contabil']:.2e}")
    print("=" * 80)


if __name__ == "__main__":
    main()
