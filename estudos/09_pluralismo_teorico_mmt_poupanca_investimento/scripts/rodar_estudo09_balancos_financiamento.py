#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Estudo 09 — Pluralismo Teórico: Balanços Setoriais de Wynne Godley, Moeda Endógena,
Re-auditoria Crítica do Teste de Granger e Determinantes da FBKF no Brasil.

Script 100% offline, reproduzível (SEED = 202509) e auditável.
Lê exclusivamente painéis oficiais tratados em `dados/processed/`:
  - painel_estudo06_brasil_poupanca_sm_1995_2026.csv
  - painel_bcb_anual_metas_1989_2026.csv
  - painel_anual_expandido.csv
  - painel_estudo06_produtividade_poupanca_11paises.csv
  - painel_trimestral_expandido.csv

Saídas geradas em `estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/`:
  - bloco1_balancos_setoriais_godley_brasil.csv
  - bloco1_fases_godley_brasil.csv
  - bloco2_moeda_endogena_brasil.csv
  - bloco3_reauditoria_granger_11paises.csv
  - bloco4_horse_race_fbkf_brasil.csv
  - resultados_estudo09.json
"""

from __future__ import annotations

import itertools
import json
import math
import time
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from scipy import stats

SEED = 202509
np.random.seed(SEED)

ROOT = Path(__file__).resolve().parents[3]
PROCESSED = ROOT / "dados" / "processed"
EST_DIR = Path(__file__).resolve().parents[1]
OUT_DIR = EST_DIR / "resultados"
OUT_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# UTILITÁRIOS ECONOMÉTRICOS (OLS-HAC Newey-West, ADF, Granger, Shapley LMG)
# =============================================================================
def ols_hac(y: np.ndarray, X: np.ndarray, max_lag: int = 4) -> dict[str, Any]:
    """OLS com matriz de covariância Newey-West (Bartlett kernel) e correção de graus de liberdade."""
    y = np.asarray(y, dtype=float)
    X = np.asarray(X, dtype=float)
    n, k = X.shape
    XtX_inv = np.linalg.pinv(X.T @ X)
    beta = XtX_inv @ (X.T @ y)
    resid = y - X @ beta

    S = np.zeros((k, k), dtype=float)
    for i in range(n):
        xi = X[i : i + 1, :].T
        S += (resid[i] ** 2) * (xi @ xi.T)
    for lag in range(1, max_lag + 1):
        w = 1.0 - lag / (max_lag + 1.0)
        G = np.zeros((k, k), dtype=float)
        for t in range(lag, n):
            xt = X[t : t + 1, :].T
            xl = X[t - lag : t - lag + 1, :].T
            G += resid[t] * resid[t - lag] * (xt @ xl.T)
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
    sigma2 = ss_res / n if n > 0 else np.nan
    aic = float(n * math.log(max(sigma2, 1e-18)) + 2 * k)
    bic = float(n * math.log(max(sigma2, 1e-18)) + k * math.log(max(n, 2)))

    return {
        "beta": beta,
        "se": se,
        "t": tstat,
        "p": pval,
        "cov": cov,
        "resid": resid,
        "r2": float(r2),
        "r2_adj": float(r2_adj),
        "aic": aic,
        "bic": bic,
        "n": int(n),
        "k": int(k),
        "dof": int(dof),
    }


def wald_hac_block(res: dict[str, Any], idx: list[int]) -> dict[str, Any]:
    """Teste F/Wald conjunto com matriz de covariância HAC para um bloco de coeficientes."""
    q = len(idx)
    b = res["beta"][idx]
    V = res["cov"][np.ix_(idx, idx)]
    V_inv = np.linalg.pinv(V)
    w_stat = float(b.T @ V_inv @ b)
    f_stat = w_stat / q
    p_val = float(1.0 - stats.f.cdf(max(0.0, f_stat), q, res["dof"]))
    return {"q": q, "F_hac": round(f_stat, 3), "p_hac": round(p_val, 4), "sig_5pct": bool(p_val < 0.05)}


def adf_test_constant(series: pd.Series, max_lag: int | None = None) -> dict[str, Any]:
    """
    Teste Augmented Dickey-Fuller com constante (sem tendência), seleção de lag por AIC
    em amostra efetiva comum e valores críticos exatos de MacKinnon (2010, Tabela 1).
    """
    y = series.dropna().values.astype(float)
    T_raw = len(y)
    if T_raw < 15:
        return {"T_eff": T_raw, "lags": 0, "adf_stat": np.nan, "cv_1pct": np.nan, "cv_5pct": np.nan, "cv_10pct": np.nan, "estacionaria_5pct": False}

    dy = np.diff(y)
    if max_lag is None:
        max_lag = min(6, max(1, int(math.floor(12.0 * (T_raw / 100.0) ** 0.25))), (T_raw - 8) // 3)
    max_lag = max(0, max_lag)

    best_aic = float("inf")
    best_out: dict[str, Any] = {}
    t_start = max_lag  # índice em dy; garante mesma amostra efetiva para comparar AIC
    dep = dy[t_start:]
    y_lag1 = y[t_start:-1]
    n_eff = len(dep)

    for k in range(0, max_lag + 1):
        cols = [np.ones(n_eff), y_lag1]
        for j in range(1, k + 1):
            cols.append(dy[t_start - j : len(dy) - j])
        X = np.column_stack(cols)
        beta, _, _, _ = np.linalg.lstsq(X, dep, rcond=None)
        resid = dep - X @ beta
        rss = float(np.sum(resid ** 2))
        aic = n_eff * math.log(max(rss / n_eff, 1e-18)) + 2 * X.shape[1]
        if aic < best_aic:
            best_aic = aic
            dof = max(1, n_eff - X.shape[1])
            s2 = rss / dof
            cov = s2 * np.linalg.pinv(X.T @ X)
            se_gamma = math.sqrt(max(cov[1, 1], 1e-18))
            t_stat = float(beta[1] / se_gamma)
            # MacKinnon (2010) finite-sample critical values (Case 2: constant, no trend)
            cv1 = -3.43035 - 6.5393 / n_eff - 16.786 / (n_eff ** 2)
            cv5 = -2.86154 - 2.8903 / n_eff - 4.234 / (n_eff ** 2)
            cv10 = -2.56677 - 1.5384 / n_eff - 2.809 / (n_eff ** 2)
            best_out = {
                "T_eff": int(n_eff),
                "lags": int(k),
                "adf_stat": round(t_stat, 3),
                "cv_1pct": round(cv1, 3),
                "cv_5pct": round(cv5, 3),
                "cv_10pct": round(cv10, 3),
                "estacionaria_1pct": bool(t_stat < cv1),
                "estacionaria_5pct": bool(t_stat < cv5),
                "estacionaria_10pct": bool(t_stat < cv10),
            }
    return best_out


def granger_single_cond(
    df: pd.DataFrame,
    x_col: str,
    y_col: str,
    controls: list[str] | None = None,
    max_lag: int = 3,
    time_col: str = "ano",
) -> list[dict[str, Any]]:
    """Teste F de Granger univariado ou condicional (com controles defasados 1..p) para um único país."""
    controls = controls or []
    cols = [time_col, x_col, y_col] + [c for c in controls if c not in (x_col, y_col)]
    sub = df[cols].dropna().sort_values(time_col).reset_index(drop=True)
    out = []
    for p in range(1, max_lag + 1):
        n_min = (2 + len(controls)) * p + 6
        if len(sub) <= n_min:
            continue
        y = sub[y_col].values[p:].astype(float)
        n = len(y)
        Y_lags = np.column_stack([sub[y_col].values[p - l : len(sub) - l] for l in range(1, p + 1)])
        X_lags = np.column_stack([sub[x_col].values[p - l : len(sub) - l] for l in range(1, p + 1)])
        r_blocks = [np.ones(n), Y_lags]
        for c in controls:
            C_lags = np.column_stack([sub[c].values[p - l : len(sub) - l] for l in range(1, p + 1)])
            r_blocks.append(C_lags)
        Xr = np.column_stack(r_blocks)
        Xu = np.column_stack(r_blocks + [X_lags])

        br = np.linalg.lstsq(Xr, y, rcond=None)[0]
        bu = np.linalg.lstsq(Xu, y, rcond=None)[0]
        rss_r = float(np.sum((y - Xr @ br) ** 2))
        rss_u = float(np.sum((y - Xu @ bu) ** 2))
        df1, df2 = p, n - Xu.shape[1]
        if df2 <= 1 or rss_u <= 1e-15:
            continue
        f_stat = ((rss_r - rss_u) / df1) / (rss_u / df2)
        p_val = float(1.0 - stats.f.cdf(max(0.0, f_stat), df1, df2))
        out.append({
            "lags": p,
            "T_eff": int(n),
            "amostra": f"{int(sub[time_col].iloc[p])}–{int(sub[time_col].iloc[-1])}",
            "F_stat": round(float(f_stat), 3),
            "p_valor": round(p_val, 4),
            "soma_coefs_x": round(float(np.sum(bu[-p:])), 4),
            "sig_5pct": bool(p_val < 0.05),
            "sig_10pct": bool(p_val < 0.10),
        })
    return out


def granger_panel_fe_cond(
    df: pd.DataFrame,
    x_col: str,
    y_col: str,
    controls: list[str] | None = None,
    max_lag: int = 3,
) -> list[dict[str, Any]]:
    """Teste F de Granger em painel com Efeitos Fixos de país (bivariado ou condicional com controles 1..p)."""
    controls = controls or []
    out = []
    for p in range(1, max_lag + 1):
        rows = []
        keep = ["ano", x_col, y_col] + [c for c in controls if c not in (x_col, y_col)]
        for iso, g in df.sort_values(["pais_iso3", "ano"]).groupby("pais_iso3"):
            gg = g[keep].copy().reset_index(drop=True)
            for l in range(1, p + 1):
                gg[f"y_l{l}"] = gg[y_col].shift(l)
                gg[f"x_l{l}"] = gg[x_col].shift(l)
                for idx_c, c in enumerate(controls):
                    gg[f"c{idx_c}_l{l}"] = gg[c].shift(l)
            gg["pais_iso3"] = iso
            rows.append(gg)
        pan = pd.concat(rows, ignore_index=True).dropna()
        if len(pan) < 25:
            continue
        y = pan[y_col].values.astype(float)
        n = len(y)
        r_blocks = [np.ones(n)]
        if pan["pais_iso3"].nunique() > 1:
            fe = pd.get_dummies(pan["pais_iso3"], drop_first=True, dtype=float).values
            r_blocks.append(fe)
        Y_lags = pan[[f"y_l{l}" for l in range(1, p + 1)]].values.astype(float)
        r_blocks.append(Y_lags)
        for idx_c in range(len(controls)):
            C_lags = pan[[f"c{idx_c}_l{l}" for l in range(1, p + 1)]].values.astype(float)
            r_blocks.append(C_lags)
        X_lags = pan[[f"x_l{l}" for l in range(1, p + 1)]].values.astype(float)

        Xr = np.column_stack(r_blocks)
        Xu = np.column_stack(r_blocks + [X_lags])
        br = np.linalg.lstsq(Xr, y, rcond=None)[0]
        bu = np.linalg.lstsq(Xu, y, rcond=None)[0]
        rss_r = float(np.sum((y - Xr @ br) ** 2))
        rss_u = float(np.sum((y - Xu @ bu) ** 2))
        df1, df2 = p, n - Xu.shape[1]
        if df2 <= 1 or rss_u <= 1e-15:
            continue
        f_stat = ((rss_r - rss_u) / df1) / (rss_u / df2)
        p_val = float(1.0 - stats.f.cdf(max(0.0, f_stat), df1, df2))
        out.append({
            "lags": p,
            "T_eff": int(n),
            "amostra": f"{int(pan['ano'].min())}–{int(pan['ano'].max())} ({pan['pais_iso3'].nunique()} países)",
            "F_stat": round(float(f_stat), 3),
            "p_valor": round(p_val, 4),
            "soma_coefs_x": round(float(np.sum(bu[-p:])), 4),
            "sig_5pct": bool(p_val < 0.05),
            "sig_10pct": bool(p_val < 0.10),
        })
    return out


def shapley_block_r2(y: np.ndarray, blocks: dict[str, np.ndarray]) -> dict[str, float]:
    """
    Decomposição exata de Shapley / LMG do R² para M blocos de regressores (M <= 5).
    Garante invariância à ordem e soma exata ao R² do modelo completo.
    """
    names = list(blocks.keys())
    M = len(names)
    n = len(y)
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))

    r2_cache: dict[frozenset[str], float] = {frozenset(): 0.0}
    for r in range(1, M + 1):
        for comb in itertools.combinations(names, r):
            key = frozenset(comb)
            X_sub = np.column_stack([np.ones(n)] + [blocks[nm] for nm in comb])
            beta = np.linalg.lstsq(X_sub, y, rcond=None)[0]
            ss_res = float(np.sum((y - X_sub @ beta) ** 2))
            r2_cache[key] = max(0.0, 1.0 - ss_res / ss_tot)

    shap = {nm: 0.0 for nm in names}
    fact_M = math.factorial(M)
    for nm in names:
        others = [o for o in names if o != nm]
        for r in range(0, M):
            weight = math.factorial(r) * math.factorial(M - r - 1) / fact_M
            for comb in itertools.combinations(others, r):
                s = frozenset(comb)
                shap[nm] += weight * (r2_cache[s | {nm}] - r2_cache[s])
    return shap


# =============================================================================
# BLOCO 1 — BALANÇOS SETORIAIS DE WYNNE GODLEY PARA O BRASIL (2002–2026*)
# =============================================================================
def run_bloco1(
    df_bra: pd.DataFrame,
    df_anual: pd.DataFrame,
    df_tri: pd.DataFrame,
) -> dict[str, Any]:
    sub = df_bra[df_bra["ano"] >= 2002].copy().sort_values("ano").reset_index(drop=True)

    # Complemento oficial de 2026* para Transações Correntes (2026Q3 12m BCB) e Crédito (2026Q3 BCB)
    row_26q3 = df_tri[df_tri["trimestre"] == "2026Q3"].iloc[0]
    tc_2026_bcb = float(row_26q3["transacoes_correntes_12m_fim_tri_pct_pib"])
    cred_2026_tot = float(row_26q3["credito_total_fim_tri_pct_pib"])

    cred_map = df_anual.set_index("ano")["credito_total_dez_pct_pib"].to_dict()
    cred_map[2026] = cred_2026_tot

    rows = []
    for _, r in sub.iterrows():
        ano = int(r["ano"])
        ano_fechado = int(r["ano_fechado"])
        periodo_lbl = "2026*" if ano == 2026 else str(ano)

        sf_pub = float(r["resultado_nominal_conv_bcb_pct_pib"])
        sf_pub_prim = float(r["resultado_primario_conv_bcb_pct_pib"])
        juros_nom = float(r["juros_nominais_bcb_pct_pib"])
        sf_pub_juros = -juros_nom
        check_pub = sf_pub_prim + sf_pub_juros - sf_pub  # discrepância de arredondamento BCB

        if pd.notna(r["transacoes_correntes_bcb_pct_pib"]):
            tc_bcb = float(r["transacoes_correntes_bcb_pct_pib"])
            fonte_tc = "BCB_anual_23079"
        else:
            tc_bcb = tc_2026_bcb
            fonte_tc = "BCB_12m_2026Q3"

        sf_ext = -tc_bcb  # + = superávit financeiro do Resto do Mundo frente ao Brasil
        sf_priv = -(sf_pub + sf_ext)  # Identidade exata de Godley: = (-SF_pub) + TC = Déficit Nominal + TC
        erro_godley = sf_pub + sf_ext + sf_priv

        # Comparação paralela com Poupança Externa implícita IBGE Tabela 2072
        sf_ext_ibge = float(r["ibge2072_poupanca_externa_impl_pct_pib"]) if pd.notna(r["ibge2072_poupanca_externa_impl_pct_pib"]) else np.nan
        sf_priv_ibge = -(sf_pub + sf_ext_ibge) if not math.isnan(sf_ext_ibge) else np.nan
        diff_ext_bcb_ibge = sf_ext - sf_ext_ibge if not math.isnan(sf_ext_ibge) else np.nan

        # Decomposição do SF_priv em 3 fontes contábeis: Impulso Primário (-Primário) + Canal Juros (+Juros) + Canal Externo (+TC)
        impulso_prim = -sf_pub_prim
        canal_juros = juros_nom
        canal_externo = tc_bcb
        # Pequeno ajuste de arredondamento BCB (<= 0.02 p.p.) se sf_pub != sf_pub_prim - juros_nom
        ajuste_arred_pub = -(check_pub)

        fbkf = float(r["fbkf_ibge_1846_pct_pib"]) if pd.notna(r["fbkf_ibge_1846_pct_pib"]) else np.nan
        poup_bruta = float(r["ibge2072_poupanca_bruta_pct_pib"]) if pd.notna(r["ibge2072_poupanca_bruta_pct_pib"]) else np.nan
        poup_pub_gnd4 = float(r["poupanca_publica_est_gnd4_pct_pib"]) if pd.notna(r["poupanca_publica_est_gnd4_pct_pib"]) else np.nan
        poup_priv_gnd4 = float(r["poupanca_privada_impl_gnd4_pct_pib"]) if pd.notna(r["poupanca_privada_impl_gnd4_pct_pib"]) else np.nan
        gnd4 = float(r["rtn_investimento_gnd4_pct_pib"]) if pd.notna(r["rtn_investimento_gnd4_pct_pib"]) else np.nan
        dbgg = float(r["dbgg_bcb_pct_pib"]) if pd.notna(r["dbgg_bcb_pct_pib"]) else np.nan
        cred = cred_map.get(ano, np.nan)

        if 2002 <= ano <= 2005:
            fase = "2002–2005 (Ajuste Macro & Superávit Externo)"
        elif 2006 <= ano <= 2013:
            fase = "2006–2013 (Ciclo Crédito, Auge FBKF & Déficit Privado)"
        elif 2014 <= ano <= 2019:
            fase = "2014–2019 (Recessão, Juros/Teto & Desalavancagem)"
        elif 2020 <= ano <= 2022:
            fase = "2020–2022 (Pandemia, Impulso Fiscal & Juro Negativo)"
        else:
            fase = "2023–2026* (Juros ~8–9% PIB & Superávit Privado Rentista)"

        rows.append({
            "periodo": periodo_lbl,
            "ano": ano,
            "ano_fechado": ano_fechado,
            "fase": fase,
            "SF_pub_pct_pib": round(sf_pub, 4),
            "SF_pub_primario_pct_pib": round(sf_pub_prim, 4),
            "SF_pub_juros_pct_pib": round(sf_pub_juros, 4),
            "juros_nominais_pct_pib": round(juros_nom, 4),
            "SF_ext_bcb_pct_pib": round(sf_ext, 4),
            "transacoes_correntes_bcb_pct_pib": round(tc_bcb, 4),
            "SF_priv_pct_pib": round(sf_priv, 4),
            "erro_contabil_godley": round(erro_godley, 12),
            "SF_ext_ibge2072_pct_pib": round(sf_ext_ibge, 4) if not math.isnan(sf_ext_ibge) else np.nan,
            "SF_priv_ibge2072_pct_pib": round(sf_priv_ibge, 4) if not math.isnan(sf_priv_ibge) else np.nan,
            "diff_ext_bcb_menos_ibge_pp": round(diff_ext_bcb_ibge, 4) if not math.isnan(diff_ext_bcb_ibge) else np.nan,
            "decomp_priv_impulso_primario_pp": round(impulso_prim, 4),
            "decomp_priv_canal_juros_pp": round(canal_juros, 4),
            "decomp_priv_canal_externo_tc_pp": round(canal_externo, 4),
            "ajuste_arred_bcb_pub_pp": round(ajuste_arred_pub, 4),
            "fbkf_pct_pib": round(fbkf, 4) if not math.isnan(fbkf) else np.nan,
            "poupanca_bruta_ibge_pct_pib": round(poup_bruta, 4) if not math.isnan(poup_bruta) else np.nan,
            "poupanca_publica_gnd4_pct_pib": round(poup_pub_gnd4, 4) if not math.isnan(poup_pub_gnd4) else np.nan,
            "poupanca_privada_gnd4_pct_pib": round(poup_priv_gnd4, 4) if not math.isnan(poup_priv_gnd4) else np.nan,
            "rtn_gnd4_pct_pib": round(gnd4, 4) if not math.isnan(gnd4) else np.nan,
            "credito_total_pct_pib": round(float(cred), 4) if pd.notna(cred) else np.nan,
            "dbgg_pct_pib": round(dbgg, 4) if not math.isnan(dbgg) else np.nan,
            "fonte_tc": fonte_tc,
        })

    df_godley = pd.DataFrame(rows)
    max_err = float(df_godley["erro_contabil_godley"].abs().max())
    assert max_err < 1e-10, f"Erro contábil de Godley excedeu tolerância: {max_err}"
    df_godley.to_csv(OUT_DIR / "bloco1_balancos_setoriais_godley_brasil.csv", index=False)

    # Agregação por fases solicitadas
    fases_ordem = [
        ("2002–2005 (Ajuste Macro & Superávit Externo)", 2002, 2005),
        ("2006–2013 (Ciclo Crédito, Auge FBKF & Déficit Privado)", 2006, 2013),
        ("2014–2019 (Recessão, Juros/Teto & Desalavancagem)", 2014, 2019),
        ("2020–2022 (Pandemia, Impulso Fiscal & Juro Negativo)", 2020, 2022),
        ("2023–2026* (Juros ~8–9% PIB & Superávit Privado Rentista)", 2023, 2026),
    ]
    fase_rows = []
    for lbl, a0, a1 in fases_ordem:
        g = df_godley[(df_godley["ano"] >= a0) & (df_godley["ano"] <= a1)]
        sf_pub_m = float(g["SF_pub_pct_pib"].mean())
        sf_ext_m = float(g["SF_ext_bcb_pct_pib"].mean())
        sf_priv_m = float(g["SF_priv_pct_pib"].mean())
        fase_rows.append({
            "fase": lbl,
            "anos": f"{a0}–{a1}" if a1 < 2026 else "2023–2026*",
            "n_anos": int(len(g)),
            "SF_pub_media_pct_pib": round(sf_pub_m, 2),
            "SF_pub_primario_media_pct_pib": round(float(g["SF_pub_primario_pct_pib"].mean()), 2),
            "juros_nominais_media_pct_pib": round(float(g["juros_nominais_pct_pib"].mean()), 2),
            "SF_ext_bcb_media_pct_pib": round(sf_ext_m, 2),
            "SF_ext_ibge2072_media_pct_pib": round(float(g["SF_ext_ibge2072_pct_pib"].mean()), 2),
            "SF_priv_media_pct_pib": round(sf_priv_m, 2),
            "soma_identidade_godley": round(sf_pub_m + sf_ext_m + sf_priv_m, 6),
            "fbkf_media_pct_pib": round(float(g["fbkf_pct_pib"].mean()), 2),
            "poupanca_bruta_ibge_media_pct_pib": round(float(g["poupanca_bruta_ibge_pct_pib"].mean()), 2),
            "credito_total_media_pct_pib": round(float(g["credito_total_pct_pib"].mean()), 2) if g["credito_total_pct_pib"].notna().any() else np.nan,
            "anos_sf_priv_negativo": int((g["SF_priv_pct_pib"] < 0).sum()),
        })
    df_fases = pd.DataFrame(fase_rows)
    df_fases.to_csv(OUT_DIR / "bloco1_fases_godley_brasil.csv", index=False)

    # Estatísticas de correlação em anos fechados (2002–2025) — separando fato empírico de causalidade
    closed = df_godley[df_godley["ano_fechado"] == 1].copy()
    corr_stats = {}
    for col in ["SF_priv_pct_pib", "SF_pub_pct_pib", "SF_pub_primario_pct_pib", "juros_nominais_pct_pib", "SF_ext_bcb_pct_pib", "poupanca_bruta_ibge_pct_pib"]:
        s = closed[["fbkf_pct_pib", col]].dropna()
        r_val, p_val = stats.pearsonr(s["fbkf_pct_pib"], s[col])
        corr_stats[f"corr_FBKF_vs_{col}"] = {"r": round(float(r_val), 3), "p_valor": round(float(p_val), 4), "n": int(len(s))}

    # Discrepância metodológica BCB vs. IBGE 2072 para poupança externa
    disc = closed["diff_ext_bcb_menos_ibge_pp"].dropna()
    r_ext, p_ext = stats.pearsonr(closed["SF_ext_bcb_pct_pib"], closed["SF_ext_ibge2072_pct_pib"])

    return {
        "cobertura": "2002–2026* (24 anos fechados + 2026* parcial: IBGE 4T Q3 / BCB 12m out/Q3)",
        "erro_contabil_max_abs": max_err,
        "discrepancia_ext_bcb_vs_ibge2072": {
            "mae_pp": round(float(disc.abs().mean()), 3),
            "vies_medio_bcb_menos_ibge_pp": round(float(disc.mean()), 3),
            "max_abs_pp": round(float(disc.abs().max()), 3),
            "corr_r": round(float(r_ext), 4),
            "corr_p": round(float(p_ext), 6),
        },
        "anos_sf_priv_negativo_2002_2026": df_godley[df_godley["SF_priv_pct_pib"] < 0][["periodo", "SF_priv_pct_pib", "SF_pub_pct_pib", "SF_ext_bcb_pct_pib", "fbkf_pct_pib"]].to_dict(orient="records"),
        "destaque_2010_auge_fbkf": df_godley[df_godley["ano"] == 2010].iloc[0].to_dict(),
        "destaque_2025": df_godley[df_godley["ano"] == 2025].iloc[0].to_dict(),
        "destaque_2026_parcial": df_godley[df_godley["ano"] == 2026].iloc[0].to_dict(),
        "fases": fase_rows,
        "correlacoes_2002_2025": corr_stats,
    }


# =============================================================================
# BLOCO 2 — MOEDA ENDÓGENA VS. MULTIPLICADOR DE RESERVAS (1995–2026*)
# =============================================================================
def run_bloco2(
    df_bcb: pd.DataFrame,
    df_anual: pd.DataFrame,
    df_tri: pd.DataFrame,
) -> dict[str, Any]:
    b = df_bcb[df_bcb["ano"] >= 1995][
        [
            "ano",
            "ano_fechado",
            "base_monetaria_pct_pib_fim",
            "m4_pct_pib_fim",
            "compromissadas_m3_pct_pib_fim",
            "selic_meta_media_pct",
            "juro_real_expost_anual_pct",
            "spread_credito_media_pp",
            "reservas_usd_bi_fim",
        ]
    ].copy()

    a = df_anual[df_anual["ano"] >= 1995][
        [
            "ano",
            "credito_total_dez_pct_pib",
            "credito_livre_dez_pct_pib",
            "credito_direcionado_dez_pct_pib",
            "taxa_investimento_ibge_pct",
            "pib_var_real_anual_pct",
            "fbkf_var_real_anual_pct",
        ]
    ].copy()

    m = b.merge(a, on="ano", how="left").sort_values("ano").reset_index(drop=True)

    # Preenche 2026* parcial com valores oficiais do painel trimestral 2026Q3
    r26 = df_tri[df_tri["trimestre"] == "2026Q3"].iloc[0]
    mask26 = m["ano"] == 2026
    m.loc[mask26, "credito_total_dez_pct_pib"] = float(r26["credito_total_fim_tri_pct_pib"])
    m.loc[mask26, "credito_livre_dez_pct_pib"] = float(r26["credito_livre_fim_tri_pct_pib"])
    m.loc[mask26, "credito_direcionado_dez_pct_pib"] = float(r26["credito_direcionado_fim_tri_pct_pib"])
    m.loc[mask26, "taxa_investimento_ibge_pct"] = float(r26["taxa_investimento_4tri_pct"])

    m = m.rename(columns={
        "base_monetaria_pct_pib_fim": "base_monetaria_pct_pib",
        "m4_pct_pib_fim": "m4_pct_pib",
        "compromissadas_m3_pct_pib_fim": "compromissadas_m3_pct_pib",
        "credito_total_dez_pct_pib": "credito_total_pct_pib",
        "credito_livre_dez_pct_pib": "credito_livre_pct_pib",
        "credito_direcionado_dez_pct_pib": "credito_direcionado_pct_pib",
        "taxa_investimento_ibge_pct": "fbkf_pct_pib",
    })

    m["periodo"] = np.where(m["ano"] == 2026, "2026*", m["ano"].astype(str))
    m["multiplicador_aparente_m4_base"] = m["m4_pct_pib"] / m["base_monetaria_pct_pib"]
    m["razao_credito_base"] = m["credito_total_pct_pib"] / m["base_monetaria_pct_pib"]
    m["razao_m4_credito"] = m["m4_pct_pib"] / m["credito_total_pct_pib"]

    # Primeiras diferenças anuais (p.p. PIB)
    m["d_base_pp"] = m["base_monetaria_pct_pib"].diff()
    m["d_m4_pp"] = m["m4_pct_pib"].diff()
    m["d_credito_pp"] = m["credito_total_pct_pib"].diff()
    m["d_mult_m4_base"] = m["multiplicador_aparente_m4_base"].diff()

    # Ordena colunas limpas
    cols_out = [
        "periodo", "ano", "ano_fechado",
        "base_monetaria_pct_pib", "m4_pct_pib", "credito_total_pct_pib",
        "credito_livre_pct_pib", "credito_direcionado_pct_pib",
        "compromissadas_m3_pct_pib",
        "multiplicador_aparente_m4_base", "razao_credito_base", "razao_m4_credito",
        "d_base_pp", "d_m4_pp", "d_credito_pp", "d_mult_m4_base",
        "selic_meta_media_pct", "juro_real_expost_anual_pct",
        "spread_credito_media_pp", "reservas_usd_bi_fim", "fbkf_pct_pib",
    ]
    df_out = m[cols_out].copy()
    for c in cols_out[3:]:
        df_out[c] = df_out[c].round(4)
    df_out.to_csv(OUT_DIR / "bloco2_moeda_endogena_brasil.csv", index=False)

    # Estatísticas rigorosas em anos fechados (excluindo 2026* parcial das regressões/correlações)
    cl = m[m["ano_fechado"] == 1].copy()
    s_m4 = cl.dropna(subset=["base_monetaria_pct_pib", "m4_pct_pib"])
    s_cr = cl.dropna(subset=["base_monetaria_pct_pib", "credito_total_pct_pib"])
    s_dm4 = cl.dropna(subset=["d_base_pp", "d_m4_pp"])
    s_dcr = cl.dropna(subset=["d_base_pp", "d_credito_pp"])
    s_cr_m4 = cl.dropna(subset=["m4_pct_pib", "credito_total_pct_pib"])

    def corr_pair(df_: pd.DataFrame, c1: str, c2: str) -> dict[str, Any]:
        r, p = stats.pearsonr(df_[c1], df_[c2])
        return {"r": round(float(r), 4), "p_valor": round(float(p), 4), "n": int(len(df_))}

    # Tendência linear do multiplicador aparente M4/Base (2001–2025)
    t_idx = (s_m4["ano"] - s_m4["ano"].iloc[0]).values.astype(float)
    X_t = np.column_stack([np.ones(len(t_idx)), t_idx])
    trend_mult = ols_hac(s_m4["multiplicador_aparente_m4_base"].values, X_t, max_lag=2)

    # Teste de Granger anual (lags 1–2) em primeiras diferenças: ΔBase -> ΔM4, ΔM4 -> ΔBase, ΔBase -> ΔCrédito, ΔCrédito -> ΔBase
    granger_endog = {
        "dBase_to_dM4": granger_single_cond(s_dm4, "d_base_pp", "d_m4_pp", max_lag=2),
        "dM4_to_dBase": granger_single_cond(s_dm4, "d_m4_pp", "d_base_pp", max_lag=2),
        "dBase_to_dCredito": granger_single_cond(s_dcr, "d_base_pp", "d_credito_pp", max_lag=2),
        "dCredito_to_dBase": granger_single_cond(s_dcr, "d_credito_pp", "d_base_pp", max_lag=2),
    }

    mult_series = m.dropna(subset=["multiplicador_aparente_m4_base"])
    min_row = mult_series.loc[mult_series["multiplicador_aparente_m4_base"].idxmin()]
    max_row = mult_series.loc[mult_series["multiplicador_aparente_m4_base"].idxmax()]

    return {
        "cobertura_base": "1995–2026*",
        "cobertura_m4": "2001–2026*",
        "cobertura_credito": "2007–2026*",
        "nota_compromissadas_m3": "Série BCB `compromissadas_m3_pct_pib_fim` mede operações compromissadas de títulos privados/setor não financeiro incluídas no agregado M3 (0,75%–3,36% PIB), distinta do estoque total de operações compromissadas de enxugamento de liquidez do BCB.",
        "marcos_historicos": {
            "2002": df_out[df_out["ano"] == 2002].iloc[0][["base_monetaria_pct_pib", "m4_pct_pib", "multiplicador_aparente_m4_base", "compromissadas_m3_pct_pib"]].to_dict(),
            "2007": df_out[df_out["ano"] == 2007].iloc[0][["base_monetaria_pct_pib", "m4_pct_pib", "credito_total_pct_pib", "multiplicador_aparente_m4_base", "razao_credito_base"]].to_dict(),
            "2015": df_out[df_out["ano"] == 2015].iloc[0][["base_monetaria_pct_pib", "m4_pct_pib", "credito_total_pct_pib", "multiplicador_aparente_m4_base", "razao_credito_base"]].to_dict(),
            "2020": df_out[df_out["ano"] == 2020].iloc[0][["base_monetaria_pct_pib", "m4_pct_pib", "credito_total_pct_pib", "multiplicador_aparente_m4_base", "razao_credito_base"]].to_dict(),
            "2025": df_out[df_out["ano"] == 2025].iloc[0][["base_monetaria_pct_pib", "m4_pct_pib", "credito_total_pct_pib", "multiplicador_aparente_m4_base", "razao_credito_base"]].to_dict(),
            "2026*": df_out[df_out["ano"] == 2026].iloc[0][["base_monetaria_pct_pib", "m4_pct_pib", "credito_total_pct_pib", "multiplicador_aparente_m4_base", "razao_credito_base"]].to_dict(),
        },
        "instabilidade_multiplicador_m4_base": {
            "min_valor": round(float(min_row["multiplicador_aparente_m4_base"]), 2),
            "min_ano": str(min_row["periodo"]),
            "max_valor": round(float(max_row["multiplicador_aparente_m4_base"]), 2),
            "max_ano": str(max_row["periodo"]),
            "media_2001_2025": round(float(s_m4["multiplicador_aparente_m4_base"].mean()), 2),
            "dp_2001_2025": round(float(s_m4["multiplicador_aparente_m4_base"].std(ddof=1)), 2),
            "cv_pct_2001_2025": round(float(100.0 * s_m4["multiplicador_aparente_m4_base"].std(ddof=1) / s_m4["multiplicador_aparente_m4_base"].mean()), 2),
            "tendencia_anual_2001_2025_beta": round(float(trend_mult["beta"][1]), 3),
            "tendencia_anual_p_hac": round(float(trend_mult["p"][1]), 5),
            "tendencia_anual_r2": round(float(trend_mult["r2"]), 4),
        },
        "correlacoes_anos_fechados": {
            "nivel_Base_vs_M4_2001_2025": corr_pair(s_m4, "base_monetaria_pct_pib", "m4_pct_pib"),
            "nivel_Base_vs_Credito_2007_2025": corr_pair(s_cr, "base_monetaria_pct_pib", "credito_total_pct_pib"),
            "nivel_M4_vs_Credito_2007_2025": corr_pair(s_cr_m4, "m4_pct_pib", "credito_total_pct_pib"),
            "diff_dBase_vs_dM4_2002_2025": corr_pair(s_dm4, "d_base_pp", "d_m4_pp"),
            "diff_dBase_vs_dCredito_2008_2025": corr_pair(s_dcr, "d_base_pp", "d_credito_pp"),
            "diff_dM4_vs_dCredito_2008_2025": corr_pair(s_dcr.dropna(subset=["d_m4_pp", "d_credito_pp"]), "d_m4_pp", "d_credito_pp"),
        },
        "granger_anual_moeda_endogena": granger_endog,
    }


# =============================================================================
# BLOCO 3 — RE-AUDITORIA CRÍTICA DO GRANGER (11 PAÍSES + BRASIL)
# =============================================================================
def run_bloco3(
    df11: pd.DataFrame,
    df_bra: pd.DataFrame,
    df_anual: pd.DataFrame,
) -> dict[str, Any]:
    p = df11[(df11["ano"] >= 1990) & (df11["ano"] <= 2025)].sort_values(["pais_iso3", "ano"]).copy()

    # (a) Identidade contábil e magnitude do resíduo contábil entre S e FBKF
    # Nas Contas Nacionais: S + S_ext == FBC = FBKF + ΔEstoques (+ discrepância estatística)
    # Logo: S - FBKF = (-S_ext) + (ΔEstoques + Discrep) = TC + Resíduo_Estoques
    p["gap_S_menos_FBKF"] = p["wdi_poupanca_bruta_pct_pib"] - p["wdi_fbkf_pct_pib"]
    p["residuo_estoques_discrep"] = (p["wdi_poupanca_bruta_pct_pib"] + p["wdi_poupanca_externa_pct_pib"]) - p["wdi_fbkf_pct_pib"]

    # Primeiras diferenças por país
    p["d_poup"] = p.groupby("pais_iso3")["wdi_poupanca_bruta_pct_pib"].diff()
    p["d_fbkf"] = p.groupby("pais_iso3")["wdi_fbkf_pct_pib"].diff()
    p["d_tc"] = p.groupby("pais_iso3")["wdi_transacoes_correntes_pct_pib"].diff()
    p["d_sext"] = p.groupby("pais_iso3")["wdi_poupanca_externa_pct_pib"].diff()
    p["d_resid_est"] = p.groupby("pais_iso3")["residuo_estoques_discrep"].diff()
    p["d_gap"] = p.groupby("pais_iso3")["gap_S_menos_FBKF"].diff()
    p["g_pib"] = p["ga_dln_y_pct"]

    # Estatísticas do resíduo contábil por país e agregado
    residuo_paises = []
    for iso, g in p.groupby("pais_iso3"):
        gv = g.dropna(subset=["wdi_poupanca_bruta_pct_pib", "wdi_fbkf_pct_pib", "wdi_transacoes_correntes_pct_pib"])
        gd = g.dropna(subset=["d_poup", "d_fbkf", "d_tc", "d_resid_est"])
        corr_dS_dFBKF = float(stats.pearsonr(gd["d_poup"], gd["d_fbkf"])[0]) if len(gd) > 4 else np.nan
        corr_dS_dTC = float(stats.pearsonr(gd["d_poup"], gd["d_tc"])[0]) if len(gd) > 4 else np.nan
        corr_dS_dEst = float(stats.pearsonr(gd["d_poup"], gd["d_resid_est"])[0]) if len(gd) > 4 else np.nan
        residuo_paises.append({
            "pais_iso3": iso,
            "pais_nome": str(g["pais_nome"].iloc[0]),
            "n_anos": int(len(gv)),
            "media_S_pct_pib": round(float(gv["wdi_poupanca_bruta_pct_pib"].mean()), 2),
            "media_FBKF_pct_pib": round(float(gv["wdi_fbkf_pct_pib"].mean()), 2),
            "media_TC_pct_pib": round(float(gv["wdi_transacoes_correntes_pct_pib"].mean()), 2),
            "media_residuo_estoques_pct_pib": round(float(gv["residuo_estoques_discrep"].mean()), 2),
            "mae_gap_S_menos_FBKF_pp": round(float(gv["gap_S_menos_FBKF"].abs().mean()), 2),
            "dp_dS_pp": round(float(gd["d_poup"].std(ddof=1)), 2),
            "dp_dFBKF_pp": round(float(gd["d_fbkf"].std(ddof=1)), 2),
            "dp_dTC_pp": round(float(gd["d_tc"].std(ddof=1)), 2),
            "dp_dResid_Est_pp": round(float(gd["d_resid_est"].std(ddof=1)), 2),
            "corr_dS_dFBKF": round(corr_dS_dFBKF, 3),
            "corr_dS_dTC": round(corr_dS_dTC, 3),
            "corr_dS_dEst": round(corr_dS_dEst, 3),
            "regime_externo": "Superavitario_Cronico" if float(gv["wdi_transacoes_correntes_pct_pib"].mean()) > 1.0 else "Emergente_ou_Deficitario",
        })
    residuo_paises.sort(key=lambda x: x["media_TC_pct_pib"], reverse=True)

    # Classificação empírica exata dos 11 países presentes no painel
    sup_4 = ["CHN", "KOR", "DEU", "JPN"]  # Todos os 4 com TC média > +2,2% PIB
    sup_3 = ["CHN", "KOR", "DEU"]         # Subconjunto estrito citado no protocolo
    def_7 = ["BRA", "CHL", "MEX", "IND", "ZAF", "POL", "USA"]  # Todos os 7 com TC média < -1,2% PIB
    emerg_def_6 = ["BRA", "CHL", "MEX", "IND", "ZAF", "POL"]   # Emergentes deficitários (sem EUA)

    escopos = [
        ("Painel_11_Paises_FE", p),
        ("Superavitarios_Cronicos_4p_CHN_KOR_DEU_JPN", p[p["pais_iso3"].isin(sup_4)]),
        ("Superavitarios_Cronicos_3p_CHN_KOR_DEU", p[p["pais_iso3"].isin(sup_3)]),
        ("Deficitarios_7p_BRA_CHL_MEX_IND_ZAF_POL_USA", p[p["pais_iso3"].isin(def_7)]),
        ("Emergentes_Deficitarios_6p_sem_USA", p[p["pais_iso3"].isin(emerg_def_6)]),
    ]

    especificacoes = [
        ("Bivariado_Original_Est06", []),
        ("Controlado_gPIB", ["g_pib"]),
        ("Controlado_dTC", ["d_tc"]),
        ("Controlado_gPIB_e_dTC", ["g_pib", "d_tc"]),
    ]

    pares = [
        ("d_poup", "d_fbkf", "dS -> dFBKF"),
        ("d_fbkf", "d_poup", "dFBKF -> dS"),
        ("d_poup", "g_pib", "dS -> gPIB"),
        ("g_pib", "d_poup", "gPIB -> dS"),
    ]

    rows_g = []
    for esc_lbl, df_sub in escopos:
        for esp_lbl, ctrls in especificacoes:
            for xc, yc, par_lbl in pares:
                eff_ctrls = [c for c in ctrls if c not in (xc, yc)]
                # Evita duplicar especificação quando o controle coincide com x ou y
                if esp_lbl == "Controlado_gPIB" and "g_pib" in (xc, yc):
                    continue
                if esp_lbl == "Controlado_gPIB_e_dTC" and "g_pib" in (xc, yc):
                    continue
                for res in granger_panel_fe_cond(df_sub, xc, yc, controls=eff_ctrls, max_lag=3):
                    rows_g.append({
                        "escopo": esc_lbl,
                        "especificacao": esp_lbl,
                        "controles": "+".join(eff_ctrls) if eff_ctrls else "nenhum",
                        "par": par_lbl,
                        "x": xc,
                        "y": yc,
                        **res,
                    })

    # Verificação algébrica da "Cilada Contábil":
    # Como ΔS ≡ ΔFBKF + ΔTC + Δ(Resíduo Estoques), testar ΔS -> ΔFBKF controlando por ΔTC
    # é MATEMATICAMENTE IDÊNTICO a testar Δ(Resíduo Estoques) -> ΔFBKF controlando por ΔTC!
    for esc_lbl, df_sub in escopos:
        for res in granger_panel_fe_cond(df_sub, "d_resid_est", "d_fbkf", controls=["d_tc"], max_lag=3):
            rows_g.append({
                "escopo": esc_lbl,
                "especificacao": "Prova_Identidade_dResidEst_ctrl_dTC",
                "controles": "d_tc",
                "par": "dResidEst -> dFBKF",
                "x": "d_resid_est",
                "y": "d_fbkf",
                **res,
            })

    # Brasil isolado (WDI 1991–2025): bivariado e controlado por g_PIB, d_TC e Termos de Troca (dln_ToT)
    bra_wdi = p[p["pais_iso3"] == "BRA"].copy()
    tot_map = df_anual.set_index("ano")["termos_de_troca_media"].to_dict()
    bra_wdi["dln_tot"] = 100.0 * np.log(bra_wdi["ano"].map(tot_map)).diff()

    espec_bra = [
        ("Bivariado_Original_Est06", []),
        ("Controlado_gPIB", ["g_pib"]),
        ("Controlado_dTC", ["d_tc"]),
        ("Controlado_gPIB_e_dTC", ["g_pib", "d_tc"]),
        ("Controlado_gPIB_dTC_dlnToT", ["g_pib", "d_tc", "dln_tot"]),
    ]
    for esp_lbl, ctrls in espec_bra:
        for xc, yc, par_lbl in pares:
            eff_ctrls = [c for c in ctrls if c not in (xc, yc)]
            if esp_lbl == "Controlado_gPIB" and "g_pib" in (xc, yc):
                continue
            if esp_lbl == "Controlado_gPIB_e_dTC" and "g_pib" in (xc, yc):
                continue
            for res in granger_single_cond(bra_wdi, xc, yc, controls=eff_ctrls, max_lag=3):
                rows_g.append({
                    "escopo": "BRA_Isolado_WDI",
                    "especificacao": esp_lbl,
                    "controles": "+".join(eff_ctrls) if eff_ctrls else "nenhum",
                    "par": par_lbl,
                    "x": xc,
                    "y": yc,
                    **res,
                })

    # Brasil isolado com séries oficiais IBGE 2072 / IBGE 1846 / BCB (2000–2025 fechados)
    bra_ibge = df_bra[df_bra["ano_fechado"] == 1].sort_values("ano").copy()
    bra_ibge = bra_ibge.merge(
        df_anual[["ano", "pib_var_real_anual_pct", "termos_de_troca_media"]],
        on="ano",
        how="left",
    )
    bra_ibge["d_poup"] = bra_ibge["ibge2072_poupanca_bruta_pct_pib"].diff()
    bra_ibge["d_fbkf"] = bra_ibge["fbkf_ibge_1846_pct_pib"].diff()
    bra_ibge["d_tc"] = bra_ibge["transacoes_correntes_bcb_pct_pib"].diff()
    bra_ibge["g_pib"] = bra_ibge["pib_var_real_anual_pct"]
    bra_ibge["dln_tot"] = 100.0 * np.log(bra_ibge["termos_de_troca_media"]).diff()

    for esp_lbl, ctrls in [("Bivariado_IBGE_2001_2025", []), ("Controlado_gPIB_dTC_IBGE", ["g_pib", "d_tc"])]:
        for xc, yc, par_lbl in pares:
            eff_ctrls = [c for c in ctrls if c not in (xc, yc)]
            if esp_lbl.startswith("Controlado") and "g_pib" in (xc, yc):
                continue
            for res in granger_single_cond(bra_ibge, xc, yc, controls=eff_ctrls, max_lag=2):
                rows_g.append({
                    "escopo": "BRA_Isolado_IBGE_Oficial",
                    "especificacao": esp_lbl,
                    "controles": "+".join(eff_ctrls) if eff_ctrls else "nenhum",
                    "par": par_lbl,
                    "x": xc,
                    "y": yc,
                    **res,
                })

    df_granger = pd.DataFrame(rows_g)
    df_granger.to_csv(OUT_DIR / "bloco3_reauditoria_granger_11paises.csv", index=False)

    # Painel global stats sobre resíduo contábil
    gd_all = p.dropna(subset=["d_poup", "d_fbkf", "d_tc", "d_resid_est"])
    var_dS = float(gd_all["d_poup"].var(ddof=1))
    var_dFBKF = float(gd_all["d_fbkf"].var(ddof=1))
    var_dTC = float(gd_all["d_tc"].var(ddof=1))
    var_dEst = float(gd_all["d_resid_est"].var(ddof=1))
    var_dGap = float(gd_all["d_gap"].var(ddof=1))

    # Extrai destaques principais para JSON
    def pick(escopo: str, espec: str, par: str, lag: int = 1) -> dict[str, Any] | None:
        s = df_granger[(df_granger["escopo"] == escopo) & (df_granger["especificacao"] == espec) & (df_granger["par"] == par) & (df_granger["lags"] == lag)]
        return s.iloc[0].to_dict() if len(s) else None

    return {
        "nota_paises_painel": "O painel oficial de 11 países contém: Superavitários Crônicos (DEU, JPN, CHN, KOR — TC média +2,29% a +3,66% PIB) e Emergentes/Deficitários (IND, ZAF, MEX, BRA, CHL, POL, USA — TC média -1,24% a -2,85% PIB). Nota: CHL e JPN integram o painel oficial no lugar de TUR e GBR.",
        "residuo_contabil_painel_global": {
            "n_obs_diff": int(len(gd_all)),
            "mae_gap_S_menos_FBKF_pp": round(float(p["gap_S_menos_FBKF"].abs().mean()), 2),
            "mae_residuo_estoques_pp": round(float(p["residuo_estoques_discrep"].abs().mean()), 2),
            "dp_dS_pp": round(math.sqrt(var_dS), 2),
            "dp_dFBKF_pp": round(math.sqrt(var_dFBKF), 2),
            "dp_dTC_pp": round(math.sqrt(var_dTC), 2),
            "dp_dResid_Est_pp": round(math.sqrt(var_dEst), 2),
            "dp_dGap_total_pp": round(math.sqrt(var_dGap), 2),
            "razao_var_dGap_sobre_var_dS": round(var_dGap / var_dS, 3),
            "corr_dS_dFBKF_painel": round(float(stats.pearsonr(gd_all["d_poup"], gd_all["d_fbkf"])[0]), 3),
            "corr_dS_dTC_painel": round(float(stats.pearsonr(gd_all["d_poup"], gd_all["d_tc"])[0]), 3),
            "corr_dS_dEst_painel": round(float(stats.pearsonr(gd_all["d_poup"], gd_all["d_resid_est"])[0]), 3),
        },
        "residuo_contabil_por_pais": residuo_paises,
        "destaques_granger_lag1": {
            "Painel11_Biv_dS_to_dFBKF": pick("Painel_11_Paises_FE", "Bivariado_Original_Est06", "dS -> dFBKF", 1),
            "Painel11_Ctrl_dTC_dS_to_dFBKF": pick("Painel_11_Paises_FE", "Controlado_dTC", "dS -> dFBKF", 1),
            "Painel11_Prova_Identidade_dResidEst_ctrl_dTC": pick("Painel_11_Paises_FE", "Prova_Identidade_dResidEst_ctrl_dTC", "dResidEst -> dFBKF", 1),
            "Painel11_Ctrl_gPIB_dTC_dS_to_dFBKF": pick("Painel_11_Paises_FE", "Controlado_gPIB_e_dTC", "dS -> dFBKF", 1),
            "Superavitarios4_Biv_dS_to_dFBKF": pick("Superavitarios_Cronicos_4p_CHN_KOR_DEU_JPN", "Bivariado_Original_Est06", "dS -> dFBKF", 1),
            "Superavitarios4_Ctrl_dS_to_dFBKF": pick("Superavitarios_Cronicos_4p_CHN_KOR_DEU_JPN", "Controlado_gPIB_e_dTC", "dS -> dFBKF", 1),
            "Superavitarios3_Biv_dS_to_dFBKF": pick("Superavitarios_Cronicos_3p_CHN_KOR_DEU", "Bivariado_Original_Est06", "dS -> dFBKF", 1),
            "Superavitarios3_Ctrl_dS_to_dFBKF": pick("Superavitarios_Cronicos_3p_CHN_KOR_DEU", "Controlado_gPIB_e_dTC", "dS -> dFBKF", 1),
            "Deficitarios7_Biv_dS_to_dFBKF": pick("Deficitarios_7p_BRA_CHL_MEX_IND_ZAF_POL_USA", "Bivariado_Original_Est06", "dS -> dFBKF", 1),
            "Deficitarios7_Ctrl_dS_to_dFBKF": pick("Deficitarios_7p_BRA_CHL_MEX_IND_ZAF_POL_USA", "Controlado_gPIB_e_dTC", "dS -> dFBKF", 1),
            "Emergentes6_Biv_dS_to_dFBKF": pick("Emergentes_Deficitarios_6p_sem_USA", "Bivariado_Original_Est06", "dS -> dFBKF", 1),
            "Emergentes6_Ctrl_dS_to_dFBKF": pick("Emergentes_Deficitarios_6p_sem_USA", "Controlado_gPIB_e_dTC", "dS -> dFBKF", 1),
            "BRA_WDI_Biv_dS_to_dFBKF": pick("BRA_Isolado_WDI", "Bivariado_Original_Est06", "dS -> dFBKF", 1),
            "BRA_WDI_Ctrl_dS_to_dFBKF": pick("BRA_Isolado_WDI", "Controlado_gPIB_dTC_dlnToT", "dS -> dFBKF", 1),
            "BRA_WDI_Biv_gPIB_to_dS": pick("BRA_Isolado_WDI", "Bivariado_Original_Est06", "gPIB -> dS", 1),
            "BRA_IBGE_Biv_dS_to_dFBKF": pick("BRA_Isolado_IBGE_Oficial", "Bivariado_IBGE_2001_2025", "dS -> dFBKF", 1),
            "BRA_IBGE_Biv_gPIB_to_dS": pick("BRA_Isolado_IBGE_Oficial", "Bivariado_IBGE_2001_2025", "gPIB -> dS", 1),
        },
        "brasil_wdi_todos_lags": df_granger[
            (df_granger["escopo"] == "BRA_Isolado_WDI") & (df_granger["especificacao"].isin(["Bivariado_Original_Est06", "Controlado_gPIB_e_dTC", "Controlado_gPIB_dTC_dlnToT"]))
        ].to_dict(orient="records"),
    }


# =============================================================================
# BLOCO 4 — O QUE REALMENTE MOVE A FBKF NO BRASIL (HORSE RACE TRIMESTRAL)
# =============================================================================
def run_bloco4(df_tri: pd.DataFrame) -> dict[str, Any]:
    d = df_tri.sort_values("codigo_sidra").reset_index(drop=True).copy()

    # Índice de preços acumulado (IPCA) para deflacionar fluxos nominais e estoques de crédito sem usar PIB_vol!
    d["ipca_idx"] = (1.0 + d["ipca_tri_pct"].fillna(0.0) / 100.0).cumprod() * 100.0
    d["pib_4tri_nom"] = d["pib_corrente_mi"].rolling(4).sum()

    # Séries reais (IPCA-deflacionadas) independentes de pib_vol_dessaz_idx
    d["cons_gov_real"] = d["consumo_gov_corrente_mi"] / d["ipca_idx"]
    d["exp_real"] = d["exportacoes_corrente_mi"] / d["ipca_idx"]
    d["cred_livre_real"] = (d["credito_livre_fim_tri_pct_pib"] / 100.0) * d["pib_4tri_nom"] / d["ipca_idx"]
    d["cred_dir_real"] = (d["credito_direcionado_fim_tri_pct_pib"] / 100.0) * d["pib_4tri_nom"] / d["ipca_idx"]
    d["cred_tot_real"] = (d["credito_total_fim_tri_pct_pib"] / 100.0) * d["pib_4tri_nom"] / d["ipca_idx"]

    # Variáveis dependentes candidatas (estacionárias)
    d["dln_fbkf_yoy"] = 100.0 * (np.log(d["fbkf_vol_dessaz_idx"]) - np.log(d["fbkf_vol_dessaz_idx"].shift(4)))
    d["dln_fbkf_qoq"] = 100.0 * (np.log(d["fbkf_vol_dessaz_idx"]) - np.log(d["fbkf_vol_dessaz_idx"].shift(1)))
    d["d4_taxa_inv"] = d["taxa_investimento_4tri_pct"].diff(4)

    # Regressores em variações YoY (Δ4) — defasados em 1 trimestre (L1) para evitar endogeneidade contemporânea mecânica
    d["dln_pib_yoy"] = 100.0 * (np.log(d["pib_vol_dessaz_idx"]) - np.log(d["pib_vol_dessaz_idx"].shift(4)))
    d["dln_pib_qoq"] = 100.0 * (np.log(d["pib_vol_dessaz_idx"]) - np.log(d["pib_vol_dessaz_idx"].shift(1)))
    d["dln_g_real_yoy"] = 100.0 * (np.log(d["cons_gov_real"]) - np.log(d["cons_gov_real"].shift(4)))
    d["dln_x_real_yoy"] = 100.0 * (np.log(d["exp_real"]) - np.log(d["exp_real"].shift(4)))
    d["d4_gnd4"] = d["rtn_investimento_gnd4_4tri_pct_pib"].diff(4)

    d["dln_cred_livre_yoy"] = 100.0 * (np.log(d["cred_livre_real"]) - np.log(d["cred_livre_real"].shift(4)))
    d["dln_cred_dir_yoy"] = 100.0 * (np.log(d["cred_dir_real"]) - np.log(d["cred_dir_real"].shift(4)))
    d["d4_cred_livre_pp"] = d["credito_livre_fim_tri_pct_pib"].diff(4)
    d["d4_cred_dir_pp"] = d["credito_direcionado_fim_tri_pct_pib"].diff(4)
    d["d4_juro_real"] = d["juro_real_expost_12m_fim_tri_pct"].diff(4)
    d["d1_juro_real"] = d["juro_real_expost_12m_fim_tri_pct"].diff(1)
    d["d4_spread"] = d["spread_credito_media_tri_pp"].diff(4)

    # Fiscal (sinal positivo em nominal_conv = melhora fiscal / redução do déficit!)
    d["resultado_nominal_conv_12m"] = -d["nfsp_nominal_12m_fim_tri_pct_pib"]
    d["d4_primario"] = d["resultado_primario_conv_12m_fim_tri_pct_pib"].diff(4)
    d["d4_nominal"] = d["resultado_nominal_conv_12m"].diff(4)
    d["d4_juros_nom"] = d["nfsp_juros_12m_fim_tri_pct_pib"].diff(4)
    d["d4_dbgg"] = d["dbgg_fim_tri_pct_pib"].diff(4)
    d["d1_primario"] = d["resultado_primario_conv_12m_fim_tri_pct_pib"].diff(1)
    d["d1_nominal"] = d["resultado_nominal_conv_12m"].diff(1)
    d["d1_juros_nom"] = d["nfsp_juros_12m_fim_tri_pct_pib"].diff(1)
    d["d1_cred_livre_real"] = 100.0 * (np.log(d["cred_livre_real"]) - np.log(d["cred_livre_real"].shift(1)))
    d["d1_cred_dir_real"] = 100.0 * (np.log(d["cred_dir_real"]) - np.log(d["cred_dir_real"].shift(1)))

    # Restrição Externa / Hierarquia Monetária
    d["dln_tot_yoy"] = 100.0 * (np.log(d["termos_de_troca_media_tri"]) - np.log(d["termos_de_troca_media_tri"].shift(4)))
    d["dln_tot_qoq"] = 100.0 * (np.log(d["termos_de_troca_media_tri"]) - np.log(d["termos_de_troca_media_tri"].shift(1)))
    d["dln_reer_yoy"] = 100.0 * (np.log(d["cambio_efetivo_real_media_tri"]) - np.log(d["cambio_efetivo_real_media_tri"].shift(4)))
    d["dln_reer_qoq"] = 100.0 * (np.log(d["cambio_efetivo_real_media_tri"]) - np.log(d["cambio_efetivo_real_media_tri"].shift(1)))
    d["d4_us10y"] = d["us_treasury_10y_media_tri_pct"].diff(4)
    d["d4_fedfunds"] = d["fed_funds_media_tri_pct"].diff(4)
    d["d4_tc"] = d["transacoes_correntes_12m_fim_tri_pct_pib"].diff(4)
    d["d1_tc"] = d["transacoes_correntes_12m_fim_tri_pct_pib"].diff(1)

    # Criar versões defasadas em t-1 (L1) para todos os regressores
    reg_base_cols = [
        "dln_pib_yoy", "dln_pib_qoq", "dln_g_real_yoy", "dln_x_real_yoy", "d4_gnd4",
        "dln_cred_livre_yoy", "dln_cred_dir_yoy", "d4_cred_livre_pp", "d4_cred_dir_pp",
        "d4_juro_real", "d1_juro_real", "juro_real_expost_12m_fim_tri_pct", "d4_spread",
        "d4_primario", "d4_nominal", "d4_juros_nom", "d4_dbgg", "d1_primario", "d1_nominal", "d1_juros_nom",
        "d1_cred_livre_real", "d1_cred_dir_real",
        "dln_tot_yoy", "dln_tot_qoq", "dln_reer_yoy", "dln_reer_qoq",
        "d4_us10y", "d4_fedfunds", "d4_tc", "d1_tc",
    ]
    for c in reg_base_cols:
        d[f"{c}_L1"] = d[c].shift(1)

    # Testes ADF prévios (na amostra pós-2003Q1)
    d_post03 = d[d["ano"] >= 2003].copy()
    adf_vars = [
        ("dln_fbkf_yoy", "Δ4 ln FBKF real (YoY %)"),
        ("dln_fbkf_qoq", "Δ1 ln FBKF real (QoQ %)"),
        ("d4_taxa_inv", "Δ4 FBKF/PIB 4tri (p.p.)"),
        ("dln_pib_yoy", "Δ4 ln PIB real (YoY %)"),
        ("dln_g_real_yoy", "Δ4 ln Consumo Gov real (YoY %)"),
        ("d4_gnd4", "Δ4 Investimento Público GND 4 (p.p. PIB)"),
        ("dln_cred_livre_yoy", "Δ4 ln Crédito Livre real (YoY %)"),
        ("dln_cred_dir_yoy", "Δ4 ln Crédito Direcionado real (YoY %)"),
        ("d1_cred_livre_real", "Δ1 ln Crédito Livre real (QoQ %)"),
        ("d1_cred_dir_real", "Δ1 ln Crédito Direcionado real (QoQ %)"),
        ("d4_juro_real", "Δ4 Juro Real Ex-Post (p.p.)"),
        ("d4_spread", "Δ4 Spread Bancário (p.p.)"),
        ("d4_primario", "Δ4 Resultado Primário 12m (p.p. PIB)"),
        ("d4_nominal", "Δ4 Resultado Nominal 12m (p.p. PIB)"),
        ("d4_juros_nom", "Δ4 Juros Nominais NFSP 12m (p.p. PIB)"),
        ("d4_dbgg", "Δ4 DBGG (p.p. PIB)"),
        ("dln_tot_yoy", "Δ4 ln Termos de Troca (YoY %)"),
        ("dln_reer_yoy", "Δ4 ln Câmbio Efetivo Real (YoY %)"),
        ("d4_us10y", "Δ4 US Treasury 10Y (p.p.)"),
        ("d4_tc", "Δ4 Transações Correntes 12m (p.p. PIB)"),
    ]
    adf_table = []
    for col, desc in adf_vars:
        res_adf = adf_test_constant(d_post03[col])
        adf_table.append({"variavel": col, "descricao": desc, **res_adf})

    # Helper para rodar Horse Race completo (M1, M2, M3, M4, M5) em amostra harmonizada idêntica
    def run_horse_race(
        spec_name: str,
        y_col: str,
        blocks_spec: dict[str, list[str]],
        df_source: pd.DataFrame,
        max_lag_hac: int = 4,
    ) -> tuple[list[dict[str, Any]], dict[str, Any]]:
        all_x = []
        for cols in blocks_spec.values():
            all_x.extend(cols)
        sub = df_source[["trimestre", "ano", "tri", y_col] + all_x].dropna().reset_index(drop=True)
        n = len(sub)
        amostra_lbl = f"{sub['trimestre'].iloc[0]}–{sub['trimestre'].iloc[-1]} (T={n})"
        y = sub[y_col].values.astype(float)
        y_std = float(np.std(y, ddof=1))

        # Fit M1..M4 isolados e M5 completo
        models_out = {}
        csv_rows = []
        for m_code, x_cols in list(blocks_spec.items()) + [("M5_Abrangente_HorseRace", all_x)]:
            X = np.column_stack([np.ones(n), sub[x_cols].values.astype(float)])
            res = ols_hac(y, X, max_lag=max_lag_hac)
            models_out[m_code] = res

            # Linha de resumo do modelo
            for j, x_nm in enumerate(x_cols, start=1):
                x_std = float(np.std(sub[x_nm].values.astype(float), ddof=1))
                beta_std = float(res["beta"][j] * x_std / y_std) if y_std > 0 else np.nan
                # Identifica a qual bloco pertence a variável
                blk = next((b for b, clist in blocks_spec.items() if x_nm in clist), m_code)
                csv_rows.append({
                    "especificacao": spec_name,
                    "variavel_dep": y_col,
                    "amostra": amostra_lbl,
                    "T": n,
                    "modelo": m_code,
                    "bloco_variavel": blk,
                    "variavel": x_nm,
                    "coef": round(float(res["beta"][j]), 4),
                    "se_hac": round(float(res["se"][j]), 4),
                    "t_hac": round(float(res["t"][j]), 3),
                    "p_hac": round(float(res["p"][j]), 4),
                    "sig_5pct": bool(res["p"][j] < 0.05),
                    "sig_10pct": bool(res["p"][j] < 0.10),
                    "beta_padronizado": round(beta_std, 4),
                    "r2": round(res["r2"], 4),
                    "r2_adj": round(res["r2_adj"], 4),
                    "aic": round(res["aic"], 2),
                    "bic": round(res["bic"], 2),
                })

        # Shapley / LMG exato para os 4 blocos dentro de M5
        blk_arrays = {b: sub[cols].values.astype(float) for b, cols in blocks_spec.items()}
        shap = shapley_block_r2(y, blk_arrays)
        r2_m5 = models_out["M5_Abrangente_HorseRace"]["r2"]
        shap_share = {b: round(100.0 * v / r2_m5, 2) if r2_m5 > 0 else 0.0 for b, v in shap.items()}

        # Testes Wald HAC conjuntos por bloco dentro de M5
        wald_blocks = {}
        offset = 1
        for b, cols in blocks_spec.items():
            idx = list(range(offset, offset + len(cols)))
            wald_blocks[b] = wald_hac_block(models_out["M5_Abrangente_HorseRace"], idx)
            offset += len(cols)

        summary = {
            "especificacao": spec_name,
            "variavel_dep": y_col,
            "amostra": amostra_lbl,
            "T": int(n),
            "r2_por_modelo": {m: round(r["r2"], 4) for m, r in models_out.items()},
            "r2_adj_por_modelo": {m: round(r["r2_adj"], 4) for m, r in models_out.items()},
            "aic_por_modelo": {m: round(r["aic"], 2) for m, r in models_out.items()},
            "bic_por_modelo": {m: round(r["bic"], 2) for m, r in models_out.items()},
            "shapley_r2_absoluto": {b: round(v, 4) for b, v in shap.items()},
            "shapley_importancia_relativa_pct": shap_share,
            "wald_hac_blocos_em_M5": wald_blocks,
            "coefs_M5": [
                r for r in csv_rows if r["modelo"] == "M5_Abrangente_HorseRace"
            ],
        }
        return csv_rows, summary

    all_csv_rows = []
    summaries = {}

    # -------------------------------------------------------------------------
    # ESPECIFICAÇÃO A (PRINCIPAL — COMPLETA COM CRÉDITO + GND 4, 2009Q4–2026Q3)
    # -------------------------------------------------------------------------
    blocks_A = {
        "M1_Acelerador_Demanda": ["dln_pib_yoy_L1", "dln_g_real_yoy_L1", "d4_gnd4_L1"],
        "M2_Financiamento_Credito_Juros": ["dln_cred_livre_yoy_L1", "dln_cred_dir_yoy_L1", "d4_juro_real_L1"],
        "M3_Poupanca_Fiscal": ["d4_primario_L1", "d4_nominal_L1", "d4_dbgg_L1"],
        "M4_Restricao_Externa": ["dln_tot_yoy_L1", "dln_reer_yoy_L1", "d4_us10y_L1", "d4_tc_L1"],
    }
    rows_A, sum_A = run_horse_race("A_Principal_Credito_GND4_2009Q4_2026Q3", "dln_fbkf_yoy", blocks_A, d, max_lag_hac=4)
    all_csv_rows.extend(rows_A)
    summaries["A_Principal_Credito_GND4"] = sum_A

    # -------------------------------------------------------------------------
    # ESPECIFICAÇÃO B (COM SPREAD BANCÁRIO EXPLÍCITO, 2012Q2–2026Q3)
    # -------------------------------------------------------------------------
    blocks_B = {
        "M1_Acelerador_Demanda": ["dln_pib_yoy_L1", "dln_g_real_yoy_L1", "d4_gnd4_L1"],
        "M2_Financiamento_Credito_Juros": ["dln_cred_livre_yoy_L1", "dln_cred_dir_yoy_L1", "d4_juro_real_L1", "d4_spread_L1"],
        "M3_Poupanca_Fiscal": ["d4_primario_L1", "d4_nominal_L1", "d4_dbgg_L1"],
        "M4_Restricao_Externa": ["dln_tot_yoy_L1", "dln_reer_yoy_L1", "d4_us10y_L1", "d4_tc_L1"],
    }
    rows_B, sum_B = run_horse_race("B_Com_Spread_Bancario_2012Q2_2026Q3", "dln_fbkf_yoy", blocks_B, d, max_lag_hac=4)
    all_csv_rows.extend(rows_B)
    summaries["B_Com_Spread_Bancario"] = sum_B

    # -------------------------------------------------------------------------
    # ESPECIFICAÇÃO C (JANELA LONGA 2004Q1–2026Q3, SEM CORTAR 2003–2008)
    # -------------------------------------------------------------------------
    blocks_C = {
        "M1_Acelerador_Demanda": ["dln_pib_yoy_L1", "dln_g_real_yoy_L1", "dln_x_real_yoy_L1"],
        "M2_Financiamento_Credito_Juros": ["d4_juro_real_L1", "juro_real_expost_12m_fim_tri_pct_L1"],
        "M3_Poupanca_Fiscal": ["d4_primario_L1", "d4_nominal_L1"],
        "M4_Restricao_Externa": ["dln_tot_yoy_L1", "dln_reer_yoy_L1", "d4_us10y_L1", "d4_tc_L1"],
    }
    rows_C, sum_C = run_horse_race("C_Janela_Longa_2004Q1_2026Q3", "dln_fbkf_yoy", blocks_C, d, max_lag_hac=4)
    all_csv_rows.extend(rows_C)
    summaries["C_Janela_Longa_2004_2026"] = sum_C

    # -------------------------------------------------------------------------
    # ESPECIFICAÇÃO D (ROBUSTEZ: Δ4 TAXA DE INVESTIMENTO FBKF/PIB, 2009Q4–2026Q3)
    # -------------------------------------------------------------------------
    rows_D, sum_D = run_horse_race("D_Robustez_Delta_FBKF_PIB_2009Q4_2026Q3", "d4_taxa_inv", blocks_A, d, max_lag_hac=4)
    all_csv_rows.extend(rows_D)
    summaries["D_Robustez_Delta_FBKF_PIB"] = sum_D

    # -------------------------------------------------------------------------
    # ESPECIFICAÇÃO E (ROBUSTEZ SEM CHOQUE EXTREMO PANDEMIA 2020Q2–2021Q2)
    # -------------------------------------------------------------------------
    d_no_covid = d[~d["trimestre"].isin(["2020Q2", "2020Q3", "2020Q4", "2021Q1", "2021Q2"])].copy()
    rows_E, sum_E = run_horse_race("E_Robustez_Sem_Pandemia_2020Q2_2021Q2", "dln_fbkf_yoy", blocks_A, d_no_covid, max_lag_hac=4)
    all_csv_rows.extend(rows_E)
    summaries["E_Robustez_Sem_Pandemia"] = sum_E

    # -------------------------------------------------------------------------
    # ESPECIFICAÇÃO A2 (REPARAMETRIZAÇÃO EXATA DE M3: PRIMÁRIO + JUROS NOMINAIS)
    # -------------------------------------------------------------------------
    blocks_A2 = {
        "M1_Acelerador_Demanda": ["dln_pib_yoy_L1", "dln_g_real_yoy_L1", "d4_gnd4_L1"],
        "M2_Financiamento_Credito_Juros": ["dln_cred_livre_yoy_L1", "dln_cred_dir_yoy_L1", "d4_juro_real_L1"],
        "M3_Poupanca_Fiscal": ["d4_primario_L1", "d4_juros_nom_L1", "d4_dbgg_L1"],
        "M4_Restricao_Externa": ["dln_tot_yoy_L1", "dln_reer_yoy_L1", "d4_us10y_L1", "d4_tc_L1"],
    }
    rows_A2, sum_A2 = run_horse_race("A2_Reparametrizacao_Primario_vs_Juros_2010Q1_2026Q3", "dln_fbkf_yoy", blocks_A2, d, max_lag_hac=4)
    all_csv_rows.extend(rows_A2)
    summaries["A2_Reparametrizacao_Primario_vs_Juros"] = sum_A2

    # -------------------------------------------------------------------------
    # ESPECIFICAÇÃO F (ROBUSTEZ QoQ: Δ1 ln FBKF_vol_dessaz, LIVRE DE SOBREPOSIÇÃO YoY)
    # -------------------------------------------------------------------------
    d["d1_dbgg"] = d["dbgg_fim_tri_pct_pib"].diff(1)
    d["d1_us10y"] = d["us_treasury_10y_media_tri_pct"].diff(1)
    d["d1_gnd4"] = d["rtn_investimento_gnd4_4tri_pct_pib"].diff(1)
    for c in ["d1_dbgg", "d1_us10y", "d1_gnd4"]:
        d[f"{c}_L1"] = d[c].shift(1)

    blocks_F = {
        "M1_Acelerador_Demanda": ["dln_pib_qoq_L1", "d1_gnd4_L1"],
        "M2_Financiamento_Credito_Juros": ["d1_cred_livre_real_L1", "d1_cred_dir_real_L1", "d1_juro_real_L1"],
        "M3_Poupanca_Fiscal": ["d1_primario_L1", "d1_nominal_L1", "d1_dbgg_L1"],
        "M4_Restricao_Externa": ["dln_tot_qoq_L1", "dln_reer_qoq_L1", "d1_us10y_L1", "d1_tc_L1"],
    }
    rows_F, sum_F = run_horse_race("F_Robustez_QoQ_2009Q2_2026Q3", "dln_fbkf_qoq", blocks_F, d, max_lag_hac=3)
    all_csv_rows.extend(rows_F)
    summaries["F_Robustez_QoQ"] = sum_F

    df_b4 = pd.DataFrame(all_csv_rows)
    df_b4.to_csv(OUT_DIR / "bloco4_horse_race_fbkf_brasil.csv", index=False)

    return {
        "testes_adf_previos": adf_table,
        "especificacoes": summaries,
    }


# =============================================================================
# MAIN
# =============================================================================
def main() -> None:
    t0 = time.time()
    print("=" * 78)
    print("ESTUDO 09 — BALANÇOS SETORIAIS, MOEDA ENDÓGENA, RE-AUDITORIA GRANGER E FBKF")
    print("=" * 78)

    df_bra = pd.read_csv(PROCESSED / "painel_estudo06_brasil_poupanca_sm_1995_2026.csv")
    df_bcb = pd.read_csv(PROCESSED / "painel_bcb_anual_metas_1989_2026.csv")
    df_anual = pd.read_csv(PROCESSED / "painel_anual_expandido.csv")
    df_11 = pd.read_csv(PROCESSED / "painel_estudo06_produtividade_poupanca_11paises.csv")
    df_tri = pd.read_csv(PROCESSED / "painel_trimestral_expandido.csv")

    b1 = run_bloco1(df_bra, df_anual, df_tri)
    print(f"[OK] Bloco 1 (Godley): erro contábil máx = {b1['erro_contabil_max_abs']:.2e}")

    b2 = run_bloco2(df_bcb, df_anual, df_tri)
    im = b2["instabilidade_multiplicador_m4_base"]
    print(f"[OK] Bloco 2 (Moeda Endógena): M4/Base min={im['min_valor']}x ({im['min_ano']}) -> max={im['max_valor']}x ({im['max_ano']}), CV={im['cv_pct_2001_2025']}%")

    b3 = run_bloco3(df_11, df_bra, df_anual)
    print("[OK] Bloco 3 (Re-auditoria Granger 11 países + Brasil)")

    b4 = run_bloco4(df_tri)
    sA = b4["especificacoes"]["A_Principal_Credito_GND4"]
    print(f"[OK] Bloco 4 (Horse Race FBKF): R² adj M1..M5 = {sA['r2_adj_por_modelo']}")
    print(f"     Shapley % (A): {sA['shapley_importancia_relativa_pct']}")

    resultados = {
        "meta": {
            "estudo": "Estudo 09 — Pluralismo Teórico: Balanços Setoriais, Moeda Endógena, Re-auditoria Granger e Determinantes da FBKF",
            "seed": SEED,
            "tempo_execucao_s": round(time.time() - t0, 2),
            "arquivos_gerados": [
                "bloco1_balancos_setoriais_godley_brasil.csv",
                "bloco1_fases_godley_brasil.csv",
                "bloco2_moeda_endogena_brasil.csv",
                "bloco3_reauditoria_granger_11paises.csv",
                "bloco4_horse_race_fbkf_brasil.csv",
                "resultados_estudo09.json",
            ],
        },
        "bloco1_godley": b1,
        "bloco2_moeda_endogena": b2,
        "bloco3_reauditoria_granger": b3,
        "bloco4_horse_race_fbkf": b4,
    }

    with open(OUT_DIR / "resultados_estudo09.json", "w", encoding="utf-8") as f:
        json.dump(resultados, f, ensure_ascii=False, indent=2, default=str)

    print(f"\nConcluído em {time.time() - t0:.2f}s. Saídas salvas em: {OUT_DIR}")


if __name__ == "__main__":
    main()
