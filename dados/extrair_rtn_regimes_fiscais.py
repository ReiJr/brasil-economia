#!/usr/bin/env python3
"""
Estudo 04 — Extração Granular do RTN (Tesouro Nacional) e Painel de Regimes Fiscais (2015–2026)
Projeto: Brasil Economia — Agente 1 (Curador de Bibliografia e Dados)

Lê EXCLUSIVAMENTE arquivos já auditados em disco (100% offline):
  - dados/raw/fase2/tesouro_rtn_serie_historica.xlsx (RTN oficial, 1997–2026-10)
  - dados/processed/painel_anual_expandido.csv
  - dados/processed/painel_mensal_bcb.csv
  - dados/processed/painel_trimestral_expandido.csv
  - dados/processed/painel_trabalho_estrutural_ibge.csv

Gera em dados/processed/:
  - painel_regimes_fiscais_rtn_2015_2026.csv
  - resumo_rtn_regimes_fiscais.json

Usa exclusivamente a biblioteca padrão do Python (zipfile + xml.etree + csv + json).
"""

from __future__ import annotations

import csv
import json
import math
import statistics
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from datetime import date, timedelta
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
RAW_F2 = SCRIPT_DIR / "raw" / "fase2"
PROC_DIR = SCRIPT_DIR / "processed"
RTN_XLSX = RAW_F2 / "tesouro_rtn_serie_historica.xlsx"


# =============================================================================
# UTILITÁRIOS
# =============================================================================

def norm_text(s: str) -> str:
    nfkd = unicodedata.normalize("NFKD", s or "")
    asc = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    return " ".join(asc.lower().split())


def to_float(val: Any) -> float | None:
    if val is None:
        return None
    if isinstance(val, (int, float)):
        return None if math.isnan(val) else float(val)
    s = str(val).strip()
    if s in ("", ".", "-", "...", "null", "None", "NaN"):
        return None
    try:
        v = float(s)
        return None if math.isnan(v) else v
    except ValueError:
        return None


def fmt(val: float | None, dec: int = 2) -> str:
    if val is None or (isinstance(val, float) and math.isnan(val)):
        return ""
    return f"{val:.{dec}f}"


def excel_serial_to_date(serial: float) -> date:
    return date(1899, 12, 30) + timedelta(days=int(round(serial)))


def col_letters_to_idx(col_ref: str) -> int:
    letters = "".join(ch for ch in col_ref if ch.isalpha())
    idx = 0
    for ch in letters:
        idx = idx * 26 + (ord(ch.upper()) - ord("A") + 1)
    return idx - 1


def read_csv_dicts(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def write_csv(path: Path, fieldnames: list[str], rows: list[dict[str, Any]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        w.writerows(rows)


class XlsxReader:
    """Leitor leve de abas .xlsx usando apenas stdlib (zipfile + ElementTree)."""

    NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}

    def __init__(self, path: Path) -> None:
        self.path = path
        self.zf = zipfile.ZipFile(path)
        wb = ET.fromstring(self.zf.read("xl/workbook.xml"))
        self.sheets = {
            s.attrib.get("name", ""): s.attrib.get(
                "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id", ""
            )
            for s in wb.findall(".//m:sheet", self.NS)
        }
        rels = ET.fromstring(self.zf.read("xl/_rels/workbook.xml.rels"))
        self.rmap = {
            r.attrib["Id"]: ("xl/" + r.attrib["Target"].lstrip("/")).replace("xl/xl/", "xl/")
            for r in rels
        }
        self.ss: list[str] = []
        if "xl/sharedStrings.xml" in self.zf.namelist():
            sst = ET.fromstring(self.zf.read("xl/sharedStrings.xml"))
            for si in sst.findall("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}si"):
                self.ss.append(
                    "".join(t.text or "" for t in si.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t"))
                )

    def close(self) -> None:
        self.zf.close()

    def read_sheet(self, name: str) -> dict[int, dict[int, Any]]:
        root = ET.fromstring(self.zf.read(self.rmap[self.sheets[name]]))
        rows_out: dict[int, dict[int, Any]] = {}
        for row in root.findall(".//m:sheetData/m:row", self.NS):
            rnum = int(row.attrib["r"])
            rd: dict[int, Any] = {}
            for c in row.findall("m:c", self.NS):
                cidx = col_letters_to_idx(c.attrib["r"])
                t = c.attrib.get("t")
                v = c.find("m:v", self.NS)
                if v is None or v.text is None:
                    continue
                raw = v.text
                if t == "s" and raw.isdigit():
                    rd[cidx] = self.ss[int(raw)]
                else:
                    num = to_float(raw)
                    rd[cidx] = num if num is not None else raw
            if rd:
                rows_out[rnum] = rd
        return rows_out


def find_row(sheet: dict[int, dict[int, Any]], prefix: str, min_row: int = 6) -> int:
    pref = norm_text(prefix)
    for rn in sorted(sheet.keys()):
        if rn < min_row:
            continue
        lbl = norm_text(str(sheet[rn].get(0, "")))
        if lbl.startswith(pref):
            return rn
    raise KeyError(f"Linha iniciando por '{prefix}' (a partir de R{min_row}) não encontrada.")


def map_monthly_cols(sheet: dict[int, dict[int, Any]], header_row: int = 5) -> dict[str, int]:
    out: dict[str, int] = {}
    for cidx, val in sheet[header_row].items():
        if cidx == 0:
            continue
        if isinstance(val, (int, float)) and val > 30000:
            d = excel_serial_to_date(val)
            out[f"{d.year:04d}-{d.month:02d}"] = cidx
    return out


def map_annual_cols(sheet: dict[int, dict[int, Any]], header_row: int = 5) -> dict[int, int]:
    out: dict[int, int] = {}
    for cidx, val in sheet[header_row].items():
        if cidx == 0:
            continue
        vf = to_float(val)
        if vf is not None and 1990 <= vf <= 2030:
            out[int(round(vf))] = cidx
    return out


# Rubricas granulares das abas 1.2 / 1.2-A / 1.2-B / 2.2 / 2.2-A
RUBRICAS_RTN = {
    "receita_total": "1. receita total",
    "receita_liquida": "3. receita liquida",
    "despesa_total": "4. despesa total",
    "rgps_previdencia": "4.1 beneficios previdenciarios",
    "precatorios_rgps_urb": "4.1.1.1 sent. judiciais",
    "precatorios_rgps_rur": "4.1.2.1 sent. judiciais",
    "pessoal_encargos": "4.2 pessoal e encargos",
    "precatorios_pessoal": "4.2.1 sent. judiciais",
    "outras_obrig_43": "4.3 outras despesas obrigatorias",
    "abono_seguro_desemp": "4.3.01 abono e seguro",
    "bpc_loas": "4.3.05 beneficios de prestacao",
    "precatorios_bpc": "4.3.05.1 sentencas judiciais",
    "creditos_extraordinarios": "4.3.07 creditos extraordinarios",
    "fundeb_uniao": "4.3.10 fundeb",
    "sentencas_custeio_cap": "4.3.14 sentencas judiciais",
    "subsidios_subvencoes": "4.3.15 subsidios, subvencoes",
    "fundo_eleitoral": "4.3.19 financiamento de campanha",
    "exec_suj_prog_44": "4.4 despesas do poder executivo",
    "obrig_controle_fluxo_441": "4.4.1 obrigatorias com controle",
    "bolsa_familia_aux_brasil": "4.4.1.2 bolsa familia",
    "saude_obrig_4413": "4.4.1.3 saude",
    "educacao_obrig_4414": "4.4.1.4 educacao",
    "discricionarias_442": "4.4.2 despesas discricionarias",
    "disc_saude": "4.4.2.1 saude",
    "disc_educacao": "4.4.2.2 educacao",
    "disc_transporte": "4.4.2.4 transporte",
    "disc_administracao": "4.4.2.5 administracao",
    "resultado_primario_rtn": "5. resultado primario governo central - acima",
}


def sum_12m_months(y_end: int, m_end: int) -> list[str]:
    out: list[str] = []
    y, m = y_end, m_end
    for _ in range(12):
        out.append(f"{y:04d}-{m:02d}")
        m -= 1
        if m == 0:
            m = 12
            y -= 1
    return list(reversed(out))


def main() -> int:
    xr = XlsxReader(RTN_XLSX)
    try:
        s12 = xr.read_sheet("1.2")       # Mensal correntes (R$ mi)
        s12a = xr.read_sheet("1.2-A")    # Mensal reais Out/2026 IPCA (R$ mi)
        s12b = xr.read_sheet("1.2-B")    # Acumulado 12m reais Out/2026 IPCA (R$ mi)
        s13 = xr.read_sheet("1.3")       # Investimento mensal correntes (R$ mi)
        s13a = xr.read_sheet("1.3-A")    # Investimento mensal reais Out/2026 IPCA (R$ mi)
        s14 = xr.read_sheet("1.4")       # Custeio administrativo mensal correntes (R$ mi)
        s14a = xr.read_sheet("1.4-A")    # Custeio administrativo mensal reais Out/2026 IPCA (R$ mi)
        s22 = xr.read_sheet("2.2")       # Anual correntes (R$ mi, 1997-2025)
        s22a = xr.read_sheet("2.2-A")    # Anual % PIB (fração decimal, 1997-2025)
        s23 = xr.read_sheet("2.3")       # Investimento anual correntes (R$ mi, 2008-2025)
        s23a = xr.read_sheet("2.3-A")    # Investimento anual % PIB (2008-2025)
        s24 = xr.read_sheet("2.4")       # Custeio adm anual correntes (R$ mi, 2008-2025)
        s24a = xr.read_sheet("2.4-A")    # Custeio adm anual % PIB (2008-2025)
    finally:
        xr.close()

    # Mapear colunas de tempo
    c12 = map_monthly_cols(s12)
    c12a = map_monthly_cols(s12a)
    c12b = map_monthly_cols(s12b)
    c13 = map_monthly_cols(s13)
    c13a = map_monthly_cols(s13a)
    c14 = map_monthly_cols(s14)
    c14a = map_monthly_cols(s14a)
    c22 = map_annual_cols(s22)
    c22a = map_annual_cols(s22a)
    c23 = map_annual_cols(s23)
    c23a = map_annual_cols(s23a)
    c24 = map_annual_cols(s24)
    c24a = map_annual_cols(s24a)

    # Mapear índices de linhas em cada aba
    r12 = {k: find_row(s12, p) for k, p in RUBRICAS_RTN.items()}
    r12a = {k: find_row(s12a, p) for k, p in RUBRICAS_RTN.items()}
    r12b = {k: find_row(s12b, p) for k, p in RUBRICAS_RTN.items()}
    r22 = {k: find_row(s22, p) for k, p in RUBRICAS_RTN.items()}
    r22a = {k: find_row(s22a, p) for k, p in RUBRICAS_RTN.items()}

    # Linhas de investimento (1.3 / 1.3-A / 2.3 / 2.3-A) e custeio administrativo (1.4 / 1.4-A / 2.4 / 2.4-A)
    r13_tot, r13_gnd4 = find_row(s13, "1. investimento total"), find_row(s13, "1.1 investimentos")
    r13a_tot, r13a_gnd4 = find_row(s13a, "1. investimento total"), find_row(s13a, "1.1 investimentos")
    r23_tot, r23_gnd4 = find_row(s23, "1. investimento total"), find_row(s23, "1.1 investimentos")
    r23a_tot, r23a_gnd4 = find_row(s23a, "1. investimento total"), find_row(s23a, "1.1 investimentos")

    r14_tot = find_row(s14, "custeio administrativo (")
    r14a_tot = find_row(s14a, "custeio administrativo (")
    r24_tot = find_row(s24, "custeio administrativo (")
    r24a_tot = find_row(s24a, "custeio administrativo (")

    # PIB nominal anual na aba 2.2-A (linha "PIB Nominal") para checagem + PIB 4 trimestres até 2026Q3 para 2026_12m_out
    r22a_pib = find_row(s22a, "pib nominal")
    tri_rows = read_csv_dicts(PROC_DIR / "painel_trimestral_expandido.csv")
    anual_rows = {int(r["ano"]): r for r in read_csv_dicts(PROC_DIR / "painel_anual_expandido.csv")}
    men_rows = {r["ano_mes"]: r for r in read_csv_dicts(PROC_DIR / "painel_mensal_bcb.csv")}
    trab_rows = {r["trimestre"]: r for r in read_csv_dicts(PROC_DIR / "painel_trabalho_estrutural_ibge.csv")}

    # PIB acumulado em 4 trimestres até 2026Q3 (R$ milhões) — melhor denominador disponível para 2026_12m_out
    last4_tri = tri_rows[-4:]  # 2025Q4, 2026Q1, 2026Q2, 2026Q3
    pib_4tri_2026q3_mi = sum(to_float(r["pib_corrente_mi"]) or 0.0 for r in last4_tri)

    # Lista de períodos: 2014 (auxiliar para calcular var real de 2015!), 2015..2025 fechados, e 2026_12m_out
    periodos: list[tuple[str, int, bool]] = [(str(y), y, True) for y in range(2014, 2026)] + [("2026_12m_out", 2026, False)]

    # Armazenamento para cálculo de variações reais e auditorias
    registros_internos: dict[str, dict[str, float]] = {}
    auditoria_identidades: list[dict[str, Any]] = []
    rows_csv: list[dict[str, Any]] = []

    REGIME_MAP = {
        "2015": "Pre-Teto (Crise 2015-2016)",
        "2016": "Pre-Teto (Crise 2015-2016)",
        "2017": "EC 95/2016 (Teto Pre-COVID)",
        "2018": "EC 95/2016 (Teto Pre-COVID)",
        "2019": "EC 95/2016 (Teto Pre-COVID)",
        "2020": "EC 95/2016 (Pandemia EC 106)",
        "2021": "EC 95/2016 (Waivers EC 109/113-114)",
        "2022": "EC 95/2016 (Waivers EC 123)",
        "2023": "EC 126/2022 (PEC Transicao)",
        "2024": "LC 200/2023 (Arcabouco Fiscal)",
        "2025": "LC 200/2023 (Arcabouco Fiscal)",
        "2026_12m_out": "LC 200/2023 (Arcabouco - 12m out/2026)",
    }

    for label, yr, is_full_year in periodos:
        if is_full_year:
            ms_12 = [f"{yr:04d}-{m:02d}" for m in range(1, 13)]
            ym_ref = f"{yr:04d}-12"
            pib_nom_mi = to_float(s22a[r22a_pib].get(c22a[yr])) or 0.0

            corr_mi = {k: (to_float(s22[r22[k]].get(c22[yr])) or 0.0) for k in RUBRICAS_RTN}
            pct_pib = {k: ((to_float(s22a[r22a[k]].get(c22a[yr])) or 0.0) * 100.0) for k in RUBRICAS_RTN}
            real_mi = {k: (to_float(s12b[r12b[k]].get(c12b[ym_ref])) or 0.0) for k in RUBRICAS_RTN}

            inv_tot_corr = to_float(s23[r23_tot].get(c23[yr])) or 0.0
            inv_gnd4_corr = to_float(s23[r23_gnd4].get(c23[yr])) or 0.0
            inv_tot_pct = (to_float(s23a[r23a_tot].get(c23a[yr])) or 0.0) * 100.0
            inv_gnd4_pct = (to_float(s23a[r23a_gnd4].get(c23a[yr])) or 0.0) * 100.0
            inv_tot_real = sum(to_float(s13a[r13a_tot].get(c13a[m])) or 0.0 for m in ms_12)
            inv_gnd4_real = sum(to_float(s13a[r13a_gnd4].get(c13a[m])) or 0.0 for m in ms_12)

            cust_adm_corr = to_float(s24[r24_tot].get(c24[yr])) or 0.0
            cust_adm_pct = (to_float(s24a[r24a_tot].get(c24a[yr])) or 0.0) * 100.0
            cust_adm_real = sum(to_float(s14a[r14a_tot].get(c14a[m])) or 0.0 for m in ms_12)
        else:
            # Acumulado 12 meses até out/2026 (nov/2025 .. out/2026)
            ms_12 = sum_12m_months(2026, 10)
            ym_ref = "2026-10"
            pib_nom_mi = pib_4tri_2026q3_mi

            corr_mi = {k: sum(to_float(s12[r12[k]].get(c12[m])) or 0.0 for m in ms_12) for k in RUBRICAS_RTN}
            real_mi = {k: (to_float(s12b[r12b[k]].get(c12b[ym_ref])) or 0.0) for k in RUBRICAS_RTN}
            pct_pib = {k: (100.0 * corr_mi[k] / pib_nom_mi) for k in RUBRICAS_RTN}

            inv_tot_corr = sum(to_float(s13[r13_tot].get(c13[m])) or 0.0 for m in ms_12)
            inv_gnd4_corr = sum(to_float(s13[r13_gnd4].get(c13[m])) or 0.0 for m in ms_12)
            inv_tot_pct = 100.0 * inv_tot_corr / pib_nom_mi
            inv_gnd4_pct = 100.0 * inv_gnd4_corr / pib_nom_mi
            inv_tot_real = sum(to_float(s13a[r13a_tot].get(c13a[m])) or 0.0 for m in ms_12)
            inv_gnd4_real = sum(to_float(s13a[r13a_gnd4].get(c13a[m])) or 0.0 for m in ms_12)

            cust_adm_corr = sum(to_float(s14[r14_tot].get(c14[m])) or 0.0 for m in ms_12)
            cust_adm_pct = 100.0 * cust_adm_corr / pib_nom_mi
            cust_adm_real = sum(to_float(s14a[r14a_tot].get(c14a[m])) or 0.0 for m in ms_12)

        # Decomposição Obrigatórias vs. Discricionárias
        obrig_corr = corr_mi["rgps_previdencia"] + corr_mi["pessoal_encargos"] + corr_mi["outras_obrig_43"] + corr_mi["obrig_controle_fluxo_441"]
        obrig_real = real_mi["rgps_previdencia"] + real_mi["pessoal_encargos"] + real_mi["outras_obrig_43"] + real_mi["obrig_controle_fluxo_441"]
        obrig_pct = pct_pib["rgps_previdencia"] + pct_pib["pessoal_encargos"] + pct_pib["outras_obrig_43"] + pct_pib["obrig_controle_fluxo_441"]

        disc_corr = corr_mi["discricionarias_442"]
        disc_real = real_mi["discricionarias_442"]
        disc_pct = pct_pib["discricionarias_442"]

        # Sentenças Judiciais e Precatórios totais (soma das 5 rubricas de precatórios/sentenças do RTN)
        prec_corr = (
            corr_mi["precatorios_rgps_urb"]
            + corr_mi["precatorios_rgps_rur"]
            + corr_mi["precatorios_pessoal"]
            + corr_mi["precatorios_bpc"]
            + corr_mi["sentencas_custeio_cap"]
        )
        prec_real = (
            real_mi["precatorios_rgps_urb"]
            + real_mi["precatorios_rgps_rur"]
            + real_mi["precatorios_pessoal"]
            + real_mi["precatorios_bpc"]
            + real_mi["sentencas_custeio_cap"]
        )
        prec_pct = (
            pct_pib["precatorios_rgps_urb"]
            + pct_pib["precatorios_rgps_rur"]
            + pct_pib["precatorios_pessoal"]
            + pct_pib["precatorios_bpc"]
            + pct_pib["sentencas_custeio_cap"]
        )

        # Custeio discricionário residual (Discricionárias 4.4.2 - Investimentos GND 4)
        cust_disc_est_real = disc_real - inv_gnd4_real
        cust_disc_est_pct = disc_pct - inv_gnd4_pct

        # Guardar valores reais em R$ bi (dividindo R$ mi por 1000) para variações reais anuais
        registros_internos[label] = {
            "rec_liq_real_bi": real_mi["receita_liquida"] / 1000.0,
            "desp_tot_real_bi": real_mi["despesa_total"] / 1000.0,
            "obrig_real_bi": obrig_real / 1000.0,
            "disc_real_bi": disc_real / 1000.0,
            "inv_gnd4_real_bi": inv_gnd4_real / 1000.0,
            "rgps_real_bi": real_mi["rgps_previdencia"] / 1000.0,
            "pessoal_real_bi": real_mi["pessoal_encargos"] / 1000.0,
            "bpc_real_bi": real_mi["bpc_loas"] / 1000.0,
            "bolsa_real_bi": real_mi["bolsa_familia_aux_brasil"] / 1000.0,
        }

        if label == "2014":
            continue

        # Validação matemática das identidades contábeis
        diff_desp_corr_mi = (obrig_corr + disc_corr) - corr_mi["despesa_total"]
        diff_desp_real_mi = (obrig_real + disc_real) - real_mi["despesa_total"]
        diff_prim_corr_mi = (corr_mi["receita_liquida"] - corr_mi["despesa_total"]) - corr_mi["resultado_primario_rtn"]
        auditoria_identidades.append(
            {
                "periodo": label,
                "diff_obrig_mais_disc_menos_total_corr_mi": round(diff_desp_corr_mi, 4),
                "diff_obrig_mais_disc_menos_total_real_mi": round(diff_desp_real_mi, 4),
                "diff_recliq_menos_desp_menos_prim_corr_mi": round(diff_prim_corr_mi, 4),
            }
        )

        # Variação real anual (%) vs. período anterior
        prev_lbl = str(yr - 1)
        prev = registros_internos[prev_lbl]
        cur = registros_internos[label]

        def var_pct(k: str) -> float | None:
            return ((cur[k] / prev[k]) - 1.0) * 100.0 if prev[k] else None

        # Participações na Despesa Primária Total (%)
        desp_tot_c = corr_mi["despesa_total"]
        obrig_share_desp = 100.0 * obrig_corr / desp_tot_c
        disc_share_desp = 100.0 * disc_corr / desp_tot_c
        inv_gnd4_share_desp = 100.0 * inv_gnd4_corr / desp_tot_c
        rgps_share_desp = 100.0 * corr_mi["rgps_previdencia"] / desp_tot_c
        pessoal_share_desp = 100.0 * corr_mi["pessoal_encargos"] / desp_tot_c

        # Variáveis macroeconômicas e de mercado de trabalho vinculadas
        if is_full_year:
            an = anual_rows[yr]
            prim_consol = to_float(an.get("resultado_primario_conv_dez_pct_pib"))
            juros_consol = to_float(an.get("nfsp_juros_dez_pct_pib"))
            dbgg_pct = to_float(an.get("dbgg_pct_pib_dez"))
            pib_var = to_float(an.get("pib_var_real_anual_pct"))
            fbkf_pct = to_float(an.get("taxa_investimento_ibge_pct"))
            ind_va_pct = to_float(an.get("part_ind_transf_va_pct"))
            ipca_pct = to_float(an.get("ipca_anual_pct"))
            juro_real_pct = to_float(an.get("juro_real_expost_anual_pct"))
            desoc_pct = to_float(an.get("taxa_desocupacao_media_pct"))
            assal_form_pct = to_float(an.get("assalariados_formais_media_pct"))
            informal_pct = to_float(an.get("taxa_informalidade_oficial_ibge_media_pct"))
        else:
            # 2026_12m_out: usar últimos indicadores verificados até out/2026 / 2026Q3
            m2610 = men_rows.get("2026-10", {})
            q263 = tri_rows[-1]  # 2026Q3
            t263 = trab_rows.get("2026Q3", {})
            prim_consol = to_float(q263.get("resultado_primario_conv_12m_fim_tri_pct_pib"))
            juros_consol = to_float(q263.get("nfsp_juros_12m_fim_tri_pct_pib"))
            dbgg_pct = to_float(m2610.get("dbgg_pct_pib"))
            # Crescimento 4 tri acumulados até 2026Q3 vs 4 tri anteriores
            vol_4cur = sum(to_float(r["pib_vol_dessaz_idx"]) or 0.0 for r in tri_rows[-4:])
            vol_4prv = sum(to_float(r["pib_vol_dessaz_idx"]) or 0.0 for r in tri_rows[-8:-4])
            pib_var = ((vol_4cur / vol_4prv) - 1.0) * 100.0 if vol_4prv else None
            fbkf_pct = to_float(q263.get("taxa_investimento_4tri_pct"))
            ind_va_pct = to_float(q263.get("part_ind_transf_va_4tri_pct"))
            ipca_pct = to_float(m2610.get("ipca_12m_pct"))
            juro_real_pct = to_float(m2610.get("juro_real_expost_12m_pct"))
            desoc_pct = to_float(m2610.get("taxa_desocupacao_pct"))
            assal_form_pct = to_float(t263.get("assalariados_formais_pct"))
            informal_pct = to_float(t263.get("taxa_informalidade_oficial_ibge_pct"))

        rows_csv.append(
            {
                "periodo": label,
                "ano_ref": yr,
                "ano_fechado": 1 if is_full_year else 0,
                "regime_fiscal": REGIME_MAP[label],
                "pib_nominal_bi": fmt(pib_nom_mi / 1000.0, 2),
                # Receitas (R$ bi correntes, R$ bi reais Out/2026 IPCA, % PIB)
                "receita_total_corr_bi": fmt(corr_mi["receita_total"] / 1000.0, 2),
                "receita_total_real_bi": fmt(real_mi["receita_total"] / 1000.0, 2),
                "receita_total_pct_pib": fmt(pct_pib["receita_total"], 2),
                "receita_liquida_corr_bi": fmt(corr_mi["receita_liquida"] / 1000.0, 2),
                "receita_liquida_real_bi": fmt(real_mi["receita_liquida"] / 1000.0, 2),
                "receita_liquida_pct_pib": fmt(pct_pib["receita_liquida"], 2),
                "receita_liquida_var_real_pct": fmt(var_pct("rec_liq_real_bi"), 2),
                # Despesa Primária Total
                "despesa_primaria_corr_bi": fmt(corr_mi["despesa_total"] / 1000.0, 2),
                "despesa_primaria_real_bi": fmt(real_mi["despesa_total"] / 1000.0, 2),
                "despesa_primaria_pct_pib": fmt(pct_pib["despesa_total"], 2),
                "despesa_primaria_var_real_pct": fmt(var_pct("desp_tot_real_bi"), 2),
                # Obrigatórias Totais e Grandes Blocos
                "obrigatorias_total_corr_bi": fmt(obrig_corr / 1000.0, 2),
                "obrigatorias_total_real_bi": fmt(obrig_real / 1000.0, 2),
                "obrigatorias_total_pct_pib": fmt(obrig_pct, 2),
                "obrigatorias_pct_despesa": fmt(obrig_share_desp, 2),
                "obrigatorias_var_real_pct": fmt(var_pct("obrig_real_bi"), 2),
                "rgps_real_bi": fmt(real_mi["rgps_previdencia"] / 1000.0, 2),
                "rgps_pct_pib": fmt(pct_pib["rgps_previdencia"], 2),
                "rgps_pct_despesa": fmt(rgps_share_desp, 2),
                "pessoal_real_bi": fmt(real_mi["pessoal_encargos"] / 1000.0, 2),
                "pessoal_pct_pib": fmt(pct_pib["pessoal_encargos"], 2),
                "pessoal_pct_despesa": fmt(pessoal_share_desp, 2),
                "bpc_loas_real_bi": fmt(real_mi["bpc_loas"] / 1000.0, 2),
                "bpc_loas_pct_pib": fmt(pct_pib["bpc_loas"], 2),
                "abono_seguro_real_bi": fmt(real_mi["abono_seguro_desemp"] / 1000.0, 2),
                "abono_seguro_pct_pib": fmt(pct_pib["abono_seguro_desemp"], 2),
                "bolsa_familia_real_bi": fmt(real_mi["bolsa_familia_aux_brasil"] / 1000.0, 2),
                "bolsa_familia_pct_pib": fmt(pct_pib["bolsa_familia_aux_brasil"], 2),
                "subsidios_subvencoes_real_bi": fmt(real_mi["subsidios_subvencoes"] / 1000.0, 2),
                "subsidios_subvencoes_pct_pib": fmt(pct_pib["subsidios_subvencoes"], 2),
                "sentencas_precatorios_tot_real_bi": fmt(prec_real / 1000.0, 2),
                "sentencas_precatorios_tot_pct_pib": fmt(prec_pct, 2),
                "creditos_extraordinarios_real_bi": fmt(real_mi["creditos_extraordinarios"] / 1000.0, 2),
                "creditos_extraordinarios_pct_pib": fmt(pct_pib["creditos_extraordinarios"], 2),
                "fundeb_uniao_real_bi": fmt(real_mi["fundeb_uniao"] / 1000.0, 2),
                "fundo_eleitoral_real_bi": fmt(real_mi["fundo_eleitoral"] / 1000.0, 2),
                # Discricionárias, Custeio Administrativo e Investimento Público (GND 4 e Total)
                "discricionarias_corr_bi": fmt(disc_corr / 1000.0, 2),
                "discricionarias_real_bi": fmt(disc_real / 1000.0, 2),
                "discricionarias_pct_pib": fmt(disc_pct, 2),
                "discricionarias_pct_despesa": fmt(disc_share_desp, 2),
                "discricionarias_var_real_pct": fmt(var_pct("disc_real_bi"), 2),
                "custeio_adm_rtn_real_bi": fmt(cust_adm_real / 1000.0, 2),
                "custeio_adm_rtn_pct_pib": fmt(cust_adm_pct, 2),
                "custeio_disc_residual_real_bi": fmt(cust_disc_est_real / 1000.0, 2),
                "custeio_disc_residual_pct_pib": fmt(cust_disc_est_pct, 2),
                "investimento_gnd4_corr_bi": fmt(inv_gnd4_corr / 1000.0, 2),
                "investimento_gnd4_real_bi": fmt(inv_gnd4_real / 1000.0, 2),
                "investimento_gnd4_pct_pib": fmt(inv_gnd4_pct, 2),
                "investimento_gnd4_pct_despesa": fmt(inv_gnd4_share_desp, 2),
                "investimento_gnd4_var_real_pct": fmt(var_pct("inv_gnd4_real_bi"), 2),
                "investimento_total_rtn_real_bi": fmt(inv_tot_real / 1000.0, 2),
                "investimento_total_rtn_pct_pib": fmt(inv_tot_pct, 2),
                # Resultados Fiscais e Macro
                "resultado_primario_rtn_corr_bi": fmt(corr_mi["resultado_primario_rtn"] / 1000.0, 2),
                "resultado_primario_rtn_real_bi": fmt(real_mi["resultado_primario_rtn"] / 1000.0, 2),
                "resultado_primario_rtn_pct_pib": fmt(pct_pib["resultado_primario_rtn"], 2),
                "resultado_primario_consol_bcb_pct_pib": fmt(prim_consol, 2),
                "juros_nominais_consol_bcb_pct_pib": fmt(juros_consol, 2),
                "dbgg_bcb_pct_pib": fmt(dbgg_pct, 2),
                "pib_var_real_pct": fmt(pib_var, 2),
                "taxa_investimento_fbkf_pct_pib": fmt(fbkf_pct, 2),
                "part_ind_transf_va_pct": fmt(ind_va_pct, 2),
                "ipca_pct": fmt(ipca_pct, 2),
                "juro_real_expost_pct": fmt(juro_real_pct, 2),
                "taxa_desocupacao_pct": fmt(desoc_pct, 2),
                "assalariados_formais_pct": fmt(assal_form_pct, 2),
                "taxa_informalidade_oficial_pct": fmt(informal_pct, 2),
            }
        )

    out_csv = PROC_DIR / "painel_regimes_fiscais_rtn_2015_2026.csv"
    write_csv(out_csv, list(rows_csv[0].keys()), rows_csv)

    # Resumo de auditoria e médias por regime fiscal
    regimes_blocos = [
        ("2015–2016 (Pré-Teto / Crise)", ["2015", "2016"]),
        ("2017–2019 (EC 95 Pré-COVID)", ["2017", "2018", "2019"]),
        ("2020–2022 (EC 95 Pandemia + Waivers)", ["2020", "2021", "2022"]),
        ("2023 (EC 126 PEC da Transição)", ["2023"]),
        ("2024–2025 (LC 200 Arcabouço — anos fechados)", ["2024", "2025"]),
        ("2026_12m_out (LC 200 — 12m até out/2026)", ["2026_12m_out"]),
    ]
    by_p = {r["periodo"]: r for r in rows_csv}
    cols_res = [
        "receita_liquida_pct_pib",
        "despesa_primaria_pct_pib",
        "despesa_primaria_real_bi",
        "obrigatorias_pct_despesa",
        "discricionarias_pct_despesa",
        "discricionarias_real_bi",
        "investimento_gnd4_pct_pib",
        "investimento_gnd4_real_bi",
        "resultado_primario_rtn_pct_pib",
        "dbgg_bcb_pct_pib",
        "pib_var_real_pct",
        "taxa_investimento_fbkf_pct_pib",
        "juro_real_expost_pct",
    ]
    medias_regimes: list[dict[str, Any]] = []
    for nome_b, ps in regimes_blocos:
        rec: dict[str, Any] = {"bloco": nome_b, "periodos": ps}
        for c in cols_res:
            vs = [to_float(by_p[p][c]) for p in ps if to_float(by_p[p][c]) is not None]
            rec[c] = round(statistics.fmean(vs), 2) if vs else None  # type: ignore[arg-type]
        medias_regimes.append(rec)

    max_diff_desp_corr = max(abs(x["diff_obrig_mais_disc_menos_total_corr_mi"]) for x in auditoria_identidades)
    max_diff_desp_real = max(abs(x["diff_obrig_mais_disc_menos_total_real_mi"]) for x in auditoria_identidades)
    max_diff_prim_corr = max(abs(x["diff_recliq_menos_desp_menos_prim_corr_mi"]) for x in auditoria_identidades)

    resumo = {
        "fonte_primaria": "Tesouro Nacional — RTN Série Histórica (tesouro_rtn_serie_historica.xlsx, atualização out/2026)",
        "base_deflacao_real": "Preços constantes de Outubro/2026 pelo IPCA (abas oficiais 1.2-B, 1.3-A e 1.4-A do Tesouro Nacional)",
        "denominador_pib_2026_12m_out": {
            "valor_bi": round(pib_4tri_2026q3_mi / 1000.0, 2),
            "nota": "Soma dos 4 trimestres correntes do IBGE SIDRA 1846 até 2026Q3 (2025Q4–2026Q3), último dado oficial disponível.",
        },
        "validacao_identidades_contabeis": {
            "n_periodos": len(auditoria_identidades),
            "max_diff_abs_obrig_mais_disc_eq_desp_total_corr_mi": round(max_diff_desp_corr, 6),
            "max_diff_abs_obrig_mais_disc_eq_desp_total_real_mi": round(max_diff_desp_real, 6),
            "max_diff_abs_recliq_menos_desp_eq_prim_corr_mi": round(max_diff_prim_corr, 6),
            "detalhes": auditoria_identidades,
        },
        "arquivo_gerado": {
            "caminho": str(out_csv.relative_to(SCRIPT_DIR.parent)),
            "n_linhas": len(rows_csv),
            "n_colunas": len(rows_csv[0]),
        },
        "medias_por_regime": medias_regimes,
    }

    with (PROC_DIR / "resumo_rtn_regimes_fiscais.json").open("w", encoding="utf-8") as f:
        json.dump(resumo, f, ensure_ascii=False, indent=2)

    print("=== Extração Granular RTN (Estudo 04) Concluída ===")
    print(f"  [OK] {out_csv.name}: {len(rows_csv)} linhas × {len(rows_csv[0])} colunas")
    print(f"  [VAL] max |Obrig + Disc - Desp Total| correntes = R$ {max_diff_desp_corr:.6f} mi")
    print(f"  [VAL] max |Obrig + Disc - Desp Total| reais     = R$ {max_diff_desp_real:.6f} mi")
    print(f"  [VAL] max |Rec Liq - Desp - Primário| correntes = R$ {max_diff_prim_corr:.6f} mi")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
