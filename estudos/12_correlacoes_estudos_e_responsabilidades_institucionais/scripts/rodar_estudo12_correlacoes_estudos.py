# -*- coding: utf-8 -*-
"""
Estudo 12 — Matriz Quantitativa de Correlações Entre os 11 Estudos e
Evidência Histórica dos Marcos Institucionais (1989–2026*)

Script 100% offline, determinístico (SEED = 202513) e reproduzível.
Lê exclusivamente bases oficiais processadas em dados/processed/ e
resultados JSON/CSV auditados em estudos/01..11/resultados/.

Entregáveis gerados em estudos/12_correlacoes_estudos_e_responsabilidades_institucionais/resultados/:
  1. bloco1_matriz_correlacoes_empiricas_brasil.csv
  2. bloco2_elos_causais_entre_11_estudos.csv
  3. bloco3_marcos_institucionais_1989_2026.csv
  4. resultados_estudo12.json
"""

import json
import math
import os
import platform
import sys
import time
import warnings

import numpy as np
import pandas as pd
from scipy import stats

warnings.filterwarnings("ignore")

SEED = 202513
np.random.seed(SEED)

BASE_DIR = r"c:\Users\reina\brasil_economia"
DATA_DIR = os.path.join(BASE_DIR, "dados", "processed")
ESTUDOS_DIR = os.path.join(BASE_DIR, "estudos")
OUT_DIR = os.path.join(
    ESTUDOS_DIR,
    "12_correlacoes_estudos_e_responsabilidades_institucionais",
    "resultados",
)
os.makedirs(OUT_DIR, exist_ok=True)


def r_round(val, ndigits=4):
    if val is None:
        return None
    try:
        f = float(val)
        if math.isnan(f) or math.isinf(f):
            return None
        return round(f, ndigits)
    except Exception:
        return None


def sig_stars(p):
    if p is None or (isinstance(p, float) and math.isnan(p)):
        return "na"
    if p < 0.01:
        return "***"
    if p < 0.05:
        return "**"
    if p < 0.10:
        return "*"
    return "ns"


def partial_corr_fwl(df_sub, col_x, col_y, controls):
    """
    Correlação parcial entre col_x e col_y controlando por `controls`
    via Teorema de Frisch-Waugh-Lovell (OLS).
    Retorna (r_parcial, p_valor, n_obs, df_res).
    """
    cols = [col_x, col_y] + list(controls)
    # Remove duplicatas preservando ordem
    cols_u = list(dict.fromkeys(cols))
    sub = df_sub[cols_u].dropna()
    n = len(sub)
    k = len(controls)
    df_res = n - k - 2
    if n < k + 5 or df_res <= 1:
        return np.nan, np.nan, n, df_res

    Z = np.column_stack([np.ones(n), sub[controls].values])
    x = sub[col_x].values
    y = sub[col_y].values

    beta_x, _, _, _ = np.linalg.lstsq(Z, x, rcond=None)
    beta_y, _, _, _ = np.linalg.lstsq(Z, y, rcond=None)
    ex = x - Z @ beta_x
    ey = y - Z @ beta_y

    if np.std(ex) < 1e-12 or np.std(ey) < 1e-12:
        return np.nan, np.nan, n, df_res

    r = float(np.corrcoef(ex, ey)[0, 1])
    r = max(min(r, 0.9999999), -0.9999999)
    t_stat = r * math.sqrt(df_res / (1.0 - r * r))
    p_val = float(2.0 * (1.0 - stats.t.cdf(abs(t_stat), df=df_res)))
    return r, p_val, n, df_res


def ols_hac_simple(df_in, y_col, x_cols, maxlags=2):
    """Regressão OLS com erros-padrão HAC Newey-West (NumPy/SciPy puro, ajuste n/(n-k))."""
    cols = [y_col] + list(x_cols)
    sub = df_in[cols].dropna()
    n = len(sub)
    k = len(x_cols) + 1
    if n < k + 4:
        return None

    X = np.column_stack([np.ones(n), sub[x_cols].values.astype(float)])
    y = sub[y_col].values.astype(float)

    XtX_inv = np.linalg.pinv(X.T @ X)
    beta = XtX_inv @ (X.T @ y)
    resid = y - X @ beta

    ss_res = float(np.sum(resid ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else np.nan
    r2_adj = 1.0 - (1.0 - r2) * (n - 1) / (n - k) if (not math.isnan(r2) and n > k) else np.nan

    # Matriz carne Newey-West (kernel Bartlett)
    L = min(maxlags, max(1, n - k - 1))
    Xu = X * resid[:, None]
    S = Xu.T @ Xu
    for lag in range(1, L + 1):
        w = 1.0 - lag / (L + 1.0)
        Gamma = Xu[lag:].T @ Xu[:-lag]
        S = S + w * (Gamma + Gamma.T)

    cov_nw = (n / float(n - k)) * (XtX_inv @ S @ XtX_inv)
    se = np.sqrt(np.maximum(np.diag(cov_nw), 1e-18))
    t_stats = beta / se
    p_vals = 2.0 * (1.0 - stats.t.cdf(np.abs(t_stats), df=n - k))

    out = {
        "n": int(n),
        "r2": r_round(r2, 4),
        "r2_adj": r_round(r2_adj, 4),
        "coefs": {},
    }
    for idx, c in enumerate(x_cols, start=1):
        out["coefs"][c] = {
            "beta": r_round(beta[idx], 4),
            "se_hac": r_round(se[idx], 4),
            "t_stat": r_round(t_stats[idx], 3),
            "p_valor": r_round(p_vals[idx], 4),
            "sig": sig_stars(float(p_vals[idx])),
        }
    return out


def adf_test_numpy(series):
    """
    Teste ADF com constante (NumPy puro) com seleção de lag por AIC
    e valores críticos de amostra finita de MacKinnon (2010, Table 1).
    Retorna (tau_stat, crit_5pct, crit_10pct, lag_opt, rejeita_5pct).
    """
    y = np.asarray(series.dropna().values, dtype=float)
    T = len(y)
    if T < 10:
        return np.nan, np.nan, np.nan, 0, False

    dy = np.diff(y)
    max_p = min(2, max(0, (T - 7) // 3))

    best_aic = np.inf
    best_res = (np.nan, 0, T - 1)
    # Amostra comum para seleção justa de AIC
    n_eff = len(dy) - max_p
    for p in range(max_p + 1):
        y_dep = dy[max_p:]
        y_lag1 = y[max_p:-1]
        cols = [np.ones(n_eff), y_lag1]
        for l in range(1, p + 1):
            cols.append(dy[max_p - l : len(dy) - l])
        X = np.column_stack(cols)
        k = X.shape[1]
        if n_eff <= k + 1:
            continue
        XtX_inv = np.linalg.pinv(X.T @ X)
        beta = XtX_inv @ (X.T @ y_dep)
        resid = y_dep - X @ beta
        ssr = float(np.sum(resid ** 2))
        if ssr <= 1e-18:
            continue
        aic = n_eff * math.log(ssr / n_eff) + 2.0 * k
        if aic < best_aic:
            sigma2 = ssr / (n_eff - k)
            se_gamma = math.sqrt(max(sigma2 * XtX_inv[1, 1], 1e-18))
            tau = float(beta[1] / se_gamma)
            best_aic = aic
            best_res = (tau, p, n_eff)

    tau, p_opt, n_obs = best_res
    # Superfície de resposta MacKinnon (2010) para constante (N=1)
    c5 = -2.86154 - 2.8903 / n_obs - 4.234 / (n_obs ** 2)
    c10 = -2.56677 - 1.5384 / n_obs - 2.809 / (n_obs ** 2)
    rej5 = (not math.isnan(tau)) and (tau < c5)
    return tau, c5, c10, p_opt, rej5


# =============================================================================
# CARREGAMENTO DAS BASES LOCAIS
# =============================================================================
def carregar_bases():
    df_exp = pd.read_csv(os.path.join(DATA_DIR, "painel_anual_expandido.csv"))
    df_fgv = pd.read_csv(
        os.path.join(DATA_DIR, "painel_fgv_investimento_publico_1947_2025.csv")
    )
    df_bcb = pd.read_csv(
        os.path.join(DATA_DIR, "painel_bcb_anual_metas_1989_2026.csv")
    )
    df_e06 = pd.read_csv(
        os.path.join(DATA_DIR, "painel_estudo06_brasil_poupanca_sm_1995_2026.csv")
    )
    df_16p = pd.read_csv(
        os.path.join(DATA_DIR, "painel_fiscal_vs_juros_16paises.csv")
    )
    df_rtn = pd.read_csv(
        os.path.join(DATA_DIR, "painel_regimes_fiscais_rtn_2015_2026.csv")
    )
    df_mensal_exante = pd.read_csv(
        os.path.join(DATA_DIR, "painel_brasil_juro_real_exante_mensal.csv")
    )
    df_tri = pd.read_csv(
        os.path.join(DATA_DIR, "painel_trimestral_expandido.csv")
    )
    return {
        "exp": df_exp,
        "fgv": df_fgv,
        "bcb": df_bcb,
        "e06": df_e06,
        "p16": df_16p,
        "rtn": df_rtn,
        "mensal_exante": df_mensal_exante,
        "tri": df_tri,
    }


def montar_painel_anual_brasil(bases):
    """
    Constrói painel anual consolidado do Brasil (1989–2026*).
    - 1989–2025: anos fechados oficiais.
    - 2026*: parcial consolidado (IBGE 4T até Q3/2026; BCB/RTN 12m até out–nov/2026).
    """
    df_exp = bases["exp"].copy()
    df_fgv = bases["fgv"].copy()
    df_bcb = bases["bcb"].copy()
    df_e06 = bases["e06"].copy()
    df_rtn = bases["rtn"].copy()
    df_bra16 = bases["p16"][bases["p16"]["pais_iso3"] == "BRA"].copy()

    anos = pd.DataFrame({"ano": list(range(1989, 2027))})
    df = anos.merge(df_exp, on="ano", how="left")

    # Merge FGV investimento público amplo (1947–2025)
    fgv_cols = [
        "ano",
        "inv_gc_pct_pib",
        "inv_ge_pct_pib",
        "inv_gm_pct_pib",
        "inv_gg_pct_pib",
        "inv_epu_estatais_pct_pib",
        "inv_publico_total_sp_pct_pib",
        "fbcf_total_fgv_pct_pib",
        "inv_privado_impl_pct_pib",
    ]
    df = df.merge(df_fgv[fgv_cols], on="ano", how="left")

    # Merge BCB metas anuais (1989–2026*)
    bcb_cols = [
        "ano",
        "ipca_efetivo_pct",
        "selic_meta_media_pct",
        "selic_meta_fim_pct",
        "juro_real_expost_anual_pct",
        "juro_real_exante_swap_focus_media_pct",
        "juro_real_exante_selic_focus_media_pct",
        "dbgg_pct_pib_fim",
        "taxa_desocupacao_media_pct",
        "spread_credito_media_pp",
        "reservas_usd_bi_fim",
    ]
    df = df.merge(
        df_bcb[bcb_cols],
        on="ano",
        how="left",
        suffixes=("", "_bcbmetas"),
    )

    # Merge série BRA do painel 16 países (IMF dívida bruta, primário IMF, juros IMF, ex-ante swap)
    bra16_cols = [
        "ano",
        "divida_bruta_imf_pct_pib",
        "resultado_primario_imf_pct_pib",
        "despesa_juros_imf_pct_pib",
        "bra_juro_real_exante_swap_focus_pct",
    ]
    df = df.merge(df_bra16[bra16_cols], on="ano", how="left")

    # Merge Estudo 06 e RTN para 2026* parcial (e conferência 2015–2026*)
    e06_2026 = df_e06[df_e06["ano"] == 2026].iloc[0]
    rtn_2026 = df_rtn[df_rtn["ano_ref"] == 2026].iloc[0]

    # Preencher explicitamente a linha 2026* (ano_fechado = 0)
    idx26 = df["ano"] == 2026
    df["ano_fechado"] = np.where(df["ano"] <= 2025, 1, 0)

    # Em 2026*, usar dados consolidados oficiais parciais já auditados nos Estudos 04, 06, 07 e 09
    tri_2026 = bases["tri"][bases["tri"]["ano"] == 2026].sort_values("tri")
    tri_2026_ult = tri_2026.iloc[-1]
    df.loc[idx26, "pib_var_real_anual_pct"] = float(rtn_2026["pib_var_real_pct"])  # 2.01 (4T até Q3/2026)
    df.loc[idx26, "ipca_anual_pct"] = float(df.loc[idx26, "ipca_efetivo_pct"].iloc[0])  # 4.8164 (12m nov/2026 BCB)
    df.loc[idx26, "selic_meta_media_anual_pct"] = float(df.loc[idx26, "selic_meta_media_pct"].iloc[0])  # 14.3293
    df.loc[idx26, "juro_real_expost_anual_pct"] = float(df.loc[idx26, "juro_real_expost_anual_pct_bcbmetas"].iloc[0])  # 9.7069
    df.loc[idx26, "dbgg_pct_pib_dez"] = float(rtn_2026["dbgg_bcb_pct_pib"])  # 83.70
    df.loc[idx26, "dlsp_dez_pct_pib"] = float(tri_2026_ult["dlsp_fim_tri_pct_pib"])  # 70.00 (2026Q3)
    df.loc[idx26, "resultado_primario_conv_dez_pct_pib"] = float(rtn_2026["resultado_primario_consol_bcb_pct_pib"])  # -0.52
    df.loc[idx26, "rtn_resultado_prim_pct_pib"] = float(rtn_2026["resultado_primario_rtn_pct_pib"])  # -0.27
    df.loc[idx26, "nfsp_juros_dez_pct_pib"] = float(rtn_2026["juros_nominais_consol_bcb_pct_pib"])  # 8.99
    df.loc[idx26, "taxa_investimento_ibge_pct"] = float(rtn_2026["taxa_investimento_fbkf_pct_pib"])  # 16.22
    df.loc[idx26, "rtn_investimento_gnd4_pct_pib"] = float(rtn_2026["investimento_gnd4_pct_pib"])  # 0.55
    df.loc[idx26, "part_ind_transf_va_pct"] = float(rtn_2026["part_ind_transf_va_pct"])  # 13.58
    df.loc[idx26, "transacoes_correntes_dez_pct_pib"] = float(tri_2026_ult["transacoes_correntes_12m_fim_tri_pct_pib"])  # -2.36 (2026Q3)
    df.loc[idx26, "us_treasury_10y_media_pct"] = float(tri_2026["us_treasury_10y_media_tri_pct"].mean())  # 4.46 (2026Q1-Q3)
    df.loc[idx26, "taxa_desocupacao_media_pct"] = float(df.loc[idx26, "taxa_desocupacao_media_pct_bcbmetas"].iloc[0])  # 5.50
    df.loc[idx26, "salario_minimo_real_media_brl"] = float(e06_2026["sm_real_media_brl"])  # 1648.45

    # Construir série unificada de FBKF (1989–1995 via FGV encadeada; 1996–2026* via IBGE CNT)
    df["fbkf_unificada_pct_pib"] = df["taxa_investimento_ibge_pct"].combine_first(
        df["fbcf_total_fgv_pct_pib"]
    )

    # Construir série unificada de Selic (1999–2026* Meta média; 1989–1998 Over/Selic acumulada anual)
    df["selic_referencia_pct"] = df["selic_meta_media_anual_pct"].combine_first(
        df["selic_anual_pct"]
    )

    # Juro real ex-ante unificado (2002–2025 Swap 360d - Focus; 2026* Selic - Focus)
    # Obs: Em 2001, Focus começa em dez/2001 (1 mês); para manter média anual limpa usamos 2002–2025 no Swap
    df["juro_real_exante_anual_pct"] = df["bra_juro_real_exante_swap_focus_pct"]
    df.loc[idx26, "juro_real_exante_anual_pct"] = float(
        df.loc[idx26, "juro_real_exante_selic_focus_media_pct"].iloc[0]
    )

    return df


# =============================================================================
# BLOCO 1 — MATRIZ EMPÍRICA DE CORRELAÇÕES DO BRASIL (1996–2025, ANOS FECHADOS)
# =============================================================================
def rodar_bloco1(df_brasil):
    t0 = time.perf_counter()

    # Janela de anos fechados pós-Real (1996–2025, T = 30)
    # Evita distorção de hiperinflação (1989–1994) e parcialidade de 2026* nas primeiras diferenças
    df = df_brasil[(df_brasil["ano"] >= 1996) & (df_brasil["ano"] <= 2025)].copy()
    df = df.sort_values("ano").reset_index(drop=True)

    # Metadados das 10 variáveis principais + 4 complementares/sensibilidade
    vars_meta = [
        # --- 10 variáveis principais (Matriz 10x10) ---
        {
            "id": "juro_real",
            "col": "juro_real_expost_anual_pct",
            "rotulo": "Juro Real Ex-Post (% a.a.)",
            "bloco": "Monetário / Juros",
            "estudos": "05, 07, 10, 11",
            "fonte": "BCB/IBGE (Selic defl. IPCA)",
            "diff_tipo": "diff_pp",
            "principal": True,
        },
        {
            "id": "dbgg",
            "col": "dbgg_pct_pib_dez",
            "rotulo": "Dívida Bruta DBGG (% PIB)",
            "bloco": "Fiscal / Dívida",
            "estudos": "04, 05, 10, 11",
            "fonte": "BCB (Metodologia pós-2006)",
            "diff_tipo": "diff_pp",
            "principal": True,
        },
        {
            "id": "juros_nfsp",
            "col": "nfsp_juros_dez_pct_pib",
            "rotulo": "Conta de Juros NFSP (% PIB)",
            "bloco": "Fiscal / Dívida",
            "estudos": "05, 11",
            "fonte": "BCB (NFSP Setor Público)",
            "diff_tipo": "diff_pp",
            "principal": True,
        },
        {
            "id": "primario",
            "col": "resultado_primario_conv_dez_pct_pib",
            "rotulo": "Resultado Primário (% PIB)",
            "bloco": "Fiscal / Primário",
            "estudos": "04, 05, 10, 11",
            "fonte": "BCB 5793 (conv.: + superávit)",
            "diff_tipo": "diff_pp",
            "principal": True,
        },
        {
            "id": "inv_publico",
            "col": "inv_publico_total_sp_pct_pib",
            "rotulo": "Inv. Público Amplo FGV (% PIB)",
            "bloco": "Investimento Público",
            "estudos": "04, 06, 09",
            "fonte": "FGV IBRE (GG + Estatais)",
            "diff_tipo": "diff_pp",
            "principal": True,
        },
        {
            "id": "fbkf",
            "col": "taxa_investimento_ibge_pct",
            "rotulo": "Investimento Total FBKF (% PIB)",
            "bloco": "Investimento / Acumulação",
            "estudos": "06, 09",
            "fonte": "IBGE CNT (SIDRA 1846)",
            "diff_tipo": "diff_pp",
            "principal": True,
        },
        {
            "id": "pib_real",
            "col": "pib_var_real_anual_pct",
            "rotulo": "Crescimento Real do PIB (% a.a.)",
            "bloco": "Crescimento / Produtividade",
            "estudos": "01, 06, 11",
            "fonte": "IBGE CNT",
            "diff_tipo": "diff_pp",
            "principal": True,
        },
        {
            "id": "industria",
            "col": "part_ind_transf_va_pct",
            "rotulo": "Indústria de Transf. (% VA)",
            "bloco": "Estrutura Produtiva",
            "estudos": "01, 06, 09",
            "fonte": "IBGE CNT",
            "diff_tipo": "diff_pp",
            "principal": True,
        },
        {
            "id": "transacoes_correntes",
            "col": "transacoes_correntes_dez_pct_pib",
            "rotulo": "Transações Correntes (% PIB)",
            "bloco": "Setor Externo",
            "estudos": "09, 11",
            "fonte": "BCB (Balanço de Pagamentos)",
            "diff_tipo": "diff_pp",
            "principal": True,
        },
        {
            "id": "sm_real",
            "col": "salario_minimo_real_media_brl",
            "rotulo": "Salário Mínimo Real (R$ const.)",
            "bloco": "Trabalho / Distribuição",
            "estudos": "01, 06, 08",
            "fonte": "Ipeadata / BCB",
            "diff_tipo": "dlog_pct",
            "principal": True,
        },
        # --- 4 variáveis complementares / sensibilidade ---
        {
            "id": "juro_real_exante",
            "col": "bra_juro_real_exante_swap_focus_pct",
            "rotulo": "Juro Real Ex-Ante Swap-Focus (% a.a.)",
            "bloco": "Monetário / Juros",
            "estudos": "05, 07, 10, 11",
            "fonte": "BCB/B3 (Swap 360d − Focus)",
            "diff_tipo": "diff_pp",
            "principal": False,
        },
        {
            "id": "dbgg_imf",
            "col": "divida_bruta_imf_pct_pib",
            "rotulo": "Dívida Bruta FMI (% PIB, 2000–25)",
            "bloco": "Fiscal / Dívida",
            "estudos": "05, 10, 11",
            "fonte": "FMI WEO/FM (sensib. N>=24)",
            "diff_tipo": "diff_pp",
            "principal": False,
        },
        {
            "id": "ptf",
            "col": "pwt_tfp_brasil_base1990",
            "rotulo": "PTF Brasil (PWT, 1990=100)",
            "bloco": "Crescimento / Produtividade",
            "estudos": "01, 06, 11",
            "fonte": "Penn World Table (1996–2023)",
            "diff_tipo": "dlog_pct",
            "principal": False,
        },
        {
            "id": "desocupacao",
            "col": "taxa_desocupacao_media_pct",
            "rotulo": "Taxa de Desocupação PNADc (%)",
            "bloco": "Trabalho / Distribuição",
            "estudos": "01, 06",
            "fonte": "IBGE PNAD Contínua (2012–25)",
            "diff_tipo": "diff_pp",
            "principal": False,
        },
    ]

    # Criar colunas em primeiras diferenças (e controles em diferenças)
    for vm in vars_meta:
        col = vm["col"]
        dcol = f"d_{vm['id']}"
        if vm["diff_tipo"] == "dlog_pct":
            df[dcol] = np.log(df[col]).diff() * 100.0
        else:
            df[dcol] = df[col].diff()

    df["d_ipca"] = df["ipca_anual_pct"].diff()
    df["d_us10y"] = df["us_treasury_10y_media_pct"].diff()
    df["d_fed"] = df["fed_funds_media_pct"].diff()

    # Testes ADF de estacionariedade para cada uma das 14 séries (nível e Δ)
    adf_diag = []
    for vm in vars_meta:
        s_niv = df[vm["col"]].dropna()
        s_dif = df[f"d_{vm['id']}"].dropna()
        stat_n, c5_n, _, lag_n, rej_n = adf_test_numpy(s_niv)
        stat_d, c5_d, _, lag_d, rej_d = adf_test_numpy(s_dif)

        ordem = "I(0)" if rej_n else ("I(1)" if rej_d else "Inconclusivo/Persistente")
        adf_diag.append(
            {
                "var_id": vm["id"],
                "rotulo": vm["rotulo"],
                "n_nivel": int(len(s_niv)),
                "ano_ini": int(df.loc[s_niv.index, "ano"].min()),
                "ano_fim": int(df.loc[s_niv.index, "ano"].max()),
                "adf_stat_nivel": r_round(stat_n, 3),
                "adf_crit5_nivel": r_round(c5_n, 3),
                "adf_lag_nivel": int(lag_n),
                "estacionaria_nivel_5pct": bool(rej_n),
                "adf_stat_diff": r_round(stat_d, 3),
                "adf_crit5_diff": r_round(c5_d, 3),
                "adf_lag_diff": int(lag_d),
                "estacionaria_diff_5pct": bool(rej_d),
                "ordem_integracao_aparente": ordem,
            }
        )

    # Calcular todos os pares (14 x 13 / 2 = 91 pares; 45 da matriz principal 10x10)
    linhas = []
    meta_by_id = {m["id"]: m for m in vars_meta}
    ids_all = [m["id"] for m in vars_meta]

    for i in range(len(ids_all)):
        for j in range(i + 1, len(ids_all)):
            va = meta_by_id[ids_all[i]]
            vb = meta_by_id[ids_all[j]]
            ca, cb = va["col"], vb["col"]
            da, db = f"d_{va['id']}", f"d_{vb['id']}"

            escopo = (
                "principal_10x10"
                if (va["principal"] and vb["principal"])
                else "complementar_sensibilidade"
            )

            # 1) Nível: Pearson e Spearman
            sub_niv = df[["ano", ca, cb]].dropna()
            n_niv = len(sub_niv)
            ano_ini = int(sub_niv["ano"].min()) if n_niv > 0 else None
            ano_fim = int(sub_niv["ano"].max()) if n_niv > 0 else None
            if n_niv >= 5:
                r_niv, p_niv = stats.pearsonr(sub_niv[ca], sub_niv[cb])
                rho_sp, p_sp = stats.spearmanr(sub_niv[ca], sub_niv[cb])
            else:
                r_niv, p_niv, rho_sp, p_sp = np.nan, np.nan, np.nan, np.nan

            # 2) Primeiras diferenças (Δ)
            sub_dif = df[["ano", da, db]].dropna()
            n_dif = len(sub_dif)
            if n_dif >= 5:
                r_dif, p_dif = stats.pearsonr(sub_dif[da], sub_dif[db])
            else:
                r_dif, p_dif = np.nan, np.nan

            # Sensibilidade para pib_real tratado como já I(0) (= Δln PIB) contra Δ da outra série
            r_dif_pib_i0, p_dif_pib_i0 = np.nan, np.nan
            if va["id"] == "pib_real" or vb["id"] == "pib_real":
                c_pib = ca if va["id"] == "pib_real" else cb
                d_outro = db if va["id"] == "pib_real" else da
                sub_i0 = df[[c_pib, d_outro]].dropna()
                if len(sub_i0) >= 5:
                    r_dif_pib_i0, p_dif_pib_i0 = stats.pearsonr(
                        sub_i0[c_pib], sub_i0[d_outro]
                    )

            # 3) Correlação Parcial em Nível controlando por IPCA e US10Y
            r_parc_us10y, p_parc_us10y, n_parc, _ = partial_corr_fwl(
                df, ca, cb, ["ipca_anual_pct", "us_treasury_10y_media_pct"]
            )
            # Robustez: controlando por IPCA e Fed Funds
            r_parc_fed, p_parc_fed, _, _ = partial_corr_fwl(
                df, ca, cb, ["ipca_anual_pct", "fed_funds_media_pct"]
            )
            # Correlação Parcial em Δ controlando por ΔIPCA e ΔUS10Y
            r_parc_dif, p_parc_dif, n_parc_dif, _ = partial_corr_fwl(
                df, da, db, ["d_ipca", "d_us10y"]
            )

            # 4) Classificação rigorosa (Nível vs Δ)
            sig_niv = (not math.isnan(p_niv) and p_niv < 0.05) or (
                not math.isnan(p_sp) and p_sp < 0.05
            )
            sig_dif = not math.isnan(p_dif) and p_dif < 0.05
            mesmo_sinal = (
                (not math.isnan(r_niv))
                and (not math.isnan(r_dif))
                and (np.sign(r_niv) == np.sign(r_dif))
            )
            inversao_sinal = (
                (not math.isnan(r_niv))
                and (not math.isnan(r_dif))
                and (np.sign(r_niv) != np.sign(r_dif))
            )

            if sig_niv and sig_dif and mesmo_sinal:
                classificacao = "Elo Robusto (Nível + Δ)"
            elif sig_niv:
                classificacao = "Tendência Comum / Cautela (só Nível)"
            else:
                classificacao = "Sem Relação Linear Direta (ns)"

            # Nota específica se houver elo cíclico significativo apenas em Δ (mascarado no nível)
            nota_ciclo = ""
            if (not sig_niv) and sig_dif:
                nota_ciclo = (
                    f"Atenção: significativo em Δ (r_Δ={r_dif:+.3f}, p={p_dif:.4f}), "
                    "mas mascarado em nível por quebras de regime"
                )
            elif (va["id"] == "pib_real" or vb["id"] == "pib_real") and (
                not math.isnan(p_dif_pib_i0) and p_dif_pib_i0 < 0.05
            ):
                nota_ciclo = (
                    f"Sensib. PIB já I(0) vs Δ: r={r_dif_pib_i0:+.3f} (p={p_dif_pib_i0:.4f})"
                )
            elif sig_niv and (not math.isnan(p_parc_us10y) and p_parc_us10y >= 0.05):
                nota_ciclo = "Perde significância ao controlar por IPCA e US10Y"

            linhas.append(
                {
                    "var_a": va["id"],
                    "var_b": vb["id"],
                    "rotulo_a": va["rotulo"],
                    "rotulo_b": vb["rotulo"],
                    "bloco_a": va["bloco"],
                    "bloco_b": vb["bloco"],
                    "estudos_a": va["estudos"],
                    "estudos_b": vb["estudos"],
                    "escopo_matriz": escopo,
                    "n_nivel": int(n_niv),
                    "periodo": f"{ano_ini}–{ano_fim}" if ano_ini else "",
                    "r_pearson_nivel": r_round(r_niv, 4),
                    "p_pearson_nivel": r_round(p_niv, 4),
                    "sig_nivel": sig_stars(p_niv),
                    "rho_spearman": r_round(rho_sp, 4),
                    "p_spearman": r_round(p_sp, 4),
                    "sig_spearman": sig_stars(p_sp),
                    "n_diff": int(n_dif),
                    "transf_diff_a": va["diff_tipo"],
                    "transf_diff_b": vb["diff_tipo"],
                    "r_diff": r_round(r_dif, 4),
                    "p_diff": r_round(p_dif, 4),
                    "sig_diff": sig_stars(p_dif),
                    "inversao_sinal_nivel_diff": bool(inversao_sinal),
                    "n_parcial": int(n_parc),
                    "r_parcial_ctrl_ipca_us10y": r_round(r_parc_us10y, 4),
                    "p_parcial_ctrl_ipca_us10y": r_round(p_parc_us10y, 4),
                    "sig_parcial": sig_stars(p_parc_us10y),
                    "r_parcial_ctrl_ipca_fed": r_round(r_parc_fed, 4),
                    "p_parcial_ctrl_ipca_fed": r_round(p_parc_fed, 4),
                    "r_parcial_diff_ctrl_ipca_us10y": r_round(r_parc_dif, 4),
                    "p_parcial_diff_ctrl_ipca_us10y": r_round(p_parc_dif, 4),
                    "r_pib_i0_vs_diff": r_round(r_dif_pib_i0, 4),
                    "p_pib_i0_vs_diff": r_round(p_dif_pib_i0, 4),
                    "sig_apenas_diff": bool((not sig_niv) and sig_dif),
                    "classificacao": classificacao,
                    "nota_diagnostica": nota_ciclo,
                }
            )

    df_out = pd.DataFrame(linhas)
    csv_path = os.path.join(OUT_DIR, "bloco1_matriz_correlacoes_empiricas_brasil.csv")
    df_out.to_csv(csv_path, index=False, encoding="utf-8")

    # Montar matrizes quadradas 10x10 prontas para SVG / heatmap do Portal
    ids_10 = [m["id"] for m in vars_meta if m["principal"]]
    rotulos_10 = [meta_by_id[k]["rotulo"] for k in ids_10]
    m_r_niv = np.eye(10).tolist()
    m_p_niv = np.zeros((10, 10)).tolist()
    m_rho = np.eye(10).tolist()
    m_r_dif = np.eye(10).tolist()
    m_p_dif = np.zeros((10, 10)).tolist()
    m_r_parc = np.eye(10).tolist()
    m_n_niv = [[None] * 10 for _ in range(10)]
    m_cls = [["Diagonal"] * 10 for _ in range(10)]

    for i, k in enumerate(ids_10):
        m_n_niv[i][i] = int(df[meta_by_id[k]["col"]].dropna().shape[0])

    df_p10 = df_out[df_out["escopo_matriz"] == "principal_10x10"]
    for _, row in df_p10.iterrows():
        i = ids_10.index(row["var_a"])
        j = ids_10.index(row["var_b"])
        for a, b in [(i, j), (j, i)]:
            m_r_niv[a][b] = row["r_pearson_nivel"]
            m_p_niv[a][b] = row["p_pearson_nivel"]
            m_rho[a][b] = row["rho_spearman"]
            m_r_dif[a][b] = row["r_diff"]
            m_p_dif[a][b] = row["p_diff"]
            m_r_parc[a][b] = row["r_parcial_ctrl_ipca_us10y"]
            m_n_niv[a][b] = int(row["n_nivel"])
            m_cls[a][b] = row["classificacao"]

    # Revalidações econométricas OLS-HAC anuais nos elos centrais da matriz
    ols_checks = {
        "us10y_e_primario_para_juro_real_expost": ols_hac_simple(
            df,
            "juro_real_expost_anual_pct",
            ["us_treasury_10y_media_pct", "resultado_primario_conv_dez_pct_pib", "ipca_anual_pct"],
            maxlags=2,
        ),
        "us10y_e_primario_para_juro_real_exante": ols_hac_simple(
            df,
            "bra_juro_real_exante_swap_focus_pct",
            ["us_treasury_10y_media_pct", "resultado_primario_conv_dez_pct_pib", "divida_bruta_imf_pct_pib"],
            maxlags=2,
        ),
        "d_fbkf_para_d_tc": ols_hac_simple(
            df,
            "d_transacoes_correntes",
            ["d_fbkf", "d_pib_real"],
            maxlags=2,
        ),
        "d_inv_pub_para_d_fbkf": ols_hac_simple(
            df,
            "d_fbkf",
            ["d_inv_publico", "d_juro_real"],
            maxlags=2,
        ),
        "d_juro_real_para_d_juros_nfsp": ols_hac_simple(
            df,
            "d_juros_nfsp",
            ["d_juro_real", "d_dbgg_imf"],
            maxlags=2,
        ),
    }

    contagem_10x10 = df_p10["classificacao"].value_counts().to_dict()
    contagem_total = df_out["classificacao"].value_counts().to_dict()

    tempo_ms = (time.perf_counter() - t0) * 1000.0
    return {
        "tempo_ms": r_round(tempo_ms, 2),
        "janela_principal": "1996–2025 (30 anos fechados; N par-a-par documentado)",
        "n_pares_10x10": int(len(df_p10)),
        "n_pares_total_com_sensibilidade": int(len(df_out)),
        "contagem_classificacao_10x10": contagem_10x10,
        "contagem_classificacao_total": contagem_total,
        "diagnostico_adf_estacionariedade": adf_diag,
        "matriz_10x10": {
            "ids": ids_10,
            "rotulos": rotulos_10,
            "r_pearson_nivel": m_r_niv,
            "p_pearson_nivel": m_p_niv,
            "rho_spearman": m_rho,
            "r_diff": m_r_dif,
            "p_diff": m_p_dif,
            "r_parcial_ctrl_ipca_us10y": m_r_parc,
            "n_nivel": m_n_niv,
            "classificacao": m_cls,
        },
        "revalidacoes_ols_hac_anuais": ols_checks,
        "pares_10x10_resumo": df_p10.to_dict(orient="records"),
        "pares_sensibilidade_destaque": df_out[
            df_out["escopo_matriz"] == "complementar_sensibilidade"
        ].to_dict(orient="records"),
    }, df_out


# =============================================================================
# BLOCO 2 — REDE AUDITADA DOS 12 ELOS PRINCIPAIS CONECTANDO OS ESTUDOS 01 A 11
# =============================================================================
def rodar_bloco2(bases, bloco1_res):
    t0 = time.perf_counter()

    # Ler dinamicamente todos os JSONs e CSVs auditados dos Estudos 01 a 11
    def load_json(rel_path):
        with open(os.path.join(ESTUDOS_DIR, rel_path), encoding="utf-8") as f:
            return json.load(f)

    def load_csv(rel_path):
        return pd.read_csv(os.path.join(ESTUDOS_DIR, rel_path))

    j04 = load_json(r"04_regimes_fiscais_2016_2036\resultados\resultados_estudo04.json")
    j05 = load_json(r"05_fiscal_vs_juros_brasil_e_mundo\resultados\resultados_estudo05.json")
    j06 = load_json(r"06_produtividade_poupanca_salario_minimo\resultados\resultados_estudo06.json")
    j09 = load_json(r"09_pluralismo_teorico_mmt_poupanca_investimento\resultados\resultados_estudo09.json")
    j10 = load_json(r"10_ponte_empirica_fiscal_juros_projecoes_2036\resultados\resultados_estudo10.json")
    j11 = load_json(r"11_alternativas_reducao_divida_pib_sem_cortar_selic\resultados\resultados_estudo11.json")
    j11v2 = load_json(r"11_alternativas_reducao_divida_pib_sem_cortar_selic\resultados\resultados_estudo11_v2.json")

    c01_corr = load_csv(r"01_piloto_painel_base\resultados\camada1_correlacoes_nivel_vs_diff.csv")
    c06_sm = load_csv(r"06_produtividade_poupanca_salario_minimo\resultados\bloco3_econometria_sm_brasil.csv")
    c09_shap = load_csv(r"09_pluralismo_teorico_mmt_poupanca_investimento\resultados\bloco4_shapley_resumo.csv")
    c09_hr = load_csv(r"09_pluralismo_teorico_mmt_poupanca_investimento\resultados\bloco4_horse_race_fbkf_brasil.csv")
    c09_crowd = load_csv(r"09_pluralismo_teorico_mmt_poupanca_investimento\resultados\bloco5_crowding_in_out_regressoes.csv")
    c10_p1 = load_csv(r"10_ponte_empirica_fiscal_juros_projecoes_2036\resultados\bloco1_parametros_empiricos_estudo05_09.csv")
    c11_b2 = load_csv(r"11_alternativas_reducao_divida_pib_sem_cortar_selic\resultados\bloco2_auditoria_balanco_brasil_2026.csv")
    c11_b3 = load_csv(r"11_alternativas_reducao_divida_pib_sem_cortar_selic\resultados\bloco3_simulacao_7alternativas_fed_alto.csv")
    c11v2_e1 = load_csv(r"11_alternativas_reducao_divida_pib_sem_cortar_selic\resultados\v2_blocoE1_econometria_risco_fiscal_real.csv")
    c11v2_e3 = load_csv(r"11_alternativas_reducao_divida_pib_sem_cortar_selic\resultados\v2_blocoE3_simulacao_sem_vies_v1_vs_v2.csv")

    # --- Extração exata e verificada dos coeficientes de cada um dos 12 elos ---

    # ELO 01: Fed EUA (US10Y) -> Juro Real Brasil
    e1_beta_15p = j10["modulo1_empirico"]["residuo_brasil"]["bench_15p_bra_bcb"]["b_juro_eua"]
    e1_p_15p = j10["modulo1_empirico"]["residuo_brasil"]["bench_15p_bra_bcb"]["p_juro_eua"]
    e1_beta_swap = j11v2["blocoE1_econometria_risco_fiscal"]["emp_pura_calibracao_econometrica"]["evidencia_origem"]["br_swap_us10y_beta"]
    e1_p_swap = j11v2["blocoE1_econometria_risco_fiscal"]["emp_pura_calibracao_econometrica"]["evidencia_origem"]["br_swap_us10y_p"]

    # ELO 02: Superávit Primário -> Taxa Básica Curta (Selic / Swap Ex-Ante)
    e2_br_beta = j11v2["blocoE1_econometria_risco_fiscal"]["emp_pura_calibracao_econometrica"]["evidencia_origem"]["br_swap_prim_beta"]
    e2_br_p = j11v2["blocoE1_econometria_risco_fiscal"]["emp_pura_calibracao_econometrica"]["evidencia_origem"]["br_swap_prim_p"]
    row_twfe16_prim = c11v2_e1[
        (c11v2_e1["amostra"] == "Internacional_16p_SemTUR21")
        & (c11v2_e1["variavel_dependente"] == "Taxa Básica Real Curto Prazo (%)")
        & (c11v2_e1["regressor_chave"] == "Primario (% PIB)")
    ].iloc[0]
    e2_16p_beta = float(row_twfe16_prim["beta"])
    e2_16p_p = float(row_twfe16_prim["p_valor"])

    # ELO 03: Dívida/PIB -> Curva Longa (10Y), EMBI+ e Câmbio em Emergentes
    e3_10y_1pp = j11v2["blocoE1_econometria_risco_fiscal"]["emp_pura_calibracao_econometrica"]["evidencia_origem"]["twfe_all_10y_div_beta"]
    e3_10y_p = j11v2["blocoE1_econometria_risco_fiscal"]["emp_pura_calibracao_econometrica"]["evidencia_origem"]["twfe_all_10y_div_p"]
    e3_embi_1pp = j11v2["blocoE1_econometria_risco_fiscal"]["emp_pura_calibracao_econometrica"]["evidencia_origem"]["br_embi_dbgg_beta"]
    e3_embi_p = j11v2["blocoE1_econometria_risco_fiscal"]["emp_pura_calibracao_econometrica"]["evidencia_origem"]["br_embi_dbgg_p"]
    e3_reer_1pp = j11v2["blocoE1_econometria_risco_fiscal"]["emp_pura_calibracao_econometrica"]["evidencia_origem"]["twfe_em_reer_div_beta"]
    e3_reer_p = j11v2["blocoE1_econometria_risco_fiscal"]["emp_pura_calibracao_econometrica"]["evidencia_origem"]["twfe_em_reer_div_p"]

    # ELO 04: Selic + LFTs (51,5%) -> Conta de Juros (% PIB)
    r_pt_br = c11_b2[c11_b2["bloco_item"] == "2.1_PassThrough_Selic_BR"].iloc[0]
    r_pt_ocde = c11_b2[c11_b2["bloco_item"] == "2.1_PassThrough_Selic_OCDE"].iloc[0]
    e4_anual_br = float(r_pt_br["impacto_real_anualizado_pct_pib"])
    e4_ano1_br = float(r_pt_br["impacto_real_fluxo_ano1_pct_pib"])
    e4_ratio_ocde = e4_anual_br / float(r_pt_ocde["impacto_real_anualizado_pct_pib"])
    r_lp_bumer = c10_p1[c10_p1["parametro_id"] == "beta_r_contajuros_bra_h7"].iloc[0]
    e4_lp_h7 = float(r_lp_bumer["estimativa"])
    e4_lp_p = float(r_lp_bumer["p_valor"])

    # ELO 05: Arquitetura Financeira/Spread -> Resíduo Brasil
    e5_res_15p_bcb = j10["modulo1_empirico"]["residuo_brasil"]["bench_15p_bra_bcb"]["residuo_brasil_00_24"]
    e5_res_15p_imf = j10["modulo1_empirico"]["residuo_brasil"]["bench_15p_bra_imf"]["residuo_brasil_00_24"]
    e5_decomp_list = j05["bloco3"]["decomposicao"]
    pct_res_15_imf = [
        d["pct_excesso_residuo_brasil"]
        for d in e5_decomp_list
        if d["benchmark"] == "Bench_15_Paises"
        and d["janela"] == "2000–2024 (25 anos)"
        and d["criterio_fiscal_bra"] == "IMF_Padronizado"
    ][0]
    pct_res_8_bcb = [
        d["pct_excesso_residuo_brasil"]
        for d in e5_decomp_list
        if d["benchmark"] == "Bench_8_Emergentes"
        and d["janela"] == "2000–2024 (25 anos)"
        and d["criterio_fiscal_bra"] == "BRA_BCB5793_DBGG"
    ][0]
    r_a7_emp = c11v2_e3[(c11v2_e3["lente_v2"] == "EMP_PURA") & (c11v2_e3["cenario_id"] == "A7")].iloc[0]
    e5_a7_dlsp = float(r_a7_emp["Delta_DLSP_vs_C0_v2"])

    # ELO 06: Teto/Regras Fiscais sem Proteção -> Investimento Público (GND 4 / FGV)
    fgv_df = bases["fgv"]
    e6_sp_2010 = float(fgv_df.loc[fgv_df["ano"] == 2010, "inv_publico_total_sp_pct_pib"].iloc[0])
    e6_sp_2017 = float(fgv_df.loc[fgv_df["ano"] == 2017, "inv_publico_total_sp_pct_pib"].iloc[0])
    e6_sp_2021 = float(fgv_df.loc[fgv_df["ano"] == 2021, "inv_publico_total_sp_pct_pib"].iloc[0])
    e6_sp_2025 = float(fgv_df.loc[fgv_df["ano"] == 2025, "inv_publico_total_sp_pct_pib"].iloc[0])
    rtn_df = bases["rtn"]
    e6_gnd4_2010 = float(bases["exp"].loc[bases["exp"]["ano"] == 2010, "rtn_investimento_gnd4_pct_pib"].iloc[0])
    e6_gnd4_2021 = float(rtn_df.loc[rtn_df["ano_ref"] == 2021, "investimento_gnd4_pct_pib"].iloc[0])
    e6_gnd4_2026 = float(rtn_df.loc[rtn_df["ano_ref"] == 2026, "investimento_gnd4_pct_pib"].iloc[0])
    e6_obrig_2026 = float(rtn_df.loc[rtn_df["ano_ref"] == 2026, "obrigatorias_pct_despesa"].iloc[0])

    # ELO 07: Investimento Público -> Investimento Privado (Crowding-in Condicional)
    e7_r_niv = j09["bloco5_investimento_publico_amplo_fgv"]["correlacoes_1995_2025"]["nivel_sp_vs_privado"]["r"]
    e7_p_niv = j09["bloco5_investimento_publico_amplo_fgv"]["correlacoes_1995_2025"]["nivel_sp_vs_privado"]["p"]
    e7_r_dif = j09["bloco5_investimento_publico_amplo_fgv"]["correlacoes_1995_2025"]["diff_sp_vs_privado"]["r"]
    r_s6_spL1 = c09_crowd[
        (c09_crowd["especificacao"] == "S6_Pos2008_ComCredito")
        & (c09_crowd["variavel"] == "d_sp_L1")
    ].iloc[0]
    r_s1_sp = c09_crowd[
        (c09_crowd["especificacao"] == "S1_Contemp_1997_2025")
        & (c09_crowd["variavel"] == "d_sp")
    ].iloc[0]
    e7_s6_beta = float(r_s6_spL1["coef"])
    e7_s6_p = float(r_s6_spL1["p_hac"])
    e7_s1_beta = float(r_s1_sp["coef"])
    e7_s1_p = float(r_s1_sp["p_hac"])

    # ELO 08: Investimento (FBKF) -> Saldo Externo (Restrição Externa)
    r_fbkf_tc = c10_p1[c10_p1["parametro_id"] == "beta_fbkf_tc_restricao_externa"].iloc[0]
    e8_beta = float(r_fbkf_tc["estimativa"])
    e8_p = float(r_fbkf_tc["p_valor"])
    r_a9_het = c11v2_e3[(c11v2_e3["lente_v2"] == "HET_PURA") & (c11v2_e3["cenario_id"] == "A9")].iloc[0]
    e8_a9_pib = float(r_a9_het["PIB_2036_vs_Inercia_med_pct"])

    # ELO 09: Indústria / PTF -> Crescimento do PIB (Denominador g)
    ga_bra = [r for r in j06["bloco1_produtividade"]["growth_accounting"] if r["pais_iso3"] == "BRA"][0]
    e9_ptf_2023 = float(ga_bra["ptf_2023_base1990"])
    e9_ptf_contrib = float(ga_bra["residuo_ptf_calc_pp"])
    r_ind_pib = c01_corr[c01_corr["par"] == "PIB (100*ln) vs. Ind. Transf. (100*ln)"].iloc[0]
    e9_r_ind_diff = float(r_ind_pib["r_diferenca"])
    e9_g_med_17p = float(j11["bloco1_internacional"]["resumo_sem_outliers"]["contrib_crescimento_mediana"])
    e9_g_avg_17p = float(j11["bloco1_internacional"]["resumo_sem_outliers"]["contrib_crescimento_media"])

    # ELO 10: Crédito Bancário Endógeno & Demanda -> Investimento (FBKF)
    r_shap_A = c09_shap[c09_shap["especificacao"] == "A_Principal_Credito_GND4"].iloc[0]
    r_shap_D = c09_shap[c09_shap["especificacao"] == "D_Robustez_Delta_FBKF_PIB"].iloc[0]
    e10_m1_A = float(r_shap_A["M1_Acelerador_Demanda_pct"])
    e10_m2_A = float(r_shap_A["M2_Financiamento_Credito_Juros_pct"])
    e10_m3_A = float(r_shap_A["M3_Poupanca_Fiscal_pct"])
    e10_m2_D = float(r_shap_D["M2_Financiamento_Credito_Juros_pct"])
    r_cred_m5 = c09_hr[
        (c09_hr["especificacao"] == "A_Principal_Credito_GND4_2009Q4_2026Q3")
        & (c09_hr["modelo"] == "M5_Abrangente_HorseRace")
        & (c09_hr["variavel"] == "dln_cred_livre_yoy_L1")
    ].iloc[0]
    e10_beta_cred = float(r_cred_m5["coef"])
    e10_p_cred = float(r_cred_m5["p_hac"])

    # ELO 11: Salário Mínimo & Inflação -> Renda dos 40% Mais Pobres (e Bloco Fiscal)
    r_sm_rend = c06_sm[
        (c06_sm["frequencia"] == "Trimestral_YoY_HAC")
        & (c06_sm["variavel_dependente"].str.contains("Rendimento Real"))
    ].iloc[0]
    r_sm_desoc = c06_sm[
        (c06_sm["frequencia"] == "Trimestral_YoY_HAC")
        & (c06_sm["variavel_dependente"].str.contains("Desocupação"))
    ].iloc[0]
    r_sm_fisc = c06_sm[
        (c06_sm["frequencia"] == "Anual_RTN")
        & (c06_sm["variavel_dependente"].str.contains("% PIB"))
    ].iloc[0]
    r_a6_emp = c11_b3[(c11_b3["lente"] == "EMP") & (c11_b3["cenario_id"] == "A6_Repressao_Inf")].iloc[0]
    r_pconv_emp = c11v2_e3[(c11v2_e3["lente_v2"] == "EMP_PURA") & (c11v2_e3["cenario_id"] == "P_CONV_V2")].iloc[0]
    e11_beta_rend = float(r_sm_rend["beta_sm"])
    e11_p_rend = float(r_sm_rend["p_valor"])
    e11_p_desoc = float(r_sm_desoc["p_valor"])
    e11_beta_fisc = float(r_sm_fisc["beta_sm"])
    e11_a6_r40 = float(r_a6_emp["Renda40_2036_vs_Inercia_med_pct"])
    e11_pconv_r40 = float(r_pconv_emp["Renda40_2036_vs_Inercia_med_pct"])

    # ELO 12: DVR (Lei 14.185) -> DBGG vs. DLSP
    r_dvr6 = c11_b2[c11_b2["bloco_item"] == "2.3_DVR_Parcial_6pp"].iloc[0]
    r_dvr98 = c11_b2[c11_b2["bloco_item"] == "2.3_DVR_Pleno_9_78pp"].iloc[0]
    e12_dvr6_dbgg = float(r_dvr6["impacto_dbgg_imediato_pp"])
    e12_dvr98_dbgg = float(r_dvr98["impacto_dbgg_imediato_pp"])
    e12_dlsp = float(r_dvr98["impacto_dlsp_imediato_pp"])

    elos = [
        {
            "id": "E01",
            "titulo_elo": "Fed EUA (US10Y) → Juro Real Brasil",
            "origem_bloco": "Setor Externo (Fed / US10Y)",
            "destino_bloco": "Monetário / Juro Real",
            "estudos_conectados": "05, 07, 10, 11",
            "metrica_oficial": (
                f"β = +{e1_beta_15p:.2f}*** (p={e1_p_15p:.4f}, painel 15p/374 obs.); "
                f"β = +{e1_beta_swap:.2f}*** (p={e1_p_swap:.4f}, Swap 360d BR mensal, N=228, R²=0,78)"
            ),
            "coef_principal": r_round(e1_beta_swap, 4),
            "p_valor_ou_tipo": f"p < 0,0001 (***)",
            "forca_tipo": "Forte/Positivo",
            "ator_principal": "Externo (Fed / Tesouro EUA) + BCB",
            "visao_ortodoxa": "Taxa livre de risco global define o piso de arbitragem internacional; juros EUA altos exigem prêmio doméstico maior para evitar fuga de capitais e inflação cambial.",
            "visao_heterodoxa": "Confirma a hierarquia monetária internacional e o ciclo financeiro global; sem controles prudenciais ou diversificação exportadora (A9), o juro doméstico fica refém do Fed.",
            "traducao_cidada": "Quando os juros sobem nos EUA, o dólar fica mais caro e os juros no Brasil tendem a subir junto, mesmo que o governo brasileiro mude pouco o orçamento.",
            "fonte_json": "estudos/05_fiscal_vs_juros_brasil_e_mundo/resultados/resultados_estudo05.json; estudos/10_ponte_empirica_fiscal_juros_projecoes_2036/resultados/resultados_estudo10.json; estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/resultados_estudo11_v2.json",
        },
        {
            "id": "E02",
            "titulo_elo": "Superávit Primário → Taxa Básica Curta (Selic / Ex-Ante)",
            "origem_bloco": "Fiscal / Resultado Primário",
            "destino_bloco": "Monetário / Juro Real Curto",
            "estudos_conectados": "05, 10, 11",
            "metrica_oficial": (
                f"Brasil mensal: β = {e2_br_beta:+.4f} (p={e2_br_p:.4f}, ns, N=228); "
                f"Painel 16 países TWFE: β = {e2_16p_beta:+.4f} (p={e2_16p_p:.4f}, ns, N=414); "
                f"LP Brasil h=8: -0,11 (p=0,82, ns)"
            ),
            "coef_principal": r_round(e2_br_beta, 4),
            "p_valor_ou_tipo": f"p = {e2_br_p:.4f} (ns)",
            "forca_tipo": "Refutado/Nulo",
            "ator_principal": "Executivo + Congresso + BCB",
            "visao_ortodoxa": "Argumenta que consolidação fiscal crível reduz demanda e r* no médio prazo, mas admite que na prática o sinal no curto prazo é confundido por endogeneidade cíclica e ruído institucional.",
            "visao_heterodoxa": "Refuta a tese de 'contração fiscal expansionista via queda imediata da Selic': entre 1999–2013 o Brasil fez +2,91% PIB de primário médio com juro real de 7,86% ex-post.",
            "traducao_cidada": "Cortar gastos ou elevar impostos, sozinho, NÃO faz a Selic despencar automaticamente; o Brasil teve 15 anos de superávit alto e continuou pagando juro real recorde.",
            "fonte_json": "estudos/05_fiscal_vs_juros_brasil_e_mundo/resultados/resultados_estudo05.json; estudos/10_ponte_empirica_fiscal_juros_projecoes_2036/resultados/resultados_estudo10.json; estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/resultados_estudo11_v2.json",
        },
        {
            "id": "E03",
            "titulo_elo": "Dívida/PIB → Curva Longa (10Y), EMBI+ e Câmbio em Emergentes",
            "origem_bloco": "Fiscal / Dívida Bruta (DBGG)",
            "destino_bloco": "Curva Longa / Risco-País / Câmbio",
            "estudos_conectados": "05, 10, 11",
            "metrica_oficial": (
                f"Por +10 p.p. Dívida/PIB: +{e3_10y_1pp*10:.2f} p.p.*** na curva 10Y real (p={e3_10y_p:.4f}, 11p/281 obs.); "
                f"+{e3_embi_1pp*10:.2f} p.p.** no EMBI+ BR (p={e3_embi_p:.4f}, N=212); "
                f"{e3_reer_1pp*10:.2f}%*** no REER emergentes (p={e3_reer_p:.4f}, 6p/166 obs.)"
            ),
            "coef_principal": r_round(e3_10y_1pp * 10.0, 4),
            "p_valor_ou_tipo": f"p = {e3_10y_p:.4f} (*** 10Y) / {e3_reer_p:.4f} (*** REER)",
            "forca_tipo": "Moderado/Condicional",
            "ator_principal": "Executivo + Congresso + Mercado/Externo",
            "visao_ortodoxa": "Valida que a trajetória da dívida importa de verdade nos ativos de longo prazo (NTN-B 10 anos, risco-país e câmbio), impondo restrição intertemporal real a emergentes.",
            "visao_heterodoxa": "Enfatiza que a elasticidade é moderada (+0,23 p.p. em 10Y por +10 p.p. dívida, não explosiva) e depende do perfil da dívida (moeda local vs. externa) e das reservas.",
            "traducao_cidada": "Dívida crescendo sem freio não derruba nem dispara a Selic de um dia para o outro, mas encarece os juros longos de 10 anos, eleva o risco-país e desvaloriza o real.",
            "fonte_json": "estudos/10_ponte_empirica_fiscal_juros_projecoes_2036/resultados/resultados_estudo10.json; estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/resultados_estudo11_v2.json",
        },
        {
            "id": "E04",
            "titulo_elo": "Selic + LFTs (51,5%) → Conta de Juros (% PIB) [Efeito Bumerangue]",
            "origem_bloco": "Monetário / Arquitetura da Dívida",
            "destino_bloco": "Fiscal / Conta de Juros NFSP",
            "estudos_conectados": "05, 07, 10, 11",
            "metrica_oficial": (
                f"Identidade de balanço: +{e4_anual_br:.3f}% PIB/ano (+{e4_ano1_br:.3f}% ano 1) por +1 p.p. Selic "
                f"({e4_ratio_ocde:.2f}× OCDE); LP HAC BR (h=7 tri): +{e4_lp_h7:.2f}% PIB*** (p={e4_lp_p:.4f})"
            ),
            "coef_principal": r_round(e4_anual_br, 4),
            "p_valor_ou_tipo": f"Identidade + LP p = {e4_lp_p:.4f} (***)",
            "forca_tipo": "Forte/Positivo",
            "ator_principal": "BCB/CMN + Tesouro Nacional (Executivo)",
            "visao_ortodoxa": "Reconhece que a alta participação de LFTs (51,5% da DPMFi) e prazo curto (4,0 anos) criam vulnerabilidade fiscal severa, mas defende que só caem com âncora fiscal duradoura.",
            "visao_heterodoxa": "Mostra a dominância monetária sobre o fiscal: subir a Selic amplia diretamente o déficit nominal e transfere renda rentista ao setor privado (superávit privado de +5,4% a +7,2% PIB em 2025–26*).",
            "traducao_cidada": "Como mais da metade da dívida brasileira é corrigida pela própria Selic, cada 1 ponto a mais na taxa básica aumenta a despesa com juros em mais de meio ponto do PIB — quase 4 vezes mais que nos países ricos.",
            "fonte_json": "estudos/05_fiscal_vs_juros_brasil_e_mundo/resultados/resultados_estudo05.json; estudos/10_ponte_empirica_fiscal_juros_projecoes_2036/resultados/resultados_estudo10.json; estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/resultados_estudo11.json",
        },
        {
            "id": "E05",
            "titulo_elo": "Arquitetura Financeira/Spread → Resíduo Brasil",
            "origem_bloco": "Sistema Financeiro / Spread / Indexação",
            "destino_bloco": "Monetário / Piso do Juro Real",
            "estudos_conectados": "05, 07, 10, 11",
            "metrica_oficial": (
                f"Sobrepreço doméstico não explicado: +{e5_res_15p_bcb:.2f} p.p.*** (critério BCB) / "
                f"+{e5_res_15p_imf:.2f} p.p.*** (FMI), explicando {pct_res_15_imf:.1f}%–{pct_res_8_bcb:.1f}% do excesso frente a pares; "
                f"quebra do resíduo (A7) reduz DLSP em {e5_a7_dlsp:.1f} p.p. até 2036"
            ),
            "coef_principal": r_round(e5_res_15p_bcb, 4),
            "p_valor_ou_tipo": "p < 0,0001 (***)",
            "forca_tipo": "Forte/Positivo",
            "ator_principal": "Congresso + CMN/BCB + Sistema Financeiro",
            "visao_ortodoxa": "Atribui o sobrepreço à insegurança jurídica de garantias, crédito direcionado segmentado, baixa poupança doméstica e histórico de inflação/indexação.",
            "visao_heterodoxa": "Atribui o sobrepreço à convenção financeira rentista, concentração bancária, liquidez diária remunerada via LFTs/compromissadas e meta de inflação rígida (3%) sem duplo mandato.",
            "traducao_cidada": "Mesmo comparando com países de dívida e inflação parecidas, o Brasil cobra cerca de 4 pontos percentuais a mais de juro real por defeitos próprios do seu sistema financeiro e de dívida.",
            "fonte_json": "estudos/05_fiscal_vs_juros_brasil_e_mundo/resultados/resultados_estudo05.json; estudos/10_ponte_empirica_fiscal_juros_projecoes_2036/resultados/resultados_estudo10.json; estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/resultados_estudo11_v2.json",
        },
        {
            "id": "E06",
            "titulo_elo": "Teto/Regras Fiscais sem Proteção → Investimento Público (GND 4 / FGV)",
            "origem_bloco": "Instituições Fiscais (EC 95 / Rigidez)",
            "destino_bloco": "Investimento Público (FGV / GND 4)",
            "estudos_conectados": "02, 04, 09",
            "metrica_oficial": (
                f"Inv. Público Amplo FGV caiu de {e6_sp_2010:.2f}% PIB (2010) para {e6_sp_2017:.2f}% (2017) e "
                f"{e6_sp_2021:.2f}% (2021), em {e6_sp_2025:.2f}% (2025); GND 4 União caiu de {e6_gnd4_2010:.2f}% (2010) "
                f"para {e6_gnd4_2021:.2f}% (2021) e {e6_gnd4_2026:.2f}% (2026*), com {e6_obrig_2026:.1f}% de obrigatórias"
            ),
            "coef_principal": r_round(e6_sp_2021 - e6_sp_2010, 4),
            "p_valor_ou_tipo": "Fato Contábil/Orçamentário",
            "forca_tipo": "Forte/Negativo",
            "ator_principal": "Congresso + Executivo",
            "visao_ortodoxa": "Reconhece o estrangulamento de obras, mas aponta que a causa raiz é o crescimento automático das despesas obrigatórias (previdência, BPC, pisos) sem reformas estruturais de custeio.",
            "visao_heterodoxa": "Aponta erro de desenho das regras fiscais brasileiras (EC 95 e limites sem 'regra de ouro' operacional): ao travar o gasto total sem blindar obras, o ajuste sempre recai sobre o investimento.",
            "traducao_cidada": "Como mais de 91% do orçamento federal é obrigatório por lei, toda vez que a regra fiscal aperta sem reformar privilégios ou blindar obras, o governo corta justamente estradas, hospitais e infraestrutura.",
            "fonte_json": "estudos/04_regimes_fiscais_2016_2036/resultados/resultados_estudo04.json; estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/resultados_estudo09.json",
        },
        {
            "id": "E07",
            "titulo_elo": "Investimento Público → Investimento Privado (Crowding-in Condicional)",
            "origem_bloco": "Investimento Público (FGV / GND 4)",
            "destino_bloco": "Investimento Privado / FBKF",
            "estudos_conectados": "02, 04, 09",
            "metrica_oficial": (
                f"Nível (1995–2025): r = +{e7_r_niv:.3f}*** (p={e7_p_niv:.4f}); "
                f"Δ simples: r = {e7_r_dif:+.3f} (ns); "
                f"OLS-HAC pós-2008 c/ crédito e juro (S6): β(ΔInvPub_L1) = +{e7_s6_beta:.2f}* (p={e7_s6_p:.4f}) vs. "
                f"1997–2025 contemp. (S1): {e7_s1_beta:+.2f} (p={e7_s1_p:.4f}, ns)"
            ),
            "coef_principal": r_round(e7_s6_beta, 4),
            "p_valor_ou_tipo": f"p = {e7_s6_p:.4f} (* pós-2008) / ns (1997–25)",
            "forca_tipo": "Moderado/Condicional",
            "ator_principal": "Executivo (União/Estados/Municípios/Estatais)",
            "visao_ortodoxa": "Destaca que em primeiras diferenças o efeito médio em 1997–2025 é nulo; obras públicas só atraem capital privado quando selecionadas por gargalos de retorno alto e sem desancorar juros.",
            "visao_heterodoxa": "Destaca o forte co-movimento histórico (r=+0,63***) e o crowding-in defasado (+0,65* pós-2008) quando controlado pelo crédito e juro real, refutando crowding-out automático no Brasil.",
            "traducao_cidada": "Obra pública boa (logística, energia, saneamento) ajuda a puxar investimento privado no ano seguinte — mas não funciona no piloto automático se os juros estiverem proibitivos ou o projeto for ruim.",
            "fonte_json": "estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/resultados_estudo09.json",
        },
        {
            "id": "E08",
            "titulo_elo": "Investimento (FBKF) → Saldo Externo (Restrição Externa)",
            "origem_bloco": "Investimento Total (FBKF)",
            "destino_bloco": "Setor Externo (Transações Correntes)",
            "estudos_conectados": "09, 10, 11",
            "metrica_oficial": (
                f"OLS-HAC trimestral (2003Q1–2025Q4, T=92): β(ΔFBKF/PIB → ΔTC/PIB) = {e8_beta:.2f}*** (p={e8_p:.4f}); "
                f"no auge da FBKF (2010–14) TC atingiu -3,2% a -4,5% PIB, exigindo diversificação exportadora (A9: +{e8_a9_pib:.2f}% PIB em HET)"
            ),
            "coef_principal": r_round(e8_beta, 4),
            "p_valor_ou_tipo": f"p < 0,0001 (***)",
            "forca_tipo": "Forte/Negativo",
            "ator_principal": "Executivo (Indústria/Comércio) + BCB + Externo",
            "visao_ortodoxa": "Explica pela identidade S − I = TC: elevar o investimento sem ampliar a poupança doméstica abre déficit externo, exigindo financiamento estrangeiro e elevando vulnerabilidade cambial.",
            "visao_heterodoxa": "Explica pela restrição externa estrutural (lei de Thirlwall): como o Brasil desindustrializou bens de capital e insumos, acelerar FBKF dispara importações se não houver política industrial/exportadora (A9).",
            "traducao_cidada": "Toda vez que o Brasil acelera obras e compra de máquinas, as importações sobem rápido e pioram as contas externas — por isso crescer de forma duradoura exige exportar mais indústria e serviços de maior valor.",
            "fonte_json": "estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/resultados_estudo09.json; estudos/10_ponte_empirica_fiscal_juros_projecoes_2036/resultados/resultados_estudo10.json; estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/resultados_estudo11_v2.json",
        },
        {
            "id": "E09",
            "titulo_elo": "Indústria / PTF → Crescimento do PIB (Denominador g)",
            "origem_bloco": "Estrutura Produtiva (Indústria / PTF)",
            "destino_bloco": "Crescimento Real (PIB / Denominador g)",
            "estudos_conectados": "01, 02, 06, 11",
            "metrica_oficial": (
                f"PTF Brasil em {e9_ptf_2023:.1f} (1990=100; contrib. {e9_ptf_contrib:+.2f} p.p./ano); "
                f"ΔIndústria × ΔPIB: r = +{e9_r_ind_diff:.3f}*** (N=119 tri); "
                f"em 17 desalavancagens globais, g derrubou {e9_g_med_17p:.1f} p.p. (mediana) / {e9_g_avg_17p:.1f} p.p. (média) da dívida"
            ),
            "coef_principal": r_round(e9_r_ind_diff, 4),
            "p_valor_ou_tipo": "p < 0,0001 (***)",
            "forca_tipo": "Forte/Positivo",
            "ator_principal": "Executivo + Congresso + Setor Privado",
            "visao_ortodoxa": "Destaca que a estagnação da PTF reflete distorções tributárias (IBS/CBS corrige), baixa abertura comercial, capital humano desigual e má alocação de recursos entre firmas.",
            "visao_heterodoxa": "Destaca a desindustrialização precoce causada por décadas de juro real extremo e câmbio sobrevalorizado, drenando o setor de maiores encadeamentos tecnológicos e travando o denominador g.",
            "traducao_cidada": "Sem recuperar produtividade e indústria, o PIB cresce devagar; e no mundo inteiro, fazer o PIB crescer forte foi o principal motor que reduziu a dívida pública em quase 20 pontos do PIB.",
            "fonte_json": "estudos/01_piloto_painel_base/resultados/resultados_piloto.json; estudos/06_produtividade_poupanca_salario_minimo/resultados/resultados_estudo06.json; estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/resultados_estudo11.json",
        },
        {
            "id": "E10",
            "titulo_elo": "Crédito Bancário Endógeno & Demanda → Investimento (FBKF)",
            "origem_bloco": "Crédito Bancário / Demanda Agregada",
            "destino_bloco": "Investimento Total (FBKF)",
            "estudos_conectados": "06, 09",
            "metrica_oficial": (
                f"Shapley FBKF (2010–26, R²=0,81): Demanda ({e10_m1_A:.1f}%) + Crédito/Juros ({e10_m2_A:.1f}%) = {e10_m1_A+e10_m2_A:.1f}% "
                f"vs. Poupança/Fiscal ({e10_m3_A:.1f}%); em ΔFBKF/PIB (R²=0,93), Crédito/Juros lidera com {e10_m2_D:.1f}%; "
                f"β(Crédito Livre L1) = +{e10_beta_cred:.2f}*** (p={e10_p_cred:.4f})"
            ),
            "coef_principal": r_round(e10_beta_cred, 4),
            "p_valor_ou_tipo": f"p < 0,0001 (***)",
            "forca_tipo": "Forte/Positivo",
            "ator_principal": "BCB/CMN + Bancos (Públicos/Privados) + Empresas",
            "visao_ortodoxa": "Pondera que no longo prazo poupança doméstica mais alta reduz a taxa neutra de juros (TWFE 11p: -0,11 p.p.*** em 10Y por +1 p.p. poupança) e evita restrição externa.",
            "visao_heterodoxa": "Valida a teoria pós-keynesiana da moeda endógena: bancos criam poder de compra via crédito respondendo à demanda esperada; investimento puxa a renda e gera a poupança contábil ex-post.",
            "traducao_cidada": "Na prática, empresas não esperam 'juntar poupança no cofre' para investir: elas investem quando há demanda por seus produtos e crédito acessível com juro suportável.",
            "fonte_json": "estudos/06_produtividade_poupanca_salario_minimo/resultados/resultados_estudo06.json; estudos/09_pluralismo_teorico_mmt_poupanca_investimento/resultados/resultados_estudo09.json",
        },
        {
            "id": "E11",
            "titulo_elo": "Salário Mínimo & Inflação → Renda dos 40% Mais Pobres (e Pressão Fiscal)",
            "origem_bloco": "Mercado de Trabalho / Inflação",
            "destino_bloco": "Distribuição de Renda (Base 40%) & Previdência",
            "estudos_conectados": "06, 08, 10, 11",
            "metrica_oficial": (
                f"+1% SM Real → +{e11_beta_rend:.2f}%*** rendimento médio (p={e11_p_rend:.4f}), "
                f"desemprego neutro (p={e11_p_desoc:.2f}), mas +{e11_beta_fisc:.2f} p.p.*** PIB no bloco RGPS/BPC; "
                f"inflação surpresa (A6) destrói {e11_a6_r40:.1f}% da renda dos 40% mais pobres vs. +{e11_pconv_r40:.1f}% no Pacto Convergente"
            ),
            "coef_principal": r_round(e11_beta_rend, 4),
            "p_valor_ou_tipo": f"p = {e11_p_rend:.4f} (***)",
            "forca_tipo": "Moderado/Condicional",
            "ator_principal": "Executivo + Congresso + BCB (Inflação)",
            "visao_ortodoxa": "Alerta que indexar benefícios previdenciários/assistenciais (9,87% PIB) ao SM acima da produtividade cria pressão fiscal rígida que comprime investimentos e exige juros maiores.",
            "visao_heterodoxa": "Mostra que o SM real eleva o rendimento do trabalho sem causar desemprego agregado e reduz a informalidade (-0,18 p.p.*), desde que protegido contra inflação (que corrói a base em -32,4% no choque A6).",
            "traducao_cidada": "O salário mínimo real e o crescimento aumentam a renda dos mais pobres sem gerar desemprego, mas a inflação alta destrói rapidamente esses ganhos — e a indexação automática pressiona a Previdência.",
            "fonte_json": "estudos/06_produtividade_poupanca_salario_minimo/resultados/resultados_estudo06.json; estudos/08_equipe_economica_lula_iv_2027_2036/resultados/resultados_estudo08.json; estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/resultados_estudo11.json; estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/resultados_estudo11_v2.json",
        },
        {
            "id": "E12",
            "titulo_elo": "DVR (Lei 14.185/2021) → DBGG vs. DLSP",
            "origem_bloco": "Contabilidade / Instrumentos BCB",
            "destino_bloco": "Estatística DBGG vs. Solvência DLSP",
            "estudos_conectados": "09, 11",
            "metrica_oficial": (
                f"Migração Compromissadas → DVR reduz DBGG em {e12_dvr6_dbgg:.1f} a {e12_dvr98_dbgg:.2f} p.p. "
                f"(alinha ao conceito FMI de 73,92%), mas gera {e12_dlsp:.2f} p.p. na DLSP e R$ 0 de economia em juros"
            ),
            "coef_principal": r_round(e12_dvr98_dbgg, 4),
            "p_valor_ou_tipo": "Identidade Contábil Exata",
            "forca_tipo": "Identidade Contábil",
            "ator_principal": "BCB + Congresso (Lei 14.185/2021)",
            "visao_ortodoxa": "Classifica o uso isolado de DVR como maquiagem estatística se vendido como ajuste fiscal: mercados precificam o passivo consolidado e a conta de juros não cai um centavo.",
            "visao_heterodoxa": "Reconhece que não economiza juros, mas argumenta que harmoniza a estatística brasileira (DBGG) ao padrão internacional do FMI, evitando penalização artificial em comparações globais.",
            "traducao_cidada": "Trocar operações compromissadas por Depósitos Voluntários muda o rótulo contábil e faz a dívida bruta 'parecer' até 9,8 pontos menor no papel, mas a dívida líquida e os juros pagos continuam idênticos.",
            "fonte_json": "estudos/11_alternativas_reducao_divida_pib_sem_cortar_selic/resultados/resultados_estudo11.json",
        },
    ]

    df_elos = pd.DataFrame(elos)
    csv_path = os.path.join(OUT_DIR, "bloco2_elos_causais_entre_11_estudos.csv")
    df_elos.to_csv(csv_path, index=False, encoding="utf-8")

    # Resumo de rede (grau e distribuição de forças) pronto para o grafo SVG do Portal
    forca_dist = df_elos["forca_tipo"].value_counts().to_dict()
    tempo_ms = (time.perf_counter() - t0) * 1000.0
    return {
        "tempo_ms": r_round(tempo_ms, 2),
        "n_elos": int(len(df_elos)),
        "distribuicao_forca_tipo": forca_dist,
        "elos": elos,
    }, df_elos


# =============================================================================
# BLOCO 3 — EVIDÊNCIA EMPÍRICA DOS 8 GRANDES MARCOS INSTITUCIONAIS (1989–2026*)
# =============================================================================
def rodar_bloco3(df_brasil):
    t0 = time.perf_counter()

    marcos_def = [
        {
            "ordem": 1,
            "periodo_id": "1989–1994",
            "ano_ini": 1989,
            "ano_fim": 1994,
            "marco_institucional": "Pré-Real / Hiperinflação (Planos Collor, Itamar, URV)",
            "atores_responsaveis": "Executivo + Congresso + BCB",
            "nota": "Hiperinflação pré-jul/1994 impede comparabilidade do juro real ex-post anual; FBKF via série histórica FGV IBRE; DBGG/Primário BCB pós-2002 não existiam.",
        },
        {
            "ordem": 2,
            "periodo_id": "1995–1998",
            "ano_ini": 1995,
            "ano_fim": 1998,
            "marco_institucional": "Pós-Plano Real / Âncora Cambial e PROER",
            "atores_responsaveis": "Executivo + CMN/BCB",
            "nota": "Queda abrupta da inflação sustentada por câmbio administrado e juro real ex-post acima de 21% a.a.; Primário RTN disponível a partir de 1997 (n=2).",
        },
        {
            "ordem": 3,
            "periodo_id": "1999–2002",
            "ano_ini": 1999,
            "ano_fim": 2002,
            "marco_institucional": "Tripé Macroeconômico (Dec. 3.088/99) + LRF (LC 101/2000)",
            "atores_responsaveis": "Executivo + Congresso + CMN/BCB",
            "nota": "Criação da Meta Selic (mar/1999) e metas de inflação; Primário/Juros BCB consolidado começa em 2002 (n=1), por isso reporta-se também Primário RTN (1999–2002, n=4) e Dívida FMI (2002).",
        },
        {
            "ordem": 4,
            "periodo_id": "2003–2013",
            "ano_ini": 2003,
            "ano_fim": 2013,
            "marco_institucional": "Era do Superávit Primário + Boom Externo + Juro Alto",
            "atores_responsaveis": "Executivo + BCB + Externo",
            "nota": "11 anos consecutivos de superávit primário consolidado (+2,89% PIB médio); DBGG BCB inicia em dez/2006 (55,48%→51,54%); PNADc inicia em 2012 (média 2012–13 = 7,31%, sem emenda PME).",
        },
        {
            "ordem": 5,
            "periodo_id": "2014–2016",
            "ano_ini": 2014,
            "ano_fim": 2016,
            "marco_institucional": "Deterioração Fiscal + Choque de Austeridade 2015–16 + Juros Altos",
            "atores_responsaveis": "Executivo + Congresso + BCB",
            "nota": "Reversão de superávit para déficit primário, recessão acumulada (-6,3% em 2015–16), salto da DBGG (+18,30 p.p.) e forte queda da FBKF e do investimento público.",
        },
        {
            "ordem": 6,
            "periodo_id": "2017–2019",
            "ano_ini": 2017,
            "ano_fim": 2019,
            "marco_institucional": "Teto de Gastos (EC 95/2016) + Corte Selic pré-COVID",
            "atores_responsaveis": "Congresso + Executivo + BCB",
            "nota": "Inflação baixa (3,67%) permitiu corte da Selic até 4,5% fim-2019; crescimento tímido (1,44%), desocupação >12% e mínimo histórico recente de FBKF (15,04%) e Inv. Público FGV (2,19%).",
        },
        {
            "ordem": 7,
            "periodo_id": "2020–2022",
            "ano_ini": 2020,
            "ano_fim": 2022,
            "marco_institucional": "Pandemia + Autonomia BCB (LC 179/2021) + Lei DVR (14.185) + Choque Selic",
            "atores_responsaveis": "Congresso + Executivo + BCB + Externo",
            "nota": "Choque pandêmico (primário -9,24% e DBGG 86,94% em 2020) seguido por juro real negativo em 2020–21, choque inflacionário global e ciclo de alta da Selic até 13,75% (DBGG recuou a 71,68% em 2022).",
        },
        {
            "ordem": 8,
            "periodo_id": "2023–2026*",
            "ano_ini": 2023,
            "ano_fim": 2026,
            "marco_institucional": "Arcabouço (LC 200/2023) + Reforma Tributária (EC 132) + Meta Contínua 3% + Fed Alto",
            "atores_responsaveis": "Congresso + Executivo + CMN/BCB + Externo",
            "nota": "2026* parcial oficial (IBGE 4T até Q3/2026; BCB/RTN 12m até out–nov/2026; Inv. Público FGV fechado 2023–2025, n=3). Combina desocupação mínima histórica (5,5% média 2026*), primário próximo de -0,4%/-0,5% em 2024–26*, mas conta de juros recorde (7,88% média; 8,99% em 2026*) e DBGG a 83,70%.",
        },
    ]

    def resumir_periodo(df_sub, df_all, m):
        def mean_clean(col):
            s = df_sub[col].dropna()
            return r_round(s.mean(), 2) if len(s) > 0 else None

        def med_clean(col):
            s = df_sub[col].dropna()
            return r_round(s.median(), 2) if len(s) > 0 else None

        def last_clean(col):
            s = df_sub[col].dropna()
            return r_round(s.iloc[-1], 2) if len(s) > 0 else None

        def count_clean(col):
            return int(df_sub[col].dropna().shape[0])

        # Calcular variação da DBGG no período (fim do período menos fim do período anterior)
        dbgg_fim = last_clean("dbgg_pct_pib_dez")
        prev_year = m["ano_ini"] - 1
        prev_row = df_all[df_all["ano"] == prev_year]
        dbgg_prev = (
            float(prev_row["dbgg_pct_pib_dez"].iloc[0])
            if (len(prev_row) > 0 and pd.notna(prev_row["dbgg_pct_pib_dez"].iloc[0]))
            else None
        )
        if dbgg_fim is not None and dbgg_prev is not None:
            dbgg_delta = r_round(dbgg_fim - dbgg_prev, 2)
        elif m["periodo_id"] == "2003–2013":
            # DBGG BCB começa em 2006 (55.48) -> 2013 (51.54)
            s_db = df_sub["dbgg_pct_pib_dez"].dropna()
            dbgg_delta = r_round(s_db.iloc[-1] - s_db.iloc[0], 2) if len(s_db) >= 2 else None
        else:
            dbgg_delta = None

        return {
            "ordem": m["ordem"],
            "periodo": m["periodo_id"],
            "n_anos": int(len(df_sub)),
            "marco_institucional": m["marco_institucional"],
            "atores_responsaveis": m["atores_responsaveis"],
            "pib_real_media_pct": mean_clean("pib_var_real_anual_pct"),
            "ipca_media_pct": mean_clean("ipca_anual_pct"),
            "ipca_mediana_pct": med_clean("ipca_anual_pct"),
            "selic_media_pct": mean_clean("selic_referencia_pct"),
            "juro_real_expost_media_pct": mean_clean("juro_real_expost_anual_pct"),
            "juro_real_exante_media_pct": mean_clean("juro_real_exante_anual_pct"),
            "primario_bcb_media_pct_pib": mean_clean("resultado_primario_conv_dez_pct_pib"),
            "n_primario_bcb": count_clean("resultado_primario_conv_dez_pct_pib"),
            "primario_rtn_media_pct_pib": mean_clean("rtn_resultado_prim_pct_pib"),
            "juros_nfsp_media_pct_pib": mean_clean("nfsp_juros_dez_pct_pib"),
            "juros_imf_media_pct_pib": mean_clean("despesa_juros_imf_pct_pib"),
            "dbgg_fim_bcb_pct_pib": dbgg_fim,
            "dbgg_delta_periodo_pp": dbgg_delta,
            "dlsp_fim_bcb_pct_pib": last_clean("dlsp_dez_pct_pib"),
            "dbgg_fim_imf_pct_pib": last_clean("divida_bruta_imf_pct_pib"),
            "fbkf_media_pct_pib": mean_clean("fbkf_unificada_pct_pib"),
            "inv_publico_fgv_media_pct_pib": mean_clean("inv_publico_total_sp_pct_pib"),
            "n_inv_publico_fgv": count_clean("inv_publico_total_sp_pct_pib"),
            "gnd4_uniao_media_pct_pib": mean_clean("rtn_investimento_gnd4_pct_pib"),
            "industria_va_media_pct": mean_clean("part_ind_transf_va_pct"),
            "tc_media_pct_pib": mean_clean("transacoes_correntes_dez_pct_pib"),
            "sm_real_fim_brl": last_clean("salario_minimo_real_media_brl"),
            "desocupacao_media_pct": mean_clean("taxa_desocupacao_media_pct"),
            "desocupacao_fim_pct": last_clean("taxa_desocupacao_media_pct"),
            "n_desocupacao_pnadc": count_clean("taxa_desocupacao_media_pct"),
            "us10y_media_pct": mean_clean("us_treasury_10y_media_pct"),
            "notas_metodologicas": m["nota"],
        }

    linhas = []
    for m in marcos_def:
        sub = df_brasil[
            (df_brasil["ano"] >= m["ano_ini"]) & (df_brasil["ano"] <= m["ano_fim"])
        ].sort_values("ano")
        linhas.append(resumir_periodo(sub, df_brasil, m))

    # Sensibilidade: 2023–2025 apenas anos fechados (sem 2026* parcial)
    m_2325 = dict(marcos_def[-1])
    m_2325["periodo_id"] = "2023–2025 (Fechado)"
    m_2325["ano_fim"] = 2025
    m_2325["nota"] = "Recorte de sensibilidade apenas com anos calendário fechados (2023–2025), excluindo 2026* parcial."
    sub_2325 = df_brasil[(df_brasil["ano"] >= 2023) & (df_brasil["ano"] <= 2025)].sort_values("ano")
    sens_2325 = resumir_periodo(sub_2325, df_brasil, m_2325)

    df_marcos = pd.DataFrame(linhas)
    csv_path = os.path.join(OUT_DIR, "bloco3_marcos_institucionais_1989_2026.csv")
    df_marcos.to_csv(csv_path, index=False, encoding="utf-8")

    # Conferência de integridade: comparação FGV FBCF vs IBGE FBKF em 1996–2025
    comp_fbkf = df_brasil[(df_brasil["ano"] >= 1996) & (df_brasil["ano"] <= 2025)][
        ["ano", "taxa_investimento_ibge_pct", "fbcf_total_fgv_pct_pib"]
    ].dropna()
    max_diff_fbkf = float(
        (comp_fbkf["taxa_investimento_ibge_pct"] - comp_fbkf["fbcf_total_fgv_pct_pib"]).abs().max()
    )

    tempo_ms = (time.perf_counter() - t0) * 1000.0
    return {
        "tempo_ms": r_round(tempo_ms, 2),
        "n_marcos": int(len(df_marcos)),
        "cobertura_temporal": "1989–2026* (37 anos fechados + 2026* parcial)",
        "verificacao_emenda_fbkf_1996_2025_max_abs_diff_pp": r_round(max_diff_fbkf, 4),
        "marcos": linhas,
        "sensibilidade_2023_2025_fechado": sens_2325,
    }, df_marcos


# =============================================================================
# EXECUÇÃO PRINCIPAL
# =============================================================================
def main():
    t_total = time.perf_counter()
    print("=== ESTUDO 12: MATRIZ DE CORRELAÇÕES E MARCOS INSTITUCIONAIS (1989–2026*) ===")

    t_load = time.perf_counter()
    bases = carregar_bases()
    df_brasil = montar_painel_anual_brasil(bases)
    t_load_ms = (time.perf_counter() - t_load) * 1000.0
    print(f"[OK] Bases locais carregadas e consolidadas (1989–2026*): {len(df_brasil)} anos em {t_load_ms:.2f} ms")

    bloco1_res, df_b1 = rodar_bloco1(df_brasil)
    print(
        f"[OK] Bloco 1 concluído em {bloco1_res['tempo_ms']:.2f} ms | "
        f"45 pares (10x10) + 46 sensibilidade = {len(df_b1)} pares | "
        f"10x10: {bloco1_res['contagem_classificacao_10x10']}"
    )

    bloco2_res, df_b2 = rodar_bloco2(bases, bloco1_res)
    print(
        f"[OK] Bloco 2 concluído em {bloco2_res['tempo_ms']:.2f} ms | "
        f"{len(df_b2)} elos auditados | Distribuição: {bloco2_res['distribuicao_forca_tipo']}"
    )

    bloco3_res, df_b3 = rodar_bloco3(df_brasil)
    print(
        f"[OK] Bloco 3 concluído em {bloco3_res['tempo_ms']:.2f} ms | "
        f"{len(df_b3)} marcos institucionais (1989–2026*)"
    )

    total_ms = (time.perf_counter() - t_total) * 1000.0

    resultados = {
        "metadados": {
            "estudo": "12_correlacoes_estudos_e_responsabilidades_institucionais",
            "seed": SEED,
            "python_versao": sys.version.split()[0],
            "sistema_operacional": platform.platform(),
            "execucao_100pct_offline": True,
            "tempos_ms": {
                "carregamento_ms": r_round(t_load_ms, 2),
                "bloco1_matriz_correlacoes_ms": bloco1_res["tempo_ms"],
                "bloco2_12_elos_auditados_ms": bloco2_res["tempo_ms"],
                "bloco3_marcos_institucionais_ms": bloco3_res["tempo_ms"],
                "total_ms": r_round(total_ms, 2),
            },
            "arquivos_gerados": [
                "bloco1_matriz_correlacoes_empiricas_brasil.csv",
                "bloco2_elos_causais_entre_11_estudos.csv",
                "bloco3_marcos_institucionais_1989_2026.csv",
                "resultados_estudo12.json",
            ],
        },
        "bloco1_correlacoes_brasil": bloco1_res,
        "bloco2_rede_12_elos": bloco2_res,
        "bloco3_marcos_institucionais": bloco3_res,
    }

    json_path = os.path.join(OUT_DIR, "resultados_estudo12.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(resultados, f, ensure_ascii=False, indent=2)

    print(f"[OK] JSON consolidado salvo em: {json_path}")
    print(f"=== TEMPO TOTAL DE EXECUÇÃO: {total_ms:.2f} ms ===")

    # Impressão resumida para auditoria imediata no stdout
    print("\n--- RESUMO BLOCO 1: ELOS ROBUSTOS (10x10) ---")
    df_rob = df_b1[
        (df_b1["escopo_matriz"] == "principal_10x10")
        & (df_b1["classificacao"] == "Elo Robusto (Nível + Δ)")
    ]
    cols_show = ["var_a", "var_b", "n_nivel", "r_pearson_nivel", "p_pearson_nivel", "r_diff", "p_diff", "r_parcial_ctrl_ipca_us10y", "p_parcial_ctrl_ipca_us10y"]
    print(df_rob[cols_show].to_string(index=False))

    print("\n--- RESUMO BLOCO 1: TENDÊNCIA COMUM / CAUTELA (10x10) ---")
    df_caut = df_b1[
        (df_b1["escopo_matriz"] == "principal_10x10")
        & (df_b1["classificacao"] == "Tendência Comum / Cautela (só Nível)")
    ]
    print(df_caut[cols_show].to_string(index=False))

    print("\n--- RESUMO BLOCO 1: SEM RELAÇÃO LINEAR DIRETA (10x10) ---")
    df_ns = df_b1[
        (df_b1["escopo_matriz"] == "principal_10x10")
        & (df_b1["classificacao"] == "Sem Relação Linear Direta (ns)")
    ]
    print(df_ns[cols_show + ["sig_apenas_diff"]].to_string(index=False))

    print("\n--- REVALIDACOES OLS-HAC ANUAIS ---")
    print(json.dumps(bloco1_res["revalidacoes_ols_hac_anuais"], ensure_ascii=False, indent=2))

    print("\n--- RESUMO BLOCO 3: 8 MARCOS INSTITUCIONAIS (1989–2026*) ---")
    cols_b3 = [
        "periodo", "pib_real_media_pct", "ipca_media_pct", "selic_media_pct",
        "juro_real_expost_media_pct", "primario_bcb_media_pct_pib", "primario_rtn_media_pct_pib",
        "juros_nfsp_media_pct_pib", "dbgg_fim_bcb_pct_pib", "fbkf_media_pct_pib",
        "inv_publico_fgv_media_pct_pib", "desocupacao_media_pct"
    ]
    print(df_b3[cols_b3].to_string(index=False))


if __name__ == "__main__":
    main()
