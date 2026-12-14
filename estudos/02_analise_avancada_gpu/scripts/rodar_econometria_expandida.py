# -*- coding: utf-8 -*-
"""
Estudo 02 — Análise Econométrica Expandida e Diagnóstico Estrutural (Brasil, 1989–2026)
Agente 2 (Econometrista e Modelador)

Execução 100% offline e reproduzível exclusivamente a partir de dados/processed/:
  - painel_trimestral_expandido.csv
  - painel_anual_expandido.csv
  - painel_internacional_wdi_pwt.csv
  - painel_trabalho_estrutural_ibge.csv
  - painel_mensal_bcb.csv (apenas para rendimento médio real habitual trimestral no Bloco 4)

Implementa os 4 blocos do Entregável 1:
  Bloco 1: SVAR-X e Projeções Locais com Controles Externos (IC-Br US$, Termos de Troca,
           FEDFUNDS, EMBI+) vs. Sem Controles Externos (comparação direta com Piloto 01).
  Bloco 2: Política Fiscal Real (Investimento Público GND 4 vs. Total contaminado por GND 5,
           Resultado Primário convencionado) e Canal de Crédito (Livre, Direcionado, Spread).
  Bloco 3: Diagnóstico Internacional Comparado (1990–2024, 7 países: BRA, KOR, CHN, POL,
           CHL, MEX, USA) — convergência PPC, PTF (PWT 11.0), investimento, indústria e P&D.
  Bloco 4: Mercado de Trabalho Estrutural (2012Q1–2026Q3) — quebras estruturais pré/pós-2017
           (Reforma Trabalhista) e pós-2020 (Pandemia) controlando por ciclo do PIB e sazonalidade.
"""

from __future__ import annotations

import json
import math
import time
from pathlib import Path
from typing import Any, Dict, List, Tuple

import numpy as np
import pandas as pd
from scipy import stats


SEED = 202502
ROOT_DIR = Path(__file__).resolve().parents[3]
DATA_DIR = ROOT_DIR / "dados" / "processed"
STUDY_DIR = ROOT_DIR / "estudos" / "02_analise_avancada_gpu"
OUT_DIR = STUDY_DIR / "resultados"
OUT_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# UTILITÁRIOS ECONOMÉTRICOS (HAC NEWEY-WEST, FILTRO HP, VARX / SVAR-X)
# =============================================================================
def ols_hac(y: np.ndarray, X: np.ndarray, bandwidth: int) -> Dict[str, Any]:
    """MQO com matriz de covariância HAC de Newey-West (kernel de Bartlett) e ajuste T/(T-k)."""
    T, k = X.shape
    XtX_inv = np.linalg.pinv(X.T @ X)
    beta = XtX_inv @ (X.T @ y)
    u = y - X @ beta
    Xu = X * u[:, None]

    S = Xu.T @ Xu
    for ell in range(1, max(0, bandwidth) + 1):
        w = 1.0 - ell / (bandwidth + 1.0)
        G = Xu[ell:].T @ Xu[:-ell]
        S += w * (G + G.T)

    dof = max(1, T - k)
    V = (T / float(dof)) * (XtX_inv @ S @ XtX_inv)
    se = np.sqrt(np.maximum(np.diag(V), 1e-18))
    t_stats = beta / se
    p_vals = 2.0 * (1.0 - stats.t.cdf(np.abs(t_stats), df=dof))
    ss_res = float(np.dot(u, u))
    ss_tot = float(np.dot(y - y.mean(), y - y.mean()))
    r2 = 1.0 - ss_res / max(ss_tot, 1e-18)
    adj_r2 = 1.0 - (1.0 - r2) * (T - 1.0) / dof
    return {
        "beta": beta,
        "se": se,
        "t": t_stats,
        "p": p_vals,
        "r2": r2,
        "adj_r2": adj_r2,
        "n": T,
        "k": k,
        "resid": u,
    }


def hp_filter_cycle(y: np.ndarray, lamb: float = 1600.0) -> Tuple[np.ndarray, np.ndarray]:
    """Filtro Hodrick-Prescott exato para frequência trimestral (lambda=1600)."""
    T = len(y)
    D = np.zeros((T - 2, T), dtype=np.float64)
    for i in range(T - 2):
        D[i, i] = 1.0
        D[i, i + 1] = -2.0
        D[i, i + 2] = 1.0
    A = np.eye(T) + lamb * (D.T @ D)
    trend = np.linalg.solve(A, y)
    cycle = y - trend
    return trend, cycle


def fit_varx_cholesky(
    Y: np.ndarray,
    X_exog: np.ndarray | None,
    p: int = 1,
    exog_lags: int = 1,
    horizon: int = 12,
    n_boot: int = 800,
    seed: int = SEED,
) -> Dict[str, Any]:
    """
    Estima SVAR-X(p): Y_t = c + sum_{j=1}^p A_j Y_{t-j} + sum_{l=0}^{exog_lags} G_l X_{t-l} + u_t
    com identificação recursiva de Cholesky para os choques domésticos e bootstrap residual.
    """
    T, K = Y.shape
    start = max(p, exog_lags if X_exog is not None else 0)
    T_eff = T - start
    Y_dep = Y[start:]

    def build_X(Y_mat: np.ndarray) -> np.ndarray:
        cols = [np.ones((T_eff, 1), dtype=np.float64)]
        for lag in range(1, p + 1):
            cols.append(Y_mat[start - lag: T - lag])
        if X_exog is not None:
            for lag in range(0, exog_lags + 1):
                cols.append(X_exog[start - lag: T - lag])
        return np.hstack(cols)

    X_reg = build_X(Y)
    B, _, _, _ = np.linalg.lstsq(X_reg, Y_dep, rcond=None)
    U = Y_dep - X_reg @ B
    dof = T_eff - X_reg.shape[1]
    Sigma_u = (U.T @ U) / dof

    c = B[0]
    A_list = [B[1 + j * K: 1 + (j + 1) * K, :].T for j in range(p)]
    G_block = B[1 + p * K:, :] if X_exog is not None else None

    # Estabilidade
    comp = np.zeros((K * p, K * p), dtype=np.float64)
    for j in range(p):
        comp[:K, j * K: (j + 1) * K] = A_list[j]
    if p > 1:
        comp[K:, : K * (p - 1)] = np.eye(K * (p - 1))
    max_root = float(np.max(np.abs(np.linalg.eigvals(comp))))

    def irf_from_A_S(A_l: List[np.ndarray], S: np.ndarray) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
        P = np.linalg.cholesky(S)
        Phi = np.zeros((horizon + 1, K, K))
        Phi[0] = np.eye(K)
        for h in range(1, horizon + 1):
            acc = np.zeros((K, K))
            for j in range(1, min(h, p) + 1):
                acc += Phi[h - j] @ A_l[j - 1]
            Phi[h] = acc
        Theta = np.einsum("hij,jk->hik", Phi, P)
        Psi = np.cumsum(Theta, axis=0)
        return Theta, Psi, P

    Theta, Psi, P = irf_from_A_S(A_list, Sigma_u)

    # Bootstrap residual preservando exógenas fixas
    rng = np.random.default_rng(seed)
    U_c = U - U.mean(axis=0, keepdims=True)
    A_stack = np.hstack(A_list)
    exog_contrib = (X_reg[:, 1 + p * K:] @ G_block) if X_exog is not None else np.zeros((T_eff, K))

    boot_psi = np.empty((n_boot, horizon + 1, K, K), dtype=np.float64)
    acc = 0
    attempts = 0
    while acc < n_boot and attempts < n_boot * 3:
        attempts += 1
        idx = rng.integers(0, T_eff, size=T_eff)
        U_s = U_c[idx]
        Y_s = np.empty((T, K), dtype=np.float64)
        Y_s[:start] = Y[:start]
        for t in range(start, T):
            lags_vec = np.concatenate([Y_s[t - j] for j in range(1, p + 1)])
            Y_s[t] = c + A_stack @ lags_vec + exog_contrib[t - start] + U_s[t - start]
        X_s = build_X(Y_s)
        B_s, _, _, _ = np.linalg.lstsq(X_s, Y_s[start:], rcond=None)
        U_hat = Y_s[start:] - X_s @ B_s
        S_s = (U_hat.T @ U_hat) / dof
        A_s = [B_s[1 + j * K: 1 + (j + 1) * K, :].T for j in range(p)]
        comp_s = np.zeros((K * p, K * p))
        for j in range(p):
            comp_s[:K, j * K: (j + 1) * K] = A_s[j]
        if p > 1:
            comp_s[K:, : K * (p - 1)] = np.eye(K * (p - 1))
        if np.max(np.abs(np.linalg.eigvals(comp_s))) >= 0.999:
            continue
        try:
            _, Psi_s, _ = irf_from_A_S(A_s, S_s)
        except np.linalg.LinAlgError:
            continue
        boot_psi[acc] = Psi_s
        acc += 1

    boot_psi = boot_psi[:acc]
    return {
        "T_eff": int(T_eff),
        "p": p,
        "max_root": round(max_root, 4),
        "P_diag": [round(float(P[k, k]), 4) for k in range(K)],
        "Psi": Psi,
        "q05": np.percentile(boot_psi, 5, axis=0),
        "q16": np.percentile(boot_psi, 16, axis=0),
        "q84": np.percentile(boot_psi, 84, axis=0),
        "q95": np.percentile(boot_psi, 95, axis=0),
        "boot_accepted": int(acc),
    }


def run_lp_single(
    df: pd.DataFrame,
    resp_level_col: str,
    shock_col: str,
    contemp_cols: List[str],
    lag_cols: List[str],
    horizon: int = 12,
    n_lags: int = 2,
    scale: float = 1.0,
    level_is_diff_target: bool = False,
) -> List[Dict[str, Any]]:
    """
    Projeções Locais de Jordà (HAC Newey-West):
      Se level_is_diff_target=False: y_{t+h} - y_{t-1} (acumulado de variável em 100*ln ou nível)
      Se level_is_diff_target=True:  y_{t+h} - y_{t-1} onde y já está em p.p. (ex.: DBGG, Spread)
    """
    all_cols = list(dict.fromkeys([resp_level_col, shock_col] + contemp_cols + lag_cols))
    # Trabalha sobre índice contíguo no recorte válido
    valid = df.dropna(subset=[resp_level_col]).reset_index(drop=True)
    T_all = len(valid)
    y_lvl = valid[resp_level_col].values.astype(np.float64)
    x_vec = valid[shock_col].values.astype(np.float64)
    Z_mat = valid[contemp_cols].values.astype(np.float64) if contemp_cols else np.empty((T_all, 0))
    W_mat = valid[lag_cols].values.astype(np.float64) if lag_cols else np.empty((T_all, 0))

    rows = []
    for h in range(0, horizon + 1):
        ts_list = []
        for t in range(max(1, n_lags), T_all - h):
            # Checar se nenhum regressor ou target é NaN
            if np.isnan(y_lvl[t + h]) or np.isnan(y_lvl[t - 1]) or np.isnan(x_vec[t]):
                continue
            if Z_mat.shape[1] > 0 and np.any(np.isnan(Z_mat[t])):
                continue
            bad_lag = False
            for ell in range(1, n_lags + 1):
                if W_mat.shape[1] > 0 and np.any(np.isnan(W_mat[t - ell])):
                    bad_lag = True
                    break
            if not bad_lag:
                ts_list.append(t)

        ts = np.array(ts_list, dtype=int)
        if len(ts) < 20:
            continue
        dep = y_lvl[ts + h] - y_lvl[ts - 1]
        cols = [np.ones((len(ts), 1)), x_vec[ts, None]]
        if Z_mat.shape[1] > 0:
            cols.append(Z_mat[ts])
        for ell in range(1, n_lags + 1):
            if W_mat.shape[1] > 0:
                cols.append(W_mat[ts - ell])
        X = np.hstack(cols)
        bw = max(h + 1, int(math.floor(4.0 * (len(ts) / 100.0) ** (2.0 / 9.0))))
        fit = ols_hac(dep, X, bandwidth=bw)
        est = float(fit["beta"][1] * scale)
        se = float(fit["se"][1] * scale)
        t_v = float(fit["t"][1])
        p_v = float(fit["p"][1])
        rows.append({
            "horizonte": h,
            "n_obs": int(len(ts)),
            "bw": int(bw),
            "beta": round(est, 4),
            "se_hac": round(se, 4),
            "t_stat": round(t_v, 3),
            "p_val": round(p_v, 4),
            "ic68_low": round(est - 1.0 * se, 4),
            "ic68_high": round(est + 1.0 * se, 4),
            "ic90_low": round(est - 1.6449 * se, 4),
            "ic90_high": round(est + 1.6449 * se, 4),
        })
    return rows


# =============================================================================
# CARREGAMENTO E PREPARAÇÃO DOS PAINÉIS DA FASE 2
# =============================================================================
def load_phase2_data() -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    df_q_full = pd.read_csv(DATA_DIR / "painel_trimestral_expandido.csv")
    df_a = pd.read_csv(DATA_DIR / "painel_anual_expandido.csv")
    df_intl = pd.read_csv(DATA_DIR / "painel_internacional_wdi_pwt.csv")
    df_lab = pd.read_csv(DATA_DIR / "painel_trabalho_estrutural_ibge.csv")
    df_men = pd.read_csv(DATA_DIR / "painel_mensal_bcb.csv")

    # Agregar rendimento real habitual para trimestres (2012Q1–2026Q3) para o Bloco 4
    df_m = df_men[df_men["ano"] >= 2012].copy()
    df_m["tri"] = ((df_m["mes"] - 1) // 3) + 1
    df_m["trimestre"] = df_m["ano"].astype(str) + "Q" + df_m["tri"].astype(str)
    agg_rend = df_m.groupby("trimestre", as_index=False).agg(
        rendimento_real_habitual_brl=("rendimento_real_habitual_brl", "mean"),
        rendimento_real_efetivo_brl=("rendimento_real_efetivo_brl", "mean"),
    )
    df_lab = df_lab.merge(agg_rend, on="trimestre", how="left")

    # Transformações no painel trimestral completo (mantém 2026Q3 para Bloco 4, filtra <=2025Q4 para Blocos 1 e 2)
    df_q_full = df_q_full.sort_values(["ano", "tri"]).reset_index(drop=True)
    df_q_full["log_pib"] = 100.0 * np.log(df_q_full["pib_vol_dessaz_idx"])
    df_q_full["log_fbkf"] = 100.0 * np.log(df_q_full["fbkf_vol_dessaz_idx"])
    df_q_full["log_ind_transf"] = 100.0 * np.log(df_q_full["ind_transf_vol_dessaz_idx"])
    df_q_full["log_cambio_real"] = 100.0 * np.log(df_q_full["cambio_efetivo_real_media_tri"])
    df_q_full["log_icbr_usd"] = 100.0 * np.log(df_q_full["icbr_geral_usd_media_tri"])
    df_q_full["log_ttr"] = 100.0 * np.log(df_q_full["termos_de_troca_media_tri"])
    df_q_full["log_embi"] = 100.0 * np.log(df_q_full["embi_brasil_media_tri_bps"])

    # Primeiras diferenças
    df_q_full["dlog_pib"] = df_q_full["log_pib"].diff()
    df_q_full["dlog_fbkf"] = df_q_full["log_fbkf"].diff()
    df_q_full["dlog_ind_transf"] = df_q_full["log_ind_transf"].diff()
    df_q_full["d_juro_real"] = df_q_full["juro_real_expost_12m_fim_tri_pct"].diff()
    df_q_full["dlog_cambio_real"] = df_q_full["log_cambio_real"].diff()
    df_q_full["dlog_icbr_usd"] = df_q_full["log_icbr_usd"].diff()
    df_q_full["dlog_ttr"] = df_q_full["log_ttr"].diff()
    df_q_full["d_fed_funds"] = df_q_full["fed_funds_media_tri_pct"].diff()
    df_q_full["d_us10y"] = df_q_full["us_treasury_10y_media_tri_pct"].diff()
    df_q_full["dlog_embi"] = df_q_full["log_embi"].diff()

    df_q_full["d_gnd4"] = df_q_full["rtn_investimento_gnd4_4tri_pct_pib"].diff()
    df_q_full["d_inv_pub_tot"] = df_q_full["rtn_investimento_pub_4tri_pct_pib"].diff()
    df_q_full["d_primario_conv"] = df_q_full["resultado_primario_conv_12m_fim_tri_pct_pib"].diff()
    df_q_full["d_dbgg"] = df_q_full["dbgg_fim_tri_pct_pib"].diff()
    df_q_full["d_cred_livre"] = df_q_full["credito_livre_fim_tri_pct_pib"].diff()
    df_q_full["d_cred_dir"] = df_q_full["credito_direcionado_fim_tri_pct_pib"].diff()
    df_q_full["d_spread"] = df_q_full["spread_credito_media_tri_pp"].diff()

    # Hiato do PIB via filtro HP sobre 1996Q1–2026Q3
    _, hp_gap = hp_filter_cycle(df_q_full["log_pib"].values, lamb=1600.0)
    df_q_full["hiato_pib_hp"] = hp_gap

    # Painel fechado até 2025Q4 (exclui 2026 incompleto das estimações macro)
    df_q_2025 = df_q_full[df_q_full["ano"] <= 2025].copy().reset_index(drop=True)

    return df_q_2025, df_q_full, df_a, df_intl, df_lab


# =============================================================================
# BLOCO 1 — SVAR-X E PROJEÇÕES LOCAIS COM CONTROLES EXTERNOS VS. SEM CONTROLES
# =============================================================================
def run_block1_external_controls(df_q: pd.DataFrame) -> Dict[str, Any]:
    """
    Compara diretamente na MESMA amostra:
      - Modelo Sem Controles Externos (equivalente ao Piloto 01)
      - Modelo Com Controles Externos:
          (A) 1998Q2–2025Q4 (T=111): IC-Br US$, Termos de Troca, FEDFUNDS
          (B) 1998Q2–2024Q2 (T=105): IC-Br US$, Termos de Troca, FEDFUNDS + EMBI+
    Tanto em SVAR-X (Cholesky Ordem A) quanto em Projeções Locais de Jordà (HAC).
    """
    endog_cols = ["dlog_pib", "dlog_fbkf", "dlog_ind_transf", "d_juro_real", "dlog_cambio_real"]
    ext3_cols = ["dlog_icbr_usd", "dlog_ttr", "d_fed_funds"]
    ext4_cols = ["dlog_icbr_usd", "dlog_ttr", "d_fed_funds", "dlog_embi"]

    # Amostra A: 1998Q2–2025Q4 (todos 3 controles externos sem truncar por EMBI+)
    sub_a = df_q.dropna(subset=endog_cols + ext3_cols).reset_index(drop=True)
    # Amostra B: 1998Q2–2024Q2 (todos 4 controles externos incluindo EMBI+)
    sub_b = df_q.dropna(subset=endog_cols + ext4_cols).reset_index(drop=True)

    # SVAR-X (p=1, exog_lags=1, 800 bootstraps) — Sem vs. Com Controles
    svar_a_sem = fit_varx_cholesky(sub_a[endog_cols].values, None, p=1, exog_lags=0, horizon=12, n_boot=800, seed=SEED)
    svar_a_com = fit_varx_cholesky(sub_a[endog_cols].values, sub_a[ext3_cols].values, p=1, exog_lags=1, horizon=12, n_boot=800, seed=SEED + 1)

    svar_b_sem = fit_varx_cholesky(sub_b[endog_cols].values, None, p=1, exog_lags=0, horizon=12, n_boot=800, seed=SEED + 2)
    svar_b_com = fit_varx_cholesky(sub_b[endog_cols].values, sub_b[ext4_cols].values, p=1, exog_lags=1, horizon=12, n_boot=800, seed=SEED + 3)

    # Tabela comparativa SVAR-X (choque +1 DP de Câmbio Real e +1 DP de Juro Real -> PIB, FBKF, Indústria)
    svar_comp_rows = []
    specs = [
        ("1998Q2-2025Q4", "Sem_Controles_Externos", svar_a_sem),
        ("1998Q2-2025Q4", "Com_3_Controles_Ext_(ICBr_TTR_Fed)", svar_a_com),
        ("1998Q2-2024Q2", "Sem_Controles_Externos", svar_b_sem),
        ("1998Q2-2024Q2", "Com_4_Controles_Ext_(+EMBI)", svar_b_com),
    ]
    for sample_lbl, spec_lbl, res in specs:
        for shock_col in ["dlog_cambio_real", "d_juro_real"]:
            j = endog_cols.index(shock_col)
            sd_shock = res["P_diag"][j]
            for resp_col in ["dlog_pib", "dlog_fbkf", "dlog_ind_transf"]:
                i = endog_cols.index(resp_col)
                for h in range(0, 13):
                    svar_comp_rows.append({
                        "amostra": sample_lbl,
                        "especificacao": spec_lbl,
                        "T_eff": res["T_eff"],
                        "choque": shock_col,
                        "choque_1dp": sd_shock,
                        "resposta": resp_col,
                        "horizonte": h,
                        "irf_acum_1dp": round(float(res["Psi"][h, i, j]), 4),
                        "ic68_low": round(float(res["q16"][h, i, j]), 4),
                        "ic68_high": round(float(res["q84"][h, i, j]), 4),
                        "ic90_low": round(float(res["q05"][h, i, j]), 4),
                        "ic90_high": round(float(res["q95"][h, i, j]), 4),
                        # Também normalizado para +10% câmbio ou +1 p.p. juro para leitura direta!
                        "irf_normalizada": round(float(res["Psi"][h, i, j] * (10.0 / sd_shock if shock_col == "dlog_cambio_real" else 1.0 / sd_shock)), 4),
                    })
    pd.DataFrame(svar_comp_rows).to_csv(OUT_DIR / "bloco1_svarx_comparacao.csv", index=False)

    # Projeções Locais de Jordà (HAC): Sem Controles vs. Com 3 Controles vs. Com 4 Controles (+EMBI)
    # Na janela 1998Q1–2025Q4 (com df_a_lp) e 1998Q1–2024Q2 (com df_b_lp)
    df_a_lp = df_q[(df_q["ano"] >= 1998) & (df_q["ano"] <= 2025)].copy().reset_index(drop=True)
    df_b_lp = df_q[(df_q["trimestre"] >= "1998Q1") & (df_q["trimestre"] <= "2024Q2")].copy().reset_index(drop=True)

    lp_comp_rows = []
    lp_configs = [
        ("1998Q1-2025Q4", "Sem_Controles_Externos", df_a_lp, []),
        ("1998Q1-2025Q4", "Com_3_Controles_Ext_(ICBr_TTR_Fed)", df_a_lp, ext3_cols),
        ("1998Q1-2024Q2", "Sem_Controles_Externos", df_b_lp, []),
        ("1998Q1-2024Q2", "Com_4_Controles_Ext_(+EMBI)", df_b_lp, ext4_cols),
    ]
    for sample_lbl, spec_lbl, df_use, ext_c in lp_configs:
        for shock_col, scale, dom_contemp in [
            ("dlog_cambio_real", 10.0, ["dlog_pib", "dlog_fbkf", "dlog_ind_transf", "d_juro_real"]),
            ("d_juro_real", 1.0, ["dlog_pib", "dlog_fbkf", "dlog_ind_transf"]),
        ]:
            for resp_col in ["log_fbkf", "log_ind_transf", "log_pib"]:
                res_lp = run_lp_single(
                    df_use,
                    resp_level_col=resp_col,
                    shock_col=shock_col,
                    contemp_cols=dom_contemp + ext_c,
                    lag_cols=endog_cols + ext_c,
                    horizon=12,
                    n_lags=2,
                    scale=scale,
                )
                for r in res_lp:
                    lp_comp_rows.append({
                        "amostra": sample_lbl,
                        "especificacao": spec_lbl,
                        "choque": shock_col,
                        "escala": scale,
                        "resposta": resp_col,
                        **r,
                    })
    pd.DataFrame(lp_comp_rows).to_csv(OUT_DIR / "bloco1_lp_externo_comparacao.csv", index=False)

    # Resumo executivo da mudança de coeficientes em h = 4, 8, 12
    df_lp_c = pd.DataFrame(lp_comp_rows)
    df_sv_c = pd.DataFrame(svar_comp_rows)

    return {
        "amostra_3_controles": f"{sub_a['trimestre'].iloc[0]} a {sub_a['trimestre'].iloc[-1]} (T={len(sub_a)})",
        "amostra_4_controles_embi": f"{sub_b['trimestre'].iloc[0]} a {sub_b['trimestre'].iloc[-1]} (T={len(sub_b)})",
        "svarx_diagnosticos": {
            "A_sem": {"T_eff": svar_a_sem["T_eff"], "max_root": svar_a_sem["max_root"], "P_diag": dict(zip(endog_cols, svar_a_sem["P_diag"]))},
            "A_com3": {"T_eff": svar_a_com["T_eff"], "max_root": svar_a_com["max_root"], "P_diag": dict(zip(endog_cols, svar_a_com["P_diag"]))},
            "B_sem": {"T_eff": svar_b_sem["T_eff"], "max_root": svar_b_sem["max_root"], "P_diag": dict(zip(endog_cols, svar_b_sem["P_diag"]))},
            "B_com4_embi": {"T_eff": svar_b_com["T_eff"], "max_root": svar_b_com["max_root"], "P_diag": dict(zip(endog_cols, svar_b_com["P_diag"]))},
        },
        "svarx_resumo_h4_h12": df_sv_c[df_sv_c["horizonte"].isin([1, 4, 8, 12])].to_dict(orient="records"),
        "lp_resumo_h4_h12": df_lp_c[df_lp_c["horizonte"].isin([1, 2, 4, 8, 12])].to_dict(orient="records"),
        "lp_completo": lp_comp_rows,
        "svarx_completo": svar_comp_rows,
    }


# =============================================================================
# BLOCO 2 — POLÍTICA FISCAL REAL (GND 4 vs. TOTAL, PRIMÁRIO) E CANAL DE CRÉDITO
# =============================================================================
def run_block2_fiscal_credit(df_q: pd.DataFrame) -> Dict[str, Any]:
    """
    2A. Política Fiscal via Projeções Locais (HAC, h=0..8):
        - Choque +1,0 p.p. PIB em Investimento Público GND 4 (2008Q4–2025Q4, n=69)
          vs. Investimento Público Total (contaminado por GND 5 em 2020: 1,38% PIB vs. 0,55% GND4!)
        - Choque +1,0 p.p. PIB em Resultado Primário Consolidado (+ = superávit, 2003Q1–2025Q4)
          sobre PIB, FBKF e DBGG (2007Q1–2025Q4), controlando por ciclo e choques externos.
    2B. Canal de Crédito:
        - Resposta do Spread Bancário (2011Q2–2025Q4) e Crédito Livre vs. Direcionado (2007Q1–2025Q4)
          a choque de +1 p.p. no Juro Real;
        - Resposta da FBKF a choque de +1 p.p. no Spread e +1 p.p. PIB no Crédito Livre vs. Direcionado.
    """
    # Evidência descritiva da contaminação GND 5 em 2020
    gnd_comp_years = df_q[df_q["tri"] == 4][["ano", "rtn_investimento_pub_4tri_pct_pib", "rtn_investimento_gnd4_4tri_pct_pib"]].dropna()
    gnd_comp_years["diff_gnd5_pp"] = (gnd_comp_years["rtn_investimento_pub_4tri_pct_pib"] - gnd_comp_years["rtn_investimento_gnd4_4tri_pct_pib"]).round(4)
    gnd_comp_years.to_csv(OUT_DIR / "bloco2_gnd4_vs_total_anual.csv", index=False)

    fiscal_rows = []
    # 1) Investimento Público GND 4 vs. Total (janela 2008Q4–2025Q4)
    df_gnd = df_q[df_q["rtn_investimento_gnd4_4tri_pct_pib"].notna()].copy().reset_index(drop=True)
    for shock_col, shock_lbl in [
        ("d_gnd4", "Inv. Público GND 4 (+1,0 p.p. PIB)"),
        ("d_inv_pub_tot", "Inv. Público Total c/ GND 5 (+1,0 p.p. PIB)"),
    ]:
        for resp_col, resp_lbl in [
            ("log_pib", "PIB (%)"),
            ("log_fbkf", "FBKF (%)"),
            ("dbgg_fim_tri_pct_pib", "DBGG (p.p. PIB)"),
        ]:
            # Controles: ciclo + juro real + externos (IC-Br US$ e Fed Funds) com 1 lag (para preservar graus de liberdade em T=68)
            res = run_lp_single(
                df_gnd,
                resp_level_col=resp_col,
                shock_col=shock_col,
                contemp_cols=["dlog_icbr_usd", "d_fed_funds"],
                lag_cols=["dlog_pib", "dlog_fbkf", "d_juro_real", shock_col, "dlog_icbr_usd"],
                horizon=8,
                n_lags=1,
                scale=1.0,
            )
            for r in res:
                fiscal_rows.append({
                    "grupo": "Investimento_Publico",
                    "amostra": f"{df_gnd['trimestre'].iloc[0]}-{df_gnd['trimestre'].iloc[-1]}",
                    "choque": shock_col,
                    "choque_label": shock_lbl,
                    "resposta": resp_col,
                    "resposta_label": resp_lbl,
                    **r,
                })

    # 2) Resultado Primário Consolidado (+1,0 p.p. PIB = aperto fiscal / maior superávit)
    df_prim = df_q[df_q["resultado_primario_conv_12m_fim_tri_pct_pib"].notna()].copy().reset_index(drop=True)
    for resp_col, resp_lbl, df_use in [
        ("log_pib", "PIB (%)", df_prim),
        ("log_fbkf", "FBKF (%)", df_prim),
        ("dbgg_fim_tri_pct_pib", "DBGG (p.p. PIB)", df_q[df_q["dbgg_fim_tri_pct_pib"].notna()].copy().reset_index(drop=True)),
    ]:
        res = run_lp_single(
            df_use,
            resp_level_col=resp_col,
            shock_col="d_primario_conv",
            contemp_cols=["dlog_icbr_usd", "d_fed_funds"],
            lag_cols=["dlog_pib", "dlog_fbkf", "d_juro_real", "d_primario_conv", "dlog_icbr_usd"],
            horizon=8,
            n_lags=1,
            scale=1.0,
        )
        for r in res:
            fiscal_rows.append({
                "grupo": "Resultado_Primario",
                "amostra": f"{df_use['trimestre'].iloc[0]}-{df_use['trimestre'].iloc[-1]}",
                "choque": "d_primario_conv",
                "choque_label": "Resultado Primário Consolidado (+1,0 p.p. PIB = aperto)",
                "resposta": resp_col,
                "resposta_label": resp_lbl,
                **r,
            })

    pd.DataFrame(fiscal_rows).to_csv(OUT_DIR / "bloco2_lp_fiscal.csv", index=False)

    # 2B. Canal de Crédito (Spread, Crédito Livre e Direcionado)
    credit_rows = []
    df_cred = df_q[df_q["credito_livre_fim_tri_pct_pib"].notna()].copy().reset_index(drop=True)   # 2007Q1–2025Q4
    df_spr = df_q[df_q["spread_credito_media_tri_pp"].notna()].copy().reset_index(drop=True)      # 2011Q2–2025Q4

    # (i) Choque de Juro Real (+1 p.p.) -> Spread, Crédito Livre, Crédito Direcionado
    for resp_col, resp_lbl, df_use in [
        ("spread_credito_media_tri_pp", "Spread Bancário (p.p.)", df_spr),
        ("credito_livre_fim_tri_pct_pib", "Crédito Livre (p.p. PIB)", df_cred),
        ("credito_direcionado_fim_tri_pct_pib", "Crédito Direcionado (p.p. PIB)", df_cred),
    ]:
        res = run_lp_single(
            df_use,
            resp_level_col=resp_col,
            shock_col="d_juro_real",
            contemp_cols=["dlog_pib", "dlog_icbr_usd"],
            lag_cols=["dlog_pib", "d_juro_real", "dlog_cambio_real"],
            horizon=8,
            n_lags=1,
            scale=1.0,
        )
        for r in res:
            credit_rows.append({
                "canal": "Juro_para_Credito",
                "amostra": f"{df_use['trimestre'].iloc[0]}-{df_use['trimestre'].iloc[-1]}",
                "choque": "d_juro_real",
                "choque_label": "Juro Real (+1,0 p.p.)",
                "resposta": resp_col,
                "resposta_label": resp_lbl,
                **r,
            })

    # (ii) Choques de Spread (+1 p.p.), Crédito Livre (+1 p.p. PIB) e Crédito Direcionado (+1 p.p. PIB) -> FBKF (%)
    for shock_col, shock_lbl, df_use in [
        ("d_spread", "Spread Bancário (+1,0 p.p.)", df_spr),
        ("d_cred_livre", "Crédito Livre (+1,0 p.p. PIB)", df_cred),
        ("d_cred_dir", "Crédito Direcionado (+1,0 p.p. PIB)", df_cred),
    ]:
        res = run_lp_single(
            df_use,
            resp_level_col="log_fbkf",
            shock_col=shock_col,
            contemp_cols=["d_juro_real", "dlog_icbr_usd"],
            lag_cols=["dlog_pib", "dlog_fbkf", "d_juro_real", shock_col],
            horizon=8,
            n_lags=1,
            scale=1.0,
        )
        for r in res:
            credit_rows.append({
                "canal": "Credito_para_FBKF",
                "amostra": f"{df_use['trimestre'].iloc[0]}-{df_use['trimestre'].iloc[-1]}",
                "choque": shock_col,
                "choque_label": shock_lbl,
                "resposta": "log_fbkf",
                "resposta_label": "FBKF (%)",
                **r,
            })

    pd.DataFrame(credit_rows).to_csv(OUT_DIR / "bloco2_lp_credito.csv", index=False)

    df_f = pd.DataFrame(fiscal_rows)
    df_c = pd.DataFrame(credit_rows)
    return {
        "gnd4_vs_total_anual": gnd_comp_years.to_dict(orient="records"),
        "fiscal_resumo": df_f[df_f["horizonte"].isin([0, 1, 2, 4, 6, 8])].to_dict(orient="records"),
        "credito_resumo": df_c[df_c["horizonte"].isin([0, 1, 2, 4, 6, 8])].to_dict(orient="records"),
        "fiscal_completo": fiscal_rows,
        "credito_completo": credit_rows,
    }


# =============================================================================
# BLOCO 3 — DIAGNÓSTICO INTERNACIONAL COMPARADO (1990–2024, 7 PAÍSES)
# =============================================================================
def run_block3_international(df_intl: pd.DataFrame) -> Dict[str, Any]:
    """
    Analisa a divergência de longo prazo do Brasil vs. Coreia do Sul, China, Polônia,
    Chile, México e EUA (1990–2024):
      - Convergência relativa aos EUA (PIB pc PPC % EUA em 1990 vs. 2024);
      - Decomposição descritiva: crescimento anualizado de PIB pc PPC, PIB/ocupado, PTF (PWT 11.0);
      - Regressões cross-country (médias 1990–2024) e painel quinquenal (7 países × 7 janelas de 5 anos)
        com efeitos fixos de país e erros-padrão robustos (HC1/HAC) para mensurar associação com
        PTF, FBKF, Poupança, Indústria, Manufaturados, Alta Tecnologia, Abertura e P&D.
    """
    df = df_intl[(df_intl["ano"] >= 1990) & (df_intl["ano"] <= 2024)].copy()
    usa_1990 = float(df[(df["pais_iso3"] == "USA") & (df["ano"] == 1990)]["pib_per_capita_ppc_const"].iloc[0])
    usa_2024 = float(df[(df["pais_iso3"] == "USA") & (df["ano"] == 2024)]["pib_per_capita_ppc_const"].iloc[0])

    country_rows = []
    for iso in ["BRA", "KOR", "CHN", "POL", "CHL", "MEX", "USA"]:
        sub = df[df["pais_iso3"] == iso].sort_values("ano")
        nome = str(sub["pais_nome"].iloc[0])

        y90 = float(sub[sub["ano"] == 1990]["pib_per_capita_ppc_const"].iloc[0])
        y24 = float(sub[sub["ano"] == 2024]["pib_per_capita_ppc_const"].iloc[0])
        cagr_y = 100.0 * ((y24 / y90) ** (1.0 / 34.0) - 1.0)

        occ_s = sub.dropna(subset=["pib_por_ocupado_ppc_const"])
        cagr_occ = 100.0 * ((occ_s["pib_por_ocupado_ppc_const"].iloc[-1] / occ_s["pib_por_ocupado_ppc_const"].iloc[0]) ** (1.0 / (occ_s["ano"].iloc[-1] - occ_s["ano"].iloc[0])) - 1.0)

        tfp_s = sub.dropna(subset=["pwt_tfp_base1990"])
        tfp_end = float(tfp_s["pwt_tfp_base1990"].iloc[-1])
        tfp_end_yr = int(tfp_s["ano"].iloc[-1])
        cagr_tfp = 100.0 * ((tfp_end / 100.0) ** (1.0 / (tfp_end_yr - 1990)) - 1.0)

        # Contribuição aproximada (decomposição contábil simples: g_y = g_tfp + resto_capital_trabalho)
        resto_kl = cagr_y - cagr_tfp

        country_rows.append({
            "pais_iso3": iso,
            "pais_nome": nome,
            "pib_pc_1990": round(y90, 1),
            "pib_pc_2024": round(y24, 1),
            "pct_eua_1990": round(100.0 * y90 / usa_1990, 1),
            "pct_eua_2024": round(100.0 * y24 / usa_2024, 1),
            "ganho_convergencia_eua_pp": round(100.0 * (y24 / usa_2024 - y90 / usa_1990), 1),
            "cagr_pib_pc_1990_2024_pct": round(cagr_y, 2),
            "cagr_pib_ocupado_pct": round(cagr_occ, 2),
            "cagr_tfp_1990_2023_pct": round(cagr_tfp, 2),
            "cagr_capital_demografia_resid_pct": round(resto_kl, 2),
            "tfp_2023_base1990": round(tfp_end, 1),
            "fbkf_media_1990_2024": round(float(sub["fbkf_pct_pib_wdi"].mean()), 2),
            "poupanca_media_1990_2024": round(float(sub["poupanca_bruta_pct_pib"].mean()), 2),
            "industria_media_1990_2024": round(float(sub["industria_transf_pct_pib_wdi"].mean()), 2),
            "exp_manuf_media_1990_2024": round(float(sub["exp_manufaturados_pct_merc"].mean()), 2),
            "exp_alta_tec_media_2007_2024": round(float(sub["exp_alta_tec_pct_manuf"].mean()), 2),
            "abertura_media_1990_2024": round(float(sub["abertura_comercial_pct_pib"].mean()), 2),
            "pd_media_disp": round(float(sub["gasto_pd_pct_pib"].mean()), 2),
        })

    df_c = pd.DataFrame(country_rows)
    df_c.to_csv(OUT_DIR / "bloco3_convergencia_internacional.csv", index=False)

    # Painel em blocos quinquenais (1990-94, 1995-99, 2000-04, 2005-09, 2010-14, 2015-19, 2020-24)
    # Permite testar determinantes de crescimento com 49 observações país-quinquênio (e FE de país)!
    bins = [(1990, 1994), (1995, 1999), (2000, 2004), (2005, 2009), (2010, 2014), (2015, 2019), (2020, 2024)]
    panel_5y = []
    for iso in ["BRA", "KOR", "CHN", "POL", "CHL", "MEX", "USA"]:
        sub = df[df["pais_iso3"] == iso].sort_values("ano")
        for b_idx, (y0, y1) in enumerate(bins):
            w = sub[(sub["ano"] >= y0) & (sub["ano"] <= y1)]
            if len(w) < 3:
                continue
            y_init = w["pib_per_capita_ppc_const"].dropna()
            tfp_w = w["pwt_tfp_idx"].dropna()
            g_y = 100.0 * ((y_init.iloc[-1] / y_init.iloc[0]) ** (1.0 / max(1, len(y_init) - 1)) - 1.0) if len(y_init) >= 2 else np.nan
            g_tfp = 100.0 * ((tfp_w.iloc[-1] / tfp_w.iloc[0]) ** (1.0 / max(1, len(tfp_w) - 1)) - 1.0) if len(tfp_w) >= 2 else np.nan
            panel_5y.append({
                "pais": iso,
                "periodo": f"{y0}-{y1}",
                "b_idx": b_idx,
                "g_pib_pc": g_y,
                "log_y_inicial": math.log(float(y_init.iloc[0])) if len(y_init) > 0 else np.nan,
                "g_tfp": g_tfp,
                "fbkf": float(w["fbkf_pct_pib_wdi"].mean()),
                "poupanca": float(w["poupanca_bruta_pct_pib"].mean()),
                "industria": float(w["industria_transf_pct_pib_wdi"].mean()),
                "exp_manuf": float(w["exp_manufaturados_pct_merc"].mean()),
                "abertura": float(w["abertura_comercial_pct_pib"].mean()),
                "pd": float(w["gasto_pd_pct_pib"].mean()),
            })
    df_p5 = pd.DataFrame(panel_5y)
    df_p5.to_csv(OUT_DIR / "bloco3_painel_quinquenal.csv", index=False)

    # Regressões de painel descritivas (Pooled OLS com controle de renda inicial + Efeitos Fixos de país)
    panel_regs = []
    # (1) Pooled: g_pib_pc ~ const + log_y_inicial + g_tfp + fbkf + abertura
    p_sub1 = df_p5.dropna(subset=["g_pib_pc", "log_y_inicial", "g_tfp", "fbkf", "abertura"]).reset_index(drop=True)
    X1 = np.column_stack([np.ones(len(p_sub1)), p_sub1["log_y_inicial"], p_sub1["g_tfp"], p_sub1["fbkf"], p_sub1["abertura"]])
    f1 = ols_hac(p_sub1["g_pib_pc"].values, X1, bandwidth=1)
    for name, b, se, pv in zip(["const", "log_y_inicial (convergência)", "g_tfp (% a.a.)", "fbkf (% PIB)", "abertura (% PIB)"], f1["beta"], f1["se"], f1["p"]):
        panel_regs.append({"modelo": "Painel_5a_Pooled_Base", "n": f1["n"], "r2": round(f1["r2"], 4), "variavel": name, "beta": round(float(b), 4), "se": round(float(se), 4), "p_val": round(float(pv), 4)})

    # (2) Pooled com estrutura produtiva: + industria + exp_manuf
    p_sub2 = df_p5.dropna(subset=["g_pib_pc", "log_y_inicial", "g_tfp", "fbkf", "industria", "exp_manuf", "abertura"]).reset_index(drop=True)
    X2 = np.column_stack([np.ones(len(p_sub2)), p_sub2["log_y_inicial"], p_sub2["g_tfp"], p_sub2["fbkf"], p_sub2["industria"], p_sub2["exp_manuf"], p_sub2["abertura"]])
    f2 = ols_hac(p_sub2["g_pib_pc"].values, X2, bandwidth=1)
    for name, b, se, pv in zip(["const", "log_y_inicial", "g_tfp (% a.a.)", "fbkf (% PIB)", "industria (% PIB)", "exp_manuf (% merc.)", "abertura (% PIB)"], f2["beta"], f2["se"], f2["p"]):
        panel_regs.append({"modelo": "Painel_5a_Pooled_Estrutura", "n": f2["n"], "r2": round(f2["r2"], 4), "variavel": name, "beta": round(float(b), 4), "se": round(float(se), 4), "p_val": round(float(pv), 4)})

    # (3) Efeitos Fixos de País (within-country): g_pib_pc ~ log_y_inicial + g_tfp + fbkf + abertura + FE_pais
    dummies = pd.get_dummies(p_sub1["pais"], drop_first=True, dtype=float).values
    X3 = np.column_stack([np.ones(len(p_sub1)), p_sub1["log_y_inicial"], p_sub1["g_tfp"], p_sub1["fbkf"], p_sub1["abertura"], dummies])
    f3 = ols_hac(p_sub1["g_pib_pc"].values, X3, bandwidth=1)
    for idx_v, name in enumerate(["const", "log_y_inicial (convergência)", "g_tfp (% a.a.)", "fbkf (% PIB)", "abertura (% PIB)"]):
        panel_regs.append({"modelo": "Painel_5a_EfeitosFixos_Pais", "n": f3["n"], "r2": round(f3["r2"], 4), "variavel": name, "beta": round(float(f3["beta"][idx_v]), 4), "se": round(float(f3["se"][idx_v]), 4), "p_val": round(float(f3["p"][idx_v]), 4)})

    # Correlações cross-country (n=7, meramente descritivas!) entre CAGR PIB pc e médias estruturais
    cc_corrs = []
    for col, lbl in [
        ("cagr_tfp_1990_2023_pct", "Crescimento PTF (PWT 11.0)"),
        ("fbkf_media_1990_2024", "FBKF média (% PIB)"),
        ("poupanca_media_1990_2024", "Poupança Bruta média (% PIB)"),
        ("industria_media_1990_2024", "Indústria de Transf. média (% PIB)"),
        ("exp_manuf_media_1990_2024", "Exp. Manufaturados média (% merc.)"),
        ("exp_alta_tec_media_2007_2024", "Exp. Alta Tecnologia média (% manuf.)"),
        ("abertura_media_1990_2024", "Abertura Comercial média (% PIB)"),
        ("pd_media_disp", "Gasto em P&D médio (% PIB)"),
    ]:
        r_cc, p_cc = stats.pearsonr(df_c["cagr_pib_pc_1990_2024_pct"], df_c[col])
        bra_val = float(df_c[df_c["pais_iso3"] == "BRA"][col].iloc[0])
        peers_mean = float(df_c[df_c["pais_iso3"] != "BRA"][col].mean())
        rank_bra = int((df_c[col] > bra_val).sum() + 1)
        cc_corrs.append({
            "indicador": lbl,
            "r_cross_country_n7": round(float(r_cc), 3),
            "brasil": round(bra_val, 2),
            "media_6_pares": round(peers_mean, 2),
            "hiato_brasil_vs_pares": round(bra_val - peers_mean, 2),
            "ranking_brasil_em_7": f"{rank_bra}º/7",
        })

    pd.DataFrame(panel_regs).to_csv(OUT_DIR / "bloco3_regressoes_painel.csv", index=False)
    pd.DataFrame(cc_corrs).to_csv(OUT_DIR / "bloco3_scorecard_brasil.csv", index=False)

    return {
        "convergencia_paises": country_rows,
        "regressoes_painel": panel_regs,
        "scorecard_brasil": cc_corrs,
    }


# =============================================================================
# BLOCO 4 — MERCADO DE TRABALHO ESTRUTURAL (2012Q1–2026Q3)
# =============================================================================
def run_block4_labor_market(df_q_full: pd.DataFrame, df_lab: pd.DataFrame) -> Dict[str, Any]:
    """
    Analisa formalidade, sem carteira, conta própria ("uberização"), informalidade oficial (8529),
    desocupação e rendimento médio real habitual em 2012Q1–2026Q3 (59 trimestres; 2026Q1-Q3 sinalizado).
    Regressão com quebras estruturais pré vs. pós-Reforma Trabalhista (>= 2017Q4) e pós-Pandemia (>= 2020Q2),
    controlando pelo ciclo do PIB (hiato HP e dlog_pib) e sazonalidade trimestral, com EP HAC Newey-West.
    """
    m = df_lab.merge(
        df_q_full[["trimestre", "hiato_pib_hp", "dlog_pib", "log_pib"]],
        on="trimestre",
        how="left",
    ).sort_values(["ano", "tri"]).reset_index(drop=True)

    m["log_rend_hab"] = 100.0 * np.log(m["rendimento_real_habitual_brl"])
    m["d_pos_reforma2017"] = ((m["ano"] > 2017) | ((m["ano"] == 2017) & (m["tri"] >= 4))).astype(float)
    m["d_pos_pandemia2020"] = ((m["ano"] > 2020) | ((m["ano"] == 2020) & (m["tri"] >= 2))).astype(float)
    m["d_2020_choque"] = ((m["ano"] == 2020) & (m["tri"] >= 2)).astype(float)
    m["q2"] = (m["tri"] == 2).astype(float)
    m["q3"] = (m["tri"] == 3).astype(float)
    m["q4"] = (m["tri"] == 4).astype(float)

    # Médias por regime histórico
    regimes = [
        ("2012Q1-2017Q3 (Pré-Reforma)", (m["ano"] < 2017) | ((m["ano"] == 2017) & (m["tri"] <= 3))),
        ("2017Q4-2020Q1 (Pós-Reforma / Pré-Covid)", ((m["ano"] > 2017) | ((m["ano"] == 2017) & (m["tri"] >= 4))) & ((m["ano"] < 2020) | ((m["ano"] == 2020) & (m["tri"] == 1)))),
        ("2020Q2-2021Q4 (Pandemia)", ((m["ano"] == 2020) & (m["tri"] >= 2)) | (m["ano"] == 2021)),
        ("2022Q1-2025Q4 (Pós-Pandemia Fechado)", (m["ano"] >= 2022) & (m["ano"] <= 2025)),
        ("2026Q1-2026Q3 (Parcial 2026)", m["ano"] == 2026),
    ]
    regime_rows = []
    vars_desc = [
        "taxa_desocupacao_tri_pct",
        "assalariados_formais_pct",
        "privado_com_carteira_pct",
        "sem_carteira_priv_dom_pct",
        "conta_propria_pct",
        "taxa_informalidade_oficial_ibge_pct",
        "rendimento_real_habitual_brl",
    ]
    for r_lbl, mask in regimes:
        sub = m[mask]
        row: Dict[str, Any] = {"regime": r_lbl, "n_tri": int(len(sub))}
        for v in vars_desc:
            vals = sub[v].dropna()
            row[v] = round(float(vals.mean()), 2) if len(vals) > 0 else None
        regime_rows.append(row)
    pd.DataFrame(regime_rows).to_csv(OUT_DIR / "bloco4_trabalho_regimes.csv", index=False)

    # Regressões estruturais de quebra (com controles de ciclo do PIB e sazonalidade + HAC bw=4)
    # Reporta amostra completa (2012Q1–2026Q3) e também subamostra fechada (2012Q1–2025Q4) como checagem!
    reg_rows = []
    targets = [
        ("assalariados_formais_pct", "Assalariados Formais (% ocup.)", "2012Q1-2026Q3"),
        ("privado_com_carteira_pct", "Setor Privado c/ Carteira (% ocup.)", "2012Q1-2026Q3"),
        ("sem_carteira_priv_dom_pct", "Sem Carteira Priv.+Dom. (% ocup.)", "2012Q1-2026Q3"),
        ("conta_propria_pct", "Conta Própria (% ocup.)", "2012Q1-2026Q3"),
        ("taxa_informalidade_oficial_ibge_pct", "Informalidade Oficial IBGE 8529 (%)", "2015Q4-2026Q3"),
        ("taxa_desocupacao_tri_pct", "Taxa de Desocupação (%)", "2012Q1-2026Q3"),
        ("log_rend_hab", "Rendimento Real Habitual (100*ln R$)", "2012Q1-2026Q3"),
    ]
    for col, lbl, janela in targets:
        for corte_nome, df_sub in [
            ("Completa_ate_2026Q3", m),
            ("Fechada_ate_2025Q4", m[m["ano"] <= 2025]),
        ]:
            sub = df_sub.dropna(subset=[col, "hiato_pib_hp", "dlog_pib"]).reset_index(drop=True)
            X = np.column_stack([
                np.ones(len(sub)),
                sub["d_pos_reforma2017"].values,
                sub["d_pos_pandemia2020"].values,
                sub["hiato_pib_hp"].values,
                sub["dlog_pib"].values,
                sub["q2"].values,
                sub["q3"].values,
                sub["q4"].values,
            ])
            fit = ols_hac(sub[col].values, X, bandwidth=4)
            reg_rows.append({
                "variavel": col,
                "variavel_label": lbl,
                "corte": corte_nome,
                "amostra": f"{sub['trimestre'].iloc[0]}-{sub['trimestre'].iloc[-1]}",
                "n_obs": fit["n"],
                "r2": round(fit["r2"], 4),
                "beta_pos_reforma2017": round(float(fit["beta"][1]), 3),
                "se_pos_reforma2017": round(float(fit["se"][1]), 3),
                "p_pos_reforma2017": round(float(fit["p"][1]), 4),
                "beta_pos_pandemia2020": round(float(fit["beta"][2]), 3),
                "se_pos_pandemia2020": round(float(fit["se"][2]), 3),
                "p_pos_pandemia2020": round(float(fit["p"][2]), 4),
                "beta_hiato_pib": round(float(fit["beta"][3]), 3),
                "p_hiato_pib": round(float(fit["p"][3]), 4),
                "efeito_total_pos2020_vs_pre2017": round(float(fit["beta"][1] + fit["beta"][2]), 3),
            })
    pd.DataFrame(reg_rows).to_csv(OUT_DIR / "bloco4_trabalho_quebras_estruturais.csv", index=False)

    return {
        "regimes": regime_rows,
        "quebras_estruturais": reg_rows,
        "series_para_grafico": {
            "trimestres": m["trimestre"].tolist(),
            "desocupacao": m["taxa_desocupacao_tri_pct"].round(2).tolist(),
            "formais": m["assalariados_formais_pct"].round(2).tolist(),
            "conta_propria": m["conta_propria_pct"].round(2).tolist(),
            "sem_carteira": m["sem_carteira_priv_dom_pct"].round(2).tolist(),
            "informalidade_oficial": [None if pd.isna(v) else round(float(v), 2) for v in m["taxa_informalidade_oficial_ibge_pct"]],
        },
    }


# =============================================================================
# PAINEL VISUAL INTERATIVO AUTOCONTIDO EM HTML + SVG PURO (SEM CDNs)
# =============================================================================
def svg_line_chart(
    x_labels: List[str],
    series_list: List[Dict[str, Any]],
    title: str,
    y_label: str,
    width: int = 560,
    height: int = 250,
    bands: List[Dict[str, Any]] | None = None,
    zero_line: bool = False,
) -> str:
    ml, mr, mt, mb = 56, 18, 34, 46
    pw = width - ml - mr
    ph = height - mt - mb
    vals = []
    for s in series_list:
        vals.extend([v for v in s["values"] if v is not None and not (isinstance(v, float) and math.isnan(v))])
    if bands:
        for b in bands:
            vals.extend([v for v in b["low"] if v is not None and not math.isnan(v)])
            vals.extend([v for v in b["high"] if v is not None and not math.isnan(v)])
    if zero_line:
        vals.append(0.0)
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
        f'<text x="{ml}" y="20" font-size="12" font-weight="700" fill="#0f172a">{title}</text>',
        f'<text x="{width - mr}" y="20" text-anchor="end" font-size="9.5" fill="#64748b">{y_label}</text>',
    ]
    for k in range(5):
        v = ymin + (k / 4.0) * (ymax - ymin)
        y = sy(v)
        parts.append(f'<line x1="{ml}" y1="{y:.1f}" x2="{width - mr}" y2="{y:.1f}" stroke="#f1f5f9"/>')
        parts.append(f'<text x="{ml - 6}" y="{y + 3.5:.1f}" text-anchor="end" font-size="9" fill="#64748b">{v:.1f}</text>')
    if zero_line and ymin <= 0.0 <= ymax:
        y0 = sy(0.0)
        parts.append(f'<line x1="{ml}" y1="{y0:.1f}" x2="{width - mr}" y2="{y0:.1f}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4,3"/>')
    if bands:
        for b in bands:
            top, bot = [], []
            for i in range(n):
                lo, hi = b["low"][i], b["high"][i]
                if lo is not None and hi is not None:
                    top.append(f"{sx(i):.1f},{sy(hi):.1f}")
                    bot.append(f"{sx(i):.1f},{sy(lo):.1f}")
            if top:
                parts.append(f'<polygon points="{" ".join(top + list(reversed(bot)))}" fill="{b["color"]}" fill-opacity="{b.get("opacity", 0.22)}"/>')
    for s in series_list:
        segs, curr = [], []
        for i, v in enumerate(s["values"]):
            if v is not None and not (isinstance(v, float) and math.isnan(v)):
                curr.append(f"{sx(i):.1f},{sy(v):.1f}")
            elif curr:
                segs.append(curr)
                curr = []
        if curr:
            segs.append(curr)
        dash = f' stroke-dasharray="{s["dash"]}"' if s.get("dash") else ""
        for seg in segs:
            parts.append(f'<polyline fill="none" stroke="{s["color"]}" stroke-width="{s.get("width", 2.2)}"{dash} points="{" ".join(seg)}"/>')
    step = max(1, (n - 1) // 6)
    idxs = list(range(0, n, step))
    if (n - 1) not in idxs:
        idxs.append(n - 1)
    for i in idxs:
        x = sx(i)
        parts.append(f'<text x="{x:.1f}" y="{mt + ph + 15}" text-anchor="middle" font-size="9" fill="#475569">{x_labels[i]}</text>')
    lx, ly = ml, height - 10
    for s in series_list:
        dash = f' stroke-dasharray="{s["dash"]}"' if s.get("dash") else ""
        parts.append(f'<line x1="{lx}" y1="{ly - 3}" x2="{lx + 13}" y2="{ly - 3}" stroke="{s["color"]}" stroke-width="2.3"{dash}/>')
        parts.append(f'<text x="{lx + 17}" y="{ly}" font-size="9" fill="#334155">{s["name"]}</text>')
        lx += 24 + len(s["name"]) * 5.2
    parts.append("</svg>")
    return "\n".join(parts)


def svg_grouped_bars(labels: List[str], values: List[float], colors: List[str], title: str, unit: str, width: int = 560, height: int = 250) -> str:
    ml, mr, mt, mb = 110, 56, 34, 24
    pw, ph = width - ml - mr, height - mt - mb
    vmin = min(0.0, min(values))
    vmax = max(0.0, max(values))
    if abs(vmax - vmin) < 1e-6:
        vmax = 1.0
    n = len(labels)
    gap = ph / max(1, n)
    bh = min(22.0, gap * 0.65)
    x0 = ml + (0.0 - vmin) / (vmax - vmin) * pw
    parts = [
        f'<svg viewBox="0 0 {width} {height}" width="100%" role="img" aria-label="{title}">',
        f'<rect x="0" y="0" width="{width}" height="{height}" rx="8" fill="#ffffff" stroke="#e2e8f0"/>',
        f'<text x="16" y="20" font-size="12" font-weight="700" fill="#0f172a">{title}</text>',
        f'<line x1="{x0:.1f}" y1="{mt}" x2="{x0:.1f}" y2="{mt + ph}" stroke="#94a3b8" stroke-width="1"/>',
    ]
    for i, (lbl, val, col) in enumerate(zip(labels, values, colors)):
        y = mt + i * gap + (gap - bh) / 2.0
        xv = ml + (val - vmin) / (vmax - vmin) * pw
        bx = min(x0, xv)
        bw = max(2.0, abs(xv - x0))
        parts.append(f'<text x="{ml - 8}" y="{y + bh * 0.72:.1f}" text-anchor="end" font-size="10" fill="#1e293b">{lbl}</text>')
        parts.append(f'<rect x="{bx:.1f}" y="{y:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="3" fill="{col}"/>')
        tx = (bx + bw + 5) if val >= 0 else (bx - 5)
        anc = "start" if val >= 0 else "end"
        parts.append(f'<text x="{tx:.1f}" y="{y + bh * 0.72:.1f}" text-anchor="{anc}" font-size="9.5" font-weight="600" fill="#0f172a">{val:+.1f} {unit}</text>')
    parts.append("</svg>")
    return "\n".join(parts)


def generate_html_estudo02(results: Dict[str, Any]) -> None:
    """Gera painel_visual_estudo02.html autocontido em SVG puro."""
    # Bloco 1: LP Sem vs Com Controles Externos (+10% Câmbio Real -> FBKF e Indústria)
    lp1 = pd.DataFrame(results["bloco1"]["lp_completo"])
    h_lbl = [f"h={h}" for h in range(13)]

    def lp1_chart(resp: str, title: str) -> str:
        s_sem = lp1[(lp1["amostra"] == "1998Q1-2024Q2") & (lp1["especificacao"] == "Sem_Controles_Externos") & (lp1["choque"] == "dlog_cambio_real") & (lp1["resposta"] == resp)].sort_values("horizonte")
        s_com4 = lp1[(lp1["amostra"] == "1998Q1-2024Q2") & (lp1["especificacao"] == "Com_4_Controles_Ext_(+EMBI)") & (lp1["choque"] == "dlog_cambio_real") & (lp1["resposta"] == resp)].sort_values("horizonte")
        s_com3 = lp1[(lp1["amostra"] == "1998Q1-2025Q4") & (lp1["especificacao"] == "Com_3_Controles_Ext_(ICBr_TTR_Fed)") & (lp1["choque"] == "dlog_cambio_real") & (lp1["resposta"] == resp)].sort_values("horizonte")
        return svg_line_chart(
            h_lbl,
            [
                {"name": "Sem Controles Ext. (Piloto 01)", "values": s_sem["beta"].tolist(), "color": "#dc2626", "dash": "5,3"},
                {"name": "Com IC-Br+TTR+Fed (98-25)", "values": s_com3["beta"].tolist(), "color": "#2563eb"},
                {"name": "Com +EMBI (98-24Q2)", "values": s_com4["beta"].tolist(), "color": "#059669"},
            ],
            title,
            "% acum. (+10% câmbio)",
            bands=[{"low": s_com4["ic68_low"].tolist(), "high": s_com4["ic68_high"].tolist(), "color": "#10b981", "opacity": 0.22}],
            zero_line=True,
        )

    c_b1_1 = lp1_chart("log_fbkf", "Bloco 1 (LP): +10% Câmbio Real → FBKF (Sem vs. Com Controles Ext.)")
    c_b1_2 = lp1_chart("log_ind_transf", "Bloco 1 (LP): +10% Câmbio Real → Indústria (Sem vs. Com Controles Ext.)")

    # Bloco 2: Fiscal GND4 vs Total e Crédito
    gnd_df = pd.DataFrame(results["bloco2"]["gnd4_vs_total_anual"])
    c_b2_1 = svg_line_chart(
        [str(int(a)) for a in gnd_df["ano"]],
        [
            {"name": "Inv. Púb. Total RTN (c/ GND 5)", "values": gnd_df["rtn_investimento_pub_4tri_pct_pib"].tolist(), "color": "#d97706", "dash": "5,3"},
            {"name": "Inv. Púb. GND 4 (Obras/Cap. Fixo)", "values": gnd_df["rtn_investimento_gnd4_4tri_pct_pib"].tolist(), "color": "#1d4ed8"},
        ],
        "RTN Federal: Contaminação do GND 5 em 2020 vs. GND 4 Real",
        "% do PIB",
    )
    lp2f = pd.DataFrame(results["bloco2"]["fiscal_completo"])
    h8 = [f"h={h}" for h in range(9)]
    s_g4 = lp2f[(lp2f["choque"] == "d_gnd4") & (lp2f["resposta"] == "log_fbkf")].sort_values("horizonte")
    s_gt = lp2f[(lp2f["choque"] == "d_inv_pub_tot") & (lp2f["resposta"] == "log_fbkf")].sort_values("horizonte")
    c_b2_2 = svg_line_chart(
        h8,
        [
            {"name": "Choque +1 p.p. GND 4 → FBKF (%)", "values": s_g4["beta"].tolist(), "color": "#059669"},
            {"name": "Choque +1 p.p. Total (c/ GND5) → FBKF", "values": s_gt["beta"].tolist(), "color": "#d97706", "dash": "5,3"},
        ],
        "Bloco 2 (LP Fiscal): Resposta da FBKF a Inv. Público GND 4 vs. Total",
        "% acum.",
        bands=[{"low": s_g4["ic68_low"].tolist(), "high": s_g4["ic68_high"].tolist(), "color": "#10b981", "opacity": 0.22}],
        zero_line=True,
    )

    lp2c = pd.DataFrame(results["bloco2"]["credito_completo"])
    s_cl = lp2c[(lp2c["choque"] == "d_cred_livre") & (lp2c["resposta"] == "log_fbkf")].sort_values("horizonte")
    s_cd = lp2c[(lp2c["choque"] == "d_cred_dir") & (lp2c["resposta"] == "log_fbkf")].sort_values("horizonte")
    s_sp = lp2c[(lp2c["choque"] == "d_spread") & (lp2c["resposta"] == "log_fbkf")].sort_values("horizonte")
    c_b2_3 = svg_line_chart(
        h8,
        [
            {"name": "+1 p.p. Crédito Livre → FBKF", "values": s_cl["beta"].tolist(), "color": "#2563eb"},
            {"name": "+1 p.p. Crédito Direcionado → FBKF", "values": s_cd["beta"].tolist(), "color": "#7c3aed"},
            {"name": "+1 p.p. Spread Bancário → FBKF", "values": s_sp["beta"].tolist(), "color": "#dc2626", "dash": "5,3"},
        ],
        "Bloco 2 (LP Crédito): Resposta da FBKF a Crédito Livre, Direcionado e Spread",
        "% acum.",
        zero_line=True,
    )

    # Bloco 3: Internacional
    b3_df = pd.DataFrame(results["bloco3"]["convergencia_paises"])
    cols_bar = ["#dc2626" if iso == "BRA" else "#2563eb" for iso in b3_df["pais_iso3"]]
    c_b3_1 = svg_grouped_bars(
        b3_df["pais_nome"].tolist(),
        b3_df["cagr_pib_pc_1990_2024_pct"].tolist(),
        cols_bar,
        "Crescimento Anualizado PIB per capita PPC (1990–2024)",
        "% a.a.",
    )
    c_b3_2 = svg_grouped_bars(
        b3_df["pais_nome"].tolist(),
        b3_df["cagr_tfp_1990_2023_pct"].tolist(),
        cols_bar,
        "Crescimento Anualizado da PTF (Penn World Table 11.0, 1990–2023)",
        "% a.a.",
    )

    # Bloco 4: Trabalho Estrutural
    b4s = results["bloco4"]["series_para_grafico"]
    c_b4_1 = svg_line_chart(
        b4s["trimestres"],
        [
            {"name": "Assalariados Formais (%)", "values": b4s["formais"], "color": "#1d4ed8"},
            {"name": "Informalidade Oficial 8529 (%)", "values": b4s["informalidade_oficial"], "color": "#d97706"},
            {"name": "Conta Própria (%)", "values": b4s["conta_propria"], "color": "#dc2626"},
            {"name": "Sem Carteira (%)", "values": b4s["sem_carteira"], "color": "#64748b", "dash": "4,3"},
        ],
        "Mercado de Trabalho Estrutural IBGE (2012Q1–2026Q3)",
        "% dos ocupados",
    )
    c_b4_2 = svg_line_chart(
        b4s["trimestres"],
        [{"name": "Taxa de Desocupação PNAD-C (%)", "values": b4s["desocupacao"], "color": "#7c3aed"}],
        "Taxa de Desocupação Trimestral (2012Q1–2026Q3)",
        "%",
    )

    html = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Brasil Economia — Estudo 02 (Econometria Expandida + Arquitetura GPU)</title>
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
  <h1>Brasil Economia — Estudo 02: Econometria Expandida (Fase 2) &amp; Preparação GPU Colab Pro</h1>
  <p>40/40 séries oficiais validadas (IBGE, BCB, Tesouro RTN, Ipeadata, WDI, FRED/PWT 11.0) · 100% offline e reproduzível (SVG puro)</p>
</header>
<div class="container">
  <div class="tabs">
    <button class="tab-btn active" onclick="openTab('t1', this)">Bloco 1: Controles Externos (SVAR-X &amp; LP)</button>
    <button class="tab-btn" onclick="openTab('t2', this)">Bloco 2: Fiscal GND 4 &amp; Canal de Crédito</button>
    <button class="tab-btn" onclick="openTab('t3', this)">Bloco 3: Convergência Internacional (7 Países)</button>
    <button class="tab-btn" onclick="openTab('t4', this)">Bloco 4: Trabalho Estrutural &amp; Reformas</button>
  </div>
  <div id="t1" class="tab-panel active">
    <div class="note"><strong>Teste Central do Bloco 1:</strong> Comparação direta na mesma amostra (1998–2024Q2 e 1998–2025Q4) do efeito de +10% no câmbio efetivo real <strong>sem controles externos</strong> (Piloto 01) vs. <strong>com controles de IC-Br US$, Termos de Troca, Fed Funds e EMBI+</strong>.</div>
    <div class="grid-2"><div class="card">{c_b1_1}</div><div class="card">{c_b1_2}</div></div>
  </div>
  <div id="t2" class="tab-panel">
    <div class="note"><strong>Bloco 2 — Fiscal e Crédito:</strong> Separa explicitamente <code>GND 4</code> (obras/capital fixo) do Investimento Total contaminado por <code>GND 5</code> em 2020 (1,38% vs. 0,55% PIB), e contrasta o canal de crédito livre, direcionado e spread bancário sobre a FBKF.</div>
    <div class="grid-2"><div class="card">{c_b2_1}</div><div class="card">{c_b2_2}</div><div class="card">{c_b2_3}</div></div>
  </div>
  <div id="t3" class="tab-panel">
    <div class="note"><strong>Bloco 3 — Diagnóstico Internacional (1990–2024):</strong> Brasil (em vermelho) comparado a Coreia do Sul, China, Polônia, Chile, México e EUA em PIB per capita PPC (WDI) e PTF a preços nacionais constantes (Penn World Table 11.0).</div>
    <div class="grid-2"><div class="card">{c_b3_1}</div><div class="card">{c_b3_2}</div></div>
  </div>
  <div id="t4" class="tab-panel">
    <div class="note"><strong>Bloco 4 — Trabalho Estrutural (2012Q1–2026Q3):</strong> Evolução de desocupação, formalidade, conta própria ("uberização"), sem carteira e informalidade oficial IBGE 8529 (com 2026Q1–Q3 sinalizado separadamente).</div>
    <div class="grid-2"><div class="card">{c_b4_1}</div><div class="card">{c_b4_2}</div></div>
  </div>
</div>
<footer>Gerado automaticamente por <code>estudos/02_analise_avancada_gpu/scripts/rodar_econometria_expandida.py</code> · Projeto Brasil Economia</footer>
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
    (OUT_DIR / "painel_visual_estudo02.html").write_text(html, encoding="utf-8")


# =============================================================================
# EXECUÇÃO PRINCIPAL
# =============================================================================
def main() -> None:
    t0_all = time.perf_counter()
    timings: Dict[str, float] = {}

    t0 = time.perf_counter()
    df_q, df_q_full, df_a, df_intl, df_lab = load_phase2_data()
    timings["carga_preparo_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)

    t0 = time.perf_counter()
    b1 = run_block1_external_controls(df_q)
    timings["bloco1_svarx_lp_externos_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)

    t0 = time.perf_counter()
    b2 = run_block2_fiscal_credit(df_q)
    timings["bloco2_fiscal_credito_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)

    t0 = time.perf_counter()
    b3 = run_block3_international(df_intl)
    timings["bloco3_internacional_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)

    t0 = time.perf_counter()
    b4 = run_block4_labor_market(df_q_full, df_lab)
    timings["bloco4_trabalho_estrutural_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)

    results = {
        "metadados": {
            "estudo": "02_analise_avancada_gpu",
            "seed": SEED,
            "janela_macro_fechada": "1996Q1–2025Q4 (2026 excluído das estimações macro)",
            "janela_trabalho": "2012Q1–2026Q3 (2026Q1–Q3 sinalizado e testado também até 2025Q4)",
        },
        "bloco1": b1,
        "bloco2": b2,
        "bloco3": b3,
        "bloco4": b4,
        "timings_ms": timings,
    }

    t0 = time.perf_counter()
    generate_html_estudo02(results)
    timings["geracao_html_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)
    timings["total_s"] = round(time.perf_counter() - t0_all, 3)

    with open(OUT_DIR / "resultados_estudo02.json", "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)

    print("=== ESTUDO 02 (ECONOMETRIA EXPANDIDA) CONCLUÍDO ===")
    print("Timings:", json.dumps(timings, indent=2))


if __name__ == "__main__":
    main()
