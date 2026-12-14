#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Estudo 05 — Superávit/Déficit Primário vs. Taxa de Juros
(Brasil 1999–2026 e Painel de 16 Países 1995–2025)

Script 100% offline e reproduzível (SEED = 202505).
Lê exclusivamente os painéis validados em `dados/processed/`:
  - painel_fiscal_vs_juros_16paises.csv
  - painel_brasil_juro_real_exante_mensal.csv
  - painel_trimestral_expandido.csv
  - painel_anual_expandido.csv
  - painel_regimes_fiscais_rtn_2015_2026.csv

Respeita rigorosamente os 3 alertas metodológicos do Agente 1:
  1. No Brasil, usa BCB 5793 / RTN nas séries domésticas e roda sensibilidade
     substituindo o IMF pb pelo BCB 5793 no painel internacional;
  2. Reporta estimações internacionais COM e SEM o outlier Turquia 2021–2024;
  3. Jamais mistura FR.INR.RINR (empréstimo bancário) com juro de política (BIS)
     ou título soberano 10Y (FRED/OECD).
"""

from __future__ import annotations

import json
import math
import time
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from scipy import stats

SEED = 202505
np.random.seed(SEED)

ROOT = Path(__file__).resolve().parents[3]
PROCESSED = ROOT / "dados" / "processed"
EST_DIR = Path(__file__).resolve().parents[1]
OUT_DIR = EST_DIR / "resultados"
OUT_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# UTILITÁRIOS ECONOMÉTRICOS (OLS, HAC Newey-West, HC3, Cluster-Robust, Granger)
# =============================================================================
def ols_hac(y: np.ndarray, X: np.ndarray, max_lag: int = 1) -> dict[str, Any]:
    """OLS com erros-padrão Newey-West (HAC, kernel de Bartlett)."""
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
            xt = X[t : t + 1, :].T
            xl = X[t - lag : t - lag + 1, :].T
            G += resid[t] * resid[t - lag] * (xt @ xl.T)
        S += w * (G + G.T)

    # Correção de amostra finita n / (n - k)
    dof_scale = n / max(1, n - k)
    cov = dof_scale * (XtX_inv @ S @ XtX_inv)
    se = np.sqrt(np.maximum(np.diag(cov), 1e-18))
    tstat = beta / se
    pval = 2.0 * (1.0 - stats.t.cdf(np.abs(tstat), df=max(1, n - k)))
    ss_res = float(np.sum(resid ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else 0.0
    return {"beta": beta, "se": se, "t": tstat, "p": pval, "r2": r2, "n": n, "k": k, "resid": resid}


def ols_hc3(y: np.ndarray, X: np.ndarray) -> dict[str, Any]:
    """OLS com erros-padrão robustos à heterocedasticidade HC3 (amostras pequenas)."""
    n, k = X.shape
    XtX_inv = np.linalg.pinv(X.T @ X)
    beta = XtX_inv @ (X.T @ y)
    resid = y - X @ beta
    H_diag = np.sum((X @ XtX_inv) * X, axis=1)
    denom = np.maximum(1.0 - H_diag, 0.15)
    weights = (resid / denom) ** 2
    meat = (X.T * weights) @ X
    cov = XtX_inv @ meat @ XtX_inv
    se = np.sqrt(np.maximum(np.diag(cov), 1e-18))
    tstat = beta / se
    pval = 2.0 * (1.0 - stats.t.cdf(np.abs(tstat), df=max(1, n - k)))
    ss_res = float(np.sum(resid ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else 0.0
    r2_adj = 1.0 - (1.0 - r2) * (n - 1) / max(1, n - k)
    return {"beta": beta, "se": se, "t": tstat, "p": pval, "r2": r2, "r2_adj": r2_adj, "n": n, "k": k}


def ols_cluster(y: np.ndarray, X: np.ndarray, clusters: np.ndarray) -> dict[str, Any]:
    """OLS com erros-padrão clusterizados por país (correção CR1 para G clusters)."""
    n, k = X.shape
    XtX_inv = np.linalg.pinv(X.T @ X)
    beta = XtX_inv @ (X.T @ y)
    resid = y - X @ beta

    uniq = np.unique(clusters)
    G = len(uniq)
    meat = np.zeros((k, k))
    for g in uniq:
        idx = clusters == g
        Xg = X[idx]
        eg = resid[idx]
        ug = Xg.T @ eg
        meat += np.outer(ug, ug)

    # Correção padrão CR1 (Stata/fixest): [G/(G-1)] * [(n-1)/(n-k)]
    scale = (G / max(1, G - 1)) * ((n - 1) / max(1, n - k))
    cov = scale * (XtX_inv @ meat @ XtX_inv)
    se = np.sqrt(np.maximum(np.diag(cov), 1e-18))
    tstat = beta / se
    # Graus de liberdade conservadores G - 1
    df_t = max(1, G - 1)
    pval = 2.0 * (1.0 - stats.t.cdf(np.abs(tstat), df=df_t))
    ss_res = float(np.sum(resid ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else 0.0
    return {"beta": beta, "se": se, "t": tstat, "p": pval, "r2": r2, "n": n, "k": k, "G": G}


def granger_test(df: pd.DataFrame, x_col: str, y_col: str, max_lag: int = 4) -> list[dict[str, Any]]:
    """Teste F de Causalidade de Granger (x -> y) para defasagens p = 1..max_lag."""
    out = []
    sub = df[["trimestre", x_col, y_col]].dropna().reset_index(drop=True)
    for p in range(1, max_lag + 1):
        if len(sub) <= 2 * p + 6:
            continue
        y = sub[y_col].values[p:]
        n = len(y)
        Y_lags = np.column_stack([sub[y_col].values[p - l : len(sub) - l] for l in range(1, p + 1)])
        X_lags = np.column_stack([sub[x_col].values[p - l : len(sub) - l] for l in range(1, p + 1)])
        Xr = np.column_stack([np.ones(n), Y_lags])
        Xu = np.column_stack([np.ones(n), Y_lags, X_lags])

        br = np.linalg.lstsq(Xr, y, rcond=None)[0]
        bu = np.linalg.lstsq(Xu, y, rcond=None)[0]
        rss_r = float(np.sum((y - Xr @ br) ** 2))
        rss_u = float(np.sum((y - Xu @ bu) ** 2))
        df1 = p
        df2 = n - Xu.shape[1]
        if df2 <= 1 or rss_u <= 1e-15:
            continue
        f_stat = ((rss_r - rss_u) / df1) / (rss_u / df2)
        p_val = float(1.0 - stats.f.cdf(max(0.0, f_stat), df1, df2))
        sum_beta_x = float(np.sum(bu[1 + p :]))
        out.append({
            "x_origem": x_col,
            "y_destino": y_col,
            "lags": p,
            "amostra": f"{sub['trimestre'].iloc[p]}–{sub['trimestre'].iloc[-1]}",
            "T_eff": int(n),
            "F_stat": round(float(f_stat), 3),
            "p_valor": round(p_val, 4),
            "soma_coefs_x": round(sum_beta_x, 4),
            "sig_5pct": bool(p_val < 0.05),
            "sig_10pct": bool(p_val < 0.10),
        })
    return out


def local_projection(
    df: pd.DataFrame,
    shock_diff_col: str,
    y_level_col: str,
    y_diff_col: str,
    control_cols: list[str],
    horizons: int = 12,
    n_lags: int = 2,
) -> list[dict[str, Any]]:
    """Projeção Local de Jordà (HAC Newey-West): resposta acumulada y_{t+h} - y_{t-1} a +1 unid. de shock_diff."""
    cols = list(dict.fromkeys(["trimestre", shock_diff_col, y_level_col, y_diff_col] + control_cols))
    sub = df[cols].dropna().reset_index(drop=True)
    n_total = len(sub)
    rows = []

    for h in range(0, horizons + 1):
        # t varia de n_lags até n_total - 1 - h
        t_idx = np.arange(n_lags, n_total - h)
        if len(t_idx) < 25:
            continue
        y_dep = sub[y_level_col].values[t_idx + h] - sub[y_level_col].values[t_idx - 1]
        X_list = [np.ones(len(t_idx)), sub[shock_diff_col].values[t_idx]]
        for l in range(1, n_lags + 1):
            X_list.append(sub[shock_diff_col].values[t_idx - l])
            X_list.append(sub[y_diff_col].values[t_idx - l])
        for c in control_cols:
            X_list.append(sub[c].values[t_idx])
        X = np.column_stack(X_list)
        res = ols_hac(y_dep, X, max_lag=max(1, h + 1))
        b = float(res["beta"][1])
        se = float(res["se"][1])
        pval = float(res["p"][1])
        rows.append({
            "choque": shock_diff_col,
            "resposta": y_level_col,
            "horizonte": h,
            "amostra": f"{sub['trimestre'].iloc[t_idx[0]]}–{sub['trimestre'].iloc[t_idx[-1]]}",
            "T_eff": int(res["n"]),
            "beta": round(b, 4),
            "se_hac": round(se, 4),
            "ic90_low": round(b - 1.645 * se, 4),
            "ic90_high": round(b + 1.645 * se, 4),
            "ic95_low": round(b - 1.96 * se, 4),
            "ic95_high": round(b + 1.96 * se, 4),
            "p_valor": round(pval, 4),
            "sig_5pct": bool(pval < 0.05),
            "sig_10pct": bool(pval < 0.10),
        })
    return rows


# =============================================================================
# BLOCO 1 — BRASIL (1999–2026): REGIMES, GRANGER E PROJEÇÕES LOCAIS
# =============================================================================
def run_bloco1() -> dict[str, Any]:
    df_ex = pd.read_csv(PROCESSED / "painel_brasil_juro_real_exante_mensal.csv")
    df_tri = pd.read_csv(PROCESSED / "painel_trimestral_expandido.csv")
    df_16 = pd.read_csv(PROCESSED / "painel_fiscal_vs_juros_16paises.csv")
    df_anual = pd.read_csv(PROCESSED / "painel_anual_expandido.csv")
    df_rtn = pd.read_csv(PROCESSED / "painel_regimes_fiscais_rtn_2015_2026.csv")

    # 1.1 Tabela de Regimes Fiscais Brasileiros (1999–2005, 2006–2013, 2014–2019, 2020–2026)
    bra_16 = df_16[df_16["pais_iso3"] == "BRA"].copy()
    ex_anual = (
        df_ex.groupby("ano", as_index=False)
        .agg(
            juro_exante_swap=("juro_real_exante_swap_focus_pct", "mean"),
            juro_exante_selic=("juro_real_exante_selic_focus_pct", "mean"),
            juro_expost_mensal=("juro_real_expost_12m_bcb_pct", "mean"),
            dbgg_fim_mensal=("dbgg_pct_pib", lambda s: s.dropna().iloc[-1] if len(s.dropna()) else np.nan),
        )
    )
    anual_m = pd.merge(
        df_anual[[
            "ano", "ipca_anual_pct", "juro_real_expost_anual_pct", "dbgg_pct_pib_dez",
            "resultado_primario_conv_dez_pct_pib", "rtn_resultado_prim_pct_pib",
            "nfsp_juros_dez_pct_pib", "embi_brasil_media_bps", "fed_funds_media_pct"
        ]],
        ex_anual,
        on="ano",
        how="outer",
    )
    anual_m = pd.merge(
        anual_m,
        bra_16[["ano", "resultado_primario_imf_pct_pib", "juro_politica_real_imf_pct"]],
        on="ano",
        how="left",
    )
    # Complementar 2026 preliminar (12m até out/2026 para RTN/BCB + ex-ante Selic/Focus 2026)
    r26 = df_rtn[df_rtn["periodo"] == "2026_12m_out"].iloc[0]
    idx26 = anual_m["ano"] == 2026
    if idx26.any():
        anual_m.loc[idx26, "resultado_primario_conv_dez_pct_pib"] = float(r26["resultado_primario_consol_bcb_pct_pib"])
        anual_m.loc[idx26, "rtn_resultado_prim_pct_pib"] = float(r26["resultado_primario_rtn_pct_pib"])
        anual_m.loc[idx26, "nfsp_juros_dez_pct_pib"] = float(r26["juros_nominais_consol_bcb_pct_pib"])
        anual_m.loc[idx26, "dbgg_pct_pib_dez"] = float(r26["dbgg_bcb_pct_pib"])
        anual_m.loc[idx26, "ipca_anual_pct"] = float(r26["ipca_pct"])
        anual_m.loc[idx26, "juro_real_expost_anual_pct"] = float(r26["juro_real_expost_pct"])
        # FEDFUNDS 2026 não está no painel anual (fechado 2025); puxar média 2026Q1-Q3 de df_tri
        ff26 = df_tri[df_tri["ano"] == 2026]["fed_funds_media_tri_pct"].dropna().mean()
        anual_m.loc[idx26, "fed_funds_media_pct"] = float(ff26) if not np.isnan(ff26) else np.nan

    regimes_def = [
        ("1999–2005 (Tripé + Superávit Alto)", 1999, 2005),
        ("2006–2013 (Superávit + Queda de Juros)", 2006, 2013),
        ("2014–2019 (Reversão a Déficit + EC 95)", 2014, 2019),
        ("2020–2026* (Pandemia + LC 200)", 2020, 2026),
        ("1999–2013 (Era de Superávit — 15 anos)", 1999, 2013),
        ("2014–2026* (Era de Déficit — 13 anos)", 2014, 2026),
    ]
    regimes_rows = []
    for lbl, a0, a1 in regimes_def:
        s = anual_m[(anual_m["ano"] >= a0) & (anual_m["ano"] <= a1)].sort_values("ano")
        dbgg_valid = s["dbgg_pct_pib_dez"].dropna()
        regimes_rows.append({
            "regime": lbl,
            "anos": f"{a0}–{a1}",
            "primario_bcb5793_pct_pib": round(float(s["resultado_primario_conv_dez_pct_pib"].mean()), 2) if s["resultado_primario_conv_dez_pct_pib"].notna().any() else None,
            "primario_rtn_pct_pib": round(float(s["rtn_resultado_prim_pct_pib"].mean()), 2) if s["rtn_resultado_prim_pct_pib"].notna().any() else None,
            "primario_imf_pb_pct_pib": round(float(s["resultado_primario_imf_pct_pib"].mean()), 2) if s["resultado_primario_imf_pct_pib"].notna().any() else None,
            "juros_nfsp_bcb_pct_pib": round(float(s["nfsp_juros_dez_pct_pib"].mean()), 2) if s["nfsp_juros_dez_pct_pib"].notna().any() else None,
            "dbgg_fim_pct_pib": round(float(dbgg_valid.iloc[-1]), 2) if len(dbgg_valid) else None,
            "juro_real_exante_swap_pct": round(float(s["juro_exante_swap"].mean()), 2) if s["juro_exante_swap"].notna().any() else None,
            "juro_real_exante_selic_pct": round(float(s["juro_exante_selic"].mean()), 2) if s["juro_exante_selic"].notna().any() else None,
            "juro_real_expost_pct": round(float(s["juro_real_expost_anual_pct"].mean()), 2) if s["juro_real_expost_anual_pct"].notna().any() else None,
            "embi_bps": round(float(s["embi_brasil_media_bps"].mean()), 0) if s["embi_brasil_media_bps"].notna().any() else None,
            "ipca_pct": round(float(s["ipca_anual_pct"].mean()), 2) if s["ipca_anual_pct"].notna().any() else None,
            "fedfunds_pct": round(float(s["fed_funds_media_pct"].mean()), 2) if s["fed_funds_media_pct"].notna().any() else None,
        })
    pd.DataFrame(regimes_rows).to_csv(OUT_DIR / "bloco1_brasil_regimes.csv", index=False)

    # 1.2 Painel Trimestral Fechado 2002Q1–2025Q4 para Granger & Projeções Locais
    df_ex["tri"] = ((df_ex["mes"] - 1) // 3) + 1
    df_ex["trimestre"] = df_ex["ano"].astype(str) + "Q" + df_ex["tri"].astype(str)
    ex_tri = (
        df_ex.groupby("trimestre", as_index=False)
        .agg(
            juro_exante_swap=("juro_real_exante_swap_focus_pct", "mean"),
            juro_exante_selic=("juro_real_exante_selic_focus_pct", "mean"),
            focus_ipca=("focus_ipca_12m_mediana_pct", "mean"),
        )
    )
    q = pd.merge(df_tri, ex_tri, on="trimestre", how="left")
    # Excluir 2026 incompleto nas estimações econométricas (janela fechada até 2025Q4)
    q = q[(q["ano"] >= 2002) & (q["ano"] <= 2025)].sort_values(["ano", "tri"]).reset_index(drop=True)

    # Conferir sinal de resultado nominal convencional (+ = superávit, - = déficit)
    q["primario_bcb"] = q["resultado_primario_conv_12m_fim_tri_pct_pib"]
    q["juros_nfsp"] = q["nfsp_juros_12m_fim_tri_pct_pib"]
    q["nominal_conv"] = -q["nfsp_nominal_12m_fim_tri_pct_pib"]
    q["dbgg"] = q["dbgg_fim_tri_pct_pib"]
    q["juro_expost"] = q["juro_real_expost_12m_fim_tri_pct"]
    q["embi"] = q["embi_brasil_media_tri_bps"]
    q["log_pib"] = 100.0 * np.log(q["pib_vol_dessaz_idx"])
    q["log_icbr"] = 100.0 * np.log(q["icbr_geral_usd_media_tri"])

    # Primeiras diferenças estacionárias
    diff_map = {
        "d_primario": "primario_bcb",
        "d_dbgg": "dbgg",
        "d_exante_swap": "juro_exante_swap",
        "d_exante_selic": "juro_exante_selic",
        "d_expost": "juro_expost",
        "d_embi": "embi",
        "d_juros_nfsp": "juros_nfsp",
        "d_nominal": "nominal_conv",
        "d_fedfunds": "fed_funds_media_tri_pct",
        "d_dgs10": "us_treasury_10y_media_tri_pct",
        "d_ipca12m": "ipca_12m_fim_tri_pct",
        "d_log_pib": "log_pib",
        "d_log_icbr": "log_icbr",
    }
    for dcol, lcol in diff_map.items():
        q[dcol] = q[lcol].diff()

    # Filtrar a partir de 2003Q1 conforme especificação (mantendo 2002Q4 para diff)
    q_est = q[q["ano"] >= 2003].reset_index(drop=True)

    # 1.3 Testes de Causalidade de Granger (1..4 trimestres)
    granger_pairs = [
        # Canal Ortodoxo (Fiscal -> Juros/Risco)
        ("d_primario", "d_exante_swap", "Fiscal → Juros (Ortodoxo)"),
        ("d_primario", "d_expost", "Fiscal → Juros (Ortodoxo)"),
        ("d_primario", "d_embi", "Fiscal → Risco País (Ortodoxo)"),
        ("d_dbgg", "d_exante_swap", "Dívida → Juros (Ortodoxo)"),
        ("d_dbgg", "d_embi", "Dívida → Risco País (Ortodoxo)"),
        # Canal Heterodoxo (Causalidade Reversa: Juros -> Dívida/Conta de Juros/Nominal)
        ("d_exante_swap", "d_dbgg", "Juros → Dívida (Reversa/Heterodoxo)"),
        ("d_expost", "d_dbgg", "Juros → Dívida (Reversa/Heterodoxo)"),
        ("d_exante_swap", "d_juros_nfsp", "Juros → Conta Juros (Reversa/Heterodoxo)"),
        ("d_expost", "d_juros_nfsp", "Juros → Conta Juros (Reversa/Heterodoxo)"),
        ("d_exante_swap", "d_nominal", "Juros → Nominal (Reversa/Heterodoxo)"),
        ("d_expost", "d_nominal", "Juros → Nominal (Reversa/Heterodoxo)"),
    ]
    granger_all = []
    for xc, yc, canal in granger_pairs:
        res_g = granger_test(q_est, xc, yc, max_lag=4)
        for r in res_g:
            r["canal"] = canal
            granger_all.append(r)
    pd.DataFrame(granger_all).to_csv(OUT_DIR / "bloco1_granger_brasil.csv", index=False)

    # 1.4 Projeções Locais de Jordà (h = 0..12, HAC Newey-West)
    controls = ["d_fedfunds", "d_dgs10", "d_ipca12m", "d_log_pib", "d_log_icbr"]
    lp_specs = [
        ("d_primario", "juro_exante_swap", "d_exante_swap", "Choque +1 p.p. Primário → Juro Ex-Ante (Swap/Focus)"),
        ("d_primario", "juro_expost", "d_expost", "Choque +1 p.p. Primário → Juro Ex-Post (Selic/IPCA)"),
        ("d_primario", "embi", "d_embi", "Choque +1 p.p. Primário → EMBI+ (bps)"),
        ("d_dbgg", "juro_exante_swap", "d_exante_swap", "Choque +1 p.p. DBGG → Juro Ex-Ante (Swap/Focus)"),
        ("d_dbgg", "embi", "d_embi", "Choque +1 p.p. DBGG → EMBI+ (bps)"),
        ("d_exante_swap", "dbgg", "d_dbgg", "Choque +1 p.p. Juro Ex-Ante → DBGG (% PIB)"),
        ("d_exante_swap", "juros_nfsp", "d_juros_nfsp", "Choque +1 p.p. Juro Ex-Ante → Conta de Juros (% PIB)"),
    ]
    lp_all = []
    for shock_c, y_lvl, y_dif, desc in lp_specs:
        res_lp = local_projection(q_est, shock_c, y_lvl, y_dif, controls, horizons=12, n_lags=2)
        for r in res_lp:
            r["descricao"] = desc
            lp_all.append(r)
    pd.DataFrame(lp_all).to_csv(OUT_DIR / "bloco1_lp_brasil.csv", index=False)

    return {
        "regimes_brasil": regimes_rows,
        "granger": granger_all,
        "local_projections": lp_all,
    }


# =============================================================================
# BLOCO 2 — PAINEL INTERNACIONAL DE 16 PAÍSES (1995–2024)
# =============================================================================
def build_international_table(df16: pd.DataFrame, a0: int, a1: int) -> pd.DataFrame:
    sub = df16[(df16["ano"] >= a0) & (df16["ano"] <= a1)].copy()
    rows = []
    for iso, g in sub.groupby("pais_iso3"):
        rows.append({
            "pais_iso3": iso,
            "pais_nome": g["pais_nome"].iloc[0],
            "grupo": g["grupo"].iloc[0],
            "primario_imf_pct": round(float(g["resultado_primario_imf_pct_pib"].mean()), 2) if g["resultado_primario_imf_pct_pib"].notna().any() else None,
            "primario_bra_bcb_pct": round(float(g["bra_resultado_primario_bcb_pct_pib"].mean()), 2) if g["bra_resultado_primario_bcb_pct_pib"].notna().any() else None,
            "nominal_imf_pct": round(float(g["resultado_nominal_imf_pct_pib"].mean()), 2) if g["resultado_nominal_imf_pct_pib"].notna().any() else None,
            "dbgg_imf_pct": round(float(g["divida_bruta_imf_pct_pib"].mean()), 2) if g["divida_bruta_imf_pct_pib"].notna().any() else None,
            "desp_juros_imf_pct": round(float(g["despesa_juros_imf_pct_pib"].mean()), 2) if g["despesa_juros_imf_pct_pib"].notna().any() else None,
            "inflacao_media_pct": round(float(g["inflacao_cpi_imf_pct"].mean()), 2) if g["inflacao_cpi_imf_pct"].notna().any() else None,
            "inflacao_dp_pp": round(float(g["inflacao_cpi_imf_pct"].std(ddof=1)), 2) if g["inflacao_cpi_imf_pct"].notna().sum() > 1 else None,
            "pib_cresc_pct": round(float(g["pib_real_var_imf_pct"].mean()), 2) if g["pib_real_var_imf_pct"].notna().any() else None,
            "poupanca_wdi_pct": round(float(g["poupanca_bruta_wdi_pct_pib"].mean()), 2) if g["poupanca_bruta_wdi_pct_pib"].notna().any() else None,
            "juro_real_politica_bis_pct": round(float(g["juro_politica_real_imf_pct"].mean()), 2) if g["juro_politica_real_imf_pct"].notna().any() else None,
            "juro_real_10y_fred_pct": round(float(g["juro_10y_real_imf_pct"].mean()), 2) if g["juro_10y_real_imf_pct"].notna().any() else None,
        })
    df_out = pd.DataFrame(rows).sort_values("juro_real_politica_bis_pct", ascending=False).reset_index(drop=True)
    return df_out


def run_panel_twfe(
    df: pd.DataFrame,
    y_col: str,
    x_cols: list[str],
    fe_country: bool = True,
    fe_year: bool = True,
) -> dict[str, Any]:
    """Estima OLS Pooled, FE País ou Two-Way FE (país + ano exato) com erros-padrão clusterizados por país."""
    sub = df[["pais_iso3", "ano", y_col] + x_cols].dropna().copy()
    if len(sub) < len(x_cols) + 12 or sub["pais_iso3"].nunique() < 3:
        return {"ok": False}

    y = sub[y_col].values.astype(float)
    X_parts = [sub[x_cols].values.astype(float)]
    col_names = list(x_cols)

    if fe_country:
        c_dum = pd.get_dummies(sub["pais_iso3"], drop_first=True, dtype=float)
        X_parts.append(c_dum.values)
        col_names.extend([f"fe_c_{c}" for c in c_dum.columns])
    if fe_year:
        y_dum = pd.get_dummies(sub["ano"], drop_first=True, dtype=float)
        X_parts.append(y_dum.values)
        col_names.extend([f"fe_y_{c}" for c in y_dum.columns])

    X = np.column_stack([np.ones(len(sub))] + X_parts)
    res = ols_cluster(y, X, sub["pais_iso3"].values)
    # Extrair apenas os regressores principais (índices 1..len(x_cols))
    coefs = {}
    for i, xc in enumerate(x_cols):
        idx = 1 + i
        coefs[xc] = {
            "beta": round(float(res["beta"][idx]), 4),
            "se": round(float(res["se"][idx]), 4),
            "t": round(float(res["t"][idx]), 2),
            "p": round(float(res["p"][idx]), 4),
            "sig": "***" if res["p"][idx] < 0.01 else ("**" if res["p"][idx] < 0.05 else ("*" if res["p"][idx] < 0.10 else "")),
        }
    return {
        "ok": True,
        "n_obs": int(res["n"]),
        "n_paises": int(res["G"]),
        "r2": round(float(res["r2"]), 4),
        "coefs": coefs,
    }


def run_bloco2(df16: pd.DataFrame) -> dict[str, Any]:
    # 2.1 Tabelas Comparadas 2000–2024 e 2015–2024
    t_00_24 = build_international_table(df16, 2000, 2024)
    t_15_24 = build_international_table(df16, 2015, 2024)
    t_00_24.to_csv(OUT_DIR / "bloco2_paises_2000_2024.csv", index=False)
    t_15_24.to_csv(OUT_DIR / "bloco2_paises_2015_2024.csv", index=False)

    # Preparar painel 1995–2024 com juro dos EUA e defasagens fiscais
    p = df16[(df16["ano"] >= 1995) & (df16["ano"] <= 2024)].sort_values(["pais_iso3", "ano"]).copy()
    usa_rates = p[p["pais_iso3"] == "USA"][["ano", "juro_politica_real_imf_pct", "juro_10y_real_imf_pct"]].rename(
        columns={"juro_politica_real_imf_pct": "juro_pol_real_eua", "juro_10y_real_imf_pct": "juro_10y_real_eua"}
    )
    p = pd.merge(p, usa_rates, on="ano", how="left")

    # Sensibilidade: substituir primário e dívida do Brasil pelo BCB oficial (5793 e 13762)
    p["primario_bra_bcb_sub"] = p["resultado_primario_imf_pct_pib"].copy()
    mask_bra_pb = (p["pais_iso3"] == "BRA") & p["bra_resultado_primario_bcb_pct_pib"].notna()
    p.loc[mask_bra_pb, "primario_bra_bcb_sub"] = p.loc[mask_bra_pb, "bra_resultado_primario_bcb_pct_pib"]

    p["dbgg_bra_bcb_sub"] = p["divida_bruta_imf_pct_pib"].copy()
    mask_bra_d = (p["pais_iso3"] == "BRA") & p["bra_dbgg_bcb_pct_pib"].notna()
    p.loc[mask_bra_d, "dbgg_bra_bcb_sub"] = p.loc[mask_bra_d, "bra_dbgg_bcb_pct_pib"]

    # Defasagens (t-1) por país para mitigar endogeneidade contemporânea do ciclo
    for col, lcol in [
        ("resultado_primario_imf_pct_pib", "primario_imf_lag1"),
        ("primario_bra_bcb_sub", "primario_bcbsub_lag1"),
        ("divida_bruta_imf_pct_pib", "dbgg_imf_lag1"),
        ("dbgg_bra_bcb_sub", "dbgg_bcbsub_lag1"),
    ]:
        p[lcol] = p.groupby("pais_iso3")[col].shift(1)
    p["d_dbgg_imf_lag1"] = p.groupby("pais_iso3")["divida_bruta_imf_pct_pib"].diff().groupby(p["pais_iso3"]).shift(1)

    # 2.2 Regressões Cross-Section (médias 2000–2024, sem TUR 2021–24 vs. com TUR 2021–24)
    cs_rows = []
    for tur_flag, tur_lbl in [(True, "Sem_Outlier_TUR_21_24"), (False, "Com_Outlier_TUR_21_24")]:
        sub_p = p[(p["ano"] >= 2000) & (p["ano"] <= 2024)].copy()
        if tur_flag:
            sub_p = sub_p[sub_p["flag_outlier_tur_2021_2024"] == 0]
        cs = (
            sub_p.groupby(["pais_iso3", "grupo"], as_index=False)
            .agg(
                juro_pol=("juro_politica_real_imf_pct", "mean"),
                juro_10y=("juro_10y_real_imf_pct", "mean"),
                prim_imf=("resultado_primario_imf_pct_pib", "mean"),
                prim_bcbsub=("primario_bra_bcb_sub", "mean"),
                dbgg=("divida_bruta_imf_pct_pib", "mean"),
                inflacao=("inflacao_cpi_imf_pct", "mean"),
                poupanca=("poupanca_bruta_wdi_pct_pib", "mean"),
                cresc=("pib_real_var_imf_pct", "mean"),
            )
        )
        cs["emergente"] = (cs["grupo"] == "Emergente").astype(float)

        for y_col, y_lbl in [("juro_pol", "Juro_Real_Politica_BIS"), ("juro_10y", "Juro_Real_10Y_FRED")]:
            for prim_col, prim_lbl in [("prim_imf", "IMF_Padrao"), ("prim_bcbsub", "BRA_BCB5793")]:
                # 1) Bivariado: Primário + DBGG
                # 2) Completo: Primário + DBGG + Inflação + Poupança + Emergente
                for spec_name, xvars in [
                    ("Fiscal_Apenas", [prim_col, "dbgg"]),
                    ("Fiscal_Mais_Controles", [prim_col, "dbgg", "inflacao", "poupanca", "emergente"]),
                ]:
                    cs_sub = cs[[y_col] + xvars].dropna()
                    if len(cs_sub) <= len(xvars) + 2:
                        continue
                    X = np.column_stack([np.ones(len(cs_sub)), cs_sub[xvars].values])
                    res = ols_hc3(cs_sub[y_col].values, X)
                    row = {
                        "dependente": y_lbl,
                        "amostra_tur": tur_lbl,
                        "primario_bra": prim_lbl,
                        "especificacao": spec_name,
                        "n_paises": int(res["n"]),
                        "r2": round(float(res["r2"]), 4),
                        "r2_adj": round(float(res["r2_adj"]), 4),
                    }
                    for i, xv in enumerate(xvars):
                        key = "primario" if xv == prim_col else xv
                        row[f"b_{key}"] = round(float(res["beta"][1 + i]), 4)
                        row[f"se_{key}"] = round(float(res["se"][1 + i]), 4)
                        row[f"p_{key}"] = round(float(res["p"][1 + i]), 4)
                    cs_rows.append(row)
    pd.DataFrame(cs_rows).to_csv(OUT_DIR / "bloco2_regressoes_cross_section.csv", index=False)

    # 2.3 Regressões em Painel (Two-Way FE e Pooled com Juro EUA) — por subgrupo e sensibilidades
    panel_rows = []
    subgroups = [
        ("Todos_16", p),
        ("Avancados_7", p[p["grupo"] == "Avançado"]),
        ("Emergentes_9", p[p["grupo"] == "Emergente"]),
        ("Emergentes_8_sem_BRA", p[(p["grupo"] == "Emergente") & (p["pais_iso3"] != "BRA")]),
    ]

    for y_col, y_lbl, us_col in [
        ("juro_politica_real_imf_pct", "Juro_Real_Politica_BIS", "juro_pol_real_eua"),
        ("juro_10y_real_imf_pct", "Juro_Real_10Y_FRED", "juro_10y_real_eua"),
    ]:
        for grp_name, df_g in subgroups:
            for tur_excl, tur_lbl in [(True, "Sem_TUR_21_24"), (False, "Com_TUR_21_24")]:
                # Para Avançados ou 10Y (TUR não tem 10Y), não duplicar Com_TUR
                if not tur_excl and (grp_name == "Avancados_7" or y_col == "juro_10y_real_imf_pct"):
                    continue
                df_w = df_g[df_g["flag_outlier_tur_2021_2024"] == 0] if tur_excl else df_g

                specs = [
                    ("TWFE_Contemp_IMF", ["resultado_primario_imf_pct_pib", "divida_bruta_imf_pct_pib", "inflacao_cpi_imf_pct", "pib_real_var_imf_pct", "poupanca_bruta_wdi_pct_pib"], True, True),
                    ("TWFE_Defasado_t1_IMF", ["primario_imf_lag1", "dbgg_imf_lag1", "inflacao_cpi_imf_pct", "pib_real_var_imf_pct", "poupanca_bruta_wdi_pct_pib"], True, True),
                    ("Pooled_JuroEUA_IMF", ["resultado_primario_imf_pct_pib", "divida_bruta_imf_pct_pib", "inflacao_cpi_imf_pct", "pib_real_var_imf_pct", "poupanca_bruta_wdi_pct_pib", us_col], False, False),
                ]
                if grp_name in ("Todos_16", "Emergentes_9") and y_col == "juro_politica_real_imf_pct":
                    specs.append(
                        ("TWFE_Contemp_BRA_BCB5793", ["primario_bra_bcb_sub", "dbgg_bra_bcb_sub", "inflacao_cpi_imf_pct", "pib_real_var_imf_pct", "poupanca_bruta_wdi_pct_pib"], True, True)
                    )
                    specs.append(
                        ("TWFE_Defasado_BRA_BCB5793", ["primario_bcbsub_lag1", "dbgg_bcbsub_lag1", "inflacao_cpi_imf_pct", "pib_real_var_imf_pct", "poupanca_bruta_wdi_pct_pib"], True, True)
                    )

                for sp_name, xvars, fe_c, fe_y in specs:
                    res = run_panel_twfe(df_w, y_col, xvars, fe_country=fe_c, fe_year=fe_y)
                    if not res.get("ok"):
                        continue
                    c = res["coefs"]
                    k_prim = xvars[0]
                    k_dbgg = xvars[1]
                    panel_rows.append({
                        "dependente": y_lbl,
                        "grupo": grp_name,
                        "amostra_tur": tur_lbl,
                        "modelo": sp_name,
                        "n_obs": res["n_obs"],
                        "n_paises": res["n_paises"],
                        "r2": res["r2"],
                        "b_primario": c[k_prim]["beta"],
                        "se_primario": c[k_prim]["se"],
                        "p_primario": c[k_prim]["p"],
                        "sig_primario": c[k_prim]["sig"],
                        "b_dbgg": c[k_dbgg]["beta"],
                        "se_dbgg": c[k_dbgg]["se"],
                        "p_dbgg": c[k_dbgg]["p"],
                        "sig_dbgg": c[k_dbgg]["sig"],
                        "b_inflacao": c["inflacao_cpi_imf_pct"]["beta"],
                        "p_inflacao": c["inflacao_cpi_imf_pct"]["p"],
                        "b_pib": c["pib_real_var_imf_pct"]["beta"],
                        "p_pib": c["pib_real_var_imf_pct"]["p"],
                        "b_poupanca": c["poupanca_bruta_wdi_pct_pib"]["beta"],
                        "p_poupanca": c["poupanca_bruta_wdi_pct_pib"]["p"],
                        "b_juro_eua": c[us_col]["beta"] if us_col in c else None,
                        "p_juro_eua": c[us_col]["p"] if us_col in c else None,
                    })

    pd.DataFrame(panel_rows).to_csv(OUT_DIR / "bloco2_regressoes_painel.csv", index=False)

    return {
        "paises_2000_2024": t_00_24.to_dict(orient="records"),
        "paises_2015_2024": t_15_24.to_dict(orient="records"),
        "cross_section": cs_rows,
        "painel": panel_rows,
    }


# =============================================================================
# BLOCO 3 — DECOMPOSIÇÃO DO "EXCESSO DE JURO REAL BRASILEIRO" ("RESÍDUO BRASIL")
# =============================================================================
def run_bloco3(df16: pd.DataFrame) -> dict[str, Any]:
    p = df16[(df16["ano"] >= 1995) & (df16["ano"] <= 2024)].sort_values(["pais_iso3", "ano"]).copy()
    # Volatilidade móvel de 5 anos da inflação (mín. 3 obs) — proxy de incerteza inflacionária
    p["vol_inflacao_5a"] = (
        p.groupby("pais_iso3")["inflacao_cpi_imf_pct"]
        .transform(lambda s: s.rolling(5, min_periods=3).std(ddof=1))
    )
    usa_r = p[p["pais_iso3"] == "USA"][["ano", "juro_politica_real_imf_pct"]].rename(
        columns={"juro_politica_real_imf_pct": "juro_real_eua"}
    )
    p = pd.merge(p, usa_r, on="ano", how="left")
    p["dummy_emergente"] = (p["grupo"] == "Emergente").astype(float)

    # Excluir outlier TUR 2021–2024 na estimação de referência
    p_clean = p[p["flag_outlier_tur_2021_2024"] == 0].copy()

    # Dois benchmarks fora da amostra do Brasil:
    # (3A) Outros 15 países (com dummy_emergente)
    # (3B) Apenas os 8 pares emergentes (sem Brasil, sem TUR 2021-24)
    benchmarks = [
        (
            "Bench_15_Paises",
            p_clean[p_clean["pais_iso3"] != "BRA"],
            [
                "resultado_primario_imf_pct_pib",
                "divida_bruta_imf_pct_pib",
                "inflacao_cpi_imf_pct",
                "vol_inflacao_5a",
                "poupanca_bruta_wdi_pct_pib",
                "pib_real_var_imf_pct",
                "juro_real_eua",
                "dummy_emergente",
            ],
        ),
        (
            "Bench_8_Emergentes",
            p_clean[(p_clean["grupo"] == "Emergente") & (p_clean["pais_iso3"] != "BRA")],
            [
                "resultado_primario_imf_pct_pib",
                "divida_bruta_imf_pct_pib",
                "inflacao_cpi_imf_pct",
                "vol_inflacao_5a",
                "poupanca_bruta_wdi_pct_pib",
                "pib_real_var_imf_pct",
                "juro_real_eua",
            ],
        ),
    ]

    bra = p[p["pais_iso3"] == "BRA"].copy()
    janelas = [
        ("2000–2024 (25 anos)", 2000, 2024),
        ("2003–2013 (Era de Superávit)", 2003, 2013),
        ("2015–2024 (Era de Déficit)", 2015, 2024),
        ("2023–2024 (Ciclo Recente)", 2023, 2024),
    ]

    model_summaries = []
    decomp_rows = []

    for bench_name, df_b, xcols in benchmarks:
        sub = df_b[["pais_iso3", "ano", "juro_politica_real_imf_pct"] + xcols].dropna()
        y = sub["juro_politica_real_imf_pct"].values.astype(float)
        X = np.column_stack([np.ones(len(sub)), sub[xcols].values.astype(float)])
        res = ols_cluster(y, X, sub["pais_iso3"].values)
        b_const = float(res["beta"][0])
        b_map = {xc: float(res["beta"][1 + i]) for i, xc in enumerate(xcols)}
        p_map = {xc: float(res["p"][1 + i]) for i, xc in enumerate(xcols)}
        mean_bench = {xc: float(sub[xc].mean()) for xc in xcols}
        y_mean_bench = float(sub["juro_politica_real_imf_pct"].mean())

        model_summaries.append({
            "benchmark": bench_name,
            "n_obs": int(res["n"]),
            "n_paises": int(res["G"]),
            "r2": round(float(res["r2"]), 4),
            "juro_medio_pares_pct": round(y_mean_bench, 2),
            "constante": round(b_const, 4),
            "coefs": {xc: {"beta": round(b_map[xc], 4), "p": round(p_map[xc], 4)} for xc in xcols},
        })

        # Aplicar aos fundamentos do Brasil em cada janela (critério IMF padronizado e sensibilidade BCB 5793/13762)
        for j_lbl, a0, a1 in janelas:
            b_sub = bra[(bra["ano"] >= a0) & (bra["ano"] <= a1)]
            y_obs = float(b_sub["juro_politica_real_imf_pct"].mean())
            y_exante = float(b_sub["bra_juro_real_exante_swap_focus_pct"].mean()) if b_sub["bra_juro_real_exante_swap_focus_pct"].notna().any() else None

            for criterio in ["IMF_Padronizado", "BRA_BCB5793_DBGG"]:
                # Médias dos fundamentos do Brasil na janela
                x_bra = {xc: float(b_sub[xc].mean()) for xc in xcols}
                if criterio == "BRA_BCB5793_DBGG":
                    if b_sub["bra_resultado_primario_bcb_pct_pib"].notna().any():
                        x_bra["resultado_primario_imf_pct_pib"] = float(b_sub["bra_resultado_primario_bcb_pct_pib"].mean())
                    if b_sub["bra_dbgg_bcb_pct_pib"].notna().any():
                        x_bra["divida_bruta_imf_pct_pib"] = float(b_sub["bra_dbgg_bcb_pct_pib"].mean())

                # Previsão pontual absoluta
                y_pred = b_const + sum(b_map[xc] * x_bra[xc] for xc in xcols)
                residuo_bra = y_obs - y_pred

                # Decomposição do excesso (y_obs - y_mean_bench) em contribuições vs. média dos pares
                excesso_total = y_obs - y_mean_bench
                c_prim = b_map["resultado_primario_imf_pct_pib"] * (x_bra["resultado_primario_imf_pct_pib"] - mean_bench["resultado_primario_imf_pct_pib"])
                c_dbgg = b_map["divida_bruta_imf_pct_pib"] * (x_bra["divida_bruta_imf_pct_pib"] - mean_bench["divida_bruta_imf_pct_pib"])
                c_fiscal = c_prim + c_dbgg
                c_infl_vol = (
                    b_map["inflacao_cpi_imf_pct"] * (x_bra["inflacao_cpi_imf_pct"] - mean_bench["inflacao_cpi_imf_pct"])
                    + b_map["vol_inflacao_5a"] * (x_bra["vol_inflacao_5a"] - mean_bench["vol_inflacao_5a"])
                )
                c_poup = b_map["poupanca_bruta_wdi_pct_pib"] * (x_bra["poupanca_bruta_wdi_pct_pib"] - mean_bench["poupanca_bruta_wdi_pct_pib"])
                c_cresc_glob = (
                    b_map["pib_real_var_imf_pct"] * (x_bra["pib_real_var_imf_pct"] - mean_bench["pib_real_var_imf_pct"])
                    + b_map["juro_real_eua"] * (x_bra["juro_real_eua"] - mean_bench["juro_real_eua"])
                )
                c_emerg = (
                    b_map["dummy_emergente"] * (x_bra["dummy_emergente"] - mean_bench["dummy_emergente"])
                    if "dummy_emergente" in b_map
                    else 0.0
                )
                # Identidade exata: excesso_total == c_fiscal + c_infl_vol + c_poup + c_cresc_glob + c_emerg + residuo_bra
                check_err = abs(excesso_total - (c_fiscal + c_infl_vol + c_poup + c_cresc_glob + c_emerg + residuo_bra))
                assert check_err < 1e-9, f"Erro decomposição: {check_err}"

                decomp_rows.append({
                    "benchmark": bench_name,
                    "janela": j_lbl,
                    "criterio_fiscal_bra": criterio,
                    "juro_obs_bra_pct": round(y_obs, 2),
                    "juro_exante_bra_pct": round(y_exante, 2) if y_exante is not None else None,
                    "juro_medio_pares_pct": round(y_mean_bench, 2),
                    "juro_previsto_pares_pct": round(y_pred, 2),
                    "excesso_vs_pares_pp": round(excesso_total, 2),
                    "contrib_primario_pp": round(c_prim, 2),
                    "contrib_dbgg_pp": round(c_dbgg, 2),
                    "contrib_fiscal_total_pp": round(c_fiscal, 2),
                    "contrib_inflacao_vol_pp": round(c_infl_vol, 2),
                    "contrib_poupanca_pp": round(c_poup, 2),
                    "contrib_cresc_juroeua_pp": round(c_cresc_glob, 2),
                    "contrib_status_emergente_pp": round(c_emerg, 2),
                    "residuo_brasil_nao_explicado_pp": round(residuo_bra, 2),
                    "pct_excesso_residuo_brasil": round(100.0 * residuo_bra / excesso_total, 1) if abs(excesso_total) > 0.1 else None,
                })

    pd.DataFrame(decomp_rows).to_csv(OUT_DIR / "bloco3_decomposicao_residuo_brasil.csv", index=False)

    return {
        "modelos_referencia": model_summaries,
        "decomposicao": decomp_rows,
    }


def main() -> None:
    t0 = time.perf_counter()
    df16 = pd.read_csv(PROCESSED / "painel_fiscal_vs_juros_16paises.csv")

    b1 = run_bloco1()
    b2 = run_bloco2(df16)
    b3 = run_bloco3(df16)

    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    payload = {
        "metadados": {
            "estudo": "05_fiscal_vs_juros_brasil_e_mundo",
            "seed": SEED,
            "tempo_total_ms": round(elapsed_ms, 2),
        },
        "bloco1": b1,
        "bloco2": b2,
        "bloco3": b3,
    }

    with open(OUT_DIR / "resultados_estudo05.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    print(f"=== ESTUDO 05 CONCLUIDO COM SUCESSO ({elapsed_ms:.1f} ms) ===")
    print("Arquivos salvos em:", OUT_DIR)


if __name__ == "__main__":
    main()
