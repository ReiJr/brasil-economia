#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Estudo 09 (v2 Enriquecido — 100% offline sobre dados oficiais coletados):
1) Incorpora Passivo Interno Liquido do BCB (SGS 4516 % PIB e SGS 4481 R$ mi — Compromissadas + DVR + Base)
   ao Bloco 2 (bloco2_moeda_endogena_brasil.csv), distinguindo-o explicitamente de compromissadas_m3 (SGS 1839/27812).
2) Cria Bloco 5 — Investimento Publico Amplo (FGV IBRE 1947-2025: GC, GE, GM, GG, Estatais EPU, SP Total
   e Investimento Privado Implicito) + teste econometrico OLS-HAC de Crowding-In vs. Crowding-Out (1996-2025).
3) Gera resumo estruturado de Shapley do Horse Race (bloco4_shapley_resumo.csv) e atualiza resultados_estudo09.json.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats

ROOT = Path(__file__).resolve().parents[3]
RAW_V2 = ROOT / "dados" / "raw" / "estudo09_v2"
PROC = ROOT / "dados" / "processed"
OUT = Path(__file__).resolve().parents[1] / "resultados"


def ols_hac(y: np.ndarray, X: np.ndarray, max_lag: int = 2) -> dict:
    y = np.asarray(y, dtype=float)
    X = np.asarray(X, dtype=float)
    n, k = X.shape
    XtX_inv = np.linalg.pinv(X.T @ X)
    beta = XtX_inv @ (X.T @ y)
    resid = y - X @ beta
    S = np.zeros((k, k))
    for i in range(n):
        xi = X[i : i + 1, :].T
        S += (resid[i] ** 2) * (xi @ xi.T)
    for lag in range(1, max_lag + 1):
        w = 1.0 - lag / (max_lag + 1.0)
        G = np.zeros((k, k))
        for t in range(lag, n):
            G += resid[t] * resid[t - lag] * (X[t : t + 1, :].T @ X[t - lag : t - lag + 1, :])
        S += w * (G + G.T)
    dof = max(1, n - k)
    cov = (n / dof) * (XtX_inv @ S @ XtX_inv)
    se = np.sqrt(np.maximum(np.diag(cov), 1e-18))
    tstat = beta / se
    pval = 2.0 * (1.0 - stats.t.cdf(np.abs(tstat), df=dof))
    ss_res = float(np.sum(resid ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else 0.0
    r2_adj = 1.0 - (1.0 - r2) * (n - 1) / dof if dof > 0 else r2
    return {"beta": beta, "se": se, "t": tstat, "p": pval, "r2": r2, "r2_adj": r2_adj, "n": n}


def main() -> None:
    print("=== 1. ENRIQUECENDO BLOCO 2 COM PASSIVO INTERNO BCB (SGS 4516 / 4481) ===")
    df_b2 = pd.read_csv(OUT / "bloco2_moeda_endogena_brasil.csv")
    df_4516 = pd.read_csv(RAW_V2 / "bcb_sgs_4516.csv", parse_dates=["data"])
    df_4481 = pd.read_csv(RAW_V2 / "bcb_sgs_4481.csv", parse_dates=["data"])

    # Valor de fim de ano (dezembro; ou ultimo mes disponivel em 2026 = out/2026)
    df_4516["ano"] = df_4516["data"].dt.year
    df_4481["ano"] = df_4481["data"].dt.year
    s4516_yr = df_4516.sort_values("data").groupby("ano")["valor"].last().to_dict()
    s4481_yr = df_4481.sort_values("data").groupby("ano")["valor"].last().to_dict()

    df_b2["dlsp_interna_bcb_pct_pib"] = df_b2["ano"].map(s4516_yr).round(2)
    df_b2["dlsp_interna_bcb_rs_bi"] = df_b2["ano"].map(lambda a: round(s4481_yr[a] / 1000.0, 1) if a in s4481_yr else np.nan)
    df_b2["enxugamento_bcb_est_pct_pib"] = (df_b2["dlsp_interna_bcb_pct_pib"] - df_b2["base_monetaria_pct_pib"]).round(2)
    df_b2.to_csv(OUT / "bloco2_moeda_endogena_brasil.csv", index=False)

    sub_b2 = df_b2[df_b2["ano"].isin([2002, 2007, 2010, 2015, 2019, 2020, 2023, 2025, 2026])]
    print(sub_b2[["periodo", "base_monetaria_pct_pib", "compromissadas_m3_pct_pib", "dlsp_interna_bcb_pct_pib", "enxugamento_bcb_est_pct_pib", "m4_pct_pib", "multiplicador_aparente_m4_base"]].to_string(index=False))

    print("\n=== 2. BLOCO 5 — INVESTIMENTO PUBLICO AMPLO (FGV IBRE 1995-2025) & CROWDING-IN/OUT ===")
    df_fgv = pd.read_csv(PROC / "painel_fgv_investimento_publico_1947_2025.csv")
    df_anual = pd.read_csv(PROC / "painel_anual_expandido.csv")
    df_b1 = pd.read_csv(OUT / "bloco1_balancos_setoriais_godley_brasil.csv")

    m = df_fgv[df_fgv["ano"] >= 1995].copy().sort_values("ano")
    m = m.merge(
        df_anual[["ano", "pib_var_real_anual_pct", "juro_real_expost_anual_pct", "termos_de_troca_media"]],
        on="ano",
        how="left",
    )
    m = m.merge(
        df_b1[df_b1["ano_fechado"] == 1][["ano", "SF_priv_pct_pib", "SF_pub_pct_pib", "SF_ext_bcb_pct_pib", "juros_nominais_pct_pib", "credito_total_pct_pib"]],
        on="ano",
        how="left",
    )
    m["peso_publico_na_fbcf_pct"] = (100.0 * m["inv_publico_total_sp_pct_pib"] / m["fbcf_total_fgv_pct_pib"]).round(2)
    m["peso_estatais_no_publico_pct"] = (100.0 * m["inv_epu_estatais_pct_pib"] / m["inv_publico_total_sp_pct_pib"]).round(2)
    m.to_csv(OUT / "bloco5_investimento_publico_amplo_fgv.csv", index=False)

    # Regressoes anuais OLS-HAC (1996-2025 e 2003-2025): Crowding-In vs Crowding-Out
    m["d_priv"] = m["inv_privado_impl_pct_pib"].diff()
    m["d_fbcf"] = m["fbcf_total_fgv_pct_pib"].diff()
    m["d_sp"] = m["inv_publico_total_sp_pct_pib"].diff()
    m["d_sp_L1"] = m["d_sp"].shift(1)
    m["d_gg"] = m["inv_gg_pct_pib"].diff()
    m["d_epu"] = m["inv_epu_estatais_pct_pib"].diff()
    m["d_gg_L1"] = m["d_gg"].shift(1)
    m["d_epu_L1"] = m["d_epu"].shift(1)
    m["d_r"] = m["juro_real_expost_anual_pct"].diff()
    m["d_r_L1"] = m["d_r"].shift(1)
    m["g_pib_L1"] = m["pib_var_real_anual_pct"].shift(1)
    m["dln_tot"] = 100.0 * np.log(m["termos_de_troca_media"]).diff()
    m["d_cred"] = m["credito_total_pct_pib"].diff()

    reg_rows = []
    specs = [
        ("S1_Contemp_1997_2025", "d_priv", ["d_sp", "g_pib_L1", "d_r_L1", "dln_tot"], (1997, 2025)),
        ("S2_Defasado_L1_1997_2025", "d_priv", ["d_sp_L1", "g_pib_L1", "d_r_L1", "dln_tot"], (1997, 2025)),
        ("S3_GG_vs_Estatais_Contemp_1997_2025", "d_priv", ["d_gg", "d_epu", "g_pib_L1", "d_r_L1", "dln_tot"], (1997, 2025)),
        ("S4_GG_vs_Estatais_L1_1997_2025", "d_priv", ["d_gg_L1", "d_epu_L1", "g_pib_L1", "d_r_L1", "dln_tot"], (1997, 2025)),
        ("S5_FBCF_Total_L1_1997_2025", "d_fbcf", ["d_sp_L1", "g_pib_L1", "d_r_L1", "dln_tot"], (1997, 2025)),
        ("S6_Pos2008_ComCredito", "d_priv", ["d_sp", "d_sp_L1", "d_cred", "d_r_L1"], (2008, 2025)),
    ]
    for sname, ycol, xcols, (a1, a2) in specs:
        sub = m[(m["ano"] >= a1) & (m["ano"] <= a2)].dropna(subset=[ycol] + xcols)
        X = np.column_stack([np.ones(len(sub))] + [sub[c].values for c in xcols])
        res = ols_hac(sub[ycol].values, X, max_lag=2)
        for i, col in enumerate(xcols, start=1):
            reg_rows.append({
                "especificacao": sname,
                "periodo": f"{int(sub['ano'].min())}–{int(sub['ano'].max())}",
                "T": res["n"],
                "y": ycol,
                "variavel": col,
                "coef": round(float(res["beta"][i]), 4),
                "se_hac": round(float(res["se"][i]), 4),
                "p_hac": round(float(res["p"][i]), 4),
                "r2": round(float(res["r2"]), 4),
                "r2_adj": round(float(res["r2_adj"]), 4),
            })
    df_reg5 = pd.DataFrame(reg_rows)
    df_reg5.to_csv(OUT / "bloco5_crowding_in_out_regressoes.csv", index=False)

    # Correlacoes simples 1995-2025 (nivel e diff)
    sub_corr = m.dropna(subset=["inv_publico_total_sp_pct_pib", "inv_privado_impl_pct_pib"])
    r_lvl, p_lvl = stats.pearsonr(sub_corr["inv_publico_total_sp_pct_pib"], sub_corr["inv_privado_impl_pct_pib"])
    sub_d = m.dropna(subset=["d_sp", "d_priv"])
    r_dif, p_dif = stats.pearsonr(sub_d["d_sp"], sub_d["d_priv"])
    sub_epu = m.dropna(subset=["inv_epu_estatais_pct_pib", "inv_privado_impl_pct_pib"])
    r_epu, p_epu = stats.pearsonr(sub_epu["inv_epu_estatais_pct_pib"], sub_epu["inv_privado_impl_pct_pib"])

    print(f"Correlacoes 1995-2025 (n={len(sub_corr)}):")
    print(f"  Nivel SP_Total vs Inv_Privado: r={r_lvl:.4f} (p={p_lvl:.4f})")
    print(f"  Diff  d_SP     vs d_Privado  : r={r_dif:.4f} (p={p_dif:.4f})")
    print(f"  Nivel Estatais vs Inv_Privado: r={r_epu:.4f} (p={p_epu:.4f})")
    print("\nPrincipais coeficientes Crowding-In/Out (OLS-HAC):")
    print(df_reg5[df_reg5["variavel"].str.contains("d_sp|d_gg|d_epu|d_cred|d_r_L1")].to_string(index=False))

    print("\n=== 3. RESUMO SHAPLEY (BLOCO 4) & ATUALIZACAO JSON ===")
    jpath = OUT / "resultados_estudo09.json"
    jdata = json.loads(jpath.read_text(encoding="utf-8"))
    shap_rows = []
    for esp_key, esp_obj in jdata.get("bloco4_horse_race_fbkf", {}).get("especificacoes", {}).items():
        sh = esp_obj.get("shapley_importancia_relativa_pct", {})
        r2m5 = esp_obj.get("r2_por_modelo", {}).get("M5_Abrangente_HorseRace", None)
        r2adj = esp_obj.get("r2_adj_por_modelo", {}).get("M5_Abrangente_HorseRace", None)
        if sh:
            shap_rows.append({
                "especificacao": esp_key,
                "amostra": esp_obj.get("amostra", ""),
                "T": esp_obj.get("T", None),
                "r2_m5": round(float(r2m5), 4) if r2m5 is not None else None,
                "r2_adj_m5": round(float(r2adj), 4) if r2adj is not None else None,
                "M1_Acelerador_Demanda_pct": sh.get("M1_Acelerador_Demanda"),
                "M2_Financiamento_Credito_Juros_pct": sh.get("M2_Financiamento_Credito_Juros"),
                "M3_Poupanca_Fiscal_pct": sh.get("M3_Poupanca_Fiscal"),
                "M4_Restricao_Externa_pct": sh.get("M4_Restricao_Externa"),
            })
    df_shap = pd.DataFrame(shap_rows)
    df_shap.to_csv(OUT / "bloco4_shapley_resumo.csv", index=False)
    print(df_shap.to_string(index=False))

    jdata["bloco2_moeda_endogena"]["dlsp_interna_bcb_sgs4516_2026_pct_pib"] = float(df_b2.iloc[-1]["dlsp_interna_bcb_pct_pib"])
    jdata["bloco2_moeda_endogena"]["dlsp_interna_bcb_sgs4481_2026_rs_bi"] = float(df_b2.iloc[-1]["dlsp_interna_bcb_rs_bi"])
    jdata["bloco2_moeda_endogena"]["enxugamento_bcb_est_2026_pct_pib"] = float(df_b2.iloc[-1]["enxugamento_bcb_est_pct_pib"])
    jdata["bloco5_investimento_publico_amplo_fgv"] = {
        "fonte": "Observatorio de Politica Fiscal (FGV IBRE) — Serie Historica 1947-2025",
        "correlacoes_1995_2025": {
            "nivel_sp_vs_privado": {"r": round(float(r_lvl), 4), "p": round(float(p_lvl), 4)},
            "diff_sp_vs_privado": {"r": round(float(r_dif), 4), "p": round(float(p_dif), 4)},
            "nivel_estatais_vs_privado": {"r": round(float(r_epu), 4), "p": round(float(p_epu), 4)},
        },
        "marcos": {
            "2010_auge_sp": {"sp": 4.72, "gg": 2.85, "epu": 1.87, "privado": 15.82, "fbcf": 20.53},
            "2013_pico_fbcf": {"sp": 4.15, "gg": 2.23, "epu": 1.92, "privado": 16.77, "fbcf": 20.91},
            "2021_piso_sp": {"sp": 2.00, "gg": 1.36, "epu": 0.64, "privado": 15.92, "fbcf": 17.92},
            "2024_recup_mun": {"sp": 3.05, "gg": 2.23, "epu": 0.82, "privado": 13.86, "fbcf": 16.91},
            "2025_fechado": {"sp": 2.71, "gg": 1.80, "epu": 0.91, "privado": 14.13, "fbcf": 16.84},
        },
        "regressoes_crowding": reg_rows,
    }
    jpath.write_text(json.dumps(jdata, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\nOK! Estudo 09 v2 enriquecido concluido.")


if __name__ == "__main__":
    main()
