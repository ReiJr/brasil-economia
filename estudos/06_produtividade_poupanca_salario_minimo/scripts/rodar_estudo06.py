#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Estudo 06 — Produtividade (Growth Accounting & Shift-Share), Poupança
(Pública vs. Privada & Granger) e Salário Mínimo (Econometria & 5 Regras 2027–2036).

Script 100% offline e reproduzível (SEED = 202506).
Lê exclusivamente os painéis auditados em `dados/processed/`:
  - painel_estudo06_produtividade_poupanca_11paises.csv
  - painel_estudo06_brasil_poupanca_sm_1995_2026.csv
  - painel_trabalho_estrutural_ibge.csv
  - painel_trimestral_expandido.csv
  - painel_mensal_bcb.csv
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

SEED = 202506
np.random.seed(SEED)

ROOT = Path(__file__).resolve().parents[3]
PROCESSED = ROOT / "dados" / "processed"
EST_DIR = Path(__file__).resolve().parents[1]
OUT_DIR = EST_DIR / "resultados"
OUT_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# UTILITÁRIOS ECONOMÉTRICOS (OLS HAC Newey-West, Granger Individual e Painel FE)
# =============================================================================
def ols_hac(y: np.ndarray, X: np.ndarray, max_lag: int = 2) -> dict[str, Any]:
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

    dof_scale = n / max(1, n - k)
    cov = dof_scale * (XtX_inv @ S @ XtX_inv)
    se = np.sqrt(np.maximum(np.diag(cov), 1e-18))
    tstat = beta / se
    pval = 2.0 * (1.0 - stats.t.cdf(np.abs(tstat), df=max(1, n - k)))
    ss_res = float(np.sum(resid ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else 0.0
    return {"beta": beta, "se": se, "t": tstat, "p": pval, "r2": r2, "n": n, "k": k}


def granger_single(df: pd.DataFrame, x_col: str, y_col: str, max_lag: int = 3) -> list[dict[str, Any]]:
    sub = df[["ano", x_col, y_col]].dropna().sort_values("ano").reset_index(drop=True)
    out = []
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
        df1, df2 = p, n - Xu.shape[1]
        if df2 <= 1 or rss_u <= 1e-15:
            continue
        f_stat = ((rss_r - rss_u) / df1) / (rss_u / df2)
        p_val = float(1.0 - stats.f.cdf(max(0.0, f_stat), df1, df2))
        out.append({
            "lags": p,
            "T_eff": int(n),
            "amostra": f"{int(sub['ano'].iloc[p])}–{int(sub['ano'].iloc[-1])}",
            "F_stat": round(float(f_stat), 3),
            "p_valor": round(p_val, 4),
            "soma_coefs_x": round(float(np.sum(bu[1 + p :])), 4),
            "sig_5pct": bool(p_val < 0.05),
            "sig_10pct": bool(p_val < 0.10),
        })
    return out


def granger_panel_fe(df: pd.DataFrame, x_col: str, y_col: str, max_lag: int = 3) -> list[dict[str, Any]]:
    """Teste F de Granger em painel com Efeitos Fixos de País (lags construídos por país)."""
    out = []
    for p in range(1, max_lag + 1):
        rows = []
        for iso, g in df.sort_values(["pais_iso3", "ano"]).groupby("pais_iso3"):
            gg = g[["ano", x_col, y_col]].copy().reset_index(drop=True)
            for l in range(1, p + 1):
                gg[f"y_l{l}"] = gg[y_col].shift(l)
                gg[f"x_l{l}"] = gg[x_col].shift(l)
            gg["pais_iso3"] = iso
            rows.append(gg)
        pan = pd.concat(rows, ignore_index=True).dropna()
        if len(pan) < 30:
            continue
        y = pan[y_col].values.astype(float)
        fe = pd.get_dummies(pan["pais_iso3"], drop_first=True, dtype=float).values
        Y_lags = pan[[f"y_l{l}" for l in range(1, p + 1)]].values.astype(float)
        X_lags = pan[[f"x_l{l}" for l in range(1, p + 1)]].values.astype(float)
        n = len(y)
        Xr = np.column_stack([np.ones(n), fe, Y_lags])
        Xu = np.column_stack([np.ones(n), fe, Y_lags, X_lags])
        br = np.linalg.lstsq(Xr, y, rcond=None)[0]
        bu = np.linalg.lstsq(Xu, y, rcond=None)[0]
        rss_r = float(np.sum((y - Xr @ br) ** 2))
        rss_u = float(np.sum((y - Xu @ bu) ** 2))
        df1, df2 = p, n - Xu.shape[1]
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


# =============================================================================
# MOTOR MACRO DUAL COMPARTILHADO (SFC vs. NK, 2027–2036, BASELINE FIM 2026)
# =============================================================================
SCHOOL_PARAMS = {
    "Modelo_A_SFC": {
        "phi_d": 0.03, "lambda_infra": 0.14, "k_mult": 1.45, "phi_prim": 0.05,
        "phi_pi": 0.45, "kappa_pi": 0.13, "eta_y_r": 0.16, "eta_r_fbkf": 0.18,
        "crowding_in": 0.45, "histerese": 0.14, "cred_scale": 0.80, "r_star_0": 5.6,
    },
    "Modelo_B_NK": {
        "phi_d": 0.16, "lambda_infra": 0.08, "k_mult": 0.80, "phi_prim": 0.38,
        "phi_pi": 1.65, "kappa_pi": 0.25, "eta_y_r": 0.30, "eta_r_fbkf": 0.32,
        "crowding_in": 0.16, "histerese": 0.04, "cred_scale": 2.15, "r_star_0": 6.0,
    },
}


def clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


def run_macro_2027_2036(cfg: dict[str, Any], school: str) -> dict[str, Any]:
    """
    Motor estrutural dual (SFC vs. NK) calibrado ao estado real de fim de 2026:
      DBGG = 83,70%, FBKF = 16,68%, Ind./VA = 13,81%, Juro Real = 9,18%,
      IPCA = 4,63%, Primário = -0,27%, GND 4 = 0,55%, Poupança Bruta = 14,65%,
      Poupança Pública = -8,96%, SM Real = R$ 1.648,45, Kaitz = 43,5%,
      Bloco Fiscal Indexado ao SM = 9,87% PIB (base direta 7,02% PIB => +0,0702% PIB por +1% SM).
    """
    P = SCHOOL_PARAMS[school]
    Y = 100.0
    Y_trend = 100.0
    d = 83.70
    r = 9.18
    pi = 4.63
    fbkf = 16.68
    ind = 13.81
    renda40 = 100.0
    gini = 50.30
    hiato = 0.0

    # Poupança inicial (IBGE 2072 / BCB 2026)
    poup_bruta = 14.65
    poup_pub = -8.96
    poup_priv = 23.61

    # Salário mínimo & bloco fiscal indexado (2026)
    sm_real = 1648.45
    prod_idx = 100.0
    rend_med_idx = 100.0
    kaitz = 43.50
    bloco_sm_pct = 9.87
    informal_delta = 0.0
    g_hist = [2.29, 2.01]  # g_{2025}, g_{2026}

    gnd4_prev = 0.55
    s_prev = -0.27
    desp_sm_extra_cum = 0.0

    traj = []
    for step in range(1, 11):
        ano = 2026 + step
        ramp3 = min(1.0, step / 3.0)
        ramp4 = min(1.0, step / 4.0)
        ramp5 = min(1.0, step / 5.0)

        # --- Parâmetros de cenário ---
        ptf_exog = cfg.get("ptf_pp", 0.0) * ramp4
        gnd4_target = cfg.get("gnd4_target", 0.55)
        spread_cut = cfg.get("spread_cut", 0.0) * ramp4  # negativo = queda de spread
        fiscal_effort = cfg.get("fiscal_effort_pp", 0.0) * ramp4
        consumo_shock = cfg.get("consumo_shock_pp", 0.0) * (1.0 if step <= 4 else max(0.0, 1.0 - (step - 4) * 0.25))
        reinvest_bonus = cfg.get("reinvest_bonus_pp", 0.0) * ramp3
        cred_flag = cfg.get("cred_strength", 0.0) * ramp3

        # --- Regra de Salário Mínimo (se ativa no Bloco 3) ---
        sm_mode = cfg.get("sm_mode", "nenhum")
        g_sm = 0.0
        vinc_frac = 1.0  # 1.0 = vinculação plena RGPS/BPC/Abono
        gnd4_bonus_sm = 0.0
        if sm_mode == "congelamento_0":
            g_sm = 0.0
        elif sm_mode == "formula_atual":
            g_sm = clamp(g_hist[-2], 0.6, 2.5)
        elif sm_mode == "agressivo_4pct":
            g_sm = 4.0
        elif sm_mode == "produtividade_vinc":
            g_prod_prev = max(0.0, g_hist[-1] - 0.55)  # PIB per capita / produtividade proxy
            g_sm = clamp(g_prod_prev, 0.0, 2.5)
        elif sm_mode == "produtividade_desvinc_parcial":
            g_prod_prev = max(0.0, g_hist[-1] - 0.55)
            g_sm = clamp(g_prod_prev, 0.0, 2.5)
            vinc_frac = 0.50  # piso RGPS/BPC = INPC + 50% do ganho real
        else:
            # Nos Blocos 1 e 2, SM acompanha regra neutra de produtividade implícita
            g_sm = 1.4

        # Efeito fiscal real da regra de SM vs. tendência base (~1,4% a.a.)
        # Base direta indexada = 7,02% PIB (65% de RGPS 8,15% + 100% BPC 1,02% + 100% Abono 0,70%)
        g_sm_benef = g_sm * vinc_frac
        if sm_mode != "nenhum":
            # Economia/pressão fiscal anual frente à fórmula atual de referência (~1,45% a.a. com 100% vinculação)
            d_bloco_sm = 0.0702 * (g_sm_benef - 1.45)
            desp_sm_extra_cum += d_bloco_sm
            bloco_sm_pct = clamp(bloco_sm_pct + d_bloco_sm - 0.02 * max(0.0, g_hist[-1] - 2.0), 7.5, 13.5)
            # Na Regra 4B (desvinculação parcial), 50% do espaço fiscal liberado vai para GND 4 / creches!
            if sm_mode == "produtividade_desvinc_parcial" and desp_sm_extra_cum < 0:
                gnd4_bonus_sm = min(0.45, 0.50 * abs(desp_sm_extra_cum))

        gnd4_t = clamp(0.55 + (gnd4_target - 0.55) * ramp3 + gnd4_bonus_sm, 0.40, 1.80)

        # --- Resultado Primário (% PIB) ---
        base_prim_drift = -0.30 - 0.02 * step
        custo_gnd4 = 0.85 * (gnd4_t - 0.55)
        y_ratio_pct = ((Y / Y_trend) - 1.0) * 100.0
        auto_rev = clamp(0.28 * y_ratio_pct * 0.25, -1.2, 1.8)
        s_t = clamp(base_prim_drift + fiscal_effort - custo_gnd4 - desp_sm_extra_cum + auto_rev, -4.5, 4.5)

        # --- Juro Real & Prêmio de Risco ---
        dd_from_26 = clamp(d - 83.70, -22.0, 42.0)
        eff_phi_d = P["phi_d"] * 0.65 if school == "Modelo_B_NK" else P["phi_d"]
        cred_r_cut = P["cred_scale"] * cred_flag
        prim_bonus = (0.55 if school == "Modelo_B_NK" else 0.18) * max(0.0, s_t + 0.27)
        ptf_bonus = (0.45 if school == "Modelo_B_NK" else 0.20) * ptf_exog
        spread_r_bonus = (0.14 if school == "Modelo_B_NK" else 0.06) * (-spread_cut)
        poup_r_bonus = (0.11 if school == "Modelo_B_NK" else 0.03) * max(0.0, poup_bruta - 14.65)
        r_star = clamp(
            P["r_star_0"] + eff_phi_d * dd_from_26 - cred_r_cut - prim_bonus - ptf_bonus - spread_r_bonus - poup_r_bonus,
            1.8, 12.0,
        )
        r_target = clamp(r_star + P["phi_pi"] * (pi - 3.0), 1.8, 13.5)
        r = clamp(0.45 * r + 0.55 * r_target, 1.8, 13.5)

        # --- Crescimento Potencial ---
        gnd4_pot = P["lambda_infra"] * (gnd4_t - 0.55) * 2.0
        spread_pot = (-spread_cut) * 0.045
        reinv_pot = reinvest_bonus * 0.12
        # Se SM cresce muito acima da produtividade (Kaitz alto), leve atrito alocativo no NK
        sm_gap_prod = max(0.0, g_sm - 1.8)
        sm_supply_drag = (0.12 if school == "Modelo_B_NK" else 0.02) * sm_gap_prod if sm_mode != "nenhum" else 0.0
        hist_drag = P["histerese"] * max(0.0, -hiato)
        g_pot = clamp(1.95 + ptf_exog + gnd4_pot + spread_pot + reinv_pot - sm_supply_drag - hist_drag, 0.5, 4.8)

        # --- Demanda / Hiato (IS) ---
        d_gnd4 = gnd4_t - gnd4_prev
        d_prim_nao_obra = (s_t - s_prev) + 0.85 * d_gnd4
        imp_fiscal = P["k_mult"] * (1.15 * d_gnd4 - 0.62 * d_prim_nao_obra)
        # Impulso de consumo popular do SM (MPC alta na base, maior no SFC)
        imp_sm_cons = (0.14 if school == "Modelo_A_SFC" else 0.05) * (g_sm - 1.45) if sm_mode != "nenhum" else 0.0
        # Choque exógeno de arrocho de consumo (Paradoxo da Parcimônia — Cenário P1)
        imp_cons = (0.78 if school == "Modelo_A_SFC" else 0.42) * consumo_shock

        hiato_novo = clamp(
            0.44 * hiato + imp_fiscal + imp_sm_cons + imp_cons - P["eta_y_r"] * (r - 6.0) * 0.34 + (-spread_cut) * 0.075 + reinvest_bonus * 0.18,
            -5.5, 5.5,
        )
        g = clamp(g_pot + 0.55 * (hiato_novo - hiato) + 0.15 * hiato_novo, -3.5, 6.0)
        hiato = hiato_novo

        # --- Inflação (Curva de Phillips + repasse salarial do SM em serviços) ---
        sm_pi_push = (0.16 if school == "Modelo_B_NK" else 0.09) * max(0.0, g_sm - 1.6) if sm_mode != "nenhum" else 0.0
        pi_target = clamp(3.1 + P["kappa_pi"] * hiato + sm_pi_push - 0.32 * ptf_exog + (0.08 * max(0.0, -s_t) if school == "Modelo_B_NK" else 0.0), 2.0, 9.5)
        pi = clamp(0.45 * pi + 0.55 * pi_target, 2.0, 9.5)

        # --- PIB e DBGG ---
        Y = Y * (1.0 + g / 100.0)
        Y_trend = Y_trend * 1.0195
        d_next = clamp(d * ((1.0 + r / 100.0) / (1.0 + g / 100.0)) - s_t + 0.25, 35.0, 210.0)
        juros_nom_pct = d * ((r + pi) / 100.0) * 0.72  # ~8,9% PIB em t=0 (d=83,7, r+pi=13,8)
        d = d_next

        # --- FBKF e Indústria ---
        fbkf_target = clamp(
            16.68 + (1.0 + P["crowding_in"]) * (gnd4_t - 0.55) - P["eta_r_fbkf"] * (r - 6.8) * 0.65
            + (-spread_cut) * 0.18 + 0.35 * ptf_exog + reinvest_bonus * 0.85
            + (0.28 * consumo_shock if school == "Modelo_A_SFC" else -0.08 * consumo_shock),
            12.0, 25.5,
        )
        fbkf = 0.5 * fbkf + 0.5 * fbkf_target

        ind_target = clamp(
            13.81 + 0.35 * (gnd4_t - 0.55) + (-spread_cut) * 0.11 + 0.65 * ptf_exog + reinvest_bonus * 0.25 - 0.12 * max(0.0, r - 7.5),
            10.5, 19.5,
        )
        ind = 0.55 * ind + 0.45 * ind_target

        # --- Poupança Pública, Privada e Bruta Total (% PIB) ---
        # Poupança Pública = Resultado Nominal + GND 4 (identidade exata!)
        poup_pub_t = s_t - juros_nom_pct + gnd4_t
        # Paradoxo da Parcimônia: em P1, tentativa de poupar mais das famílias (-consumo_shock > 0)
        # eleva propensão a poupar ex-ante, mas no SFC a queda de lucros/renda compensa quase tudo!
        prop_poup_priv = (-consumo_shock) * (0.20 if school == "Modelo_A_SFC" else 0.55) + reinvest_bonus * 0.65
        # Espelho contábil: juros pagos ao setor privado inflam poupança financeira privada (fração ~0,62)
        poup_priv_t = clamp(18.0 + 0.62 * juros_nom_pct + prop_poup_priv + 0.18 * max(-3.0, g - 2.0), 14.0, 32.0)
        poup_bruta = clamp(poup_pub_t + poup_priv_t, 9.0, 28.0)
        poup_pub = poup_pub_t
        poup_priv = poup_priv_t

        # --- Mercado de Trabalho, Kaitz, Gini e Renda dos 40% Mais Pobres ---
        g_prod_now = g - 0.55
        prod_idx *= 1.0 + g_prod_now / 100.0
        sm_real *= 1.0 + g_sm / 100.0
        rend_med_idx *= 1.0 + (0.65 * g_prod_now + 0.22 * g_sm) / 100.0
        kaitz = 43.50 * ((sm_real / 1648.45) / (rend_med_idx / 100.0))

        # Efeito do SM sobre Gini e informalidade (calibrado a Engbom & Moser 2022 + risco Kaitz em microempresas)
        d_gini = -0.06 * (g_sm - 1.0) - 0.04 * max(0.0, g - 2.0) + (0.08 if consumo_shock < -0.5 else 0.0)
        if sm_mode == "produtividade_desvinc_parcial":
            # Menor ganho nos benefícios compensado parcialmente por investimento em creches/serviços
            d_gini += 0.025
        gini = clamp(gini + d_gini, 42.0, 56.0)

        if sm_mode != "nenhum":
            # Se SM sobe muito acima da produtividade (Kaitz > 46%), estimula informalidade/conta própria
            informal_delta += (0.28 if school == "Modelo_B_NK" else 0.12) * max(0.0, g_sm - max(0.5, g_prod_now)) - 0.10 * max(0.0, g - 2.2)

        # Renda dos 40% mais pobres
        sm_r40_gain = (0.34 * g_sm + 0.16 * g_sm_benef) - 0.72 if sm_mode != "nenhum" else 0.0
        creche_r40_gain = 0.35 * gnd4_bonus_sm
        arrocho_r40 = 0.95 * consumo_shock
        var_r40 = 0.88 * g + sm_r40_gain + creche_r40_gain + arrocho_r40 + 0.25 * max(0.0, gnd4_t - 0.55) - 0.26 * max(0.0, pi - 4.5)
        renda40 *= 1.0 + var_r40 / 100.0

        gnd4_prev = gnd4_t
        s_prev = s_t
        g_hist.append(g)

        traj.append({
            "ano": ano, "Y": round(Y, 2), "g": round(g, 2), "dbgg": round(d, 2),
            "r": round(r, 2), "pi": round(pi, 2), "primario": round(s_t, 2),
            "fbkf": round(fbkf, 2), "ind": round(ind, 2), "gnd4": round(gnd4_t, 2),
            "poup_bruta": round(poup_bruta, 2), "poup_pub": round(poup_pub, 2), "poup_priv": round(poup_priv, 2),
            "sm_real": round(sm_real, 2), "kaitz": round(kaitz, 2), "bloco_sm_pct": round(bloco_sm_pct, 2),
            "gini": round(gini, 2), "informal_delta_pp": round(informal_delta, 2), "renda40": round(renda40, 2),
        })

    return {"final": traj[-1], "traj": traj}


# =============================================================================
# BLOCO 1 — PRODUTIVIDADE: GROWTH ACCOUNTING, SHIFT-SHARE E 4 MOTORES
# =============================================================================
def run_bloco1(df11: pd.DataFrame) -> dict[str, Any]:
    # 1.1 Growth Accounting 1991–2023 + eficiência P&D -> Patentes
    ga_rows = []
    for iso, g in df11.groupby("pais_iso3"):
        g91 = g[(g["ano"] >= 1991) & (g["ano"] <= 2023)].sort_values("ano")
        pd_valid = g["wdi_gasto_pd_pct_pib"].dropna()
        pat_valid = g["patentes_por_milhao_hab"].dropna()
        pd_ult = float(pd_valid.iloc[-1]) if len(pd_valid) else np.nan
        pat_ult = float(pat_valid.iloc[-1]) if len(pat_valid) else np.nan
        pat_per_pd = pat_ult / pd_ult if (not np.isnan(pd_ult) and pd_ult > 0 and not np.isnan(pat_ult)) else np.nan
        tfp23 = g[g["ano"] == 2023]["pwt_rtfpna_base1990"].dropna()
        ga_rows.append({
            "pais_iso3": iso,
            "pais_nome": g["pais_nome"].iloc[0],
            "grupo": g["grupo"].iloc[0],
            "periodo": "1991–2023",
            "pib_log_aa_pct": round(float(g91["ga_dln_y_pct"].mean()), 2),
            "contrib_emprego_pp": round(float(g91["ga_contrib_emp_pct"].mean()), 2),
            "contrib_cap_humano_pp": round(float(g91["ga_contrib_hc_pct"].mean()), 2),
            "contrib_capital_pp": round(float(g91["ga_contrib_k_pct"].mean()), 2),
            "residuo_ptf_calc_pp": round(float(g91["ga_residuo_ptf_calc_pct"].mean()), 2),
            "ptf_oficial_pwt_aa_pct": round(float(g91["ga_dln_rtfpna_oficial_pct"].mean()), 2),
            "ptf_2023_base1990": round(float(tfp23.iloc[0]), 1) if len(tfp23) else None,
            "pd_pct_pib_ult": round(pd_ult, 2) if not np.isnan(pd_ult) else None,
            "patentes_por_milhao_ult": round(pat_ult, 1) if not np.isnan(pat_ult) else None,
            "patentes_por_1pct_pd": round(pat_per_pd, 1) if not np.isnan(pat_per_pd) else None,
        })

    # Adicionar subperíodo Brasil 2014–2023 explicitamente
    bra14 = df11[(df11["pais_iso3"] == "BRA") & (df11["ano"] >= 2014) & (df11["ano"] <= 2023)]
    ga_rows.append({
        "pais_iso3": "BRA_14_23",
        "pais_nome": "Brasil (Subperíodo 2014–2023)",
        "grupo": "Emergente_LatAm",
        "periodo": "2014–2023",
        "pib_log_aa_pct": round(float(bra14["ga_dln_y_pct"].mean()), 2),
        "contrib_emprego_pp": round(float(bra14["ga_contrib_emp_pct"].mean()), 2),
        "contrib_cap_humano_pp": round(float(bra14["ga_contrib_hc_pct"].mean()), 2),
        "contrib_capital_pp": round(float(bra14["ga_contrib_k_pct"].mean()), 2),
        "residuo_ptf_calc_pp": round(float(bra14["ga_residuo_ptf_calc_pct"].mean()), 2),
        "ptf_oficial_pwt_aa_pct": round(float(bra14["ga_dln_rtfpna_oficial_pct"].mean()), 2),
        "ptf_2023_base1990": 76.1,
        "pd_pct_pib_ult": 1.19,
        "patentes_por_milhao_ult": 27.1,
        "patentes_por_1pct_pd": round(27.1 / 1.19, 1),
    })

    df_ga = pd.DataFrame(ga_rows)
    df_ga.to_csv(OUT_DIR / "bloco1_growth_accounting_11paises.csv", index=False)

    # 1.2 Shift-Share Setorial (McMillan & Rodrik 2011) — 1991–2024 nos 11 países + subperíodos Brasil
    def compute_shift_share(g_country: pd.DataFrame, a0: int, a1: int, label_override: str | None = None) -> dict[str, Any] | None:
        req = [
            "wdi_produtividade_trabalho_ppc",
            "wdi_emp_agro_pct", "wdi_emp_ind_total_pct", "wdi_emp_servicos_pct",
            "prod_agro_usd_ppc", "prod_ind_total_usd_ppc", "prod_servicos_usd_ppc",
        ]
        sub = g_country[(g_country["ano"] >= a0) & (g_country["ano"] <= a1)][["ano", "pais_iso3", "pais_nome", "grupo"] + req].dropna().sort_values("ano")
        if len(sub) < 2:
            return None
        r0 = sub.iloc[0]
        r1 = sub.iloc[-1]
        yr0, yr1 = int(r0["ano"]), int(r1["ano"])
        n_yrs = yr1 - yr0

        # Normalizar participações de emprego para soma exata = 1
        th0 = np.array([r0["wdi_emp_agro_pct"], r0["wdi_emp_ind_total_pct"], r0["wdi_emp_servicos_pct"]], dtype=float)
        th1 = np.array([r1["wdi_emp_agro_pct"], r1["wdi_emp_ind_total_pct"], r1["wdi_emp_servicos_pct"]], dtype=float)
        th0 /= th0.sum()
        th1 /= th1.sum()

        y0 = np.array([r0["prod_agro_usd_ppc"], r0["prod_ind_total_usd_ppc"], r0["prod_servicos_usd_ppc"]], dtype=float)
        y1 = np.array([r1["prod_agro_usd_ppc"], r1["prod_ind_total_usd_ppc"], r1["prod_servicos_usd_ppc"]], dtype=float)

        Y0 = float(np.dot(th0, y0))
        Y1 = float(np.dot(th1, y1))
        dY = Y1 - Y0

        within_vec = th0 * (y1 - y0)
        between_vec = y1 * (th1 - th0)
        within_usd = float(within_vec.sum())
        between_usd = float(between_vec.sum())
        assert abs(dY - (within_usd + between_usd)) < 1e-4

        cagr_tot = ((Y1 / Y0) ** (1.0 / n_yrs) - 1.0) * 100.0
        within_pct_tot = 100.0 * within_usd / Y0
        between_pct_tot = 100.0 * between_usd / Y0
        # Decomposição proporcional da CAGR anualizada
        share_w = within_usd / dY if abs(dY) > 1e-6 else 0.0
        share_b = between_usd / dY if abs(dY) > 1e-6 else 0.0

        return {
            "pais_iso3": label_override or str(r0["pais_iso3"]),
            "pais_nome": str(r0["pais_nome"]) + (f" ({yr0}–{yr1})" if label_override else ""),
            "grupo": str(r0["grupo"]),
            "periodo": f"{yr0}–{yr1}",
            "prod_ini_usd": round(Y0, 0),
            "prod_fim_usd": round(Y1, 0),
            "cresc_total_pct": round(100.0 * dY / Y0, 2),
            "cagr_aa_pct": round(cagr_tot, 2),
            "within_total_pct": round(within_pct_tot, 2),
            "between_total_pct": round(between_pct_tot, 2),
            "within_aa_pp": round(cagr_tot * share_w, 2),
            "between_aa_pp": round(cagr_tot * share_b, 2),
            "pct_explicado_within": round(100.0 * share_w, 1),
            "pct_explicado_between": round(100.0 * share_b, 1),
            "within_agro_pct": round(100.0 * within_vec[0] / Y0, 2),
            "within_ind_pct": round(100.0 * within_vec[1] / Y0, 2),
            "within_serv_pct": round(100.0 * within_vec[2] / Y0, 2),
            "d_emp_agro_pp": round(100.0 * (th1[0] - th0[0]), 2),
            "d_emp_ind_pp": round(100.0 * (th1[1] - th0[1]), 2),
            "d_emp_serv_pp": round(100.0 * (th1[2] - th0[2]), 2),
        }

    ss_rows = []
    for iso, g in df11.groupby("pais_iso3"):
        r = compute_shift_share(g, 1991, 2024)
        if r:
            ss_rows.append(r)
    bra_g = df11[df11["pais_iso3"] == "BRA"]
    for lbl, a0, a1 in [("BRA_1991_2002", 1991, 2002), ("BRA_2003_2014", 2003, 2014), ("BRA_2015_2024", 2015, 2024)]:
        r = compute_shift_share(bra_g, a0, a1, label_override=lbl)
        if r:
            ss_rows.append(r)

    df_ss = pd.DataFrame(ss_rows).sort_values("cagr_aa_pct", ascending=False).reset_index(drop=True)
    df_ss.to_csv(OUT_DIR / "bloco1_shift_share_11paises.csv", index=False)

    # 1.3 Simulação 2027–2036 dos 4 Motores de Produtividade (SFC vs. NK)
    motores = [
        ("Base_Inercia", {}),
        ("Motor1_Reforma_Tributaria_Alocacao", {"ptf_pp": 0.35, "cred_strength": 0.25}),
        ("Motor2_Infraestrutura_GND4", {"gnd4_target": 1.25}),
        ("Motor3_Credito_Produtivo_Spread", {"spread_cut": -6.0, "ptf_pp": 0.15}),
        ("Motor4_Pacote_Completo_Salto_PTF", {"ptf_pp": 1.00, "gnd4_target": 1.25, "spread_cut": -6.0, "fiscal_effort_pp": 1.20, "cred_strength": 0.85}),
    ]
    sim_m_rows = []
    for school in ["Modelo_A_SFC", "Modelo_B_NK"]:
        base_res = run_macro_2027_2036({}, school)["final"]
        for m_name, m_cfg in motores:
            fin = run_macro_2027_2036(m_cfg, school)["final"]
            sim_m_rows.append({
                "modelo": school,
                "cenario": m_name,
                "Y_2036": fin["Y"],
                "dPIB_vs_base_pct": round((fin["Y"] / base_res["Y"] - 1.0) * 100.0, 2),
                "fbkf_2036_pct": fin["fbkf"],
                "ind_va_2036_pct": fin["ind"],
                "juro_real_2036_pct": fin["r"],
                "dbgg_2036_pct": fin["dbgg"],
                "dDBGG_vs_base_pp": round(fin["dbgg"] - base_res["dbgg"], 2),
                "renda40_2036_idx": fin["renda40"],
                "dRenda40_vs_base_pct": round((fin["renda40"] / base_res["renda40"] - 1.0) * 100.0, 2),
            })
    pd.DataFrame(sim_m_rows).to_csv(OUT_DIR / "bloco1_simulacao_4motores_2036.csv", index=False)

    return {
        "growth_accounting": ga_rows,
        "shift_share": df_ss.to_dict(orient="records"),
        "simulacao_4motores": sim_m_rows,
    }


# =============================================================================
# BLOCO 2 — POUPANÇA: DECOMPOSIÇÃO BRASIL, GRANGER 11 PAÍSES E SIMULAÇÃO
# =============================================================================
def run_bloco2(df11: pd.DataFrame, df_bra: pd.DataFrame) -> dict[str, Any]:
    # 2.1 Decomposição da Poupança no Brasil (2000–2026*)
    subperiodos = [
        ("2000–2002 (Pré-Superciclo)", 2000, 2002),
        ("2003–2010 (Superávit & Poupança Alta)", 2003, 2010),
        ("2011–2014 (Auge FBKF + Poupança Ext.)", 2011, 2014),
        ("2015–2019 (Crise & Despoupança Pública)", 2015, 2019),
        ("2020–2022 (Pandemia & Juro Real Neg.)", 2020, 2022),
        ("2023–2025 (Juros Altos & Espelho Privado)", 2023, 2025),
        ("2026* (4T Q3 / 12m out)", 2026, 2026),
    ]
    decomp_rows = []
    for lbl, a0, a1 in subperiodos:
        s = df_bra[(df_bra["ano"] >= a0) & (df_bra["ano"] <= a1)]
        def m(col: str) -> float | None:
            v = s[col].dropna()
            return round(float(v.mean()), 2) if len(v) else None
        decomp_rows.append({
            "periodo": lbl,
            "poupanca_bruta_ibge_pct": m("ibge2072_poupanca_bruta_pct_pib"),
            "poupanca_publica_gnd4_pct": m("poupanca_publica_est_gnd4_pct_pib"),
            "poupanca_privada_impl_pct": m("poupanca_privada_impl_gnd4_pct_pib"),
            "poupanca_externa_bcb_pct": m("poupanca_externa_bcb_pct_pib"),
            "fbc_ibge_pct": m("ibge2072_fbc_pct_pib"),
            "fbkf_ibge_pct": m("fbkf_ibge_1846_pct_pib"),
            "primario_bcb_pct": m("resultado_primario_conv_bcb_pct_pib"),
            "juros_nominais_bcb_pct": m("juros_nominais_bcb_pct_pib"),
            "nominal_bcb_pct": m("resultado_nominal_conv_bcb_pct_pib"),
        })
    pd.DataFrame(decomp_rows).to_csv(OUT_DIR / "bloco2_poupanca_brasil_decomposicao.csv", index=False)

    # 2.2 Testes de Causalidade de Granger (11 países, 1991–2025, em primeiras diferenças)
    p = df11[(df11["ano"] >= 1990) & (df11["ano"] <= 2025)].sort_values(["pais_iso3", "ano"]).copy()
    p["d_poup"] = p.groupby("pais_iso3")["wdi_poupanca_bruta_pct_pib"].diff()
    p["d_fbkf"] = p.groupby("pais_iso3")["wdi_fbkf_pct_pib"].diff()
    p["g_pib"] = p["ga_dln_y_pct"]  # crescimento log PIB real (1991–2023)

    pairs = [
        ("d_poup", "d_fbkf", "Solow (Poupança → FBKF)"),
        ("d_fbkf", "d_poup", "Keynes (FBKF → Poupança)"),
        ("d_poup", "g_pib", "Solow (Poupança → PIB)"),
        ("g_pib", "d_poup", "Keynes (PIB → Poupança)"),
    ]
    granger_rows = []
    # Painel Agrupado FE (11 países)
    for xc, yc, sentido in pairs:
        for r in granger_panel_fe(p, xc, yc, max_lag=3):
            granger_rows.append({"escopo": "Painel_11_Paises_FE", "sentido": sentido, "x": xc, "y": yc, **r})
    # País a país: Brasil, Coreia, China, Polônia (e todos os 11 para completude)
    for iso in ["BRA", "KOR", "CHN", "POL", "CHL", "MEX", "IND", "ZAF", "USA", "DEU", "JPN"]:
        sub_c = p[p["pais_iso3"] == iso]
        for xc, yc, sentido in pairs:
            for r in granger_single(sub_c, xc, yc, max_lag=3):
                granger_rows.append({"escopo": iso, "sentido": sentido, "x": xc, "y": yc, **r})
    pd.DataFrame(granger_rows).to_csv(OUT_DIR / "bloco2_granger_poupanca_11paises.csv", index=False)

    # 2.3 Simulação 2027–2036 (SFC vs. NK): Paradoxo da Parcimônia (P1) vs. Poupança Pública Virtuosa (P2)
    cenarios_p = [
        ("Base_Inercia", {}),
        ("P1_Poupanca_Forcada_Arrocho_Consumo", {"consumo_shock_pp": -2.0}),
        ("P2_Poupanca_Publica_Virtuosa_Reinvestimento", {"fiscal_effort_pp": 1.85, "cred_strength": 0.95, "spread_cut": -4.0, "reinvest_bonus_pp": 1.50, "ptf_pp": 0.30, "gnd4_target": 0.85}),
    ]
    sim_p_rows = []
    for school in ["Modelo_A_SFC", "Modelo_B_NK"]:
        base_f = run_macro_2027_2036({}, school)["final"]
        for c_name, c_cfg in cenarios_p:
            res = run_macro_2027_2036(c_cfg, school)
            fin = res["final"]
            yr3 = res["traj"][2]  # Ano 3 (2029) — mostra o paradoxo no curto prazo!
            sim_p_rows.append({
                "modelo": school,
                "cenario": c_name,
                "Y_2029_curto_prazo": yr3["Y"],
                "poup_bruta_2029_pct": yr3["poup_bruta"],
                "Y_2036": fin["Y"],
                "dPIB_2036_vs_base_pct": round((fin["Y"] / base_f["Y"] - 1.0) * 100.0, 2),
                "poup_bruta_2036_pct": fin["poup_bruta"],
                "poup_pub_2036_pct": fin["poup_pub"],
                "poup_priv_2036_pct": fin["poup_priv"],
                "fbkf_2036_pct": fin["fbkf"],
                "juro_real_2036_pct": fin["r"],
                "dbgg_2036_pct": fin["dbgg"],
                "dDBGG_2036_vs_base_pp": round(fin["dbgg"] - base_f["dbgg"], 2),
                "renda40_2036_idx": fin["renda40"],
                "dRenda40_2036_vs_base_pct": round((fin["renda40"] / base_f["renda40"] - 1.0) * 100.0, 2),
            })
    pd.DataFrame(sim_p_rows).to_csv(OUT_DIR / "bloco2_simulacao_poupanca_2036.csv", index=False)

    return {
        "decomposicao_brasil": decomp_rows,
        "granger_11paises": granger_rows,
        "simulacao_poupanca": sim_p_rows,
    }


# =============================================================================
# BLOCO 3 — SALÁRIO MÍNIMO: KAITZ, ECONOMETRIA BRASIL E 5 REGRAS (2027–2036)
# =============================================================================
def run_bloco3(df_bra: pd.DataFrame) -> dict[str, Any]:
    # 3.1 Evolução histórica limpa (1995–2026)
    cols_sm = [
        "ano", "sm_nominal_dez_brl", "sm_real_media_brl", "sm_real_var_anual_pct",
        "sm_real_indice_1995_100", "produtividade_indice_1995_100", "razao_sm_real_sobre_produtividade_idx95",
        "rendimento_real_habitual_ibge_brl", "indice_kaitz_real_pct", "gini_wdi",
        "taxa_desocupacao_pct", "privado_com_carteira_pct", "conta_propria_pct",
        "taxa_informalidade_oficial_ibge_pct", "rgps_pct_pib", "bpc_loas_pct_pib",
        "abono_seguro_pct_pib", "soma_beneficios_indexados_sm_pct_pib",
    ]
    df_bra[cols_sm].to_csv(OUT_DIR / "bloco3_sm_evolucao_1995_2026.csv", index=False)

    # 3.2 Testes Econométricos Transparentes (Anual 1996–2024 + Trimestral 2012Q2–2026Q3)
    df_anual = pd.read_csv(PROCESSED / "painel_anual_expandido.csv")[["ano", "pib_var_real_anual_pct"]]
    b = pd.merge(df_bra, df_anual, on="ano", how="left").sort_values("ano").reset_index(drop=True)
    b["dln_sm"] = 100.0 * np.log(b["sm_real_media_brl"]).diff()
    b["dln_rend"] = 100.0 * np.log(b["rendimento_real_habitual_ibge_brl"]).diff()
    b["d_desoc"] = b["taxa_desocupacao_pct"].diff()
    b["d_cp"] = b["conta_propria_pct"].diff()
    b["d_inf"] = b["taxa_informalidade_oficial_ibge_pct"].diff()
    b["d_bloco_sm_pct"] = b["soma_beneficios_indexados_sm_pct_pib"].diff()
    b["bloco_sm_real_bi"] = b["rgps_real_bi"] + b["bpc_loas_real_bi"] + b["abono_seguro_real_bi"]
    b["dln_bloco_sm_real"] = 100.0 * np.log(b["bloco_sm_real_bi"]).diff()
    # Gini: 1) apenas diferenças consecutivas reais observadas; 2) série interpolada internamente
    b["d_gini_obs"] = b["gini_wdi"].diff()
    b["d_gini_interp"] = b["gini_wdi"].interpolate(limit=2).diff()

    econ_rows = []
    # A) Regressões anuais (controlando por crescimento do PIB real)
    anual_specs = [
        ("Anual_Consec_Obs", "d_gini_obs", "Δ Gini (WDI, anos consecutivos)", 1996, 2024),
        ("Anual_Interp_Curta", "d_gini_interp", "Δ Gini (WDI, interp. máx 2a)", 1996, 2024),
        ("Anual_PNAD", "dln_rend", "Δln Rendimento Médio Real (%)", 2013, 2025),
        ("Anual_PNAD", "d_desoc", "Δ Taxa de Desocupação (p.p.)", 2013, 2025),
        ("Anual_PNAD", "d_cp", "Δ Conta Própria (p.p.)", 2013, 2025),
        ("Anual_RTN", "d_bloco_sm_pct", "Δ Bloco Fiscal SM (% PIB)", 2016, 2025),
        ("Anual_RTN", "dln_bloco_sm_real", "Δln Bloco Fiscal SM Real (%)", 2016, 2025),
    ]
    for freq, ycol, ylbl, a0, a1 in anual_specs:
        sub = b[(b["ano"] >= a0) & (b["ano"] <= a1)][["ano", "dln_sm", ycol, "pib_var_real_anual_pct"]].dropna()
        if len(sub) < 8:
            continue
        X = np.column_stack([np.ones(len(sub)), sub["dln_sm"].values, sub["pib_var_real_anual_pct"].values])
        res = ols_hac(sub[ycol].values, X, max_lag=1)
        econ_rows.append({
            "frequencia": freq,
            "variavel_dependente": ylbl,
            "regressor_sm": "Δln(SM Real) (+1%)",
            "amostra": f"{int(sub['ano'].min())}–{int(sub['ano'].max())}",
            "T_eff": int(res["n"]),
            "beta_sm": round(float(res["beta"][1]), 4),
            "se_hac": round(float(res["se"][1]), 4),
            "p_valor": round(float(res["p"][1]), 4),
            "sig_5pct": bool(res["p"][1] < 0.05),
            "sig_10pct": bool(res["p"][1] < 0.10),
            "r2": round(float(res["r2"]), 4),
        })

    # B) Regressões trimestrais (2012Q2–2026Q3, T=57) — muito mais poder estatístico!
    df_trab = pd.read_csv(PROCESSED / "painel_trabalho_estrutural_ibge.csv")
    df_tri = pd.read_csv(PROCESSED / "painel_trimestral_expandido.csv")[["trimestre", "pib_qoq_dessaz_pct", "pib_vol_dessaz_idx"]]
    df_m = pd.read_csv(PROCESSED / "painel_mensal_bcb.csv")
    df_m["tri"] = ((df_m["mes"] - 1) // 3) + 1
    df_m["trimestre"] = df_m["ano"].astype(str) + "Q" + df_m["tri"].astype(str)
    m_tri = df_m.groupby("trimestre", as_index=False).agg(
        sm_real_tri=("salario_minimo_real_brl", "mean"),
        rend_hab_tri=("rendimento_real_habitual_brl", "mean"),
    )
    qt = pd.merge(df_trab, df_tri, on="trimestre", how="left")
    qt = pd.merge(qt, m_tri, on="trimestre", how="left").sort_values(["ano", "tri"]).reset_index(drop=True)
    # Variação interanual (4 trimestres) elimina sazonalidade e captura o reajuste anual de janeiro do SM!
    qt["d4_ln_sm"] = 100.0 * (np.log(qt["sm_real_tri"]) - np.log(qt["sm_real_tri"].shift(4)))
    qt["d4_ln_pib"] = 100.0 * (np.log(qt["pib_vol_dessaz_idx"]) - np.log(qt["pib_vol_dessaz_idx"].shift(4)))
    qt["d4_ln_rend"] = 100.0 * (np.log(qt["rend_hab_tri"]) - np.log(qt["rend_hab_tri"].shift(4)))
    qt["d4_desoc"] = qt["taxa_desocupacao_tri_pct"] - qt["taxa_desocupacao_tri_pct"].shift(4)
    qt["d4_clt"] = qt["assalariados_formais_pct"] - qt["assalariados_formais_pct"].shift(4)
    qt["d4_cp"] = qt["conta_propria_pct"] - qt["conta_propria_pct"].shift(4)
    qt["d4_inf"] = qt["taxa_informalidade_oficial_ibge_pct"] - qt["taxa_informalidade_oficial_ibge_pct"].shift(4)

    tri_specs = [
        ("d4_ln_rend", "Δ4 ln Rendimento Real Habitual (%)"),
        ("d4_desoc", "Δ4 Taxa de Desocupação (p.p.)"),
        ("d4_clt", "Δ4 Assalariados Formais (p.p.)"),
        ("d4_cp", "Δ4 Conta Própria (p.p.)"),
        ("d4_inf", "Δ4 Informalidade Oficial IBGE (p.p.)"),
    ]
    for ycol, ylbl in tri_specs:
        sub = qt[["trimestre", "d4_ln_sm", ycol, "d4_ln_pib"]].dropna()
        if len(sub) < 15:
            continue
        X = np.column_stack([np.ones(len(sub)), sub["d4_ln_sm"].values, sub["d4_ln_pib"].values])
        res = ols_hac(sub[ycol].values, X, max_lag=4)
        econ_rows.append({
            "frequencia": "Trimestral_YoY_HAC",
            "variavel_dependente": ylbl,
            "regressor_sm": "Δ4 ln(SM Real) (+1%)",
            "amostra": f"{sub['trimestre'].iloc[0]}–{sub['trimestre'].iloc[-1]}",
            "T_eff": int(res["n"]),
            "beta_sm": round(float(res["beta"][1]), 4),
            "se_hac": round(float(res["se"][1]), 4),
            "p_valor": round(float(res["p"][1]), 4),
            "sig_5pct": bool(res["p"][1] < 0.05),
            "sig_10pct": bool(res["p"][1] < 0.10),
            "r2": round(float(res["r2"]), 4),
        })

    pd.DataFrame(econ_rows).to_csv(OUT_DIR / "bloco3_econometria_sm_brasil.csv", index=False)

    # 3.3 Simulação 2027–2036 (SFC vs. NK) das 5 Regras de Salário Mínimo
    regras = [
        ("Regra1_Congelamento_0pct_Real", {"sm_mode": "congelamento_0", "cred_strength": 0.35}),
        ("Regra2_Formula_Atual_PIB_t2", {"sm_mode": "formula_atual"}),
        ("Regra3_Agressiva_4pct_Real", {"sm_mode": "agressivo_4pct"}),
        ("Regra4A_Produtividade_Com_Vinculacao", {"sm_mode": "produtividade_vinc", "cred_strength": 0.25}),
        ("Regra4B_Produtividade_Desvinc_Parcial_GND4", {"sm_mode": "produtividade_desvinc_parcial", "cred_strength": 0.55, "ptf_pp": 0.15}),
    ]
    sim_sm_rows = []
    for school in ["Modelo_A_SFC", "Modelo_B_NK"]:
        # Referência = Regra 2 (Fórmula Atual vigente!)
        ref_r2 = run_macro_2027_2036({"sm_mode": "formula_atual"}, school)["final"]
        for r_name, r_cfg in regras:
            fin = run_macro_2027_2036(r_cfg, school)["final"]
            sim_sm_rows.append({
                "modelo": school,
                "regra": r_name,
                "sm_real_2036_brl": fin["sm_real"],
                "kaitz_2036_pct": fin["kaitz"],
                "bloco_fiscal_sm_2036_pct": fin["bloco_sm_pct"],
                "gnd4_2036_pct": fin["gnd4"],
                "Y_2036": fin["Y"],
                "dPIB_vs_regra2_pct": round((fin["Y"] / ref_r2["Y"] - 1.0) * 100.0, 2),
                "juro_real_2036_pct": fin["r"],
                "ipca_2036_pct": fin["pi"],
                "dbgg_2036_pct": fin["dbgg"],
                "dDBGG_vs_regra2_pp": round(fin["dbgg"] - ref_r2["dbgg"], 2),
                "gini_2036": fin["gini"],
                "dGini_vs_regra2_pp": round(fin["gini"] - ref_r2["gini"], 2),
                "dInformal_2036_pp": fin["informal_delta_pp"],
                "renda40_2036_idx": fin["renda40"],
                "dRenda40_vs_regra2_pct": round((fin["renda40"] / ref_r2["renda40"] - 1.0) * 100.0, 2),
            })
    pd.DataFrame(sim_sm_rows).to_csv(OUT_DIR / "bloco3_simulacao_5regras_sm_2036.csv", index=False)

    return {
        "econometria_sm": econ_rows,
        "simulacao_5regras": sim_sm_rows,
    }


def main() -> None:
    t0 = time.perf_counter()
    df11 = pd.read_csv(PROCESSED / "painel_estudo06_produtividade_poupanca_11paises.csv")
    df_bra = pd.read_csv(PROCESSED / "painel_estudo06_brasil_poupanca_sm_1995_2026.csv")

    b1 = run_bloco1(df11)
    b2 = run_bloco2(df11, df_bra)
    b3 = run_bloco3(df_bra)

    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    payload = {
        "metadados": {
            "estudo": "06_produtividade_poupanca_salario_minimo",
            "seed": SEED,
            "tempo_total_ms": round(elapsed_ms, 2),
        },
        "bloco1_produtividade": b1,
        "bloco2_poupanca": b2,
        "bloco3_salario_minimo": b3,
    }
    with open(OUT_DIR / "resultados_estudo06.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    print(f"=== ESTUDO 06 CONCLUIDO COM SUCESSO ({elapsed_ms:.1f} ms) ===")
    print("Arquivos salvos em:", OUT_DIR)


if __name__ == "__main__":
    main()
