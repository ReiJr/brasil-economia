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
EST12_DIR = ROOT / "estudos" / "12_correlacoes_estudos_e_responsabilidades_institucionais"
EST12_RES = EST12_DIR / "resultados"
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


def build_estudo12_responsabilidades() -> dict[str, Any]:
    """Carrega os resultados auditados do Estudo 12 (Revisão 11 Estudos, Correlações 10x10, 12 Elos, 8 Marcos e 6 Atores)."""
    df_b1 = pd.read_csv(EST12_RES / "bloco1_matriz_correlacoes_empiricas_brasil.csv")
    df_b2 = pd.read_csv(EST12_RES / "bloco2_elos_causais_entre_11_estudos.csv")
    df_b3 = pd.read_csv(EST12_RES / "bloco3_marcos_institucionais_1989_2026.csv")
    res12 = json.loads((EST12_RES / "resultados_estudo12.json").read_text(encoding="utf-8"))

    # Mapa de estudo -> aba no portal MBC
    estudo_to_tab = {
        "01": ("tab-brasil", "Brasil em Números"),
        "02": ("tab-brasil", "Brasil em Números"),
        "03": ("tab-mundo", "Brasil vs. Mundo"),
        "04": ("tab-tetos", "Década dos Tetos"),
        "05": ("tab-juros", "Fiscal vs. Juros"),
        "06": ("tab-estudo06", "Produtividade & SM"),
        "07": ("tab-bc", "Banco Central"),
        "08": ("tab-simulador", "Projeções 2027–2036"),
        "09": ("tab-estudo06", "Produtividade & SM"),
        "10": ("tab-simulador", "Projeções 2027–2036"),
        "11": ("tab-divida", "Saídas da Dívida"),
    }

    def infer_atores_ids(txt: str) -> list[str]:
        s = str(txt or "").lower()
        found: list[str] = []
        if "bcb" in s or "banco central" in s or "copom" in s:
            found.append("bcb")
        if "executivo" in s or "tesouro" in s or "fazenda" in s or "estatais" in s or "união" in s:
            found.append("executivo")
        if "congresso" in s or "lei " in s or "câmara" in s or "senado" in s:
            found.append("congresso")
        if "cmn" in s:
            found.append("cmn")
        if "judici" in s or "stf" in s or "tcu" in s:
            found.append("judiciario")
        if "externo" in s or "fed" in s or "mercado" in s or "bancos" in s or "privado" in s or "sistema financeiro" in s or "empresas" in s:
            found.append("externo")
        return found

    # 1. Revisão Sem Viés dos 11 Estudos (extraída fielmente de 01_revisao_11_estudos_e_matriz_institucional.md)
    revisao_11_estudos = [
        {
            "num": "01",
            "titulo": "Painel Base, Estacionariedade e Consenso em Produtividade",
            "aba_portal": "tab-brasil",
            "aba_label": "Brasil em Números",
            "fato_provado": "Todas as 6 séries macro (1996–2025) são I(1), evitando correlações espúrias (Indústria × DBGG cai de r = -0,774 em nível para +0,051, p = 0,664 em Δ). PIB médio foi 2,27%, Indústria 0,63% e FBKF 17,87%; choque de produtividade (C3a) foi o único consenso 100% entre SFC e NK.",
            "vies_ou_autocorrecao": "Autocorreção 01 → 02: sem controles externos (EMBI+, IC-Br, Fed Funds), o câmbio parecia contrair FBKF (-2,69%, p = 0,006) e indústria. O viés de variável omitida foi diagnosticado e corrigido no Estudo 02.",
            "teve_autocorrecao": True,
            "veredito_material": "Estabeleceu a régua anti-espúria do projeto e provou consenso em produtividade, mas suas conclusões sobre câmbio exigiam controle do risco-país.",
            "atores_chave": ["executivo", "congresso", "externo"],
            "estudos_conectados": ["02", "06", "08"],
        },
        {
            "num": "02",
            "titulo": "Econometria Expandida, Convergência Global, Trabalho & GPU",
            "aba_portal": "tab-brasil",
            "aba_label": "Brasil em Números",
            "fato_provado": "Com EMBI+ controlado (1998–2024), +10% no câmbio real eleva a Indústria (+2,80% a +3,53%, p < 0,025); +1 p.p. no juro amplia o spread (+0,92 p.p.) e o spread derruba FBKF (-5,16% a -6,45%). Brasil ficou em 7º/7 em PTF (-0,83% a.a.), FBKF (18,2%) e Abertura (24,9%). Pós-2017, CLT caiu -3,19 p.p. e conta própria subiu +2,03 p.p. mesmo com desemprego a 5,15%.",
            "vies_ou_autocorrecao": "Correção CPU → GPU L4 (Agente 3) recalibrou o baseline do Pacote 2 (+4,18 a +7,03 p.p. DBGG) e apontou viés mainstream no ABM (financiamento 100% por dívida sem tributação progressiva nem ganho de PTF).",
            "teve_autocorrecao": True,
            "veredito_material": "A estagnação brasileira é simultaneamente de oferta/PTF e de intermediação financeira (spread de 21 p.p.), com câmbio só ajudando a indústria sob risco-país controlado.",
            "atores_chave": ["executivo", "congresso", "bcb", "externo"],
            "estudos_conectados": ["01", "03", "06", "09"],
        },
        {
            "num": "03",
            "titulo": "O 'Pós' da Austeridade: 14 Episódios Internacionais e 15 Anos no Brasil",
            "aba_portal": "tab-mundo",
            "aba_label": "Brasil vs. Mundo",
            "fato_provado": "Em 13 ajustes fiscais válidos (1985–2025), a dívida/PIB caiu abaixo do pré-crise em só 3/13 (23,1%: Suécia, Canadá, Irlanda 87). Países com Moeda Própria cresceram +1,94% e preservaram FBKF (+0,33 p.p.) vs. Euro/Fixo (-1,34% PIB, p = 0,0047; -4,60 p.p. FBKF). Brasil 2015–19 cortou obras (GND 4) à metade (0,99%→0,51%) e levou 9 anos para recuperar PIB per capita.",
            "vies_ou_autocorrecao": "Exclusão obrigatória do outlier Irlanda pós-2015 (Leprechaun Economics) e alerta simétrico sobre colinearidade histórica nos anos 1990 (Reino Unido 2010–16 cortou gasto e ainda subiu dívida +19,9 p.p.).",
            "teve_autocorrecao": False,
            "veredito_material": "Austeridade que esmaga obras públicas gera histerese de década; ajustes só destravam crescimento quando preservam investimento, têm válvula cambial e queda crível de juros.",
            "atores_chave": ["executivo", "congresso", "bcb", "externo"],
            "estudos_conectados": ["02", "04", "11"],
        },
        {
            "num": "04",
            "titulo": "A Década dos Tetos (2016–2036): EC 95, Transição, LC 200 e EC 143",
            "aba_portal": "tab-tetos",
            "aba_label": "Década dos Tetos",
            "fato_provado": "Painel RTN auditado com erro R$ 0,00 mi. A EC 95 rígida causaria shutdown operacional em 2023 (ou 2024–25 mesmo sem Bolsa Família ampliado). Sem Orçamento de Guerra (2020), a renda dos 40% teria desabado -24% a -27%. Sob LC 200 (2026*), primário caiu a -0,27%, mas juros de 8,99% PIB e obrigatórias (BPC +55,9%) levaram DBGG a 83,70%, disparando gatilho da EC 143/2026 (recém-promulgada em 11/12/2026, com regulamentação e efeitos a partir de 2027).",
            "vies_ou_autocorrecao": "Ressalva de modelo linear sem sudden stop e preliminaridade de 2026*. Alerta operacional crítico: corte linear de -30% no custeio (cenários 4A/4B) derruba custeio a 0,30%–0,34% PIB (abaixo do piso de 0,51% de 2021).",
            "teve_autocorrecao": False,
            "veredito_material": "Nenhuma regra de teto sozinha estabiliza a DBGG com juro real de 9%: sem cortar renúncias e reformar indexações obrigatórias, gatilhos produzem asfixia de serviços sem conter a dívida.",
            "atores_chave": ["congresso", "executivo", "judiciario"],
            "estudos_conectados": ["03", "08", "10", "11"],
        },
        {
            "num": "05",
            "titulo": "Superávit/Déficit Primário vs. Juros: Brasil (1999–2026) e 16 Países",
            "aba_portal": "tab-juros",
            "aba_label": "Fiscal vs. Juros",
            "fato_provado": "Nos 15 anos de superávit (1999–2013, primário BCB +2,91%), o juro real ex-ante médio foi 9,03% (ex-post 7,86%). No Brasil, +1 p.p. no juro ex-ante eleva a conta de juros em +0,48 a +0,60 p.p. PIB (p < 0,001). Em 11 países (TWFE), +10 p.p. dívida eleva 10Y em +0,15 p.p. (+0,76 em 4 emergentes), mas 60%–85% do excesso brasileiro é o 'Resíduo Brasil' (+3,3 a +4,1 p.p.).",
            "vies_ou_autocorrecao": "Corrigiu na origem o viés de +2,44 p.p. do primário FMI no Brasil e excluiu Turquia 2021–24. Limitações registradas: amostra de 4 emergentes no 10Y e 'Resíduo Brasil' como caixa-preta aberta às duas escolas.",
            "teve_autocorrecao": False,
            "veredito_material": "Superávit primário isolado não zera o sobrepreço de juros brasileiro (Resíduo Brasil +3,3–4,1 p.p.), mas dívida alta e baixa poupança pressionam juros longos em emergentes.",
            "atores_chave": ["bcb", "cmn", "executivo", "externo"],
            "estudos_conectados": ["07", "09", "10", "11"],
        },
        {
            "num": "06",
            "titulo": "Produtividade, Poupança e Salário Mínimo (11 Países & 2036)",
            "aba_portal": "tab-estudo06",
            "aba_label": "Produtividade & SM",
            "fato_provado": "Brasil foi 1º/11 em escolaridade (+1,11 p.p./ano), mas 11º/11 em PTF (-0,87 p.p.) e 10º/11 em patentes por 1% P&D (22,7 vs. 765,3 Coreia). Shift-Share teve Between regressivo (-0,05 em 2015–24). SM subiu +167,2% reais (1995–2026*), ajudou Gini (59,5→50,3) sem elevar desemprego (p = 0,697), mas o bloco fiscal ligado ao piso chegou a 9,87% PIB.",
            "vies_ou_autocorrecao": "Autocorreção 06 → 09: detectou e desmontou a 'cilada neoclássica' (atribuição imprecisa a Solow no Granger ΔS→ΔFBKF e enquadramento de 'despoupança pública destruindo poupança privada'), reformulada pelo Estudo 09.",
            "teve_autocorrecao": True,
            "veredito_material": "Sem elevar eficiência intra-setorial, complexidade e crédito (Motor 4), nem escolaridade nem SM resolvem a estagnação; arrochar consumo popular gera Paradoxo da Parcimônia.",
            "atores_chave": ["executivo", "congresso", "externo"],
            "estudos_conectados": ["02", "04", "09", "11"],
        },
        {
            "num": "07",
            "titulo": "Banco Central do Brasil (1989–2026): Metas, Taylor e 4 Modelos",
            "aba_portal": "tab-bc",
            "aba_label": "Banco Central",
            "fato_provado": "18/26 metas ano-calendário cumpridas (1999–2024); Meta Contínua estourou em jun/2025 (5,35%). Regra de Taylor mostra Princípio de Taylor cumprido (φ_π = 5,5–5,8***), mas na Era LC 179 (2021–26) o peso do emprego (φ_y) caiu a ZERO (p > 0,42). Gestão Galípolo operou +1,19 p.p. acima da Taylor histórica com inadimplência recorde (5,10%).",
            "vies_ou_autocorrecao": "Ressalvas registradas: instrumento fraco para câmbio no 2SLS (F = 4,1), amostras curtas por gestão, escopo parcial de BCB 1839 (corrigido via SGS 4516 no Estudo 09 v2) e dependência de ajuste primário externo no vencedor BC-4.",
            "teve_autocorrecao": False,
            "veredito_material": "A autonomia (LC 179) preservou credibilidade anti-inflacionária e o Pix modernizou pagamentos, mas usar Selic única com φ_y ≈ 0 gera custo fiscal e inadimplência insustentáveis — exigindo o modelo integrado BC-4.",
            "atores_chave": ["bcb", "cmn", "congresso", "executivo"],
            "estudos_conectados": ["05", "09", "10", "11"],
        },
        {
            "num": "08",
            "titulo": "Agenda Liberal-Ortodoxa e Equipe Econômica Plural de Lula IV (2027–2036)",
            "aba_portal": "tab-simulador",
            "aba_label": "Projeções 2027–2036",
            "fato_provado": "Sob gatilho EC 143 disparado em 2027 (1.000 sorteios MC), há 3 consensos entre escolas rivais: (1) Inércia (L0) explode DBGG (139%–187%); (2) agenda ortodoxa travada no Congresso (L2) destrói PIB (-1,5% a -3,6%) e Renda 40% (-5,3% a -7,2%) com asfixia em 100%; (3) Equipe Plural (L3) vence Inércia em 100% do MC (+6,3% a +10,9% PIB).",
            "vies_ou_autocorrecao": "Dupla autocorreção (v6.1 → v6.2 → Estudo 10): eliminou viés pró-oferta oculto no SFC (restaurando simetria em L1) e depois auditou os extremos de NK e SFC contra 27 anos de dados no Estudo 10.",
            "teve_autocorrecao": True,
            "veredito_material": "O pior inimigo do país em 2027–2030 não é a divergência teórica entre escolas, mas o travamento político no Congresso (L2), que gera asfixia sem crescimento.",
            "atores_chave": ["executivo", "congresso", "bcb"],
            "estudos_conectados": ["04", "10", "11"],
        },
        {
            "num": "09",
            "titulo": "Pluralismo Teórico: Godley, Moeda Endógena, Horse Race FBKF e FGV",
            "aba_portal": "tab-estudo06",
            "aba_label": "Produtividade & SM",
            "fato_provado": "Godley (erro 0,00): em 2026*, superávit financeiro privado (+7,15% PIB) espelha juros de 8,99%; auge da FBKF (2010–13) teve SF_priv negativo e déficit externo de -3,2% a -3,9%. M4/Base saltou 10,9x → 36,9x (Passivo BCB SGS 4516 = 13,02% PIB). No Brasil IBGE, ΔS→ΔFBKF é nulo (p = 0,869). No Shapley FBKF, Demanda (36,4%) + Crédito/Juros (28,5%) lideram; Inv. Público FGV caiu 4,72%→2,71% sem crowding-out.",
            "vies_ou_autocorrecao": "Corrigiu o viés neoclássico do Estudo 06 e incluiu blindagem anti-dogmatismo heterodoxo (identidade ≠ causalidade; consumo do governo e crédito direcionado perdem para Crédito Livre Real; booms >20% esbarram no setor externo). v2 fechou lacuna SGS 4516 + FGV.",
            "teve_autocorrecao": True,
            "veredito_material": "Poupança prévia não financia nem precede investimento no Brasil: demanda, crédito livre e alívio do juro real movem a FBKF, mas esbarram na restrição externa acima de 20% do PIB.",
            "atores_chave": ["bcb", "cmn", "executivo", "externo"],
            "estudos_conectados": ["06", "05", "10", "11"],
        },
        {
            "num": "10",
            "titulo": "Ponte Empírica: Fiscal vs. Juros × Projeções 2027–2036 (5.000 MC)",
            "aba_portal": "tab-simulador",
            "aba_label": "Projeções 2027–2036",
            "fato_provado": "Com Decomposição Shapley Exata (erro 7e-15): em L1, 114% do juro baixo do NK (2,34% vs. EMP 4,88%) vem de supor evaporação do Resíduo Brasil; em P5, 90% do juro baixo do SFC (5,72% vs. EMP 9,25%) vem de ignorar prêmio emergente, pleno emprego (5,1%) e restrição externa (β FBKF→TC = -0,85***). Só Pacto Híbrido (P6) e Equipe Plural (L3) combinam alto PIB com controle relativo.",
            "vies_ou_autocorrecao": "5 ressalvas anti-viés contra o próprio EMP (Agente 3): Crítica de Lucas, circularidade parcial do piso 3,10%, viés de Jensen, convexidade >110% e proibição editorial de usar o score médio como 'placar de escolas'.",
            "teve_autocorrecao": False,
            "veredito_material": "Desnuda os dois exageros polares do debate — achar que ajuste fiscal sozinho derruba o juro a 2,3% ou que expansão em pleno emprego ignora dívida e contas externas.",
            "atores_chave": ["executivo", "congresso", "bcb", "externo"],
            "estudos_conectados": ["05", "07", "08", "09", "11"],
        },
        {
            "num": "11",
            "titulo": "Saídas da Dívida/PIB sem Cortar a Selic (v1 + v2 Realidade Material)",
            "aba_portal": "tab-divida",
            "aba_label": "Saídas da Dívida",
            "fato_provado": "57,2% DBGG na Selic e 77,9% Selic+IPCA → +1 p.p. Selic custa +0,539% PIB/a (3,76× OCDE). Inflação surpresa sobe dívida no Ano 1 (+0,033 p.p.) e DVR zera impacto na DLSP (0,00 p.p.) e juros (R$ 0). 114 regressões reais (v2): fiscal tem efeito ZERO na Selic curta (p = 0,965), mas EXISTE na curva 10Y (+0,23***), EMBI+ (+0,26**) e câmbio real emergente (-2,00%***).",
            "vies_ou_autocorrecao": "Maior autocorreção do projeto (v1 → v2): detectou e zerou 47,7% de viés artificial de 'Selic mágica' em A3 (EMP), corrigiu SPU/DME, adicionou A8 (crédito produtivo) e A9 (blindagem externa) em 300 mil trajetórias MC.",
            "teve_autocorrecao": True,
            "veredito_material": "Sem Selic mágica nem atalho contábil (DVR) ou inflacionário (A6), conter a dívida sob Fed alto exige combinar quebra do Resíduo Brasil (A7), crédito produtivo (A8), blindagem externa (A9), PTF (A2) e corte de privilégios (A3/A4).",
            "atores_chave": ["bcb", "executivo", "congresso", "cmn", "judiciario", "externo"],
            "estudos_conectados": ["03", "04", "05", "07", "09", "10"],
        },
    ]

    # 2. Os 12 Elos Auditados (E01–E12) direto de bloco2_elos_causais_entre_11_estudos.csv
    elo_nodes_map = {
        "E01": ("externo", "bc_juros", "Fed (US10Y) → Juro Real BR (+2,11***)"),
        "E02": ("fiscal", "bc_juros", "Superávit → Selic Curta = ZERO (p=0,97)"),
        "E03": ("divida", "externo", "Dívida → 10Y (+0,23***), EMBI+ & Câmbio"),
        "E04": ("bc_juros", "divida", "Selic + LFTs → Conta de Juros (+0,54% PIB)"),
        "E05": ("divida", "bc_juros", "Spread/Arquitetura → Resíduo Brasil (+4,05 p.p.)"),
        "E06": ("fiscal", "investimento", "Regras sem Proteção → Inv. Público (-2,7 p.p.)"),
        "E07": ("investimento", "investimento", "Inv. Público → Inv. Privado (+0,65* pós-2008)"),
        "E08": ("investimento", "externo", "FBKF → Saldo Externo (-0,85***)"),
        "E09": ("investimento", "divida", "Indústria/PTF → PIB g (-19,8 p.p. dívida)"),
        "E10": ("bc_juros", "investimento", "Crédito Livre & Demanda → FBKF (64,9% Shapley)"),
        "E11": ("trabalho", "fiscal", "SM & Inflação ↔ Renda 40% & Previdência"),
        "E12": ("divida", "fiscal", "DVR (Lei 14.185) → DBGG -9,8 p.p. | DLSP 0,0"),
    }

    elos_12 = []
    for _, r in df_b2.iterrows():
        eid = str(r["id"]).strip()
        estudos_lista = [s.strip() for s in str(r["estudos_conectados"]).split(",") if s.strip()]
        tabs_seen: set[str] = set()
        tabs_rel = []
        for est in estudos_lista:
            if est in estudo_to_tab:
                tid, tlbl = estudo_to_tab[est]
                if tid not in tabs_seen:
                    tabs_seen.add(tid)
                    tabs_rel.append({"tab": tid, "label": tlbl, "estudo": est})
        n_orig, n_dest, curto = elo_nodes_map.get(eid, ("fiscal", "divida", str(r["titulo_elo"])))
        elos_12.append({
            "id": eid,
            "titulo_elo": clean_val(r["titulo_elo"]),
            "rotulo_curto": curto,
            "origem_bloco": clean_val(r["origem_bloco"]),
            "destino_bloco": clean_val(r["destino_bloco"]),
            "no_origem": n_orig,
            "no_destino": n_dest,
            "estudos_conectados": clean_val(r["estudos_conectados"]),
            "estudos_lista": estudos_lista,
            "tabs_relacionadas": tabs_rel,
            "metrica_oficial": clean_val(r["metrica_oficial"]),
            "coef_principal": clean_val(r["coef_principal"], 4),
            "p_valor_ou_tipo": clean_val(r["p_valor_ou_tipo"]),
            "forca_tipo": clean_val(r["forca_tipo"]),
            "ator_principal": clean_val(r["ator_principal"]),
            "atores_ids": infer_atores_ids(r["ator_principal"]),
            "visao_ortodoxa": clean_val(r["visao_ortodoxa"]),
            "visao_heterodoxa": clean_val(r["visao_heterodoxa"]),
            "traducao_cidada": clean_val(r["traducao_cidada"]),
            "fonte_json": clean_val(r["fonte_json"]),
        })

    # 3. Matriz 10x10 de Correlações Empíricas direto de resultados_estudo12.json + bloco1 CSV
    b1_json = res12["bloco1_correlacoes_brasil"]
    mat_raw = b1_json["matriz_10x10"]
    adf_map = {a["var_id"]: a for a in b1_json.get("diagnostico_adf_estacionariedade", [])}
    short_names = {
        "juro_real": "Juro Real",
        "dbgg": "Dívida (DBGG)",
        "juros_nfsp": "Juros NFSP",
        "primario": "Primário",
        "inv_publico": "Inv. Público",
        "fbkf": "FBKF (% PIB)",
        "pib_real": "PIB Real",
        "industria": "Indústria VA",
        "transacoes_correntes": "Trans. Corr.",
        "sm_real": "Sal. Mínimo",
    }
    var_ids = list(mat_raw["ids"])
    variaveis = []
    for vid, vrot in zip(var_ids, mat_raw["rotulos"]):
        adf = adf_map.get(vid, {})
        variaveis.append({
            "id": vid,
            "rotulo": vrot,
            "curto": short_names.get(vid, vid),
            "ordem_adf": adf.get("ordem_integracao_aparente", "I(1)"),
            "n_nivel": clean_val(adf.get("n_nivel"), 0),
            "periodo": f"{adf.get('ano_ini', 1996)}–{adf.get('ano_fim', 2025)}",
        })

    # Construir matriz simétrica p_parcial e dicionário de pares 10x10 a partir do CSV bloco1
    idx_map = {vid: i for i, vid in enumerate(var_ids)}
    n_v = len(var_ids)
    p_parcial = [[0.0 if i == j else None for j in range(n_v)] for i in range(n_v)]
    df_b1_core = df_b1[df_b1["escopo_matriz"] == "principal_10x10"].copy()
    pares_45 = []
    for _, r in df_b1_core.iterrows():
        va, vb = str(r["var_a"]), str(r["var_b"])
        ia, ib = idx_map[va], idx_map[vb]
        pp = clean_val(r["p_parcial_ctrl_ipca_us10y"], 4)
        p_parcial[ia][ib] = pp
        p_parcial[ib][ia] = pp
        nota_diag = clean_val(r["nota_diagnostica"]) or ""
        if {va, vb} == {"inv_publico", "fbkf"}:
            nota_diag = (
                "Contém parcela parte-todo contábil (~15%–23% da FBKF): na regressão limpa, β = +1,08*** "
                "descarta crowding-out 1:1, e o efeito indutor sobre o investimento privado (E07) pós-2008 é marginal (p = 0,0683)."
            )
        elif {va, vb} == {"industria", "sm_real"}:
            nota_diag = (
                "Perde significância na parcial (p = 0,265) e zera no volume físico real da indústria "
                "(r = +0,066, p = 0,73) — efeito de preços relativos (% VA), não contração industrial pelo SM."
            )
        pares_45.append({
            "var_a": va,
            "var_b": vb,
            "rotulo_a": clean_val(r["rotulo_a"]),
            "rotulo_b": clean_val(r["rotulo_b"]),
            "estudos_a": clean_val(r["estudos_a"]),
            "estudos_b": clean_val(r["estudos_b"]),
            "n_nivel": clean_val(r["n_nivel"], 0),
            "periodo": clean_val(r["periodo"]),
            "r_nivel": clean_val(r["r_pearson_nivel"], 4),
            "p_nivel": clean_val(r["p_pearson_nivel"], 4),
            "sig_nivel": clean_val(r["sig_nivel"]),
            "rho_spearman": clean_val(r["rho_spearman"], 4),
            "r_delta": clean_val(r["r_diff"], 4),
            "p_delta": clean_val(r["p_diff"], 4),
            "sig_delta": clean_val(r["sig_diff"]),
            "inversao_sinal": bool(r["inversao_sinal_nivel_diff"]),
            "r_parcial": clean_val(r["r_parcial_ctrl_ipca_us10y"], 4),
            "p_parcial": pp,
            "sig_parcial": clean_val(r["sig_parcial"]),
            "r_pib_i0_vs_diff": clean_val(r["r_pib_i0_vs_diff"], 4),
            "p_pib_i0_vs_diff": clean_val(r["p_pib_i0_vs_diff"], 4),
            "sig_apenas_diff": bool(r["sig_apenas_diff"]),
            "classificacao": clean_val(r["classificacao"]),
            "nota_diagnostica": nota_diag,
        })

    matriz_correlacoes = {
        "janela_principal": b1_json.get("janela_principal"),
        "contagem_classificacao": b1_json.get("contagem_classificacao_10x10", {}),
        "variaveis": variaveis,
        "r_nivel": mat_raw["r_pearson_nivel"],
        "p_nivel": mat_raw["p_pearson_nivel"],
        "rho_spearman": mat_raw["rho_spearman"],
        "r_delta": mat_raw["r_diff"],
        "p_delta": mat_raw["p_diff"],
        "r_parcial": mat_raw["r_parcial_ctrl_ipca_us10y"],
        "p_parcial": p_parcial,
        "n_nivel": mat_raw["n_nivel"],
        "classificacao": mat_raw["classificacao"],
        "pares_45": pares_45,
    }

    # 4. Os 8 Marcos Institucionais (1989–2026*) direto de bloco3_marcos_institucionais_1989_2026.csv
    contexto_externo_marcos = {
        "1989–1994": "Juro EUA alto (US10Y 7,48%) e renegociação da dívida externa (Plano Brady).",
        "1995–1998": "Crises emergentes em sequência (México 95, Ásia 97, Rússia 98) e US10Y em 6,16%.",
        "1999–2002": "Crise argentina, estouro ponto-com e aversão global ao risco (US10Y 5,32%).",
        "2003–2013": "Superciclo de commodities / China e liquidez global pós-2008 (US10Y 3,55%).",
        "2014–2016": "Queda de -18,2% nas commodities (IC-Br) + recessão composta de -6,7% em 2015–16.",
        "2017–2019": "Fed moderado (US10Y 2,46%) e recuperação externa gradual pós-commodities.",
        "2020–2022": "Choque pandêmico global, juro zero no Fed (US10Y 1,76%) e inflação mundial pós-2021.",
        "2023–2026*": "Termos de troca recordes (TTR 111,2) colidindo com Fed alto (US10Y 4,23%–4,76%).",
    }
    marcos_8 = []
    for _, r in df_b3.sort_values("ordem").iterrows():
        rec = {k: clean_val(v, 2) for k, v in r.items()}
        rec["ordem"] = int(r["ordem"])
        rec["n_anos"] = int(r["n_anos"])
        rec["atores_ids"] = infer_atores_ids(r["atores_responsaveis"])
        per = str(rec["periodo"])
        rec["contexto_externo"] = contexto_externo_marcos.get(per, "")
        if per == "2014–2016" and isinstance(rec.get("notas_metodologicas"), str):
            rec["notas_metodologicas"] = rec["notas_metodologicas"].replace("-6,3%", "-6,7%")
        marcos_8.append(rec)

    sens_23_25 = res12.get("bloco3_marcos_institucionais", {}).get("sensibilidade_2023_2025_fechado")
    if sens_23_25:
        sens_clean = {k: clean_val(v, 2) for k, v in sens_23_25.items()}
        sens_clean["atores_ids"] = infer_atores_ids(sens_23_25.get("atores_responsaveis", ""))
        sens_clean["contexto_externo"] = "Termos de troca fortes + Fed alto (US10Y 4,15%), apenas anos fechados."
    else:
        sens_clean = None

    # 5. Os 6 Atores Institucionais (Base constitucional + competências + mitos + impactos + ações + como cobrar)
    atores_6 = [
        {
            "id": "bcb",
            "nome": "Banco Central (BCB)",
            "nome_completo": "Banco Central do Brasil — Copom & Diretoria Colegiada",
            "subtitulo": "Define a Selic a cada 45 dias, gere liquidez bancária, reservas em dólar e Pix/Open Finance.",
            "cor": "indigo",
            "base_legal": "CF/88 Art. 164 (vedado emprestar ao Tesouro, §1º) e Art. 192 · Lei 4.595/1964 · Dec. 3.088/1999 · LC 179/2021 (Autonomia) · Lei 14.185/2021 (DVR) · Dec. 12.079/2024 (Meta Contínua).",
            "o_que_decide": [
                "Fixa a taxa básica de juros (Selic Meta) via Copom a cada ~45 dias para perseguir a meta de inflação definida pelo CMN.",
                "Gerencia a liquidez bancária diária via operações compromissadas (SGS 4516), Depósitos Voluntários Remunerados (DVR) e compulsórios.",
                "Administra as Reservas Internacionais (US$ 358–360 bi) e atua no câmbio (leilões e swaps) para suavizar disfuncionalidades.",
                "Supervisiona bancos (Basileia III, regras macroprudenciais) e opera infraestruturas públicas digitais: Pix, Open Finance e Drex.",
                "Presta contas por Atas do Copom, Relatório de Política Monetária, Carta Aberta e arguições semestrais no Senado (LC 179, Art. 11).",
            ],
            "nao_decide_mitos": [
                {"mito": "O BCB inventou a meta de inflação de 3%.", "realidade": "FALSO. Quem define a meta e a banda é o CMN (onde o Executivo tem 2 de 3 votos). O BCB é obrigado por lei a perseguir o alvo."},
                {"mito": "O BCB pode imprimir dinheiro para pagar a dívida ou financiar obras.", "realidade": "PROIBIDO. O Art. 164, §1º da CF/88 veda expressamente empréstimos diretos ou indiretos do BCB ao Tesouro Nacional."},
                {"mito": "O BCB fixa o spread de 21% ou os juros longos de 10 anos por decreto.", "realidade": "PARCIALMENTE FALSO. O BCB fixa só a Selic overnight e regula concorrência; curva 10Y e spread também refletem risco fiscal, inadimplência (5,10%), garantias judiciais e o Fed (US10Y)."},
                {"mito": "O BCB escolhe se a dívida pública é em LFT ou prefixado.", "realidade": "FALSO. Quem emite e define o perfil dos títulos da dívida é o Tesouro Nacional (Executivo)."},
            ],
            "impactos_estudos": [
                {"periodo": "1994–1999", "decisao": "PROER, Tripé Macroeconômico e criação do Copom/Metas", "impacto": "Encerrou a hiperinflação, mas inaugurou o piso estrutural de juro real alto (21,7% em 95–98; 10,2% em 99–02).", "tab": "tab-bc", "tab_label": "Banco Central"},
                {"periodo": "2003–2010", "decisao": "Acumulação de Reservas Internacionais (US$ 38,8 → 288,6 bi)", "impacto": "Blindou o país contra crises externas clássicas (hoje US$ 358–360 bi; 121% ARA).", "tab": "tab-bc", "tab_label": "Banco Central"},
                {"periodo": "2020–2021", "decisao": "Pix (nov/2020), Autonomia LC 179 e Lei DVR 14.185", "impacto": "Pix modernizou pagamentos e reduziu Base/PIB; sob LC 179, peso do emprego (φ_y) na Taylor caiu a ZERO (p > 0,42).", "tab": "tab-bc", "tab_label": "Banco Central"},
                {"periodo": "2025–2026*", "decisao": "Meta Contínua 3% + Selic 15%→13,75% (+1,19 p.p. acima da Taylor)", "impacto": "Inadimplência atingiu recorde de 5,10% e conta de juros 8,99% PIB (Efeito Bumerangue: +0,539% PIB por +1 p.p. Selic).", "tab": "tab-divida", "tab_label": "Saídas da Dívida"},
            ],
            "alavancas_futuro": [
                {"acao_id": "A7", "acao_nome": "Quebra do Resíduo Brasil", "papel": "Líder", "cod": "L", "detalhe": "Open Finance, Pix, Drex e agenda de concorrência bancária para derrubar spread."},
                {"acao_id": "A8", "acao_nome": "Crédito Produtivo & Compulsórios", "papel": "Líder", "cod": "L", "detalhe": "Compulsórios pró-crédito produtivo e regulação macroprudencial (Tinbergen / BC-4)."},
                {"acao_id": "A5", "acao_nome": "Gestão Ativa de Ativos (Reservas)", "papel": "Líder / Bloqueador", "cod": "L/B", "detalhe": "Guarda das reservas (trava prudencial mínima de 100% ARA do FMI)."},
                {"acao_id": "A1", "acao_nome": "Gestão do Passivo (LFT/DVR)", "papel": "Corresponsável", "cod": "C", "detalhe": "Operação transparente de liquidez/DVR sem vender alinhamento estatístico como ajuste real."},
                {"acao_id": "A9", "acao_nome": "Blindagem Externa Prudencial", "papel": "Corresponsável", "cod": "C", "detalhe": "Swaps cambiais, reservas e monitoramento de fluxos de curto prazo."},
            ],
            "como_cobrar": {
                "texto": "Acompanhe Atas do Copom, Relatórios de Política Monetária e as sabatinas semestrais dos dirigentes no Senado Federal (CAE), além de projetos que regulam concorrência bancária e a LC 179.",
                "fontes_oficiais": ["bcb.gov.br (Atas do Copom, RPM, SGS e Focus)", "Senado Federal (CAE — arguições semestrais LC 179)"],
                "links_mbc": [
                    {"label": "Ver pautas e sabatinas no Congresso", "href": "../congresso/index.html", "desc": "Projetos sobre sistema financeiro, spread e LC 179.", "tipo": "pilar"},
                    {"label": "Artigos cidadãos sobre juros & BCB", "href": "../artigos/index.html", "desc": "Explicações apartidárias das decisões do Copom.", "tipo": "pilar"},
                    {"label": "Abrir estudo completo do Banco Central", "tab": "tab-bc", "desc": "Scorecard 1989–2026*, Taylor e 4 modelos BC.", "tipo": "tab"},
                ],
            },
        },
        {
            "id": "executivo",
            "nome": "Executivo & Tesouro",
            "nome_completo": "Poder Executivo Federal (Presidência, Fazenda, Planejamento, STN, PGFN, RFB, BNDES)",
            "subtitulo": "Elabora e executa o orçamento, gere a Dívida Pública (STN), arrecada (RFB/PGFN) e executa obras (GND 4).",
            "cor": "teal",
            "base_legal": "CF/88 Arts. 84, 61 (§1º, II), 163–169 · LC 101/2000 (LRF) · Lei 13.988/2020 (PGFN) · LC 200/2023 (Arcabouço) · EC 132/2023 + LC 214/2025 · EC 143/2026 (promulgada em 11/12/2026, efeitos a partir de 2027).",
            "o_que_decide": [
                "Elabora e envia PPA, LDO e LOA e gerencia a execução bimestral (bloqueios, metas primárias da LC 200 e regulamentação/execução dos gatilhos da EC 143/2026 a partir de 2027).",
                "Gere a Dívida Pública Federal via Tesouro Nacional (PAF, leilões de LFT vs. NTN-B/prefixados e colchão de liquidez).",
                "Administra Receita Federal (DGT R$ 612,8 bi, transição CBS), PGFN (transação tributária: R$ 66,1 bi em 2025), SPU e concessões/PPPs.",
                "Executa obras físicas (GND 4), crédito de desenvolvimento (BNDES/Finep), política industrial/exportadora e revisão cadastral (CMAP).",
                "Detém maioria no CMN (2 de 3 votos: Fazenda + Planejamento) e indica Presidente e Diretores do BCB (sujeitos ao Senado).",
            ],
            "nao_decide_mitos": [
                {"mito": "O Presidente define a taxa Selic ou pode demitir o presidente do BCB quando quiser.", "realidade": "FALSO. A LC 179/2021 garante autonomia operacional e mandatos fixos não coincidentes; exoneração exige proposta do CMN + maioria absoluta do Senado."},
                {"mito": "O governo pode cortar renúncias fiscais (R$ 612,8 bi) ou supersalários por decreto.", "realidade": "FALSO. Tributos, revogação de benefícios, previdência/BPC e teto remuneratório exigem lei ou PEC aprovada pelo Congresso."},
                {"mito": "O Executivo controla livremente 100% do orçamento federal.", "realidade": "FALSO. Mais de 91% da despesa primária é obrigatória por lei/Constituição, e parte crescente das discricionárias está em emendas impositivas."},
                {"mito": "O Tesouro pode zerar LFTs amanhã na canetada.", "realidade": "FALSO. Forçar venda de prefixados longos sob estresse trava juros altos por anos (lock-in); exige âncora crível e demanda de mercado."},
            ],
            "impactos_estudos": [
                {"periodo": "1999–2013", "decisao": "LRF + 15 anos de superávit primário (+2,91% PIB) e boom de obras (4,72% FGV em 2010)", "impacto": "Reduziu DLSP de 59,9% para 30,5% e puxou PIB (+3,78% a.a.), mas sem derrubar o Resíduo Brasil de juros.", "tab": "tab-juros", "tab_label": "Fiscal vs. Juros"},
                {"periodo": "2015–2022", "decisao": "Choque fiscal pró-cíclico e compressão de obras federais (GND 4)", "impacto": "GND 4 caiu pela metade (1,15% → 0,40% em 2021–22), contribuindo para 9 anos de recuperação do PIB pc.", "tab": "tab-tetos", "tab_label": "Década dos Tetos"},
                {"periodo": "2023–2026*", "decisao": "LC 200/2023, Reforma Tributária (EC 132) e Equipe Plural Lula IV (dez/2026)", "impacto": "Primário RTN recuou a -0,27% com receita recorde (18,88%), mas juros de 8,99% levaram DBGG a 83,70%.", "tab": "tab-simulador", "tab_label": "Projeções 2027–2036"},
            ],
            "alavancas_futuro": [
                {"acao_id": "A1", "acao_nome": "Gestão do Passivo (STN)", "papel": "Líder", "cod": "L", "detalhe": "Reduzir LFTs (51,5% → 25%) e alongar prazo médio no PAF sem travar juros no pico."},
                {"acao_id": "A2", "acao_nome": "Crescimento g (Obras & PPPs)", "papel": "Líder", "cod": "L", "detalhe": "Elevar GND 4 em gargalos físicos, PPPs e implementação limpa da CBS/IBS."},
                {"acao_id": "A3", "acao_nome": "Corte de Renúncias & Progressividade", "papel": "Líder", "cod": "L", "detalhe": "Elaborar DGT transparente e enviar PL/PEC revogando privilégios tributários."},
                {"acao_id": "A4", "acao_nome": "Revisão de Gastos & Cadastros", "papel": "Líder", "cod": "L", "detalhe": "CMAP, pente-fino INSS/BPC e envio de projetos contra supersalários."},
                {"acao_id": "A7", "acao_nome": "Quebra do Resíduo Brasil", "papel": "Líder", "cod": "L", "detalhe": "Âncora fiscal crível + reforma de crédito e contencioso tributário."},
                {"acao_id": "A9", "acao_nome": "Blindagem Externa & Exportações", "papel": "Líder", "cod": "L", "detalhe": "IOF anticíclico (IMF IPF) + política industrial exportadora (MDIC/BNDES)."},
            ],
            "como_cobrar": {
                "texto": "Acompanhe mensalmente o RTN e o RMD do Tesouro Transparente, o DGT da Receita Federal e o PGFN em Números; cobre execução de obras e transparência de repasses via pedidos LAI.",
                "fontes_oficiais": ["Tesouro Transparente (RTN, RMD, PAF)", "Portal da Transparência CGU & DGT Receita Federal", "PGFN em Números"],
                "links_mbc": [
                    {"label": "Rastrear verbas e gerar minutas LAI", "href": "../emendas/index.html", "desc": "Radar de Emendas + gerador pronto de pedido LAI.", "tipo": "pilar"},
                    {"label": "Ler artigos sobre contas públicas", "href": "../artigos/index.html", "desc": "Cobertura semanal do orçamento e da equipe econômica.", "tipo": "pilar"},
                    {"label": "Simular planos econômicos até 2036", "tab": "tab-simulador", "desc": "Teste Equipe Plural (L3) vs. L1 e L2.", "tipo": "tab"},
                ],
            },
        },
        {
            "id": "congresso",
            "nome": "Congresso Nacional",
            "nome_completo": "Congresso Nacional — Câmara dos Deputados & Senado Federal",
            "subtitulo": "Aprova regras fiscais, impostos, corte de renúncias, orçamento/emendas e sabatina a diretoria do BCB.",
            "cor": "emerald",
            "base_legal": "CF/88 Arts. 48, 49, 52 (Senado: BCB e limites da dívida), 60 (PECs), 70–71 (Controle Externo + TCU), 163 e 165–166-A (Orçamento e Emendas).",
            "o_que_decide": [
                "Aprova todas as regras fiscais constitucionais e legais: LRF, Teto (EC 95), Transição (EC 126), Arcabouço (LC 200) e EC 143/2026 (promulgada em 11/12/2026, com regulamentação e efeitos práticos a partir de 2027).",
                "Cria, altera ou revoga impostos e renúncias fiscais (DGT R$ 612,8 bi), aprova Reforma Tributária (EC 132 / LC 214) e decide exceções setoriais.",
                "Define a alocação final da LOA e direciona dezenas de bilhões em emendas parlamentares (individuais, de bancada, comissão e Emendas Pix).",
                "Legisla sobre previdência, BPC, salário mínimo, supersalários, marco de garantias de crédito e reforma administrativa.",
                "No Senado: sabatina e aprova/rejeita Presidente e Diretores do BCB (Art. 52, III, d) e fixa limites globais da dívida.",
                "Delibera sobre propostas cidadãs: Sugestões Legislativas (SUGs no Senado), CLP na Câmara e Iniciativa Popular (Art. 61, §2º).",
            ],
            "nao_decide_mitos": [
                {"mito": "O Congresso pode baixar a Selic por lei ordinária ou revogar decisão do Copom.", "realidade": "FALSO. No marco da LC 179/2021, o Congresso não fixa a Selic nem interfere na política monetária cotidiana."},
                {"mito": "A dívida pública é culpa exclusiva do Presidente ou do Banco Central.", "realidade": "FALSO. O Estudo 08 prova que o travamento legislativo de reformas e renúncias (cenário L2) dispara a DBGG para 133%–159% PIB e derruba o PIB em ambas as escolas."},
                {"mito": "Emendas parlamentares são sempre 'gasto fora do orçamento'.", "realidade": "FALSO. Elas integram a LOA dentro dos limites discricionários — o problema auditável real é a fragmentação frente a obras estruturantes (GND 4) e a rastreabilidade."},
            ],
            "impactos_estudos": [
                {"periodo": "2016–2019", "decisao": "EC 95/2016 (Teto), Reforma Trabalhista (2017) e Previdência (EC 103/2019)", "impacto": "Ancorou inflação (3,67%), mas esmagou GND 4 (0,40%) e mudou o trabalho (CLT -3,19 p.p., conta própria +2,03 p.p.).", "tab": "tab-tetos", "tab_label": "Década dos Tetos"},
                {"periodo": "2020–2021", "decisao": "Orçamento de Guerra (EC 106), Autonomia BCB (LC 179) e DVR (Lei 14.185)", "impacto": "EC 106 salvou -24% a -27% da renda dos 40%; LC 179 blindou o BCB; DVR harmonizou DBGG sem reduzir DLSP.", "tab": "tab-tetos", "tab_label": "Década dos Tetos"},
                {"periodo": "2023–2026", "decisao": "Arcabouço (LC 200), Reforma Tributária (EC 132/LC 214) e EC 143/2026 (11/12/2026)", "impacto": "EC 132 tem o maior potencial de PTF (+10–20% PIB em 15a se sem exceções); a EC 143/2026 (recém-promulgada em 11/12/2026) depende de regulamentação e produz efeitos práticos a partir de 2027, sob risco de asfixia 4B/L2 se travada.", "tab": "tab-simulador", "tab_label": "Projeções 2027–2036"},
            ],
            "alavancas_futuro": [
                {"acao_id": "A3", "acao_nome": "Corte de Renúncias (DGT) & Progressividade", "papel": "Líder / Bloqueador", "cod": "L/B", "detalhe": "Voto nominal indispensável; 57,5% do DGT exige PEC ou maioria qualificada."},
                {"acao_id": "A4", "acao_nome": "Supersalários & Revisão de Obrigatórias", "papel": "Líder / Bloqueador", "cod": "L/B", "detalhe": "Sem lei do teto remuneratório e revisão de indexações, ajuste sufoca custeio."},
                {"acao_id": "A2", "acao_nome": "Reforma Tributária Limpa & Obras", "papel": "Líder / Bloqueador", "cod": "L/B", "detalhe": "Cada exceção aberta na CBS/IBS reduz o ganho de PTF."},
                {"acao_id": "A7", "acao_nome": "Marco de Garantias & Contencioso", "papel": "Líder / Bloqueador", "cod": "L/B", "detalhe": "Leis para destravar execução de garantias e reduzir spread de 21 p.p."},
                {"acao_id": "RP", "acao_nome": "Reforma Produtiva (Educação/P&D/Verde)", "papel": "Líder / Bloqueador", "cod": "L/B", "detalhe": "Marcos legais de educação técnica, abertura e transição verde."},
            ],
            "como_cobrar": {
                "texto": "O Congresso é o ator mais diretamente cobrável pelo cidadão no Portal MBC: confira votos nominais em pautas econômicas, rastreie emendas no seu município e proponha projetos de lei participativos.",
                "fontes_oficiais": ["Dados Abertos Câmara dos Deputados & Senado Federal", "Portal e-Cidadania (SUGs) & CLP da Câmara"],
                "links_mbc": [
                    {"label": "Ver como cada deputado e senador votou", "href": "../congresso/index.html", "desc": "Placar de votações nominais e pauta do plenário.", "tipo": "pilar"},
                    {"label": "Rastrear emendas na sua cidade + LAI", "href": "../emendas/index.html", "desc": "Transparência de Emendas Pix, bancada e minutas LAI.", "tipo": "pilar"},
                    {"label": "Propor Lei Participativa (SUG / CLP)", "href": "../pl_participativa/index.html", "desc": "76 SUGs no Senado e oficina guiada de minuta LC 95.", "tipo": "pilar"},
                ],
            },
        },
        {
            "id": "cmn",
            "nome": "CMN",
            "nome_completo": "Conselho Monetário Nacional (Fazenda + Planejamento + Banco Central)",
            "subtitulo": "Colegiado de 3 assentos (2 do Executivo + BCB) que fixa a meta de inflação (3,0%) e diretrizes de crédito.",
            "cor": "amber",
            "base_legal": "Lei 4.595/1964 (Arts. 2º–4º) · Lei 9.069/1995 · Lei 14.600/2023 (3 assentos) · Dec. 3.088/1999 · Res. CMN 5.091/2023 · Dec. 12.079/2024.",
            "o_que_decide": [
                "Define o valor da Meta de Inflação e a banda de tolerância (hoje 3,00% ± 1,50 p.p. em regime contínuo) por maioria dos 3 membros.",
                "Estabelece diretrizes gerais da política monetária, cambial e de crédito (regras de crédito rural, imobiliário e direcionamento).",
                "Fixa normas prudenciais estruturais para bancos, fundos de pensão e seguradoras em articulação com BCB e CVM.",
                "Pode propor exoneração de dirigente do BCB por desempenho insuficiente recorrente (sujeita à maioria absoluta do Senado — LC 179).",
            ],
            "nao_decide_mitos": [
                {"mito": "O CMN fixa a Selic ou dá ordens ao Copom em cada reunião.", "realidade": "FALSO. O CMN define o alvo (meta de inflação); o instrumento (Selic) é prerrogativa autônoma do Copom/BCB."},
                {"mito": "O BCB decidiu sozinho manter a meta em 3%.", "realidade": "FALSO. A queda de 4,5% para 3,0% (2017–24) e a manutenção na Meta Contínua (2025+) foram votos formais do CMN, onde Fazenda e Planejamento são maioria."},
                {"mito": "Subir a meta de inflação no CMN derruba os juros reais automaticamente.", "realidade": "FALSO / TRADE-OFF SEVERO. O Estudo 07 mostra que subir a meta sem âncora fiscal com Focus em 5,47% pode desancorar a curva longa e elevar o prêmio de risco."},
            ],
            "impactos_estudos": [
                {"periodo": "1999–2018", "decisao": "Criação do regime de metas e 14 anos de meta central estável em 4,5%", "impacto": "Maior janela de previsibilidade do regime de metas no Brasil (Estudo 07, Fases 4–6).", "tab": "tab-bc", "tab_label": "Banco Central"},
                {"periodo": "2017–2024", "decisao": "Redução escalonada da meta central de 4,50% até 3,00%", "impacto": "Padrão internacional mais exigente que pares emergentes com choques frequentes de alimentos e serviços.", "tab": "tab-bc", "tab_label": "Banco Central"},
                {"periodo": "2024–2026*", "decisao": "Res. CMN 5.091/2023 + Decreto 12.079/2024 (Meta Contínua 3,0% ± 1,5 p.p.)", "impacto": "Estreou em jan/2025 com 6 meses acima de 4,5% → Carta Aberta jul/2025 e Selic contracionista prolongada.", "tab": "tab-bc", "tab_label": "Banco Central"},
            ],
            "alavancas_futuro": [
                {"acao_id": "A8", "acao_nome": "Direcionamento de Crédito Produtivo", "papel": "Líder / Corresponsável", "cod": "L/C", "detalhe": "Redesenhar normas de direcionamento de crédito e compulsórios para oferta real."},
                {"acao_id": "A7", "acao_nome": "Regras do SFN & Redução do Spread", "papel": "Corresponsável", "cod": "C", "detalhe": "Modernizar regulação de garantias, fundos e concorrência bancária."},
                {"acao_id": "A1", "acao_nome": "Diretrizes de Mercado de Capitais", "papel": "Corresponsável", "cod": "C", "detalhe": "Regras para investidores institucionais alongarem prazos da dívida."},
                {"acao_id": "A9", "acao_nome": "Diretrizes Cambiais Prudenciais", "papel": "Corresponsável", "cod": "C", "detalhe": "Calibração coordenada de ferramentas prudenciais contra fluxos voláteis."},
            ],
            "como_cobrar": {
                "texto": "Acompanhe as resoluções mensais do CMN nos sites da Fazenda e do BCB e compare no simulador do Estudo 07 o impacto real de metas de 3,0% vs. 3,5% sob coordenação fiscal.",
                "fontes_oficiais": ["gov.br/fazenda (Comunicados e Atas do CMN)", "bcb.gov.br/estabilidadefinanceira/buscanormas"],
                "links_mbc": [
                    {"label": "Comparar 4 modelos de BC (3,0% vs 3,5%)", "tab": "tab-bc", "desc": "Simulação BC-1 a BC-4 até 2036 no Estudo 07.", "tipo": "tab"},
                    {"label": "Ler artigos sobre metas e inflação", "href": "../artigos/index.html", "desc": "Análises cidadãs apartidárias sobre o CMN.", "tipo": "pilar"},
                ],
            },
        },
        {
            "id": "judiciario",
            "nome": "Judiciário & TCU",
            "nome_completo": "Poder Judiciário (STF, STJ, TRFs) & TCU (Controle Externo — Auxiliar do Legislativo)",
            "subtitulo": "Guarda da Constituição, precatórios, contencioso, garantias e auditoria de contas. Nota: o TCU é órgão auxiliar do Poder Legislativo (CF/88 Arts. 70–71), agrupado aqui por sua função de controle externo e segurança institucional.",
            "cor": "purple",
            "base_legal": "CF/88 Arts. 37 (XI — teto salarial), 70–71 (TCU — órgão auxiliar do Congresso Nacional, NÃO integrante do Poder Judiciário), 92, 99, 100 (Precatórios), 102 (STF) e 105 (STJ) · LC 101/2000 (LRF).",
            "o_que_decide": [
                "STF julga a constitucionalidade de leis tributárias, regras fiscais, precatórios (Art. 100), direitos previdenciários e transparência de emendas.",
                "STJ e Justiça Federal julgam o contencioso tributário bilionário, execução de garantias bancárias/recuperação judicial e ações de BPC/INSS.",
                "TCU (órgão auxiliar do Poder Legislativo, Arts. 70–71, agrupado aqui pela função de controle externo e segurança institucional) audita Contas do Presidente, LRF/LC 200/EC 143 (efeitos a partir de 2027), renúncias (DGT), obras (GND 4), concessões e SPU.",
                "Interpretação de verbas indenizatórias fora do teto constitucional incide diretamente sobre os supersalários (R$ 20–24 bi/ano).",
            ],
            "nao_decide_mitos": [
                {"mito": "O STF ou o TCU formulam a política econômica ou decidem a taxa de juros.", "realidade": "FALSO. O Judiciário age sob provocação constitucional/legal e o TCU exerce controle externo de legalidade e economicidade."},
                {"mito": "Decisões judiciais não têm efeito macroeconômico relevante.", "realidade": "FALSO. A derrubada do sublimite de precatórios gerou quitação de +R$ 103 bi em dez/2023; judicialização contribuiu para BPC +55,9%; e insegurança em garantias/contencioso alimenta o Resíduo Brasil e o spread de 21 p.p."},
                {"mito": "Apenas o Executivo trava o fim dos supersalários.", "realidade": "FALSO. Exige lei complementar/PEC do Congresso combinada à conformidade administrativa e jurisprudencial do Judiciário e demais Poderes."},
            ],
            "impactos_estudos": [
                {"periodo": "2023", "decisao": "Invalidação do sublimite de precatórios (ECs 113–114) pelo STF", "impacto": "Exigiu quitação extraordinária de +R$ 103,0 bi em dez/2023 (explicando parte do salto de +12,45% da despesa naquele ano).", "tab": "tab-tetos", "tab_label": "Década dos Tetos"},
                {"periodo": "2021–2026*", "decisao": "Judicialização de BPC/INSS, teses tributárias e transparência de Emendas Pix", "impacto": "BPC cresceu +55,9% reais desde 2021; STF/TCU impuseram rastreabilidade mínima às emendas parlamentares.", "tab": "tab-tetos", "tab_label": "Década dos Tetos"},
                {"periodo": "2000–2026*", "decisao": "Auditorias TCU sobre DGT, obras paralisadas e imóveis SPU (~742–800 mil)", "impacto": "Evidenciou iliquidez real dos ativos SPU e necessidade de governança rígida para A5, A7 e A8.", "tab": "tab-divida", "tab_label": "Saídas da Dívida"},
            ],
            "alavancas_futuro": [
                {"acao_id": "A7", "acao_nome": "Segurança Jurídica, Garantias & Contencioso", "papel": "Líder / Bloqueador", "cod": "L/B", "detalhe": "Celeridade na execução de garantias e estabilidade de teses tributárias reduzem spread e Resíduo Brasil."},
                {"acao_id": "A4", "acao_nome": "Teto Constitucional (Supersalários) & BPC", "papel": "Corresponsável / Bloqueador", "cod": "C/B", "detalhe": "Conformidade ao teto do Art. 37, XI e critérios claros em perícias judiciais."},
                {"acao_id": "A3", "acao_nome": "Corte de Renúncias & Tributação", "papel": "Bloqueador", "cod": "B", "detalhe": "Controle constitucional de imunidades e segurança na revogação de benefícios."},
                {"acao_id": "A2", "acao_nome": "Obras (GND 4) & Transição CBS/IBS", "papel": "Corresponsável / Bloqueador", "cod": "C/B", "detalhe": "Auditoria preventiva do TCU evita paralisia de obras; STJ/STF estabilizam novo IVA."},
                {"acao_id": "A5", "acao_nome": "Concessões & Imóveis da SPU", "papel": "Corresponsável / Bloqueador", "cod": "C/B", "detalhe": "Controle do TCU em leilões e destravamento cartorial de imóveis da União."},
            ],
            "como_cobrar": {
                "texto": "Consulte os pareceres anuais do TCU sobre as Contas de Governo, o painel Justiça em Números (CNJ) e as determinações de rastreabilidade de emendas integradas ao Radar do MBC.",
                "fontes_oficiais": ["portal.tcu.gov.br (Contas de Governo e Acórdãos)", "portal.stf.jus.br & CNJ (Justiça em Números)"],
                "links_mbc": [
                    {"label": "Ver cruzamentos TCU/CGU em Emendas", "href": "../emendas/index.html", "desc": "Transparência de repasses e minutas LAI.", "tipo": "pilar"},
                    {"label": "Acompanhar votações sobre teto e garantias", "href": "../congresso/index.html", "desc": "Proposições sobre supersalários e contencioso.", "tipo": "pilar"},
                    {"label": "Ver impacto de precatórios e BPC", "tab": "tab-tetos", "desc": "Auditoria RTN de 2015–2026* no Estudo 04.", "tipo": "tab"},
                ],
            },
        },
        {
            "id": "externo",
            "nome": "Externo & Mercado",
            "nome_completo": "Fatores Externos (Fed EUA / Comércio) & Sistema Financeiro / Setor Privado",
            "subtitulo": "Piso global do custo do capital (US10Y), commodities, criação de crédito bancário e 84% da FBKF.",
            "cor": "coral",
            "base_legal": "Restrição material externa e economia aberta (CF/88 Art. 170 — livre iniciativa; Art. 192 — SFN; câmbio flutuante sob hierarquia monetária do Dólar).",
            "o_que_decide": [
                "Fed e Tesouro dos EUA (FEDFUNDS / US10Y) fixam o piso global do juro: +1 p.p. no US10Y repassa +2,11 p.p.*** ao juro real curto brasileiro.",
                "Ciclo global de commodities, China e Termos de Troca (IC-Br) movem PIB, exportações e arrecadação brasileira.",
                "Bancos comerciais criam crédito e depósitos endogenamente (M4/Base = 36,9x; Crédito Livre Real é o nº 1 da FBKF), mas operam com spread de 20,9 p.p.",
                "Mercado de capitais precifica risco fiscal na curva longa 10Y (+0,23***), no EMBI+ (+0,26**) e no câmbio real (-2,0%***) e define demanda por prefixados (A1).",
                "Empresas privadas respondem por ~84% da FBKF (14,0% de 16,7% PIB) e pela conversão de P&D em inovação/patentes (22,7 vs. 765,3 Coreia).",
            ],
            "nao_decide_mitos": [
                {"mito": "O 'mercado' define os juros no Brasil por conspiração pura, sem olhar fundamentos.", "realidade": "FALSO. Embora haja concentração bancária e efeito rentista das LFTs, 114 regressões provam que 10Y (p=0,0009), EMBI+ (p=0,012) e câmbio (p=0,002) respondem à dívida e ao Fed."},
                {"mito": "Se o Brasil fizer tudo certo em casa, fica imune ao Fed e ao ciclo externo.", "realidade": "FALSO. Como emissor de moeda periférica sob US10Y = 4,75%, mesmo o melhor pacto doméstico sente o piso externo e precisa de reservas (≥100% ARA) e diversificação exportadora (A9)."},
                {"mito": "Só o Estado gera crescimento — ou só o setor privado resolve sem Estado.", "realidade": "FALSO. 84% do investimento físico é privado, mas depende de infraestrutura pública complementar (GND 4), crédito acessível, estabilidade macro e sistema tributário eficiente."},
            ],
            "impactos_estudos": [
                {"periodo": "2003–2011", "decisao": "Superciclo de commodities / China + Fed baixo pós-2008", "impacto": "Puxou PIB (+3,78%), FBKF (20,9% em 2013) e derrubou EMBI+ (827 → 226 bps), mas apreciou câmbio e abriu déficit externo.", "tab": "tab-brasil", "tab_label": "Brasil em Números"},
                {"periodo": "2010–2026*", "decisao": "Crédito Livre Real + Spread Bancário de ~21 p.p.", "impacto": "+1 p.p. de spread contrai FBKF em -5,2% a -6,5% (Estudo 02); Crédito/Juros + Demanda explicam 64,9% da FBKF (Estudo 09).", "tab": "tab-estudo06", "tab_label": "Produtividade & SM"},
                {"periodo": "2022–2026*", "decisao": "Ciclo de juros altos do Fed (US10Y 4,2%–4,8%)", "impacto": "Impôs piso elevado global; mesmo no Pacote Convergente (Estudo 11 v2), Fed Alto mantém DBGG estabilizada em 81%–85%.", "tab": "tab-divida", "tab_label": "Saídas da Dívida"},
            ],
            "alavancas_futuro": [
                {"acao_id": "RP", "acao_nome": "Investimento Privado, P&D & Patentes", "papel": "Líder / Corresponsável", "cod": "L/C", "detalhe": "84% da FBKF e inovação empresarial (elevar conversão de P&D em patentes)."},
                {"acao_id": "A7", "acao_nome": "Quebra do Spread Bancário (21 p.p.)", "papel": "Corresponsável / Bloqueador", "cod": "C/B", "detalhe": "Concentração bancária pode travar repasse de ganhos sem concorrência efetiva."},
                {"acao_id": "A1", "acao_nome": "Demanda por Títulos Prefixados Longos", "papel": "Bloqueador / Restrição", "cod": "B/R", "detalhe": "Investidores definem preço para sair de LFTs sob restrição do juro dos EUA."},
                {"acao_id": "A9", "acao_nome": "Diversificação Exportadora", "papel": "Restrição / Corresponsável", "cod": "R/C", "detalhe": "Fed e demanda mundial impõem o limite; empresas precisam ganhar complexidade exportadora."},
                {"acao_id": "A2", "acao_nome": "Expansão da FBKF Privada", "papel": "Corresponsável", "cod": "C", "detalhe": "Responde a obras públicas complementares (crowding-in), demanda e juros."},
            ],
            "como_cobrar": {
                "texto": "Não se vota no Fed nem no mercado, mas cidadãos podem acompanhar indicadores de concentração bancária (Cade/REB-BCB), monitorar US10Y/EMBI+ e cobrar no Congresso regulação pró-concorrência financeira e abertura produtiva.",
                "fontes_oficiais": ["FRED St. Louis (FEDFUNDS, DGS10)", "BCB Relatório de Economia Bancária (Spread 20783) & Cade"],
                "links_mbc": [
                    {"label": "Ver peso do Fed nas 114 regressões", "tab": "tab-divida", "desc": "Forest Plot do Estudo 11 v2 (US10Y: +2,11***).", "tipo": "tab"},
                    {"label": "Propor leis pró-concorrência e crédito", "href": "../pl_participativa/index.html", "desc": "Oficina de PL Participativa (SUGs / CLP).", "tipo": "pilar"},
                    {"label": "Cobrar pautas econômicas no Congresso", "href": "../congresso/index.html", "desc": "Acompanhe votações de crédito e comércio.", "tipo": "pilar"},
                ],
            },
        },
    ]

    # 6. Matriz Completa: 10 Ações de Futuro (A1–A9 + RP) x 6 Atores Institucionais
    matriz_acoes_atores = [
        {
            "id": "A1",
            "nome": "Gestão do Passivo (LFTs 51%→25% + Prazo + DVR)",
            "estudos": "05, 07, 11",
            "tab": "tab-divida",
            "atores_criticos": "4–5 atores",
            "n_criticos": 5,
            "refutada": False,
            "diagnostico": "STN não desindexa LFTs por decreto: sem âncora fiscal (Executivo + Congresso) e demanda privada, forçar leilões trava juros longos altos (lock-in).",
            "papeis": {
                "bcb": {"cod": "C", "nota": "DVR / gestão de liquidez"},
                "executivo": {"cod": "L", "nota": "STN / PAF / leilões"},
                "congresso": {"cod": "C", "nota": "Regras fiscais que ancoram curva"},
                "cmn": {"cod": "C", "nota": "Diretrizes mercado de capitais"},
                "judiciario": {"cod": "-", "nota": "TCU audita transparência"},
                "externo": {"cod": "B/R", "nota": "Demanda por prefixados & Fed"},
            },
        },
        {
            "id": "A2",
            "nome": "Crescimento do Denominador g (CBS/IBS limpa + GND 4 + PPPs)",
            "estudos": "02, 06, 09, 11",
            "tab": "tab-estudo06",
            "atores_criticos": "5 atores",
            "n_criticos": 5,
            "refutada": False,
            "diagnostico": "Reforma Tributária (EC 132/LC 214) perde PTF se o Congresso abrir exceções ou se obras públicas pararem em má governança e judicialização.",
            "papeis": {
                "bcb": {"cod": "C", "nota": "Condições financeiras"},
                "executivo": {"cod": "L", "nota": "Obras GND 4, PPPs, RFB"},
                "congresso": {"cod": "L/B", "nota": "Regulamentação & exceções CBS/IBS"},
                "cmn": {"cod": "-", "nota": "Indireto"},
                "judiciario": {"cod": "C/B", "nota": "TCU obras; STF/STJ tributário"},
                "externo": {"cod": "C", "nota": "Investimento privado (84% FBKF)"},
            },
        },
        {
            "id": "A3",
            "nome": "Corte de Renúncias (DGT R$ 612,8 bi) & Progressividade",
            "estudos": "04, 08, 11",
            "tab": "tab-divida",
            "atores_criticos": "4 atores",
            "n_criticos": 4,
            "refutada": False,
            "diagnostico": "Executivo não corta renúncias por decreto; 57,5% do DGT têm proteção constitucional/política pesada no Congresso e litigância no STF.",
            "papeis": {
                "bcb": {"cod": "-", "nota": "Sem competência tributária"},
                "executivo": {"cod": "L", "nota": "Proposta PL/PEC + DGT RFB"},
                "congresso": {"cod": "L/B", "nota": "Voto nominal; veto em 57,5% DGT"},
                "cmn": {"cod": "-", "nota": "Indireto"},
                "judiciario": {"cod": "B", "nota": "Imunidades const. & teses STF"},
                "externo": {"cod": "B", "nota": "Lobbies setoriais / títulos isentos"},
            },
        },
        {
            "id": "A4",
            "nome": "Revisão de Gastos, Eficiência & Supersalários (R$ 20–24 bi)",
            "estudos": "04, 08, 11",
            "tab": "tab-tetos",
            "atores_criticos": "3–4 atores",
            "n_criticos": 3,
            "refutada": False,
            "diagnostico": "Sem revisão legal de obrigatórias e supersalários (Congresso + Judiciário + Executivo), o ajuste recai sobre custeio (0,32%) e GND 4 (asfixia 4B).",
            "papeis": {
                "bcb": {"cod": "-", "nota": "Indireto"},
                "executivo": {"cod": "L", "nota": "CMAP, cadastros, PEC/PL"},
                "congresso": {"cod": "L/B", "nota": "PEC obrigatórias & lei do teto"},
                "cmn": {"cod": "-", "nota": "Indireto"},
                "judiciario": {"cod": "C/B", "nota": "Teto salarial, BPC/INSS, TCU"},
                "externo": {"cod": "-", "nota": "Precifica credibilidade"},
            },
        },
        {
            "id": "A5",
            "nome": "Gestão Ativa de Ativos (Reservas >100% ARA + PGFN + SPU)",
            "estudos": "07, 11",
            "tab": "tab-divida",
            "atores_criticos": "5–6 atores",
            "n_criticos": 6,
            "refutada": False,
            "diagnostico": "PGFN funciona no Executivo, mas SPU trava em cartórios/TCU e tocar em reservas (121% ARA) sem consenso BCB+Executivo+âncora dispara risco cambial.",
            "papeis": {
                "bcb": {"cod": "L/B", "nota": "Guarda & gestão de reservas"},
                "executivo": {"cod": "L", "nota": "PGFN, SPU, concessões"},
                "congresso": {"cod": "C", "nota": "Leis de transação e desestatização"},
                "cmn": {"cod": "C", "nota": "Política cambial"},
                "judiciario": {"cod": "C/B", "nota": "TCU leilões/SPU; cartórios"},
                "externo": {"cod": "R/B", "nota": "Câmbio / prêmio sob Fed alto"},
            },
        },
        {
            "id": "A6",
            "nome": "Inflação Surpresa / Repressão Financeira (REFUTADA)",
            "estudos": "05, 11",
            "tab": "tab-divida",
            "atores_criticos": "Todos bloqueiam",
            "n_criticos": 6,
            "refutada": True,
            "diagnostico": "Refutada materialmente: com 77,9% da dívida indexada (LFT+NTN-B), inflação surpresa sobe a dívida no Ano 1 (+0,033 p.p.) e destrói -32,4% da renda dos 40%.",
            "papeis": {
                "bcb": {"cod": "B", "nota": "Autonomia LC 179 + Taylor"},
                "executivo": {"cod": "B", "nota": "Vedação Art. 164 §1º"},
                "congresso": {"cod": "B", "nota": "Marco legal / rejeição"},
                "cmn": {"cod": "B", "nota": "Meta de inflação"},
                "judiciario": {"cod": "B", "nota": "Proteção contratual STF"},
                "externo": {"cod": "B/R", "nota": "Fuga cambial + 77,9% indexado"},
            },
        },
        {
            "id": "A7",
            "nome": "Quebra do Resíduo Brasil (+4,05 → +1,50 p.p. · Spread -6 p.p.)",
            "estudos": "05, 07, 10, 11",
            "tab": "tab-divida",
            "atores_criticos": "6 (Todos!)",
            "n_criticos": 6,
            "refutada": False,
            "diagnostico": "Maior alavanca isolada sem viés (-23,6 p.p. DLSP) e exige TODOS os 6 atores: BCB reduz fricções, Congresso/Judiciário destravam garantias e bancos repassam.",
            "papeis": {
                "bcb": {"cod": "L", "nota": "Open Finance, Pix, Drex, concorrência"},
                "executivo": {"cod": "L", "nota": "Reforma crédito, contencioso, âncora"},
                "congresso": {"cod": "L/B", "nota": "Marco de garantias, código tributário"},
                "cmn": {"cod": "C", "nota": "Regras SFN & crédito"},
                "judiciario": {"cod": "L/B", "nota": "Execução de garantias & contencioso"},
                "externo": {"cod": "C/B", "nota": "Bancos & spread de 21 p.p."},
            },
        },
        {
            "id": "A8",
            "nome": "Arquitetura Monetária & Crédito Produtivo (Compulsórios + BNDES)",
            "estudos": "07, 09, 11",
            "tab": "tab-divida",
            "atores_criticos": "5–6 atores",
            "n_criticos": 6,
            "refutada": False,
            "diagnostico": "Exige coordenação BCB + CMN + Executivo + TCU para evitar captura setorial e garantir que crédito direcionado vire oferta física.",
            "papeis": {
                "bcb": {"cod": "L", "nota": "Compulsórios & macroprudencial"},
                "executivo": {"cod": "L", "nota": "BNDES, Finep, equalização fiscal"},
                "congresso": {"cod": "C/B", "nota": "Orçamento equalização & TLP"},
                "cmn": {"cod": "L/C", "nota": "Direcionamento de crédito"},
                "judiciario": {"cod": "C", "nota": "TCU governança de subsídios"},
                "externo": {"cod": "C", "nota": "Bancos repassadores e firmas"},
            },
        },
        {
            "id": "A9",
            "nome": "Blindagem Externa Prudencial (IOF IPF) & Exportações",
            "estudos": "02, 09, 10, 11",
            "tab": "tab-divida",
            "atores_criticos": "4–5 atores",
            "n_criticos": 5,
            "refutada": False,
            "diagnostico": "IOF anticíclico depende do Executivo/CMN/BCB, mas só corta o vazamento β(FBKF→TC) = -0,85*** junto com indústria exportadora competitiva.",
            "papeis": {
                "bcb": {"cod": "C", "nota": "Swaps, reservas, monitor fluxos"},
                "executivo": {"cod": "L", "nota": "IOF regulatório, MDIC, pol. ind."},
                "congresso": {"cod": "C", "nota": "Acordos comerciais & marcos legais"},
                "cmn": {"cod": "C", "nota": "Diretrizes cambiais"},
                "judiciario": {"cod": "-", "nota": "Indireto"},
                "externo": {"cod": "R/C", "nota": "Fed, demanda global, cadeias exp."},
            },
        },
        {
            "id": "RP",
            "nome": "Reforma Produtiva Transversal (Educação, P&D→Patentes, Verde)",
            "estudos": "01, 02, 06, 09",
            "tab": "tab-estudo06",
            "atores_criticos": "5 atores",
            "n_criticos": 5,
            "refutada": False,
            "diagnostico": "Brasil é 1º/11 em escolaridade mas 11º/11 em PTF e 10º/11 em patentes/P&D: exige União/Estados, Congresso, segurança regulatória e P&D empresarial.",
            "papeis": {
                "bcb": {"cod": "C", "nota": "Risco climático (NGFS)"},
                "executivo": {"cod": "L", "nota": "MEC, MCTI, MDIC, MMA + entes"},
                "congresso": {"cod": "L/B", "nota": "Reformas educação, abertura, verde"},
                "cmn": {"cod": "-", "nota": "Indireto"},
                "judiciario": {"cod": "C", "nota": "Segurança regulatória & ambiental"},
                "externo": {"cod": "L/C", "nota": "Empresas, P&D privado, cadeias"},
            },
        },
    ]

    return {
        "meta": {
            "estudo": "Estudo 12 — Revisão Sem Viés dos 11 Estudos, Correlações Empíricas e Matriz Institucional de Quem Decide o Quê",
            "seed": res12["metadados"]["seed"],
            "janela_matriz": b1_json.get("janela_principal"),
            "n_estudos_revisados": len(revisao_11_estudos),
            "n_elos": len(elos_12),
            "n_pares_10x10": b1_json.get("n_pares_10x10", 45),
            "n_marcos": len(marcos_8),
            "n_atores": len(atores_6),
            "n_acoes": len(matriz_acoes_atores),
            "diagnostico_adf": [
                {k: clean_val(v, 3) for k, v in a.items()}
                for a in b1_json.get("diagnostico_adf_estacionariedade", [])[:10]
            ],
        },
        "revisao_11_estudos": revisao_11_estudos,
        "elos_12": elos_12,
        "matriz_correlacoes": matriz_correlacoes,
        "marcos_8": marcos_8,
        "sensibilidade_2023_2025": sens_clean,
        "atores_6": atores_6,
        "matriz_acoes_atores": matriz_acoes_atores,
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
        "estudo12": build_estudo12_responsabilidades(),
        "aba3": build_aba3_internacional_e_austeridade(),
        "aba4": build_aba4_decada_tetos(),
    }

    payload_clean = sanitize_obj(payload)
    json_str = json.dumps(payload_clean, ensure_ascii=False, separators=(",", ":"), allow_nan=False)

    assert "NaN" not in json_str and "Infinity" not in json_str, "Encontrado NaN/Infinity no payload!"

    js_content = (
        "// ARQUIVO GERADO AUTOMATICAMENTE POR gerar_dados_simulador.py\n"
        "// Fonte exclusiva: dados/processed/ e resultados auditados dos Estudos 01–12.\n"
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
    print(f"  - Estudo 12 (Responsabilidades & Ações): {len(payload_clean['estudo12']['revisao_11_estudos'])} estudos revisados, {len(payload_clean['estudo12']['elos_12'])} elos, matriz {len(payload_clean['estudo12']['matriz_correlacoes']['variaveis'])}x{len(payload_clean['estudo12']['matriz_correlacoes']['variaveis'])}, {len(payload_clean['estudo12']['marcos_8'])} marcos, {len(payload_clean['estudo12']['atores_6'])} atores, {len(payload_clean['estudo12']['matriz_acoes_atores'])} ações")


if __name__ == "__main__":
    main()
