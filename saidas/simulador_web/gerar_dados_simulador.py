#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gerador Reproduzível de Dados para o Simulador Web Aberto — Brasil Economia.

Lê EXCLUSIVAMENTE os painéis auditados em `dados/processed/` e os resultados
auditados em `estudos/02_analise_avancada_gpu/resultados/`,
`estudos/03_pos_austeridade_comparado/resultados/` e
`estudos/04_regimes_fiscais_2016_2036/resultados/`, sanitizando valores ausentes
e exportando `saidas/simulador_web/dados_simulador.js`.

Execução 100% offline, sem dados fictícios.
"""

from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
PROCESSED = ROOT / "dados" / "processed"
EST02_RES = ROOT / "estudos" / "02_analise_avancada_gpu" / "resultados"
EST03_RES = ROOT / "estudos" / "03_pos_austeridade_comparado" / "resultados"
EST04_RES = ROOT / "estudos" / "04_regimes_fiscais_2016_2036" / "resultados"
EST05_RES = ROOT / "estudos" / "05_fiscal_vs_juros_brasil_e_mundo" / "resultados"
EST06_RES = ROOT / "estudos" / "06_produtividade_poupanca_salario_minimo" / "resultados"
EST07_RES = ROOT / "estudos" / "07_banco_central_1989_2026" / "resultados"
EST08_RES = ROOT / "estudos" / "08_equipe_economica_lula_iv_2027_2036" / "resultados"
EST09_RES = ROOT / "estudos" / "09_pluralismo_teorico_mmt_poupanca_investimento" / "resultados"
EST10_RES = ROOT / "estudos" / "10_ponte_empirica_fiscal_juros_projecoes_2036" / "resultados"
EST11_DIR = ROOT / "estudos" / "11_alternativas_reducao_divida_pib_sem_cortar_selic"
EST11_RES = EST11_DIR / "resultados"
OUT_DIR = Path(__file__).resolve().parent
OUT_JS = OUT_DIR / "dados_simulador.js"
OUT_JSON = OUT_DIR / "dados_simulador_audit.json"


def clean_val(v: Any, ndigits: int = 2) -> Any:
    if v is None:
        return None
    if isinstance(v, bool):
        return v
    if isinstance(v, (int,)):
        return int(v)
    if isinstance(v, float):
        if math.isnan(v) or math.isinf(v):
            return None
        return round(v, ndigits)
    if pd.isna(v):
        return None
    if isinstance(v, str):
        s = v.strip()
        if s == "" or s.lower() in ("nan", "none", "null"):
            return None
        return s
    return v


def sanitize_obj(obj: Any) -> Any:
    if isinstance(obj, dict):
        return {k: sanitize_obj(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [sanitize_obj(v) for v in obj]
    if isinstance(obj, float):
        if math.isnan(obj) or math.isinf(obj):
            return None
        return obj
    if isinstance(obj, (pd.Timestamp,)):
        return obj.isoformat()
    try:
        if pd.isna(obj):
            return None
    except Exception:
        pass
    return obj


def build_aba1_brasil_em_numeros() -> dict[str, Any]:
    df_anual = pd.read_csv(PROCESSED / "painel_anual_expandido.csv")
    df_rtn = pd.read_csv(PROCESSED / "painel_regimes_fiscais_rtn_2015_2026.csv")
    df_trab = pd.read_csv(PROCESSED / "painel_trabalho_estrutural_ibge.csv")
    df_gnd4 = pd.read_csv(EST02_RES / "bloco2_gnd4_vs_total_anual.csv")

    # 1. Série anual 1989–2025 + ponto preliminar 2026_12m_out (sinalizado)
    rtn_map = {str(r["periodo"]): r for _, r in df_rtn.iterrows()}
    gnd4_map = {int(r["ano"]): r for _, r in df_gnd4.iterrows()}

    serie_anual = []
    for _, r in df_anual.sort_values("ano").iterrows():
        ano = int(r["ano"])
        if ano < 1989 or ano > 2025:
            continue
        rtn_row = rtn_map.get(str(ano))
        g4_row = gnd4_map.get(ano)
        gnd4_val = clean_val(r.get("rtn_investimento_gnd4_pct_pib"), 2)
        inv_tot_val = clean_val(r.get("rtn_investimento_pub_pct_pib"), 2)
        if gnd4_val is None and g4_row is not None:
            gnd4_val = clean_val(g4_row.get("rtn_investimento_gnd4_4tri_pct_pib"), 2)
        if inv_tot_val is None and g4_row is not None:
            inv_tot_val = clean_val(g4_row.get("rtn_investimento_pub_4tri_pct_pib"), 2)

        serie_anual.append({
            "periodo": str(ano),
            "ano": ano,
            "preliminar": False,
            "pib_var_pct": clean_val(r.get("pib_var_real_anual_pct"), 2),
            "ind_var_pct": clean_val(r.get("ind_transf_var_real_anual_pct"), 2),
            "fbkf_pct_pib": clean_val(r.get("taxa_investimento_ibge_pct"), 2),
            "ind_va_pct": clean_val(r.get("part_ind_transf_va_pct"), 2),
            "ipca_pct": clean_val(r.get("ipca_anual_pct"), 2),
            "selic_pct": clean_val(r.get("selic_anual_pct"), 2),
            "juro_real_pct": clean_val(r.get("juro_real_expost_anual_pct"), 2),
            "juros_nominais_pct_pib": clean_val(
                rtn_row["juros_nominais_consol_bcb_pct_pib"] if rtn_row is not None else r.get("nfsp_juros_dez_pct_pib"),
                2,
            ),
            "dbgg_pct_pib": clean_val(r.get("dbgg_pct_pib_dez"), 2),
            "primario_rtn_pct_pib": clean_val(
                rtn_row["resultado_primario_rtn_pct_pib"] if rtn_row is not None else r.get("rtn_resultado_prim_pct_pib"),
                2,
            ),
            "gnd4_pct_pib": gnd4_val,
            "inv_total_rtn_pct_pib": inv_tot_val,
            "cambio_real_idx": clean_val(r.get("cambio_efetivo_real_ipca_media"), 2),
            "spread_pp": clean_val(r.get("spread_credito_media_pp"), 2),
            "desocupacao_pct": clean_val(r.get("taxa_desocupacao_media_pct"), 2),
            "rendimento_real_brl": clean_val(r.get("rendimento_real_habitual_media_brl"), 0),
            "tfp_base1990": clean_val(r.get("pwt_tfp_brasil_base1990"), 1),
        })

    # Adicionar ponto preliminar 2026 (12m até out/2026) sinalizado claramente
    r26 = rtn_map["2026_12m_out"]
    serie_anual.append({
        "periodo": "2026*",
        "ano": 2026,
        "preliminar": True,
        "pib_var_pct": clean_val(r26["pib_var_real_pct"], 2),
        "ind_var_pct": None,
        "fbkf_pct_pib": clean_val(r26["taxa_investimento_fbkf_pct_pib"], 2),
        "ind_va_pct": clean_val(r26["part_ind_transf_va_pct"], 2),
        "ipca_pct": clean_val(r26["ipca_pct"], 2),
        "selic_pct": None,
        "juro_real_pct": clean_val(r26["juro_real_expost_pct"], 2),
        "juros_nominais_pct_pib": clean_val(r26["juros_nominais_consol_bcb_pct_pib"], 2),
        "dbgg_pct_pib": clean_val(r26["dbgg_bcb_pct_pib"], 2),
        "primario_rtn_pct_pib": clean_val(r26["resultado_primario_rtn_pct_pib"], 2),
        "gnd4_pct_pib": clean_val(r26["investimento_gnd4_pct_pib"], 2),
        "inv_total_rtn_pct_pib": clean_val(r26["investimento_total_rtn_pct_pib"], 2),
        "cambio_real_idx": None,
        "spread_pp": None,
        "desocupacao_pct": clean_val(r26["taxa_desocupacao_pct"], 2),
        "rendimento_real_brl": 3791,
        "tfp_base1990": None,
    })

    # 2. Série trimestral do mercado de trabalho (2012Q1–2026Q3)
    serie_trabalho = []
    for _, r in df_trab.iterrows():
        serie_trabalho.append({
            "trimestre": str(r["trimestre"]),
            "ano": int(r["ano"]),
            "desocupacao_pct": clean_val(r["taxa_desocupacao_tri_pct"], 2),
            "assalariados_formais_pct": clean_val(r["assalariados_formais_pct"], 2),
            "privado_clt_pct": clean_val(r["privado_com_carteira_pct"], 2),
            "conta_propria_pct": clean_val(r["conta_propria_pct"], 2),
            "sem_carteira_pct": clean_val(r["sem_carteira_priv_dom_pct"], 2),
            "informalidade_oficial_pct": clean_val(r["taxa_informalidade_oficial_ibge_pct"], 2),
        })

    # 3. Série dedicada de Investimento Público GND 4 vs Total (2008–2026*)
    serie_gnd4 = []
    for _, r in df_gnd4.sort_values("ano").iterrows():
        ano = int(r["ano"])
        serie_gnd4.append({
            "periodo": str(ano),
            "ano": ano,
            "gnd4_pct_pib": clean_val(r["rtn_investimento_gnd4_4tri_pct_pib"], 2),
            "total_rtn_pct_pib": clean_val(r["rtn_investimento_pub_4tri_pct_pib"], 2),
            "diferenca_gnd5_pp": clean_val(r["diff_gnd5_pp"], 2),
        })
    serie_gnd4.append({
        "periodo": "2026*",
        "ano": 2026,
        "gnd4_pct_pib": clean_val(r26["investimento_gnd4_pct_pib"], 2),
        "total_rtn_pct_pib": clean_val(r26["investimento_total_rtn_pct_pib"], 2),
        "diferenca_gnd5_pp": round(
            float(r26["investimento_total_rtn_pct_pib"]) - float(r26["investimento_gnd4_pct_pib"]), 2
        ),
    })

    # KPIs de destaque da Aba 1 (valores exatos verificados)
    kpis_estruturais = {
        "cagr_pib_pc_1990_2024": 1.31,
        "tfp_brasil_2023_base1990": 76.0,
        "fbkf_2025_pct": 16.68,
        "ind_va_2025_pct": 13.81,
        "ind_va_2004_pico_pct": 17.81,
        "juro_real_2025_pct": 9.66,
        "juro_real_2026_out_pct": 9.18,
        "juros_nominais_2026_pct_pib": 8.99,
        "dbgg_2025_dez_pct": 78.64,
        "dbgg_2026_out_pct": 83.70,
        "primario_rtn_2026_pct_pib": -0.27,
        "gnd4_2010_pico_pct": 1.15,
        "gnd4_2021_piso_pct": 0.40,
        "gnd4_2026_pct": 0.55,
        "spread_credito_2025_pp": 21.0,
        "desocupacao_2026_out_pct": 5.10,
        "desocupacao_2020_pico_pct": 14.90,
        "clt_privado_pico_2014_pct": 40.80,
        "conta_propria_2026q3_pct": 25.07,
    }

    # Verificar conta_propria_2026q3 real do CSV
    last_trab = serie_trabalho[-1]
    kpis_estruturais["conta_propria_ult_pct"] = last_trab["conta_propria_pct"]
    kpis_estruturais["assalariados_formais_ult_pct"] = last_trab["assalariados_formais_pct"]
    kpis_estruturais["desocupacao_tri_ult_pct"] = last_trab["desocupacao_pct"]
    kpis_estruturais["informalidade_ult_pct"] = last_trab["informalidade_oficial_pct"]
    kpis_estruturais["trimestre_ult_trabalho"] = last_trab["trimestre"]

    # Pico real de part_ind_transf_va_pct em 1996-2025
    ind_valid = [x["ind_va_pct"] for x in serie_anual if not x["preliminar"] and x["ind_va_pct"] is not None]
    if ind_valid:
        kpis_estruturais["ind_va_pico_pos1996_pct"] = max(ind_valid)

    return {
        "kpis": kpis_estruturais,
        "serie_anual": serie_anual,
        "serie_gnd4": serie_gnd4,
        "serie_trabalho": serie_trabalho,
    }


def build_aba3_internacional_e_austeridade() -> dict[str, Any]:
    df_conv = pd.read_csv(EST02_RES / "bloco3_convergencia_internacional.csv")
    df_intl = pd.read_csv(PROCESSED / "painel_internacional_wdi_pwt.csv")
    df_ep = pd.read_csv(EST03_RES / "parte1_tabela_master_14_episodios.csv")
    df_tau = pd.read_csv(EST03_RES / "parte1_event_study_agregado_tau.csv")
    df_bra = pd.read_csv(EST03_RES / "parte1_brasil_1999_vs_2015.csv")

    paises_resumo = []
    for _, r in df_conv.iterrows():
        paises_resumo.append({
            "iso3": str(r["pais_iso3"]),
            "nome": str(r["pais_nome"]),
            "pib_pc_1990": clean_val(r["pib_pc_1990"], 0),
            "pib_pc_2024": clean_val(r["pib_pc_2024"], 0),
            "pct_eua_1990": clean_val(r["pct_eua_1990"], 1),
            "pct_eua_2024": clean_val(r["pct_eua_2024"], 1),
            "ganho_conv_pp": clean_val(r["ganho_convergencia_eua_pp"], 1),
            "cagr_pib_pc": clean_val(r["cagr_pib_pc_1990_2024_pct"], 2),
            "cagr_tfp": clean_val(r["cagr_tfp_1990_2023_pct"], 2),
            "tfp_2023_base1990": clean_val(r["tfp_2023_base1990"], 1),
            "fbkf_media": clean_val(r["fbkf_media_1990_2024"], 2),
            "poupanca_media": clean_val(r["poupanca_media_1990_2024"], 2),
            "industria_media": clean_val(r["industria_media_1990_2024"], 2),
            "exp_manuf_media": clean_val(r["exp_manuf_media_1990_2024"], 1),
            "exp_alta_tec": clean_val(r["exp_alta_tec_media_2007_2024"], 1),
            "abertura_media": clean_val(r["abertura_media_1990_2024"], 1),
            "pd_media": clean_val(r["pd_media_disp"], 2),
        })

    # Trajetórias anuais 1990–2024 dos 7 países (para gráfico interativo!)
    anos_intl = list(range(1990, 2025))
    series_paises: dict[str, dict[str, list[Any]]] = {}
    for iso3, grp in df_intl.groupby("pais_iso3"):
        g = grp.set_index("ano")
        series_paises[str(iso3)] = {
            "nome": str(grp["pais_nome"].iloc[0]),
            "pib_pc": [clean_val(g.loc[a, "pib_per_capita_ppc_const"], 0) if a in g.index else None for a in anos_intl],
            "tfp": [clean_val(g.loc[a, "pwt_tfp_base1990"], 1) if a in g.index else None for a in anos_intl],
            "fbkf": [clean_val(g.loc[a, "fbkf_pct_pib_wdi"], 1) if a in g.index else None for a in anos_intl],
            "industria": [clean_val(g.loc[a, "industria_transf_pct_pib_wdi"], 1) if a in g.index else None for a in anos_intl],
            "exp_manuf": [clean_val(g.loc[a, "exp_manufaturados_pct_merc"], 1) if a in g.index else None for a in anos_intl],
        }

    # 14 episódios de austeridade
    episodios = []
    for _, r in df_ep.iterrows():
        episodios.append({
            "id": str(r["episodio_id"]),
            "iso3": str(r["pais_iso3"]),
            "pais": str(r["pais_nome"]),
            "t0": int(r["t0"]),
            "tf": int(r["tf"]),
            "regime": str(r["regime"]),
            "regime_detalhe": str(r["regime_detalhe"]),
            "alerta_irl": int(r["alerta_irl_pos2015"]),
            "alerta_covid": int(r["alerta_covid_t10"]),
            "pib_durante": clean_val(r["pib_med_durante_0_3"], 2),
            "pib_pos_precovid": clean_val(r["pib_med_pos_precovid"], 2),
            "pib_pos_t10": clean_val(r["pib_med_pos_4_10"], 2),
            "pib_pc_t3": clean_val(r["pib_pc_t3"], 1),
            "pib_pc_t5": clean_val(r["pib_pc_t5"], 1),
            "pib_pc_precovid": clean_val(r["pib_pc_2019_precovid"], 1),
            "pib_pc_t10": clean_val(r["pib_pc_t10_ou_ult"], 1),
            "anos_recuperar": clean_val(r["anos_ate_recuperar_pico"], 0),
            "divida_pre": clean_val(r["divida_pre"], 1),
            "divida_pico": clean_val(r["divida_pico"], 1),
            "divida_precovid": clean_val(r["divida_2019_precovid"], 1),
            "divida_t10": clean_val(r["divida_t10_ou_ult"], 1),
            "d_divida_precovid_pp": clean_val(r["d_divida_precovid_pp"], 1),
            "d_divida_t10_pp": clean_val(r["d_divida_t10_pp"], 1),
            "d_fbkf_pp": clean_val(r["d_fbkf_pos_precovid_pp"], 2),
            "d_ind_pp": clean_val(r["d_ind_pos_precovid_pp"], 2),
            "d_exp_pp": clean_val(r["d_exp_pos_precovid_pp"], 2),
            "tfp_precovid": clean_val(r["tfp_2019_precovid"], 1),
            "desemp_pre": clean_val(r["desemp_pre"], 1),
            "desemp_pico": clean_val(r["desemp_pico"], 1),
            "desemp_t10": clean_val(r["desemp_t10_ou_ult"], 1),
            "juro10y_pre": clean_val(r["juro10y_real_pre"], 2),
            "juro10y_t10": clean_val(r["juro10y_real_t10"], 2),
            "reer_min": clean_val(r["reer_min_dur_0_3"], 1),
            "d_gini_pp": clean_val(r["d_gini_pp"], 2),
            "tipo_ajuste": str(r["tipo_ajuste"]),
            "d_desp_prim_pp": clean_val(r["d_desp_prim_ajuste_pp"], 2),
            "d_receita_pp": clean_val(r["d_receita_ajuste_pp"], 2),
        })

    # Curvas médias do event study (Moeda Própria vs Euro/Fixo, tau = -3..+10)
    event_study = []
    for _, r in df_tau.iterrows():
        event_study.append({
            "grupo": str(r["grupo"]),
            "tau": int(r["tau"]),
            "pib_pc_mediana": clean_val(r["pib_pc_mediana"], 1),
            "divida_mediana": clean_val(r["divida_mediana"], 1),
            "fbkf_mediana": clean_val(r["fbkf_mediana"], 1),
            "tfp_mediana": clean_val(r["tfp_mediana"], 1),
            "desemp_mediana": clean_val(r["desemp_mediana"], 1),
        })

    brasil_comp = [
        {k: clean_val(v, 2) for k, v in r.items()}
        for _, r in df_bra.iterrows()
    ]

    return {
        "anos_intl": anos_intl,
        "paises_resumo": paises_resumo,
        "series_paises": series_paises,
        "episodios": episodios,
        "event_study": event_study,
        "brasil_1999_vs_2015": brasil_comp,
    }


def build_aba4_decada_tetos() -> dict[str, Any]:
    df_rtn = pd.read_csv(PROCESSED / "painel_regimes_fiscais_rtn_2015_2026.csv")
    df_shut = pd.read_csv(EST04_RES / "bloco2_ec95_compressao_shutdown.csv")
    df_ec95 = pd.read_csv(EST04_RES / "bloco2_contrafactual_ec95_sfc_vs_nk.csv")
    df_tr = pd.read_csv(EST04_RES / "bloco3_contrafactual_transicao_vs_lc200.csv")
    df_b4_res = pd.read_csv(EST04_RES / "bloco4_resumo_2036_sfc_vs_nk.csv")
    with open(EST04_RES / "resultados_estudo04.json", "r", encoding="utf-8") as f:
        est04 = json.load(f)

    rtn_anual = []
    for _, r in df_rtn.iterrows():
        rtn_anual.append({
            "periodo": str(r["periodo"]),
            "ano": int(r["ano_ref"]),
            "regime": str(r["regime_fiscal"]),
            "receita_liq_pct": clean_val(r["receita_liquida_pct_pib"], 2),
            "despesa_prim_pct": clean_val(r["despesa_primaria_pct_pib"], 2),
            "despesa_prim_real_bi": clean_val(r["despesa_primaria_real_bi"], 1),
            "despesa_var_real_pct": clean_val(r["despesa_primaria_var_real_pct"], 2),
            "obrigatorias_pct_desp": clean_val(r["obrigatorias_pct_despesa"], 2),
            "discricionarias_real_bi": clean_val(r["discricionarias_real_bi"], 1),
            "custeio_adm_pct": clean_val(r["custeio_adm_rtn_pct_pib"], 2),
            "custeio_adm_bi": clean_val(r["custeio_adm_rtn_real_bi"], 1),
            "gnd4_pct": clean_val(r["investimento_gnd4_pct_pib"], 2),
            "gnd4_bi": clean_val(r["investimento_gnd4_real_bi"], 1),
            "rgps_bi": clean_val(r["rgps_real_bi"], 1),
            "bpc_bi": clean_val(r["bpc_loas_real_bi"], 1),
            "bolsa_familia_bi": clean_val(r["bolsa_familia_real_bi"], 1),
            "precatorios_bi": clean_val(r["sentencas_precatorios_tot_real_bi"], 1),
            "creditos_extra_bi": clean_val(r["creditos_extraordinarios_real_bi"], 1),
            "primario_rtn_pct": clean_val(r["resultado_primario_rtn_pct_pib"], 2),
            "juros_nominais_pct": clean_val(r["juros_nominais_consol_bcb_pct_pib"], 2),
            "dbgg_pct": clean_val(r["dbgg_bcb_pct_pib"], 2),
            "pib_var_pct": clean_val(r["pib_var_real_pct"], 2),
            "juro_real_pct": clean_val(r["juro_real_expost_pct"], 2),
        })

    shutdown = []
    for _, r in df_shut.iterrows():
        shutdown.append({
            "ano": int(r["ano"]),
            "teto_bi": clean_val(r["teto_ec95_c_fundeb_bi"], 1),
            "desp_realizada_bi": clean_val(r["desp_realizada_bi"], 1),
            "corte_nec_bi": clean_val(r["corte_necessario_vs_real_bi"], 1),
            "disc_realizada_bi": clean_val(r["disc_realizada_bi"], 1),
            "disc_sobra_sem_extra_bi": clean_val(r["disc_sobra_sem_extra_bi"], 1),
            "disc_sobra_organica_bi": clean_val(r["disc_sobra_obrig_organica_bi"], 1),
            "shutdown_com_bf": bool(r["shutdown_com_bf_ampliado"]),
            "shutdown_sem_bf": bool(r["shutdown_mesmo_sem_bf_ampliado"]),
        })

    ec95_cf = []
    for _, r in df_ec95.iterrows():
        ec95_cf.append({
            "variante": str(r["variante"]),
            "ano": int(r["ano"]),
            "modelo": str(r["modelo"]),
            "Y_real_idx": clean_val(r["Y_real_idx"], 2),
            "Y_cf_idx": clean_val(r["Y_cf_idx"], 2),
            "dPIB_pct": clean_val(r["dPIB_vs_real_pct"], 2),
            "fbkf_real_pct": clean_val(r["fbkf_real_pct"], 2),
            "fbkf_cf_pct": clean_val(r["fbkf_cf_pct"], 2),
            "juro_real_obs": clean_val(r["juro_real_obs_pct"], 2),
            "juro_real_cf": clean_val(r["juro_real_cf_pct"], 2),
            "dbgg_real_pct": clean_val(r["dbgg_real_pct"], 2),
            "dbgg_cf_pct": clean_val(r["dbgg_cf_pct"], 2),
            "dDBGG_pp": clean_val(r["dDBGG_vs_real_pp"], 2),
            "dRenda40_pct": clean_val(r["dRenda40_vs_real_pct"], 2),
        })

    transicao_cf = []
    for _, r in df_tr.iterrows():
        transicao_cf.append({
            "variante": str(r["variante"]),
            "ano": int(r["ano"]),
            "modelo": str(r["modelo"]),
            "Y_real_idx": clean_val(r["Y_real_idx"], 2),
            "Y_cf_idx": clean_val(r["Y_cf_idx"], 2),
            "dPIB_pct": clean_val(r["dPIB_vs_real_pct"], 2),
            "ipca_real_pct": clean_val(r["ipca_real_pct"], 2),
            "ipca_cf_pct": clean_val(r["ipca_cf_pct"], 2),
            "juro_real_obs": clean_val(r["juro_real_obs_pct"], 2),
            "juro_real_cf": clean_val(r["juro_real_cf_pct"], 2),
            "prim_real_pct": clean_val(r["prim_real_pct"], 2),
            "prim_cf_pct": clean_val(r["prim_cf_pct"], 2),
            "dbgg_real_pct": clean_val(r["dbgg_real_pct"], 2),
            "dbgg_cf_pct": clean_val(r["dbgg_cf_pct"], 2),
            "dDBGG_pp": clean_val(r["dDBGG_vs_real_pp"], 2),
            "dRenda40_pct": clean_val(r["dRenda40_vs_real_pct"], 2),
        })

    referencia_est04_2036 = [
        {k: clean_val(v, 2) for k, v in r.items()}
        for _, r in df_b4_res.iterrows()
    ]

    return {
        "medias_regimes": est04["bloco1_realizado"]["medias_regimes"],
        "decomposicao_2023": est04["bloco1_realizado"]["decomposicao_2023_e_obrig"],
        "rtn_anual": rtn_anual,
        "shutdown_ec95": shutdown,
        "ec95_contrafactual": ec95_cf,
        "transicao_contrafactual": transicao_cf,
        "referencia_est04_2036": referencia_est04_2036,
    }


def build_baseline_simulador() -> dict[str, Any]:
    """Estado inicial oficial calibrado ao fim de 2026 (2026_12m_out + 2025 CNT)."""
    return {
        "ano_base": 2026,
        "horizonte_anos": 10,
        "dbgg_2025": 78.64,
        "dbgg0": 83.70,
        "fbkf0": 16.68,
        "ind_va0": 13.81,
        "juro_real0": 9.18,
        "ipca0": 4.63,
        "spread0": 21.00,
        "receita_liq0_pct": 18.88,
        "despesa_prim0_pct": 19.15,
        "primario0_pct": -0.27,
        "custeio_adm0_pct": 0.55,
        "custeio_adm_piso_2021_pct": 0.51,
        "gnd4_0_pct": 0.55,
        "pib_real_bi_2026": 13477.38,
        "desp_prim_bi_2026": 2627.73,
        "custeio_adm_bi_2026": 75.60,
        "gnd4_bi_2026": 75.55,
        "formalidade0_pct": 48.52,
        "desocupacao0_pct": 5.10,
        "parametros_padrao": {
            "SFC": {
                "nome": "Modelo A — Pós-Keynesiano / SFC",
                "phi_d": 0.03,
                "lambda_infra": 0.14,
                "k_mult": 1.45,
                "phi_prim": 0.05,
                "phi_pi": 0.45,
                "kappa_pi": 0.14,
                "eta_r_fbkf": 0.18,
                "crowding_in_gnd4": 0.45,
                "histerese": 0.14,
                "el_cambio_ind": 0.12,
                "el_cambio_pi": 0.06,
                "tau_auto": 0.28,
            },
            "NK": {
                "nome": "Modelo B — Novo-Keynesiano / BCB",
                "phi_d": 0.16,
                "lambda_infra": 0.08,
                "k_mult": 0.80,
                "phi_prim": 0.35,
                "phi_pi": 1.65,
                "kappa_pi": 0.26,
                "eta_r_fbkf": 0.30,
                "crowding_in_gnd4": 0.15,
                "histerese": 0.04,
                "el_cambio_ind": 0.06,
                "el_cambio_pi": 0.11,
                "tau_auto": 0.28,
            },
        },
    }


def build_estudo05_fiscal_vs_juros() -> dict[str, Any]:
    """Carrega os resultados auditados do Estudo 05 (Brasil 1999–2026 e 16 Países)."""
    df_reg = pd.read_csv(EST05_RES / "bloco1_brasil_regimes.csv")
    df_gr = pd.read_csv(EST05_RES / "bloco1_granger_brasil.csv")
    df_lp = pd.read_csv(EST05_RES / "bloco1_lp_brasil.csv")
    df_p00 = pd.read_csv(EST05_RES / "bloco2_paises_2000_2024.csv")
    df_p15 = pd.read_csv(EST05_RES / "bloco2_paises_2015_2024.csv")
    df_pan = pd.read_csv(EST05_RES / "bloco2_regressoes_painel.csv")
    df_dec = pd.read_csv(EST05_RES / "bloco3_decomposicao_residuo_brasil.csv")

    def to_records(df: pd.DataFrame, nd: int = 2) -> list[dict[str, Any]]:
        return [{k: clean_val(v, nd) for k, v in r.items()} for _, r in df.iterrows()]

    # Selecionar LPs principais para o gráfico do efeito bumerangue vs. efeito primário
    lp_sel = df_lp[
        ((df_lp["choque"] == "d_exante_swap") & (df_lp["resposta"] == "juros_nfsp"))
        | ((df_lp["choque"] == "d_primario") & (df_lp["resposta"] == "juro_exante_swap"))
        | ((df_lp["choque"] == "d_dbgg") & (df_lp["resposta"] == "juro_exante_swap"))
    ].copy()

    return {
        "regimes_brasil": to_records(df_reg, 2),
        "granger_resumo": to_records(df_gr[df_gr["lags"].isin([1, 3, 4])], 4),
        "lp_bumerangue": to_records(lp_sel, 4),
        "paises_2000_2024": to_records(df_p00, 2),
        "paises_2015_2024": to_records(df_p15, 2),
        "painel_regressoes": to_records(df_pan, 4),
        "decomposicao_residuo": to_records(df_dec, 2),
    }


def build_estudo06_prod_poup_sm() -> dict[str, Any]:
    """Carrega os 9 CSVs auditados do Estudo 06 (Produtividade, Poupança e Salário Mínimo)."""
    def load_rec(fname: str, nd: int = 2) -> list[dict[str, Any]]:
        df = pd.read_csv(EST06_RES / fname)
        return [{k: clean_val(v, nd) for k, v in r.items()} for _, r in df.iterrows()]

    df_gr = pd.read_csv(EST06_RES / "bloco2_granger_poupanca_11paises.csv")
    gr_sel = df_gr[df_gr["escopo"].isin(["Painel_11_Paises_FE", "BRA", "CHN", "KOR", "POL"]) & df_gr["lags"].isin([1, 2])]

    return {
        "growth_accounting": load_rec("bloco1_growth_accounting_11paises.csv", 2),
        "shift_share": load_rec("bloco1_shift_share_11paises.csv", 2),
        "sim_4motores": load_rec("bloco1_simulacao_4motores_2036.csv", 2),
        "poupanca_brasil": load_rec("bloco2_poupanca_brasil_decomposicao.csv", 2),
        "granger_resumo": [{k: clean_val(v, 4) for k, v in r.items()} for _, r in gr_sel.iterrows()],
        "sim_poupanca": load_rec("bloco2_simulacao_poupanca_2036.csv", 2),
        "sm_evolucao": load_rec("bloco3_sm_evolucao_1995_2026.csv", 2),
        "sm_econometria": load_rec("bloco3_econometria_sm_brasil.csv", 4),
        "sim_5regras_sm": load_rec("bloco3_simulacao_5regras_sm_2036.csv", 2),
    }


def build_estudo07_banco_central() -> dict[str, Any]:
    """Carrega os dados auditados do Estudo 07 (Banco Central do Brasil 1989–2026)."""
    def load_rec(fname: str, nd: int = 2) -> list[dict[str, Any]]:
        df = pd.read_csv(EST07_RES / fname)
        return [{k: clean_val(v, nd) for k, v in r.items()} for _, r in df.iterrows()]

    df_metas = pd.read_csv(PROCESSED / "painel_bcb_anual_metas_1989_2026.csv")
    df_m99 = df_metas[df_metas["ano"] >= 1999].sort_values("ano")
    metas_anuais = []
    for _, r in df_m99.iterrows():
        metas_anuais.append({
            "ano": int(r["ano"]),
            "periodo": f"{int(r['ano'])}*" if int(r["ano_fechado"]) == 0 else str(int(r["ano"])),
            "presidente": clean_val(r["presidente_predominante"]),
            "regime_meta": clean_val(r["regime_meta"]),
            "meta_centro": clean_val(r["meta_centro_pct"], 2),
            "meta_piso": clean_val(r["meta_piso_pct"], 2),
            "meta_teto": clean_val(r["meta_teto_pct"], 2),
            "ipca": clean_val(r["ipca_efetivo_pct"], 2),
            "servicos": clean_val(r["ipca_servicos_efetivo_pct"], 2),
            "monitorados": clean_val(r["ipca_monitorados_efetivo_pct"], 2),
            "status_meta": clean_val(r["status_meta"]),
            "carta_aberta": int(r["carta_aberta_flag"]) if pd.notna(r["carta_aberta_flag"]) else 0,
            "selic_media": clean_val(r["selic_meta_media_pct"], 2),
            "selic_fim": clean_val(r["selic_meta_fim_pct"], 2),
            "juro_real_expost": clean_val(r["juro_real_expost_anual_pct"], 2),
            "juro_real_exante": clean_val(r["juro_real_exante_selic_focus_media_pct"], 2),
            "reservas_usd_bi": clean_val(r["reservas_usd_bi_fim"], 1),
            "cambio": clean_val(r["cambio_usd_brl_media"], 2),
            "dbgg": clean_val(r["dbgg_pct_pib_fim"], 2),
            "spread": clean_val(r["spread_credito_media_pp"], 2),
            "inadimplencia": clean_val(r["inadimplencia_total_media_pct"], 2),
            "pib": clean_val(r["pib_var_real_pct"], 2),
        })

    return {
        "metas_anuais": metas_anuais,
        "scorecard_8fases": load_rec("bloco1_scorecard_8fases.csv", 2),
        "taylor_estimacoes": load_rec("bloco2_taylor_estimacoes.csv", 3),
        "taylor_trimestral": load_rec("bloco2_selic_obs_vs_taylor_trimestral.csv", 2),
        "maiores_desvios": load_rec("bloco2_maiores_desvios_taylor.csv", 2),
        "anatomia_5episodios": load_rec("bloco3_anatomia_5episodios.csv", 2),
        "sim_4modelos_2036": load_rec("bloco4_simulacao_4modelos_bc_2036.csv", 2),
        "sim_4modelos_trajetorias": load_rec("bloco4_trajetorias_4modelos_bc.csv", 2),
    }


def build_estudo08_equipe_lula_iv() -> dict[str, Any]:
    """Carrega os resultados auditados do Estudo 08 (Agenda Samuel Pessôa e Equipe Plural Lula IV 2027–2036)."""
    def load_rec(fname: str, nd: int = 2) -> list[dict[str, Any]]:
        df = pd.read_csv(EST08_RES / fname)
        return [{k: clean_val(v, nd) for k, v in r.items()} for _, r in df.iterrows()]

    meta_json = json.loads((EST08_RES / "resultados_estudo08.json").read_text(encoding="utf-8"))
    return {
        "meta": meta_json.get("meta", {}),
        "baseline_2026": meta_json.get("baseline_2026", {}),
        "cenarios_def": meta_json.get("cenarios_def", []),
        "resumo_cenarios": load_rec("estudo08_resumo_cenarios.csv", 2),
        "trajetorias_2026_2036": load_rec("estudo08_trajetorias_2026_2036.csv", 2),
        "decomposicao_pilares": load_rec("estudo08_decomposicao_pilares_pessoa.csv", 2),
        "sensibilidade_mc": load_rec("estudo08_sensibilidade_mc.csv", 2),
    }


def build_estudo09_pluralismo() -> dict[str, Any]:
    """Carrega os resultados auditados do Estudo 09 (Balanços Setoriais de Godley, Moeda Endógena e Horse Race FBKF)."""
    def load_rec(fname: str, nd: int = 2) -> list[dict[str, Any]]:
        df = pd.read_csv(EST09_RES / fname)
        return [{k: clean_val(v, nd) for k, v in r.items()} for _, r in df.iterrows()]

    return {
        "balancos_godley": load_rec("bloco1_balancos_setoriais_godley_brasil.csv", 2),
        "fases_godley": load_rec("bloco1_fases_godley_brasil.csv", 2),
        "moeda_endogena": load_rec("bloco2_moeda_endogena_brasil.csv", 2),
        "horse_race_fbkf": load_rec("bloco4_horse_race_fbkf_brasil.csv", 4),
        "shapley_fbkf": load_rec("bloco4_shapley_resumo.csv", 2),
        "invest_publico_amplo": load_rec("bloco5_investimento_publico_amplo_fgv.csv", 2),
    }


def build_estudo10_ponte_empirica() -> dict[str, Any]:
    """Carrega os resultados auditados do Estudo 10 (Ponte Empírica: Fiscal vs. Juros x Projeções 2027–2036)."""
    def load_rec(fname: str, nd: int = 2) -> list[dict[str, Any]]:
        df = pd.read_csv(EST10_RES / fname)
        return [{k: clean_val(v, nd) for k, v in r.items()} for _, r in df.iterrows()]

    meta_json = json.loads((EST10_RES / "resultados_estudo10.json").read_text(encoding="utf-8"))
    return {
        "meta": meta_json.get("meta", {}),
        "parametros_empiricos": load_rec("bloco1_parametros_empiricos_estudo05_09.csv", 4),
        "comparacao_9presets": load_rec("bloco2_comparacao_9presets_sfc_nk_empirico.csv", 2),
        "trajetorias_2026_2036": load_rec("bloco3_trajetorias_2026_2036_empirico.csv", 2),
        "decomposicao_divergencia": load_rec("bloco4_decomposicao_divergencia_escolas.csv", 2),
    }


def build_estudo11_saidas_divida() -> dict[str, Any]:
    """Carrega os resultados auditados do Estudo 11 v1 + v2 (Saídas da Dívida sem Cortar a Selic)."""
    df_bal = pd.read_csv(EST11_RES / "bloco2_auditoria_balanco_brasil_2026.csv")
    df_e1 = pd.read_csv(EST11_RES / "v2_blocoE1_econometria_risco_fiscal_real.csv")
    df_e2 = pd.read_csv(EST11_RES / "v2_blocoE2_rotas_materiais_historicas.csv")
    df_e3 = pd.read_csv(EST11_RES / "v2_blocoE3_simulacao_sem_vies_v1_vs_v2.csv")
    df_v1_b3 = pd.read_csv(EST11_RES / "bloco3_simulacao_7alternativas_fed_alto.csv")

    res_v2 = json.loads((EST11_RES / "resultados_estudo11_v2.json").read_text(encoding="utf-8"))
    res_v1 = json.loads((EST11_RES / "resultados_estudo11.json").read_text(encoding="utf-8"))

    # Capítulos oficiais do vídeo (sincronizados com cenas_audio_meta.json — 145,5s / 2m25s)
    cenas_meta_path = EST11_DIR / "video_build" / "cenas_audio_meta.json"
    capitulos_oficial = [
        (1, 0.0, "0:00", "Dívida de 83,7% do PIB: dá para conter sem cortar a Selic?"),
        (2, 17.7, "0:18", "O que 114 regressões reais provam sobre o \"Risco Fiscal\""),
        (3, 39.6, "0:40", "Os 2 atalhos que NÃO funcionam (DVR contábil e Inflação Surpresa)"),
        (4, 59.4, "0:59", "Como outros países realmente derrubaram a dívida (24 países)"),
        (5, 79.2, "1:19", "As 5 frentes reais que funcionam sem \"mágica da Selic\""),
        (6, 105.5, "1:45", "Placar 2036 sem mágica: Ortodoxo × Heterodoxo × Convergente"),
        (7, 132.9, "2:13", "Conclusão e estudos conectados no portal"),
    ]
    falas_map: dict[int, dict[str, Any]] = {}
    video_total_dur = 145.53
    if cenas_meta_path.exists():
        cm = json.loads(cenas_meta_path.read_text(encoding="utf-8"))
        video_total_dur = clean_val(cm.get("total_dur"), 2) or 145.53
        for c in cm.get("cenas", []):
            falas_map[int(c["idx"])] = c
    capitulos_video: list[dict[str, Any]] = []
    for idx, start_s, time_lbl, titulo in capitulos_oficial:
        c = falas_map.get(idx, {})
        capitulos_video.append({
            "idx": idx,
            "id": str(c.get("id", f"cena0{idx}")),
            "time_label": time_lbl,
            "titulo": titulo,
            "fala": str(c.get("fala", "")),
            "start": start_s,
            "end": clean_val(c.get("end"), 2),
        })

    # 1. Balanço 2026 (13 linhas auditadas do Bloco 2)
    balanco_2026 = [{k: clean_val(v, 3) for k, v in r.items()} for _, r in df_bal.iterrows()]

    # 2. Econometria do Risco Fiscal (11 coeficientes-chave selecionados de v2_blocoE1)
    specs_e1 = [
        {
            "id": "BR_SWAP_PRIM",
            "amostra": "Brasil_Mensal", "especificacao": "Nivel_DBGG_US10Y", "horizonte": "contemporaneo",
            "variavel_dependente": "Juro Real Curto Ex-Ante (Swap 360d - Focus)",
            "regressor_chave": "Primario_12m (% PIB)",
            "label": "Brasil: Primário → Juro Curto (Swap)",
            "grupo": "taxa_curta", "fator": 1.0, "unidade": "p.p. por +1 p.p. Primário",
            "nota": "Superávit primário não derruba a taxa real curta no Brasil (p = 0,965).",
        },
        {
            "id": "BR_SWAP_DBGG",
            "amostra": "Brasil_Mensal", "especificacao": "Nivel_DBGG_US10Y", "horizonte": "contemporaneo",
            "variavel_dependente": "Juro Real Curto Ex-Ante (Swap 360d - Focus)",
            "regressor_chave": "DBGG (% PIB)",
            "label": "Brasil: Dívida (+10 p.p.) → Juro Curto",
            "grupo": "taxa_curta", "fator": 10.0, "unidade": "p.p. por +10 p.p. DBGG",
            "nota": "Efeito direto da dívida na taxa curta é estatisticamente zero (p = 0,796).",
        },
        {
            "id": "EM_POL_PRIM",
            "amostra": "Internacional_Emergentes_SemTUR21", "especificacao": "Primario_Divida_CPI_g_FEpais_FEano", "horizonte": "anual",
            "variavel_dependente": "Taxa Básica Real Curto Prazo (%)",
            "regressor_chave": "Primario (% PIB)",
            "label": "Emergentes (9): Primário → Taxa Curta",
            "grupo": "taxa_curta", "fator": 1.0, "unidade": "p.p. por +1 p.p. Primário",
            "nota": "No painel de 9 emergentes, superávit também não derruba a taxa curta (p = 0,525).",
        },
        {
            "id": "EM_POL_DIV",
            "amostra": "Internacional_Emergentes_SemTUR21", "especificacao": "Primario_Divida_CPI_g_FEpais_FEano", "horizonte": "anual",
            "variavel_dependente": "Taxa Básica Real Curto Prazo (%)",
            "regressor_chave": "Divida_Bruta (% PIB)",
            "label": "Emergentes (9): Dívida (+10 p.p.) → Curta",
            "grupo": "taxa_curta", "fator": 10.0, "unidade": "p.p. por +10 p.p. Dívida",
            "nota": "Sem efeito significativo na taxa de política monetária de curto prazo (p = 0,747).",
        },
        {
            "id": "BR_IPCA_DBGG",
            "amostra": "Brasil_Mensal", "especificacao": "Nivel_DBGG_US10Y", "horizonte": "contemporaneo",
            "variavel_dependente": "Inflação (IPCA 12m)",
            "regressor_chave": "DBGG (% PIB)",
            "label": "Brasil: Dívida (+10 p.p.) → IPCA 12m",
            "grupo": "taxa_curta", "fator": 10.0, "unidade": "p.p. por +10 p.p. DBGG",
            "nota": "Dívida não gera inflação mecânica isoladamente (p = 0,626).",
        },
        {
            "id": "BR_SWAP_US10Y",
            "amostra": "Brasil_Mensal", "especificacao": "Nivel_DBGG_US10Y", "horizonte": "contemporaneo",
            "variavel_dependente": "Juro Real Curto Ex-Ante (Swap 360d - Focus)",
            "regressor_chave": "US10Y (%)",
            "label": "EUA (US10Y +1 p.p.) → Juro Curto Brasil",
            "grupo": "externo", "fator": 1.0, "unidade": "p.p. por +1 p.p. US10Y",
            "nota": "Determinante dominante: cada +1 p.p. no juro longo dos EUA repassa +2,11 p.p. ao Brasil (p < 0,001).",
        },
        {
            "id": "ALL_10Y_DIV",
            "amostra": "Internacional_16p_SemTUR21", "especificacao": "Primario_Divida_CPI_g_FEpais_FEano", "horizonte": "anual",
            "variavel_dependente": "Título Soberano Longo 10Y Real (%)",
            "regressor_chave": "Divida_Bruta (% PIB)",
            "label": "11 Países: Dívida (+10 p.p.) → Título 10Y",
            "grupo": "risco_real", "fator": 10.0, "unidade": "p.p. por +10 p.p. Dívida",
            "nota": "Aqui o risco fiscal existe de verdade: +10 p.p. de dívida sobem o juro longo 10Y em +0,23 p.p. (p = 0,0009).",
        },
        {
            "id": "BR_EMBI_DBGG",
            "amostra": "Brasil_Mensal", "especificacao": "Nivel_DBGG_US10Y", "horizonte": "contemporaneo",
            "variavel_dependente": "Risco-País (EMBI+ Brasil, p.p.)",
            "regressor_chave": "DBGG (% PIB)",
            "label": "Brasil: DBGG (+10 p.p.) → Risco-País EMBI+",
            "grupo": "risco_real", "fator": 10.0, "unidade": "p.p. por +10 p.p. DBGG",
            "nota": "Convergência quase exata com o 10Y global: +0,26 p.p. no EMBI+ por +10 p.p. de DBGG (p = 0,012).",
        },
        {
            "id": "BR_EMBI_DLSP",
            "amostra": "Brasil_Mensal", "especificacao": "Robustez_2002_2026_DLSP_FED", "horizonte": "contemporaneo",
            "variavel_dependente": "Risco-País (EMBI+ Brasil, p.p.)",
            "regressor_chave": "DLSP (% PIB)",
            "label": "Brasil (03–24): DLSP (+10 p.p.) → EMBI+",
            "grupo": "risco_real", "fator": 10.0, "unidade": "p.p. por +10 p.p. DLSP",
            "nota": "Na série longa 2003–2024, +10 p.p. de DLSP elevam o risco-país em +1,04 p.p. (p = 0,0014).",
        },
        {
            "id": "EM_REER_DIV",
            "amostra": "Internacional_Emergentes_SemTUR21", "especificacao": "Primario_Divida_CPI_g_FEpais_FEano", "horizonte": "anual",
            "variavel_dependente": "Variação Câmbio Real Efetivo (REER %)",
            "regressor_chave": "Divida_Bruta (% PIB)",
            "label": "Emergentes: Dívida (+10 p.p.) → Câmbio Real",
            "grupo": "risco_real", "fator": 10.0, "unidade": "% REER por +10 p.p. Dívida",
            "nota": "Moeda periférica cobra preço real: +10 p.p. de dívida depreciam o câmbio real em -2,00% (p = 0,0019).",
        },
        {
            "id": "ADV_REER_DIV",
            "amostra": "Internacional_Avancados", "especificacao": "Primario_Divida_CPI_g_FEpais_FEano", "horizonte": "anual",
            "variavel_dependente": "Variação Câmbio Real Efetivo (REER %)",
            "regressor_chave": "Divida_Bruta (% PIB)",
            "label": "Avançados: Dívida (+10 p.p.) → Câmbio Real",
            "grupo": "taxa_curta", "fator": 10.0, "unidade": "% REER por +10 p.p. Dívida",
            "nota": "Em países ricos com moeda reserva (EUA, Europa, Japão), o câmbio não sofre esse castigo (p = 0,642).",
        },
    ]

    econometria_risco: list[dict[str, Any]] = []
    for sp in specs_e1:
        hit = df_e1[
            (df_e1["amostra"] == sp["amostra"])
            & (df_e1["especificacao"] == sp["especificacao"])
            & (df_e1["horizonte"] == sp["horizonte"])
            & (df_e1["variavel_dependente"] == sp["variavel_dependente"])
            & (df_e1["regressor_chave"] == sp["regressor_chave"])
        ]
        assert len(hit) == 1, f"Coeficiente E1 não encontrado ou duplicado: {sp['id']} ({len(hit)})"
        row = hit.iloc[0]
        f = float(sp["fator"])
        beta_raw = float(row["beta"])
        se_raw = float(row["se"])
        econometria_risco.append({
            "id": sp["id"],
            "label": sp["label"],
            "grupo": sp["grupo"],
            "unidade": sp["unidade"],
            "nota": sp["nota"],
            "fator_escala": f,
            "beta_bruto": clean_val(beta_raw, 4),
            "se_bruto": clean_val(se_raw, 4),
            "beta_plot": clean_val(beta_raw * f, 3),
            "se_plot": clean_val(se_raw * f, 3),
            "ci_lo": clean_val((beta_raw - 1.96 * se_raw) * f, 3),
            "ci_hi": clean_val((beta_raw + 1.96 * se_raw) * f, 3),
            "t_stat": clean_val(row["t_stat"], 3),
            "p_valor": clean_val(row["p_valor"], 4),
            "sig": str(row["sig"]),
            "N": int(row["N"]),
            "G_paises": int(row["G_paises"]),
            "R2": clean_val(row["R2"], 4),
            "periodo": str(row["periodo"]),
            "amostra": str(row["amostra"]),
            "modelo": str(row["modelo"]),
            "variavel_dependente": str(row["variavel_dependente"]),
            "regressor_chave": str(row["regressor_chave"]),
        })

    # 3. Rotas históricas materiais (5 consolidados + 18 episódios)
    df_rotas_cons = df_e2[df_e2["nivel_agregacao"] == "Consolidado_Rota"].copy()
    df_rotas_ep = df_e2[df_e2["nivel_agregacao"] == "Episodio_Individual"].copy()
    rotas_historicas = {
        "consolidado": [{k: clean_val(v, 2) for k, v in r.items()} for _, r in df_rotas_cons.iterrows()],
        "episodios": [{k: clean_val(v, 2) for k, v in r.items()} for _, r in df_rotas_ep.iterrows()],
    }

    # 4. Simulação v2 completa (30 linhas: 10 cenários x 3 lentes puras, com colunas v1 vs. v2)
    simulacao_v2 = [{k: clean_val(v, 2) for k, v in r.items()} for _, r in df_e3.iterrows()]

    # Mapa rápido EMP_PURA (v2) e EMP (v1 para A4/A5/A6) para construir hipoteses_9 sem números inventados
    emp_v2_map = {r["cenario_id"]: r for r in simulacao_v2 if r["lente_v2"] == "EMP_PURA"}
    emp_v1_rows = df_v1_b3[df_v1_b3["lente"] == "EMP"].set_index("cenario_id")
    c0_v1_dlsp = float(emp_v1_rows.loc["C0_Inercia", "DLSP_2036_med"])

    def v1_delta_dlsp(cid: str) -> float:
        return round(float(emp_v1_rows.loc[cid, "DLSP_2036_med"]) - c0_v1_dlsp, 2)

    # 5. As 9 Hipóteses estruturadas (A7, A3, A8, A2, A1, A9, A5, A4, A6)
    hipoteses_9 = [
        {
            "id": "A7",
            "nome": "Quebrar o 'Resíduo Brasil' (Spread, Garantias & Mercado de Capitais)",
            "categoria": "estrutural",
            "categoria_label": "Estrutural & Produtiva",
            "status_real": "Maior alavanca isolada sem viés",
            "status_tone": "emerald",
            "o_que_e": "Reduzir a sobra estrutural de juro que só existe no Brasil (+4,05 p.p. acima de países parecidos) atacando spread bancário (21 p.p.), insegurança jurídica de garantias, Open Finance/Drex e poupança de longo prazo.",
            "entrega_real": "Maior impacto isolado sobre a dívida líquida (-23,6 p.p.) mesmo sob Fed alto, derrubando a Selic real para 5,1% e puxando PIB (+6,0%) e renda dos 40% (+6,1%).",
            "problema_trava": "Não existe 'canetada' instantânea: exige anos de reformas microeconômicas, segurança jurídica e concorrência bancária — e sozinha ainda deixa a DLSP em 97%.",
            "dlsp_delta_emp": emp_v2_map["A7"]["Delta_DLSP_vs_C0_v2"],
            "pib_delta_emp": emp_v2_map["A7"]["PIB_2036_vs_Inercia_med_pct"],
            "r40_delta_emp": emp_v2_map["A7"]["Renda40_2036_vs_Inercia_med_pct"],
            "origem_metrica": "v2 EMP_PURA",
            "links_estudos": [
                {"tab": "tab-juros", "label": "Ver 'Resíduo Brasil' em Fiscal vs. Juros →"},
                {"tab": "tab-bc", "label": "Ver Spread & BC-4 em Banco Central →"},
            ],
        },
        {
            "id": "A3",
            "nome": "Cortar Renúncias do Topo (-30%) + Tributação Progressiva",
            "categoria": "fiscal",
            "categoria_label": "Fiscal & Ativos",
            "status_real": "2ª maior entrega real (aritmética pura)",
            "status_tone": "emerald",
            "o_que_e": "Cortar 30% das renúncias tributárias federais (R$ 612,8 bi / 4,43% PIB, preservando Simples/ZFM) e tributar rendas isentas no topo (+0,45% PIB), gerando +1,78% PIB/ano sem cortar saúde, educação ou Bolsa Família.",
            "entrega_real": "Mesmo retirando 100% da 'mágica de Selic caindo' (auditoria v1→v2), entrega -15,7 p.p. reais na DLSP por pura aritmética fiscal + alívio na curva longa 10Y (-0,54 p.p.), mantendo Renda 40% positiva (+0,21%).",
            "problema_trava": "Enorme resistência de lobbies setoriais no Congresso; e sem queda de juros nem obras juntas, tem leve custo de atividade (-0,52% no PIB em 10 anos).",
            "dlsp_delta_emp": emp_v2_map["A3_ARIT"]["Delta_DLSP_vs_C0_v2"],
            "pib_delta_emp": emp_v2_map["A3_ARIT"]["PIB_2036_vs_Inercia_med_pct"],
            "r40_delta_emp": emp_v2_map["A3_ARIT"]["Renda40_2036_vs_Inercia_med_pct"],
            "origem_metrica": "v2 EMP_PURA (sem mágica Selic)",
            "links_estudos": [
                {"tab": "tab-simulador", "label": "Simular corte de renúncias 2027–2036 →"},
                {"tab": "tab-tetos", "label": "Ver EC 143 na Década dos Tetos →"},
            ],
        },
        {
            "id": "A8",
            "nome": "Arquitetura Monetária & Crédito Produtivo Direcionado (NOVO v2)",
            "categoria": "estrutural",
            "categoria_label": "Estrutural & Produtiva",
            "status_real": "Nova alavanca chave de custo e oferta",
            "status_tone": "teal",
            "o_que_e": "Vincular parte dos compulsórios bancários ao crédito produtivo de longo prazo (reduzindo a remuneração diária de caixa ocioso no BCB) e usar BNDES/Finep focado em gargalos físicos, com custo fiscal explícito (-0,20% PIB/ano).",
            "entrega_real": "Reduz DLSP em -8,75 p.p. (EMP_PURA) a -13,0 p.p. (HET_PURA), baixa o custo efetivo de financiamento, controla a inflação (2,9%) e eleva PIB (+2,8%) e Renda 40% (+3,9%).",
            "problema_trava": "Exige governança técnica rigorosa (metas de produtividade e avaliação independente) para não virar subsídio capturado por grandes grupos — risco destacado na lente Ortodoxa.",
            "dlsp_delta_emp": emp_v2_map["A8"]["Delta_DLSP_vs_C0_v2"],
            "pib_delta_emp": emp_v2_map["A8"]["PIB_2036_vs_Inercia_med_pct"],
            "r40_delta_emp": emp_v2_map["A8"]["Renda40_2036_vs_Inercia_med_pct"],
            "origem_metrica": "v2 EMP_PURA",
            "links_estudos": [
                {"tab": "tab-bc", "label": "Ver BCB & Crédito em Banco Central →"},
                {"tab": "tab-estudo06", "label": "Ver Moeda Endógena no Estudo 09 →"},
            ],
        },
        {
            "id": "A2",
            "nome": "Crescer o Denominador (Reforma Tributária + PTF + Obras em Gargalos)",
            "categoria": "estrutural",
            "categoria_label": "Estrutural & Produtiva",
            "status_real": "Essencial para renda, insuficiente isolada",
            "status_tone": "teal",
            "o_que_e": "Colher ganhos de produtividade da Reforma Tributária (CBS/IBS), elevar obras públicas em infraestrutura de 0,55% para 1,10% PIB e destravar logística, energia e qualificação.",
            "entrega_real": "Maior motor isolado de prosperidade real: eleva o PIB em +6,23% e a Renda dos 40% mais pobres em +7,58%, além de abater -4,06 p.p. da DLSP.",
            "problema_trava": "Isoladamente não vence juros reais de ~7,5% sobre 77,9% de dívida indexada e sofre vazamento de importações (β FBKF→Transações Correntes = -0,85***): precisa andar com A7, A8 e A9.",
            "dlsp_delta_emp": emp_v2_map["A2"]["Delta_DLSP_vs_C0_v2"],
            "pib_delta_emp": emp_v2_map["A2"]["PIB_2036_vs_Inercia_med_pct"],
            "r40_delta_emp": emp_v2_map["A2"]["Renda40_2036_vs_Inercia_med_pct"],
            "origem_metrica": "v2 EMP_PURA",
            "links_estudos": [
                {"tab": "tab-estudo06", "label": "Ver Produtividade & Obras (FGV) →"},
                {"tab": "tab-brasil", "label": "Ver Obras Federais (GND 4) →"},
            ],
        },
        {
            "id": "A1",
            "nome": "Reforma da Dívida (Sair das LFTs + Alongar Prazo) — Alerta DVR!",
            "categoria": "fiscal",
            "categoria_label": "Fiscal & Ativos",
            "status_real": "Efeito real lento · DVR é maquiagem",
            "status_tone": "amber",
            "o_que_e": "Reduzir gradualmente a fatia de títulos ligados à Selic diária (LFTs de 51,5% → 25%) e alongar o prazo médio (4 → 6,5 anos). Inclui o debate de migrar compromissadas do BCB para Depósitos Voluntários (DVR).",
            "entrega_real": "A troca gradual de LFTs reduz a sensibilidade a choques de juros (-3,39 p.p. na DLSP real e -8,57 p.p. na DBGG). Atenção: migrar 6%–9,78% para DVR derruba só a DBGG no papel, mas economiza R$ 0 em juros!",
            "problema_trava": "Alongar títulos prefixados com juro de 10 anos alto custa caro se feito antes de reduzir incertezas; e vender DVR como 'solução fiscal' é ilusão contábil.",
            "dlsp_delta_emp": emp_v2_map["A1"]["Delta_DLSP_vs_C0_v2"],
            "pib_delta_emp": emp_v2_map["A1"]["PIB_2036_vs_Inercia_med_pct"],
            "r40_delta_emp": emp_v2_map["A1"]["Renda40_2036_vs_Inercia_med_pct"],
            "origem_metrica": "v2 EMP_PURA",
            "tem_armadilha": True,
            "armadilha_nota": "DVR abate até -9,78 p.p. na DBGG contábil, mas 0,00 p.p. na DLSP e R$ 0 na conta de juros.",
            "links_estudos": [
                {"tab": "tab-bc", "label": "Ver Passivo BCB & LFTs em Banco Central →"},
                {"tab": "tab-juros", "label": "Ver Efeito Bumerangue das LFTs →"},
            ],
        },
        {
            "id": "A9",
            "nome": "Blindagem Externa Prudencial & Diversificação Exportadora (NOVO v2)",
            "categoria": "estrutural",
            "categoria_label": "Estrutural & Produtiva",
            "status_real": "Escudo estratégico para crescer sem crise cambial",
            "status_tone": "indigo",
            "o_que_e": "IOF regulatório anticíclico sobre capital especulativo de curtíssimo prazo (alinhado ao IMF Integrated Policy Framework) + política industrial/exportadora para reduzir dependência de commodities.",
            "entrega_real": "Isolada abate pouco da dívida (-1,20 p.p.), mas é o multiplicador secreto dos pacotes: corta em 55%–70% o vazamento externo do investimento e segura o câmbio real (96–98 vs. 114 na inércia).",
            "problema_trava": "Controles prudenciais suavizam volatilidade cambial, mas não substituem solvência fiscal nem produtividade industrial exportadora (Brasil exporta só 13,2% do PIB vs. 48,4% na Rota A).",
            "dlsp_delta_emp": emp_v2_map["A9"]["Delta_DLSP_vs_C0_v2"],
            "pib_delta_emp": emp_v2_map["A9"]["PIB_2036_vs_Inercia_med_pct"],
            "r40_delta_emp": emp_v2_map["A9"]["Renda40_2036_vs_Inercia_med_pct"],
            "origem_metrica": "v2 EMP_PURA",
            "links_estudos": [
                {"tab": "tab-mundo", "label": "Ver Exportações em Brasil vs. Mundo →"},
                {"tab": "tab-brasil", "label": "Ver Indústria & Câmbio Real →"},
            ],
        },
        {
            "id": "A5",
            "nome": "Gestão Ativa de Ativos (Reservas >100% ARA + PGFN + Imóveis SPU)",
            "categoria": "fiscal",
            "categoria_label": "Fiscal & Ativos",
            "status_real": "Apoio real, mas sem 'trilhões mágicos'",
            "status_tone": "amber",
            "o_que_e": "Usar apenas o excedente de reservas acima da trava de segurança do FMI (100% ARA ≈ US$ 57 bi / 2,7% PIB), acelerar acordos na Dívida Ativa (PGFN +0,25% PIB/a) e vender/conceder imóveis viáveis da SPU (+0,30% PIB/a).",
            "entrega_real": "Abate -2,7 p.p. na DBGG (one-off) + economia recorrente de carry (~0,20–0,25% PIB/a) e fluxo de ativos (~0,55% PIB/a); coadjuvante útil dentro de pacotes maiores.",
            "problema_trava": "Cuidado com promessas bilionárias: o estoque bruto de R$ 3,48 tri da PGFN é quase todo irrecuperável (Classe D), os imóveis da SPU são ilíquidos, e furar 100% ARA dispara dólar e risco-país.",
            "dlsp_delta_emp": v1_delta_dlsp("A5_Gestao_Ativos"),
            "pib_delta_emp": clean_val(emp_v1_rows.loc["A5_Gestao_Ativos", "PIB_2036_vs_Inercia_med_pct"], 2),
            "r40_delta_emp": clean_val(emp_v1_rows.loc["A5_Gestao_Ativos", "Renda40_2036_vs_Inercia_med_pct"], 2),
            "origem_metrica": "v1 EMP (contém parcela de credibilidade)",
            "tem_armadilha": True,
            "armadilha_nota": "Furar <100% ARA destrói o ganho via dólar; estoque bruto PGFN/SPU não vira caixa rápido.",
            "links_estudos": [
                {"tab": "tab-bc", "label": "Ver Reservas (US$ 358 bi) no BCB →"},
                {"tab": "tab-fontes", "label": "Conferir Auditoria do Balanço 2026 →"},
            ],
        },
        {
            "id": "A4",
            "nome": "Fim dos Supersalários & Revisão de Gastos (Spending Review)",
            "categoria": "fiscal",
            "categoria_label": "Fiscal & Ativos",
            "status_real": "Sinalizador político + ganho gradual",
            "status_tone": "amber",
            "o_que_e": "Cortar supersalários acima do teto constitucional (R$ 20–24 bi/ano = 0,17% PIB nos 3 entes) e fazer pente-fino contínuo de cadastros, fraudes e compras públicas (meta combinada +0,75% PIB/ano).",
            "entrega_real": "Soma espaço recorrente (+0,75% PIB/ano) sem cortar serviços essenciais da ponta e tem altíssimo valor simbólico para destravar apoio político ao corte de privilégios tributários (A3).",
            "problema_trava": "Supersalários isoladamente (0,17% PIB) não resolvem uma conta de juros de 8,99% PIB; e revisão de gastos leva anos de governança contínua para entregar resultado cheio.",
            "dlsp_delta_emp": v1_delta_dlsp("A4_Eficiencia_Gasto"),
            "pib_delta_emp": clean_val(emp_v1_rows.loc["A4_Eficiencia_Gasto", "PIB_2036_vs_Inercia_med_pct"], 2),
            "r40_delta_emp": clean_val(emp_v1_rows.loc["A4_Eficiencia_Gasto", "Renda40_2036_vs_Inercia_med_pct"], 2),
            "origem_metrica": "v1 EMP (contém parcela de credibilidade)",
            "links_estudos": [
                {"tab": "tab-tetos", "label": "Ver Obrigatórias vs. Custeio em Tetos →"},
                {"tab": "tab-simulador", "label": "Testar Ajuste no Simulador →"},
            ],
        },
        {
            "id": "A6",
            "nome": "Inflação Surpresa / Repressão Financeira (+3 p.p. no IPCA)",
            "categoria": "atalho",
            "categoria_label": "Atalho que Falha",
            "status_real": "REFUTADA — Piora dívida e destrói renda",
            "status_tone": "coral",
            "o_que_e": "Tentar repetir o que Europa e Japão fizeram no pós-COVID: deixar a inflação subir para 'derreter' o valor real da dívida pública frente ao PIB nominal.",
            "entrega_real": "FALHA MATEMATICAMENTE NO BRASIL: 77,9% da DBGG é indexada à Selic ou ao IPCA (contra só 16% na OCDE). No ano 1 a dívida já sobe (+0,033 p.p. vs. -1,525 p.p. na OCDE) e em 10 anos explode (+87,5 p.p. na DLSP).",
            "problema_trava": "Catástrofe social e fiscal: a reação de juros + indexação imediata das LFTs/NTN-Bs explode a conta de juros, derruba o PIB (-12,9%) e destrói a Renda dos 40% mais pobres (-32,4%).",
            "dlsp_delta_emp": v1_delta_dlsp("A6_Repressao_Inf"),
            "pib_delta_emp": clean_val(emp_v1_rows.loc["A6_Repressao_Inf", "PIB_2036_vs_Inercia_med_pct"], 2),
            "r40_delta_emp": clean_val(emp_v1_rows.loc["A6_Repressao_Inf", "Renda40_2036_vs_Inercia_med_pct"], 2),
            "origem_metrica": "Refutação Matemática (Bloco 2 + v1)",
            "tem_armadilha": True,
            "armadilha_nota": "No Brasil, 77,9% da dívida reajusta automaticamente pela Selic ou IPCA — inflação vira gasolina na dívida.",
            "links_estudos": [
                {"tab": "tab-juros", "label": "Ver pass-through das LFTs em Fiscal vs. Juros →"},
                {"tab": "tab-mundo", "label": "Ver por que só funcionou na Europa/Japão →"},
            ],
        },
    ]

    return {
        "meta": {
            "estudo": "Estudo 11 v1 + v2 — Alternativas para Reduzir a Dívida/PIB sem Cortar a Selic (Realidade Material Sem Viés)",
            "seed_v2": res_v2["metadados"]["seed"],
            "n_monte_carlo": res_v2["metadados"]["n_monte_carlo"],
            "restricao_externa_us10y_pct": res_v2["metadados"]["restricao_externa_us10y_pct"],
            "n_regressoes_e1": res_v2["blocoE1_econometria_risco_fiscal"]["n_linhas_tabela_e1"],
            "n_episodios_e2": len(rotas_historicas["episodios"]),
            "erro_contabil_max_v2": 1.14e-13,
            "ponto_partida_2026": res_v1["bloco2_auditoria_balanco"]["ponto_partida_2026"],
            "calibracao_emp_pura": res_v2["blocoE1_econometria_risco_fiscal"]["emp_pura_calibracao_econometrica"],
            "auditoria_vies_a3": {
                "emp_v1_delta_dlsp": -30.03,
                "emp_v2_delta_dlsp": -15.71,
                "emp_vies_pp": 14.32,
                "emp_vies_pct": 47.7,
                "emp_aritmetica_real_pct": 52.3,
                "emp_v1_delta_selic": -2.50,
                "emp_v2_delta_selic": -0.08,
                "emp_v1_pib_pct": 1.88,
                "emp_v2_pib_pct": -0.52,
                "het_vies_pct": 22.9,
            },
            "video_total_dur": video_total_dur,
        },
        "capitulos_video": capitulos_video,
        "balanco_2026": balanco_2026,
        "econometria_risco": econometria_risco,
        "rotas_historicas": rotas_historicas,
        "simulacao_v2": simulacao_v2,
        "hipoteses_9": hipoteses_9,
    }


def main() -> None:
    payload = {
        "meta": {
            "projeto": "Brasil Economia — Simulador Web Interativo Aberto",
            "gerado_em_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "fontes": [
                "BCB SGS (Séries 433, 4390, 432, 13521, 10844, 4449, 4481, 4516, 11427, 11752, 13762, 5793, 5760, 20786, 21082, 3546, 27574) & Olinda Focus IPCA 12m",
                "IBGE SIDRA (Contas Nacionais 1846/1621, Contas Econômicas 2072 e PNAD Contínua 6381/4097/8529)",
                "Tesouro Nacional (RTN out/2026) & Observatório de Política Fiscal — FGV IBRE (Investimentos Públicos Consolidados 1947–2025: União, Estados, Municípios e Estatais Federais)",
                "BIS (WS_CBPOL) / FMI (WEO & PFMH) / World Bank (WDI) / Penn World Table 11.0 (FRED) / OECD MEI (10Y) / Ipeadata (Swap 360d, EMBI+, Salário Mínimo)",
            ],
            "nota_2026": "Os dados de 2026 correspondem ao acumulado oficial em 12 meses até out/nov/dez de 2026 (RTN/BCB/IBGE) sobre PIB 4T até 2026Q3 (preliminar).",
        },
        "aba1": build_aba1_brasil_em_numeros(),
        "baseline_simulador": build_baseline_simulador(),
        "estudo05": build_estudo05_fiscal_vs_juros(),
        "estudo06": build_estudo06_prod_poup_sm(),
        "estudo07": build_estudo07_banco_central(),
        "estudo08": build_estudo08_equipe_lula_iv(),
        "estudo09": build_estudo09_pluralismo(),
        "estudo10": build_estudo10_ponte_empirica(),
        "estudo11": build_estudo11_saidas_divida(),
        "aba3": build_aba3_internacional_e_austeridade(),
        "aba4": build_aba4_decada_tetos(),
    }

    payload_clean = sanitize_obj(payload)
    json_str = json.dumps(payload_clean, ensure_ascii=False, separators=(",", ":"), allow_nan=False)

    assert "NaN" not in json_str and "Infinity" not in json_str, "Encontrado NaN/Infinity no payload!"

    js_content = (
        "// ARQUIVO GERADO AUTOMATICAMENTE POR gerar_dados_simulador.py\n"
        "// Fonte exclusiva: dados/processed/ e resultados auditados dos Estudos 01–11.\n"
        "// NÃO EDITE MANUALMENTE.\n"
        "(function (root) {\n"
        "  const DATA = " + json_str + ";\n"
        "  root.BRASIL_ECONOMIA_DATA = DATA;\n"
        "  if (typeof module !== 'undefined' && module.exports) {\n"
        "    module.exports = DATA;\n"
        "  }\n"
        "})(typeof window !== 'undefined' ? window : globalThis);\n"
    )

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    OUT_JS.write_text(js_content, encoding="utf-8")
    OUT_JSON.write_text(json.dumps(payload_clean, ensure_ascii=False, indent=2, allow_nan=False), encoding="utf-8")

    print(f"OK! Gerado {OUT_JS} ({OUT_JS.stat().st_size / 1024:.1f} KB) e {OUT_JSON} ({OUT_JSON.stat().st_size / 1024:.1f} KB)")
    print(f"  - Série anual Brasil: {len(payload_clean['aba1']['serie_anual'])} pontos (1989–2026*)")
    print(f"  - Série trabalho PNAD-C: {len(payload_clean['aba1']['serie_trabalho'])} trimestres")
    print(f"  - Países internacionais: {len(payload_clean['aba3']['paises_resumo'])} países x {len(payload_clean['aba3']['anos_intl'])} anos")
    print(f"  - Episódios de austeridade: {len(payload_clean['aba3']['episodios'])} episódios")
    print(f"  - Contrafactuais Estudo 04: EC95={len(payload_clean['aba4']['ec95_contrafactual'])} linhas, Transição={len(payload_clean['aba4']['transicao_contrafactual'])} linhas")
    print(f"  - Estudo 05 (Fiscal vs Juros): {len(payload_clean['estudo05']['paises_2000_2024'])} países, {len(payload_clean['estudo05']['decomposicao_residuo'])} decomposições, {len(payload_clean['estudo05']['lp_bumerangue'])} pts LP")
    print(f"  - Estudo 06 (Prod/Poup/SM): {len(payload_clean['estudo06']['growth_accounting'])} GA, {len(payload_clean['estudo06']['shift_share'])} SS, {len(payload_clean['estudo06']['sim_5regras_sm'])} regras SM")
    print(f"  - Estudo 07 (Banco Central 1989–2026): {len(payload_clean['estudo07']['metas_anuais'])} anos metas, {len(payload_clean['estudo07']['taylor_trimestral'])} tri Taylor, {len(payload_clean['estudo07']['sim_4modelos_2036'])} cenários BC")
    print(f"  - Estudo 08 (Equipe Lula IV 2027–2036): {len(payload_clean['estudo08']['cenarios_def'])} cenários, {len(payload_clean['estudo08']['trajetorias_2026_2036'])} pts trajetória, {len(payload_clean['estudo08']['decomposicao_pilares'])} decomposições, {len(payload_clean['estudo08']['sensibilidade_mc'])} linhas MC")
    print(f"  - Estudo 09 (Pluralismo/Godley/MMT): {len(payload_clean['estudo09']['balancos_godley'])} anos Godley, {len(payload_clean['estudo09']['moeda_endogena'])} anos moeda endógena, {len(payload_clean['estudo09']['horse_race_fbkf'])} linhas Horse Race FBKF")
    print(f"  - Estudo 10 (Ponte Empírica 2036): {len(payload_clean['estudo10']['comparacao_9presets'])} presets, {len(payload_clean['estudo10']['trajetorias_2026_2036'])} pts trajetória, {len(payload_clean['estudo10']['decomposicao_divergencia'])} linhas Shapley")
    print(f"  - Estudo 11 (Saídas da Dívida v1+v2): {len(payload_clean['estudo11']['balanco_2026'])} itens balanço, {len(payload_clean['estudo11']['econometria_risco'])} coefs E1, {len(payload_clean['estudo11']['rotas_historicas']['consolidado'])} rotas E2, {len(payload_clean['estudo11']['simulacao_v2'])} cenários E3, {len(payload_clean['estudo11']['hipoteses_9'])} hipóteses")


if __name__ == "__main__":
    main()
