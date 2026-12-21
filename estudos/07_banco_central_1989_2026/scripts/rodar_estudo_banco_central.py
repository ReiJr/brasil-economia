# -*- coding: utf-8 -*-
"""
Estudo 07 — Banco Central do Brasil (1989-2026)
Scorecard Historico (8 Fases), Regra de Taylor Estimada (OLS-HAC e 2SLS-HAC,
Filtros HP e Hamilton), Anatomia de 5 Episodios Controvertidos e Simulacao
Comparada de 4 Modelos de Banco Central (2027-2036, Fechamentos SFC vs. NK).

100% offline e reproduzivel (SEED = 202507).
Le exclusivamente arquivos validados em dados/processed/.
"""

import json
import math
import time
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats

SEED = 202507
np.random.seed(SEED)

BASE_DIR = Path(r"c:\Users\reina\brasil_economia")
DATA_DIR = BASE_DIR / "dados" / "processed"
ESTUDO_DIR = BASE_DIR / "estudos" / "07_banco_central_1989_2026"
RES_DIR = ESTUDO_DIR / "resultados"
RES_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# UTILITARIOS ECONOMETRICOS (100% NumPy/SciPy, sem dependencias externas)
# =============================================================================

def hp_filter(y: np.ndarray, lamb: float = 1600.0):
    """Filtro Hodrick-Prescott exato via sistema linear (I + lamb * D'D) tau = y."""
    y = np.asarray(y, dtype=float)
    n = len(y)
    D = np.zeros((n - 2, n), dtype=float)
    for i in range(n - 2):
        D[i, i] = 1.0
        D[i, i + 1] = -2.0
        D[i, i + 2] = 1.0
    A = np.eye(n) + lamb * (D.T @ D)
    trend = np.linalg.solve(A, y)
    cycle = y - trend
    return cycle, trend


def hamilton_filter(y: np.ndarray, h: int = 8, p: int = 4):
    """Filtro de Hamilton (2018): regressao de y_t em [1, y_{t-h}, ..., y_{t-h-p+1}]."""
    y = np.asarray(y, dtype=float)
    n = len(y)
    start = h + p - 1
    Y = y[start:]
    X_cols = [np.ones(len(Y))]
    for j in range(p):
        X_cols.append(y[start - h - j: n - h - j])
    X = np.column_stack(X_cols)
    beta = np.linalg.lstsq(X, Y, rcond=None)[0]
    trend = np.full(n, np.nan)
    cycle = np.full(n, np.nan)
    fitted = X @ beta
    trend[start:] = fitted
    cycle[start:] = Y - fitted
    return cycle, trend


def newey_west_cov(X: np.ndarray, resid: np.ndarray, max_lag: int = None):
    """Matriz de covariancia HAC Newey-West com pesos de Bartlett e correcao df."""
    T, k = X.shape
    if max_lag is None:
        max_lag = max(3, int(np.floor(4.0 * (T / 100.0) ** (2.0 / 9.0))))
    XtX_inv = np.linalg.inv(X.T @ X)
    scores = X * resid[:, None]  # T x k
    S = scores.T @ scores
    for ell in range(1, min(max_lag, T - 1) + 1):
        w = 1.0 - ell / (max_lag + 1.0)
        Gamma = scores[ell:].T @ scores[:-ell]
        S = S + w * (Gamma + Gamma.T)
    df_corr = T / max(1, (T - k))
    return df_corr * (XtX_inv @ S @ XtX_inv)


def ols_hac(y: np.ndarray, X: np.ndarray, max_lag: int = None):
    """MQO com erros-padrao HAC Newey-West."""
    T, k = X.shape
    beta = np.linalg.lstsq(X, y, rcond=None)[0]
    resid = y - X @ beta
    cov = newey_west_cov(X, resid, max_lag=max_lag)
    se = np.sqrt(np.maximum(np.diag(cov), 1e-18))
    tstat = beta / se
    pval = 2.0 * (1.0 - stats.t.cdf(np.abs(tstat), df=max(1, T - k)))
    ss_res = float(np.sum(resid ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else np.nan
    r2_adj = 1.0 - (1.0 - r2) * (T - 1) / max(1, T - k)
    rmse = math.sqrt(ss_res / T)
    # Durbin-Watson
    dw = float(np.sum(np.diff(resid) ** 2) / ss_res) if ss_res > 0 else np.nan
    return {
        "beta": beta,
        "se": se,
        "cov": cov,
        "tstat": tstat,
        "pval": pval,
        "resid": resid,
        "fitted": X @ beta,
        "r2": r2,
        "r2_adj": r2_adj,
        "rmse": rmse,
        "dw": dw,
        "T": T,
        "k": k,
    }


def tsls_hac(y: np.ndarray, X: np.ndarray, Z: np.ndarray, endo_idx: list, max_lag: int = None):
    """
    Estimador IV / 2SLS com erros-padrao HAC Newey-West e F de primeiro estagio.
    X: T x k (regressores); Z: T x m (instrumentos, m >= k).
    """
    T, k = X.shape
    Pz = Z @ np.linalg.pinv(Z.T @ Z) @ Z.T
    X_hat = Pz @ X
    XtX_inv = np.linalg.inv(X_hat.T @ X_hat)
    beta = XtX_inv @ (X_hat.T @ y)
    # Residuos estruturais (com X original!)
    resid = y - X @ beta
    if max_lag is None:
        max_lag = max(3, int(np.floor(4.0 * (T / 100.0) ** (2.0 / 9.0))))
    scores = X_hat * resid[:, None]
    S = scores.T @ scores
    for ell in range(1, min(max_lag, T - 1) + 1):
        w = 1.0 - ell / (max_lag + 1.0)
        Gamma = scores[ell:].T @ scores[:-ell]
        S = S + w * (Gamma + Gamma.T)
    df_corr = T / max(1, (T - k))
    cov = df_corr * (XtX_inv @ S @ XtX_inv)
    se = np.sqrt(np.maximum(np.diag(cov), 1e-18))
    tstat = beta / se
    pval = 2.0 * (1.0 - stats.t.cdf(np.abs(tstat), df=max(1, T - k)))
    ss_res = float(np.sum(resid ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else np.nan
    rmse = math.sqrt(ss_res / T)

    # F de primeiro estagio parcial para os regressores endogenos
    exo_idx = [j for j in range(k) if j not in endo_idx]
    f_first_stage = {}
    for idx in endo_idx:
        y1 = X[:, idx]
        # Modelo completo (todos Z)
        b_full = np.linalg.lstsq(Z, y1, rcond=None)[0]
        ssr_u = float(np.sum((y1 - Z @ b_full) ** 2))
        # Modelo restrito (apenas exogenos em X)
        X_exo = X[:, exo_idx]
        b_res = np.linalg.lstsq(X_exo, y1, rcond=None)[0]
        ssr_r = float(np.sum((y1 - X_exo @ b_res) ** 2))
        q = Z.shape[1] - len(exo_idx)
        df_u = T - Z.shape[1]
        if q > 0 and df_u > 0 and ssr_u > 0:
            F_val = ((ssr_r - ssr_u) / q) / (ssr_u / df_u)
        else:
            F_val = np.nan
        f_first_stage[idx] = float(F_val)

    return {
        "beta": beta,
        "se": se,
        "cov": cov,
        "tstat": tstat,
        "pval": pval,
        "resid": resid,
        "fitted": X @ beta,
        "r2": r2,
        "rmse": rmse,
        "T": T,
        "k": k,
        "f_first_stage": f_first_stage,
    }


def delta_method_long_run(beta: np.ndarray, cov: np.ndarray, rho_idx: int, theta_idx: int, df: int):
    """
    Calcula parametro de longo prazo phi = theta / (1 - rho), erro-padrao via Metodo Delta
    e p-valor bilateral (e tambem p-valor de H0: phi = 1 para Principio de Taylor se desejado).
    """
    rho = float(beta[rho_idx])
    theta = float(beta[theta_idx])
    denom = 1.0 - rho
    if abs(denom) < 1e-4:
        return np.nan, np.nan, np.nan
    phi = theta / denom
    # Gradiente em relacao a [rho, theta]
    g = np.array([theta / (denom ** 2), 1.0 / denom])
    sub_cov = np.array([
        [cov[rho_idx, rho_idx], cov[rho_idx, theta_idx]],
        [cov[theta_idx, rho_idx], cov[theta_idx, theta_idx]],
    ])
    var_phi = float(g.T @ sub_cov @ g)
    se_phi = math.sqrt(max(var_phi, 1e-18))
    t_val = phi / se_phi
    p_val = float(2.0 * (1.0 - stats.t.cdf(abs(t_val), df=max(1, df))))
    return phi, se_phi, p_val


def safe_mean(s: pd.Series):
    s_clean = s.dropna()
    return float(s_clean.mean()) if len(s_clean) > 0 else np.nan


def safe_median(s: pd.Series):
    s_clean = s.dropna()
    return float(s_clean.median()) if len(s_clean) > 0 else np.nan


def safe_first(s: pd.Series):
    s_clean = s.dropna()
    return float(s_clean.iloc[0]) if len(s_clean) > 0 else np.nan


def safe_last(s: pd.Series):
    s_clean = s.dropna()
    return float(s_clean.iloc[-1]) if len(s_clean) > 0 else np.nan


def fmt_round(val, ndigits=2):
    if val is None or (isinstance(val, float) and (math.isnan(val) or math.isinf(val))):
        return None
    return round(float(val), ndigits)


# =============================================================================
# CARREGAMENTO DOS DADOS AUDITADOS
# =============================================================================

t0_total = time.perf_counter()

df_m = pd.read_csv(DATA_DIR / "painel_bcb_mensal_1989_2026.csv")
df_a = pd.read_csv(DATA_DIR / "painel_bcb_anual_metas_1989_2026.csv")
df_q_exp = pd.read_csv(DATA_DIR / "painel_trimestral_expandido.csv")
with open(DATA_DIR / "resumo_estudo07_audit.json", "r", encoding="utf-8") as f:
    audit_e07 = json.load(f)

df_m["tri"] = ((df_m["mes"] - 1) // 3) + 1
df_m["trimestre"] = df_m["ano"].astype(str) + "Q" + df_m["tri"].astype(str)


# =============================================================================
# BLOCO 1 — SCORECARD HISTORICO DAS 8 FASES / GESTOES DO BCB (1989-2026)
# =============================================================================

t0_b1 = time.perf_counter()

FASES_DEF = [
    {
        "ordem": 1,
        "codigo": "F1_Hiperinflacao",
        "fase_label": "Fase 1: Pre-Real / Hiperinflacao (1989-01 a 1994-06)",
        "gestao": "Camoes / Eris / Gros / Ximenes / Malan",
        "inicio": "1989-01",
        "fim": "1994-06",
        "anos_pib": list(range(1989, 1995)),
        "q_inicio": None,
        "q_fim": None,
    },
    {
        "ordem": 2,
        "codigo": "F2_PlanoReal_PROER",
        "fase_label": "Fase 2: Plano Real, Ancora Cambial e PROER (1994-07 a 1999-02)",
        "gestao": "Malan / Arida / Loyola II / Franco",
        "inicio": "1994-07",
        "fim": "1999-02",
        "anos_pib": [1995, 1996, 1997, 1998],
        "q_inicio": "1996Q1",
        "q_fim": "1999Q1",
    },
    {
        "ordem": 3,
        "codigo": "F3_Fraga",
        "fase_label": "Fase 3: Tripe e Metas de Inflacao (1999-03 a 2002-12)",
        "gestao": "Arminio Fraga",
        "inicio": "1999-03",
        "fim": "2002-12",
        "anos_pib": [1999, 2000, 2001, 2002],
        "q_inicio": "1999Q2",
        "q_fim": "2002Q4",
    },
    {
        "ordem": 4,
        "codigo": "F4_Meirelles",
        "fase_label": "Fase 4: Consolidacao e Reservas (2003-01 a 2010-12)",
        "gestao": "Henrique Meirelles",
        "inicio": "2003-01",
        "fim": "2010-12",
        "anos_pib": list(range(2003, 2011)),
        "q_inicio": "2003Q1",
        "q_fim": "2010Q4",
    },
    {
        "ordem": 5,
        "codigo": "F5_Tombini",
        "fase_label": "Fase 5: Juro Baixo 11-12 e Crise 15-16 (2011-01 a 2016-05)",
        "gestao": "Alexandre Tombini",
        "inicio": "2011-01",
        "fim": "2016-05",
        "anos_pib": [2011, 2012, 2013, 2014, 2015],
        "q_inicio": "2011Q1",
        "q_fim": "2016Q2",
    },
    {
        "ordem": 6,
        "codigo": "F6_Goldfajn",
        "fase_label": "Fase 6: Reancoragem e Agenda BC+ (2016-06 a 2019-02)",
        "gestao": "Ilan Goldfajn",
        "inicio": "2016-06",
        "fim": "2019-02",
        "anos_pib": [2016, 2017, 2018],
        "q_inicio": "2016Q3",
        "q_fim": "2019Q1",
    },
    {
        "ordem": 7,
        "codigo": "F7_CamposNeto",
        "fase_label": "Fase 7: Pandemia, Autonomia LC 179 e Pix (2019-03 a 2024-12)",
        "gestao": "Roberto Campos Neto",
        "inicio": "2019-03",
        "fim": "2024-12",
        "anos_pib": [2019, 2020, 2021, 2022, 2023, 2024],
        "q_inicio": "2019Q2",
        "q_fim": "2024Q4",
    },
    {
        "ordem": 8,
        "codigo": "F8_Galipolo",
        "fase_label": "Fase 8: Meta Continua e Autonomia (2025-01 a 2026-12*)",
        "gestao": "Gabriel Galipolo",
        "inicio": "2025-01",
        "fim": "2026-12",
        "anos_pib": [2025],
        "q_inicio": "2025Q1",
        "q_fim": "2026Q3",
    },
]

# Crescimento anualizado do PIB trimestral dessazonalizado para cada janela de mandato
q_pib = df_q_exp[["trimestre", "pib_vol_dessaz_idx"]].dropna().set_index("trimestre")["pib_vol_dessaz_idx"]
q_list = list(q_pib.index)

rows_b1 = []
for fdef in FASES_DEF:
    sub = df_m[(df_m["ano_mes"] >= fdef["inicio"]) & (df_m["ano_mes"] <= fdef["fim"])].copy()
    sub_a = df_a[df_a["ano"].isin(fdef["anos_pib"])].copy()

    # Taxa anualizada do PIB trimestral (comparando fim da gestao com trimestre imediatamente anterior ao inicio)
    pib_trim_anualiz = np.nan
    if fdef["q_inicio"] and fdef["q_fim"] and fdef["q_inicio"] in q_list and fdef["q_fim"] in q_list:
        idx_i = q_list.index(fdef["q_inicio"])
        idx_f = q_list.index(fdef["q_fim"])
        idx_base = max(0, idx_i - 1)
        n_q = idx_f - idx_base
        if n_q > 0:
            pib_trim_anualiz = ((q_pib.iloc[idx_f] / q_pib.iloc[idx_base]) ** (4.0 / n_q) - 1.0) * 100.0

    # Percentual de meses fora da banda (somente onde fora_banda_flag nao e nulo)
    fb = sub["fora_banda_flag"].dropna()
    pct_fora = float(fb.mean() * 100.0) if len(fb) > 0 else np.nan

    res_ini = safe_first(sub["reservas_internacionais_usd_bi"])
    res_fim = safe_last(sub["reservas_internacionais_usd_bi"])
    res_delta = (res_fim - res_ini) if (not math.isnan(res_ini) and not math.isnan(res_fim)) else np.nan

    rows_b1.append({
        "ordem": fdef["ordem"],
        "codigo": fdef["codigo"],
        "fase_label": fdef["fase_label"],
        "gestao": fdef["gestao"],
        "periodo": f"{fdef['inicio']} a {fdef['fim']}",
        "n_meses": int(len(sub)),
        "ipca_12m_media_pct": fmt_round(safe_mean(sub["ipca_12m_pct"]), 2),
        "ipca_12m_mediana_pct": fmt_round(safe_median(sub["ipca_12m_pct"]), 2),
        "ipca_servicos_12m_media_pct": fmt_round(safe_mean(sub["ipca_servicos_12m_pct"]), 2),
        "ipca_monitorados_12m_media_pct": fmt_round(safe_mean(sub["ipca_monitorados_12m_pct"]), 2),
        "ipca_nucleo_12m_media_pct": fmt_round(safe_mean(sub["ipca_nucleo_ma_suav_12m_pct"]), 2),
        "diff_monit_livres_pp": fmt_round(safe_mean(sub["diff_monitorados_menos_livres_pp"]), 2),
        "meta_centro_media_pct": fmt_round(safe_mean(sub["meta_cmn_centro_pct"]), 2),
        "desvio_ipca_meta_media_pp": fmt_round(safe_mean(sub["desvio_ipca_12m_meta_pp"]), 2),
        "pct_meses_fora_banda": fmt_round(pct_fora, 1),
        "desvio_focus_meta_media_pp": fmt_round(safe_mean(sub["desvio_focus_12m_meta_pp"]), 2),
        "selic_meta_media_pct": fmt_round(safe_mean(sub["selic_meta_media_pct"]), 2),
        "selic_12m_media_pct": fmt_round(safe_mean(sub["selic_12m_pct"]), 2),
        "juro_real_expost_media_pct": fmt_round(safe_mean(sub["juro_real_expost_12m_pct"]), 2),
        "juro_real_exante_swap_media_pct": fmt_round(safe_mean(sub["juro_real_exante_swap_focus_pct"]), 2),
        "juro_real_exante_selic_media_pct": fmt_round(safe_mean(sub["juro_real_exante_selic_focus_pct"]), 2),
        "reservas_inicio_usd_bi": fmt_round(res_ini, 1),
        "reservas_fim_usd_bi": fmt_round(res_fim, 1),
        "reservas_delta_usd_bi": fmt_round(res_delta, 1),
        "cambio_usd_brl_media": fmt_round(safe_mean(sub["cambio_usd_brl_media"]), 2),
        "spread_credito_media_pp": fmt_round(safe_mean(sub["spread_credito_total_pp"]), 2),
        "inadimplencia_total_media_pct": fmt_round(safe_mean(sub["inadimplencia_total_pct"]), 2),
        "inadimplencia_total_fim_pct": fmt_round(safe_last(sub["inadimplencia_total_pct"]), 2),
        "dbgg_media_pct_pib": fmt_round(safe_mean(sub["dbgg_pct_pib"]), 2),
        "dbgg_fim_pct_pib": fmt_round(safe_last(sub["dbgg_pct_pib"]), 2),
        "pib_anual_medio_pct": fmt_round(safe_mean(sub_a["pib_var_real_pct"]), 2),
        "pib_trim_anualizado_pct": fmt_round(pib_trim_anualiz, 2),
    })

df_b1 = pd.DataFrame(rows_b1)
df_b1.to_csv(RES_DIR / "bloco1_scorecard_8fases.csv", index=False)
t_b1_ms = (time.perf_counter() - t0_b1) * 1000.0


# =============================================================================
# BLOCO 2 — ESTIMACAO ECONOMETRICA DA REGRA DE TAYLOR DO BCB (2002Q1-2026Q3)
# =============================================================================

t0_b2 = time.perf_counter()

# 2.1 Construir painel trimestral 1996Q1-2026Q3
q_agg = df_m.groupby("trimestre", as_index=False).agg(
    ano=("ano", "first"),
    tri=("tri", "first"),
    selic=("selic_meta_media_pct", "mean"),
    selic_fim=("selic_meta_fim_pct", "last"),
    meta=("meta_cmn_centro_pct", "mean"),
    focus=("focus_ipca_12m_mediana_pct", "mean"),
    pi_gap=("desvio_focus_12m_meta_pp", "mean"),
    ipca_12m=("ipca_12m_pct", "last"),
    servicos_12m=("ipca_servicos_12m_pct", "last"),
    cambio=("cambio_usd_brl_media", "mean"),
    dbgg=("dbgg_pct_pib", "last"),
    presidente=("presidente_bcb", "last"),
    juro_real_exante=("juro_real_exante_selic_focus_pct", "mean"),
)

# Juntar com PIB trimestral dessazonalizado (1996Q1-2026Q3)
df_q = pd.merge(
    df_q_exp[["trimestre", "ano", "tri", "pib_vol_dessaz_idx", "nfsp_juros_12m_fim_tri_pct_pib"]],
    q_agg.drop(columns=["ano", "tri"]),
    on="trimestre",
    how="left",
).sort_values(["ano", "tri"]).reset_index(drop=True)

# Hiato do PIB: Filtro HP (lambda=1600) e Filtro de Hamilton (2018, h=8, p=4)
log_pib = 100.0 * np.log(df_q["pib_vol_dessaz_idx"].values)
h_hp, trend_hp = hp_filter(log_pib, lamb=1600.0)
h_ham, trend_ham = hamilton_filter(log_pib, h=8, p=4)

df_q["h_hp"] = h_hp
df_q["h_ham"] = h_ham
df_q["dlog_e"] = 100.0 * np.log(df_q["cambio"]).diff()
df_q["d_dbgg"] = df_q["dbgg"].diff()
df_q["selic_lag1"] = df_q["selic"].shift(1)
df_q["selic_adj"] = df_q["selic"] - df_q["meta"]
df_q["selic_adj_lag1"] = df_q["selic_adj"].shift(1)

# Defasagens para instrumentos 2SLS
for col in ["pi_gap", "h_hp", "h_ham", "dlog_e", "d_dbgg"]:
    df_q[f"{col}_l1"] = df_q[col].shift(1)
    df_q[f"{col}_l2"] = df_q[col].shift(2)


def estimar_taylor(
    df_sub: pd.DataFrame,
    nome_modelo: str,
    periodo_label: str,
    metodo: str = "OLS-HAC",
    gap_col: str = "h_hp",
    incluir_dbgg: bool = False,
    usar_selic_adj_meta: bool = False,
):
    """
    Estima Regra de Taylor suavizada:
      y_t = b0 + rho * y_{t-1} + th_pi * pi_gap_t + th_y * h_t + th_e * dlog_e_t [+ th_d * d_dbgg_t] + eps_t
    onde y_t = i_t (especificacao padrao) ou i_t - pi*_t (especificacao neutra a mudanca de meta).
    """
    y_col = "selic_adj" if usar_selic_adj_meta else "selic"
    ylag_col = "selic_adj_lag1" if usar_selic_adj_meta else "selic_lag1"

    x_cols = [ylag_col, "pi_gap", gap_col, "dlog_e"]
    endo_idx = [2, 3, 4]  # posicoes apos intercepto=0, ylag=1
    z_extra = ["pi_gap_l1", "pi_gap_l2", f"{gap_col}_l1", f"{gap_col}_l2", "dlog_e_l1", "dlog_e_l2"]
    if incluir_dbgg:
        x_cols.append("d_dbgg")
        endo_idx.append(5)
        z_extra.extend(["d_dbgg_l1", "d_dbgg_l2"])

    cols_needed = [y_col] + x_cols + (z_extra if metodo == "IV-2SLS-HAC" else [])
    work = df_sub.dropna(subset=cols_needed).copy()
    T = len(work)
    y = work[y_col].values
    X = np.column_stack([np.ones(T)] + [work[c].values for c in x_cols])

    if metodo == "IV-2SLS-HAC":
        Z = np.column_stack([np.ones(T), work[ylag_col].values] + [work[c].values for c in z_extra])
        res = tsls_hac(y, X, Z, endo_idx=endo_idx)
        f_pi = res["f_first_stage"].get(2, np.nan)
        f_y = res["f_first_stage"].get(3, np.nan)
        f_e = res["f_first_stage"].get(4, np.nan)
        f_d = res["f_first_stage"].get(5, np.nan) if incluir_dbgg else np.nan
    else:
        res = ols_hac(y, X)
        f_pi = f_y = f_e = f_d = np.nan

    b, se, p, cov = res["beta"], res["se"], res["pval"], res["cov"]
    df_dof = T - X.shape[1]

    alpha_lr, se_alpha_lr, p_alpha_lr = delta_method_long_run(b, cov, 1, 0, df_dof)
    phi_pi, se_phi_pi, p_phi_pi = delta_method_long_run(b, cov, 1, 2, df_dof)
    phi_y, se_phi_y, p_phi_y = delta_method_long_run(b, cov, 1, 3, df_dof)
    phi_e, se_phi_e, p_phi_e = delta_method_long_run(b, cov, 1, 4, df_dof)
    if incluir_dbgg:
        phi_d, se_phi_d, p_phi_d = delta_method_long_run(b, cov, 1, 5, df_dof)
        th_d, se_th_d, p_th_d = b[5], se[5], p[5]
    else:
        phi_d = se_phi_d = p_phi_d = th_d = se_th_d = p_th_d = np.nan

    # Teste do Principio de Taylor: H0: phi_pi <= 1 vs H1: phi_pi > 1 (1-tailed)
    if not math.isnan(phi_pi) and not math.isnan(se_phi_pi) and se_phi_pi > 0:
        t_taylor = (phi_pi - 1.0) / se_phi_pi
        p_taylor_gt1 = float(1.0 - stats.t.cdf(t_taylor, df=max(1, df_dof)))
    else:
        p_taylor_gt1 = np.nan

    row = {
        "modelo": nome_modelo,
        "periodo": periodo_label,
        "amostra_ini": str(work["trimestre"].iloc[0]),
        "amostra_fim": str(work["trimestre"].iloc[-1]),
        "T": int(T),
        "metodo": metodo,
        "hiato": "HP(1600)" if gap_col == "h_hp" else "Hamilton(2018)",
        "var_dep": "Selic - Meta" if usar_selic_adj_meta else "Selic Nominal",
        "inclui_d_dbgg": int(incluir_dbgg),
        "rho": fmt_round(b[1], 3),
        "se_rho": fmt_round(se[1], 3),
        "p_rho": fmt_round(p[1], 4),
        "theta_pi": fmt_round(b[2], 3),
        "se_theta_pi": fmt_round(se[2], 3),
        "p_theta_pi": fmt_round(p[2], 4),
        "theta_y": fmt_round(b[3], 3),
        "se_theta_y": fmt_round(se[3], 3),
        "p_theta_y": fmt_round(p[3], 4),
        "theta_e": fmt_round(b[4], 4),
        "se_theta_e": fmt_round(se[4], 4),
        "p_theta_e": fmt_round(p[4], 4),
        "theta_d": fmt_round(th_d, 3),
        "se_theta_d": fmt_round(se_th_d, 3),
        "p_theta_d": fmt_round(p_th_d, 4),
        "alpha_lp": fmt_round(alpha_lr, 2),
        "se_alpha_lp": fmt_round(se_alpha_lr, 2),
        "phi_pi_lp": fmt_round(phi_pi, 2),
        "se_phi_pi_lp": fmt_round(se_phi_pi, 2),
        "p_phi_pi_lp": fmt_round(p_phi_pi, 4),
        "p_taylor_phi_gt_1": fmt_round(p_taylor_gt1, 4),
        "phi_y_lp": fmt_round(phi_y, 2),
        "se_phi_y_lp": fmt_round(se_phi_y, 2),
        "p_phi_y_lp": fmt_round(p_phi_y, 4),
        "phi_e_lp": fmt_round(phi_e, 3),
        "se_phi_e_lp": fmt_round(se_phi_e, 3),
        "p_phi_e_lp": fmt_round(p_phi_e, 4),
        "phi_d_lp": fmt_round(phi_d, 2),
        "se_phi_d_lp": fmt_round(se_phi_d, 2),
        "p_phi_d_lp": fmt_round(p_phi_d, 4),
        "r2": fmt_round(res["r2"], 4),
        "rmse_pp": fmt_round(res["rmse"], 3),
        "first_stage_F_pi": fmt_round(f_pi, 2),
        "first_stage_F_y": fmt_round(f_y, 2),
        "first_stage_F_e": fmt_round(f_e, 2),
        "first_stage_F_d": fmt_round(f_d, 2),
    }
    return row, res, work


def slice_q(df_all, q_ini, q_fim):
    return df_all[(df_all["trimestre"] >= q_ini) & (df_all["trimestre"] <= q_fim)].copy()


specs_taylor = [
    # Amostra completa 2002Q1-2026Q3
    ("M1_Completa_OLS_HP", "Completa (2002Q1-2026Q3)", "2002Q1", "2026Q3", "OLS-HAC", "h_hp", False, False),
    ("M2_Completa_AdjMeta_OLS_HP", "Completa (2002Q1-2026Q3, i-meta)", "2002Q1", "2026Q3", "OLS-HAC", "h_hp", False, True),
    ("M3_Completa_OLS_Hamilton", "Completa (2002Q1-2026Q3, Hamilton)", "2002Q1", "2026Q3", "OLS-HAC", "h_ham", False, False),
    ("M4_Completa_2SLS_HP", "Completa (2002Q1-2026Q3, IV/2SLS)", "2002Q1", "2026Q3", "IV-2SLS-HAC", "h_hp", False, False),
    ("M5_Completa_AdjMeta_2SLS_HP", "Completa (2002Q1-2026Q3, i-meta 2SLS)", "2002Q1", "2026Q3", "IV-2SLS-HAC", "h_hp", False, True),
    # Amostra com DBGG 2007Q1-2026Q3
    ("M6_Fiscal_OLS_HP", "Com DBGG (2007Q1-2026Q3)", "2007Q1", "2026Q3", "OLS-HAC", "h_hp", True, False),
    ("M7_Fiscal_AdjMeta_OLS_HP", "Com DBGG (2007Q1-2026Q3, i-meta)", "2007Q1", "2026Q3", "OLS-HAC", "h_hp", True, True),
    ("M8_Fiscal_2SLS_HP", "Com DBGG (2007Q1-2026Q3, IV/2SLS)", "2007Q1", "2026Q3", "IV-2SLS-HAC", "h_hp", True, False),
    # 4 Subperiodos solicitados
    ("S1_Fraga_Meirelles", "Subperiodo 1: Fraga/Meirelles (2002Q1-2010Q4)", "2002Q1", "2010Q4", "OLS-HAC", "h_hp", False, True),
    ("S2_Tombini", "Subperiodo 2: Tombini (2011Q1-2016Q2)", "2011Q1", "2016Q2", "OLS-HAC", "h_hp", False, True),
    ("S2b_Tombini_Fiscal", "Subperiodo 2: Tombini c/ DBGG (2011Q1-2016Q2)", "2011Q1", "2016Q2", "OLS-HAC", "h_hp", True, True),
    ("S3_Goldfajn_RCN", "Subperiodo 3: Goldfajn + RCN (2016Q3-2024Q4)", "2016Q3", "2024Q4", "OLS-HAC", "h_hp", False, True),
    ("S3b_Goldfajn_RCN_Fiscal", "Subperiodo 3: Goldfajn + RCN c/ DBGG (2016Q3-2024Q4)", "2016Q3", "2024Q4", "OLS-HAC", "h_hp", True, True),
    ("S4_Autonomia_LC179", "Subperiodo 4: Autonomia LC 179 (2021Q1-2026Q3)", "2021Q1", "2026Q3", "OLS-HAC", "h_hp", False, True),
    ("S4b_Autonomia_LC179_Fiscal", "Subperiodo 4: Autonomia LC 179 c/ DBGG (2021Q1-2026Q3)", "2021Q1", "2026Q3", "OLS-HAC", "h_hp", True, True),
]

rows_b2 = []
modelos_fit = {}
for nome, plab, qi, qf, met, gcol, inc_d, adj_m in specs_taylor:
    sub_df = slice_q(df_q, qi, qf)
    r_row, r_res, r_work = estimar_taylor(sub_df, nome, plab, met, gcol, inc_d, adj_m)
    rows_b2.append(r_row)
    modelos_fit[nome] = (r_row, r_res, r_work)

df_b2 = pd.DataFrame(rows_b2)
df_b2.to_csv(RES_DIR / "bloco2_taylor_estimacoes.csv", index=False)

# 2.2 Construir serie trimestral "Selic Observada vs. Selic Implicita pela Regra de Taylor Historica (2002Q1-2026Q3)"
# Usamos M2 (Selic - Meta, OLS-HAC HP, 2002Q1-2026Q3) como referencia principal porque controla pela queda secular
# da meta de 5,5%/4,5% para 3,0%, evitando vies de intercepto fixo; tambem salvamos M1 (Selic nominal pura)!
m2_row, m2_res, m2_work = modelos_fit["M2_Completa_AdjMeta_OLS_HP"]
m1_row, m1_res, m1_work = modelos_fit["M1_Completa_OLS_HP"]

b2 = m2_res["beta"]  # [b0, rho, th_pi, th_y, th_e]
rho2 = float(b2[1])
alpha2 = float(b2[0] / (1.0 - rho2))  # r* implicito historico!
phi_pi2 = float(b2[2] / (1.0 - rho2))
phi_y2 = float(b2[3] / (1.0 - rho2))
phi_e2 = float(b2[4] / (1.0 - rho2))

# Serie alvo de longo prazo i*_t e simulacao dinamica suavizada
work_s = m2_work.copy().reset_index(drop=True)
i_alvo_lp = (
    work_s["meta"].values
    + alpha2
    + phi_pi2 * work_s["pi_gap"].values
    + phi_y2 * work_s["h_hp"].values
    + phi_e2 * work_s["dlog_e"].values
)
# One-step-ahead fitted (Selic ajustada + Meta)
i_1step_m2 = m2_res["fitted"] + work_s["meta"].values
i_1step_m1 = m1_res["fitted"]

# Simulacao dinamica pura (propagando i_hat_{t-1} sem reiniciar no observado)
i_dyn = np.zeros(len(work_s))
# Ponto inicial: selic_adj_lag1 do primeiro trimestre (2001Q4)
prev_adj = float(work_s["selic_adj_lag1"].iloc[0])
for t in range(len(work_s)):
    star_adj = alpha2 + phi_pi2 * work_s["pi_gap"].iloc[t] + phi_y2 * work_s["h_hp"].iloc[t] + phi_e2 * work_s["dlog_e"].iloc[t]
    cur_adj = rho2 * prev_adj + (1.0 - rho2) * star_adj
    i_dyn[t] = work_s["meta"].iloc[t] + cur_adj
    prev_adj = cur_adj

df_taylor_ts = pd.DataFrame({
    "trimestre": work_s["trimestre"],
    "ano": work_s["ano"],
    "tri": work_s["tri"],
    "presidente": work_s["presidente"],
    "selic_observada_pct": np.round(work_s["selic"].values, 2),
    "meta_cmn_pct": np.round(work_s["meta"].values, 2),
    "desvio_focus_pp": np.round(work_s["pi_gap"].values, 2),
    "hiato_hp_pct": np.round(work_s["h_hp"].values, 2),
    "dlog_cambio_pct": np.round(work_s["dlog_e"].values, 2),
    "selic_taylor_1passo_pct": np.round(i_1step_m2, 2),
    "selic_taylor_1passo_nominal_pct": np.round(i_1step_m1, 2),
    "selic_taylor_dinamica_pct": np.round(i_dyn, 2),
    "selic_taylor_alvo_lp_pct": np.round(i_alvo_lp, 2),
    "desvio_1passo_pp": np.round(work_s["selic"].values - i_1step_m2, 2),
    "desvio_dinamico_pp": np.round(work_s["selic"].values - i_dyn, 2),
    "desvio_alvo_lp_pp": np.round(work_s["selic"].values - i_alvo_lp, 2),
})
df_taylor_ts.to_csv(RES_DIR / "bloco2_selic_obs_vs_taylor_trimestral.csv", index=False)

# Maiores desvios positivos (mais apertado que a regra dinamica) e negativos (mais frouxo)
top_pos = df_taylor_ts.sort_values("desvio_dinamico_pp", ascending=False).head(10).copy()
top_pos["tipo_desvio"] = "Mais_Apertado_Que_Regra"
top_neg = df_taylor_ts.sort_values("desvio_dinamico_pp", ascending=True).head(10).copy()
top_neg["tipo_desvio"] = "Mais_Frouxo_Que_Regra"
df_desvios = pd.concat([top_pos, top_neg], ignore_index=True)
df_desvios.to_csv(RES_DIR / "bloco2_maiores_desvios_taylor.csv", index=False)

# Resumo de desvio medio a regra dinamica por gestao
desvio_por_gestao = (
    df_taylor_ts.groupby("presidente", as_index=False)
    .agg(
        n_trimestres=("trimestre", "count"),
        selic_media=("selic_observada_pct", "mean"),
        taylor_dinamica_media=("selic_taylor_dinamica_pct", "mean"),
        desvio_dinamico_medio_pp=("desvio_dinamico_pp", "mean"),
        desvio_dinamico_min_pp=("desvio_dinamico_pp", "min"),
        desvio_dinamico_max_pp=("desvio_dinamico_pp", "max"),
    )
    .round(2)
)

t_b2_ms = (time.perf_counter() - t0_b2) * 1000.0


# =============================================================================
# BLOCO 3 — ANATOMIA QUANTITATIVA DE 5 GRANDES EPISODIOS CONTROVERTIDOS
# =============================================================================

t0_b3 = time.perf_counter()

EPISODIOS_DEF = [
    {
        "id": 1,
        "codigo": "EP1_1994_1999",
        "titulo": "Plano Real + PROER vs. Defesa Tardia da Banda Cambial (1994-1999)",
        "inicio": "1994-07",
        "fim": "1999-02",
        "q_ini": "1996Q1",
        "q_fim": "1999Q1",
        "destaque_acerto": "Derrubou hiperinflacao (2.477% em 1993 para 1,66% em 1998) e saneou sistema bancario via PROER sem crise sistemica.",
        "destaque_erro": "Defesa tardia da banda cambial exigiu juros reais medios de 21,6% a.a. (picos >40% nominais em 1997-98) e perda de US$ 15 bi em reservas antes da flutuacao.",
    },
    {
        "id": 2,
        "codigo": "EP2_2003_2010",
        "titulo": "Acumulo de Reservas + Crise 2008 vs. Juro Real Elevado e Cambio Apreciado (2003-2010)",
        "inicio": "2003-01",
        "fim": "2010-12",
        "q_ini": "2003Q1",
        "q_fim": "2010Q4",
        "destaque_acerto": "Reverteu crise de 2002-03, multiplicou reservas de US$ 38,8 bi para US$ 288,6 bi (+US$ 250 bi) e blindou bancos na crise global de 2008.",
        "destaque_erro": "Juro real ex-post medio de 8,4% a.a. (ex-ante 9,2%) sustentou forte apreciacao cambial (R$ 3,08 -> R$ 1,76/US$), associada a aceleracao da desindustrializacao.",
    },
    {
        "id": 3,
        "codigo": "EP3_2011_2016",
        "titulo": "Corte a 7,25% em 2012 vs. Desancoragem, Servicos 8,56% e IPCA 10,67% (2011-2016)",
        "inicio": "2011-01",
        "fim": "2016-05",
        "q_ini": "2011Q1",
        "q_fim": "2016Q2",
        "destaque_acerto": "Tentativa de testar juro estrutural mais baixo (Selic a 7,25% e spread caindo para 13,8 p.p. em 2013) com reservas acima de US$ 350 bi.",
        "destaque_erro": "Desancoragem continua do Focus (+1,39 p.p. medio), servicos a 8,56% a.a., realinhamento de monitorados (+18,07% em 2015) e IPCA a 10,67% exigindo Selic a 14,25% em plena recessao.",
    },
    {
        "id": 4,
        "codigo": "EP4_2020_2022",
        "titulo": "Pix/Open Finance + Resposta a Pandemia vs. Selic 2,0% com Forward Guidance (2020-2022)",
        "inicio": "2020-01",
        "fim": "2022-12",
        "q_ini": "2020Q1",
        "q_fim": "2022Q4",
        "destaque_acerto": "Inovacao institucional de classe mundial (Pix e Open Finance), liquidez emergencial eficaz em 2020 e pioneirismo global no aperto de 2021-22 (2,0% -> 13,75%).",
        "destaque_erro": "Corte a 2,0% (juro real ex-post -5,11% em 2021) acoplado a forward guidance rigido alimentou depreciacao cambial (R$ 3,95 -> R$ 5,40) e IPCA de 10,06% em 2021.",
    },
    {
        "id": 5,
        "codigo": "EP5_2023_2026",
        "titulo": "Autonomia LC 179 + Meta Continua vs. Servicos 5,4%-5,8%, Juros 9% PIB e Inadimplencia Recorde (2023-2026)",
        "inicio": "2023-01",
        "fim": "2026-12",
        "q_ini": "2023Q1",
        "q_fim": "2026Q3",
        "destaque_acerto": "Preservacao operacional da autonomia na transicao RCN -> Galipolo (Selic elevada a 15,0% em 2025), desemprego em minimas historicas (5,1%) e contencao de espiral inflacionaria.",
        "destaque_erro": "Apesar de juros reais ex-ante de 8%-10% (acima da regra historica), Focus subiu a 5,47% em dez/2026, conta de juros atingiu 8,99% PIB, DBGG 83,70% e inadimplencia total bateu recorde de 5,10% (out/26).",
    },
]

rows_b3 = []
for ep in EPISODIOS_DEF:
    sub = df_m[(df_m["ano_mes"] >= ep["inicio"]) & (df_m["ano_mes"] <= ep["fim"])].copy()
    sub_t = df_taylor_ts[(df_taylor_ts["trimestre"] >= ep["q_ini"]) & (df_taylor_ts["trimestre"] <= ep["q_fim"])].copy()
    sub_q = df_q_exp[(df_q_exp["trimestre"] >= ep["q_ini"]) & (df_q_exp["trimestre"] <= ep["q_fim"])].copy()

    rows_b3.append({
        "id": ep["id"],
        "codigo": ep["codigo"],
        "titulo": ep["titulo"],
        "periodo": f"{ep['inicio']} a {ep['fim']}",
        "ipca_12m_media_pct": fmt_round(safe_mean(sub["ipca_12m_pct"]), 2),
        "ipca_12m_pico_pct": fmt_round(float(sub["ipca_12m_pct"].max()) if sub["ipca_12m_pct"].notna().any() else np.nan, 2),
        "ipca_servicos_media_pct": fmt_round(safe_mean(sub["ipca_servicos_12m_pct"]), 2),
        "ipca_monitorados_media_pct": fmt_round(safe_mean(sub["ipca_monitorados_12m_pct"]), 2),
        "desvio_focus_media_pp": fmt_round(safe_mean(sub["desvio_focus_12m_meta_pp"]), 2),
        "selic_media_pct": fmt_round(safe_mean(sub["selic_meta_media_pct"]), 2),
        "selic_min_pct": fmt_round(float(sub["selic_meta_fim_pct"].min()) if sub["selic_meta_fim_pct"].notna().any() else np.nan, 2),
        "selic_max_pct": fmt_round(float(sub["selic_meta_fim_pct"].max()) if sub["selic_meta_fim_pct"].notna().any() else np.nan, 2),
        "juro_real_expost_media_pct": fmt_round(safe_mean(sub["juro_real_expost_12m_pct"]), 2),
        "juro_real_exante_selic_media_pct": fmt_round(safe_mean(sub["juro_real_exante_selic_focus_pct"]), 2),
        "desvio_taylor_dinamico_medio_pp": fmt_round(safe_mean(sub_t["desvio_dinamico_pp"]), 2),
        "reservas_ini_usd_bi": fmt_round(safe_first(sub["reservas_internacionais_usd_bi"]), 1),
        "reservas_fim_usd_bi": fmt_round(safe_last(sub["reservas_internacionais_usd_bi"]), 1),
        "cambio_ini_brl": fmt_round(safe_first(sub["cambio_usd_brl_media"]), 2),
        "cambio_fim_brl": fmt_round(safe_last(sub["cambio_usd_brl_media"]), 2),
        "spread_medio_pp": fmt_round(safe_mean(sub["spread_credito_total_pp"]), 2),
        "inadimplencia_media_pct": fmt_round(safe_mean(sub["inadimplencia_total_pct"]), 2),
        "inadimplencia_pico_pct": fmt_round(float(sub["inadimplencia_total_pct"].max()) if sub["inadimplencia_total_pct"].notna().any() else np.nan, 2),
        "dbgg_ini_pct_pib": fmt_round(safe_first(sub["dbgg_pct_pib"]), 2),
        "dbgg_fim_pct_pib": fmt_round(safe_last(sub["dbgg_pct_pib"]), 2),
        "conta_juros_fim_pct_pib": fmt_round(safe_last(sub_q["nfsp_juros_12m_fim_tri_pct_pib"]), 2),
        "destaque_acerto": ep["destaque_acerto"],
        "destaque_erro": ep["destaque_erro"],
    })

df_b3 = pd.DataFrame(rows_b3)
df_b3.to_csv(RES_DIR / "bloco3_anatomia_5episodios.csv", index=False)
t_b3_ms = (time.perf_counter() - t0_b3) * 1000.0


# =============================================================================
# BLOCO 4 — SIMULACAO COMPARADA DE 4 MODELOS DE BANCO CENTRAL (2027-2036)
# =============================================================================

t0_b4 = time.perf_counter()

# Baseline real de fim de 2026 (auditado pelo Agente 1)
BASE_2026 = {
    "selic": 13.75,
    "ipca": 4.82,
    "focus": 5.47,
    "meta": 3.00,
    "dbgg": 83.70,
    "spread": 20.88,
    "inadimplencia": 4.26,
    "fbkf": 16.22,
    "ind_va": 13.58,
    "primario": -0.35,  # RTN 2026 ~ -0,27% a -0,38% PIB
    "hiato": 0.40,      # Economia levemente aquecida (desemprego 5,1% e servicos 5,4%)
    "g_pot": 2.10,      # Crescimento potencial base Brasil (% a.a.)
}

MODELOS_BC = {
    "BC1_Hawkish_Estrito": {
        "nome": "BC-1: Hawkish Estrito",
        "meta": 3.00,
        "phi_pi": 2.20,
        "phi_y": 0.10,
        "rho": 0.72,
        "viola_taylor": False,
        "juro_bias_exog": 0.00,
        "delta_spread_alvo": 0.00,     # sem agenda de spread
        "macroprud_efeito_inad": 0.00, # sem macroprudencial ativo
        "prim_alvo": -0.30,            # fiscal inercial (sem coordenacao)
        "gnd4_extra": 0.00,
        "ptf_extra": 0.00,
        "credito_dir_impulso": 0.00,
    },
    "BC2_Mandato_Dual_Flexivel": {
        "nome": "BC-2: Mandato Dual Flexivel",
        "meta": 3.50,
        "phi_pi": 1.55,
        "phi_y": 0.65,
        "rho": 0.82,
        "viola_taylor": False,
        "juro_bias_exog": 0.00,
        "delta_spread_alvo": 0.00,
        "macroprud_efeito_inad": -0.15,
        "prim_alvo": -0.30,
        "gnd4_extra": 0.00,
        "ptf_extra": 0.00,
        "credito_dir_impulso": 0.00,
    },
    "BC3_Desenvolvimentista": {
        "nome": "BC-3: Desenvolvimentista / Intervencionista",
        "meta": 4.50,
        "phi_pi": 0.85,  # Viola o Principio de Taylor (< 1.0)
        "phi_y": 0.80,
        "rho": 0.78,
        "viola_taylor": True,
        "juro_bias_exog": -2.00,       # Compressao ativa da Selic
        "delta_spread_alvo": -2.50,    # Credito direcionado subsidiado
        "macroprud_efeito_inad": 0.35, # Afrouxamento prudencial eleva risco de carteira
        "prim_alvo": -1.20,            # Sem ancora fiscal
        "gnd4_extra": 0.45,            # Expansao de gasto/credito sem contrapartida fiscal
        "ptf_extra": 0.00,
        "credito_dir_impulso": 0.55,
    },
    "BC4_Nova_Geracao_Integrado": {
        "nome": "BC-4: Nova Geracao Integrado (Tinbergen)",
        "meta": 3.25,                  # Meta continua flexivel (faixa 3,0%-3,5%)
        "phi_pi": 1.70,
        "phi_y": 0.50,
        "rho": 0.80,
        "viola_taylor": False,
        "juro_bias_exog": 0.00,
        "delta_spread_alvo": -6.00,    # Open Finance + Drex + marco de garantias (-6 p.p.)
        "macroprud_efeito_inad": -0.95,# Macroprudencial contraciclico + cadastro positivo
        "prim_alvo": 0.85,             # Coordenacao fiscal crivel (corte renuncias/eficiencia)
        "gnd4_extra": 0.35,            # Preserva/amplia investimento publico estruturante
        "ptf_extra": 0.45,             # Ganho gradual de alocacao/credito produtivo
        "credito_dir_impulso": 0.00,
    },
}


def simular_modelo_bc(cfg: dict, escola: str, n_anos: int = 10):
    """
    Simula 40 trimestres (2027Q1-2036Q4) e agrega em 10 anos (2027-2036)
    sob dois fechamentos macroestruturais explicitos e simetricos:
      - 'SFC' (Pos-Keynesiano): demanda/credito dominantes, baixo premio fiscal,
        menor sensibilidade a desancoragem de expectativas, histerese produtiva em recessao.
      - 'NK' (Novo-Keynesiano BCB): expectativas forward-looking com risco de desancoragem
        quando phi_pi < 1, premio de risco fiscal endogeno elevado, crowding-out e repasse cambial.
    """
    assert escola in ("SFC", "NK")

    # Parametros diferenciados por escola (explicitados no relatorio!)
    if escola == "SFC":
        r_star_base = 4.20       # Juro neutro menor sob leitura pos-keynesiana (convencao monetaria)
        phi_d_risk = 0.025       # Baixa sensibilidade do juro neutro a DBGG
        is_r_elast = 0.36        # Alta sensibilidade do hiato ao juro real (custo financeiro)
        is_spread_elast = 0.14   # Forte efeito do spread/credito sobre atividade e FBKF
        is_fiscal_mult = 0.90    # Multiplicador fiscal/demanda mais elevado
        pc_expect_w = 0.45       # Inflacao mais inercial/custos do que expectativas puras
        pc_hiato = 0.22          # Curva de Phillips mais plana
        pc_fx = 0.070            # Repasse cambial moderado
        fx_risk_sens = 0.18      # Depreciacao cambial moderada por risco fiscal/monetario
        histerese_k = 0.14       # Histerese: recessoes/juro alto destroem crescimento potencial
        fbkf_r_sens = 0.28       # FBKF muito sensivel ao juro real
        fbkf_spread_sens = 0.20  # FBKF sensivel ao spread bancario
        fbkf_gnd4_ci = 0.85      # Crowding-in forte do GND 4
    else:  # NK
        r_star_base = 4.95       # Juro neutro estrutural mais alto (baixa poupanca/risco Brasil)
        phi_d_risk = 0.085       # Sensibilidade relevante do juro neutro a DBGG (premio fiscal)
        is_r_elast = 0.28        # Sensibilidade moderada do hiato ao juro real
        is_spread_elast = 0.11   # Efeito do spread/credito relevante
        is_fiscal_mult = 0.40    # Multiplicador fiscal menor (crowding-out)
        pc_expect_w = 0.68       # Expectativas forward-looking dominantes
        pc_hiato = 0.34          # Curva de Phillips mais inclinada
        pc_fx = 0.110            # Repasse cambial mais alto sob desancoragem
        fx_risk_sens = 0.50      # Cambio reage fortemente a dominancia/desancoragem
        histerese_k = 0.04       # Histerese baixa
        fbkf_r_sens = 0.20
        fbkf_spread_sens = 0.17
        fbkf_gnd4_ci = 0.35      # Crowding-in modesto

    # Estados iniciais (2026Q4)
    selic = BASE_2026["selic"]
    ipca = BASE_2026["ipca"]
    focus = BASE_2026["focus"]
    dbgg = BASE_2026["dbgg"]
    spread = BASE_2026["spread"]
    inad = BASE_2026["inadimplencia"]
    fbkf = BASE_2026["fbkf"]
    hiato = BASE_2026["hiato"]
    g_pot = BASE_2026["g_pot"]
    pib_idx = 100.0
    r40_idx = 100.0
    primario = BASE_2026["primario"]
    fx_dev = 0.0
    # Taxa real implicita inicial da DBGG calibrada ao dado BCB 2026:
    # Juros nominais 8,99% PIB / DBGG 83,7% = 10,74% nominal -> ~5,65% real (cerca de 0,68x Selic real)
    r_efet_div = 5.65

    meta = cfg["meta"]
    n_q = n_anos * 4
    traj_anual = []

    buf = []
    for q in range(1, n_q + 1):
        ano = 2026 + ((q - 1) // 4) + 1
        frac = min(1.0, q / 12.0)        # transicao em 3 anos para fiscal/reformas
        frac_sp = min(1.0, q / 16.0)     # transicao em 4 anos para spread/macroprudencial

        # 1. Trajetoria do spread bancario e fiscal
        spread_alvo = BASE_2026["spread"] + cfg["delta_spread_alvo"] * frac_sp
        spread = 0.80 * spread + 0.20 * (spread_alvo + 0.55 * (inad - BASE_2026["inadimplencia"]))
        spread = float(np.clip(spread, 10.0, 30.0))

        prim_estrut = BASE_2026["primario"] + (cfg["prim_alvo"] - BASE_2026["primario"]) * frac
        primario = prim_estrut + 0.18 * hiato

        # 2. Premio de risco fiscal e juro real neutro endogeno r*
        d_diff = dbgg - BASE_2026["dbgg"]
        risk_fiscal = phi_d_risk * (d_diff if d_diff <= 15.0 else 15.0 + 0.50 * (d_diff - 15.0))
        cred_bonus = -0.75 * frac if (cfg["prim_alvo"] >= 0.5 and not cfg["viola_taylor"]) else 0.0
        taylor_pen = (1.50 * frac if escola == "NK" else 0.30 * frac) if cfg["viola_taylor"] else 0.0
        r_star = float(np.clip(r_star_base + risk_fiscal + cred_bonus + taylor_pen, 2.5, 9.5))

        # 3. Expectativas de inflacao (Focus 12m) — estacionaria sob phi_pi > 1, desancorada sob phi_pi < 1
        if cfg["viola_taylor"]:
            if escola == "NK":
                # Violacao do Principio de Taylor (phi_pi < 1) sem ancora fiscal gera espiral de desancoragem
                focus_alvo = min(15.5, ipca + 0.65 + 0.16 * max(0.0, ipca - 4.0) + 0.05 * max(0.0, d_diff))
                w_f = 0.20
            else:
                # Em SFC, desancoragem e contida pelo regime de custos/conflito moderado
                focus_alvo = 0.62 * ipca + 0.38 * meta + 0.55
                w_f = 0.24
        else:
            # Regime crivel (phi_pi > 1): expectativa ancora na meta + pequeno premio se DBGG > 95%
            premio_fisc_exp = max(0.0, (dbgg - 95.0) * (0.045 if escola == "NK" else 0.012))
            cred_ancora = 0.52 + 0.08 * min(1.5, cfg["phi_pi"] - 1.0) + (0.08 if cfg["prim_alvo"] >= 0.5 else 0.0)
            cred_ancora = min(0.75, cred_ancora)
            focus_alvo = cred_ancora * (meta + premio_fisc_exp) + (1.0 - cred_ancora) * ipca
            w_f = 0.28

        focus = (1.0 - w_f) * focus + w_f * focus_alvo
        focus = float(np.clip(focus, 2.2, 16.5))
        desvio_focus = focus - meta

        # 4. Funcao de reacao do Banco Central (Regra de Taylor)
        i_star = (
            meta
            + r_star
            + cfg["phi_pi"] * desvio_focus
            + cfg["phi_y"] * hiato
            + cfg["juro_bias_exog"] * min(1.0, q / 8.0)
        )
        i_star = float(np.clip(i_star, 4.5, 22.0))
        selic = cfg["rho"] * selic + (1.0 - cfg["rho"]) * i_star
        selic = float(np.clip(selic, 5.0, 22.0))

        # Juros reais (ex-ante e ex-post)
        r_exante = ((1.0 + selic / 100.0) / (1.0 + focus / 100.0) - 1.0) * 100.0
        r_expost = ((1.0 + selic / 100.0) / (1.0 + ipca / 100.0) - 1.0) * 100.0

        # 5. Cambio (depreciacao trimestral impulsionada por diferencial de juros reais e risco)
        d_fx = (
            -0.42 * (r_exante - r_star)
            + fx_risk_sens * (0.35 * max(0.0, desvio_focus) + 0.04 * max(0.0, d_diff))
            + (1.50 * fx_risk_sens if cfg["viola_taylor"] else 0.0)
        )
        d_fx = float(np.clip(d_fx, -3.5, 6.5))
        fx_dev = 0.85 * fx_dev + d_fx

        # 6. Curva IS (Hiato do PIB)
        impulso_fiscal = (BASE_2026["primario"] - prim_estrut) + 0.60 * cfg["gnd4_extra"] * frac
        impulso_spread = -(spread - BASE_2026["spread"])
        drag_inflacao = -max(0.0, ipca - 5.5) * (0.20 if escola == "NK" else 0.07)
        hiato_alvo = (
            -is_r_elast * (r_exante - r_star_base)
            + is_spread_elast * impulso_spread
            + is_fiscal_mult * impulso_fiscal
            + 0.45 * cfg["credito_dir_impulso"] * min(1.0, q / 8.0)
            + drag_inflacao
        )
        hiato = 0.72 * hiato + 0.28 * hiato_alvo
        hiato = float(np.clip(hiato, -5.5, 5.0))

        # 7. Curva de Phillips (IPCA 12m)
        ipca_alvo = (
            (1.0 - pc_expect_w) * ipca
            + pc_expect_w * focus
            + pc_hiato * hiato
            + pc_fx * d_fx
        )
        ipca = 0.65 * ipca + 0.35 * ipca_alvo
        ipca = float(np.clip(ipca, 2.0, 16.5))

        # 8. Taxa de Investimento (FBKF/PIB) e Crescimento Potencial (com Histerese e PTF)
        fbkf_alvo = (
            BASE_2026["fbkf"]
            - fbkf_r_sens * (r_exante - 7.50)
            + fbkf_spread_sens * (-(spread - BASE_2026["spread"]))
            + fbkf_gnd4_ci * cfg["gnd4_extra"] * frac
            + 0.28 * hiato
            + 0.70 * cfg["ptf_extra"] * frac
            - max(0.0, ipca - 6.5) * (0.28 if escola == "NK" else 0.09)
        )
        fbkf = 0.80 * fbkf + 0.20 * fbkf_alvo
        fbkf = float(np.clip(fbkf, 12.5, 24.5))

        g_pot = (
            BASE_2026["g_pot"]
            + cfg["ptf_extra"] * frac
            + 0.16 * (fbkf - BASE_2026["fbkf"])
            + histerese_k * min(0.0, hiato)
        )
        g_pot = float(np.clip(g_pot, 0.9, 4.5))

        g_pib_aa = g_pot + 0.55 * (hiato - (buf[-1]["hiato"] if buf else BASE_2026["hiato"])) * 1.0 + 0.20 * hiato
        g_pib_aa = float(np.clip(g_pib_aa, -3.0, 6.0))
        pib_idx *= (1.0 + g_pib_aa / 100.0) ** 0.25

        # 9. Inadimplencia Bancaria Total (%)
        custo_cred_diff = (r_expost - 8.50) + 0.38 * (spread - BASE_2026["spread"])
        inad_alvo = (
            BASE_2026["inadimplencia"]
            + 0.15 * custo_cred_diff
            - 0.28 * hiato
            + cfg["macroprud_efeito_inad"] * frac_sp
            + 0.08 * max(0.0, ipca - 6.0)
        )
        inad = 0.82 * inad + 0.18 * inad_alvo
        inad = float(np.clip(inad, 1.8, 8.0))

        # 10. Dinamica Exata da DBGG (% PIB) calibrada a taxa implicita real observada no BCB (0,68x Selic real)
        r_div_marg = 0.68 * r_expost + 0.35 + (0.03 * max(0.0, d_diff) if escola == "NK" else 0.008 * max(0.0, d_diff))
        r_efet_div = 0.80 * r_efet_div + 0.20 * r_div_marg
        r_q = (1.0 + r_efet_div / 100.0) ** 0.25 - 1.0
        g_q = (1.0 + g_pib_aa / 100.0) ** 0.25 - 1.0
        dbgg = dbgg * ((1.0 + r_q) / (1.0 + g_q)) - (primario / 4.0)
        dbgg = float(np.clip(dbgg, 45.0, 145.0))

        # 11. Renda Real dos 40% Mais Pobres (indice 2026 = 100)
        g_r40_aa = (
            0.92 * g_pib_aa
            - 0.45 * max(0.0, ipca - 4.5)   # imposto inflacionario regressivo
            - 0.24 * (inad - BASE_2026["inadimplencia"])
            + (0.25 * frac if cfg["gnd4_extra"] > 0 and not cfg["viola_taylor"] else 0.0)
        )
        r40_idx *= (1.0 + g_r40_aa / 100.0) ** 0.25

        buf.append({
            "ano": ano,
            "q": q,
            "selic": selic,
            "ipca": ipca,
            "focus": focus,
            "desvio_focus": desvio_focus,
            "r_exante": r_exante,
            "r_expost": r_expost,
            "r_star": r_star,
            "hiato": hiato,
            "g_pib_aa": g_pib_aa,
            "pib_idx": pib_idx,
            "fbkf": fbkf,
            "spread": spread,
            "inad": inad,
            "dbgg": dbgg,
            "primario": primario,
            "r40_idx": r40_idx,
        })

        if q % 4 == 0:
            yr_slice = buf[-4:]
            traj_anual.append({
                "modelo_bc": cfg["nome"],
                "codigo_bc": "",  # preenchido fora
                "escola": escola,
                "ano": ano,
                "meta_pct": meta,
                "ipca_pct": fmt_round(np.mean([x["ipca"] for x in yr_slice]), 2),
                "focus_pct": fmt_round(np.mean([x["focus"] for x in yr_slice]), 2),
                "desvio_expectativa_pp": fmt_round(np.mean([x["desvio_focus"] for x in yr_slice]), 2),
                "selic_nominal_pct": fmt_round(np.mean([x["selic"] for x in yr_slice]), 2),
                "selic_real_exante_pct": fmt_round(np.mean([x["r_exante"] for x in yr_slice]), 2),
                "selic_real_expost_pct": fmt_round(np.mean([x["r_expost"] for x in yr_slice]), 2),
                "r_star_pct": fmt_round(np.mean([x["r_star"] for x in yr_slice]), 2),
                "spread_pp": fmt_round(np.mean([x["spread"] for x in yr_slice]), 2),
                "inadimplencia_pct": fmt_round(np.mean([x["inad"] for x in yr_slice]), 2),
                "pib_cresc_pct": fmt_round(np.mean([x["g_pib_aa"] for x in yr_slice]), 2),
                "pib_idx_2026_100": fmt_round(yr_slice[-1]["pib_idx"], 2),
                "fbkf_pct_pib": fmt_round(np.mean([x["fbkf"] for x in yr_slice]), 2),
                "primario_pct_pib": fmt_round(np.mean([x["primario"] for x in yr_slice]), 2),
                "dbgg_pct_pib": fmt_round(yr_slice[-1]["dbgg"], 2),
                "renda_40p_idx_2026_100": fmt_round(yr_slice[-1]["r40_idx"], 2),
            })

    return traj_anual


rows_traj = []
rows_2036 = []

for cod, cfg in MODELOS_BC.items():
    for esc in ("SFC", "NK"):
        tr = simular_modelo_bc(cfg, esc, n_anos=10)
        for item in tr:
            item["codigo_bc"] = cod
            rows_traj.append(item)
        # Resumo 2036 (mais medias 2027-2036)
        last = dict(tr[-1])
        last["ipca_medio_10a_pct"] = fmt_round(np.mean([x["ipca_pct"] for x in tr]), 2)
        last["selic_real_media_10a_pct"] = fmt_round(np.mean([x["selic_real_exante_pct"] for x in tr]), 2)
        last["pib_cresc_medio_10a_pct"] = fmt_round(np.mean([x["pib_cresc_pct"] for x in tr]), 2)
        last["pib_acumulado_pct"] = fmt_round(last["pib_idx_2026_100"] - 100.0, 2)
        last["renda_40p_acumulada_pct"] = fmt_round(last["renda_40p_idx_2026_100"] - 100.0, 2)
        rows_2036.append(last)

df_traj = pd.DataFrame(rows_traj)
df_2036 = pd.DataFrame(rows_2036)

# Adicionar diferenca de PIB e DBGG em relacao ao BC-1 dentro de cada escola
for esc in ("SFC", "NK"):
    ref_pib = float(df_2036[(df_2036["codigo_bc"] == "BC1_Hawkish_Estrito") & (df_2036["escola"] == esc)]["pib_idx_2026_100"].iloc[0])
    ref_dbgg = float(df_2036[(df_2036["codigo_bc"] == "BC1_Hawkish_Estrito") & (df_2036["escola"] == esc)]["dbgg_pct_pib"].iloc[0])
    mask = df_2036["escola"] == esc
    df_2036.loc[mask, "delta_pib_vs_bc1_pp"] = np.round(df_2036.loc[mask, "pib_idx_2026_100"] - ref_pib, 2)
    df_2036.loc[mask, "delta_dbgg_vs_bc1_pp"] = np.round(df_2036.loc[mask, "dbgg_pct_pib"] - ref_dbgg, 2)

df_traj.to_csv(RES_DIR / "bloco4_trajetorias_4modelos_bc.csv", index=False)
df_2036.to_csv(RES_DIR / "bloco4_simulacao_4modelos_bc_2036.csv", index=False)
t_b4_ms = (time.perf_counter() - t0_b4) * 1000.0


# =============================================================================
# EXPORTACAO CONSOLIDADA JSON (PARA AUDITORIA E PORTAL/SIMULADOR WEB)
# =============================================================================

t_total_ms = (time.perf_counter() - t0_total) * 1000.0

def df_to_clean_records(df: pd.DataFrame):
    return json.loads(df.to_json(orient="records"))

payload = {
    "meta": {
        "estudo": "07_banco_central_1989_2026",
        "seed": SEED,
        "tempo_execucao_ms": {
            "bloco1": round(t_b1_ms, 2),
            "bloco2": round(t_b2_ms, 2),
            "bloco3": round(t_b3_ms, 2),
            "bloco4": round(t_b4_ms, 2),
            "total": round(t_total_ms, 2),
        },
        "alertas_metodologicos": [
            "Cobertura 2026 parcial (IPCA/Servicos/Monitorados ate nov/2026; Focus/Selic ate dez/2026; DBGG/Spread/Inadimplencia ate out/2026; PIB trimestral ate 2026Q3).",
            "BCB 1839 (compromissadas_m3_*) mede apenas compromissadas em poder do publico nao-financeiro (R$ 161,2 bi / 1,19% PIB em out/2026), NAO o total de operacoes compromissadas do BCB com bancos.",
            "Swap DI-Pre 360d encerra em nov/2025; juro real ex-ante continuo ate dez/2026 usa Selic Meta deflacionada pelo Focus 12m.",
            "DBGG (BCB 13762) inicia em dez/2006; especificacoes com delta_DBGG na Regra de Taylor cobrem 2007Q1-2026Q3 (T=79), enquanto o nucleo completo cobre 2002Q1-2026Q3 (T=99).",
            "Regra de arredondamento 2011: IPCA 6,50% (2 casas decimais) cumpriu oficialmente a meta (18/26 metas cumpridas em 1999-2024; Meta Continua descumprida em jun/2025, retorno em nov-dez/2025).",
        ],
    },
    "bloco1_scorecard_8fases": df_to_clean_records(df_b1),
    "bloco2_taylor_estimacoes": df_to_clean_records(df_b2),
    "bloco2_desvio_por_gestao": df_to_clean_records(desvio_por_gestao),
    "bloco2_maiores_desvios": df_to_clean_records(df_desvios),
    "bloco2_selic_vs_taylor_trimestral": df_to_clean_records(df_taylor_ts),
    "bloco3_anatomia_5episodios": df_to_clean_records(df_b3),
    "bloco4_baseline_2026": BASE_2026,
    "bloco4_simulacao_2036": df_to_clean_records(df_2036),
    "bloco4_trajetorias_anuais": df_to_clean_records(df_traj),
}

with open(RES_DIR / "resultados_estudo07.json", "w", encoding="utf-8") as f:
    json.dump(payload, f, ensure_ascii=False, indent=2)

# =============================================================================
# IMPRESSAO DE DIAGNOSTICO AUDITAVEL NO CONSOLE
# =============================================================================

print("=== ESTUDO 07: BANCO CENTRAL DO BRASIL (1989-2026) CONCLUIDO ===")
print(f"Tempo total: {t_total_ms:.1f} ms (B1={t_b1_ms:.1f}, B2={t_b2_ms:.1f}, B3={t_b3_ms:.1f}, B4={t_b4_ms:.1f})")
print("\n--- BLOCO 1: SCORECARD 8 FASES ---")
print(df_b1[[
    "codigo", "n_meses", "ipca_12m_media_pct", "ipca_servicos_12m_media_pct",
    "ipca_monitorados_12m_media_pct", "desvio_focus_meta_media_pp",
    "selic_meta_media_pct", "juro_real_exante_selic_media_pct",
    "reservas_fim_usd_bi", "inadimplencia_total_media_pct", "pib_anual_medio_pct", "pib_trim_anualizado_pct"
]].to_string(index=False))

print("\n--- BLOCO 2: REGRA DE TAYLOR (PARAMETROS DE LONGO PRAZO) ---")
print(df_b2[[
    "modelo", "T", "metodo", "rho", "alpha_lp", "phi_pi_lp", "se_phi_pi_lp",
    "p_taylor_phi_gt_1", "phi_y_lp", "se_phi_y_lp", "phi_e_lp", "phi_d_lp", "r2", "rmse_pp"
]].to_string(index=False))

print("\n--- BLOCO 2: DESVIO MEDIO A REGRA DINAMICA POR GESTAO ---")
print(desvio_por_gestao.to_string(index=False))

print("\n--- BLOCO 2: TOP 5 MAIS APERTADO & TOP 5 MAIS FROUXO ---")
print(df_desvios.iloc[[0, 1, 2, 3, 4, 10, 11, 12, 13, 14]][[
    "tipo_desvio", "trimestre", "presidente", "selic_observada_pct", "selic_taylor_dinamica_pct", "desvio_dinamico_pp", "desvio_focus_pp", "hiato_hp_pct"
]].to_string(index=False))

print("\n--- BLOCO 4: SIMULACAO 4 MODELOS DE BC EM 2036 (SFC vs NK) ---")
print(df_2036[[
    "codigo_bc", "escola", "ipca_pct", "desvio_expectativa_pp", "selic_nominal_pct",
    "selic_real_exante_pct", "inadimplencia_pct", "pib_acumulado_pct",
    "fbkf_pct_pib", "dbgg_pct_pib", "renda_40p_acumulada_pct"
]].to_string(index=False))
