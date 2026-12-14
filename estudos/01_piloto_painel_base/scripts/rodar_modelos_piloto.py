# -*- coding: utf-8 -*-
"""
Estudo Piloto 01 — Painel Macroeconômico Base Brasil (1996–2025)
Agente 2 (Econometrista e Modelador)

Execução 100% offline e reproduzível a partir de dados/processed/.
Implementa:
  - Camada 1: Estatísticas por ciclo, correlações (nível vs. diferença) e testes ADF;
  - Camada 2: SVAR trimestral (Cholesky Ordem A e B, bootstrap residual 1.000x, FEVD)
              e Projeções Locais de Jordà com erros-padrão Newey-West/HAC;
  - Camada 3: Simulações Estruturais Comparadas (Modelo A: Pós-Keynesiano/SFC vs.
              Modelo B: Novo-Keynesiano estilo BCB) em 4 cenários + Monte Carlo (2.000 sorteios);
  - Benchmark computacional e verificação de ambiente CPU/GPU;
  - Relatório visual autocontido em HTML com gráficos SVG puros (sem CDNs externos).
"""

from __future__ import annotations

import csv
import ctypes
import importlib.util
import json
import math
import os
import platform
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Tuple

import numpy as np
import pandas as pd
from scipy import stats


# =============================================================================
# CONFIGURAÇÕES E CAMINHOS
# =============================================================================
SEED = 202501
ROOT_DIR = Path(__file__).resolve().parents[3]
DATA_DIR = ROOT_DIR / "dados" / "processed"
STUDY_DIR = ROOT_DIR / "estudos" / "01_piloto_painel_base"
OUT_DIR = STUDY_DIR / "resultados"
OUT_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# UTILITÁRIOS DE AMBIENTE E BENCHMARK
# =============================================================================
def inspect_environment() -> Dict[str, Any]:
    """Inspeciona hardware, Python e bibliotecas científicas/GPU sem rede."""
    info: Dict[str, Any] = {
        "python_version": sys.version.split()[0],
        "platform": platform.platform(),
        "machine": platform.machine(),
        "cpu_logical": os.cpu_count(),
    }
    # RAM física no Windows via kernel32
    try:
        class MEMORYSTATUSEX(ctypes.Structure):
            _fields_ = [
                ("dwLength", ctypes.c_ulong),
                ("dwMemoryLoad", ctypes.c_ulong),
                ("ullTotalPhys", ctypes.c_ulonglong),
                ("ullAvailPhys", ctypes.c_ulonglong),
                ("ullTotalPageFile", ctypes.c_ulonglong),
                ("ullAvailPageFile", ctypes.c_ulonglong),
                ("ullTotalVirtual", ctypes.c_ulonglong),
                ("ullAvailVirtual", ctypes.c_ulonglong),
                ("sullAvailExtendedVirtual", ctypes.c_ulonglong),
            ]

        mem = MEMORYSTATUSEX()
        mem.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
        ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(mem))
        info["ram_total_gb"] = round(mem.ullTotalPhys / (1024 ** 3), 2)
        info["ram_avail_gb"] = round(mem.ullAvailPhys / (1024 ** 3), 2)
    except Exception:
        info["ram_total_gb"] = None
        info["ram_avail_gb"] = None

    pkgs = [
        "numpy", "scipy", "pandas", "statsmodels", "matplotlib",
        "plotly", "torch", "jax", "sklearn", "numba",
    ]
    info["packages"] = {p: (importlib.util.find_spec(p) is not None) for p in pkgs}

    # Checar CUDA em PyTorch e dispositivos em JAX com segurança
    gpu_check: Dict[str, Any] = {}
    if info["packages"].get("torch"):
        try:
            import torch
            gpu_check["torch_version"] = torch.__version__
            gpu_check["torch_cuda_available"] = bool(torch.cuda.is_available())
            gpu_check["torch_cuda_version"] = torch.version.cuda
            if torch.cuda.is_available():
                gpu_check["torch_device_name"] = torch.cuda.get_device_name(0)
        except Exception as exc:
            gpu_check["torch_error"] = str(exc)

    if info["packages"].get("jax"):
        try:
            import jax
            gpu_check["jax_version"] = jax.__version__
            gpu_check["jax_devices"] = [str(d) for d in jax.devices()]
            gpu_check["jax_default_backend"] = jax.default_backend()
        except Exception as exc:
            gpu_check["jax_error"] = str(exc)

    info["gpu_frameworks"] = gpu_check
    return info


# =============================================================================
# CARREGAMENTO E PREPARAÇÃO DOS PAINÉIS VALIDADOS
# =============================================================================
def load_and_prepare_data() -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Lê exclusivamente os CSVs validados em dados/processed/ e monta base trimestral 1996Q1–2025Q4."""
    df_anual_raw = pd.read_csv(DATA_DIR / "painel_anual_consolidado.csv")
    df_tri_raw = pd.read_csv(DATA_DIR / "painel_trimestral_ibge.csv")
    df_men_raw = pd.read_csv(DATA_DIR / "painel_mensal_bcb.csv")

    # Anual fechado 1996–2025 (exclui 2026 incompleto e 1989–1995 sem CNT ref. 2010 completa)
    df_anual = df_anual_raw[(df_anual_raw["ano"] >= 1996) & (df_anual_raw["ano"] <= 2025) & (df_anual_raw["ano_completo_cnt"] == 1)].copy()
    df_anual = df_anual.sort_values("ano").reset_index(drop=True)

    # Agregar painel mensal do BCB para trimestres (1996Q1–2025Q4)
    df_m = df_men_raw[(df_men_raw["ano"] >= 1996) & (df_men_raw["ano"] <= 2025)].copy()
    df_m["tri"] = ((df_m["mes"] - 1) // 3) + 1
    df_m["trimestre"] = df_m["ano"].astype(str) + "Q" + df_m["tri"].astype(str)

    # Agregação trimestral: média dos 3 meses (contando obs válidas para evitar trimestres parciais na DBGG)
    agg_m = df_m.groupby("trimestre", as_index=False).agg(
        juro_real=("juro_real_expost_12m_pct", "mean"),
        cambio_efetivo_real=("cambio_efetivo_real_ipca_idx", "mean"),
        cambio_real_usd=("cambio_real_ipca_usd_idx", "mean"),
        ipca_12m=("ipca_12m_pct", "mean"),
        selic_12m=("selic_12m_pct", "mean"),
        dbgg_mean=("dbgg_pct_pib", "mean"),
        dbgg_n=("dbgg_pct_pib", "count"),
        desocupacao=("taxa_desocupacao_pct", "mean"),
    )
    # DBGG só entra quando os 3 meses do trimestre estão disponíveis (2007Q1–2025Q4, 76 trimestres)
    agg_m["dbgg"] = np.where(agg_m["dbgg_n"] == 3, agg_m["dbgg_mean"], np.nan)

    # Filtrar IBGE trimestral na janela fechada 1996Q1–2025Q4 (120 trimestres)
    df_q = df_tri_raw[(df_tri_raw["ano"] >= 1996) & (df_tri_raw["ano"] <= 2025)].copy()
    df_q = df_q.sort_values(["ano", "tri"]).reset_index(drop=True)
    df_q = df_q.merge(agg_m, on="trimestre", how="left")

    # Transformações logarítmicas (x100 para aproximação percentual direta) e primeiras diferenças
    df_q["log_pib"] = 100.0 * np.log(df_q["pib_vol_dessaz_idx"])
    df_q["log_fbkf"] = 100.0 * np.log(df_q["fbkf_vol_dessaz_idx"])
    df_q["log_ind_transf"] = 100.0 * np.log(df_q["ind_transf_vol_dessaz_idx"])
    df_q["log_cambio_efetivo_real"] = 100.0 * np.log(df_q["cambio_efetivo_real"])

    df_q["dlog_pib"] = df_q["log_pib"].diff()
    df_q["dlog_fbkf"] = df_q["log_fbkf"].diff()
    df_q["dlog_ind_transf"] = df_q["log_ind_transf"].diff()
    df_q["d_juro_real"] = df_q["juro_real"].diff()
    df_q["dlog_cambio_efetivo_real"] = df_q["log_cambio_efetivo_real"].diff()
    df_q["d_dbgg"] = df_q["dbgg"].diff()

    return df_anual, df_q, df_anual_raw, df_men_raw


# =============================================================================
# CAMADA 1 — DIAGNÓSTICO EMPÍRICO, CORRELAÇÕES E ESTACIONARIEDADE (ADF)
# =============================================================================
def mackinnon_critical_values(nobs: int, regression: str = "c") -> Dict[str, float]:
    """Valores críticos exatos de MacKinnon (2010) para teste ADF (constante 'c' ou constante+tendência 'ct')."""
    t = float(max(nobs, 20))
    if regression == "c":
        cv1 = -3.43035 - 6.5393 / t - 16.786 / (t ** 2) - 79.433 / (t ** 3)
        cv5 = -2.86154 - 2.8903 / t - 4.234 / (t ** 2) - 40.040 / (t ** 3)
        cv10 = -2.56677 - 1.5384 / t - 2.809 / (t ** 2)
    else:  # 'ct'
        cv1 = -3.95877 - 9.0531 / t - 28.428 / (t ** 2) - 134.155 / (t ** 3)
        cv5 = -3.41049 - 4.3904 / t - 9.036 / (t ** 2) - 45.374 / (t ** 3)
        cv10 = -3.12705 - 2.5856 / t - 3.925 / (t ** 2) - 22.380 / (t ** 3)
    return {"1%": round(cv1, 4), "5%": round(cv5, 4), "10%": round(cv10, 4)}


def adf_test(series: np.ndarray, max_lags: int = 8, regression: str = "c") -> Dict[str, Any]:
    """
    Teste Augmented Dickey-Fuller (ADF) com seleção automática de defasagens por AIC.
    Modelo: dy_t = a (+ b*t) + gamma * y_{t-1} + sum_{j=1}^k delta_j * dy_{t-j} + e_t
    """
    y = np.asarray(series, dtype=np.float64)
    y = y[~np.isnan(y)]
    dy = np.diff(y)
    n_dy = len(dy)
    max_k = min(max_lags, max(1, int(np.floor(12.0 * (len(y) / 100.0) ** 0.25))))

    # Comparação justa de AIC na mesma janela efetiva [max_k : n_dy]
    best_aic = np.inf
    best_k = 0
    for k in range(0, max_k + 1):
        dep = dy[max_k:]
        t_eff = len(dep)
        y_lag1 = y[max_k:n_dy]  # y_{t-1}
        cols = [np.ones(t_eff), y_lag1]
        if regression == "ct":
            cols.append(np.arange(1, t_eff + 1, dtype=np.float64))
        for j in range(1, k + 1):
            cols.append(dy[max_k - j: n_dy - j])
        X = np.column_stack(cols)
        beta, _, _, _ = np.linalg.lstsq(X, dep, rcond=None)
        resid = dep - X @ beta
        sigma2 = float(np.dot(resid, resid) / t_eff)
        aic = t_eff * math.log(max(sigma2, 1e-18)) + 2.0 * X.shape[1]
        if aic < best_aic:
            best_aic = aic
            best_k = k

    # Reestimação com o k ótimo usando toda a amostra disponível [best_k : n_dy]
    dep = dy[best_k:]
    t_eff = len(dep)
    y_lag1 = y[best_k:n_dy]
    cols = [np.ones(t_eff), y_lag1]
    if regression == "ct":
        cols.append(np.arange(1, t_eff + 1, dtype=np.float64))
    for j in range(1, best_k + 1):
        cols.append(dy[best_k - j: n_dy - j])
    X = np.column_stack(cols)
    beta, _, _, _ = np.linalg.lstsq(X, dep, rcond=None)
    resid = dep - X @ beta
    dof = t_eff - X.shape[1]
    s2 = float(np.dot(resid, resid) / dof)
    cov = s2 * np.linalg.inv(X.T @ X)
    gamma = float(beta[1])
    se_gamma = float(math.sqrt(cov[1, 1]))
    t_stat = gamma / se_gamma

    cvs = mackinnon_critical_values(t_eff, regression=regression)
    if t_stat < cvs["1%"]:
        status = "Estacionária (rejeita H0 a 1%)"
        sig = "1%"
    elif t_stat < cvs["5%"]:
        status = "Estacionária (rejeita H0 a 5%)"
        sig = "5%"
    elif t_stat < cvs["10%"]:
        status = "Rejeita H0 apenas a 10% (limítrofe)"
        sig = "10%"
    else:
        status = "Não estacionária (não rejeita H0 a 10%)"
        sig = "NS"

    return {
        "n_obs_eff": int(t_eff),
        "lags_aic": int(best_k),
        "gamma": round(gamma, 6),
        "adf_stat": round(t_stat, 4),
        "cv_1pct": cvs["1%"],
        "cv_5pct": cvs["5%"],
        "cv_10pct": cvs["10%"],
        "significancia": sig,
        "conclusao": status,
        "regression": regression,
    }


def run_layer1(df_anual: pd.DataFrame, df_q: pd.DataFrame) -> Dict[str, Any]:
    """Executa Camada 1: ciclos, correlações (nível vs. diferença) e testes ADF."""
    cycles = [
        ("1996-2002", 1996, 2002, "Pós-Real / Transição ao Tripé"),
        ("2003-2010", 2003, 2010, "Expansão / Commodities"),
        ("2011-2014", 2011, 2014, "Desaceleração"),
        ("2015-2016", 2015, 2016, "Recessão"),
        ("2017-2019", 2017, 2019, "Recuperação Lenta"),
        ("2020-2025", 2020, 2025, "Pandemia e Pós-Pandemia"),
        ("1996-2025", 1996, 2025, "Período Completo (30 anos)"),
    ]

    annual_vars = [
        ("pib_var_real_anual_pct", "PIB_real_aa"),
        ("fbkf_var_real_anual_pct", "FBKF_real_aa"),
        ("ind_transf_var_real_anual_pct", "IndTransf_real_aa"),
        ("taxa_investimento_ibge_pct", "FBKF_PIB_pct"),
        ("part_ind_transf_va_pct", "IndTransf_VA_pct"),
        ("juro_real_expost_anual_pct", "JuroReal_aa"),
        ("cambio_efetivo_real_ipca_media", "CambioEfetReal_idx"),
        ("ipca_anual_pct", "IPCA_aa"),
        ("dbgg_pct_pib_dez", "DBGG_dez_PIB"),
    ]

    cycle_rows = []
    for code, y0, y1, desc in cycles:
        sub_a = df_anual[(df_anual["ano"] >= y0) & (df_anual["ano"] <= y1)]
        sub_q = df_q[(df_q["ano"] >= y0) & (df_q["ano"] <= y1)]
        row: Dict[str, Any] = {
            "ciclo": code,
            "descricao": desc,
            "n_anos": int(len(sub_a)),
            "n_trimestres": int(len(sub_q)),
        }
        for col, short in annual_vars:
            vals = sub_a[col].dropna()
            row[f"{short}_media"] = round(float(vals.mean()), 3) if len(vals) > 0 else None
            row[f"{short}_dp"] = round(float(vals.std(ddof=1)), 3) if len(vals) > 1 else None
            row[f"{short}_n"] = int(len(vals))
        # Volatilidade trimestral (DP QoQ % em dlog)
        for qcol, qshort in [
            ("dlog_pib", "PIB_qoq_dp"),
            ("dlog_fbkf", "FBKF_qoq_dp"),
            ("dlog_ind_transf", "IndTransf_qoq_dp"),
            ("d_juro_real", "JuroReal_dq_dp"),
            ("dlog_cambio_efetivo_real", "Cambio_qoq_dp"),
        ]:
            qvals = sub_q[qcol].dropna()
            row[qshort] = round(float(qvals.std(ddof=1)), 3) if len(qvals) > 1 else None
        cycle_rows.append(row)

    pd.DataFrame(cycle_rows).to_csv(OUT_DIR / "camada1_ciclos.csv", index=False)

    # Correlações em níveis vs. primeiras diferenças (base trimestral 1996Q1–2025Q4)
    level_cols = [
        ("log_pib", "PIB (100*ln)"),
        ("log_fbkf", "FBKF (100*ln)"),
        ("log_ind_transf", "Ind. Transf. (100*ln)"),
        ("juro_real", "Juro Real (% a.a.)"),
        ("log_cambio_efetivo_real", "Câmbio Efet. Real (100*ln)"),
        ("dbgg", "DBGG (% PIB, 2007Q1+)"),
    ]
    diff_cols = [
        ("dlog_pib", "Δ PIB (%)"),
        ("dlog_fbkf", "Δ FBKF (%)"),
        ("dlog_ind_transf", "Δ Ind. Transf. (%)"),
        ("d_juro_real", "Δ Juro Real (p.p.)"),
        ("dlog_cambio_efetivo_real", "Δ Câmbio Efet. Real (%)"),
        ("d_dbgg", "Δ DBGG (p.p. PIB, 2007Q2+)"),
    ]

    corr_rows = []
    corr_matrix_level: Dict[str, Dict[str, float]] = {c[0]: {} for c in level_cols}
    corr_matrix_diff: Dict[str, Dict[str, float]] = {c[0]: {} for c in diff_cols}

    for i in range(len(level_cols)):
        c_li, lbl_li = level_cols[i]
        c_di, lbl_di = diff_cols[i]
        corr_matrix_level[c_li][c_li] = 1.0
        corr_matrix_diff[c_di][c_di] = 1.0
        for j in range(i + 1, len(level_cols)):
            c_lj, lbl_lj = level_cols[j]
            c_dj, lbl_dj = diff_cols[j]

            pair_l = df_q[[c_li, c_lj]].dropna()
            r_l, p_l = stats.pearsonr(pair_l[c_li], pair_l[c_lj])
            pair_d = df_q[[c_di, c_dj]].dropna()
            r_d, p_d = stats.pearsonr(pair_d[c_di], pair_d[c_dj])

            corr_matrix_level[c_li][c_lj] = corr_matrix_level[c_lj][c_li] = round(float(r_l), 4)
            corr_matrix_diff[c_di][c_dj] = corr_matrix_diff[c_dj][c_di] = round(float(r_d), 4)

            corr_rows.append({
                "par": f"{lbl_li} vs. {lbl_lj}",
                "var1_nivel": c_li,
                "var2_nivel": c_lj,
                "r_nivel": round(float(r_l), 4),
                "p_nivel_ingenuo": round(float(p_l), 4),
                "n_nivel": int(len(pair_l)),
                "r_diferenca": round(float(r_d), 4),
                "p_diferenca": round(float(p_d), 4),
                "n_diferenca": int(len(pair_d)),
                "mudanca_abs_r": round(float(abs(r_l - r_d)), 4),
                "inversao_sinal": bool((r_l * r_d) < 0),
            })

    pd.DataFrame(corr_rows).to_csv(OUT_DIR / "camada1_correlacoes_nivel_vs_diff.csv", index=False)

    # Testes ADF em nível e em primeira diferença (constante 'c' e constante+tendência 'ct')
    adf_specs = [
        ("log_pib", "dlog_pib", "PIB real (100*ln vol. dessaz.)"),
        ("log_fbkf", "dlog_fbkf", "FBKF real (100*ln vol. dessaz.)"),
        ("log_ind_transf", "dlog_ind_transf", "Indústria de Transf. (100*ln vol. dessaz.)"),
        ("juro_real", "d_juro_real", "Juro Real ex-post 12m (% a.a.)"),
        ("log_cambio_efetivo_real", "dlog_cambio_efetivo_real", "Câmbio Efetivo Real (100*ln, BCB 11752)"),
        ("dbgg", "d_dbgg", "DBGG (% PIB, 2007Q1–2025Q4)"),
    ]
    adf_rows = []
    for col_l, col_d, label in adf_specs:
        res_lc = adf_test(df_q[col_l].values, max_lags=8, regression="c")
        res_lct = adf_test(df_q[col_l].values, max_lags=8, regression="ct")
        res_dc = adf_test(df_q[col_d].values, max_lags=8, regression="c")

        adf_rows.append({
            "serie": label,
            "transformacao": "Nível (constante)",
            "coluna": col_l,
            **res_lc,
        })
        adf_rows.append({
            "serie": label,
            "transformacao": "Nível (const. + tendência)",
            "coluna": col_l,
            **res_lct,
        })
        adf_rows.append({
            "serie": label,
            "transformacao": "1ª Diferença (constante)",
            "coluna": col_d,
            **res_dc,
        })

    pd.DataFrame(adf_rows).to_csv(OUT_DIR / "camada1_adf_estacionariedade.csv", index=False)

    return {
        "ciclos": cycle_rows,
        "correlacoes_pares": corr_rows,
        "matriz_corr_nivel": corr_matrix_level,
        "matriz_corr_diff": corr_matrix_diff,
        "adf": adf_rows,
    }


# =============================================================================
# CAMADA 2 — ECONOMETRIA DE SÉRIES TEMPORAIS (SVAR + PROJEÇÕES LOCAIS)
# =============================================================================
def build_var_matrices(Y: np.ndarray, p: int, exog: np.ndarray | None = None) -> Tuple[np.ndarray, np.ndarray]:
    """Constrói Y_dep (T-p x K) e X_reg (T-p x [1 + K*p + K_exog])."""
    T, K = Y.shape
    Y_dep = Y[p:]
    cols = [np.ones((T - p, 1), dtype=np.float64)]
    for lag in range(1, p + 1):
        cols.append(Y[p - lag: T - lag])
    if exog is not None:
        cols.append(exog[p:])
    X = np.hstack(cols)
    return Y_dep, X


def fit_var(Y: np.ndarray, p: int, exog: np.ndarray | None = None) -> Dict[str, Any]:
    """Estima VAR(p) por MQO multivariado com diagnósticos e matriz companheira."""
    T, K = Y.shape
    Y_dep, X = build_var_matrices(Y, p, exog=exog)
    T_eff = Y_dep.shape[0]
    n_reg = X.shape[1]

    # MQO: B = (X'X)^{-1} X'Y_dep  (n_reg x K)
    B, _, _, _ = np.linalg.lstsq(X, Y_dep, rcond=None)
    U = Y_dep - X @ B
    dof = T_eff - n_reg
    Sigma_u = (U.T @ U) / dof
    Sigma_mle = (U.T @ U) / T_eff

    # Extrair A_1 ... A_p (cada K x K na forma y_t = c + sum A_j y_{t-j} + u_t)
    c = B[0]  # (K,)
    A_list = []
    for j in range(p):
        block = B[1 + j * K: 1 + (j + 1) * K, :].T  # (K, K)
        A_list.append(block)
    G_exog = B[1 + p * K:, :].T if exog is not None else None

    # Matriz companheira (K*p x K*p) e estabilidade
    comp = np.zeros((K * p, K * p), dtype=np.float64)
    for j in range(p):
        comp[:K, j * K: (j + 1) * K] = A_list[j]
    if p > 1:
        comp[K:, : K * (p - 1)] = np.eye(K * (p - 1))
    eigvals = np.linalg.eigvals(comp)
    max_root = float(np.max(np.abs(eigvals)))

    # R^2, Ljung-Box Q(4), Q(8) e Jarque-Bera por equação
    r2_list = []
    lb4_p = []
    lb8_p = []
    jb_p = []
    for k in range(K):
        yk = Y_dep[:, k]
        uk = U[:, k]
        ss_res = float(np.dot(uk, uk))
        ss_tot = float(np.dot(yk - yk.mean(), yk - yk.mean()))
        r2_list.append(round(1.0 - ss_res / ss_tot, 4))

        # Ljung-Box
        for m, target in [(4, lb4_p), (8, lb8_p)]:
            q_stat = 0.0
            u_c = uk - uk.mean()
            denom = float(np.dot(u_c, u_c))
            for lag in range(1, m + 1):
                rk = float(np.dot(u_c[lag:], u_c[:-lag]) / denom)
                q_stat += (rk ** 2) / (T_eff - lag)
            q_stat *= T_eff * (T_eff + 2)
            target.append(round(float(1.0 - stats.chi2.cdf(q_stat, df=m)), 4))

        # Jarque-Bera
        skew = float(stats.skew(uk))
        kurt = float(stats.kurtosis(uk, fisher=True))
        jb = (T_eff / 6.0) * (skew ** 2 + 0.25 * (kurt ** 2))
        jb_p.append(round(float(1.0 - stats.chi2.cdf(jb, df=2)), 4))

    return {
        "p": p,
        "T_eff": T_eff,
        "K": K,
        "c": c,
        "A_list": A_list,
        "G_exog": G_exog,
        "B": B,
        "U": U,
        "Sigma_u": Sigma_u,
        "Sigma_mle": Sigma_mle,
        "max_root": max_root,
        "stable": bool(max_root < 1.0),
        "r2": r2_list,
        "ljung_box_p_lag4": lb4_p,
        "ljung_box_p_lag8": lb8_p,
        "jarque_bera_p": jb_p,
    }


def select_var_lag(Y: np.ndarray, max_p: int = 4) -> Tuple[List[Dict[str, Any]], int, int]:
    """Compara p = 1..max_p na mesma amostra efetiva T - max_p por AIC, BIC e HQIC."""
    T, K = Y.shape
    T_eff = T - max_p
    Y_sub_dep = Y[max_p:]
    table = []
    for p in range(1, max_p + 1):
        cols = [np.ones((T_eff, 1), dtype=np.float64)]
        for lag in range(1, p + 1):
            cols.append(Y[max_p - lag: T - lag])
        X = np.hstack(cols)
        B, _, _, _ = np.linalg.lstsq(X, Y_sub_dep, rcond=None)
        U = Y_sub_dep - X @ B
        Sigma_mle = (U.T @ U) / T_eff
        sign, logdet = np.linalg.slogdet(Sigma_mle)
        if sign <= 0:
            logdet = float(np.log(max(np.linalg.det(Sigma_mle), 1e-18)))
        n_params = p * K * K
        aic = float(logdet + (2.0 * n_params) / T_eff)
        bic = float(logdet + (math.log(T_eff) * n_params) / T_eff)
        hqic = float(logdet + (2.0 * math.log(math.log(T_eff)) * n_params) / T_eff)
        # Raiz máxima com todos os dados disponíveis para p
        fit_full = fit_var(Y, p)
        table.append({
            "p": p,
            "T_eff_comparavel": T_eff,
            "aic": round(aic, 4),
            "bic": round(bic, 4),
            "hqic": round(hqic, 4),
            "max_eig_modulus": round(fit_full["max_root"], 4),
            "estavel": fit_full["stable"],
        })

    p_aic = int(min(table, key=lambda r: r["aic"])["p"])
    p_bic = int(min(table, key=lambda r: r["bic"])["p"])
    return table, p_aic, p_bic


def compute_irf_and_fevd(A_list: List[np.ndarray], Sigma_u: np.ndarray, horizon: int = 12) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """
    Calcula:
      - Theta: IRF ortogonalizada em diferenças (horizon+1, K, K) [h, resp, shock]
      - Psi:   IRF acumulada em nível (horizon+1, K, K) [h, resp, shock]
      - FEVD:  Decomposição da variância (horizon+1, K, K) [h>=1 em idx h-1, resp, shock] em %
      - P:     Fator de Cholesky inferior (K, K)
    """
    K = Sigma_u.shape[0]
    p = len(A_list)
    P = np.linalg.cholesky(Sigma_u)

    Phi = np.zeros((horizon + 1, K, K), dtype=np.float64)
    Phi[0] = np.eye(K)
    for h in range(1, horizon + 1):
        acc = np.zeros((K, K), dtype=np.float64)
        for j in range(1, min(h, p) + 1):
            acc += Phi[h - j] @ A_list[j - 1]
        Phi[h] = acc

    Theta = np.einsum("hij,jk->hik", Phi, P)  # (H+1, K, K)
    Psi = np.cumsum(Theta, axis=0)            # IRF acumulada

    # FEVD para h = 1..horizon (usando passos s = 0..h-1)
    sq_cum = np.cumsum(Theta ** 2, axis=0)  # índice h-1 corresponde a horizonte h
    fevd = np.zeros((horizon, K, K), dtype=np.float64)
    for h in range(1, horizon + 1):
        num = sq_cum[h - 1]
        den = np.sum(num, axis=1, keepdims=True)
        fevd[h - 1] = 100.0 * (num / den)

    return Theta, Psi, fevd, P


def bootstrap_svar_irf(
    Y: np.ndarray,
    var_fit: Dict[str, Any],
    horizon: int = 12,
    n_boot: int = 1000,
    seed: int = SEED,
) -> Dict[str, Any]:
    """Bootstrap residual não-paramétrico (1.000 replicações) para IRFs acumuladas do SVAR."""
    rng = np.random.default_rng(seed)
    T, K = Y.shape
    p = var_fit["p"]
    c = var_fit["c"]
    A_list = var_fit["A_list"]
    U = var_fit["U"]
    T_eff = U.shape[0]
    U_centered = U - U.mean(axis=0, keepdims=True)

    # Pré-empilhar A para simulação rápida
    A_stack = np.hstack(A_list)  # (K, K*p)

    boot_psi = np.empty((n_boot, horizon + 1, K, K), dtype=np.float64)
    accepted = 0
    rejected_explosive = 0
    attempts = 0
    max_attempts = n_boot * 3

    Y_init = Y[:p].copy()
    while accepted < n_boot and attempts < max_attempts:
        attempts += 1
        idx = rng.integers(0, T_eff, size=T_eff)
        U_star = U_centered[idx]

        # Simular série sintética Y_star (T x K)
        Y_star = np.empty((T, K), dtype=np.float64)
        Y_star[:p] = Y_init
        for t in range(p, T):
            # Empilhar y_{t-1}, ..., y_{t-p}
            lags_vec = np.concatenate([Y_star[t - j] for j in range(1, p + 1)])
            Y_star[t] = c + A_stack @ lags_vec + U_star[t - p]

        # Reestimar VAR(p)
        Y_dep_s, X_s = build_var_matrices(Y_star, p)
        B_s, _, _, _ = np.linalg.lstsq(X_s, Y_dep_s, rcond=None)
        U_s = Y_dep_s - X_s @ B_s
        Sigma_s = (U_s.T @ U_s) / (T_eff - X_s.shape[1])

        A_s = [B_s[1 + j * K: 1 + (j + 1) * K, :].T for j in range(p)]
        # Checar estabilidade rápida
        comp = np.zeros((K * p, K * p), dtype=np.float64)
        for j in range(p):
            comp[:K, j * K: (j + 1) * K] = A_s[j]
        if p > 1:
            comp[K:, : K * (p - 1)] = np.eye(K * (p - 1))
        if np.max(np.abs(np.linalg.eigvals(comp))) >= 0.9999:
            rejected_explosive += 1
            continue

        try:
            _, Psi_s, _, _ = compute_irf_and_fevd(A_s, Sigma_s, horizon=horizon)
        except np.linalg.LinAlgError:
            rejected_explosive += 1
            continue

        boot_psi[accepted] = Psi_s
        accepted += 1

    boot_psi = boot_psi[:accepted]
    q05 = np.percentile(boot_psi, 5, axis=0)
    q16 = np.percentile(boot_psi, 16, axis=0)
    q50 = np.percentile(boot_psi, 50, axis=0)
    q84 = np.percentile(boot_psi, 84, axis=0)
    q95 = np.percentile(boot_psi, 95, axis=0)

    return {
        "n_accepted": int(accepted),
        "n_rejected_explosive": int(rejected_explosive),
        "q05": q05,
        "q16": q16,
        "q50": q50,
        "q84": q84,
        "q95": q95,
    }


def ols_newey_west(y: np.ndarray, X: np.ndarray, bandwidth: int) -> Tuple[np.ndarray, np.ndarray]:
    """MQO com matriz de covariância HAC de Newey-West (kernel de Bartlett)."""
    T, k = X.shape
    XtX_inv = np.linalg.inv(X.T @ X)
    beta = XtX_inv @ (X.T @ y)
    u = y - X @ beta
    Xu = X * u[:, None]  # (T, k)

    S = Xu.T @ Xu
    for ell in range(1, bandwidth + 1):
        w = 1.0 - ell / (bandwidth + 1.0)
        Gamma_ell = Xu[ell:].T @ Xu[:-ell]
        S += w * (Gamma_ell + Gamma_ell.T)

    # Ajuste de amostra finita T / (T - k)
    V_hac = (T / float(T - k)) * (XtX_inv @ S @ XtX_inv)
    se = np.sqrt(np.maximum(np.diag(V_hac), 1e-18))
    return beta, se


def run_local_projections(df_q: pd.DataFrame, horizon: int = 12, n_lags: int = 2) -> List[Dict[str, Any]]:
    """
    Projeções Locais de Jordà (2005) para h = 0..12 trimestres:
      y_{t+h} - y_{t-1} = alpha_h + beta_h * shock_t + sum_{l=1}^L gamma_l W_{t-l} + delta Z_t + e_{t+h}
    Respostas: FBKF (100*ln), Indústria de Transformação (100*ln) e PIB (100*ln).
    Choques: d_juro_real (+1 p.p.) e dlog_cambio_efetivo_real (+10%, escalado de +1%).
    """
    diff_vars = ["dlog_pib", "dlog_fbkf", "dlog_ind_transf", "d_juro_real", "dlog_cambio_efetivo_real"]
    df_sub = df_q.dropna(subset=diff_vars).reset_index(drop=True)  # 1996Q2–2025Q4 (119 obs)
    # Precisamos também do nível em t-1 (1996Q1 está na linha 0 de df_q)
    # Vamos indexar diretamente sobre df_q (0..119) para pegar y_{t-1} exato!
    T_all = len(df_q)  # 120 (idx 0 = 1996Q1, idx 1 = 1996Q2, ..., idx 119 = 2025Q4)

    shocks = [
        ("d_juro_real", "Juro Real (+1 p.p.)", 1.0, ["dlog_pib", "dlog_fbkf", "dlog_ind_transf"]),
        ("dlog_cambio_efetivo_real", "Câmbio Efetivo Real (+10%)", 10.0, ["dlog_pib", "dlog_fbkf", "dlog_ind_transf", "d_juro_real"]),
    ]
    responses = [
        ("log_fbkf", "FBKF (%)"),
        ("log_ind_transf", "Indústria de Transformação (%)"),
        ("log_pib", "PIB (%)"),
    ]

    W_mat = df_q[diff_vars].values  # linha 0 tem NaN; linhas 1..119 válidas
    rows = []

    for shock_col, shock_label, scale, contemp_cols in shocks:
        x_all = df_q[shock_col].values
        Z_all = df_q[contemp_cols].values
        for resp_col, resp_label in responses:
            y_lvl = df_q[resp_col].values
            for h in range(0, horizon + 1):
                # t percorre de (1 + n_lags) até (T_all - 1 - h)
                t_start = 1 + n_lags
                t_end = T_all - h  # exclusivo
                ts = np.arange(t_start, t_end)
                dep = y_lvl[ts + h] - y_lvl[ts - 1]
                cols = [np.ones((len(ts), 1)), x_all[ts, None], Z_all[ts]]
                for ell in range(1, n_lags + 1):
                    cols.append(W_mat[ts - ell])
                X = np.hstack(cols)

                bw = max(h + 1, int(math.floor(4.0 * (len(ts) / 100.0) ** (2.0 / 9.0))))
                beta, se = ols_newey_west(dep, X, bandwidth=bw)
                est = float(beta[1] * scale)
                se_est = float(se[1] * scale)
                t_val = est / se_est if se_est > 0 else 0.0
                p_val = float(2.0 * (1.0 - stats.norm.cdf(abs(t_val))))
                rows.append({
                    "choque": shock_col,
                    "choque_label": shock_label,
                    "escala_choque": scale,
                    "resposta": resp_col,
                    "resposta_label": resp_label,
                    "horizonte": h,
                    "n_obs": int(len(ts)),
                    "nw_bandwidth": int(bw),
                    "beta": round(est, 4),
                    "se_hac": round(se_est, 4),
                    "t_stat": round(t_val, 3),
                    "p_val": round(p_val, 4),
                    "ic68_low": round(est - 1.0 * se_est, 4),
                    "ic68_high": round(est + 1.0 * se_est, 4),
                    "ic90_low": round(est - 1.6449 * se_est, 4),
                    "ic90_high": round(est + 1.6449 * se_est, 4),
                })

    pd.DataFrame(rows).to_csv(OUT_DIR / "camada2_local_projections.csv", index=False)
    return rows


def run_layer2(df_q: pd.DataFrame, timings: Dict[str, float]) -> Dict[str, Any]:
    """Executa Camada 2 completa: SVAR (Ordem A e B + Bootstrap 1.000x + FEVD + robustez pandemia) e Local Projections."""
    order_a = ["dlog_pib", "dlog_fbkf", "dlog_ind_transf", "d_juro_real", "dlog_cambio_efetivo_real"]
    order_b = ["dlog_cambio_efetivo_real", "d_juro_real", "dlog_pib", "dlog_fbkf", "dlog_ind_transf"]
    var_labels = {
        "dlog_pib": "PIB",
        "dlog_fbkf": "FBKF",
        "dlog_ind_transf": "Ind. Transf.",
        "d_juro_real": "Juro Real",
        "dlog_cambio_efetivo_real": "Câmbio Real",
    }

    df_var = df_q.dropna(subset=order_a).reset_index(drop=True)  # 1996Q2–2025Q4 (119 trimestres)
    Y_a = df_var[order_a].values
    Y_b = df_var[order_b].values

    # 2a. Seleção de defasagens e estimação SVAR
    t0 = time.perf_counter()
    lag_table, p_aic, p_bic = select_var_lag(Y_a, max_p=4)
    # Usar p_aic (ou mínimo 2 se AIC=1 para capturar dinâmica trimestral? Não — seguir estritamente AIC e reportar BIC!)
    # Se AIC=1 e BIC=1, vamos checar o que dá nos dados; usaremos p_chosen = p_aic (documentando p_bic também).
    p_chosen = p_aic
    fit_a = fit_var(Y_a, p_chosen)
    fit_b = fit_var(Y_b, p_chosen)

    horizon = 12
    _, psi_a, fevd_a, P_a = compute_irf_and_fevd(fit_a["A_list"], fit_a["Sigma_u"], horizon=horizon)
    _, psi_b, fevd_b, P_b = compute_irf_and_fevd(fit_b["A_list"], fit_b["Sigma_u"], horizon=horizon)

    # Checagem de robustez com p = 2 (para verificar sensibilidade à autocorrelação residual em d_juro_real)
    fit_a_p2 = fit_var(Y_a, 2)
    _, psi_a_p2, _, _ = compute_irf_and_fevd(fit_a_p2["A_list"], fit_a_p2["Sigma_u"], horizon=horizon)

    # Checagem de robustez com dummies para pandemia (2020Q2 e 2020Q3) na Ordem A
    d_2020q2 = (df_var["trimestre"] == "2020Q2").astype(float).values
    d_2020q3 = (df_var["trimestre"] == "2020Q3").astype(float).values
    exog_covid = np.column_stack([d_2020q2, d_2020q3])
    fit_a_covid = fit_var(Y_a, p_chosen, exog=exog_covid)
    _, psi_a_covid, _, P_a_covid = compute_irf_and_fevd(fit_a_covid["A_list"], fit_a_covid["Sigma_u"], horizon=horizon)

    timings["camada2_svar_estimacao_fevd_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)

    # 2b. Bootstrap Residual (1.000 replicações) para Ordem A e Ordem B
    t0 = time.perf_counter()
    boot_a = bootstrap_svar_irf(Y_a, fit_a, horizon=horizon, n_boot=1000, seed=SEED)
    t1 = time.perf_counter()
    boot_b = bootstrap_svar_irf(Y_b, fit_b, horizon=horizon, n_boot=1000, seed=SEED + 1)
    t2 = time.perf_counter()
    timings["camada2_svar_bootstrap_1000x_ordemA_ms"] = round((t1 - t0) * 1000.0, 2)
    timings["camada2_svar_bootstrap_1000x_ordemB_ms"] = round((t2 - t1) * 1000.0, 2)

    # Exportar tabelas CSV de IRFs acumuladas (Ordem A e Ordem B)
    def build_irf_rows(order: List[str], psi: np.ndarray, boot: Dict[str, Any], P: np.ndarray, ordem_nome: str) -> List[Dict[str, Any]]:
        rows = []
        K = len(order)
        for j in range(K):
            shock_sd = float(P[j, j])  # impacto estrutural de 1 DP
            for i in range(K):
                for h in range(0, horizon + 1):
                    rows.append({
                        "ordem": ordem_nome,
                        "choque": order[j],
                        "choque_label": var_labels[order[j]],
                        "choque_1dp_impacto": round(shock_sd, 4),
                        "resposta": order[i],
                        "resposta_label": var_labels[order[i]],
                        "horizonte": h,
                        "irf_acum_1dp": round(float(psi[h, i, j]), 4),
                        "ic68_low": round(float(boot["q16"][h, i, j]), 4),
                        "ic68_high": round(float(boot["q84"][h, i, j]), 4),
                        "ic90_low": round(float(boot["q05"][h, i, j]), 4),
                        "ic90_high": round(float(boot["q95"][h, i, j]), 4),
                    })
        return rows

    irf_rows_a = build_irf_rows(order_a, psi_a, boot_a, P_a, "Ordem_A_Atividade_Primeiro")
    irf_rows_b = build_irf_rows(order_b, psi_b, boot_b, P_b, "Ordem_B_Financeiro_Primeiro")
    pd.DataFrame(irf_rows_a).to_csv(OUT_DIR / "camada2_svar_irf_ordemA.csv", index=False)
    pd.DataFrame(irf_rows_b).to_csv(OUT_DIR / "camada2_svar_irf_ordemB.csv", index=False)

    # Exportar FEVD para h = 1, 4, 8, 12 (Ordem A e Ordem B)
    fevd_rows = []
    for ordem_nome, order, fevd_arr in [
        ("Ordem_A", order_a, fevd_a),
        ("Ordem_B", order_b, fevd_b),
    ]:
        for h in [1, 4, 8, 12]:
            for i, resp in enumerate(order):
                row = {"ordem": ordem_nome, "horizonte": h, "variavel": resp, "variavel_label": var_labels[resp]}
                for j, shock in enumerate(order):
                    row[f"choque_{shock}"] = round(float(fevd_arr[h - 1, i, j]), 2)
                fevd_rows.append(row)
    pd.DataFrame(fevd_rows).to_csv(OUT_DIR / "camada2_svar_fevd.csv", index=False)

    # Resumo da comparação Covid-dummy (Ordem A: choques de Juro Real e Câmbio sobre PIB, FBKF, Indústria em h=4, 8, 12)
    covid_check = []
    for shock_name in ["d_juro_real", "dlog_cambio_efetivo_real"]:
        j = order_a.index(shock_name)
        for resp_name in ["dlog_pib", "dlog_fbkf", "dlog_ind_transf"]:
            i = order_a.index(resp_name)
            for h in [4, 8, 12]:
                covid_check.append({
                    "choque": shock_name,
                    "resposta": resp_name,
                    "horizonte": h,
                    "irf_sem_dummy": round(float(psi_a[h, i, j]), 4),
                    "irf_com_dummy_2020Q2_Q3": round(float(psi_a_covid[h, i, j]), 4),
                    "irf_var_p2": round(float(psi_a_p2[h, i, j]), 4),
                })

    # 2c. Projeções Locais de Jordà
    t0 = time.perf_counter()
    lp_rows = run_local_projections(df_q, horizon=horizon, n_lags=2)
    timings["camada2_local_projections_hac_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)

    return {
        "amostra": f"{df_var['trimestre'].iloc[0]} a {df_var['trimestre'].iloc[-1]}",
        "n_obs_diff": int(len(df_var)),
        "ordem_a": order_a,
        "ordem_b": order_b,
        "selecao_lags": lag_table,
        "p_aic": p_aic,
        "p_bic": p_bic,
        "p_usado": p_chosen,
        "diagnosticos_ordemA": {
            "T_eff": fit_a["T_eff"],
            "max_eig_modulus": round(fit_a["max_root"], 4),
            "estavel": fit_a["stable"],
            "r2": dict(zip(order_a, fit_a["r2"])),
            "ljung_box_p_lag4": dict(zip(order_a, fit_a["ljung_box_p_lag4"])),
            "ljung_box_p_lag8": dict(zip(order_a, fit_a["ljung_box_p_lag8"])),
            "jarque_bera_p": dict(zip(order_a, fit_a["jarque_bera_p"])),
            "shock_1dp_diagonal": {order_a[k]: round(float(P_a[k, k]), 4) for k in range(5)},
            "boot_accepted": boot_a["n_accepted"],
            "boot_rejected_explosive": boot_a["n_rejected_explosive"],
        },
        "diagnosticos_ordemB": {
            "T_eff": fit_b["T_eff"],
            "max_eig_modulus": round(fit_b["max_root"], 4),
            "estavel": fit_b["stable"],
            "shock_1dp_diagonal": {order_b[k]: round(float(P_b[k, k]), 4) for k in range(5)},
            "boot_accepted": boot_b["n_accepted"],
            "boot_rejected_explosive": boot_b["n_rejected_explosive"],
        },
        "robustez_dummy_pandemia": covid_check,
        "irf_ordemA": irf_rows_a,
        "irf_ordemB": irf_rows_b,
        "fevd": fevd_rows,
        "local_projections": lp_rows,
    }


# =============================================================================
# CAMADA 3 — SIMULAÇÕES ESTRUTURAIS COMPARADAS (SFC vs. NK) + MONTE CARLO
# =============================================================================
def get_baseline_2025(df_anual: pd.DataFrame) -> Dict[str, float]:
    """Extrai o ponto de partida empírico de 2025 diretamente do painel anual validado."""
    row = df_anual[df_anual["ano"] == 2025].iloc[0]
    return {
        "ano_base": 2025,
        "dbgg_0": round(float(row["dbgg_pct_pib_dez"]), 2),               # ~78.64% PIB
        "fbkf_pib_0": round(float(row["taxa_investimento_ibge_pct"]), 2), # ~16.68% PIB
        "ind_va_0": round(float(row["part_ind_transf_va_pct"]), 2),       # ~13.81% VA
        "r_0": round(float(row["juro_real_expost_anual_pct"]), 2),        # ~9.66% a.a.
        "pi_0": round(float(row["ipca_anual_pct"]), 2),                   # ~4.26% a.a.
        "g_obs_2025": round(float(row["pib_var_real_anual_pct"]), 2),     # ~2.29% a.a.
        # Premissas calibradas de estado estacionário neutro (declaradas explicitamente)
        "g_pot_0": 2.00,      # crescimento potencial inicial (% a.a.)
        "r_star_0": 5.50,     # juro real neutro inicial (% a.a.)
        "pi_meta": 3.00,      # meta oficial de inflação CMN (% a.a.)
        "s_base_0": 0.00,     # resultado primário estrutural neutro (% PIB)
        "ig_0": 2.20,         # investimento público de referência (% PIB)
        "tau": 0.32,          # elasticidade/alíquota tributária agregada (carga tributária ~32% PIB)
    }


def default_params_sfc() -> Dict[str, float]:
    """Parâmetros estruturais do Modelo A (Pós-Keynesiano / SFC Simplificado)."""
    return {
        "c1": 0.65,            # propensão marginal a consumir sobre renda disponível
        "mu_m": 0.16,          # propensão marginal a importar
        "rho_y": 0.55,         # persistência do desvio de demanda
        "rho_I": 0.65,         # persistência do investimento privado
        "alpha_u": 0.08,       # acelerador do investimento (convergente e bem-comportado)
        "theta_ci": 0.35,      # efeito crowding-in do investimento público sobre o privado
        "eta_r": 0.25,         # sensibilidade da FBKF/PIB ao juro real (p.p. por +1 p.p. de juro)
        "beta_nx": 0.08,       # ganho de exportações líquidas (% PIB) por +1% câmbio efetivo real
        "lambda_kv": 0.05,     # efeito Kaldor-Verdoorn (ganho potencial moderado da expansão industrial/invest.)
        "psi_e": 0.070,        # sensibilidade da Indústria/VA (% VA) por +1% depreciação real
        "psi_I": 0.18,         # encadeamento da FBKF sobre Indústria/VA
        "psi_a": 0.35,         # ganho de participação industrial via produtividade
        "rho_pi": 0.60,        # inércia inflacionária
        "kappa_sfc": 0.12,     # pressão de demanda na inflação (só acima da folga crítica)
        "gamma_pt": 0.09,      # repasse cambial à inflação anualizada (por 1% de variação real)
        "gamma_api": 0.35,     # efeito desinflacionário de choque de produtividade
        "phi_pi_sfc": 0.30,    # resposta moderada do juro real à inflação
        "phi_d_sfc": 0.015,    # prêmio de risco quase nulo sobre dívida em moeda soberana
    }


def default_params_nk() -> Dict[str, float]:
    """Parâmetros estruturais do Modelo B (Novo-Keynesiano de Pequena Economia Aberta — estilo BCB)."""
    return {
        "alpha_h": 0.62,       # persistência do hiato do produto (IS)
        "alpha_r": 0.32,       # sensibilidade do hiato ao hiato de juros (r - r*)
        "alpha_g": 0.60,       # multiplicador fiscal de curto prazo na Curva IS
        "alpha_e": 0.035,      # efeito câmbio real na IS (por +1% depreciação real)
        "beta_1": 0.45,        # peso da inflação passada na Curva de Phillips
        "omega": 0.65,         # ancoragem de expectativas na meta de inflação
        "psi_dpi": 0.025,      # desancoragem de expectativas por alta da DBGG acima de d0
        "kappa_nk": 0.24,      # inclinação da Curva de Phillips
        "gamma_pt": 0.16,      # repasse cambial à inflação (maior que no SFC)
        "gamma_api": 0.45,     # alívio inflacionário de choque de produtividade
        "rho_i": 0.68,         # suavização da Regra de Taylor
        "phi_pi": 1.65,        # resposta da Taylor à inflação (>1, princípio de Taylor)
        "phi_y": 0.40,         # resposta da Taylor ao hiato do produto
        "phi_d": 0.12,         # sensibilidade do juro neutro r* à DBGG (+0.12 p.p. por +1 p.p. DBGG)
        "phi_def": 0.25,       # sensibilidade do prêmio de risco ao impulso deficitário
        "eta_r": 0.25,         # elasticidade-juros do investimento privado (crowding-out)
        "theta_uip": 0.80,     # apreciação cambial endógena por diferencial de juros (UIP)
        "psi_e": 0.045,        # sensibilidade da Indústria/VA ao câmbio real
        "psi_r": 0.12,         # compressão industrial por juro real acima do neutro
        "psi_a": 0.40,         # ganho industrial por choque de produtividade
        "lambda_k": 0.08,      # contribuição do investimento extra ao potencial
    }


def make_scenario_shocks(scenario: str, T: int = 20) -> Dict[str, np.ndarray]:
    """Define os 4 cenários padronizados + baseline para T = 20 trimestres (5 anos)."""
    shocks = {
        "ig_shock": np.zeros(T, dtype=np.float64),     # p.p. do PIB em investimento público
        "r_shock": np.zeros(T, dtype=np.float64),      # p.p. a.a. choque monetário exógeno
        "prod_shock": np.zeros(T, dtype=np.float64),   # p.p. a.a. crescimento potencial/produtividade
        "fx_shock": np.zeros(T, dtype=np.float64),     # % depreciação real sustentada (NaN = endógeno)
        "fx_exog": np.zeros(T, dtype=np.bool_),
    }
    if scenario == "c1_invest_publico":
        shocks["ig_shock"][:8] = 1.0  # +1,0% PIB por 8 trimestres
    elif scenario == "c2_choque_monetario":
        shocks["r_shock"][:8] = -2.0  # -2,0 p.p. por 8 trimestres
    elif scenario == "c3a_produtividade":
        shocks["prod_shock"][:] = 1.0  # +1,0 p.p. a.a. sustentado
    elif scenario == "c3b_cambio_real":
        shocks["fx_shock"][:] = 10.0   # +10% depreciação real sustentada
        shocks["fx_exog"][:] = True
    return shocks


def simulate_sfc(base: Dict[str, float], params: Dict[str, float], scenario: str, T: int = 20) -> Dict[str, np.ndarray]:
    """Simula o Modelo A (Pós-Keynesiano / SFC Simplificado) por T trimestres."""
    sh = make_scenario_shocks(scenario, T)
    tau = base["tau"]
    mult = 1.0 / (1.0 - params["c1"] * (1.0 - tau) + params["mu_m"])

    # Vetores de trajetória (t = 0..T, onde 0 é o baseline 2025)
    Y = np.zeros(T + 1)
    Y_pot = np.zeros(T + 1)
    g_ann = np.zeros(T + 1)
    gap = np.zeros(T + 1)
    fbkf = np.zeros(T + 1)
    ind = np.zeros(T + 1)
    pi = np.zeros(T + 1)
    r = np.zeros(T + 1)
    fx = np.zeros(T + 1)
    d = np.zeros(T + 1)
    s_prim = np.zeros(T + 1)

    Y[0] = 100.0
    Y_pot[0] = 100.0
    g_ann[0] = base["g_obs_2025"]
    gap[0] = 0.0
    fbkf[0] = base["fbkf_pib_0"]
    ind[0] = base["ind_va_0"]
    pi[0] = base["pi_0"]
    r[0] = base["r_0"]
    fx[0] = 0.0
    d[0] = base["dbgg_0"]
    s_prim[0] = base["s_base_0"]

    ip_0 = base["fbkf_pib_0"] - base["ig_0"]
    ip_prev = ip_0
    r_base_path = np.zeros(T + 1)
    r_base_path[0] = base["r_0"]
    for t in range(1, T + 1):
        r_base_path[t] = 0.85 * r_base_path[t - 1] + 0.15 * base["r_star_0"]

    for t in range(1, T + 1):
        ig_s = sh["ig_shock"][t - 1]
        r_s = sh["r_shock"][t - 1]
        a_s = sh["prod_shock"][t - 1]
        fx_t = sh["fx_shock"][t - 1] if sh["fx_exog"][t - 1] else 0.70 * fx[t - 1]
        fx[t] = fx_t
        dfx_t = fx[t] - fx[t - 1]

        # Juro real administrado convergindo ao baseline + resposta moderada à inflação + choque monetário
        r_t = (
            r_base_path[t]
            + params["phi_pi_sfc"] * (pi[t - 1] - base["pi_meta"])
            + params["phi_d_sfc"] * max(0.0, d[t - 1] - base["dbgg_0"])
            + r_s
        )
        r_t = max(0.5, r_t)
        r[t] = r_t
        r_dev = r[t - 1] - r_base_path[t - 1]

        # Investimento privado (% PIB): acelerador + crowding-in - custo de capital + produtividade
        ip_t = (
            ip_0
            + params["rho_I"] * (ip_prev - ip_0)
            + params["alpha_u"] * gap[t - 1]
            + params["theta_ci"] * ig_s
            - params["eta_r"] * r_dev
            + 0.25 * a_s
        )
        ip_prev = ip_t
        fbkf[t] = max(10.0, ip_t + base["ig_0"] + ig_s)

        # Desvio de demanda em relação ao potencial (fechamento keynesiano/SFC)
        auton_imp = (ip_t - ip_0) + ig_s + params["beta_nx"] * fx_t
        gap[t] = params["rho_y"] * gap[t - 1] + (1.0 - params["rho_y"]) * (mult * auton_imp)

        # Indústria de transformação (% VA)
        ind[t] = (
            base["ind_va_0"]
            + 0.70 * (ind[t - 1] - base["ind_va_0"])
            + (1.0 - 0.70) * (
                params["psi_e"] * fx_t
                + params["psi_I"] * (fbkf[t] - base["fbkf_pib_0"])
                + params["psi_a"] * a_s
            )
        )

        # Produto potencial endógeno (Kaldor-Verdoorn + acumulação de capital + choque de produtividade)
        g_pot_t = (
            base["g_pot_0"]
            + a_s
            + params["lambda_kv"] * max(0.0, (fbkf[t] - base["fbkf_pib_0"]) + (ind[t] - base["ind_va_0"]))
        )
        Y_pot[t] = Y_pot[t - 1] * (1.0 + g_pot_t / 400.0)
        Y[t] = Y_pot[t] * (1.0 + gap[t] / 100.0)
        g_ann[t] = 400.0 * (Y[t] / Y[t - 1] - 1.0)

        # Inflação (conflito distributivo + custos cambiais; demanda só pressiona acima de folga crítica de +1.5%)
        demand_press = max(0.0, gap[t] - 1.5)
        pi[t] = (
            base["pi_meta"]
            + params["rho_pi"] * (pi[t - 1] - base["pi_meta"])
            + params["kappa_sfc"] * demand_press
            + params["gamma_pt"] * dfx_t
            - params["gamma_api"] * a_s
        )
        pi[t] = max(1.0, pi[t])

        # Primário (% PIB anualizado) e dinâmica exata da DBGG
        s_prim[t] = base["s_base_0"] + tau * gap[t] - ig_s
        d[t] = ((1.0 + r[t - 1] / 400.0) / (1.0 + g_ann[t] / 400.0)) * d[t - 1] - s_prim[t] / 4.0

    return {
        "Y": Y, "Y_pot": Y_pot, "g_ann": g_ann, "gap": gap,
        "fbkf": fbkf, "ind": ind, "pi": pi, "r": r, "fx": fx, "d": d, "s_prim": s_prim,
    }


def simulate_nk(base: Dict[str, float], params: Dict[str, float], scenario: str, T: int = 20) -> Dict[str, np.ndarray]:
    """Simula o Modelo B (Novo-Keynesiano de Pequena Economia Aberta — estilo BCB) por T trimestres."""
    sh = make_scenario_shocks(scenario, T)
    tau = base["tau"]

    Y = np.zeros(T + 1)
    Y_pot = np.zeros(T + 1)
    g_ann = np.zeros(T + 1)
    gap = np.zeros(T + 1)
    fbkf = np.zeros(T + 1)
    ind = np.zeros(T + 1)
    pi = np.zeros(T + 1)
    r = np.zeros(T + 1)
    r_star = np.zeros(T + 1)
    i_nom = np.zeros(T + 1)
    fx = np.zeros(T + 1)
    d = np.zeros(T + 1)
    s_prim = np.zeros(T + 1)

    Y[0] = 100.0
    Y_pot[0] = 100.0
    g_ann[0] = base["g_obs_2025"]
    gap[0] = 0.0
    fbkf[0] = base["fbkf_pib_0"]
    ind[0] = base["ind_va_0"]
    pi[0] = base["pi_0"]
    r[0] = base["r_0"]
    r_star[0] = base["r_star_0"]
    i_nom[0] = base["r_0"] + base["pi_0"]
    fx[0] = 0.0
    d[0] = base["dbgg_0"]
    s_prim[0] = base["s_base_0"]

    for t in range(1, T + 1):
        ig_s = sh["ig_shock"][t - 1]
        r_s = sh["r_shock"][t - 1]
        a_s = sh["prod_shock"][t - 1]

        # Juro neutro endógeno com prêmio de risco fiscal (dívida acima do baseline + impulso deficitário)
        r_star[t] = (
            base["r_star_0"]
            + params["phi_d"] * max(0.0, d[t - 1] - base["dbgg_0"])
            + params["phi_def"] * max(0.0, ig_s)
            - 0.20 * a_s  # produtividade maior reduz risco/prêmio estrutural
        )

        # Câmbio real: exógeno no Cenário 3b ou UIP suavizada nos demais
        if sh["fx_exog"][t - 1]:
            fx[t] = sh["fx_shock"][t - 1]
        else:
            fx[t] = 0.72 * fx[t - 1] - params["theta_uip"] * (r[t - 1] - r_star[t - 1]) + 0.10 * max(0.0, d[t - 1] - base["dbgg_0"])
        dfx_t = fx[t] - fx[t - 1]

        # Curva IS (hiato do produto)
        gap[t] = (
            params["alpha_h"] * gap[t - 1]
            - params["alpha_r"] * (r[t - 1] - r_star[t - 1])
            + params["alpha_g"] * ig_s
            + params["alpha_e"] * fx[t - 1]
        )

        # Expectativas de inflação + Curva de Phillips
        e_pi = (
            params["omega"] * base["pi_meta"]
            + (1.0 - params["omega"]) * pi[t - 1]
            + params["psi_dpi"] * max(0.0, d[t - 1] - base["dbgg_0"])
        )
        pi[t] = (
            params["beta_1"] * pi[t - 1]
            + (1.0 - params["beta_1"]) * e_pi
            + params["kappa_nk"] * gap[t]
            + params["gamma_pt"] * dfx_t
            - params["gamma_api"] * a_s
        )
        pi[t] = max(1.0, pi[t])

        # Regra de Taylor (suavizada) com choque monetário exógeno r_s no alvo da taxa
        i_target = (
            r_star[t]
            + base["pi_meta"]
            + params["phi_pi"] * (pi[t] - base["pi_meta"])
            + params["phi_y"] * gap[t]
            + r_s
        )
        i_nom[t] = params["rho_i"] * i_nom[t - 1] + (1.0 - params["rho_i"]) * i_target
        r[t] = max(0.5, i_nom[t] - e_pi)

        # Investimento (FBKF/PIB): crowding-out por (r - r_star_0) + investimento público + ciclo + produtividade
        fbkf[t] = (
            base["fbkf_pib_0"]
            + 0.65 * (fbkf[t - 1] - base["fbkf_pib_0"])
            + (1.0 - 0.65) * (
                0.28 * gap[t]
                + 0.85 * ig_s
                - params["eta_r"] * (r[t] - base["r_star_0"])
                + 0.55 * a_s
            )
        )
        fbkf[t] = max(10.0, fbkf[t])

        # Indústria de Transformação (% VA)
        ind[t] = (
            base["ind_va_0"]
            + 0.70 * (ind[t - 1] - base["ind_va_0"])
            + (1.0 - 0.70) * (
                params["psi_e"] * fx[t]
                - params["psi_r"] * (r[t] - base["r_star_0"])
                + params["psi_a"] * a_s
            )
        )

        # Produto potencial (oferta/produtividade) + PIB real
        g_pot_t = base["g_pot_0"] + a_s + params["lambda_k"] * (fbkf[t - 1] - base["fbkf_pib_0"])
        Y_pot[t] = Y_pot[t - 1] * (1.0 + g_pot_t / 400.0)
        Y[t] = Y_pot[t] * (1.0 + gap[t] / 100.0)
        g_ann[t] = 400.0 * (Y[t] / Y[t - 1] - 1.0)

        # Primário e dinâmica exata da DBGG (mesma identidade contábil do Modelo A)
        s_prim[t] = base["s_base_0"] + tau * gap[t] - ig_s
        d[t] = ((1.0 + r[t - 1] / 400.0) / (1.0 + g_ann[t] / 400.0)) * d[t - 1] - s_prim[t] / 4.0

    return {
        "Y": Y, "Y_pot": Y_pot, "g_ann": g_ann, "gap": gap,
        "fbkf": fbkf, "ind": ind, "pi": pi, "r": r, "r_star": r_star,
        "fx": fx, "d": d, "s_prim": s_prim,
    }


def run_monte_carlo_sensitivity(
    base: Dict[str, float],
    scenarios: List[str],
    n_draws: int = 2000,
    T: int = 20,
    seed: int = SEED + 99,
    save_csv: bool = True,
) -> Dict[str, Any]:
    """
    Análise de Sensibilidade Monte Carlo (2.000 sorteios) vetorizada em NumPy:
    Varia simultaneamente os 4 parâmetros mais disputados na literatura:
      1. Multiplicador fiscal / crowding-in (SFC: c1, theta_ci; NK: alpha_g)
      2. Sensibilidade do prêmio de risco à dívida (SFC: phi_d_sfc; NK: phi_d)
      3. Elasticidade-juros do investimento (eta_r)
      4. Repasse cambial à inflação (gamma_pt)
    """
    rng = np.random.default_rng(seed)
    p_sfc = default_params_sfc()
    p_nk = default_params_nk()

    # Sorteios uniformes em faixas plausíveis da literatura brasileira
    sfc_c1 = rng.uniform(0.52, 0.76, size=n_draws)
    sfc_theta_ci = rng.uniform(0.00, 0.65, size=n_draws)
    sfc_phi_d = rng.uniform(0.00, 0.06, size=n_draws)
    sfc_eta_r = rng.uniform(0.08, 0.45, size=n_draws)
    sfc_gamma_pt = rng.uniform(0.04, 0.18, size=n_draws)

    nk_alpha_g = rng.uniform(0.30, 1.05, size=n_draws)
    nk_phi_d = rng.uniform(0.03, 0.24, size=n_draws)
    nk_eta_r = rng.uniform(0.08, 0.45, size=n_draws)
    nk_gamma_pt = rng.uniform(0.08, 0.26, size=n_draws)

    tau = base["tau"]
    ip_0 = base["fbkf_pib_0"] - base["ig_0"]
    r_base_path = np.zeros(T + 1)
    r_base_path[0] = base["r_0"]
    for t in range(1, T + 1):
        r_base_path[t] = 0.85 * r_base_path[t - 1] + 0.15 * base["r_star_0"]

    def sim_sfc_vec(scenario: str) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
        sh = make_scenario_shocks(scenario, T)
        mult = 1.0 / (1.0 - sfc_c1 * (1.0 - tau) + p_sfc["mu_m"])
        Y = np.full(n_draws, 100.0)
        Y_pot = np.full(n_draws, 100.0)
        gap = np.zeros(n_draws)
        ip = np.full(n_draws, ip_0)
        fbkf = np.full(n_draws, base["fbkf_pib_0"])
        ind = np.full(n_draws, base["ind_va_0"])
        pi = np.full(n_draws, base["pi_0"])
        r = np.full(n_draws, base["r_0"])
        fx = np.zeros(n_draws)
        d = np.full(n_draws, base["dbgg_0"])

        for t in range(1, T + 1):
            ig_s = sh["ig_shock"][t - 1]
            r_s = sh["r_shock"][t - 1]
            a_s = sh["prod_shock"][t - 1]
            fx_new = np.full(n_draws, sh["fx_shock"][t - 1]) if sh["fx_exog"][t - 1] else 0.70 * fx
            dfx = fx_new - fx
            fx = fx_new

            r_prev = r
            r_dev = r_prev - r_base_path[t - 1]
            r = np.maximum(
                0.5,
                r_base_path[t]
                + p_sfc["phi_pi_sfc"] * (pi - base["pi_meta"])
                + sfc_phi_d * np.maximum(0.0, d - base["dbgg_0"])
                + r_s,
            )
            ip = (
                ip_0
                + p_sfc["rho_I"] * (ip - ip_0)
                + p_sfc["alpha_u"] * gap
                + sfc_theta_ci * ig_s
                - sfc_eta_r * r_dev
                + 0.25 * a_s
            )
            fbkf = np.maximum(10.0, ip + base["ig_0"] + ig_s)
            auton = (ip - ip_0) + ig_s + p_sfc["beta_nx"] * fx
            gap = p_sfc["rho_y"] * gap + (1.0 - p_sfc["rho_y"]) * (mult * auton)
            ind = (
                base["ind_va_0"]
                + 0.70 * (ind - base["ind_va_0"])
                + 0.30 * (
                    p_sfc["psi_e"] * fx
                    + p_sfc["psi_I"] * (fbkf - base["fbkf_pib_0"])
                    + p_sfc["psi_a"] * a_s
                )
            )
            g_pot_t = base["g_pot_0"] + a_s + p_sfc["lambda_kv"] * np.maximum(0.0, (fbkf - base["fbkf_pib_0"]) + (ind - base["ind_va_0"]))
            Y_prev = Y
            Y_pot = Y_pot * (1.0 + g_pot_t / 400.0)
            Y = Y_pot * (1.0 + gap / 100.0)
            g_ann = 400.0 * (Y / Y_prev - 1.0)
            pi = np.maximum(
                1.0,
                base["pi_meta"]
                + p_sfc["rho_pi"] * (pi - base["pi_meta"])
                + p_sfc["kappa_sfc"] * np.maximum(0.0, gap - 1.5)
                + sfc_gamma_pt * dfx
                - p_sfc["gamma_api"] * a_s,
            )
            s_prim = base["s_base_0"] + tau * gap - ig_s
            d = ((1.0 + r_prev / 400.0) / (1.0 + g_ann / 400.0)) * d - s_prim / 4.0

        return Y, d, fbkf, ind

    def sim_nk_vec(scenario: str) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
        sh = make_scenario_shocks(scenario, T)
        Y = np.full(n_draws, 100.0)
        Y_pot = np.full(n_draws, 100.0)
        gap = np.zeros(n_draws)
        fbkf = np.full(n_draws, base["fbkf_pib_0"])
        ind = np.full(n_draws, base["ind_va_0"])
        pi = np.full(n_draws, base["pi_0"])
        r = np.full(n_draws, base["r_0"])
        r_star = np.full(n_draws, base["r_star_0"])
        i_nom = np.full(n_draws, base["r_0"] + base["pi_0"])
        fx = np.zeros(n_draws)
        d = np.full(n_draws, base["dbgg_0"])

        for t in range(1, T + 1):
            ig_s = sh["ig_shock"][t - 1]
            r_s = sh["r_shock"][t - 1]
            a_s = sh["prod_shock"][t - 1]

            r_prev = r
            r_star_prev = r_star
            r_star = (
                base["r_star_0"]
                + nk_phi_d * np.maximum(0.0, d - base["dbgg_0"])
                + p_nk["phi_def"] * max(0.0, ig_s)
                - 0.20 * a_s
            )
            fx_prev = fx
            if sh["fx_exog"][t - 1]:
                fx = np.full(n_draws, sh["fx_shock"][t - 1])
            else:
                fx = 0.72 * fx - p_nk["theta_uip"] * (r_prev - r_star_prev) + 0.10 * np.maximum(0.0, d - base["dbgg_0"])
            dfx = fx - fx_prev

            gap = (
                p_nk["alpha_h"] * gap
                - p_nk["alpha_r"] * (r_prev - r_star_prev)
                + nk_alpha_g * ig_s
                + p_nk["alpha_e"] * fx_prev
            )
            e_pi = p_nk["omega"] * base["pi_meta"] + (1.0 - p_nk["omega"]) * pi + p_nk["psi_dpi"] * np.maximum(0.0, d - base["dbgg_0"])
            pi = np.maximum(
                1.0,
                p_nk["beta_1"] * pi
                + (1.0 - p_nk["beta_1"]) * e_pi
                + p_nk["kappa_nk"] * gap
                + nk_gamma_pt * dfx
                - p_nk["gamma_api"] * a_s,
            )
            i_target = r_star + base["pi_meta"] + p_nk["phi_pi"] * (pi - base["pi_meta"]) + p_nk["phi_y"] * gap + r_s
            i_nom = p_nk["rho_i"] * i_nom + (1.0 - p_nk["rho_i"]) * i_target
            r = np.maximum(0.5, i_nom - e_pi)

            fbkf_prev = fbkf
            fbkf = np.maximum(
                10.0,
                base["fbkf_pib_0"]
                + 0.65 * (fbkf - base["fbkf_pib_0"])
                + 0.35 * (0.28 * gap + 0.85 * ig_s - nk_eta_r * (r - base["r_star_0"]) + 0.55 * a_s),
            )
            ind = (
                base["ind_va_0"]
                + 0.70 * (ind - base["ind_va_0"])
                + 0.30 * (p_nk["psi_e"] * fx - p_nk["psi_r"] * (r - base["r_star_0"]) + p_nk["psi_a"] * a_s)
            )
            g_pot_t = base["g_pot_0"] + a_s + p_nk["lambda_k"] * (fbkf_prev - base["fbkf_pib_0"])
            Y_prev = Y
            Y_pot = Y_pot * (1.0 + g_pot_t / 400.0)
            Y = Y_pot * (1.0 + gap / 100.0)
            g_ann = 400.0 * (Y / Y_prev - 1.0)

            s_prim = base["s_base_0"] + tau * gap - ig_s
            d = ((1.0 + r_prev / 400.0) / (1.0 + g_ann / 400.0)) * d - s_prim / 4.0

        return Y, d, fbkf, ind

    # Baseline para cada sorteio (para medir desvios limpos Cenário - Baseline!)
    Y0_sfc, d0_sfc, f0_sfc, i0_sfc = sim_sfc_vec("baseline")
    Y0_nk, d0_nk, f0_nk, i0_nk = sim_nk_vec("baseline")

    mc_rows = []
    for sc in scenarios:
        for model_name, fn, base_vals in [
            ("Modelo_A_SFC", sim_sfc_vec, (Y0_sfc, d0_sfc, f0_sfc, i0_sfc)),
            ("Modelo_B_NK", sim_nk_vec, (Y0_nk, d0_nk, f0_nk, i0_nk)),
        ]:
            Ys, ds, fs, inds = fn(sc)
            dy_pct = 100.0 * (Ys / base_vals[0] - 1.0)
            dd_pp = ds - base_vals[1]
            df_pp = fs - base_vals[2]
            di_pp = inds - base_vals[3]

            mc_rows.append({
                "cenario": sc,
                "modelo": model_name,
                "n_sorteios": n_draws,
                "dPIB_T20_p10": round(float(np.percentile(dy_pct, 10)), 3),
                "dPIB_T20_p50": round(float(np.percentile(dy_pct, 50)), 3),
                "dPIB_T20_p90": round(float(np.percentile(dy_pct, 90)), 3),
                "dPIB_T20_dp": round(float(np.std(dy_pct)), 3),
                "prob_dPIB_pos_pct": round(float(100.0 * np.mean(dy_pct > 0)), 1),
                "dDBGG_T20_p10": round(float(np.percentile(dd_pp, 10)), 3),
                "dDBGG_T20_p50": round(float(np.percentile(dd_pp, 50)), 3),
                "dDBGG_T20_p90": round(float(np.percentile(dd_pp, 90)), 3),
                "dDBGG_T20_dp": round(float(np.std(dd_pp)), 3),
                "prob_dDBGG_cai_pct": round(float(100.0 * np.mean(dd_pp < 0)), 1),
                "dFBKF_T20_p50": round(float(np.percentile(df_pp, 50)), 3),
                "dInd_T20_p50": round(float(np.percentile(di_pp, 50)), 3),
            })

    if save_csv:
        pd.DataFrame(mc_rows).to_csv(OUT_DIR / "camada3_sensibilidade_mc.csv", index=False)
    return {
        "n_sorteios": n_draws,
        "total_trajetorias_simuladas": n_draws * len(scenarios) * 2,
        "resumo": mc_rows,
    }


def run_layer3(df_anual: pd.DataFrame, timings: Dict[str, float]) -> Dict[str, Any]:
    """Executa Camada 3: Simulações Estruturais Comparadas (SFC vs NK) + Sensibilidade Monte Carlo."""
    base = get_baseline_2025(df_anual)
    p_sfc = default_params_sfc()
    p_nk = default_params_nk()
    T = 20

    scenarios = [
        ("baseline", "Baseline (Sem Choque)"),
        ("c1_invest_publico", "Cenário 1: Investimento Público (+1,0% PIB por 8 tri)"),
        ("c2_choque_monetario", "Cenário 2: Choque Monetário (-2,0 p.p. por 8 tri)"),
        ("c3a_produtividade", "Cenário 3a: Oferta/Produtividade (+1,0 p.p. a.a.)"),
        ("c3b_cambio_real", "Cenário 3b: Câmbio Efetivo Real (+10% sustentado)"),
    ]

    t0 = time.perf_counter()
    trajs: Dict[str, Dict[str, Dict[str, List[float]]]] = {"Modelo_A_SFC": {}, "Modelo_B_NK": {}}
    csv_rows = []
    summary_rows = []

    base_sfc = simulate_sfc(base, p_sfc, "baseline", T=T)
    base_nk = simulate_nk(base, p_nk, "baseline", T=T)

    for sc_code, sc_label in scenarios:
        res_sfc = simulate_sfc(base, p_sfc, sc_code, T=T)
        res_nk = simulate_nk(base, p_nk, sc_code, T=T)

        for model_name, res, b_res in [
            ("Modelo_A_SFC", res_sfc, base_sfc),
            ("Modelo_B_NK", res_nk, base_nk),
        ]:
            trajs[model_name][sc_code] = {
                k: [round(float(v), 4) for v in res[k]]
                for k in ["Y", "g_ann", "gap", "fbkf", "ind", "pi", "r", "fx", "d", "s_prim"]
            }
            for t in range(0, T + 1):
                csv_rows.append({
                    "modelo": model_name,
                    "cenario": sc_code,
                    "cenario_label": sc_label,
                    "t": t,
                    "Y_idx": round(float(res["Y"][t]), 4),
                    "dPIB_vs_base_pct": round(float(100.0 * (res["Y"][t] / b_res["Y"][t] - 1.0)), 4),
                    "g_ann_pct": round(float(res["g_ann"][t]), 4),
                    "fbkf_pib_pct": round(float(res["fbkf"][t]), 4),
                    "dFBKF_vs_base_pp": round(float(res["fbkf"][t] - b_res["fbkf"][t]), 4),
                    "ind_va_pct": round(float(res["ind"][t]), 4),
                    "dInd_vs_base_pp": round(float(res["ind"][t] - b_res["ind"][t]), 4),
                    "ipca_pct": round(float(res["pi"][t]), 4),
                    "dIPCA_vs_base_pp": round(float(res["pi"][t] - b_res["pi"][t]), 4),
                    "juro_real_pct": round(float(res["r"][t]), 4),
                    "dJuro_vs_base_pp": round(float(res["r"][t] - b_res["r"][t]), 4),
                    "dbgg_pib_pct": round(float(res["d"][t]), 4),
                    "dDBGG_vs_base_pp": round(float(res["d"][t] - b_res["d"][t]), 4),
                })

            summary_rows.append({
                "cenario": sc_code,
                "cenario_label": sc_label,
                "modelo": model_name,
                "PIB_T8_vs_base_pct": round(float(100.0 * (res["Y"][8] / b_res["Y"][8] - 1.0)), 3),
                "PIB_T20_vs_base_pct": round(float(100.0 * (res["Y"][20] / b_res["Y"][20] - 1.0)), 3),
                "FBKF_T8_pp": round(float(res["fbkf"][8] - b_res["fbkf"][8]), 3),
                "FBKF_T20_pp": round(float(res["fbkf"][20] - b_res["fbkf"][20]), 3),
                "IndVA_T20_pp": round(float(res["ind"][20] - b_res["ind"][20]), 3),
                "IPCA_media_T1_20_pp": round(float(np.mean(res["pi"][1:] - b_res["pi"][1:])), 3),
                "JuroReal_media_T1_20_pp": round(float(np.mean(res["r"][1:] - b_res["r"][1:])), 3),
                "DBGG_T20_nivel_pct": round(float(res["d"][20]), 2),
                "DBGG_T20_vs_base_pp": round(float(res["d"][20] - b_res["d"][20]), 3),
            })

    pd.DataFrame(csv_rows).to_csv(OUT_DIR / "camada3_simulacoes_cenarios.csv", index=False)
    timings["camada3_simulacoes_comparadas_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)

    # Monte Carlo 2.000 sorteios
    t0 = time.perf_counter()
    mc_res = run_monte_carlo_sensitivity(
        base,
        ["c1_invest_publico", "c2_choque_monetario", "c3a_produtividade", "c3b_cambio_real"],
        n_draws=2000,
        T=T,
    )
    timings["camada3_monte_carlo_2000x_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)

    return {
        "baseline_2025": base,
        "parametros_sfc": p_sfc,
        "parametros_nk": p_nk,
        "resumo_cenarios": summary_rows,
        "trajetorias": trajs,
        "monte_carlo": mc_res,
    }


def run_stress_benchmark(base: Dict[str, float]) -> Dict[str, Any]:
    """Micro-benchmark de estresse na CPU (100.000 sorteios vetorizados e álgebra linear) para embasar parecer de GPU."""
    t0 = time.perf_counter()
    _ = run_monte_carlo_sensitivity(base, ["c1_invest_publico"], n_draws=100_000, T=20, seed=SEED + 777, save_csv=False)
    t_mc_100k_ms = round((time.perf_counter() - t0) * 1000.0, 2)

    # Multiplicação de matrizes 2000x2000 em float64 (CPU BLAS)
    rng = np.random.default_rng(SEED)
    A = rng.standard_normal((2000, 2000))
    B = rng.standard_normal((2000, 2000))
    t0 = time.perf_counter()
    _ = A @ B
    t_matmul_ms = round((time.perf_counter() - t0) * 1000.0, 2)

    return {
        "mc_100k_trajetorias_20tri_cpu_ms": t_mc_100k_ms,
        "matmul_2000x2000_fp64_cpu_ms": t_matmul_ms,
    }


# =============================================================================
# GERADOR DE PAINEL VISUAL INTERATIVO EM HTML + SVG PURO (SEM CDNs EXTERNOS)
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
    """Gera um gráfico SVG puro limpo com eixos, grade, bandas de confiança opcionais e legenda."""
    ml, mr, mt, mb = 56, 18, 34, 44
    pw = width - ml - mr
    ph = height - mt - mb

    all_vals: List[float] = []
    for s in series_list:
        all_vals.extend([v for v in s["values"] if v is not None and not math.isnan(v)])
    if bands:
        for b in bands:
            all_vals.extend([v for v in b["low"] if v is not None and not math.isnan(v)])
            all_vals.extend([v for v in b["high"] if v is not None and not math.isnan(v)])
    if zero_line:
        all_vals.append(0.0)

    ymin = min(all_vals)
    ymax = max(all_vals)
    if abs(ymax - ymin) < 1e-6:
        ymin -= 1.0
        ymax += 1.0
    pad = 0.08 * (ymax - ymin)
    ymin -= pad
    ymax += pad

    n = len(x_labels)
    def sx(i: int) -> float:
        return ml + (i / max(1, n - 1)) * pw

    def sy(v: float) -> float:
        return mt + (1.0 - (v - ymin) / (ymax - ymin)) * ph

    parts = [
        f'<svg viewBox="0 0 {width} {height}" width="100%" class="chart-svg" role="img" aria-label="{title}">',
        f'<rect x="0" y="0" width="{width}" height="{height}" rx="8" fill="#ffffff" stroke="#e2e8f0"/>',
        f'<text x="{ml}" y="20" font-size="12.5" font-weight="700" fill="#0f172a">{title}</text>',
        f'<text x="{width - mr}" y="20" text-anchor="end" font-size="10" fill="#64748b">{y_label}</text>',
    ]

    # Grade horizontal (5 níveis)
    for k in range(5):
        v = ymin + (k / 4.0) * (ymax - ymin)
        y = sy(v)
        parts.append(f'<line x1="{ml}" y1="{y:.1f}" x2="{width - mr}" y2="{y:.1f}" stroke="#f1f5f9" stroke-width="1"/>')
        parts.append(f'<text x="{ml - 6}" y="{y + 3.5:.1f}" text-anchor="end" font-size="9.5" fill="#64748b">{v:.1f}</text>')

    if zero_line and ymin <= 0.0 <= ymax:
        y0 = sy(0.0)
        parts.append(f'<line x1="{ml}" y1="{y0:.1f}" x2="{width - mr}" y2="{y0:.1f}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4,3"/>')

    # Bandas de confiança
    if bands:
        for b in bands:
            pts_top = []
            pts_bot = []
            for i in range(n):
                lo, hi = b["low"][i], b["high"][i]
                if lo is not None and hi is not None and not (math.isnan(lo) or math.isnan(hi)):
                    pts_top.append(f"{sx(i):.1f},{sy(hi):.1f}")
                    pts_bot.append(f"{sx(i):.1f},{sy(lo):.1f}")
            if pts_top:
                poly = " ".join(pts_top + list(reversed(pts_bot)))
                parts.append(f'<polygon points="{poly}" fill="{b["color"]}" fill-opacity="{b.get("opacity", 0.22)}" stroke="none"/>')

    # Linhas de séries
    for s in series_list:
        segs = []
        curr = []
        for i, v in enumerate(s["values"]):
            if v is not None and not math.isnan(v):
                curr.append(f"{sx(i):.1f},{sy(v):.1f}")
            else:
                if curr:
                    segs.append(curr)
                    curr = []
        if curr:
            segs.append(curr)
        dash = f' stroke-dasharray="{s["dash"]}"' if s.get("dash") else ""
        sw = s.get("width", 2.1)
        for seg in segs:
            parts.append(f'<polyline fill="none" stroke="{s["color"]}" stroke-width="{sw}"{dash} points="{" ".join(seg)}"/>')

    # Eixo X (5 a 7 rótulos)
    step = max(1, (n - 1) // 6)
    idxs = list(range(0, n, step))
    if (n - 1) not in idxs:
        idxs.append(n - 1)
    for i in idxs:
        x = sx(i)
        parts.append(f'<line x1="{x:.1f}" y1="{mt + ph}" x2="{x:.1f}" y2="{mt + ph + 4}" stroke="#cbd5e1"/>')
        parts.append(f'<text x="{x:.1f}" y="{mt + ph + 16}" text-anchor="middle" font-size="9.5" fill="#475569">{x_labels[i]}</text>')

    # Legenda compacta no rodapé
    lx = ml
    ly = height - 10
    for s in series_list:
        dash = f' stroke-dasharray="{s["dash"]}"' if s.get("dash") else ""
        parts.append(f'<line x1="{lx}" y1="{ly - 3}" x2="{lx + 14}" y2="{ly - 3}" stroke="{s["color"]}" stroke-width="2.4"{dash}/>')
        parts.append(f'<text x="{lx + 18}" y="{ly}" font-size="9.5" fill="#334155">{s["name"]}</text>')
        lx += 24 + len(s["name"]) * 5.6

    parts.append("</svg>")
    return "\n".join(parts)


def svg_bar_chart(
    labels: List[str],
    values: List[float],
    title: str,
    unit: str,
    width: int = 560,
    height: int = 240,
    color: str = "#2563eb",
) -> str:
    """Gera gráfico de barras horizontais em SVG puro."""
    ml, mr, mt, mb = 220, 62, 34, 24
    pw = width - ml - mr
    ph = height - mt - mb
    vmax = max(values) if values else 1.0
    vmax = max(vmax, 1e-6)
    n = len(labels)
    bh = min(22.0, (ph / max(1, n)) * 0.65)
    gap = ph / max(1, n)

    parts = [
        f'<svg viewBox="0 0 {width} {height}" width="100%" class="chart-svg" role="img" aria-label="{title}">',
        f'<rect x="0" y="0" width="{width}" height="{height}" rx="8" fill="#ffffff" stroke="#e2e8f0"/>',
        f'<text x="16" y="21" font-size="12.5" font-weight="700" fill="#0f172a">{title}</text>',
    ]
    for i, (lbl, val) in enumerate(zip(labels, values)):
        y = mt + i * gap + (gap - bh) / 2.0
        bw = (val / vmax) * pw
        parts.append(f'<text x="{ml - 8}" y="{y + bh * 0.72:.1f}" text-anchor="end" font-size="10" fill="#334155">{lbl}</text>')
        parts.append(f'<rect x="{ml}" y="{y:.1f}" width="{max(2.0, bw):.1f}" height="{bh:.1f}" rx="3" fill="{color}"/>')
        parts.append(f'<text x="{ml + bw + 6:.1f}" y="{y + bh * 0.72:.1f}" font-size="10" font-weight="600" fill="#0f172a">{val:.1f} {unit}</text>')
    parts.append("</svg>")
    return "\n".join(parts)


def generate_html_report(df_q: pd.DataFrame, results: Dict[str, Any]) -> None:
    """Gera painel_visual_piloto.html autocontido em SVG puro + CSS/JS nativo (zero CDNs)."""
    q_labels = df_q["trimestre"].tolist()

    # Aba 1: Séries Históricas
    c_hist_1 = svg_line_chart(
        q_labels,
        [
            {"name": "PIB (idx 1995=100)", "values": df_q["pib_vol_dessaz_idx"].tolist(), "color": "#0f172a"},
            {"name": "FBKF (idx)", "values": df_q["fbkf_vol_dessaz_idx"].tolist(), "color": "#2563eb"},
            {"name": "Ind. Transf. (idx)", "values": df_q["ind_transf_vol_dessaz_idx"].tolist(), "color": "#dc2626"},
        ],
        "Volume Real Dessazonalizado (IBGE 1621, 1996Q1–2025Q4)",
        "Índice (1995 = 100)",
    )
    c_hist_2 = svg_line_chart(
        q_labels,
        [
            {"name": "Taxa Invest. FBKF/PIB (4 tri, %)", "values": df_q["taxa_investimento_4tri_pct"].tolist(), "color": "#2563eb"},
            {"name": "Ind. Transf. / VA (4 tri, %)", "values": df_q["part_ind_transf_va_4tri_pct"].tolist(), "color": "#dc2626"},
        ],
        "Taxa de Investimento e Participação Industrial (IBGE 1846)",
        "% (acum. 4 trimestres)",
    )
    c_hist_3 = svg_line_chart(
        q_labels,
        [
            {"name": "Juro Real ex-post 12m (% a.a.)", "values": df_q["juro_real"].tolist(), "color": "#7c3aed"},
        ],
        "Taxa de Juros Real Ex-Post (Selic 4390 / IPCA 433)",
        "% a.a.",
        zero_line=True,
    )
    c_hist_4 = svg_line_chart(
        q_labels,
        [
            {"name": "Câmbio Efetivo Real (BCB 11752)", "values": df_q["cambio_efetivo_real"].tolist(), "color": "#059669"},
            {"name": "DBGG (% PIB, BCB 13762, 2007Q1+)", "values": df_q["dbgg"].tolist(), "color": "#d97706"},
        ],
        "Câmbio Efetivo Real (Jun/94=100) e DBGG (% PIB)",
        "Índice / % PIB",
    )

    # Aba 2: SVAR IRFs Acumuladas (Choque de Juro Real e Choque de Câmbio sobre PIB, FBKF e Indústria)
    h_labels = [f"h={h}" for h in range(13)]
    irf_a_df = pd.DataFrame(results["camada2"]["irf_ordemA"])
    irf_b_df = pd.DataFrame(results["camada2"]["irf_ordemB"])
    lp_df = pd.DataFrame(results["camada2"]["local_projections"])

    def make_irf_svg(shock: str, resp: str, title: str, unit: str) -> str:
        sa = irf_a_df[(irf_a_df["choque"] == shock) & (irf_a_df["resposta"] == resp)].sort_values("horizonte")
        sb = irf_b_df[(irf_b_df["choque"] == shock) & (irf_b_df["resposta"] == resp)].sort_values("horizonte")
        return svg_line_chart(
            h_labels,
            [
                {"name": "Ordem A (Ativ.→Fin.)", "values": sa["irf_acum_1dp"].tolist(), "color": "#1d4ed8", "width": 2.3},
                {"name": "Ordem B (Fin.→Ativ.)", "values": sb["irf_acum_1dp"].tolist(), "color": "#dc2626", "dash": "5,3", "width": 1.9},
            ],
            title,
            unit,
            bands=[
                {"low": sa["ic90_low"].tolist(), "high": sa["ic90_high"].tolist(), "color": "#93c5fd", "opacity": 0.25},
                {"low": sa["ic68_low"].tolist(), "high": sa["ic68_high"].tolist(), "color": "#3b82f6", "opacity": 0.30},
            ],
            zero_line=True,
        )

    c_irf_1 = make_irf_svg("d_juro_real", "dlog_fbkf", "SVAR: Choque +1 DP Juro Real → FBKF (Acum.)", "% acumulado")
    c_irf_2 = make_irf_svg("d_juro_real", "dlog_ind_transf", "SVAR: Choque +1 DP Juro Real → Indústria (Acum.)", "% acumulado")
    c_irf_3 = make_irf_svg("dlog_cambio_efetivo_real", "dlog_fbkf", "SVAR: Choque +1 DP Câmbio Real → FBKF (Acum.)", "% acumulado")
    c_irf_4 = make_irf_svg("dlog_cambio_efetivo_real", "dlog_ind_transf", "SVAR: Choque +1 DP Câmbio Real → Indústria (Acum.)", "% acumulado")

    # Projeções Locais
    def make_lp_svg(shock: str, resp: str, title: str, unit: str) -> str:
        sub = lp_df[(lp_df["choque"] == shock) & (lp_df["resposta"] == resp)].sort_values("horizonte")
        return svg_line_chart(
            h_labels,
            [{"name": "LP Jordà (HAC Newey-West)", "values": sub["beta"].tolist(), "color": "#0f766e", "width": 2.3}],
            title,
            unit,
            bands=[
                {"low": sub["ic90_low"].tolist(), "high": sub["ic90_high"].tolist(), "color": "#5eead4", "opacity": 0.25},
                {"low": sub["ic68_low"].tolist(), "high": sub["ic68_high"].tolist(), "color": "#14b8a6", "opacity": 0.32},
            ],
            zero_line=True,
        )

    c_lp_1 = make_lp_svg("d_juro_real", "log_fbkf", "LP Jordà: +1 p.p. Juro Real → FBKF", "% acumulado")
    c_lp_2 = make_lp_svg("dlog_cambio_efetivo_real", "log_ind_transf", "LP Jordà: +10% Câmbio Real → Indústria", "% acumulado")

    # Aba 3: Simulações Estruturais Comparadas (Desvios vs. Baseline em T=0..20)
    t_labels = [f"T+{t}" for t in range(21)]
    trajs = results["camada3"]["trajetorias"]

    def sim_dev_svg(sc: str, var: str, title: str, unit: str, is_pct_y: bool = False) -> str:
        s_a = trajs["Modelo_A_SFC"][sc][var]
        b_a = trajs["Modelo_A_SFC"]["baseline"][var]
        s_b = trajs["Modelo_B_NK"][sc][var]
        b_b = trajs["Modelo_B_NK"]["baseline"][var]
        if is_pct_y:
            va = [100.0 * (x / y - 1.0) for x, y in zip(s_a, b_a)]
            vb = [100.0 * (x / y - 1.0) for x, y in zip(s_b, b_b)]
        else:
            va = [x - y for x, y in zip(s_a, b_a)]
            vb = [x - y for x, y in zip(s_b, b_b)]
        return svg_line_chart(
            t_labels,
            [
                {"name": "Modelo A (Pós-Keynesiano / SFC)", "values": va, "color": "#059669", "width": 2.3},
                {"name": "Modelo B (Novo-Keynesiano / BCB)", "values": vb, "color": "#d97706", "width": 2.3, "dash": "6,3"},
            ],
            title,
            unit,
            zero_line=True,
        )

    c_sim_1 = sim_dev_svg("c1_invest_publico", "Y", "Cenário 1 (+1% PIB Inv. Público): Δ PIB vs. Baseline", "%", is_pct_y=True)
    c_sim_2 = sim_dev_svg("c1_invest_publico", "d", "Cenário 1 (+1% PIB Inv. Público): Δ DBGG vs. Baseline", "p.p. PIB")
    c_sim_3 = sim_dev_svg("c2_choque_monetario", "Y", "Cenário 2 (-2 p.p. Choque Monet.): Δ PIB vs. Baseline", "%", is_pct_y=True)
    c_sim_4 = sim_dev_svg("c2_choque_monetario", "pi", "Cenário 2 (-2 p.p. Choque Monet.): Δ Inflação vs. Base", "p.p. a.a.")
    c_sim_5 = sim_dev_svg("c3a_produtividade", "Y", "Cenário 3a (+1 p.p. Produtividade): Δ PIB vs. Baseline", "%", is_pct_y=True)
    c_sim_6 = sim_dev_svg("c3a_produtividade", "d", "Cenário 3a (+1 p.p. Produtividade): Δ DBGG vs. Baseline", "p.p. PIB")
    c_sim_7 = sim_dev_svg("c3b_cambio_real", "Y", "Cenário 3b (+10% Câmbio Real): Δ PIB vs. Baseline", "%", is_pct_y=True)
    c_sim_8 = sim_dev_svg("c3b_cambio_real", "ind", "Cenário 3b (+10% Câmbio Real): Δ Indústria/VA vs. Base", "p.p. VA")

    # Aba 4: Benchmark Computacional
    tm = results["benchmark"]["tempos_ms"]
    bench_labels = [
        "Carga e preparo CSVs",
        "Camada 1 (Ciclos+Corr+ADF)",
        "Camada 2 (SVAR + FEVD)",
        "SVAR Bootstrap 1.000x (A)",
        "SVAR Bootstrap 1.000x (B)",
        "Local Projections (HAC)",
        "Camada 3 (SFC vs NK)",
        "Monte Carlo 2.000x (16k sim)",
    ]
    bench_vals = [
        tm["carregamento_dados_ms"],
        tm["camada1_ms"],
        tm["camada2_svar_estimacao_fevd_ms"],
        tm["camada2_svar_bootstrap_1000x_ordemA_ms"],
        tm["camada2_svar_bootstrap_1000x_ordemB_ms"],
        tm["camada2_local_projections_hac_ms"],
        tm["camada3_simulacoes_comparadas_ms"],
        tm["camada3_monte_carlo_2000x_ms"],
    ]
    c_bench = svg_bar_chart(bench_labels, bench_vals, "Tempos Reais de Execução na CPU Local (ms)", "ms", width=740, height=280, color="#1d4ed8")

    # Tabela resumo de Monte Carlo em HTML
    mc_html_rows = []
    for r in results["camada3"]["monte_carlo"]["resumo"]:
        mc_html_rows.append(
            f"<tr><td>{r['cenario']}</td><td>{r['modelo']}</td>"
            f"<td>{r['dPIB_T20_p50']:+.2f}% [{r['dPIB_T20_p10']:+.2f}; {r['dPIB_T20_p90']:+.2f}]</td>"
            f"<td>{r['prob_dPIB_pos_pct']:.1f}%</td>"
            f"<td>{r['dDBGG_T20_p50']:+.2f} p.p. [{r['dDBGG_T20_p10']:+.2f}; {r['dDBGG_T20_p90']:+.2f}]</td>"
            f"<td>{r['prob_dDBGG_cai_pct']:.1f}%</td></tr>"
        )

    env = results["ambiente"]
    html = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Brasil Economia — Estudo Piloto 01 (Painel Visual Autocontido)</title>
<style>
  :root {{ --bg:#f8fafc; --card:#ffffff; --ink:#0f172a; --muted:#475569; --accent:#1d4ed8; --border:#e2e8f0; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background:var(--bg); color:var(--ink); line-height:1.45; }}
  header {{ background:#0f172a; color:#f8fafc; padding:22px 28px; border-bottom:4px solid var(--accent); }}
  header h1 {{ margin:0 0 6px 0; font-size:20px; }}
  header p {{ margin:0; color:#cbd5e1; font-size:13px; }}
  .container {{ max-width:1240px; margin:0 auto; padding:20px; }}
  .tabs {{ display:flex; flex-wrap:wrap; gap:8px; margin-bottom:18px; }}
  .tab-btn {{ border:1px solid var(--border); background:#fff; color:var(--muted); padding:10px 16px; border-radius:8px; cursor:pointer; font-weight:600; font-size:13px; }}
  .tab-btn.active {{ background:var(--accent); color:#fff; border-color:var(--accent); }}
  .tab-panel {{ display:none; }}
  .tab-panel.active {{ display:block; }}
  .grid-2 {{ display:grid; grid-template-columns:repeat(auto-fit, minmax(460px, 1fr)); gap:16px; }}
  .card {{ background:var(--card); border:1px solid var(--border); border-radius:10px; padding:14px; box-shadow:0 1px 2px rgba(15,23,42,0.04); }}
  .kpi-row {{ display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:12px; margin-bottom:16px; }}
  .kpi {{ background:#fff; border:1px solid var(--border); border-radius:10px; padding:12px 14px; }}
  .kpi .lbl {{ font-size:11px; text-transform:uppercase; letter-spacing:0.04em; color:var(--muted); }}
  .kpi .val {{ font-size:20px; font-weight:700; color:var(--ink); margin-top:4px; }}
  .kpi .sub {{ font-size:11.5px; color:#64748b; margin-top:2px; }}
  table {{ width:100%; border-collapse:collapse; font-size:12.5px; margin-top:10px; }}
  th, td {{ border-bottom:1px solid var(--border); padding:8px 10px; text-align:left; }}
  th {{ background:#f1f5f9; font-weight:700; color:#1e293b; }}
  .note {{ background:#eff6ff; border-left:4px solid var(--accent); padding:10px 14px; border-radius:6px; font-size:12.5px; color:#1e3a8a; margin:12px 0; }}
  footer {{ text-align:center; padding:18px; font-size:12px; color:#64748b; }}
</style>
</head>
<body>
<header>
  <h1>Brasil Economia — Estudo Piloto 01 (Agente 2: Econometrista e Modelador)</h1>
  <p>Amostra trimestral fechada 1996Q1–2025Q4 (120 trimestres) · Fontes oficiais IBGE/BCB/Ipeadata · 100% offline e reproduzível (SVG puro)</p>
</header>
<div class="container">
  <div class="kpi-row">
    <div class="kpi"><div class="lbl">Baseline 2025 — DBGG</div><div class="val">{results["camada3"]["baseline_2025"]["dbgg_0"]:.2f}% PIB</div><div class="sub">BCB SGS 13762 (dez/2025)</div></div>
    <div class="kpi"><div class="lbl">Baseline 2025 — FBKF/PIB</div><div class="val">{results["camada3"]["baseline_2025"]["fbkf_pib_0"]:.2f}%</div><div class="sub">IBGE SIDRA 1846</div></div>
    <div class="kpi"><div class="lbl">Baseline 2025 — Ind./VA</div><div class="val">{results["camada3"]["baseline_2025"]["ind_va_0"]:.2f}%</div><div class="sub">IBGE SIDRA 1846</div></div>
    <div class="kpi"><div class="lbl">Baseline 2025 — Juro Real</div><div class="val">{results["camada3"]["baseline_2025"]["r_0"]:.2f}% a.a.</div><div class="sub">Selic 4390 / IPCA 433</div></div>
    <div class="kpi"><div class="lbl">Tempo Total do Pipeline</div><div class="val">{results["benchmark"]["tempo_total_pipeline_s"]:.2f} s</div><div class="sub">CPU {env["cpu_logical"]} threads · {env["ram_total_gb"]} GB RAM</div></div>
  </div>

  <div class="tabs">
    <button class="tab-btn active" onclick="openTab('tab1', this)">1. Séries Históricas (1996–2025)</button>
    <button class="tab-btn" onclick="openTab('tab2', this)">2. Econometria (SVAR + Projeções Locais)</button>
    <button class="tab-btn" onclick="openTab('tab3', this)">3. Simulações (SFC vs. NK + Monte Carlo)</button>
    <button class="tab-btn" onclick="openTab('tab4', this)">4. Benchmark CPU &amp; Parecer GPU</button>
  </div>

  <div id="tab1" class="tab-panel active">
    <div class="note"><strong>Nota metodológica:</strong> Séries trimestrais oficiais consolidadas em <code>dados/processed/</code> (1996Q1–2025Q4, excluindo 2026 incompleto). Valores mais altos do Câmbio Efetivo Real (BCB 11752) indicam depreciação real do BRL.</div>
    <div class="grid-2">
      <div class="card">{c_hist_1}</div>
      <div class="card">{c_hist_2}</div>
      <div class="card">{c_hist_3}</div>
      <div class="card">{c_hist_4}</div>
    </div>
  </div>

  <div id="tab2" class="tab-panel">
    <div class="note"><strong>Leitura das IRFs:</strong> Linhas azuis sólidas = SVAR Ordem A (atividade antes de preços financeiros) com bandas bootstrap residual (1.000 replicações) de 68% (azul escuro) e 90% (azul claro). Linha vermelha tracejada = Ordem B (preços financeiros antes de atividade). Projeções Locais de Jordà usam erros-padrão Newey-West/HAC.</div>
    <div class="grid-2">
      <div class="card">{c_irf_1}</div>
      <div class="card">{c_irf_2}</div>
      <div class="card">{c_irf_3}</div>
      <div class="card">{c_irf_4}</div>
      <div class="card">{c_lp_1}</div>
      <div class="card">{c_lp_2}</div>
    </div>
  </div>

  <div id="tab3" class="tab-panel">
    <div class="note"><strong>Comparação de Escolas (20 trimestres = 5 anos):</strong> Verde sólido = Modelo A (Pós-Keynesiano / SFC guiado por demanda com <em>crowding-in</em>). Laranja tracejado = Modelo B (Novo-Keynesiano estilo BCB com Regra de Taylor e prêmio de risco fiscal endógeno). Todos os gráficos mostram <strong>desvio em relação ao Baseline 2025</strong>.</div>
    <div class="grid-2">
      <div class="card">{c_sim_1}</div>
      <div class="card">{c_sim_2}</div>
      <div class="card">{c_sim_3}</div>
      <div class="card">{c_sim_4}</div>
      <div class="card">{c_sim_5}</div>
      <div class="card">{c_sim_6}</div>
      <div class="card">{c_sim_7}</div>
      <div class="card">{c_sim_8}</div>
    </div>
    <div class="card" style="margin-top:16px;">
      <h3 style="margin:0 0 8px 0; font-size:15px;">Sensibilidade Monte Carlo (2.000 sorteios × 4 cenários × 2 modelos = 16.000 trajetórias em T+20)</h3>
      <table>
        <thead><tr><th>Cenário</th><th>Modelo</th><th>Δ PIB T+20 Mediana [p10; p90]</th><th>P(ΔPIB &gt; 0)</th><th>Δ DBGG T+20 Mediana [p10; p90]</th><th>P(ΔDBGG &lt; 0)</th></tr></thead>
        <tbody>{''.join(mc_html_rows)}</tbody>
      </table>
    </div>
  </div>

  <div id="tab4" class="tab-panel">
    <div class="note"><strong>Veredito Técnico:</strong> Toda a pilha econométrica e de simulações macroestruturais (incluindo 2.000 sorteios Monte Carlo e 2.000 replicações bootstrap SVAR) executou em <strong>{results["benchmark"]["tempo_total_pipeline_s"]:.2f} segundos na CPU</strong>. Um teste de estresse adicional de <strong>100.000 simulações</strong> rodou em <strong>{results["benchmark"]["stress_test"]["mc_100k_trajetorias_20tri_cpu_ms"]:.1f} ms</strong> na CPU em NumPy FP64. GPU só se torna necessária em HANK de alta dimensão, ABMs com centenas de milhares de agentes, inferência Bayesiana pesada (HMC/NUTS) ou Deep RL.</div>
    <div class="card">{c_bench}</div>
  </div>
</div>
<footer>Gerado automaticamente por <code>estudos/01_piloto_painel_base/scripts/rodar_modelos_piloto.py</code> · Projeto Brasil Economia</footer>
<script>
function openTab(id, btn) {{
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  btn.classList.add('active');
}}
</script>
</body>
</html>
"""
    (OUT_DIR / "painel_visual_piloto.html").write_text(html, encoding="utf-8")


# =============================================================================
# PIPELINE PRINCIPAL
# =============================================================================
def main() -> None:
    timings: Dict[str, float] = {}

    t_env0 = time.perf_counter()
    env_info = inspect_environment()
    t_env_ms = round((time.perf_counter() - t_env0) * 1000.0, 2)

    # Cronômetro do pipeline econômico/econométrico (excluindo importação de diagnóstico torch/jax)
    t_start_pipeline = time.perf_counter()

    t0 = time.perf_counter()
    df_anual, df_q, _, _ = load_and_prepare_data()
    timings["carregamento_dados_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)

    t0 = time.perf_counter()
    res_c1 = run_layer1(df_anual, df_q)
    timings["camada1_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)

    res_c2 = run_layer2(df_q, timings)
    res_c3 = run_layer3(df_anual, timings)

    t_html0 = time.perf_counter()
    # Placeholder provisório para gerar HTML e medir tempo
    total_pipeline_s = round(time.perf_counter() - t_start_pipeline, 3)

    stress = run_stress_benchmark(res_c3["baseline_2025"])

    results: Dict[str, Any] = {
        "metadados": {
            "estudo": "01_piloto_painel_base",
            "seed": SEED,
            "amostra_anual": f"{int(df_anual['ano'].min())}–{int(df_anual['ano'].max())} ({len(df_anual)} anos completos; 2026 excluído)",
            "amostra_trimestral": f"{df_q['trimestre'].iloc[0]}–{df_q['trimestre'].iloc[-1]} ({len(df_q)} trimestres)",
            "amostra_dbgg_trimestral": "2007Q1–2025Q4 (76 trimestres completos em nível; 75 em 1ª diferença)",
        },
        "ambiente": env_info,
        "camada1": res_c1,
        "camada2": res_c2,
        "camada3": res_c3,
        "benchmark": {
            "tempos_ms": timings,
            "inspecao_ambiente_torch_jax_ms": t_env_ms,
            "stress_test": stress,
            "tempo_total_pipeline_s": 0.0,
        },
    }

    t0 = time.perf_counter()
    generate_html_report(df_q, results)
    timings["geracao_html_svg_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)

    total_pipeline_s = round(sum(timings.values()) / 1000.0, 3)
    results["benchmark"]["tempo_total_pipeline_s"] = total_pipeline_s

    # Salvar tabela CSV de benchmark
    bench_rows = [{"etapa": k, "tempo_ms": v} for k, v in timings.items()]
    bench_rows.append({"etapa": "tempo_total_pipeline_economico_ms", "tempo_ms": round(total_pipeline_s * 1000.0, 2)})
    bench_rows.append({"etapa": "stress_mc_100k_trajetorias_20tri_cpu_ms", "tempo_ms": stress["mc_100k_trajetorias_20tri_cpu_ms"]})
    bench_rows.append({"etapa": "stress_matmul_2000x2000_fp64_cpu_ms", "tempo_ms": stress["matmul_2000x2000_fp64_cpu_ms"]})
    bench_rows.append({"etapa": "inspecao_ambiente_torch_jax_ms", "tempo_ms": t_env_ms})
    pd.DataFrame(bench_rows).to_csv(OUT_DIR / "benchmark_computacional.csv", index=False)

    # Regenerar HTML com o tempo total final atualizado
    generate_html_report(df_q, results)

    # Salvar JSON completo
    with open(OUT_DIR / "resultados_piloto.json", "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)

    print("=== ESTUDO PILOTO 01 CONCLUÍDO COM SUCESSO ===")
    print(f"Tempo total do pipeline economico (Camadas 1+2+3+HTML): {total_pipeline_s:.3f} s (inspecao torch/jax: {t_env_ms:.1f} ms)")
    print(f"SVAR p_AIC={res_c2['p_aic']}, p_BIC={res_c2['p_bic']}, p_usado={res_c2['p_usado']}, max_eig={res_c2['diagnosticos_ordemA']['max_eig_modulus']}")
    print("Tempos (ms):", json.dumps(timings, indent=2))
    print("Stress test:", json.dumps(stress, indent=2))
    print("GPU frameworks:", json.dumps(env_info["gpu_frameworks"], indent=2))


if __name__ == "__main__":
    main()
