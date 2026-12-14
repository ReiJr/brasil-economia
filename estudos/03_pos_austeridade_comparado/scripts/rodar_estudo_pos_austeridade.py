# -*- coding: utf-8 -*-
"""
Estudo 03 — O "Pós" da Austeridade: Estudo de Evento Internacional (14 Episódios, 1985–2025)
e Simulação ABM/HANK de 15 Anos (60 Trimestres) no Brasil
Agente 2 (Econometrista e Modelador)

Execução 100% offline e reproduzível (SEED = 202503) usando exclusivamente:
  - dados/processed/painel_austeridade_internacional.csv
  - dados/processed/painel_event_study_episodios.csv
  - dados/processed/resumo_episodios_austeridade.json
  - dados/processed/painel_anual_expandido.csv
  - dados/processed/painel_trimestral_expandido.csv

Respeita integralmente os alertas metodológicos do Agente 1 (01_curadoria.md):
  1. Resultados agregados apresentados COM e SEM Irlanda 2010–2014 (alerta_irl_pos2015 == 1);
  2. Separação explícita de 2019 (pré-COVID) vs. t0+10 nos episódios iniciados em 2010–2011;
  3. Série homogênea 1993–1998 de Governo Geral para a Suécia (sem cruzar quebra 1992->1993);
  4. Cruzamento explícito dos dois episódios do Brasil (1999–2002 e 2015–2019) com DBGG-BCB,
     Primário Consolidado BCB e Investimento Público GND 4 (RTN).
"""

from __future__ import annotations

import json
import math
import time
from pathlib import Path
from typing import Any, Dict, List, Tuple

import numpy as np
import pandas as pd
import torch
from scipy import stats


SEED = 202503
ROOT_DIR = Path(__file__).resolve().parents[3]
DATA_DIR = ROOT_DIR / "dados" / "processed"
STUDY_DIR = ROOT_DIR / "estudos" / "03_pos_austeridade_comparado"
OUT_DIR = STUDY_DIR / "resultados"
OUT_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# METADADOS DOS 14 EPISÓDIOS (REGIME MONETÁRIO/CAMBIAL E CLASSIFICAÇÃO)
# =============================================================================
EPISODE_META: Dict[str, Dict[str, Any]] = {
    "SWE_1993_1998": {"regime": "Moeda_Propria", "regime_detalhe": "Flutuante (pós-1992)", "escola_ref": "Ortodoxa"},
    "CAN_1994_1999": {"regime": "Moeda_Propria", "regime_detalhe": "Flutuante", "escola_ref": "Ortodoxa"},
    "IRL_1987_1990": {"regime": "Moeda_Propria", "regime_detalhe": "SME c/ desval. 1986", "escola_ref": "Ortodoxa"},
    "IRL_2010_2014": {"regime": "Euro_CambioFixo", "regime_detalhe": "Zona do Euro (alerta 2015+)", "escola_ref": "Mista (alerta)"},
    "LVA_2009_2012": {"regime": "Euro_CambioFixo", "regime_detalhe": "Câmbio fixo → Euro", "escola_ref": "Ortodoxa/Báltico"},
    "EST_2009_2011": {"regime": "Euro_CambioFixo", "regime_detalhe": "Currency board → Euro", "escola_ref": "Ortodoxa/Báltico"},
    "PRT_2011_2014": {"regime": "Euro_CambioFixo", "regime_detalhe": "Zona do Euro", "escola_ref": "Mista"},
    "GRC_2010_2018": {"regime": "Euro_CambioFixo", "regime_detalhe": "Zona do Euro", "escola_ref": "Heterodoxa"},
    "ITA_2011_2019": {"regime": "Euro_CambioFixo", "regime_detalhe": "Zona do Euro", "escola_ref": "Heterodoxa"},
    "GBR_2010_2016": {"regime": "Moeda_Propria", "regime_detalhe": "Flutuante + QE", "escola_ref": "Debate"},
    "ARG_1998_2001": {"regime": "Euro_CambioFixo", "regime_detalhe": "Conversibilidade USD (fixo)", "escola_ref": "Heterodoxa"},
    "ARG_2018_2019": {"regime": "Moeda_Propria", "regime_detalhe": "Flutuante/Crise FMI", "escola_ref": "Heterodoxa"},
    "BRA_1999_2002": {"regime": "Moeda_Propria", "regime_detalhe": "Flutuante (Tripé 1999)", "escola_ref": "Ortodoxa mod."},
    "BRA_2015_2019": {"regime": "Moeda_Propria", "regime_detalhe": "Flutuante (Teto 2016)", "escola_ref": "Debate BR"},
}


# =============================================================================
# PARTE 1 — ESTUDO DE EVENTO INTERNACIONAL (14 EPISÓDIOS, tau = -3..+10)
# =============================================================================
def _val_at_tau(sub: pd.DataFrame, tau: int, col: str) -> float | None:
    s = sub.loc[sub["tau"] == tau, col].dropna()
    return round(float(s.iloc[0]), 2) if len(s) > 0 else None


def _val_at_year(sub: pd.DataFrame, year: int, col: str) -> float | None:
    s = sub.loc[sub["ano"] == year, col].dropna()
    return round(float(s.iloc[0]), 2) if len(s) > 0 else None


def _mean_range(sub: pd.DataFrame, t_min: int, t_max: int, col: str, max_year: int | None = None) -> float | None:
    w = sub[(sub["tau"] >= t_min) & (sub["tau"] <= t_max)]
    if max_year is not None:
        w = w[w["ano"] <= max_year]
    vals = w[col].dropna()
    return round(float(vals.mean()), 2) if len(vals) > 0 else None


def run_part1_event_study() -> Dict[str, Any]:
    df_intl = pd.read_csv(DATA_DIR / "painel_austeridade_internacional.csv")
    df_ev = pd.read_csv(DATA_DIR / "painel_event_study_episodios.csv")
    df_br = pd.read_csv(DATA_DIR / "painel_anual_expandido.csv")

    # Enriquecer event study com colunas adicionais de painel_austeridade_internacional.csv
    extra_cols = [
        "pais_iso3", "ano", "industria_transf_pct_pib", "juro_soberano_10y_real_pct",
        "juro_real_wdi_pct", "consumo_governo_pct_pib", "inflacao_cpi_wdi_pct",
        "resultado_nominal_imf_pct_pib", "juros_divida_imf_pct_pib",
    ]
    ev = df_ev.merge(df_intl[extra_cols], on=["pais_iso3", "ano"], how="left")
    ev["regime"] = ev["episodio_id"].map(lambda x: EPISODE_META[x]["regime"])

    # 1. Tabela Master dos 14 episódios
    master_rows = []
    for ep_id, meta in EPISODE_META.items():
        sub = ev[ev["episodio_id"] == ep_id].sort_values("tau").reset_index(drop=True)
        iso = str(sub["pais_iso3"].iloc[0])
        nome = str(sub["pais_nome"].iloc[0])
        t0 = int(sub["t0"].iloc[0])
        tf = int(sub["tf"].iloc[0])
        max_tau = int(sub["tau"].max())
        has_covid_at_end = (t0 + 10 >= 2020) and (t0 <= 2012)  # episódios 2010-2011 onde t0+9/10 cai em 2020-21

        # PIB real: Durante (tau 0..3) vs. Pós (tau 4..10) e Pós Pré-COVID (até 2019)
        g_dur = _mean_range(sub, 0, 3, "pib_var_real_pct")
        g_pos = _mean_range(sub, 4, 10, "pib_var_real_pct")
        g_pos_precovid = _mean_range(sub, 4, 10, "pib_var_real_pct", max_year=2019) if has_covid_at_end else g_pos

        # PIB per capita (t0-1 = 100) em t+3, t+5, t+8, t+10 (ou último disponível) e 2019 pré-COVID
        y_t3 = _val_at_tau(sub, 3, "pib_pc_base_t0m1_100")
        y_t5 = _val_at_tau(sub, 5, "pib_pc_base_t0m1_100")
        y_t8 = _val_at_tau(sub, 8, "pib_pc_base_t0m1_100")
        y_t10 = _val_at_tau(sub, 10, "pib_pc_base_t0m1_100")
        y_last = round(float(sub["pib_pc_base_t0m1_100"].dropna().iloc[-1]), 2)
        y_2019 = _val_at_year(sub, 2019, "pib_pc_base_t0m1_100") if has_covid_at_end else (y_t10 if y_t10 is not None else y_last)

        # Anos até recuperar pico pré-ajuste (primeiro tau APÓS o vale onde pib_pc >= 100.0)
        sub_pos = sub[sub["tau"] >= 0].reset_index(drop=True)
        below_mask = sub_pos["pib_pc_base_t0m1_100"] < 99.95
        if not below_mask.any():
            anos_recup = 0
        else:
            idx_min = int(sub_pos["pib_pc_base_t0m1_100"].idxmin())
            tau_min = int(sub_pos.loc[idx_min, "tau"])
            rec_rows = sub_pos[(sub_pos["tau"] > tau_min) & (sub_pos["pib_pc_base_t0m1_100"] >= 100.0)]
            if len(rec_rows) > 0:
                anos_recup = int(rec_rows["tau"].iloc[0])
            else:
                anos_recup = None  # Não recuperou na janela até t+10!

        # Dívida Pública/PIB (IMF): t0-1 (ou primeiro disponível >= t0-1 para SWE 1993 / BRA 2000), pico, t+5, 2019, t+10/último
        d_pre = _val_at_tau(sub, -1, "divida_bruta_pct_pib")
        d_pre_note = "t0-1"
        if d_pre is None:
            s_d = sub[sub["tau"] >= 0][["tau", "divida_bruta_pct_pib"]].dropna()
            if len(s_d) > 0:
                d_pre = round(float(s_d["divida_bruta_pct_pib"].iloc[0]), 2)
                d_pre_note = f"t+{int(s_d['tau'].iloc[0])}"
        d_pico = round(float(sub[sub["tau"] >= 0]["divida_bruta_pct_pib"].max()), 2) if sub[sub["tau"] >= 0]["divida_bruta_pct_pib"].notna().any() else None
        d_t5 = _val_at_tau(sub, 5, "divida_bruta_pct_pib")
        d_t10 = _val_at_tau(sub, 10, "divida_bruta_pct_pib")
        d_last = round(float(sub["divida_bruta_pct_pib"].dropna().iloc[-1]), 2) if sub["divida_bruta_pct_pib"].notna().any() else None
        d_end = d_t10 if d_t10 is not None else d_last
        d_2019 = _val_at_year(sub, 2019, "divida_bruta_pct_pib") if has_covid_at_end else d_end
        dd_10 = round(d_end - d_pre, 2) if (d_end is not None and d_pre is not None) else None
        dd_precovid = round(d_2019 - d_pre, 2) if (d_2019 is not None and d_pre is not None) else None

        # FBKF (% PIB), Indústria (% PIB), Exportações (% PIB)
        fbkf_pre = _val_at_tau(sub, -1, "fbkf_pct_pib")
        fbkf_dur = _mean_range(sub, 0, 3, "fbkf_pct_pib")
        fbkf_pos = _mean_range(sub, 4, 10, "fbkf_pct_pib")
        fbkf_pos_pc = _mean_range(sub, 4, 10, "fbkf_pct_pib", max_year=2019) if has_covid_at_end else fbkf_pos
        d_fbkf_pos = round(fbkf_pos_pc - fbkf_pre, 2) if (fbkf_pos_pc is not None and fbkf_pre is not None) else None

        ind_pre = _val_at_tau(sub, -1, "industria_transf_pct_pib")
        ind_dur = _mean_range(sub, 0, 3, "industria_transf_pct_pib")
        ind_pos = _mean_range(sub, 4, 10, "industria_transf_pct_pib")
        ind_pos_pc = _mean_range(sub, 4, 10, "industria_transf_pct_pib", max_year=2019) if has_covid_at_end else ind_pos
        d_ind_pos = round(ind_pos_pc - ind_pre, 2) if (ind_pos_pc is not None and ind_pre is not None) else None

        exp_pre = _val_at_tau(sub, -1, "exportacoes_pct_pib")
        exp_dur = _mean_range(sub, 0, 3, "exportacoes_pct_pib")
        exp_pos = _mean_range(sub, 4, 10, "exportacoes_pct_pib")
        exp_pos_pc = _mean_range(sub, 4, 10, "exportacoes_pct_pib", max_year=2019) if has_covid_at_end else exp_pos
        d_exp_pos = round(exp_pos_pc - exp_pre, 2) if (exp_pos_pc is not None and exp_pre is not None) else None

        # PTF (PWT 11.0, t0-1 = 100)
        tfp_t5 = _val_at_tau(sub, 5, "pwt_tfp_base_t0m1_100")
        tfp_t8 = _val_at_tau(sub, 8, "pwt_tfp_base_t0m1_100")
        tfp_t10 = _val_at_tau(sub, 10, "pwt_tfp_base_t0m1_100")
        tfp_end_s = sub["pwt_tfp_base_t0m1_100"].dropna()
        tfp_end = round(float(tfp_end_s.iloc[-1]), 2) if len(tfp_end_s) > 0 else None
        tfp_2019 = _val_at_year(sub, 2019, "pwt_tfp_base_t0m1_100") if has_covid_at_end else (tfp_t10 if tfp_t10 is not None else tfp_end)

        # Desemprego, Juro 10Y real, REER (t0-1 = 100; <100 = depreciação real!), Gini
        u_pre = _val_at_tau(sub, -1, "desemprego_pct")
        u_pico = round(float(sub[sub["tau"] >= 0]["desemprego_pct"].max()), 2)
        u_t5 = _val_at_tau(sub, 5, "desemprego_pct")
        u_end = _val_at_tau(sub, 10, "desemprego_pct") or round(float(sub["desemprego_pct"].dropna().iloc[-1]), 2)

        r10_pre = _val_at_tau(sub, -1, "juro_soberano_10y_real_pct")
        r10_t5 = _val_at_tau(sub, 5, "juro_soberano_10y_real_pct")
        r10_end = _val_at_tau(sub, 10, "juro_soberano_10y_real_pct")

        reer_t2 = _val_at_tau(sub, 2, "reer_base_t0m1_100")
        reer_t5 = _val_at_tau(sub, 5, "reer_base_t0m1_100")
        reer_min_dur = round(float(sub[(sub["tau"] >= 0) & (sub["tau"] <= 3)]["reer_base_t0m1_100"].min()), 2) if sub[(sub["tau"] >= 0) & (sub["tau"] <= 3)]["reer_base_t0m1_100"].notna().any() else None

        gini_pre_s = sub[(sub["tau"] >= -3) & (sub["tau"] <= -1)]["gini_idx"].dropna()
        gini_pre = round(float(gini_pre_s.iloc[-1]), 2) if len(gini_pre_s) > 0 else None
        gini_pos = _mean_range(sub, 5, 10, "gini_idx")
        d_gini = round(gini_pos - gini_pre, 2) if (gini_pos is not None and gini_pre is not None) else None

        # Composição fiscal (respeitando alerta #2: Suécia usa 1993->1998 homogêneo de Governo Geral!)
        if ep_id == "SWE_1993_1998":
            t_fisc_start = 1993
        else:
            t_fisc_start = t0 - 1
        t_fisc_end = min(tf, 2024)
        pe_0 = _val_at_year(sub, t_fisc_start, "despesa_primaria_pct_pib")
        pe_1 = _val_at_year(sub, t_fisc_end, "despesa_primaria_pct_pib")
        rv_0 = _val_at_year(sub, t_fisc_start, "receita_geral_pct_pib")
        rv_1 = _val_at_year(sub, t_fisc_end, "receita_geral_pct_pib")
        d_prim_exp = round(pe_1 - pe_0, 2) if (pe_0 is not None and pe_1 is not None) else None
        d_rev = round(rv_1 - rv_0, 2) if (rv_0 is not None and rv_1 is not None) else None
        if d_prim_exp is not None and d_rev is not None:
            corte_gasto = max(0.0, -d_prim_exp)
            alta_rec = max(0.0, d_rev)
            if corte_gasto > alta_rec + 0.5:
                tipo_ajuste = "Baseado em Gasto"
            elif alta_rec > corte_gasto + 0.5:
                tipo_ajuste = "Baseado em Receita"
            else:
                tipo_ajuste = "Misto / Incompleto"
        else:
            tipo_ajuste = "Sem dado completo"

        master_rows.append({
            "episodio_id": ep_id,
            "pais_iso3": iso,
            "pais_nome": nome,
            "t0": t0,
            "tf": tf,
            "regime": meta["regime"],
            "regime_detalhe": meta["regime_detalhe"],
            "alerta_irl_pos2015": 1 if ep_id == "IRL_2010_2014" else 0,
            "alerta_covid_t10": int(has_covid_at_end),
            "pib_med_durante_0_3": g_dur,
            "pib_med_pos_4_10": g_pos,
            "pib_med_pos_precovid": g_pos_precovid,
            "pib_pc_t3": y_t3,
            "pib_pc_t5": y_t5,
            "pib_pc_t8": y_t8,
            "pib_pc_2019_precovid": y_2019,
            "pib_pc_t10_ou_ult": y_t10 if y_t10 is not None else y_last,
            "anos_ate_recuperar_pico": anos_recup,
            "divida_pre": d_pre,
            "divida_pre_ref": d_pre_note,
            "divida_pico": d_pico,
            "divida_t5": d_t5,
            "divida_2019_precovid": d_2019,
            "divida_t10_ou_ult": d_end,
            "d_divida_t10_pp": dd_10,
            "d_divida_precovid_pp": dd_precovid,
            "fbkf_pre": fbkf_pre,
            "fbkf_dur": fbkf_dur,
            "fbkf_pos": fbkf_pos,
            "d_fbkf_pos_precovid_pp": d_fbkf_pos,
            "ind_pre": ind_pre,
            "ind_dur": ind_dur,
            "ind_pos": ind_pos,
            "d_ind_pos_precovid_pp": d_ind_pos,
            "exp_pre": exp_pre,
            "exp_dur": exp_dur,
            "exp_pos": exp_pos,
            "d_exp_pos_precovid_pp": d_exp_pos,
            "tfp_t5": tfp_t5,
            "tfp_t8": tfp_t8,
            "tfp_2019_precovid": tfp_2019,
            "tfp_t10_ou_ult": tfp_t10 if tfp_t10 is not None else tfp_end,
            "desemp_pre": u_pre,
            "desemp_pico": u_pico,
            "desemp_t5": u_t5,
            "desemp_t10_ou_ult": u_end,
            "juro10y_real_pre": r10_pre,
            "juro10y_real_t5": r10_t5,
            "juro10y_real_t10": r10_end,
            "reer_min_dur_0_3": reer_min_dur,
            "reer_t2": reer_t2,
            "reer_t5": reer_t5,
            "gini_pre": gini_pre,
            "gini_pos_5_10": gini_pos,
            "d_gini_pp": d_gini,
            "d_desp_prim_ajuste_pp": d_prim_exp,
            "d_receita_ajuste_pp": d_rev,
            "tipo_ajuste": tipo_ajuste,
        })

    df_master = pd.DataFrame(master_rows)
    df_master.to_csv(OUT_DIR / "parte1_tabela_master_14_episodios.csv", index=False)

    # 2. Séries agregadas em tempo de evento tau = -3..+10 (COM vs SEM Irlanda 2010 pós-2015, e por Regime!)
    tau_agg_rows = []
    ev_no_irl = ev[ev["episodio_id"] != "IRL_2010_2014"]
    groups = [
        ("Todos_14_com_IRL2010", ev),
        ("Validos_13_sem_IRL2010", ev_no_irl),
        ("Moeda_Propria_7", ev_no_irl[ev_no_irl["regime"] == "Moeda_Propria"]),
        ("Euro_CambioFixo_6_sem_IRL2010", ev_no_irl[ev_no_irl["regime"] == "Euro_CambioFixo"]),
    ]
    for grp_name, gdf in groups:
        for tau in range(-3, 11):
            w = gdf[gdf["tau"] == tau]
            tau_agg_rows.append({
                "grupo": grp_name,
                "tau": tau,
                "n_episodios": int(len(w)),
                "pib_pc_mediana": round(float(w["pib_pc_base_t0m1_100"].median()), 2),
                "pib_pc_media": round(float(w["pib_pc_base_t0m1_100"].mean()), 2),
                "tfp_mediana": round(float(w["pwt_tfp_base_t0m1_100"].median()), 2) if w["pwt_tfp_base_t0m1_100"].notna().any() else None,
                "divida_mediana": round(float(w["divida_bruta_pct_pib"].median()), 2) if w["divida_bruta_pct_pib"].notna().any() else None,
                "fbkf_mediana": round(float(w["fbkf_pct_pib"].median()), 2) if w["fbkf_pct_pib"].notna().any() else None,
                "ind_mediana": round(float(w["industria_transf_pct_pib"].median()), 2) if w["industria_transf_pct_pib"].notna().any() else None,
                "exp_mediana": round(float(w["exportacoes_pct_pib"].median()), 2) if w["exportacoes_pct_pib"].notna().any() else None,
                "desemp_mediana": round(float(w["desemprego_pct"].median()), 2) if w["desemprego_pct"].notna().any() else None,
            })
    pd.DataFrame(tau_agg_rows).to_csv(OUT_DIR / "parte1_event_study_agregado_tau.csv", index=False)

    # 3. Tipologia Empírica e Testes Estatísticos (13 episódios excluindo IRL_2010_2014 + checagem com 14)
    m13 = df_master[df_master["alerta_irl_pos2015"] == 0].copy()
    m13_mp = m13[m13["regime"] == "Moeda_Propria"]
    m13_fx = m13[m13["regime"] == "Euro_CambioFixo"]

    # Fator 1: Comparação Moeda Própria vs. Euro/Câmbio Fixo (Mann-Whitney U não-paramétrico)
    f1_rows = []
    for col, lbl in [
        ("pib_med_durante_0_3", "PIB real médio Durante (tau 0..3, % a.a.)"),
        ("pib_med_pos_precovid", "PIB real médio Pós pré-COVID (tau 4..10, % a.a.)"),
        ("pib_pc_2019_precovid", "PIB pc Real em t+10/2019 pré-COVID (t0-1=100)"),
        ("pib_pc_t10_ou_ult", "PIB pc Real em t+10/último (t0-1=100)"),
        ("d_divida_precovid_pp", "Δ Dívida/PIB pré-COVID (p.p.)"),
        ("d_divida_t10_pp", "Δ Dívida/PIB em t+10/último (p.p.)"),
        ("d_fbkf_pos_precovid_pp", "Δ FBKF/PIB Pós vs. pré (p.p.)"),
        ("d_ind_pos_precovid_pp", "Δ Indústria/PIB Pós vs. pré (p.p.)"),
        ("d_exp_pos_precovid_pp", "Δ Exportações/PIB Pós vs. pré (p.p.)"),
        ("tfp_2019_precovid", "PTF (PWT 11.0) em t+10/2019 pré-COVID (t0-1=100)"),
    ]:
        v_mp = m13_mp[col].dropna().values
        v_fx = m13_fx[col].dropna().values
        u_stat, p_mw = stats.mannwhitneyu(v_mp, v_fx, alternative="two-sided") if (len(v_mp) >= 2 and len(v_fx) >= 2) else (np.nan, np.nan)
        f1_rows.append({
            "indicador": lbl,
            "n_moeda_propria": int(len(v_mp)),
            "mediana_moeda_propria": round(float(np.median(v_mp)), 2),
            "media_moeda_propria": round(float(np.mean(v_mp)), 2),
            "n_euro_fixo": int(len(v_fx)),
            "mediana_euro_fixo": round(float(np.median(v_fx)), 2),
            "media_euro_fixo": round(float(np.mean(v_fx)), 2),
            "diff_medianas_mp_menos_fx": round(float(np.median(v_mp) - np.median(v_fx)), 2),
            "mann_whitney_p": round(float(p_mw), 4) if not np.isnan(p_mw) else None,
        })
    pd.DataFrame(f1_rows).to_csv(OUT_DIR / "parte1_tipologia_fator1_regime.csv", index=False)

    # Fator 2: Canal Exportador & Correlações Cross-Section (n=13 sem IRL2010)
    corr_cs_rows = []
    for x_col, y_col, lbl in [
        ("d_exp_pos_precovid_pp", "pib_med_pos_precovid", "Δ Exportações (% PIB) vs. Crescimento Pós pré-COVID"),
        ("d_exp_pos_precovid_pp", "pib_pc_2019_precovid", "Δ Exportações (% PIB) vs. PIB pc em t+10/2019"),
        ("reer_min_dur_0_3", "d_exp_pos_precovid_pp", "REER mínimo Durante (<100 = desval.) vs. Δ Exportações"),
        ("d_desp_prim_ajuste_pp", "d_divida_precovid_pp", "Δ Despesa Primária no ajuste vs. Δ Dívida/PIB pré-COVID"),
        ("d_desp_prim_ajuste_pp", "pib_pc_2019_precovid", "Δ Despesa Primária no ajuste vs. PIB pc em t+10/2019"),
        ("d_fbkf_pos_precovid_pp", "tfp_2019_precovid", "Δ FBKF (% PIB) Pós vs. PTF em t+10/2019"),
    ]:
        p_df = m13[[x_col, y_col]].dropna()
        r_p, p_p = stats.pearsonr(p_df[x_col], p_df[y_col])
        r_s, p_s = stats.spearmanr(p_df[x_col], p_df[y_col])
        corr_cs_rows.append({
            "relacao": lbl,
            "n_episodios": int(len(p_df)),
            "pearson_r": round(float(r_p), 3),
            "pearson_p": round(float(p_p), 4),
            "spearman_rho": round(float(r_s), 3),
            "spearman_p": round(float(p_s), 4),
        })
    pd.DataFrame(corr_cs_rows).to_csv(OUT_DIR / "parte1_tipologia_correlacoes_cs.csv", index=False)

    # Fator 3: Composição (Baseado em Gasto vs. Receita/Misto) em m13
    f3_rows = []
    for tipo in ["Baseado em Gasto", "Baseado em Receita", "Misto / Incompleto"]:
        sub_t = m13[m13["tipo_ajuste"] == tipo]
        if len(sub_t) == 0:
            continue
        f3_rows.append({
            "tipo_ajuste": tipo,
            "n": int(len(sub_t)),
            "episodios": ", ".join(sub_t["episodio_id"].tolist()),
            "mediana_pib_dur": round(float(sub_t["pib_med_durante_0_3"].median()), 2),
            "mediana_pib_pos_pc": round(float(sub_t["pib_med_pos_precovid"].median()), 2),
            "mediana_pib_pc_2019": round(float(sub_t["pib_pc_2019_precovid"].median()), 2),
            "mediana_d_divida_pc": round(float(sub_t["d_divida_precovid_pp"].median()), 2) if sub_t["d_divida_precovid_pp"].notna().any() else None,
            "mediana_tfp_2019": round(float(sub_t["tfp_2019_precovid"].median()), 2) if sub_t["tfp_2019_precovid"].notna().any() else None,
        })
    pd.DataFrame(f3_rows).to_csv(OUT_DIR / "parte1_tipologia_fator3_composicao.csv", index=False)

    # Fator 4: Contagem objetiva Histerese vs. Credibilidade (13 válidos + 14 com IRL2010)
    def count_outcomes(df_sub: pd.DataFrame, lbl: str) -> Dict[str, Any]:
        d_ok_10 = df_sub["d_divida_t10_pp"].dropna()
        d_ok_pc = df_sub["d_divida_precovid_pp"].dropna()
        tfp_ok = df_sub["tfp_2019_precovid"].dropna()
        fbkf_ok = df_sub["d_fbkf_pos_precovid_pp"].dropna()
        ind_ok = df_sub["d_ind_pos_precovid_pp"].dropna()
        return {
            "amostra": lbl,
            "n_total": int(len(df_sub)),
            "divida_caiu_t10": f"{int((d_ok_10 < 0).sum())}/{len(d_ok_10)}",
            "divida_caiu_precovid": f"{int((d_ok_pc < 0).sum())}/{len(d_ok_pc)}",
            "ptf_histerese_abaixo100": f"{int((tfp_ok < 100.0).sum())}/{len(tfp_ok)}",
            "fbkf_abaixo_pre": f"{int((fbkf_ok < 0).sum())}/{len(fbkf_ok)}",
            "industria_caiu_pos": f"{int((ind_ok < 0).sum())}/{len(ind_ok)}",
            "industria_subiu_pos": f"{int((ind_ok > 0).sum())}/{len(ind_ok)}",
            "pib_pc_nao_recuperou_ou_gt5a": f"{int(df_sub['anos_ate_recuperar_pico'].apply(lambda x: pd.isna(x) or x > 5).sum())}/{len(df_sub)}",
        }

    f4_summary = [count_outcomes(m13, "13 Episódios Válidos (sem IRL 2010 pós-2015)"), count_outcomes(df_master, "Todos os 14 Episódios (com IRL 2010)")]

    # Destaque Especial Brasil: 1999–2002 vs. 2015–2019 cruzado com painel_anual_expandido.csv (DBGG-BCB, Primário BCB e GND 4!)
    br_comp_rows = []
    for ep_lbl, y_pre, y0, yf, y_pos_end in [
        ("Brasil 1999–2002 (Tripé + Commodities Pós)", 1998, 1999, 2002, 2009),
        ("Brasil 2015–2019 (Recessão + Teto + Pós-Covid)", 2014, 2015, 2019, 2025),
    ]:
        s_pre = df_br[df_br["ano"] == y_pre].iloc[0]
        s_adj = df_br[(df_br["ano"] >= y0) & (df_br["ano"] <= yf)]
        s_pos = df_br[(df_br["ano"] > yf) & (df_br["ano"] <= y_pos_end)]
        s_end = df_br[df_br["ano"] == y_pos_end].iloc[0]
        br_comp_rows.append({
            "episodio_brasil": ep_lbl,
            "pib_media_ajuste_aa": round(float(s_adj["pib_var_real_anual_pct"].mean()), 2),
            "pib_media_pos_aa": round(float(s_pos["pib_var_real_anual_pct"].mean()), 2),
            "fbkf_pib_pre": round(float(s_pre["taxa_investimento_ibge_pct"]), 2),
            "fbkf_pib_fim_ajuste": round(float(s_adj["taxa_investimento_ibge_pct"].iloc[-1]), 2),
            "fbkf_pib_fim_pos": round(float(s_end["taxa_investimento_ibge_pct"]), 2),
            "ind_va_pre": round(float(s_pre["part_ind_transf_va_pct"]), 2),
            "ind_va_fim_pos": round(float(s_end["part_ind_transf_va_pct"]), 2),
            "juro_real_pre": round(float(s_pre["juro_real_expost_anual_pct"]), 2),
            "juro_real_med_ajuste": round(float(s_adj["juro_real_expost_anual_pct"].mean()), 2),
            "juro_real_med_pos": round(float(s_pos["juro_real_expost_anual_pct"].mean()), 2),
            "cambio_efet_real_pre": round(float(s_pre["cambio_efetivo_real_ipca_media"]), 1),
            "cambio_efet_real_med_ajuste": round(float(s_adj["cambio_efetivo_real_ipca_media"].mean()), 1),
            "cambio_efet_real_med_pos": round(float(s_pos["cambio_efetivo_real_ipca_media"].mean()), 1),
            "primario_bcb_pre": round(float(s_pre["resultado_primario_conv_dez_pct_pib"]), 2) if pd.notna(s_pre["resultado_primario_conv_dez_pct_pib"]) else None,
            "primario_bcb_med_ajuste": round(float(s_adj["resultado_primario_conv_dez_pct_pib"].mean()), 2) if s_adj["resultado_primario_conv_dez_pct_pib"].notna().any() else None,
            "primario_rtn_med_ajuste": round(float(s_adj["rtn_resultado_prim_pct_pib"].mean()), 2) if s_adj["rtn_resultado_prim_pct_pib"].notna().any() else None,
            "gnd4_pre": round(float(s_pre["rtn_investimento_gnd4_pct_pib"]), 2) if pd.notna(s_pre["rtn_investimento_gnd4_pct_pib"]) else None,
            "gnd4_fim_ajuste": round(float(s_adj["rtn_investimento_gnd4_pct_pib"].iloc[-1]), 2) if s_adj["rtn_investimento_gnd4_pct_pib"].notna().any() else None,
            "gnd4_fim_pos": round(float(s_end["rtn_investimento_gnd4_pct_pib"]), 2) if pd.notna(s_end["rtn_investimento_gnd4_pct_pib"]) else None,
            "dbgg_bcb_pre": round(float(s_pre["dbgg_pct_pib_dez"]), 2) if pd.notna(s_pre["dbgg_pct_pib_dez"]) else None,
            "dbgg_bcb_fim_ajuste": round(float(s_adj["dbgg_pct_pib_dez"].iloc[-1]), 2) if s_adj["dbgg_pct_pib_dez"].notna().any() else None,
            "dbgg_bcb_fim_pos": round(float(s_end["dbgg_pct_pib_dez"]), 2) if pd.notna(s_end["dbgg_pct_pib_dez"]) else None,
            "ptf_base1990_pre": round(float(s_pre["pwt_tfp_brasil_base1990"]), 1) if pd.notna(s_pre["pwt_tfp_brasil_base1990"]) else None,
            "ptf_base1990_fim_pos": round(float(s_pos["pwt_tfp_brasil_base1990"].dropna().iloc[-1]), 1) if s_pos["pwt_tfp_brasil_base1990"].notna().any() else None,
        })
    pd.DataFrame(br_comp_rows).to_csv(OUT_DIR / "parte1_brasil_1999_vs_2015.csv", index=False)

    return {
        "tabela_master": master_rows,
        "event_study_agregado": tau_agg_rows,
        "fator1_regime": f1_rows,
        "fator2_correlacoes": corr_cs_rows,
        "fator3_composicao": f3_rows,
        "fator4_histerese_vs_cred": f4_summary,
        "brasil_1999_vs_2015": br_comp_rows,
    }


# =============================================================================
# PARTE 2 — SIMULAÇÃO ABM/HANK DE 15 ANOS (60 TRIMESTRES) NO BRASIL
# =============================================================================
def gini_torch(x: torch.Tensor) -> float:
    x_pos = torch.clamp(x, min=1e-6)
    xs, _ = torch.sort(x_pos)
    n = xs.numel()
    idx = torch.arange(1, n + 1, dtype=xs.dtype, device=xs.device)
    g = (2.0 * torch.sum(idx * xs)) / (n * torch.sum(xs)) - (n + 1.0) / n
    return float(g.item())


def get_brasil_2025_baseline() -> Dict[str, float]:
    df_q = pd.read_csv(DATA_DIR / "painel_trimestral_expandido.csv")
    r25 = df_q[df_q["trimestre"] == "2025Q4"].iloc[0]
    u = float(r25["taxa_desocupacao_tri_pct"]) / 100.0
    occ = 1.0 - u
    return {
        "dbgg_0": float(r25["dbgg_fim_tri_pct_pib"]),                       # 78.64%
        "fbkf_pib_0": float(r25["taxa_investimento_4tri_pct"]),             # 16.68%
        "ind_va_0": float(r25["part_ind_transf_va_4tri_pct"]),              # 13.81%
        "r_0": float(r25["juro_real_expost_12m_fim_tri_pct"]),              # 9.66%
        "pi_0": float(r25["ipca_12m_fim_tri_pct"]),                         # 4.26%
        "gnd4_0": float(r25["rtn_investimento_gnd4_4tri_pct_pib"]),         # 0.55%
        "primario_0": float(r25["resultado_primario_conv_12m_fim_tri_pct_pib"]),  # -0.43%
        "spread_0": float(r25["spread_credito_media_tri_pp"]),              # 21.00 p.p.
        "unemp_0": u,
        "share_formal_ft": occ * (float(r25["assalariados_formais_pct"]) / 100.0),
        "share_sem_cart_ft": occ * (float(r25["sem_carteira_priv_dom_pct"]) / 100.0),
        "share_conta_prop_ft": occ * (1.0 - (float(r25["assalariados_formais_pct"]) + float(r25["sem_carteira_priv_dom_pct"])) / 100.0),
        "r_star_0": 5.50,
        "pi_meta": 3.00,
        "g_pot_0": 2.00,
    }


@torch.no_grad()
def simulate_abm_15years(
    base: Dict[str, float],
    scenario: str,
    n_households: int = 20_000,
    n_firms: int = 2_000,
    T: int = 60,
    delta_histerese: float = 0.010,   # erosão trimestral de capital humano para desempregados
    cred_rstar_bonus: float = 1.50,   # redução estrutural máxima de r* via dividendo de credibilidade (p.p.)
    phi_d: float = 0.10,
    lambda_infra: float = 0.10,
    seed: int = SEED,
) -> Dict[str, Any]:
    """
    Extensão de 60 trimestres (15 anos) do ABM/HANK calibrado a 2025Q4 (Estudo 02),
    incorporando explicitamente:
      - Canal de Histerese (Fatás & Summers 2018): erosão de capital humano dos desempregados
        (delta_histerese por trimestre) + perda de capital público quando GND 4 é comprimido;
      - Canal de Dividendo de Credibilidade (Alesina et al. 2019): queda endógena de r* e
        spread bancário quando o ajuste crível em despesas correntes estabiliza/reduz a DBGG.
    """
    device = torch.device("cpu")
    dtype = torch.float32
    torch.manual_seed(seed)

    labels = {
        "baseline_inercia": "Baseline (Inércia 2025 — Sem Ajuste)",
        "pacote1A_histerese": "Pacote 1A: Austeridade c/ Histerese (Corte GND4 / Sem Reformas)",
        "pacote1B_credibilidade": "Pacote 1B: Austeridade c/ Credibilidade (Modelo Suécia/Canadá)",
        "pacote1C_sequencial": "Pacote 1C: Transição em 2 Fases (Anos 1–3 Ajuste → Anos 4–15 Pacto)",
        "pacote4_hibrido_15a": "Pacote 4: Pacto Híbrido Simultâneo (Referência 15 Anos)",
    }

    # --- Inicialização das N Famílias (PNAD-C 2025Q4) ---
    u_draw = torch.rand(n_households, device=device, dtype=dtype)
    p0 = base["share_formal_ft"]
    p1 = p0 + base["share_sem_cart_ft"]
    p2 = p1 + base["share_conta_prop_ft"]
    status = torch.where(
        u_draw < p0,
        torch.zeros(n_households, dtype=torch.int64),
        torch.where(
            u_draw < p1,
            torch.ones(n_households, dtype=torch.int64),
            torch.where(u_draw < p2, torch.full((n_households,), 2, dtype=torch.int64), torch.full((n_households,), 3, dtype=torch.int64)),
        ),
    )

    z_hh = torch.exp(0.92 * torch.randn(n_households, dtype=dtype))
    z_hh = z_hh / z_hh.mean()
    z_hh_init_mean = float(z_hh.mean().item())
    wage_mult = torch.tensor([1.22, 0.66, 0.88, 0.22], dtype=dtype)
    tax_rate_st = torch.tensor([0.22, 0.00, 0.06, 0.00], dtype=dtype)
    inc_hh = z_hh * wage_mult[status] * (1.0 - tax_rate_st[status])
    wealth_hh = torch.clamp(0.45 * (inc_hh ** 1.6) * torch.rand(n_households, dtype=dtype), min=0.02)
    mpc_base = torch.clamp(0.94 - 0.52 * torch.tanh(wealth_hh / 2.2), min=0.36, max=0.95)

    # --- Inicialização das M Firmas em 3 Setores ---
    f_draw = torch.rand(n_firms, dtype=dtype)
    s_ind = base["ind_va_0"] / 100.0
    s_agro = 0.075
    sector_f = torch.where(
        f_draw < s_ind,
        torch.zeros(n_firms, dtype=torch.int64),
        torch.where(f_draw < s_ind + s_agro, torch.ones(n_firms, dtype=torch.int64), torch.full((n_firms,), 2, dtype=torch.int64)),
    )
    prod_f = torch.exp(0.30 * torch.randn(n_firms, dtype=dtype))
    prod_f = prod_f / prod_f.mean()
    cap_f = torch.clamp(torch.exp(0.40 * torch.randn(n_firms, dtype=dtype)), min=0.30, max=5.5)
    lev_init = torch.tensor([0.74, 0.56, 0.50], dtype=dtype)[sector_f]
    debt_f = cap_f * lev_init * (0.75 + 0.50 * torch.rand(n_firms, dtype=dtype))
    eq_f = torch.clamp(0.14 * cap_f * (0.4 + 1.2 * torch.rand(n_firms, dtype=dtype)), min=0.025)

    # Estado macro inicial (2025Q4)
    Y_idx = 100.0
    Y_pot = 100.0
    d = base["dbgg_0"]
    r = base["r_0"]
    r_star = base["r_star_0"]
    pi = base["pi_0"]
    i_nom = r + pi
    fbkf_pib = base["fbkf_pib_0"]
    ind_va = base["ind_va_0"]
    spread = base["spread_0"]
    fx = 0.0
    K_pub = 100.0
    K_pub_base = 100.0
    ptf_lvl = 1.0
    gnd4_hist = [base["gnd4_0"]] * 4
    cred_progress = 0.0  # acumulador gradual de credibilidade fiscal (0..1)

    gini_0 = gini_torch(inc_hh)
    q40_0 = torch.quantile(inc_hh, 0.40)
    p40_inc_0 = float(inc_hh[inc_hh <= q40_0].mean().item())
    C_0 = float((mpc_base * inc_hh + 0.05 * wealth_hh).sum().item())
    trend_factor = 1.0
    gap = 0.0

    history: List[Dict[str, float]] = [{
        "t": 0,
        "ano_rel": 0.0,
        "Y_idx": 100.0,
        "fbkf_pib": round(fbkf_pib, 2),
        "ind_va": round(ind_va, 2),
        "ipca": round(pi, 2),
        "juro_real": round(r, 2),
        "r_star": round(r_star, 2),
        "spread": round(spread, 2),
        "dbgg": round(d, 2),
        "gini": round(gini_0, 4),
        "renda_40pobres_idx": 100.0,
        "formalidade_pct": round(100.0 * float((status == 0).float().mean().item()) / (1.0 - float((status == 3).float().mean().item())), 2),
        "conta_propria_pct": round(100.0 * float((status == 2).float().mean().item()) / (1.0 - float((status == 3).float().mean().item())), 2),
        "desocupacao_pct": round(100.0 * float((status == 3).float().mean().item()), 2),
        "falencia_ind_pct": 0.0,
        "cap_humano_idx": 100.0,
    }]

    for t in range(1, T + 1):
        trend_factor = trend_factor * (1.0 + base["g_pot_0"] / 400.0)
        ramp = min(1.0, t / 4.0)

        # --- Configuração temporal das políticas por cenário ---
        if scenario == "baseline_inercia":
            gnd4_t = base["gnd4_0"]
            d_gc = 0.0
            d_spread_gen = 0.0
            d_spread_ind = 0.0
            d_ptf_aa = 0.0
            fx_target = 0.0
            form_boost = 0.0
            has_cred_dividend = False
            histerese_on = True

        elif scenario == "pacote1A_histerese":
            # Ajuste severo cortando investimento público (GND4 -> 0.25%) + corte gasto corrente (+2.10%), sem reformas
            # Estabiliza a dívida, mas gera histerese de capital humano/infraestrutura e estagnação prolongada!
            gnd4_t = base["gnd4_0"] + ramp * (0.25 - base["gnd4_0"])
            d_gc = ramp * 2.10
            d_spread_gen = ramp * (-0.60)  # queda mínima de spread sem reforma micro
            d_spread_ind = 0.0
            d_ptf_aa = 0.0
            fx_target = 0.0
            form_boost = 0.0
            has_cred_dividend = False
            histerese_on = True

        elif scenario == "pacote1B_credibilidade":
            # Modelo Suécia/Canadá adaptado: corte 100% em gasto corrente (+2.10%), preserva GND4 (0.55%),
            # forte dividendo de credibilidade (cai r* e spread bancário) + câmbio competitivo (+6%) + ganho exportador
            gnd4_t = base["gnd4_0"]
            d_gc = ramp * 2.10
            # Dividendo de credibilidade amadurece gradualmente a partir do Ano 2 conforme primário melhora
            cred_progress = min(1.0, cred_progress + (0.065 if t >= 4 else 0.02))
            d_spread_gen = -4.50 * cred_progress
            d_spread_ind = -1.50 * cred_progress
            d_ptf_aa = 0.35 * cred_progress  # ganho de realocação/eficiência pós-estabilização
            fx_target = 6.0 * min(1.0, t / 6.0)
            form_boost = 0.008 * cred_progress
            has_cred_dividend = True
            histerese_on = True

        elif scenario == "pacote1C_sequencial":
            # Fase 1 (Anos 1-3, t<=12): ajuste crível em gasto corrente (+2.10%), preserva GND4 (0.55%)
            # Fase 2 (Anos 4-15, t>=13): usa espaço fiscal/juros para GND4 -> 1.50% + PTF +0.65 p.p. + spread -4.5 p.p.
            if t <= 12:
                gnd4_t = base["gnd4_0"]
                d_gc = ramp * 2.10
                cred_progress = min(1.0, cred_progress + 0.06)
                d_spread_gen = -2.20 * cred_progress
                d_spread_ind = -0.80 * cred_progress
                d_ptf_aa = 0.15 * cred_progress
                fx_target = 3.0 * ramp
                form_boost = 0.004 * cred_progress
            else:
                ramp2 = min(1.0, (t - 12) / 6.0)
                gnd4_t = base["gnd4_0"] + ramp2 * (1.50 - base["gnd4_0"])
                d_gc = 2.10  # mantém âncora de gasto corrente crível!
                cred_progress = min(1.0, cred_progress + 0.04)
                d_spread_gen = -2.20 - 2.30 * ramp2
                d_spread_ind = -0.80 - 1.70 * ramp2
                d_ptf_aa = 0.15 + 0.50 * ramp2
                fx_target = 3.0
                form_boost = 0.004 + 0.008 * ramp2
            has_cred_dividend = True
            histerese_on = True

        elif scenario == "pacote4_hibrido_15a":
            # Pacto Híbrido Simultâneo desde o Ano 1
            gnd4_t = base["gnd4_0"] + ramp * (1.50 - base["gnd4_0"])
            d_gc = ramp * 1.85
            cred_progress = min(1.0, cred_progress + 0.055)
            d_spread_gen = -3.50 * cred_progress
            d_spread_ind = -2.50 * cred_progress
            d_ptf_aa = 0.60 * ramp
            fx_target = 2.0 * ramp
            form_boost = 0.010 * ramp
            has_cred_dividend = True
            histerese_on = True
        else:
            raise ValueError(f"Cenário desconhecido: {scenario}")

        d_gnd4 = gnd4_t - base["gnd4_0"]
        spread_gen_t = max(7.5, base["spread_0"] + d_spread_gen)
        spread_ind_t = max(6.0, spread_gen_t + d_spread_ind)
        spread = spread_gen_t

        fx_prev = fx
        fx = 0.72 * fx + 0.28 * (fx_target - 0.50 * (r - r_star) + 0.04 * max(0.0, d - base["dbgg_0"]))
        dfx = fx - fx_prev

        # Acumulação de capital público GND 4 (defasagem de 4 trimestres -> PTF de infraestrutura)
        gnd4_mat = gnd4_hist.pop(0)
        gnd4_hist.append(gnd4_t)
        K_pub = K_pub * (1.0 - 0.0125) + gnd4_mat * 2.2
        K_pub_base = K_pub_base * (1.0 - 0.0125) + base["gnd4_0"] * 2.2
        infra_ptf_gain = lambda_infra * math.log(max(K_pub, 1.0) / max(K_pub_base, 1.0))

        # Histerese de capital humano: desempregados perdem qualificação lentamente; formais recuperam suavemente
        if histerese_on:
            z_hh = torch.where(status == 3, torch.clamp(z_hh * (1.0 - delta_histerese), min=0.25), z_hh)
            # Recuperação parcial de qualificação quando formalizado (mais lenta que a perda -> assimetria de histerese!)
            z_hh = torch.where(status == 0, torch.clamp(z_hh * (1.0 + 0.0012), max=6.0), z_hh)
        cap_hum_ratio = float(z_hh.mean().item()) / z_hh_init_mean

        ptf_lvl = ptf_lvl * (1.0 + d_ptf_aa / 400.0)
        ptf_effective = ptf_lvl * (1.0 + infra_ptf_gain) * (0.5 + 0.5 * cap_hum_ratio)

        # Juro neutro endógeno r* (prêmio de risco fiscal suavizado para evitar explosão artificial >15% a.a.)
        imp_fiscal_liquido = d_gnd4 - d_gc
        excess_debt = max(0.0, d - base["dbgg_0"])
        # Prêmio de risco satura gradualmente (função côncava realista: até +6 p.p. em estresse severo)
        debt_prem = phi_d * min(excess_debt, 45.0) + 0.025 * min(max(0.0, d - 123.6), 60.0)
        cred_cut = cred_rstar_bonus * cred_progress if has_cred_dividend else 0.0
        r_star = max(2.2, base["r_star_0"] + debt_prem + 0.16 * max(0.0, imp_fiscal_liquido) - cred_cut - 0.20 * d_ptf_aa)

        # --- Bloco das Famílias (Vetorizado sobre N = 20.000) ---
        fin_inc = wealth_hh * (r / 400.0) * 0.32
        labor_inc = z_hh * wage_mult[status] * trend_factor * ptf_effective * (1.0 + 0.004 * gap)
        transf_adj = 1.0 - 0.05 * d_gc
        labor_inc = torch.where(status == 3, labor_inc * transf_adj, labor_inc)

        disp_inc = labor_inc * (1.0 - tax_rate_st[status]) + fin_inc
        mpc_t = torch.clamp(0.94 - 0.52 * torch.tanh(wealth_hh / 2.2) - 0.004 * (r - base["r_star_0"]) * (wealth_hh > 0.8).float(), min=0.32, max=0.96)
        cons_hh = mpc_t * disp_inc + 0.05 * wealth_hh
        wealth_hh = torch.clamp(wealth_hh + (disp_inc - cons_hh) * 0.22, min=0.01, max=60.0)
        inc_hh = disp_inc

        C_t = float(cons_hh.sum().item())
        c_dev_pct = 100.0 * (C_t / (C_0 * trend_factor) - 1.0)

        # --- Bloco das Firmas (Vetorizado sobre M = 2.000 em 3 setores) ---
        is_ind = (sector_f == 0)
        is_agro = (sector_f == 1)
        firm_rate_aa = torch.where(is_ind, r + spread_ind_t, r + spread_gen_t)
        firm_rate_q = firm_rate_aa / 400.0

        dem_mult = torch.where(
            is_ind,
            torch.tensor(1.0 + 0.007 * c_dev_pct + 0.007 * fx + 0.024 * d_gnd4, dtype=dtype),
            torch.where(
                is_agro,
                torch.tensor(1.0 + 0.009 * fx + 0.002 * c_dev_pct, dtype=dtype),
                torch.tensor(1.0 + 0.009 * c_dev_pct + 0.010 * d_gnd4 - 0.005 * d_gc, dtype=dtype),
            ),
        )
        idio_shock = 1.0 + 0.42 * torch.randn(n_firms, dtype=dtype)
        ebit_f = 0.046 * cap_f * prod_f * ptf_effective * dem_mult * idio_shock
        int_cost_f = debt_f * firm_rate_q
        profit_f = ebit_f - int_cost_f
        eq_f = eq_f + profit_f - 0.04 * torch.clamp(eq_f, min=0.0)

        bankrupt = eq_f <= 0.0
        n_ind_tot = max(1, int(is_ind.sum().item()))
        falencia_ind_pct = 100.0 * float((bankrupt & is_ind).sum().item()) / n_ind_tot
        if bankrupt.any():
            cap_f = torch.where(bankrupt, torch.clamp(0.70 * cap_f, min=0.25), cap_f)
            debt_f = torch.where(bankrupt, 0.62 * cap_f, debt_f)
            eq_f = torch.where(bankrupt, 0.10 * cap_f, eq_f)

        inv_rate_f = torch.clamp(0.025 + 0.24 * (profit_f / torch.clamp(cap_f, min=0.1)) - 0.0008 * (firm_rate_aa - (base["r_star_0"] + base["spread_0"])), min=0.004, max=0.10)
        cap_f = torch.clamp(cap_f * (1.0 - 0.022) + inv_rate_f * cap_f, min=0.20, max=15.0)
        debt_f = torch.clamp(debt_f * 0.96 + 0.45 * inv_rate_f * cap_f, min=0.05, max=10.0)

        va_ind = float((cap_f[is_ind] * prod_f[is_ind]).sum().item())
        va_tot = float((cap_f * prod_f).sum().item())
        ind_va_raw = 100.0 * (va_ind / max(va_tot, 1e-6))
        ind_va = 0.72 * ind_va + 0.28 * (ind_va_raw + 0.055 * fx + 0.22 * d_gnd4 - 0.05 * (spread_ind_t - base["spread_0"]))

        avg_inv_rate = float(inv_rate_f.mean().item())
        fbkf_priv = (base["fbkf_pib_0"] - base["gnd4_0"]) + 82.0 * (avg_inv_rate - 0.025) + 0.26 * d_gnd4 - 0.16 * (r - base["r_star_0"]) - 0.10 * (spread - base["spread_0"])
        fbkf_pib = max(10.5, 0.65 * fbkf_pib + 0.35 * (fbkf_priv + gnd4_t))

        # --- Produto Potencial (incorporando PTF, infraestrutura, acumulação de capital e histerese!) ---
        histerese_pot_drag = 1.6 * (cap_hum_ratio - 1.0)  # perda/ganho de capital humano afeta g_pot
        g_pot_t = max(0.2, base["g_pot_0"] + d_ptf_aa + 3.0 * infra_ptf_gain + 0.10 * (fbkf_pib - base["fbkf_pib_0"]) + histerese_pot_drag)
        Y_pot = Y_pot * (1.0 + g_pot_t / 400.0)

        gap = (
            0.26 * c_dev_pct
            + 0.36 * (fbkf_pib - base["fbkf_pib_0"])
            + 0.60 * imp_fiscal_liquido
            + 0.05 * fx
            - 0.18 * (r - r_star)
        )
        gap = max(-5.5, min(5.5, gap))

        Y_prev = Y_idx
        Y_idx = Y_pot * (1.0 + gap / 100.0)
        g_ann = 400.0 * (Y_idx / Y_prev - 1.0)

        # Inflação + Regra de Taylor
        e_pi = 0.70 * base["pi_meta"] + 0.30 * pi + 0.016 * excess_debt
        pi = max(1.8, 0.45 * pi + 0.55 * e_pi + 0.18 * gap + 0.13 * dfx - 0.30 * d_ptf_aa - 0.40 * infra_ptf_gain)
        i_target = r_star + base["pi_meta"] + 1.60 * (pi - base["pi_meta"]) + 0.35 * gap
        i_nom = 0.68 * i_nom + 0.32 * i_target
        r = max(1.5, i_nom - e_pi)

        # Transições ocupacionais balanceadas
        fal_dev = max(0.0, falencia_ind_pct - 2.0)
        p_sep_f = max(0.012, min(0.06, 0.024 - 0.0018 * gap + 0.0015 * fal_dev))
        p_u_to_f = max(0.040, min(0.22, 0.105 + 0.010 * gap + 1.4 * form_boost - 0.004 * fal_dev))
        p_inf_to_f = max(0.005, min(0.04, 0.0128 + 0.0016 * gap + 0.35 * form_boost))
        p_u_to_inf = max(0.040, min(0.20, 0.110 + 0.005 * gap))
        p_inf_to_u = max(0.005, min(0.04, 0.0104 - 0.0012 * gap))

        tr_u = torch.rand(n_households, dtype=dtype)
        new_status = status.clone()
        f_out = (status == 0) & (tr_u < p_sep_f)
        f_to_cp = (status == 0) & (tr_u < 0.50 * p_sep_f)
        new_status = torch.where(f_out, torch.full_like(status, 3), new_status)
        new_status = torch.where(f_to_cp, torch.full_like(status, 2), new_status)

        u_to_f = (status == 3) & (tr_u < p_u_to_f)
        u_to_cp = (status == 3) & (tr_u >= p_u_to_f) & (tr_u < p_u_to_f + 0.65 * p_u_to_inf)
        u_to_sc = (status == 3) & (tr_u >= p_u_to_f + 0.65 * p_u_to_inf) & (tr_u < p_u_to_f + p_u_to_inf)
        new_status = torch.where(u_to_f, torch.zeros_like(status), new_status)
        new_status = torch.where(u_to_cp, torch.full_like(status, 2), new_status)
        new_status = torch.where(u_to_sc, torch.ones_like(status), new_status)

        inf_mask = (status == 1) | (status == 2)
        inf_to_f = inf_mask & (tr_u < p_inf_to_f)
        inf_to_u = inf_mask & (tr_u >= p_inf_to_f) & (tr_u < p_inf_to_f + p_inf_to_u)
        new_status = torch.where(inf_to_f, torch.zeros_like(status), new_status)
        new_status = torch.where(inf_to_u, torch.full_like(status, 3), new_status)
        status = new_status

        # Dinâmica exata da DBGG
        formal_ft_now = float((status == 0).float().mean().item())
        rev_formal_bonus = 0.20 * 100.0 * (formal_ft_now - base["share_formal_ft"])
        s_prim = base["primario_0"] + d_gc - d_gnd4 + 0.30 * gap + rev_formal_bonus
        d = min(250.0, ((1.0 + r / 400.0) / (1.0 + g_ann / 400.0)) * d - s_prim / 4.0)

        # Métricas distributivas
        gini_t = gini_torch(inc_hh)
        q40 = torch.quantile(inc_hh, 0.40)
        p40_idx = 100.0 * (float(inc_hh[inc_hh <= q40].mean().item()) / p40_inc_0)
        unemp_t = float((status == 3).float().mean().item())
        occ_t = max(1e-6, 1.0 - unemp_t)
        form_occ = 100.0 * float((status == 0).float().mean().item()) / occ_t
        cp_occ = 100.0 * float((status == 2).float().mean().item()) / occ_t

        history.append({
            "t": t,
            "ano_rel": round(t / 4.0, 2),
            "Y_idx": round(Y_idx, 2),
            "fbkf_pib": round(fbkf_pib, 2),
            "ind_va": round(ind_va, 2),
            "ipca": round(pi, 2),
            "juro_real": round(r, 2),
            "r_star": round(r_star, 2),
            "spread": round(spread, 2),
            "dbgg": round(d, 2),
            "gini": round(gini_t, 4),
            "renda_40pobres_idx": round(p40_idx, 2),
            "formalidade_pct": round(form_occ, 2),
            "conta_propria_pct": round(cp_occ, 2),
            "desocupacao_pct": round(100.0 * unemp_t, 2),
            "falencia_ind_pct": round(falencia_ind_pct, 2),
            "cap_humano_idx": round(100.0 * cap_hum_ratio, 2),
        })

    return {
        "cenario": scenario,
        "label": labels[scenario],
        "trajetoria": history,
    }


def run_part2_long_horizon() -> Dict[str, Any]:
    base = get_brasil_2025_baseline()
    scenarios = [
        "baseline_inercia",
        "pacote1A_histerese",
        "pacote1B_credibilidade",
        "pacote1C_sequencial",
        "pacote4_hibrido_15a",
    ]
    sims = {}
    for sc in scenarios:
        sims[sc] = simulate_abm_15years(base, sc, n_households=20_000, n_firms=2_000, T=60, seed=SEED)

    # Marcos em T+12 (Ano 3), T+20 (Ano 5), T+40 (Ano 10) e T+60 (Ano 15) + pontos de crossover vs. Baseline
    b_traj = sims["baseline_inercia"]["trajetoria"]
    milestone_rows = []
    traj_csv_rows = []
    crossover_rows = []

    for sc in scenarios:
        tr = sims[sc]["trajetoria"]
        for r, rb in zip(tr, b_traj):
            traj_csv_rows.append({
                "cenario": sc,
                "label": sims[sc]["label"],
                **r,
                "dPIB_vs_base_pct": round(100.0 * (r["Y_idx"] / rb["Y_idx"] - 1.0), 2),
                "dDBGG_vs_base_pp": round(r["dbgg"] - rb["dbgg"], 2),
                "dRenda40_vs_base_pct": round(100.0 * (r["renda_40pobres_idx"] / rb["renda_40pobres_idx"] - 1.0), 2),
            })
        for t_m in [12, 20, 40, 60]:
            r = tr[t_m]
            rb = b_traj[t_m]
            milestone_rows.append({
                "cenario": sc,
                "label": sims[sc]["label"],
                "marco": f"Ano {t_m // 4} (T+{t_m})",
                "t": t_m,
                "Y_idx": r["Y_idx"],
                "dPIB_vs_base_pct": round(100.0 * (r["Y_idx"] / rb["Y_idx"] - 1.0), 2),
                "fbkf_pib": r["fbkf_pib"],
                "ind_va": r["ind_va"],
                "juro_real": r["juro_real"],
                "spread": r["spread"],
                "dbgg": r["dbgg"],
                "dDBGG_vs_base_pp": round(r["dbgg"] - rb["dbgg"], 2),
                "gini": r["gini"],
                "renda_40pobres_idx": r["renda_40pobres_idx"],
                "dRenda40_vs_base_pct": round(100.0 * (r["renda_40pobres_idx"] / rb["renda_40pobres_idx"] - 1.0), 2),
                "formalidade_pct": r["formalidade_pct"],
                "desocupacao_pct": r["desocupacao_pct"],
                "falencia_ind_pct": r["falencia_ind_pct"],
                "cap_humano_idx": r["cap_humano_idx"],
            })

        # Calcular ponto de crossover sustentado (primeiro trimestre após o qual permanece >= Baseline até T+60)
        if sc != "baseline_inercia":
            def find_crossover(key: str) -> str:
                # Primeiro trimestre t>=1 onde val[s] > base[s] para todo s>=t
                for t0 in range(1, 61):
                    if all(tr[s][key] > b_traj[s][key] for s in range(t0, 61)):
                        return f"T+{t0} (Ano {t0/4:.2f})"
                return "Nunca supera até Ano 15"

            crossover_rows.append({
                "cenario": sc,
                "label": sims[sc]["label"],
                "crossover_PIB": find_crossover("Y_idx"),
                "crossover_FBKF": find_crossover("fbkf_pib"),
                "crossover_Renda40": find_crossover("renda_40pobres_idx"),
                "crossover_Formalidade": find_crossover("formalidade_pct"),
            })

    pd.DataFrame(traj_csv_rows).to_csv(OUT_DIR / "parte2_trajetorias_15anos.csv", index=False)
    pd.DataFrame(milestone_rows).to_csv(OUT_DIR / "parte2_marcos_15anos.csv", index=False)
    pd.DataFrame(crossover_rows).to_csv(OUT_DIR / "parte2_crossovers_15anos.csv", index=False)

    # Sensibilidade paramétrica (histerese baixa vs. alta em 1A; dividendo credibilidade fraco vs. forte em 1B)
    sens_rows = []
    b_t60 = b_traj[60]
    for sc, dh, cr, desc in [
        ("pacote1A_histerese", 0.002, 0.0, "1A Histerese Baixa (delta=0.002)"),
        ("pacote1A_histerese", 0.010, 0.0, "1A Histerese Base (delta=0.010)"),
        ("pacote1A_histerese", 0.022, 0.0, "1A Histerese Alta (delta=0.022)"),
        ("pacote1B_credibilidade", 0.010, 0.50, "1B Credibilidade Fraca (bonus r*=-0.5 p.p.)"),
        ("pacote1B_credibilidade", 0.010, 1.50, "1B Credibilidade Base (bonus r*=-1.5 p.p.)"),
        ("pacote1B_credibilidade", 0.010, 2.50, "1B Credibilidade Forte (bonus r*=-2.5 p.p.)"),
    ]:
        res_s = simulate_abm_15years(base, sc, n_households=10_000, n_firms=1_000, T=60, delta_histerese=dh, cred_rstar_bonus=cr, seed=SEED)
        f60 = res_s["trajetoria"][60]
        sens_rows.append({
            "especificacao": desc,
            "dPIB_Ano15_pct": round(100.0 * (f60["Y_idx"] / b_t60["Y_idx"] - 1.0), 2),
            "DBGG_Ano15_pct": f60["dbgg"],
            "dDBGG_Ano15_pp": round(f60["dbgg"] - b_t60["dbgg"], 2),
            "FBKF_Ano15_pct": f60["fbkf_pib"],
            "JuroReal_Ano15_pct": f60["juro_real"],
            "Renda40_Ano15_idx": f60["renda_40pobres_idx"],
            "Gini_Ano15": f60["gini"],
        })
    pd.DataFrame(sens_rows).to_csv(OUT_DIR / "parte2_sensibilidade_15anos.csv", index=False)

    return {
        "baseline_2025": base,
        "marcos": milestone_rows,
        "crossovers": crossover_rows,
        "sensibilidade": sens_rows,
        "trajetorias": {sc: sims[sc]["trajetoria"] for sc in scenarios},
    }


# =============================================================================
# PAINEL VISUAL AUTOCONTIDO EM HTML + SVG PURO (ZERO CDNs)
# =============================================================================
def svg_line_chart(
    x_labels: List[str],
    series_list: List[Dict[str, Any]],
    title: str,
    y_label: str,
    width: int = 560,
    height: int = 255,
    ref_line: float | None = None,
) -> str:
    ml, mr, mt, mb = 56, 18, 34, 48
    pw, ph = width - ml - mr, height - mt - mb
    vals = []
    for s in series_list:
        vals.extend([v for v in s["values"] if v is not None and not (isinstance(v, float) and math.isnan(v))])
    if ref_line is not None:
        vals.append(ref_line)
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
        f'<text x="{ml}" y="20" font-size="11.8" font-weight="700" fill="#0f172a">{title}</text>',
        f'<text x="{width - mr}" y="20" text-anchor="end" font-size="9.5" fill="#64748b">{y_label}</text>',
    ]
    for k in range(5):
        v = ymin + (k / 4.0) * (ymax - ymin)
        y = sy(v)
        parts.append(f'<line x1="{ml}" y1="{y:.1f}" x2="{width - mr}" y2="{y:.1f}" stroke="#f1f5f9"/>')
        parts.append(f'<text x="{ml - 6}" y="{y + 3.5:.1f}" text-anchor="end" font-size="9" fill="#64748b">{v:.1f}</text>')
    if ref_line is not None and ymin <= ref_line <= ymax:
        yr = sy(ref_line)
        parts.append(f'<line x1="{ml}" y1="{yr:.1f}" x2="{width - mr}" y2="{yr:.1f}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4,3"/>')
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
        parts.append(f'<line x1="{lx}" y1="{ly - 3}" x2="{lx + 12}" y2="{ly - 3}" stroke="{s["color"]}" stroke-width="2.3"{dash}/>')
        parts.append(f'<text x="{lx + 15}" y="{ly}" font-size="8.7" fill="#334155">{s["name"]}</text>')
        lx += 20 + len(s["name"]) * 4.8
    parts.append("</svg>")
    return "\n".join(parts)


def generate_html_estudo03(p1: Dict[str, Any], p2: Dict[str, Any]) -> None:
    agg = pd.DataFrame(p1["event_study_agregado"])
    tau_lbls = [f"t{t:+d}" if t != 0 else "t0" for t in range(-3, 11)]

    def ev_chart(col: str, title: str, unit: str, ref: float | None = None) -> str:
        s_mp = agg[agg["grupo"] == "Moeda_Propria_7"].sort_values("tau")[col].tolist()
        s_fx = agg[agg["grupo"] == "Euro_CambioFixo_6_sem_IRL2010"].sort_values("tau")[col].tolist()
        s_all = agg[agg["grupo"] == "Validos_13_sem_IRL2010"].sort_values("tau")[col].tolist()
        return svg_line_chart(
            tau_lbls,
            [
                {"name": "Moeda Própria (n=7)", "values": s_mp, "color": "#059669"},
                {"name": "Euro/Fixo ex-IRL10 (n=6)", "values": s_fx, "color": "#dc2626", "dash": "5,3"},
                {"name": "Mediana 13 Episódios", "values": s_all, "color": "#1d4ed8", "width": 1.6, "dash": "2,2"},
            ],
            title,
            unit,
            ref_line=ref,
        )

    c_ev_1 = ev_chart("pib_pc_mediana", "Event Study: PIB per Capita Real (Mediana, t0-1=100)", "Índice", ref=100.0)
    c_ev_2 = ev_chart("divida_mediana", "Event Study: Dívida Bruta IMF (Mediana, % PIB)", "% PIB")
    c_ev_3 = ev_chart("tfp_mediana", "Event Study: PTF PWT 11.0 (Mediana, t0-1=100)", "Índice", ref=100.0)
    c_ev_4 = ev_chart("desemp_mediana", "Event Study: Taxa de Desemprego (Mediana, %)", "%")

    # Parte 2: Simulações de 15 Anos (60 trimestres)
    t_lbls = [f"A{t//4}" if t % 4 == 0 else "" for t in range(61)]
    t_lbls_clean = [f"Ano {t/4:.0f}" if t % 4 == 0 else f"T+{t}" for t in range(61)]
    tr = p2["trajetorias"]

    def sim15_chart(key: str, title: str, unit: str, ref: float | None = None) -> str:
        return svg_line_chart(
            t_lbls_clean,
            [
                {"name": "Baseline", "values": [r[key] for r in tr["baseline_inercia"]], "color": "#64748b", "dash": "4,3", "width": 1.8},
                {"name": "1A Histerese", "values": [r[key] for r in tr["pacote1A_histerese"]], "color": "#dc2626"},
                {"name": "1B Credibil.", "values": [r[key] for r in tr["pacote1B_credibilidade"]], "color": "#d97706"},
                {"name": "1C 2 Fases", "values": [r[key] for r in tr["pacote1C_sequencial"]], "color": "#2563eb"},
                {"name": "P4 Híbrido", "values": [r[key] for r in tr["pacote4_hibrido_15a"]], "color": "#059669"},
            ],
            title,
            unit,
            ref_line=ref,
        )

    c_s1 = sim15_chart("Y_idx", "Brasil 15 Anos: PIB Real Acumulado (2025=100)", "Índice", ref=100.0)
    c_s2 = sim15_chart("dbgg", "Brasil 15 Anos: Trajetória da DBGG (% PIB)", "% PIB", ref=78.64)
    c_s3 = sim15_chart("juro_real", "Brasil 15 Anos: Juro Real (% a.a.)", "% a.a.")
    c_s4 = sim15_chart("renda_40pobres_idx", "Brasil 15 Anos: Renda Real 40% Mais Pobres (2025=100)", "Índice", ref=100.0)
    c_s5 = sim15_chart("fbkf_pib", "Brasil 15 Anos: Taxa de Investimento FBKF/PIB (%)", "% PIB")
    c_s6 = sim15_chart("ind_va", "Brasil 15 Anos: Indústria de Transformação (% VA)", "% VA")

    html = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Brasil Economia — Estudo 03: O "Pós" da Austeridade (Internacional + Brasil 15 Anos)</title>
<style>
  :root {{ --bg:#f8fafc; --card:#fff; --ink:#0f172a; --muted:#475569; --accent:#1d4ed8; --border:#e2e8f0; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--ink); }}
  header {{ background:#0f172a; color:#f8fafc; padding:20px 28px; border-bottom:4px solid var(--accent); }}
  header h1 {{ margin:0 0 6px; font-size:20px; }}
  header p {{ margin:0; color:#cbd5e1; font-size:13px; }}
  .container {{ max-width:1240px; margin:0 auto; padding:20px; }}
  .tabs {{ display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px; }}
  .tab-btn {{ border:1px solid var(--border); background:#fff; color:var(--muted); padding:10px 16px; border-radius:8px; cursor:pointer; font-weight:600; font-size:13px; }}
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
  <h1>Brasil Economia — Estudo 03: O "Pós" da Austeridade (14 Episódios Internacionais + Brasil 15 Anos)</h1>
  <p>WDI + IMF WEO/PFMH + Penn World Table 11.0 + OCDE/FRED + ABM/HANK 60 Trimestres · 100% offline e reproduzível (SVG puro)</p>
</header>
<div class="container">
  <div class="tabs">
    <button class="tab-btn active" onclick="openTab('t1', this)">Parte 1: Event Study Internacional (Moeda Própria vs. Euro/Fixo)</button>
    <button class="tab-btn" onclick="openTab('t2', this)">Parte 2: Simulação Brasil 15 Anos (60 Trimestres)</button>
  </div>
  <div id="t1" class="tab-panel active">
    <div class="note"><strong>Event Study (excluindo Irlanda 2010 pós-2015 por alerta metodológico "Leprechaun Economics"):</strong> compara medianas de 7 episódios com Moeda Própria Flutuante vs. 6 episódios em Zona do Euro/Câmbio Fixo de τ = -3 até τ = +10 anos.</div>
    <div class="grid-2">
      <div class="card">{c_ev_1}</div>
      <div class="card">{c_ev_2}</div>
      <div class="card">{c_ev_3}</div>
      <div class="card">{c_ev_4}</div>
    </div>
  </div>
  <div id="t2" class="tab-panel">
    <div class="note"><strong>Simulação ABM/HANK de 15 Anos (20.000 famílias × 2.000 firmas, calibrada a 2025Q4):</strong> contrasta Inércia (Baseline), Austeridade c/ Histerese (1A), Austeridade c/ Credibilidade (1B), Transição em 2 Fases (1C) e Pacto Híbrido Simultâneo (P4).</div>
    <div class="grid-2">
      <div class="card">{c_s1}</div>
      <div class="card">{c_s2}</div>
      <div class="card">{c_s3}</div>
      <div class="card">{c_s4}</div>
      <div class="card">{c_s5}</div>
      <div class="card">{c_s6}</div>
    </div>
  </div>
</div>
<footer>Gerado automaticamente por <code>estudos/03_pos_austeridade_comparado/scripts/rodar_estudo_pos_austeridade.py</code></footer>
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
    (OUT_DIR / "painel_visual_estudo03.html").write_text(html, encoding="utf-8")


# =============================================================================
# EXECUÇÃO PRINCIPAL
# =============================================================================
def main() -> None:
    t0_all = time.perf_counter()
    t0 = time.perf_counter()
    p1 = run_part1_event_study()
    t1_ms = round((time.perf_counter() - t0) * 1000.0, 2)

    t0 = time.perf_counter()
    p2 = run_part2_long_horizon()
    t2_ms = round((time.perf_counter() - t0) * 1000.0, 2)

    generate_html_estudo03(p1, p2)

    out = {
        "metadados": {
            "estudo": "03_pos_austeridade_comparado",
            "seed": SEED,
            "tempo_parte1_ms": t1_ms,
            "tempo_parte2_ms": t2_ms,
            "tempo_total_s": round(time.perf_counter() - t0_all, 2),
        },
        "parte1_internacional": p1,
        "parte2_simulacao_15anos": p2,
    }
    with open(OUT_DIR / "resultados_estudo03.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)

    print("=== ESTUDO 03 CONCLUÍDO COM SUCESSO ===")
    print(f"Parte 1 (Event Study 14 ep): {t1_ms:.1f} ms | Parte 2 (ABM 15 anos): {t2_ms:.1f} ms | Total: {out['metadados']['tempo_total_s']:.2f} s")


if __name__ == "__main__":
    main()
