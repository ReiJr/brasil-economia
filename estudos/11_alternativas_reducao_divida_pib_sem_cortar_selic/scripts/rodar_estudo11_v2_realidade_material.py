#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Estudo 11 v2 — Realidade Material, Econometria Direta do Risco Fiscal e Teste Sem Viés das Alternativas
========================================================================================================
Script 100% offline, determinístico (SEED = 202512), em NumPy/Pandas/SciPy puro (sem statsmodels).

Motivação Científica:
  Auditoria da v1 identificou contaminação ortodoxa na lente EMP e na lente SFC (termos `cred_prim_cut`
  e `phi_d` derrubando/subindo diretamente a Selic curta) e ausência de alavancas estruturais materiais
  (A8: Arquitetura Monetária & Crédito Produtivo Direcionado; A9: Blindagem Externa Prudencial &
  Diversificação Exportadora). A v2 extrai diretamente dos dados reais (Brasil 2002–2026 e Painel
  16 Países 1995–2025) onde o risco fiscal existe e onde NÃO existe, recalibrando as simulações sob
  3 lentes verdadeiramente puras (EMP_PURA, HET_PURA, ORT_PURA) e comparando lado a lado v1 vs. v2.

Blocos implementados:
  Bloco E1 — Econometria Direta do Risco Fiscal:
             (1) Brasil Mensal (2002–2026, Newey-West HAC 12 lags: nível, Δ12m, robustez DLSP/FEDFUNDS
                 e Projeções Locais de Jordà h = 0, 3, 6, 12 meses);
             (2) Painel Internacional 16 Países (1995–2025, TWFE país+ano com erros clusterizados por
                 país e inferência conservadora t(G-1): Todos, Todos s/ TUR21, Emergentes, Avançados).
  Bloco E2 — Evidência Material das 4 Rotas Históricas Concretas (1995–2025):
             Cruzamento dos 18 episódios de queda de dívida (>=10 p.p.) com indicadores materiais
             (PIB, primário, juro real implícito, inflação, FBKF, indústria, desemprego, poupança, REER)
             consolidados nas Rotas A, B, C, D e Casos Especiais/Outliers.
  Bloco E3 — Simulação Descontaminada (2027–2036, 10.000 MC sob Fed Alto US10Y = 4,75%):
             10 cenários (C0, A1, A2, A3_ARIT, A7, A8, A9, P_ORT, P_HET_MAT, P_CONV_V2) × 3 lentes
             puras (EMP_PURA, HET_PURA, ORT_PURA), fechamento contábil exato (< 1e-12) e decomposição
             transparente v1 vs. v2 (aritmética real vs. viés de "superávit derruba Selic").

Saídas em estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/:
  1. v2_blocoE1_econometria_risco_fiscal_real.csv
  2. v2_blocoE2_rotas_materiais_historicas.csv
  3. v2_blocoE3_simulacao_sem_vies_v1_vs_v2.csv
  4. resultados_estudo11_v2.json
"""

from __future__ import annotations

import json
import platform
import time
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from scipy import stats

SEED = 202512
N_MC = 10_000

ROOT = Path(__file__).resolve().parents[3]
PROCESSED = ROOT / "dados" / "processed"
RAW = ROOT / "dados" / "raw"
EST_DIR = Path(__file__).resolve().parents[1]
OUT_DIR = EST_DIR / "resultados"
OUT_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# UTILITÁRIOS ECONOMÉTRICOS PUROS (NUMPY / SCIPY)
# =============================================================================
def sig_stars(p: float) -> str:
    if np.isnan(p):
        return ""
    if p < 0.01:
        return "***"
    if p < 0.05:
        return "**"
    if p < 0.10:
        return "*"
    return "ns"


def ols_newey_west(
    y: np.ndarray,
    X: np.ndarray,
    col_names: list[str],
    maxlags: int = 12,
) -> dict[str, Any]:
    """OLS com matriz de covariância Newey-West HAC (kernel de Bartlett + correção T/(T-k))."""
    y = np.asarray(y, dtype=np.float64)
    X = np.asarray(X, dtype=np.float64)
    n, k = X.shape
    XtX_inv = np.linalg.pinv(X.T @ X)
    beta = XtX_inv @ (X.T @ y)
    e = y - X @ beta

    Xe = X * e[:, None]
    S = Xe.T @ Xe
    L = min(maxlags, max(1, n - 2))
    for lag in range(1, L + 1):
        w = 1.0 - lag / (L + 1.0)
        G_lag = Xe[lag:].T @ Xe[:-lag]
        S = S + w * (G_lag + G_lag.T)

    V = (n / max(1, n - k)) * (XtX_inv @ S @ XtX_inv)
    se = np.sqrt(np.maximum(np.diag(V), 1e-18))
    tstat = beta / se
    pval = 2.0 * stats.t.sf(np.abs(tstat), df=max(1, n - k))

    ss_res = float(np.sum(e ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else np.nan
    r2_adj = 1.0 - (1.0 - r2) * (n - 1) / max(1, n - k) if not np.isnan(r2) else np.nan

    params = {}
    for i, nm in enumerate(col_names):
        params[nm] = {
            "beta": float(beta[i]),
            "se": float(se[i]),
            "t": float(tstat[i]),
            "p": float(pval[i]),
            "sig": sig_stars(float(pval[i])),
        }
    return {"n": int(n), "k": int(k), "r2": float(r2), "r2_adj": float(r2_adj), "params": params}


def twfe_cluster_pais(
    df: pd.DataFrame,
    ycol: str,
    xcols: list[str],
    entity_col: str = "pais_iso3",
    time_col: str = "ano",
) -> dict[str, Any]:
    """
    Two-Way Fixed Effects (efeitos fixos de país + ano) com erros-padrão clusterizados por país
    (CR1: G/(G-1) * (N-1)/(N-K)) e p-valores conservadores via distribuição t(G-1) (Cameron-Miller).
    """
    d = df[[entity_col, time_col, ycol] + xcols].dropna().copy().reset_index(drop=True)
    y = d[ycol].values.astype(np.float64)
    X_reg = d[xcols].values.astype(np.float64)
    ent_dum = pd.get_dummies(d[entity_col], drop_first=True, dtype=np.float64).values
    time_dum = pd.get_dummies(d[time_col], drop_first=True, dtype=np.float64).values
    const = np.ones((len(d), 1), dtype=np.float64)

    X = np.column_stack([const, X_reg, ent_dum, time_dum])
    n, k = X.shape
    XtX_inv = np.linalg.pinv(X.T @ X)
    beta = XtX_inv @ (X.T @ y)
    e = y - X @ beta

    groups = d[entity_col].values
    uniq_g = np.unique(groups)
    G = len(uniq_g)
    M = np.zeros((k, k), dtype=np.float64)
    for g in uniq_g:
        mask = groups == g
        ug = X[mask].T @ e[mask]
        M += np.outer(ug, ug)

    dof_corr = (G / max(1.0, G - 1.0)) * ((n - 1.0) / max(1.0, n - k))
    V = dof_corr * (XtX_inv @ M @ XtX_inv)
    se = np.sqrt(np.maximum(np.diag(V), 1e-18))
    tstat = beta / se
    pval = 2.0 * stats.t.sf(np.abs(tstat), df=max(1, G - 1))

    ss_res = float(np.sum(e ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2_total = 1.0 - ss_res / ss_tot if ss_tot > 0 else np.nan

    X_fe = np.column_stack([const, ent_dum, time_dum])
    b_fe = np.linalg.pinv(X_fe.T @ X_fe) @ (X_fe.T @ y)
    e_fe = y - X_fe @ b_fe
    ss_fe = float(np.sum(e_fe ** 2))
    r2_within = 1.0 - ss_res / ss_fe if ss_fe > 0 else np.nan

    params = {}
    for i, nm in enumerate(xcols):
        idx_c = 1 + i
        params[nm] = {
            "beta": float(beta[idx_c]),
            "se": float(se[idx_c]),
            "t": float(tstat[idx_c]),
            "p": float(pval[idx_c]),
            "sig": sig_stars(float(pval[idx_c])),
        }
    return {
        "n": int(n),
        "G": int(G),
        "k": int(k),
        "r2": float(r2_total),
        "r2_within": float(r2_within),
        "ano_min": int(d[time_col].min()),
        "ano_max": int(d[time_col].max()),
        "params": params,
    }


def _load_sgs_monthly(path: Path, colname: str) -> pd.DataFrame:
    data = json.loads(path.read_text(encoding="utf-8"))
    df = pd.DataFrame(data)
    dt = pd.to_datetime(df["data"], format="%d/%m/%Y")
    df["ano_mes"] = dt.dt.strftime("%Y-%m")
    df[colname] = pd.to_numeric(df["valor"], errors="coerce")
    return df.groupby("ano_mes", as_index=False)[colname].last()


# =============================================================================
# BLOCO E1 — ECONOMETRIA DIRETA DO RISCO FISCAL (BRASIL MENSAL + 16 PAÍSES TWFE)
# =============================================================================
def run_blocoE1_econometria() -> dict[str, Any]:
    t0 = time.perf_counter()

    # -------------------------------------------------------------------------
    # E1.1 — Painel Mensal Brasil (2002–2026)
    # -------------------------------------------------------------------------
    df_ex = pd.read_csv(PROCESSED / "painel_brasil_juro_real_exante_mensal.csv")
    df_bcb = pd.read_csv(PROCESSED / "painel_bcb_mensal_1989_2026.csv")
    df_anual = pd.read_csv(PROCESSED / "painel_anual_expandido.csv")

    prim_m = _load_sgs_monthly(RAW / "fase2" / "bcb_sgs_5793_nfsp_primario_12m_pct_pib.json", "nfsp_prim_12m")
    # Convenção NFSP: negativo = superávit -> inverter para convenção fiscal (positivo = superávit)
    prim_m["primario_12m_pct_pib"] = -prim_m["nfsp_prim_12m"]
    dlsp_m = _load_sgs_monthly(RAW / "fase2" / "bcb_sgs_4513_dlsp_pct_pib.json", "dlsp_pct_pib")

    ff = pd.read_csv(RAW / "fase2" / "fred_FEDFUNDS_fed_funds_rate.csv")
    ff["ano_mes"] = pd.to_datetime(ff["observation_date"]).dt.strftime("%Y-%m")
    ff["fedfunds_pct"] = pd.to_numeric(ff["FEDFUNDS"], errors="coerce")
    ff_m = ff.groupby("ano_mes", as_index=False)["fedfunds_pct"].mean()

    dgs = pd.read_csv(RAW / "fase2" / "fred_DGS10_us_treasury_10y.csv")
    dgs["ano_mes"] = pd.to_datetime(dgs["observation_date"]).dt.strftime("%Y-%m")
    dgs["us10y_pct"] = pd.to_numeric(dgs["DGS10"], errors="coerce")
    dgs_m = dgs.groupby("ano_mes", as_index=False)["us10y_pct"].mean()

    embi_raw = json.loads((RAW / "fase2" / "ipeadata_JPM366_EMBI366_embi_risco_brasil.json").read_text(encoding="utf-8"))["value"]
    embi_df = pd.DataFrame(embi_raw)
    embi_df["ano_mes"] = pd.to_datetime(embi_df["VALDATA"].str.slice(0, 10)).dt.strftime("%Y-%m")
    embi_df["embi_bps"] = pd.to_numeric(embi_df["VALVALOR"], errors="coerce")
    embi_m = embi_df.groupby("ano_mes", as_index=False)["embi_bps"].mean()

    m = df_ex[
        [
            "ano_mes",
            "juro_real_exante_swap_focus_pct",
            "juro_real_exante_selic_focus_pct",
            "juro_real_expost_12m_bcb_pct",
            "ipca_12m_realizado_pct",
            "dbgg_pct_pib",
        ]
    ].merge(
        df_bcb[
            [
                "ano_mes",
                "cambio_usd_brl_media",
                "cambio_efetivo_real_idx",
                "selic_meta_media_pct",
                "focus_ipca_12m_mediana_pct",
                "dbgg_pct_pib",
            ]
        ].rename(columns={"dbgg_pct_pib": "dbgg_bcb"}),
        on="ano_mes",
        how="outer",
    )
    m["dbgg_pct_pib"] = m["dbgg_pct_pib"].fillna(m["dbgg_bcb"])
    for extra in [prim_m[["ano_mes", "primario_12m_pct_pib"]], dlsp_m, ff_m, dgs_m, embi_m]:
        m = m.merge(extra, on="ano_mes", how="left")

    m = m.sort_values("ano_mes").reset_index(drop=True)
    m["ano"] = m["ano_mes"].str.slice(0, 4).astype(int)
    m = m[(m["ano"] >= 2002) & (m["ano"] <= 2026)].copy().reset_index(drop=True)

    # Validação automática de sinal do primário vs painel_anual_expandido
    for ano_chk in (2003, 2015, 2023):
        v_mensal = float(m.loc[m["ano_mes"] == f"{ano_chk}-12", "primario_12m_pct_pib"].iloc[0])
        v_anual = float(df_anual.loc[df_anual["ano"] == ano_chk, "resultado_primario_conv_dez_pct_pib"].iloc[0])
        assert abs(v_mensal - v_anual) < 1e-6, f"Divergência de sinal primário em {ano_chk}: {v_mensal} vs {v_anual}"

    # Transformações padronizadas
    m["log_usd_100"] = np.log(m["cambio_usd_brl_media"]) * 100.0
    m["log_reer_100"] = np.log(m["cambio_efetivo_real_idx"]) * 100.0
    m["embi_pp"] = m["embi_bps"] / 100.0  # 100 bps = 1,00 p.p.

    diff_cols = [
        "juro_real_exante_swap_focus_pct",
        "juro_real_exante_selic_focus_pct",
        "embi_pp",
        "log_usd_100",
        "log_reer_100",
        "ipca_12m_realizado_pct",
        "primario_12m_pct_pib",
        "dbgg_pct_pib",
        "dlsp_pct_pib",
        "us10y_pct",
        "fedfunds_pct",
    ]
    for c in diff_cols:
        m[f"d12_{c}"] = m[c] - m[c].shift(12)
        m[f"d1_{c}"] = m[c] - m[c].shift(1)

    rows_e1: list[dict[str, Any]] = []

    def add_rows_from_reg(
        amostra: str,
        modelo: str,
        especificacao: str,
        horizonte: str,
        y_label: str,
        res: dict[str, Any],
        vars_report: list[tuple[str, str]],
        periodo: str,
        g_paises: int = 1,
    ) -> None:
        for var_col, var_label in vars_report:
            if var_col not in res["params"]:
                continue
            p_info = res["params"][var_col]
            rows_e1.append(
                {
                    "amostra": amostra,
                    "modelo": modelo,
                    "especificacao": especificacao,
                    "horizonte": horizonte,
                    "variavel_dependente": y_label,
                    "regressor_chave": var_label,
                    "beta": round(p_info["beta"], 4),
                    "se": round(p_info["se"], 4),
                    "t_stat": round(p_info["t"], 3),
                    "p_valor": round(p_info["p"], 4),
                    "sig": p_info["sig"],
                    "N": res["n"],
                    "G_paises": g_paises,
                    "R2": round(res["r2"], 4),
                    "R2_within": round(res.get("r2_within", np.nan), 4) if not np.isnan(res.get("r2_within", np.nan)) else np.nan,
                    "periodo": periodo,
                }
            )

    # (A) Regressões Brasil Mensal em Nível e Δ12m (DBGG + Primário 12m + US10Y + IPCA + Câmbio)
    br_specs = [
        ("Nivel_DBGG_US10Y", "Juro Real Curto Ex-Ante (Swap 360d - Focus)", "juro_real_exante_swap_focus_pct",
         ["primario_12m_pct_pib", "dbgg_pct_pib", "us10y_pct", "ipca_12m_realizado_pct", "d12_log_usd_100"]),
        ("Nivel_DBGG_US10Y", "Juro Real Curto Ex-Ante (Selic - Focus)", "juro_real_exante_selic_focus_pct",
         ["primario_12m_pct_pib", "dbgg_pct_pib", "us10y_pct", "ipca_12m_realizado_pct", "d12_log_usd_100"]),
        ("Nivel_DBGG_US10Y", "Risco-País (EMBI+ Brasil, p.p.)", "embi_pp",
         ["primario_12m_pct_pib", "dbgg_pct_pib", "us10y_pct", "ipca_12m_realizado_pct", "d12_log_usd_100"]),
        ("Nivel_DBGG_US10Y", "Câmbio Nominal (100*ln USD/BRL)", "log_usd_100",
         ["primario_12m_pct_pib", "dbgg_pct_pib", "us10y_pct", "ipca_12m_realizado_pct"]),
        ("Nivel_DBGG_US10Y", "Câmbio Efetivo Real (100*ln REER)", "log_reer_100",
         ["primario_12m_pct_pib", "dbgg_pct_pib", "us10y_pct", "ipca_12m_realizado_pct"]),
        ("Nivel_DBGG_US10Y", "Inflação (IPCA 12m)", "ipca_12m_realizado_pct",
         ["primario_12m_pct_pib", "dbgg_pct_pib", "us10y_pct", "d12_log_usd_100"]),
        # Primeiras diferenças 12 meses (remove tendência/raiz unitária)
        ("Delta12m_DBGG_US10Y", "Δ12m Juro Real Curto (Swap 360d - Focus)", "d12_juro_real_exante_swap_focus_pct",
         ["d12_primario_12m_pct_pib", "d12_dbgg_pct_pib", "d12_us10y_pct", "d12_ipca_12m_realizado_pct", "d12_log_usd_100"]),
        ("Delta12m_DBGG_US10Y", "Δ12m Juro Real Curto (Selic - Focus)", "d12_juro_real_exante_selic_focus_pct",
         ["d12_primario_12m_pct_pib", "d12_dbgg_pct_pib", "d12_us10y_pct", "d12_ipca_12m_realizado_pct", "d12_log_usd_100"]),
        ("Delta12m_DBGG_US10Y", "Δ12m Risco-País (EMBI+ Brasil, p.p.)", "d12_embi_pp",
         ["d12_primario_12m_pct_pib", "d12_dbgg_pct_pib", "d12_us10y_pct", "d12_ipca_12m_realizado_pct", "d12_log_usd_100"]),
        ("Delta12m_DBGG_US10Y", "Δ12m Câmbio Nominal (USD/BRL %)", "d12_log_usd_100",
         ["d12_primario_12m_pct_pib", "d12_dbgg_pct_pib", "d12_us10y_pct", "d12_ipca_12m_realizado_pct"]),
        ("Delta12m_DBGG_US10Y", "Δ12m Inflação (IPCA 12m)", "d12_ipca_12m_realizado_pct",
         ["d12_primario_12m_pct_pib", "d12_dbgg_pct_pib", "d12_us10y_pct", "d12_log_usd_100"]),
        # Robustez amostra completa 2002–2026 com DLSP e FEDFUNDS
        ("Robustez_2002_2026_DLSP_FED", "Juro Real Curto (Swap 360d - Focus)", "juro_real_exante_swap_focus_pct",
         ["primario_12m_pct_pib", "dlsp_pct_pib", "fedfunds_pct", "ipca_12m_realizado_pct", "d12_log_usd_100"]),
        ("Robustez_2002_2026_DLSP_FED", "Risco-País (EMBI+ Brasil, p.p.)", "embi_pp",
         ["primario_12m_pct_pib", "dlsp_pct_pib", "fedfunds_pct", "ipca_12m_realizado_pct", "d12_log_usd_100"]),
        ("Robustez_2002_2026_DLSP_FED", "Δ12m Juro Real Curto (Swap 360d - Focus)", "d12_juro_real_exante_swap_focus_pct",
         ["d12_primario_12m_pct_pib", "d12_dlsp_pct_pib", "d12_fedfunds_pct", "d12_ipca_12m_realizado_pct", "d12_log_usd_100"]),
    ]

    br_res_cache: dict[str, dict[str, Any]] = {}
    for spec_name, y_label, ycol, xcols in br_specs:
        d = m[["ano_mes", ycol] + xcols].dropna().reset_index(drop=True)
        X = np.column_stack([np.ones(len(d)), d[xcols].values])
        res = ols_newey_west(d[ycol].values, X, ["const"] + xcols, maxlags=12)
        per = f"{d['ano_mes'].iloc[0]} a {d['ano_mes'].iloc[-1]}"
        vars_map = [
            (xcols[0], "Primario_12m (% PIB)" if "d12_" not in xcols[0] else "Delta12m_Primario (% PIB)"),
            (xcols[1], "DBGG (% PIB)" if "dbgg" in xcols[1] else "DLSP (% PIB)"),
            (xcols[2], "US10Y (%)" if "us10y" in xcols[2] else "FEDFUNDS (%)"),
        ]
        add_rows_from_reg("Brasil_Mensal", "OLS_HAC_NW12", spec_name, "contemporaneo", y_label, res, vars_map, per, 1)
        br_res_cache[f"{spec_name}__{ycol}"] = res

    # (B) Projeções Locais de Jordà (h = 0, 3, 6, 12 meses) — Brasil Mensal
    lp_targets = [
        ("juro_real_exante_swap_focus_pct", "Juro Real Curto (Swap 360d - Focus)"),
        ("juro_real_exante_selic_focus_pct", "Juro Real Curto (Selic - Focus)"),
        ("embi_pp", "Risco-País (EMBI+ Brasil, p.p.)"),
        ("log_usd_100", "Câmbio Nominal (USD/BRL %)"),
        ("ipca_12m_realizado_pct", "Inflação (IPCA 12m)"),
    ]
    lp_cache: dict[str, dict[str, Any]] = {}
    for ycol, y_label in lp_targets:
        for h in (0, 3, 6, 12):
            df_lp = m.copy()
            df_lp["y_cum_diff"] = df_lp[ycol].shift(-h) - df_lp[ycol].shift(1)
            df_lp["y_lag1"] = df_lp[ycol].diff(1).shift(1)
            df_lp["p_lag1"] = df_lp["d1_primario_12m_pct_pib"].shift(1)
            df_lp["d_lag1"] = df_lp["d1_dbgg_pct_pib"].shift(1)
            if ycol == "log_usd_100":
                xcols = ["d1_primario_12m_pct_pib", "d1_dbgg_pct_pib", "d1_us10y_pct", "d1_ipca_12m_realizado_pct", "y_lag1", "p_lag1", "d_lag1"]
            elif ycol == "ipca_12m_realizado_pct":
                xcols = ["d1_primario_12m_pct_pib", "d1_dbgg_pct_pib", "d1_us10y_pct", "d1_log_usd_100", "y_lag1", "p_lag1", "d_lag1"]
            else:
                xcols = ["d1_primario_12m_pct_pib", "d1_dbgg_pct_pib", "d1_us10y_pct", "d1_ipca_12m_realizado_pct", "d1_log_usd_100", "y_lag1", "p_lag1", "d_lag1"]
            d = df_lp[["ano_mes", "y_cum_diff"] + xcols].dropna().reset_index(drop=True)
            X = np.column_stack([np.ones(len(d)), d[xcols].values])
            res = ols_newey_west(d["y_cum_diff"].values, X, ["const"] + xcols, maxlags=max(4, h + 2))
            per = f"{d['ano_mes'].iloc[0]} a {d['ano_mes'].iloc[-1]}"
            add_rows_from_reg(
                "Brasil_Mensal",
                "Jorda_LP_HAC",
                "Choque_d1m_Primario_DBGG",
                f"h={h}m",
                y_label,
                res,
                [
                    ("d1_primario_12m_pct_pib", "Choque +1 p.p. Primario (d1m)"),
                    ("d1_dbgg_pct_pib", "Choque +1 p.p. DBGG (d1m)"),
                ],
                per,
                1,
            )
            lp_cache[f"{ycol}_h{h}"] = res

    # -------------------------------------------------------------------------
    # E1.2 — Painel Internacional 16 Países (1995–2025, TWFE país+ano, cluster país)
    # -------------------------------------------------------------------------
    df16 = pd.read_csv(PROCESSED / "painel_fiscal_vs_juros_16paises.csv")
    df16 = df16[(df16["ano"] >= 1995) & (df16["ano"] <= 2025)].copy()
    df16 = df16.sort_values(["pais_iso3", "ano"]).reset_index(drop=True)
    df16["d_reer_pct"] = df16.groupby("pais_iso3")["reer_wdi_idx"].pct_change() * 100.0

    grupos_twfe = [
        ("Internacional_16p_Todos", df16),
        ("Internacional_16p_SemTUR21", df16[df16["flag_outlier_tur_2021_2024"] == 0]),
        ("Internacional_Emergentes_SemTUR21", df16[(df16["grupo"] == "Emergente") & (df16["flag_outlier_tur_2021_2024"] == 0)]),
        ("Internacional_Avancados", df16[df16["grupo"] == "Avançado"]),
    ]
    y_twfe = [
        ("juro_politica_real_imf_pct", "Taxa Básica Real Curto Prazo (%)"),
        ("juro_10y_real_imf_pct", "Título Soberano Longo 10Y Real (%)"),
        ("spread_10y_politica_pp", "Inclinação Curva (10Y - Política, p.p.)"),
        ("d_reer_pct", "Variação Câmbio Real Efetivo (REER %)"),
    ]
    x_twfe = [
        "resultado_primario_imf_pct_pib",
        "divida_bruta_imf_pct_pib",
        "inflacao_cpi_imf_pct",
        "pib_real_var_imf_pct",
    ]

    twfe_cache: dict[str, dict[str, Any]] = {}
    for g_label, sub in grupos_twfe:
        for ycol, y_label in y_twfe:
            res = twfe_cluster_pais(sub, ycol, x_twfe)
            per = f"{res['ano_min']}-{res['ano_max']}"
            add_rows_from_reg(
                g_label,
                "TWFE_Pais_Ano_ClusterPais",
                "Primario_Divida_CPI_g_FEpais_FEano",
                "anual",
                y_label,
                res,
                [
                    ("resultado_primario_imf_pct_pib", "Primario (% PIB)"),
                    ("divida_bruta_imf_pct_pib", "Divida_Bruta (% PIB)"),
                ],
                per,
                res["G"],
            )
            twfe_cache[f"{g_label}__{ycol}"] = res

    df_e1 = pd.DataFrame(rows_e1)
    df_e1.to_csv(OUT_DIR / "v2_blocoE1_econometria_risco_fiscal_real.csv", index=False)

    # -------------------------------------------------------------------------
    # Extração Programática dos Parâmetros Empíricos para a Lente EMP_PURA (Bloco E3)
    # Regra estrita sem viés: só entra na Selic curta se p < 0.10 com sinal econômico esperado;
    # caso contrário = ZERO! Entra onde os dados provam que existe (10Y / EMBI / REER emergentes).
    # -------------------------------------------------------------------------
    br_swap_lvl = br_res_cache["Nivel_DBGG_US10Y__juro_real_exante_swap_focus_pct"]["params"]
    br_embi_lvl = br_res_cache["Nivel_DBGG_US10Y__embi_pp"]["params"]
    twfe_em_pol = twfe_cache["Internacional_Emergentes_SemTUR21__juro_politica_real_imf_pct"]["params"]
    twfe_all_10y = twfe_cache["Internacional_16p_SemTUR21__juro_10y_real_imf_pct"]["params"]
    twfe_em_10y = twfe_cache["Internacional_Emergentes_SemTUR21__juro_10y_real_imf_pct"]["params"]
    twfe_em_reer = twfe_cache["Internacional_Emergentes_SemTUR21__d_reer_pct"]["params"]

    # Canal Selic curta: Primário -> r_curto (esperado < 0) e Dívida -> r_curto (esperado > 0)
    cred_prim_selic_emp = (
        abs(br_swap_lvl["primario_12m_pct_pib"]["beta"])
        if (br_swap_lvl["primario_12m_pct_pib"]["beta"] < 0 and br_swap_lvl["primario_12m_pct_pib"]["p"] < 0.10)
        else 0.0
    )
    phi_d_selic_emp = (
        twfe_em_pol["divida_bruta_imf_pct_pib"]["beta"]
        if (twfe_em_pol["divida_bruta_imf_pct_pib"]["beta"] > 0 and twfe_em_pol["divida_bruta_imf_pct_pib"]["p"] < 0.10)
        else 0.0
    )
    # Canal Curva Longa 10Y / EMBI+: significativamente positivo em ambas as bases independentes!
    beta_div_10y_global = twfe_all_10y["divida_bruta_imf_pct_pib"]["beta"]   # +0.0231 (p=0.001)
    beta_dbgg_embi_br = br_embi_lvl["dbgg_pct_pib"]["beta"]                 # +0.0258 (p=0.012)
    beta_div_10y_em_ponto = twfe_em_10y["divida_bruta_imf_pct_pib"]["beta"] # +0.0629 (G=4, p=0.149)
    phi_d_long_emp = round(0.5 * (beta_div_10y_global + beta_dbgg_embi_br), 4)  # ~0.0245 p.p./1pp dívida
    # Convexidade na curva longa acima de 105% DBGG calibrada pelo ponto estimado de emergentes
    convex_long_105_emp = round(max(0.0, 0.5 * (beta_div_10y_em_ponto - phi_d_long_emp)), 4)

    # Canal Câmbio Real em Emergentes: Dívida -> REER (queda REER = depreciação real)
    beta_div_reer_em = twfe_em_reer["divida_bruta_imf_pct_pib"]["beta"]     # -0.2001 (p=0.002)
    sens_fx_div_emp = round(abs(beta_div_reer_em), 4) if (beta_div_reer_em < 0 and twfe_em_reer["divida_bruta_imf_pct_pib"]["p"] < 0.10) else 0.0

    emp_params_extraidos = {
        "cred_prim_cut_selic": cred_prim_selic_emp,
        "phi_d_selic": phi_d_selic_emp,
        "phi_d_long": phi_d_long_emp,
        "convex_long_105": convex_long_105_emp,
        "sens_fx_div_em_pct_por_pp": sens_fx_div_emp,
        "evidencia_origem": {
            "br_swap_prim_beta": round(br_swap_lvl["primario_12m_pct_pib"]["beta"], 4),
            "br_swap_prim_p": round(br_swap_lvl["primario_12m_pct_pib"]["p"], 4),
            "br_swap_dbgg_beta": round(br_swap_lvl["dbgg_pct_pib"]["beta"], 4),
            "br_swap_dbgg_p": round(br_swap_lvl["dbgg_pct_pib"]["p"], 4),
            "br_swap_us10y_beta": round(br_swap_lvl["us10y_pct"]["beta"], 4),
            "br_swap_us10y_p": round(br_swap_lvl["us10y_pct"]["p"], 4),
            "br_embi_dbgg_beta": round(beta_dbgg_embi_br, 4),
            "br_embi_dbgg_p": round(br_embi_lvl["dbgg_pct_pib"]["p"], 4),
            "twfe_em_pol_prim_beta": round(twfe_em_pol["resultado_primario_imf_pct_pib"]["beta"], 4),
            "twfe_em_pol_prim_p": round(twfe_em_pol["resultado_primario_imf_pct_pib"]["p"], 4),
            "twfe_em_pol_div_beta": round(twfe_em_pol["divida_bruta_imf_pct_pib"]["beta"], 4),
            "twfe_em_pol_div_p": round(twfe_em_pol["divida_bruta_imf_pct_pib"]["p"], 4),
            "twfe_all_10y_div_beta": round(beta_div_10y_global, 4),
            "twfe_all_10y_div_p": round(twfe_all_10y["divida_bruta_imf_pct_pib"]["p"], 4),
            "twfe_em_10y_div_beta": round(beta_div_10y_em_ponto, 4),
            "twfe_em_10y_div_p": round(twfe_em_10y["divida_bruta_imf_pct_pib"]["p"], 4),
            "twfe_em_reer_div_beta": round(beta_div_reer_em, 4),
            "twfe_em_reer_div_p": round(twfe_em_reer["divida_bruta_imf_pct_pib"]["p"], 4),
        },
    }

    t1 = time.perf_counter()
    return {
        "tempo_ms": round((t1 - t0) * 1000.0, 2),
        "n_linhas_tabela_e1": int(len(df_e1)),
        "emp_pura_calibracao_econometrica": emp_params_extraidos,
        "tabela_e1": rows_e1,
    }


# =============================================================================
# BLOCO E2 — EVIDÊNCIA MATERIAL DAS 4 ROTAS HISTÓRICAS CONCRETAS (1995–2025)
# =============================================================================
def run_blocoE2_rotas_materiais() -> dict[str, Any]:
    t0 = time.perf_counter()

    ep = pd.read_csv(OUT_DIR / "bloco1_episodios_desalavancagem_internacional.csv")
    df_aus = pd.read_csv(PROCESSED / "painel_austeridade_internacional.csv")
    df16 = pd.read_csv(PROCESSED / "painel_fiscal_vs_juros_16paises.csv")
    df_e6 = pd.read_csv(PROCESSED / "painel_estudo06_produtividade_poupanca_11paises.csv")
    df_fgv = pd.read_csv(PROCESSED / "painel_fgv_investimento_publico_1947_2025.csv")

    # Mapeamento das 4 Rotas Materiais Concretas + Casos Especiais/Outliers
    rota_map = {
        "SWE": "Rota A — Ajuste Fiscal + Exportação/Câmbio",
        "CAN": "Rota A — Ajuste Fiscal + Exportação/Câmbio",
        "DEU": "Rota A — Ajuste Fiscal + Exportação/Câmbio",
        "LVA": "Rota A — Ajuste Fiscal + Exportação/Câmbio",
        "IND": "Rota B — Crescimento Produtivo/Industrial Forte (Primário Moderado/Déficit)",
        "IDN": "Rota B — Crescimento Produtivo/Industrial Forte (Primário Moderado/Déficit)",
        "POL": "Rota B — Crescimento Produtivo/Industrial Forte (Primário Moderado/Déficit)",
        "TUR": "Rota B — Crescimento Produtivo/Industrial Forte (Primário Moderado/Déficit)",
        "COL": "Rota B — Crescimento Produtivo/Industrial Forte (Primário Moderado/Déficit)",
        "ZAF": "Rota B — Crescimento Produtivo/Industrial Forte (Primário Moderado/Déficit)",
        "CHL": "Rota B — Crescimento Produtivo/Industrial Forte (Primário Moderado/Déficit)",
        "BRA": "Rota C — Superávit Pesado com Juro Real Extremo (Brasil 2002–2013)",
        "ITA": "Rota D — Pós-COVID / Inflação sobre Dívida Prefixada Longa",
        "PRT": "Rota D — Pós-COVID / Inflação sobre Dívida Prefixada Longa",
        "GRC": "Rota D — Pós-COVID / Inflação sobre Dívida Prefixada Longa",
        "JPN": "Rota D — Pós-COVID / Inflação sobre Dívida Prefixada Longa",
        "ARG": "Casos Especiais / Outliers (Reestruturação ARG / Multinacionais IRL)",
        "IRL": "Casos Especiais / Outliers (Reestruturação ARG / Multinacionais IRL)",
    }

    # Consolidar base auxiliar de indicadores materiais por (pais_iso3, ano)
    aux_aus = df_aus[
        ["pais_iso3", "ano", "fbkf_pct_pib", "industria_transf_pct_pib", "desemprego_cons_pct", "exportacoes_pct_pib", "reer_idx"]
    ].rename(
        columns={
            "fbkf_pct_pib": "fbkf_aus",
            "industria_transf_pct_pib": "ind_aus",
            "desemprego_cons_pct": "desemp_aus",
            "exportacoes_pct_pib": "exp_aus",
            "reer_idx": "reer_aus",
        }
    )
    aux_e6 = df_e6[
        ["pais_iso3", "ano", "wdi_fbkf_pct_pib", "wdi_va_ind_transf_pct_pib", "wdi_poupanca_bruta_pct_pib", "wdi_transacoes_correntes_pct_pib"]
    ].rename(
        columns={
            "wdi_fbkf_pct_pib": "fbkf_e6",
            "wdi_va_ind_transf_pct_pib": "ind_e6",
            "wdi_poupanca_bruta_pct_pib": "poup_e6",
            "wdi_transacoes_correntes_pct_pib": "tc_e6",
        }
    )
    aux_16 = df16[
        ["pais_iso3", "ano", "poupanca_bruta_wdi_pct_pib", "reer_wdi_idx", "juro_politica_real_imf_pct", "juro_10y_real_imf_pct"]
    ].rename(
        columns={
            "poupanca_bruta_wdi_pct_pib": "poup_16",
            "reer_wdi_idx": "reer_16",
        }
    )

    mat = aux_16.merge(aux_aus, on=["pais_iso3", "ano"], how="outer").merge(aux_e6, on=["pais_iso3", "ano"], how="outer")
    mat["fbkf_pct_pib"] = mat["fbkf_aus"].fillna(mat["fbkf_e6"])
    mat["industria_pct_pib"] = mat["ind_aus"].fillna(mat["ind_e6"])
    mat["desemprego_pct"] = mat["desemp_aus"]
    mat["poupanca_bruta_pct_pib"] = mat["poup_16"].fillna(mat["poup_e6"])
    mat["reer_idx"] = mat["reer_16"].fillna(mat["reer_aus"])
    mat["exportacoes_pct_pib"] = mat["exp_aus"]
    mat["tc_pct_pib"] = mat["tc_e6"]

    # Indicador FGV de investimento público do Brasil durante o episódio BRA 2002–2013
    fgv_bra_ep = df_fgv[(df_fgv["ano"] >= 2003) & (df_fgv["ano"] <= 2013)]
    bra_inv_pub_med = round(float(fgv_bra_ep["inv_publico_total_sp_pct_pib"].mean()), 2)
    bra_inv_gg_med = round(float(fgv_bra_ep["inv_gg_pct_pib"].mean()), 2)

    rows_ep: list[dict[str, Any]] = []
    for _, r in ep.iterrows():
        iso = str(r["pais_iso3"])
        a0 = int(r["ano_inicio"])
        a1 = int(r["ano_fim"])
        sub = mat[(mat["pais_iso3"] == iso) & (mat["ano"] >= a0 + 1) & (mat["ano"] <= a1)].sort_values("ano")
        sub_full = mat[(mat["pais_iso3"] == iso) & (mat["ano"] >= a0) & (mat["ano"] <= a1)].sort_values("ano")

        def safe_mean(s: pd.Series) -> float:
            s_v = s.dropna()
            return round(float(s_v.mean()), 2) if len(s_v) > 0 else np.nan

        def safe_delta(s: pd.Series) -> float:
            s_v = s.dropna()
            return round(float(s_v.iloc[-1] - s_v.iloc[0]), 2) if len(s_v) >= 2 else np.nan

        reer_s = sub_full["reer_idx"].dropna()
        reer_var_pct = round(float((reer_s.iloc[-1] / reer_s.iloc[0] - 1.0) * 100.0), 2) if len(reer_s) >= 2 else np.nan

        rows_ep.append(
            {
                "nivel_agregacao": "Episodio_Individual",
                "rota_material": rota_map[iso],
                "pais_iso3": iso,
                "pais_nome": str(r["pais_nome"]),
                "grupo": str(r["grupo"]),
                "periodo": f"{a0}-{a1}",
                "duracao_anos": int(r["duracao_anos"]),
                "delta_divida_pp": round(float(r["delta_d_total"]), 2),
                "pib_real_medio_pct": round(float(r["g_real_media_pct"]), 2),
                "primario_medio_pct_pib": round(float(r["primario_medio_pct_pib"]), 2),
                "juro_real_implicito_pct": round(float(r["juro_real_implicito_medio_pct"]), 2),
                "inflacao_cpi_media_pct": round(float(r["cpi_media_pct"]), 2),
                "contrib_crescimento_pp": round(float(r["contrib_crescimento"]), 2),
                "contrib_primario_pp": round(float(r["contrib_primario"]), 2),
                "efeito_juro_real_liq_pp": round(float(r["efeito_juro_real_liq"]), 2),
                "fbkf_medio_pct_pib": safe_mean(sub["fbkf_pct_pib"]),
                "industria_media_pct_pib": safe_mean(sub["industria_pct_pib"]),
                "desemprego_medio_pct": safe_mean(sub["desemprego_pct"]),
                "desemprego_delta_pp": safe_delta(sub_full["desemprego_pct"]),
                "poupanca_bruta_media_pct_pib": safe_mean(sub["poupanca_bruta_pct_pib"]),
                "reer_var_acum_pct": reer_var_pct,
                "exportacoes_medias_pct_pib": safe_mean(sub["exportacoes_pct_pib"]),
                "tc_media_pct_pib": safe_mean(sub["tc_pct_pib"]),
                "motor_v1": str(r["motor_dominante"]),
            }
        )

    df_ep_mat = pd.DataFrame(rows_ep)

    # Consolidação por Rota Material
    rotas_ordem = [
        "Rota A — Ajuste Fiscal + Exportação/Câmbio",
        "Rota B — Crescimento Produtivo/Industrial Forte (Primário Moderado/Déficit)",
        "Rota C — Superávit Pesado com Juro Real Extremo (Brasil 2002–2013)",
        "Rota D — Pós-COVID / Inflação sobre Dívida Prefixada Longa",
        "Casos Especiais / Outliers (Reestruturação ARG / Multinacionais IRL)",
    ]
    num_cols = [
        "duracao_anos",
        "delta_divida_pp",
        "pib_real_medio_pct",
        "primario_medio_pct_pib",
        "juro_real_implicito_pct",
        "inflacao_cpi_media_pct",
        "contrib_crescimento_pp",
        "contrib_primario_pp",
        "efeito_juro_real_liq_pp",
        "fbkf_medio_pct_pib",
        "industria_media_pct_pib",
        "desemprego_medio_pct",
        "desemprego_delta_pp",
        "poupanca_bruta_media_pct_pib",
        "reer_var_acum_pct",
        "exportacoes_medias_pct_pib",
        "tc_media_pct_pib",
    ]
    rows_rotas: list[dict[str, Any]] = []
    for rota in rotas_ordem:
        sub_r = df_ep_mat[df_ep_mat["rota_material"] == rota]
        paises_str = ", ".join(sub_r["pais_iso3"].tolist())
        rec: dict[str, Any] = {
            "nivel_agregacao": "Consolidado_Rota",
            "rota_material": rota,
            "pais_iso3": f"N={len(sub_r)} ({paises_str})",
            "pais_nome": rota,
            "grupo": "Consolidado",
            "periodo": f"{len(sub_r)} episódios",
        }
        for c in num_cols:
            sv = sub_r[c].dropna()
            rec[c] = round(float(sv.mean()), 2) if len(sv) > 0 else np.nan
        rec["motor_v1"] = "; ".join([f"{k}:{v}" for k, v in sub_r["motor_v1"].value_counts().items()])
        rows_rotas.append(rec)

    df_e2_out = pd.concat([pd.DataFrame(rows_rotas), df_ep_mat], ignore_index=True)
    df_e2_out.to_csv(OUT_DIR / "v2_blocoE2_rotas_materiais_historicas.csv", index=False)

    t1 = time.perf_counter()
    return {
        "tempo_ms": round((t1 - t0) * 1000.0, 2),
        "n_episodios": int(len(df_ep_mat)),
        "brasil_2003_2013_fgv_inv_pub_total_pct_pib": bra_inv_pub_med,
        "brasil_2003_2013_fgv_inv_gg_pct_pib": bra_inv_gg_med,
        "consolidado_rotas": rows_rotas,
        "episodios_materiais": rows_ep,
    }


# =============================================================================
# BLOCO E3 — SIMULAÇÃO DESCONTAMINADA (3 LENTES PURAS + A8/A9 + v1 vs. v2)
# =============================================================================
MACRO_CONST = {
    "dbgg0": 83.70,
    "dlsp0": 69.34,
    "dvr0": 0.00,
    "ativos0": 14.36,        # DBGG0 - DLSP0 = 14.36
    "res0": 16.86,
    "bcb_rem0": 9.78,
    "prim0": -0.52,
    "ipca0": 4.50,
    "ipca_meta": 3.00,
    "g_pot0": 2.20,
    "us10y_alto": 4.75,
    "us_cpi": 2.50,
    "r_eua_alto": 2.25,
    "b_juro_eua": 0.6475,
    "residuo_br0": 4.05,
    "r_prev_emerg_ref": 3.18,
    "w_lft0": 0.515,
    "w_ntnb0": 0.235,
    "w_pre0": 0.210,
    "w_fx0": 0.040,
    "atm0": 4.0,
    "custo_impl_ajuste_dbgg": 0.85,
    "beta_fbkf_tc": 0.85,    # Estudos 09/10: β_FBKF -> ΔTC = -0,85*** (restrição externa material)
}


def build_lentes_v2(emp_cal: dict[str, Any]) -> dict[str, dict[str, float]]:
    """
    Constrói 3 lentes verdadeiramente PURAS e não-contaminadas:
      - EMP_PURA: 100% disciplinada pelos coeficientes reais do Bloco E1:
                  cred_prim_cut_selic = 0.00, phi_d_selic = 0.00;
                  risco fiscal entra APENAS na curva longa (phi_d_long) e câmbio emergente (sens_fx_div).
      - HET_PURA: Heterodoxa/Estruturalista Material Pura:
                  cred_prim_cut_selic = 0.00, phi_d_selic = 0.00, zero punição a obras produtivas A2;
                  preserva restrições materiais reais (77,9% indexação, β_FBKF->TC=-0,85, gargalos de oferta).
      - ORT_PURA: Ortodoxa/Novo-Keynesiana Pura:
                  mantém canal completo de credibilidade fiscal na Selic e na curva longa (contraste transparente).
    """
    return {
        "EMP_PURA": {
            # --- Canais fiscais disciplinados 100% pelo Bloco E1 ---
            "cred_prim_cut_selic": float(emp_cal["cred_prim_cut_selic"]),  # 0.00 (E1: p=0.965 BR, p=0.525 EM)
            "phi_d_selic": float(emp_cal["phi_d_selic"]),                  # 0.00 (E1: p=0.796 BR, p=0.747 EM)
            "convex_selic_105": 0.000,                                     # Zero na Selic curta
            "phi_d_long": float(emp_cal["phi_d_long"]),                    # ~0.0245 (E1: +0.0231 10Y p=0.001; +0.0258 EMBI p=0.012)
            "convex_long_105": float(emp_cal["convex_long_105"]),          # ~0.0192 (ponto EM 10Y 0.0629)
            "cred_prim_cut_long": 0.00,                                    # E1: Primário -> 10Y p=0.216 (ns) -> ZERO!
            "sens_fx_div_nivel": 0.035,                                    # E1: DBGG -> câmbio (nível suave acima de DLSP 80%)
            "sens_fx_div_fluxo": float(emp_cal["sens_fx_div_em_pct_por_pp"]),  # 0.2001% depreciação real por +1 p.p. Δdívida (p=0.002)
            # --- Política monetária e inflação empíricas ---
            "phi_pi": 1.15,
            "kappa_pi": 0.18,
            "full_emp_pi_custeio": 0.12,   # Pressão de demanda sobre custeio/déficit
            "full_emp_pi_obras": 0.04,     # Obras em gargalos geram menos inflação que custeio
            "el_fx_pi": 0.075,
            "pressao_fiscal_pi_div": 0.000,# E1: DBGG -> IPCA p=0.626 -> ZERO direto (só via câmbio!)
            "pressao_fiscal_fx_prim": 0.00,# E1: Primário -> câmbio p=0.615 -> ZERO direto!
            # --- Lado real, multiplicadores e restrição externa ---
            "k_obras": 1.15,
            "k_custeio": 0.50,
            "k_trib_prog": 0.36,
            "eta_y_r": 0.22,
            "kv_ptf_boost": 1.05,
            "ext_drag_base": 0.22,         # Calibrado por β_FBKF->ΔTC = -0,85***
            "ext_fx_leakage": 0.85,        # Pressão cambial de déficit em TC induzido por investimento sem A9
            # --- Eficácia das reformas estruturais (A1, A7, A8, A9) ---
            "a1_potencia_r": 0.35,
            "a7_eff": 1.00,
            "a8_eff_r": 0.75,              # Redução de Resíduo Brasil / spread produtivo via A8 (-0,75 p.p.)
            "a8_eff_g": 0.28,              # Ganho de PIB potencial / crowding-in de capacidade física (+0,28 p.p./a)
            "a8_eff_pi": 0.20,             # Alívio inflação de oferta/gargalos (-0,20 p.p.)
            "a8_comp_save_pp": 2.20,       # Desconto no juro sobre 4% PIB de compulsório vinculado
            "a9_vol_cut": 0.28,            # IMF IPF: redução volatilidade de choques cambiais (-28%)
            "a9_ext_mitig": 0.55,          # Mitigação do vazamento β_FBKF->TC (-55%)
            "a9_fx_stab": 0.75,            # Estabilização cambial estrutural via diversificação exportadora
            "a9_eff_g": 0.20,              # Ganho exportador no PIB potencial (+0,20 p.p./a)
            "a9_reg_prem": 0.05,           # Leve prêmio regulatório neutro (praticamente nulo sob IPF)
            # --- Distribuição / Renda 40% ---
            "social_obras": 1.10,
            "social_custeio": 0.55,
            "social_prog": 0.45,
            "social_inf": 1.40,
            "obras_penal_cred": 0.00,
        },
        "HET_PURA": {
            # --- ZERO contaminação ortodoxa na Selic ---
            "cred_prim_cut_selic": 0.00,   # ZERO! Superávit NÃO baixa Selic
            "phi_d_selic": 0.00,           # ZERO! Dívida NÃO sobe Selic automaticamente
            "convex_selic_105": 0.000,     # ZERO!
            "phi_d_long": 0.015,           # Prêmio de duração suave na ponta longa (mercado secundário)
            "convex_long_105": 0.008,      # Leve inclinação se DBGG > 105%
            "cred_prim_cut_long": 0.00,    # ZERO!
            "sens_fx_div_nivel": 0.015,    # Restrição financeira externa suave sobre estoque alto
            "sens_fx_div_fluxo": 0.12,     # Sensibilidade cambial emergente moderada
            # --- Política monetária e inflação estruturalista ---
            "phi_pi": 0.85,
            "kappa_pi": 0.12,
            "full_emp_pi_custeio": 0.08,   # Gargalo de oferta se expandir demanda corrente sem capacidade
            "full_emp_pi_obras": 0.00,     # ZERO punição inflacionária automática para investimento em gargalos A2
            "el_fx_pi": 0.065,             # Repasse cambial real (restrição externa estruturalista!)
            "pressao_fiscal_pi_div": 0.000,
            "pressao_fiscal_fx_prim": 0.00,
            # --- Multiplicadores keynesianos/kaldorianos + restrição externa real ---
            "k_obras": 1.45,
            "k_custeio": 0.75,
            "k_trib_prog": 0.25,
            "eta_y_r": 0.16,
            "kv_ptf_boost": 1.20,          # Kaldor-Verdoorn forte em obras + indústria
            "ext_drag_base": 0.30,         # Restrição externa de Thirlwall/Bresser (β_FBKF->ΔTC = -0,85***)
            "ext_fx_leakage": 1.15,        # Sem A9, boom de investimento abre déficit em TC e pressiona câmbio!
            # --- Reformas estruturais (A1, A7, A8, A9) ---
            "a1_potencia_r": 0.30,
            "a7_eff": 0.90,
            "a8_eff_r": 1.25,              # Reforma da arquitetura monetária/crédito direcionado derruba spread/custo
            "a8_eff_g": 0.45,              # Forte crowding-in produtivo BNDES/Finep em gargalos físicos
            "a8_eff_pi": 0.35,             # Queda na inflação de oferta/custos logísticos
            "a8_comp_save_pp": 2.80,       # Compulsório vinculado reduz custo do caixa ocioso BCB
            "a9_vol_cut": 0.35,            # Blindagem IOF anticíclico reduz choques especulativos (-35%)
            "a9_ext_mitig": 0.70,          # Política industrial/exportadora corta vazamento de dólares em 70%
            "a9_fx_stab": 1.10,            # Estabilização real da balança de pagamentos
            "a9_eff_g": 0.30,              # Dinamismo exportador (lei de Thirlwall)
            "a9_reg_prem": 0.00,           # Sem penalidade regulatória na lente estruturalista
            # --- Distribuição / Renda 40% ---
            "social_obras": 1.30,
            "social_custeio": 0.75,
            "social_prog": 0.55,
            "social_inf": 1.35,
            "obras_penal_cred": 0.00,
        },
        "ORT_PURA": {
            # --- Canal ortodoxo/novo-keynesiano completo (para contraste transparente) ---
            "cred_prim_cut_selic": 1.45,   # Bônus completo de credibilidade fiscal na Selic (igual NK v1)
            "phi_d_selic": 0.075,          # Prêmio de dívida direto na Selic neutra (igual NK v1)
            "convex_selic_105": 0.032,     # Convexidade forte acima de DBGG 105%
            "phi_d_long": 0.055,           # Curva longa também precifica dívida
            "convex_long_105": 0.025,
            "cred_prim_cut_long": 0.50,    # Superávit fecha prêmio a termo
            "sens_fx_div_nivel": 0.060,
            "sens_fx_div_fluxo": 0.25,
            # --- Regra de Taylor rigorosa e curva de Phillips inclinada ---
            "phi_pi": 1.55,
            "kappa_pi": 0.24,
            "full_emp_pi_custeio": 0.18,
            "full_emp_pi_obras": 0.16,     # Ortodoxia vê pressão de demanda mesmo em obras sob pleno emprego
            "el_fx_pi": 0.100,
            "pressao_fiscal_pi_div": 0.015,
            "pressao_fiscal_fx_prim": 1.10,
            # --- Lado real novo-keynesiano ---
            "k_obras": 0.75,
            "k_custeio": 0.35,
            "k_trib_prog": 0.46,
            "eta_y_r": 0.28,
            "kv_ptf_boost": 0.92,
            "ext_drag_base": 0.25,
            "ext_fx_leakage": 0.90,
            # --- Eficácia sob visão ortodoxa (steelmanning honesto: cética quanto a A8/A9) ---
            "a1_potencia_r": 0.45,
            "a7_eff": 1.00,
            "a8_eff_r": 0.35,              # Ortodoxia vê ganho limitado no crédito direcionado (segmentação)
            "a8_eff_g": 0.10,              # Pequeno ganho líquido após risco alocativo
            "a8_eff_pi": 0.05,
            "a8_comp_save_pp": 1.40,
            "a9_vol_cut": 0.15,
            "a9_ext_mitig": 0.35,
            "a9_fx_stab": 0.40,
            "a9_eff_g": 0.10,
            "a9_reg_prem": 0.20,           # Prêmio regulatório por controle de capitais na visão ortodoxa
            # --- Distribuição / Renda 40% ---
            "social_obras": 0.90,
            "social_custeio": 0.35,
            "social_prog": 0.35,
            "social_inf": 1.50,
            "obras_penal_cred": 0.50,      # Na ortodoxia pura, obras reduzem o primário estrutural
        },
    }


def gerar_choques_mc_v2(n_mc: int, seed: int) -> dict[str, np.ndarray]:
    """Gera 10.000 trajetórias correlacionadas via Cholesky (T=10 anos, 2027–2036, SEED=202512)."""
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
    return {"sh_eua": sh_eua, "sh_fx": sh_fx, "sh_g": sh_g, "sh_pi": sh_pi, "exec_pol": exec_pol}


def simular_v2_vetorizado(
    levers: dict[str, np.ndarray],
    lente: str,
    lentes_cfg: dict[str, dict[str, float]],
    choques: dict[str, np.ndarray],
) -> dict[str, np.ndarray]:
    """
    Motor macro-fiscal vetorizado v2 (2027–2036, Fed Alto US10Y = 4,75%):
      - Separa estritamente Selic curta (r_pol_t) de Curva Longa (10Y / prefixados / NTN-B);
      - Incorpora A8 (Arquitetura Monetária & Crédito Produtivo) e A9 (Blindagem Externa & Exportação);
      - Garante fechamento contábil exato (< 1e-12) entre DBGG, DVR, Ativos e DLSP.
    """
    cfg = lentes_cfg[lente]
    c = MACRO_CONST

    a1 = np.asarray(levers["a1"], dtype=np.float64)
    a2 = np.asarray(levers["a2"], dtype=np.float64)
    a3 = np.asarray(levers["a3"], dtype=np.float64)
    a4 = np.asarray(levers["a4"], dtype=np.float64)
    a5 = np.asarray(levers["a5"], dtype=np.float64)
    a7 = np.asarray(levers["a7"], dtype=np.float64)
    a8 = np.asarray(levers["a8"], dtype=np.float64)
    a9 = np.asarray(levers["a9"], dtype=np.float64)
    N = a1.shape[0]

    a2_obras_mult = np.asarray(levers.get("a2_obras_mult", np.ones(N)), dtype=np.float64)
    a5_res_mult = np.asarray(levers.get("a5_res_mult", np.ones(N)), dtype=np.float64)
    a1_dvr_mult = np.asarray(levers.get("a1_dvr_mult", np.ones(N)), dtype=np.float64)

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
    a8_e = a8 * np.clip(0.45 + 0.55 * exec_pol, 0.72, 1.05)
    a9_e = a9 * np.clip(0.45 + 0.55 * exec_pol, 0.72, 1.05)

    # Estados iniciais (fim de 2026*)
    dbgg = np.full(N, c["dbgg0"], dtype=np.float64)
    dvr = np.full(N, c["dvr0"], dtype=np.float64)
    ativos = np.full(N, c["ativos0"], dtype=np.float64)
    reservas = np.full(N, c["res0"], dtype=np.float64)
    dlsp = dbgg + dvr - ativos  # 69.34 exato
    dlsp_prev = dlsp.copy()

    pib_idx = np.full(N, 100.0, dtype=np.float64)
    r40_idx = np.full(N, 100.0, dtype=np.float64)
    ipca = np.full(N, c["ipca0"], dtype=np.float64)
    fx_real = np.full(N, 100.0, dtype=np.float64)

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
    r_long_last = np.zeros(N)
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
        w_lft = np.clip(c["w_lft0"] - 0.265 * a1_e * ramp_5y, 0.20, 0.60)
        w_ntnb = np.clip(c["w_ntnb0"] + 0.065 * a1_e * ramp_5y, 0.18, 0.35)
        w_fx = np.full(N, c["w_fx0"])
        w_pre = np.clip(1.0 - w_lft - w_ntnb - w_fx, 0.10, 0.55)
        atm = np.clip(c["atm0"] + 2.5 * a1_e * ramp_5y, 3.0, 7.5)

        d_dvr_step = (6.00 / 4.0) * a1_e * a1_dvr_mult if t <= 4 else np.zeros(N)

        # ---------------------------------------------------------------------
        # 2. Fluxo Fiscal Primário (s_t) — com custos fiscais honestos de A2, A8 e A9
        # ---------------------------------------------------------------------
        prim_inercial = c["prim0"] - 0.010 * t
        # Obras GND 4: base 0,55% PIB; a2=1, mult=1 -> +0,55% (total 1,10%); mult=2 -> +1,10% (total 1,65%)
        d_obras_level = 0.55 * a2_e * a2_obras_mult * min(1.0, t / 2.0)
        obras_t = 0.55 + d_obras_level

        ganho_a3 = 1.78 * a3_e * ramp_4y    # Renúncias (-30%=+1,33%) + Progressividade (+0,45%)
        ganho_a4 = 0.75 * a4_e * ramp_3y    # Eficiência + Supersalários
        ganho_pgfn = 0.25 * a5_e * ramp_3y  # PGFN recorrente
        # Custos fiscais reais de equalização BNDES/Finep (A8) e fomento exportador líq. de IOF (A9)
        custo_a8_fiscal = 0.20 * a8_e * ramp_3y
        custo_a9_fiscal = 0.05 * a9_e * ramp_3y

        pib_base_ref = 100.0 * ((1.0 + c["g_pot0"] / 100.0) ** (t - 1))
        gap_nivel_pib = (pib_idx / pib_base_ref - 1.0) * 100.0
        estab_auto = np.clip(0.12 * gap_nivel_pib, -0.90, 1.80)

        s_t = (
            prim_inercial
            + ganho_a3
            + ganho_a4
            + ganho_pgfn
            - d_obras_level
            - custo_a8_fiscal
            - custo_a9_fiscal
            + estab_auto
        )

        venda_res_t = (2.70 / 3.0) * a5_e * a5_res_mult if t <= 3 else np.zeros(N)
        venda_spu_t = 0.30 * a5_e * (1.0 if t <= 8 else 0.5)

        # ---------------------------------------------------------------------
        # 3. Restrição Externa Dura (Fed Alto 4,75%), Separação Selic Curta vs. Curva Longa
        # ---------------------------------------------------------------------
        r_eua_t = c["r_eua_alto"] + sh_eua[idx]

        # Quebra do Resíduo Brasil: A7 (mercado de capitais/garantias) + A8 (arquitetura monetária/crédito produtivo)
        # Sobreposição parcial (teto conjunto para não baixar além do piso emergente real)
        reducao_residuo = np.minimum(
            3.10,
            2.55 * cfg["a7_eff"] * a7_e * ramp_6y + cfg["a8_eff_r"] * a8_e * ramp_5y,
        )
        residuo_br_t = c["residuo_br0"] - reducao_residuo

        # Canal de credibilidade fiscal na SELIC CURTA (ZERO em EMP_PURA e HET_PURA; ativo só em ORT_PURA!)
        melhora_prim_estrut = np.maximum(
            0.0,
            ganho_a3 + ganho_a4 + ganho_pgfn - cfg["obras_penal_cred"] * d_obras_level,
        )
        cred_cut_selic = cfg["cred_prim_cut_selic"] * np.minimum(1.35, melhora_prim_estrut / 2.2)

        premio_div_selic = np.clip(
            cfg["phi_d_selic"] * (dlsp - c["dlsp0"])
            + cfg["convex_selic_105"] * np.maximum(0.0, dbgg - 105.0),
            -1.00,
            6.00,
        )
        ganho_potencia_a1 = cfg["a1_potencia_r"] * a1_e * ramp_5y
        premio_reg_a9 = cfg["a9_reg_prem"] * a9_e * ramp_3y

        # Taxa real neutra de curto prazo (r_star_selic_t)
        r_star_selic_t = (
            c["r_prev_emerg_ref"]
            + c["b_juro_eua"] * (r_eua_t - 2.00)
            + residuo_br_t
            + premio_div_selic
            - cred_cut_selic
            - ganho_potencia_a1
            + premio_reg_a9
        )
        # Piso duro de paridade externa sob Fed Alto
        r_star_selic_t = np.maximum(r_star_selic_t, r_eua_t + 1.25)

        # Canal de RISCO FISCAL NA CURVA LONGA (10Y / Prefixados / NTN-B) — comprovado no Bloco E1!
        premio_div_long = np.clip(
            cfg["phi_d_long"] * (dlsp - c["dlsp0"])
            + cfg["convex_long_105"] * np.maximum(0.0, dbgg - 105.0),
            -0.80,
            5.50,
        )
        cred_cut_long = cfg["cred_prim_cut_long"] * np.minimum(1.35, melhora_prim_estrut / 2.2)

        # Pressão cambial real (Δfx_pct > 0 = depreciação real)
        # Inclui: (i) choques externos (mitigados por A9), (ii) canal empírico dívida->REER em emergentes (Bloco E1),
        # (iii) restrição externa material β_FBKF->ΔTC = -0,85*** sobre expansão de investimento sem A9!
        delta_dlsp_lag = np.maximum(0.0, dlsp - dlsp_prev)
        pressao_div_fx = np.minimum(
            4.0,
            cfg["sens_fx_div_nivel"] * np.maximum(0.0, dlsp - 80.0)
            + cfg["sens_fx_div_fluxo"] * delta_dlsp_lag
            + cfg["pressao_fiscal_fx_prim"] * np.maximum(0.0, -s_t - 0.40),
        )
        # Vazamento externo de investimento/demanda (Estudos 09/10: β_FBKF->ΔTC = -0,85***)
        expansao_inv_tot = d_obras_level + 0.35 * a8_e * ramp_5y
        fator_mitig_a9 = 1.0 - cfg["a9_ext_mitig"] * a9_e * ramp_4y
        pressao_tc_inv_fx = cfg["ext_fx_leakage"] * c["beta_fbkf_tc"] * expansao_inv_tot * fator_mitig_a9

        alivio_fx_estrut = (
            0.60 * a2_e * ramp_ptf
            + 0.55 * a7_e * ramp_6y
            + cfg["a9_fx_stab"] * a9_e * ramp_4y
        )
        efeito_res_fx = 1.0 * a5_e * a5_res_mult if t <= 3 else 0.0
        vol_mult_a9 = 1.0 - cfg["a9_vol_cut"] * a9_e * ramp_3y

        d_fx_pct = np.clip(
            0.35 * vol_mult_a9 * sh_fx[idx]
            + 1.0 * (1.0 - 0.30 * a9_e * ramp_3y) * sh_eua[idx]
            + pressao_div_fx
            + pressao_tc_inv_fx
            - alivio_fx_estrut
            + efeito_res_fx,
            -10.0,
            22.0,
        )
        fx_real = fx_real * (1.0 + d_fx_pct / 100.0)

        # ---------------------------------------------------------------------
        # 4. Inflação (IPCA) e Taxa de Juros Real de Política (Selic curta)
        # ---------------------------------------------------------------------
        impulso_custeio = np.maximum(0.0, -s_t - d_obras_level - 0.60) * 0.35
        # Em HET_PURA, obras em gargalos têm full_emp_pi_obras = 0.00 (sem punição automática)
        impulso_obras_dem = np.maximum(0.0, d_obras_level - 0.45 * a2_e * ramp_ptf)
        pressao_dem_pi = (
            cfg["full_emp_pi_custeio"] * impulso_custeio * 1.8
            + cfg["full_emp_pi_obras"] * impulso_obras_dem * 1.8
        )
        alivio_oferta_a8 = cfg["a8_eff_pi"] * a8_e * ramp_4y

        pi_ancora = 0.42 * ipca + 0.58 * c["ipca_meta"]
        pressao_fiscal_pi = np.minimum(1.8, cfg["pressao_fiscal_pi_div"] * np.maximum(0.0, dlsp - 85.0))
        ipca_t = np.clip(
            pi_ancora
            + cfg["kappa_pi"] * hiato_acum * 0.30
            + pressao_dem_pi
            + cfg["el_fx_pi"] * d_fx_pct
            + pressao_fiscal_pi
            - alivio_oferta_a8
            + 0.42 * sh_pi[idx]
            - 0.16 * (r_pol_prev - r_star_selic_t),
            2.00,
            15.00,
        )

        r_pol_target = (
            r_star_selic_t
            + (cfg["phi_pi"] - 1.0) * (ipca_t - c["ipca_meta"])
            + 0.08 * np.maximum(0.0, d_fx_pct)
        )
        r_pol_t = np.clip(0.32 * r_pol_prev + 0.68 * r_pol_target, 1.50, 15.50)
        i_pol_t = ((1.0 + r_pol_t / 100.0) * (1.0 + ipca_t / 100.0) - 1.0) * 100.0

        # ---------------------------------------------------------------------
        # 5. Crescimento Real do PIB (g_t) e Renda dos 40% Mais Pobres
        # ---------------------------------------------------------------------
        g_ptf = (
            (0.75 * a2_e * ramp_ptf * cfg["kv_ptf_boost"])
            + (0.12 * a5_e * ramp_5y)
            + (0.30 * a7_e * ramp_6y)
            + (cfg["a8_eff_g"] * a8_e * ramp_5y)
            + (cfg["a9_eff_g"] * a9_e * ramp_5y)
        )
        g_infra = 0.22 * (obras_t - 0.55) * cfg["kv_ptf_boost"]
        g_pot_t = c["g_pot0"] + g_ptf + g_infra

        d_s_obras = obras_t - obras_prev
        d_s_a3 = (1.78 / 4.0) * a3_e if t <= 4 else 0.0
        d_s_a4 = (0.75 / 3.0) * a4_e if t <= 3 else 0.0
        impulso_fiscal_g = (
            cfg["k_obras"] * d_s_obras
            - cfg["k_trib_prog"] * d_s_a3
            - cfg["k_custeio"] * d_s_a4
        )

        canal_juro_g = -cfg["eta_y_r"] * (r_pol_t - 7.50)
        # Freio externo real (β_FBKF->ΔTC = -0,85***): forte se expandir investimento sem A9; mitigado por A9!
        freio_externo = -cfg["ext_drag_base"] * expansao_inv_tot * fator_mitig_a9

        g_t = np.clip(g_pot_t + impulso_fiscal_g + canal_juro_g + freio_externo + 0.52 * sh_g[idx], -3.50, 6.50)
        hiato_acum = np.clip(0.55 * hiato_acum + (g_t - g_pot_t), -4.0, 4.0)

        pib_idx = pib_idx * (1.0 + g_t / 100.0)

        imposto_inf = cfg["social_inf"] * np.maximum(0.0, ipca_t - 3.80) * 0.45
        g_r40 = (
            g_t
            + 0.24 * cfg["social_obras"] * (obras_t - 0.55)
            + 0.20 * cfg["social_prog"] * a3_e * ramp_4y
            + 0.12 * a8_e * ramp_4y
            - 0.10 * cfg["social_custeio"] * a4_e * ramp_3y
            - imposto_inf
        )
        r40_idx = r40_idx * (1.0 + g_r40 / 100.0)

        # ---------------------------------------------------------------------
        # 6. Custo Efetivo da Dívida (Curto vs. Longo 10Y) e Fechamento Contábil Exato
        # ---------------------------------------------------------------------
        roll_frac = 1.0 / atm
        delta_w_pre_pos = np.maximum(0.0, w_pre - w_pre_prev)
        peso_novo_pre = np.clip((w_pre_prev * roll_frac + delta_w_pre_pos) / np.maximum(w_pre, 0.04), 0.12, 0.70)

        # Curva Longa 10Y / Prefixados / NTN-B: aqui entra o risco fiscal real provado no Bloco E1!
        premio_termo_long = np.clip(
            0.35 + premio_div_long - cred_cut_long - 0.30 * a1_e * ramp_5y,
            0.05,
            5.50,
        )
        i_pre_new = i_pol_t + premio_termo_long
        i_pre_stock = (1.0 - peso_novo_pre) * i_pre_stock + peso_novo_pre * i_pre_new
        r_pre_eff = ((1.0 + i_pre_stock / 100.0) / (1.0 + ipca_t / 100.0) - 1.0) * 100.0

        r_ntnb_new = r_pol_t * 0.45 + r_star_selic_t * 0.55 + 0.15 + 0.85 * premio_div_long - 0.50 * cred_cut_long
        r_ntnb_stock = (1.0 - 0.60 * roll_frac) * r_ntnb_stock + (0.60 * roll_frac) * r_ntnb_new

        r_fx_eff = (r_eua_t + 2.00 + 0.60 * premio_div_long) + d_fx_pct

        # Passivo BCB: A8 migra parte das compromissadas (4% PIB) para compulsório vinculado com menor remuneração
        bcb_comp = np.maximum(0.0, c["bcb_rem0"] - dvr)
        comp_vinc_a8 = np.minimum(bcb_comp, 4.00 * a8_e * ramp_4y)
        r_bcb_eff = np.where(
            bcb_comp > 1e-9,
            ((bcb_comp - comp_vinc_a8) * r_pol_t + comp_vinc_a8 * np.maximum(0.5, r_pol_t - cfg["a8_comp_save_pp"])) / np.maximum(bcb_comp, 1e-9),
            r_pol_t,
        )

        share_comp_dbgg = np.clip(bcb_comp / np.maximum(dbgg, 10.0), 0.0, 0.25)
        share_mob_dbgg = 1.0 - share_comp_dbgg

        r_mob_eff = (w_lft * r_pol_t + w_ntnb * r_ntnb_stock + w_pre * r_pre_eff + w_fx * r_fx_eff) - c["custo_impl_ajuste_dbgg"]
        r_dbgg_eff = share_comp_dbgg * r_bcb_eff + share_mob_dbgg * r_mob_eff

        passivo_bruto_prev = dbgg + dvr
        r_bruto_eff = (dbgg * r_dbgg_eff + dvr * r_pol_t) / np.maximum(passivo_bruto_prev, 10.0)

        r_ativos_juro = r_eua_t + 0.25
        gamma_t = (1.0 + g_t / 100.0) * (1.0 + ipca_t / 100.0) - 1.0
        i_bruto_eff = ((1.0 + r_bruto_eff / 100.0) * (1.0 + ipca_t / 100.0) - 1.0) * 100.0
        i_ativos_eff = ((1.0 + r_ativos_juro / 100.0) * (1.0 + ipca_t / 100.0) - 1.0) * 100.0
        conta_juros_nfsp = ((i_bruto_eff / 100.0) * passivo_bruto_prev - (i_ativos_eff / 100.0) * ativos) / (1.0 + gamma_t)

        # Identidades contábeis exatas
        juros_reais_dvr = (r_pol_t / 100.0) / (1.0 + g_t / 100.0) * dvr
        sfa_dbgg = -d_dvr_step - venda_res_t - venda_spu_t

        dbgg_new = (
            ((1.0 + r_dbgg_eff / 100.0) / (1.0 + g_t / 100.0)) * dbgg
            + juros_reais_dvr
            - s_t
            + sfa_dbgg
        )
        dvr_new = dvr / (1.0 + g_t / 100.0) + d_dvr_step

        sfa_fx_res = (reservas * (d_fx_pct / 100.0)) / (1.0 + g_t / 100.0)
        ativos_new = ((1.0 + r_ativos_juro / 100.0) / (1.0 + g_t / 100.0)) * ativos - venda_res_t + sfa_fx_res
        reservas_new = np.maximum(
            0.0,
            ((1.0 + r_eua_t / 100.0) / (1.0 + g_t / 100.0)) * reservas - venda_res_t + sfa_fx_res,
        )

        dlsp_new = dbgg_new + dvr_new - ativos_new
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

        dlsp_prev = dlsp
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
            r_long_last = r_ntnb_new
            prim_last = s_t

    assert max_erro_contabil < 1e-12, f"Erro contábil excedeu 1e-12 ({lente}): {max_erro_contabil}"

    return {
        "dbgg_2036": dbgg,
        "dlsp_2036": dlsp,
        "dvr_2036": dvr,
        "reservas_2036": reservas,
        "r_eff_2036": r_eff_last,
        "r_pol_2036": r_pol_last,
        "r_long_2036": r_long_last,
        "juros_nfsp_2036": juros_nfsp_last,
        "primario_2036": prim_last,
        "pib_idx_2036": pib_idx,
        "r40_idx_2036": r40_idx,
        "ipca_2036": ipca,
        "fx_real_2036": fx_real,
        "max_erro_contabil": np.array([max_erro_contabil]),
    }


def definir_10_cenarios_v2() -> list[dict[str, Any]]:
    base = {"a1": 0.0, "a2": 0.0, "a3": 0.0, "a4": 0.0, "a5": 0.0, "a7": 0.0, "a8": 0.0, "a9": 0.0, "a2_obras_mult": 1.0, "a5_res_mult": 1.0, "a1_dvr_mult": 1.0}

    def d(**kw: float) -> dict[str, float]:
        out = base.copy()
        out.update(kw)
        return out

    return [
        {"id": "C0", "v1_id": "C0_Inercia", "nome": "C0. Inércia sob Fed Alto (US10Y = 4,75%)", "grupo": "Baseline", "doses": d()},
        {"id": "A1", "v1_id": "A1_Gestao_Divida", "nome": "A1. Reforma Dívida Longo Prazo (LFT 51,5→25% + Along. + DVR 6% PIB)", "grupo": "Alavanca Isolada", "doses": d(a1=1.0)},
        {"id": "A2", "v1_id": "A2_Crescimento_g", "nome": "A2. Crescimento Produtivo (CBS/IBS + PTF + Obras Gargalos 1,10% PIB)", "grupo": "Alavanca Isolada", "doses": d(a2=1.0)},
        {"id": "A3_ARIT", "v1_id": "A3_Renuncias_Prog", "nome": "A3_ARIT. Renúncias (-30%) + Progressividade (+1,78% PIB) SEM mágica de Selic", "grupo": "Alavanca Isolada", "doses": d(a3=1.0)},
        {"id": "A7", "v1_id": "A7_Residuo_Brasil", "nome": "A7. Quebra Resíduo Brasil (Spread/Garantias/Mercado Capitais)", "grupo": "Alavanca Isolada", "doses": d(a7=1.0)},
        {"id": "A8", "v1_id": None, "nome": "A8. NOVO — Arquitetura Monetária & Crédito Produtivo Direcionado", "grupo": "Alavanca Estrutural Nova", "doses": d(a8=1.0)},
        {"id": "A9", "v1_id": None, "nome": "A9. NOVO — Blindagem Externa Prudencial & Diversificação Exportadora", "grupo": "Alavanca Estrutural Nova", "doses": d(a9=1.0)},
        {
            "id": "P_ORT",
            "v1_id": "P1_Pacto_Ortodoxo",
            "nome": "P_ORT. Pacto Ortodoxo-Fiscal (A3+A4+A5 prud.+A7 parc., sem A8/A9)",
            "grupo": "Pacote Comparado",
            "doses": d(a1=0.40, a2=0.40, a2_obras_mult=0.15, a3=0.55, a4=1.00, a5=0.70, a7=0.45),
        },
        {
            "id": "P_HET_MAT",
            "v1_id": "P2_Pacto_Heterodoxo",
            "nome": "P_HET_MAT. Pacto Heterodoxo-Estrutural Material (A1+A2 1,65%+A3 65%+A8+A9, s/ cortes sociais)",
            "grupo": "Pacote Comparado",
            "doses": d(a1=1.00, a2=1.00, a2_obras_mult=2.00, a3=0.65, a4=0.00, a5=0.25, a5_res_mult=0.00, a7=0.40, a8=1.00, a9=1.00),
        },
        {
            "id": "P_CONV_V2",
            "v1_id": "P3_Pacto_Estrutural",
            "nome": "P_CONV_V2. Pacto Convergente Material v2 (A1+A2+A3 60%+A4 40%+A5 70%+A7 65%+A8 75%+A9 75%)",
            "grupo": "Pacote Comparado",
            "doses": d(a1=1.00, a2=1.00, a2_obras_mult=1.00, a3=0.60, a4=0.40, a5=0.70, a5_res_mult=1.00, a7=0.65, a8=0.75, a9=0.75),
        },
    ]


def run_blocoE3_simulacao_v2(emp_cal: dict[str, Any]) -> dict[str, Any]:
    t0 = time.perf_counter()

    lentes_cfg = build_lentes_v2(emp_cal)
    choques = gerar_choques_mc_v2(N_MC, SEED)
    cenarios = definir_10_cenarios_v2()
    lentes = ["EMP_PURA", "HET_PURA", "ORT_PURA"]

    # Carregar resultados da v1 para comparação direta v1 vs. v2
    v1_json = json.loads((OUT_DIR / "resultados_estudo11.json").read_text(encoding="utf-8"))
    v1_lente_map = {"EMP_PURA": "EMP", "HET_PURA": "SFC", "ORT_PURA": "NK"}
    v1_lookup: dict[tuple[str, str], dict[str, Any]] = {}
    for l_v2, l_v1 in v1_lente_map.items():
        for rec in v1_json["bloco3_simulacao_fed_alto"][f"resumo_{l_v1}"]:
            v1_lookup[(l_v2, rec["cenario_id"])] = rec

    inercia_v2: dict[str, dict[str, np.ndarray]] = {}
    rows_e3: list[dict[str, Any]] = []
    max_erro_global = 0.0

    for lente in lentes:
        c0 = cenarios[0]
        lev0 = {k: np.full(N_MC, float(v)) for k, v in c0["doses"].items()}
        inercia_v2[lente] = simular_v2_vetorizado(lev0, lente, lentes_cfg, choques)

        c0_v1 = v1_lookup[(lente, "C0_Inercia")]
        c0_dlsp_v2_med = float(np.median(inercia_v2[lente]["dlsp_2036"]))
        c0_dbgg_v2_med = float(np.median(inercia_v2[lente]["dbgg_2036"]))
        c0_rpol_v2_med = float(np.median(inercia_v2[lente]["r_pol_2036"]))

        for cen in cenarios:
            if cen["id"] == "C0":
                res = inercia_v2[lente]
            else:
                lev = {k: np.full(N_MC, float(v)) for k, v in cen["doses"].items()}
                res = simular_v2_vetorizado(lev, lente, lentes_cfg, choques)

            err_c = float(res["max_erro_contabil"][0])
            if err_c > max_erro_global:
                max_erro_global = err_c

            pib_vs_in = (res["pib_idx_2036"] / inercia_v2[lente]["pib_idx_2036"] - 1.0) * 100.0
            r40_vs_in = (res["r40_idx_2036"] / inercia_v2[lente]["r40_idx_2036"] - 1.0) * 100.0

            def qstats(arr: np.ndarray) -> tuple[float, float, float]:
                p10, med, p90 = np.percentile(arr, [10, 50, 90])
                return round(float(med), 2), round(float(p10), 2), round(float(p90), 2)

            dbgg_med, dbgg_p10, dbgg_p90 = qstats(res["dbgg_2036"])
            dlsp_med, dlsp_p10, dlsp_p90 = qstats(res["dlsp_2036"])
            dvr_med, _, _ = qstats(res["dvr_2036"])
            reff_med, reff_p10, reff_p90 = qstats(res["r_eff_2036"])
            rpol_med, _, _ = qstats(res["r_pol_2036"])
            rlong_med, _, _ = qstats(res["r_long_2036"])
            juros_med, juros_p10, juros_p90 = qstats(res["juros_nfsp_2036"])
            prim_med, _, _ = qstats(res["primario_2036"])
            pib_med, pib_p10, pib_p90 = qstats(pib_vs_in)
            r40_med, r40_p10, r40_p90 = qstats(r40_vs_in)
            ipca_med, ipca_p10, ipca_p90 = qstats(res["ipca_2036"])
            fx_med, _, _ = qstats(res["fx_real_2036"])

            prob_dbgg_85 = round(float(np.mean(res["dbgg_2036"] <= 85.0) * 100.0), 1)
            prob_dlsp_70 = round(float(np.mean(res["dlsp_2036"] <= 70.0) * 100.0), 1)
            prob_dlsp_cai = round(float(np.mean(res["dlsp_2036"] <= MACRO_CONST["dlsp0"]) * 100.0), 1)

            delta_dlsp_vs_c0_v2 = round(dlsp_med - round(c0_dlsp_v2_med, 2), 2)
            delta_dbgg_vs_c0_v2 = round(dbgg_med - round(c0_dbgg_v2_med, 2), 2)
            delta_rpol_vs_c0_v2 = round(rpol_med - round(c0_rpol_v2_med, 2), 2)

            # Comparação direta com v1 (quando há cenário correspondente)
            v1_rec = v1_lookup.get((lente, cen["v1_id"])) if cen["v1_id"] else None
            if v1_rec is not None:
                v1_dbgg = float(v1_rec["DBGG_2036_med"])
                v1_dlsp = float(v1_rec["DLSP_2036_med"])
                v1_rpol = float(v1_rec["Juro_Real_Politica_2036_med"])
                v1_pib = float(v1_rec["PIB_2036_vs_Inercia_med_pct"])
                v1_delta_dlsp_vs_c0 = round(v1_dlsp - float(c0_v1["DLSP_2036_med"]), 2)
                v1_delta_rpol_vs_c0 = round(v1_rpol - float(c0_v1["Juro_Real_Politica_2036_med"]), 2)
                dif_v2_menos_v1_dlsp = round(dlsp_med - v1_dlsp, 2)
                dif_efeito_dlsp_v2_vs_v1 = round(delta_dlsp_vs_c0_v2 - v1_delta_dlsp_vs_c0, 2)
            else:
                v1_dbgg = np.nan
                v1_dlsp = np.nan
                v1_rpol = np.nan
                v1_pib = np.nan
                v1_delta_dlsp_vs_c0 = np.nan
                v1_delta_rpol_vs_c0 = np.nan
                dif_v2_menos_v1_dlsp = np.nan
                dif_efeito_dlsp_v2_vs_v1 = np.nan

            rows_e3.append(
                {
                    "lente_v2": lente,
                    "lente_v1_equiv": v1_lente_map[lente],
                    "cenario_id": cen["id"],
                    "cenario_v1_equiv": cen["v1_id"] or "NOVO_V2",
                    "cenario_nome": cen["nome"],
                    "grupo": cen["grupo"],
                    "DBGG_2036_med": dbgg_med,
                    "DBGG_2036_P10": dbgg_p10,
                    "DBGG_2036_P90": dbgg_p90,
                    "DLSP_2036_med": dlsp_med,
                    "DLSP_2036_P10": dlsp_p10,
                    "DLSP_2036_P90": dlsp_p90,
                    "DVR_2036_med": dvr_med,
                    "Delta_DLSP_vs_C0_v2": delta_dlsp_vs_c0_v2,
                    "Delta_DBGG_vs_C0_v2": delta_dbgg_vs_c0_v2,
                    "Juro_Real_Politica_2036_med": rpol_med,
                    "Delta_JuroPol_vs_C0_v2": delta_rpol_vs_c0_v2,
                    "Juro_Real_Longo_NTNB_2036_med": rlong_med,
                    "Juro_Real_Efetivo_2036_med": reff_med,
                    "Conta_Juros_2036_med": juros_med,
                    "Primario_2036_med": prim_med,
                    "PIB_2036_vs_Inercia_med_pct": pib_med,
                    "PIB_2036_vs_Inercia_P10_pct": pib_p10,
                    "PIB_2036_vs_Inercia_P90_pct": pib_p90,
                    "Renda40_2036_vs_Inercia_med_pct": r40_med,
                    "IPCA_2036_med": ipca_med,
                    "Cambio_Real_2036_med": fx_med,
                    "P_DBGG_le_85_pct": prob_dbgg_85,
                    "P_DLSP_le_70_pct": prob_dlsp_70,
                    "P_DLSP_cai_vs_2026_pct": prob_dlsp_cai,
                    # Colunas de auditoria direta v1 vs v2
                    "v1_DBGG_2036_med": v1_dbgg,
                    "v1_DLSP_2036_med": v1_dlsp,
                    "v1_Delta_DLSP_vs_C0": v1_delta_dlsp_vs_c0,
                    "v1_Juro_Real_Politica_2036": v1_rpol,
                    "v1_Delta_JuroPol_vs_C0": v1_delta_rpol_vs_c0,
                    "v1_PIB_2036_vs_Inercia_pct": v1_pib,
                    "v2_menos_v1_DLSP_pp": dif_v2_menos_v1_dlsp,
                    "v2_menos_v1_Efeito_vs_C0_pp": dif_efeito_dlsp_v2_vs_v1,
                    "erro_contabil_max": err_c,
                }
            )

    df_e3 = pd.DataFrame(rows_e3)
    df_e3.to_csv(OUT_DIR / "v2_blocoE3_simulacao_sem_vies_v1_vs_v2.csv", index=False)

    # Tabela sintética de transparência v1 vs v2 para os cenários-chave pedidos
    cenarios_comp = ["A3_ARIT", "A2", "A1", "P_ORT", "P_HET_MAT", "P_CONV_V2"]
    comp_v1_v2 = df_e3[df_e3["cenario_id"].isin(cenarios_comp)][
        [
            "lente_v2",
            "lente_v1_equiv",
            "cenario_id",
            "cenario_v1_equiv",
            "v1_DLSP_2036_med",
            "DLSP_2036_med",
            "v1_Delta_DLSP_vs_C0",
            "Delta_DLSP_vs_C0_v2",
            "v2_menos_v1_Efeito_vs_C0_pp",
            "v1_Delta_JuroPol_vs_C0",
            "Delta_JuroPol_vs_C0_v2",
            "v1_PIB_2036_vs_Inercia_pct",
            "PIB_2036_vs_Inercia_med_pct",
        ]
    ].to_dict(orient="records")

    # Decomposição explícita do viés em A3 (EMP e HET/SFC): quanto era aritmética real vs bônus mágico de juros
    decomp_a3 = {}
    for l_v2 in lentes:
        r_a3 = df_e3[(df_e3["lente_v2"] == l_v2) & (df_e3["cenario_id"] == "A3_ARIT")].iloc[0]
        ef_v1 = float(r_a3["v1_Delta_DLSP_vs_C0"])
        ef_v2 = float(r_a3["Delta_DLSP_vs_C0_v2"])
        vies_magico = round(ef_v1 - ef_v2, 2)  # negativo = quanto a v1 exagerou na queda de dívida via Selic mágica
        pct_real = round((ef_v2 / ef_v1) * 100.0, 1) if abs(ef_v1) > 1e-6 else np.nan
        pct_vies = round((vies_magico / ef_v1) * 100.0, 1) if abs(ef_v1) > 1e-6 else np.nan
        decomp_a3[l_v2] = {
            "efeito_DLSP_v1_pp": ef_v1,
            "efeito_DLSP_v2_aritmetica_real_pp": ef_v2,
            "parcela_vies_juros_v1_pp": vies_magico,
            "pct_efeito_v1_que_era_aritmetica_real": pct_real,
            "pct_efeito_v1_que_era_vies_selic_magica": pct_vies,
            "delta_selic_real_v1_pp": float(r_a3["v1_Delta_JuroPol_vs_C0"]),
            "delta_selic_real_v2_pp": float(r_a3["Delta_JuroPol_vs_C0_v2"]),
        }

    t1 = time.perf_counter()
    return {
        "tempo_ms": round((t1 - t0) * 1000.0, 2),
        "n_mc": N_MC,
        "n_cenarios": len(cenarios),
        "n_lentes": len(lentes),
        "total_trajetorias_simuladas": N_MC * len(cenarios) * len(lentes),
        "max_erro_contabil": max_erro_global,
        "parametros_lentes_v2": lentes_cfg,
        "decomposicao_vies_A3_v1_vs_v2": decomp_a3,
        "comparacao_v1_vs_v2_chave": comp_v1_v2,
        "resumo_EMP_PURA": df_e3[df_e3["lente_v2"] == "EMP_PURA"].to_dict(orient="records"),
        "resumo_HET_PURA": df_e3[df_e3["lente_v2"] == "HET_PURA"].to_dict(orient="records"),
        "resumo_ORT_PURA": df_e3[df_e3["lente_v2"] == "ORT_PURA"].to_dict(orient="records"),
    }


def main() -> None:
    t_start = time.perf_counter()

    res_e1 = run_blocoE1_econometria()
    res_e2 = run_blocoE2_rotas_materiais()
    res_e3 = run_blocoE3_simulacao_v2(res_e1["emp_pura_calibracao_econometrica"])

    t_total_ms = round((time.perf_counter() - t_start) * 1000.0, 2)

    saida_json = {
        "metadados": {
            "estudo": "11_v2_realidade_material_sem_vies",
            "seed": SEED,
            "n_monte_carlo": N_MC,
            "python_versao": platform.python_version(),
            "sistema_operacional": platform.platform(),
            "restricao_externa_us10y_pct": MACRO_CONST["us10y_alto"],
            "tempos_ms": {
                "blocoE1_econometria_ms": res_e1["tempo_ms"],
                "blocoE2_rotas_materiais_ms": res_e2["tempo_ms"],
                "blocoE3_simulacao_mc10k_10cen_3lentes_ms": res_e3["tempo_ms"],
                "total_ms": t_total_ms,
            },
            "arquivos_gerados": [
                "v2_blocoE1_econometria_risco_fiscal_real.csv",
                "v2_blocoE2_rotas_materiais_historicas.csv",
                "v2_blocoE3_simulacao_sem_vies_v1_vs_v2.csv",
                "resultados_estudo11_v2.json",
            ],
        },
        "blocoE1_econometria_risco_fiscal": res_e1,
        "blocoE2_rotas_materiais_historicas": res_e2,
        "blocoE3_simulacao_sem_vies": res_e3,
    }

    with open(OUT_DIR / "resultados_estudo11_v2.json", "w", encoding="utf-8") as f:
        json.dump(saida_json, f, ensure_ascii=False, indent=2)

    print("=" * 90)
    print("ESTUDO 11 v2 — REALIDADE MATERIAL E TESTE SEM VIÉS CONCLUÍDO COM SUCESSO")
    print("=" * 90)
    print(f"Tempos (ms): E1={res_e1['tempo_ms']} | E2={res_e2['tempo_ms']} | E3={res_e3['tempo_ms']} | TOTAL={t_total_ms} ms")
    print(f"E1: {res_e1['n_linhas_tabela_e1']} estimativas | Calibração EMP_PURA: {res_e1['emp_pura_calibracao_econometrica']}")
    print(f"E2: {res_e2['n_episodios']} episódios consolidados em 4 rotas + especiais | BRA FGV InvPub 2003-13={res_e2['brasil_2003_2013_fgv_inv_pub_total_pct_pib']}% PIB")
    print(f"E3: {res_e3['total_trajetorias_simuladas']} trajetórias | max_erro_contabil={res_e3['max_erro_contabil']:.2e}")
    print("\n--- DECOMPOSIÇÃO DO VIÉS EM A3 (v1 vs v2) ---")
    for l, d_a3 in res_e3["decomposicao_vies_A3_v1_vs_v2"].items():
        print(f"  {l:8s}: v1={d_a3['efeito_DLSP_v1_pp']:+.2f} p.p. | v2(real)={d_a3['efeito_DLSP_v2_aritmetica_real_pp']:+.2f} p.p. | viés={d_a3['parcela_vies_juros_v1_pp']:+.2f} p.p. ({d_a3['pct_efeito_v1_que_era_vies_selic_magica']}% viés) | ΔSelic v1={d_a3['delta_selic_real_v1_pp']:+.2f} vs v2={d_a3['delta_selic_real_v2_pp']:+.2f}")
    print("\n--- RESUMO E3 POR LENTE (DLSP 2036 med / Δ vs C0 / Selic Real / PIB vs C0 / IPCA) ---")
    for l in ["EMP_PURA", "HET_PURA", "ORT_PURA"]:
        print(f"\n[{l}]")
        for r in res_e3[f"resumo_{l}"]:
            print(
                f"  {r['cenario_id']:10s} | DBGG={r['DBGG_2036_med']:6.2f} | DLSP={r['DLSP_2036_med']:6.2f} (ΔC0={r['Delta_DLSP_vs_C0_v2']:+6.2f}) | "
                f"rPol={r['Juro_Real_Politica_2036_med']:5.2f} r10Y={r['Juro_Real_Longo_NTNB_2036_med']:5.2f} | "
                f"PIB={r['PIB_2036_vs_Inercia_med_pct']:+6.2f}% R40={r['Renda40_2036_vs_Inercia_med_pct']:+6.2f}% | IPCA={r['IPCA_2036_med']:4.2f}% | P(DLSP<=70)={r['P_DLSP_le_70_pct']:5.1f}%"
            )
    print("=" * 90)


if __name__ == "__main__":
    main()
