#!/usr/bin/env python3
"""
Fase 2 — Processamento, Validação Cruzada e Consolidação do Painel Expandido
Projeto: Brasil Economia — Agente 1 (Curador de Bibliografia e Dados)

Lê EXCLUSIVAMENTE os arquivos brutos em `dados/raw/` (Fase 1) e `dados/raw/fase2/` (Fase 2),
sem acessar a rede e sem modificar nenhum arquivo da Fase 1.

Gera em `dados/processed/`:
  1. painel_trabalho_estrutural_ibge.csv  (2012Q1–2026Q3)
  2. painel_trimestral_expandido.csv      (1996Q1–2026Q3, pronto para SVAR/BVAR/TVP-VAR)
  3. painel_anual_expandido.csv           (1989–2025, anos completos)
  4. painel_internacional_wdi_pwt.csv     (1989–2025, 7 países × WDI + PWT TFP)
  5. resumo_validacao_fase2.json          (auditoria completa + checagens cruzadas + tabelas panorâmicas)
"""

from __future__ import annotations

import csv
import json
import math
import statistics
import xml.etree.ElementTree as ET
import zipfile
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
RAW_DIR = SCRIPT_DIR / "raw"
RAW_F2 = RAW_DIR / "fase2"
PROC_DIR = SCRIPT_DIR / "processed"
PROC_DIR.mkdir(parents=True, exist_ok=True)


# =============================================================================
# UTILITÁRIOS
# =============================================================================

def load_json(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def to_float(val: Any) -> float | None:
    if val is None:
        return None
    if isinstance(val, (int, float)):
        return None if math.isnan(val) else float(val)
    s = str(val).strip()
    if s in ("", ".", "-", "...", "..", "X", "null", "None", "NaN"):
        return None
    if "," in s and "." not in s:
        s = s.replace(",", ".")
    try:
        v = float(s)
        return None if math.isnan(v) else v
    except ValueError:
        return None


def fmt(val: float | None, decimals: int = 4) -> str:
    if val is None or (isinstance(val, float) and math.isnan(val)):
        return ""
    return f"{val:.{decimals}f}"


def mean_safe(vals: list[float]) -> float | None:
    return statistics.fmean(vals) if vals else None


def parse_br_date(s: str) -> date:
    return datetime.strptime(s, "%d/%m/%Y").date()


def ym_str(y: int, m: int) -> str:
    return f"{y:04d}-{m:02d}"


def ym_to_quarter(ym: str) -> str:
    y, m = int(ym[:4]), int(ym[5:7])
    q = (m - 1) // 3 + 1
    return f"{y:04d}Q{q}"


def quarter_months(qstr: str) -> list[str]:
    y, q = int(qstr[:4]), int(qstr[5])
    m0 = (q - 1) * 3 + 1
    return [ym_str(y, m0), ym_str(y, m0 + 1), ym_str(y, m0 + 2)]


def iter_ym(start_ym: str, end_ym: str) -> list[str]:
    sy, sm = map(int, start_ym.split("-"))
    ey, em = map(int, end_ym.split("-"))
    out: list[str] = []
    y, m = sy, sm
    while (y, m) <= (ey, em):
        out.append(ym_str(y, m))
        m += 1
        if m == 13:
            m = 1
            y += 1
    return out


def excel_serial_to_date(serial: float) -> date:
    # Excel epoch (sistema 1900 com bug do ano bissexto 1900): 1899-12-30 + dias
    return date(1899, 12, 30) + timedelta(days=int(round(serial)))


def write_csv(path: Path, fieldnames: list[str], rows: list[dict[str, Any]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        w.writerows(rows)


def read_csv_dicts(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


# =============================================================================
# LEITORES ESPECÍFICOS DE FONTES DA FASE 2
# =============================================================================

def load_bcb_monthly(path: Path, codigo: str, nome: str) -> tuple[dict[str, float], dict[str, Any]]:
    raw = load_json(path)
    out: dict[str, float] = {}
    n_miss = 0
    for r in raw:
        dt_s = r.get("data")
        v = to_float(r.get("valor"))
        if not dt_s or v is None:
            n_miss += 1
            continue
        d = parse_br_date(dt_s)
        out[ym_str(d.year, d.month)] = v
    chaves = sorted(out.keys())
    lacunas = [ym for ym in iter_ym(chaves[0], chaves[-1]) if ym not in out] if chaves else []
    vals = [out[k] for k in chaves]
    audit = {
        "fonte": "BCB SGS",
        "codigo": codigo,
        "nome": nome,
        "frequencia": "mensal",
        "n_validos": len(out),
        "n_nulos": n_miss,
        "inicio": chaves[0] if chaves else None,
        "fim": chaves[-1] if chaves else None,
        "minimo": round(min(vals), 4) if vals else None,
        "maximo": round(max(vals), 4) if vals else None,
        "n_lacunas": len(lacunas),
    }
    return out, audit


def load_fred_csv(path: Path, fid: str, nome: str, freq: str) -> tuple[dict[str, float], dict[str, Any]]:
    """Retorna mapa mensal (YYYY-MM) ou anual (YYYY) conforme `freq`."""
    buckets: dict[str, list[float]] = defaultdict(list)
    n_valid = 0
    n_miss = 0
    datas_raw: list[str] = []
    with path.open("r", encoding="utf-8") as f:
        reader = csv.reader(f)
        next(reader, None)  # header
        for row in reader:
            if len(row) < 2:
                continue
            dt_s, val_s = row[0].strip(), row[1].strip()
            v = to_float(val_s)
            if v is None:
                n_miss += 1
                continue
            n_valid += 1
            datas_raw.append(dt_s)
            chave = dt_s[:4] if freq == "anual" else dt_s[:7]
            buckets[chave].append(v)

    agg = {k: statistics.fmean(vs) for k, vs in buckets.items()}
    chaves = sorted(agg.keys())
    vals_89 = [agg[k] for k in chaves if int(k[:4]) >= 1989]
    audit = {
        "fonte": "FRED",
        "codigo": fid,
        "nome": nome,
        "frequencia": freq,
        "n_validos_total": n_valid,
        "n_nulos": n_miss,
        "inicio_total": datas_raw[0] if datas_raw else None,
        "fim_total": datas_raw[-1] if datas_raw else None,
        "n_periodos_1989_atual": len(vals_89),
        "minimo_1989_atual": round(min(vals_89), 4) if vals_89 else None,
        "maximo_1989_atual": round(max(vals_89), 4) if vals_89 else None,
    }
    return agg, audit


def load_ipea_f2(path: Path, sercodigo: str, nome: str, freq: str) -> tuple[dict[str, float], dict[str, Any]]:
    raw = load_json(path)
    valores = raw.get("value", [])
    buckets: dict[str, list[float]] = defaultdict(list)
    n_valid = 0
    n_miss = 0
    datas_raw: list[str] = []
    for r in valores:
        dt_s = str(r.get("VALDATA", ""))[:10]
        v = to_float(r.get("VALVALOR"))
        if not dt_s or v is None:
            n_miss += 1
            continue
        n_valid += 1
        datas_raw.append(dt_s)
        buckets[dt_s[:7]].append(v)

    agg = {k: statistics.fmean(vs) for k, vs in buckets.items()}
    chaves = sorted(agg.keys())
    vals_89 = [agg[k] for k in chaves if int(k[:4]) >= 1989]
    audit = {
        "fonte": "Ipeadata OData v4",
        "codigo": sercodigo,
        "nome": nome,
        "frequencia": freq,
        "n_validos_total": n_valid,
        "n_nulos": n_miss,
        "inicio_total": min(datas_raw) if datas_raw else None,
        "fim_total": max(datas_raw) if datas_raw else None,
        "n_meses_1989_atual": len(vals_89),
        "minimo_1989_atual": round(min(vals_89), 4) if vals_89 else None,
        "maximo_1989_atual": round(max(vals_89), 4) if vals_89 else None,
    }
    return agg, audit


# =============================================================================
# LEITOR STDLIB PARA EXCEL (.XLSX) DO TESOURO NACIONAL (RTN)
# =============================================================================

def col_letters_to_idx(col_ref: str) -> int:
    """Converte referência de célula (ex.: 'AB12') no índice 0-based da coluna."""
    letters = "".join(ch for ch in col_ref if ch.isalpha())
    idx = 0
    for ch in letters:
        idx = idx * 26 + (ord(ch.upper()) - ord("A") + 1)
    return idx - 1


def read_xlsx_sheet(xlsx_path: Path, sheet_name: str) -> dict[int, dict[int, Any]]:
    """Lê uma aba do .xlsx retornando {num_linha_1based: {col_idx_0based: valor}}."""
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(xlsx_path) as z:
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        rid = None
        for s in wb.findall(".//m:sheet", ns):
            if s.attrib.get("name") == sheet_name:
                rid = s.attrib.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id")
                break
        if rid is None:
            raise KeyError(f"Aba '{sheet_name}' não encontrada em {xlsx_path}")

        rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        target = None
        for r in rels:
            if r.attrib.get("Id") == rid:
                target = ("xl/" + r.attrib["Target"].lstrip("/")).replace("xl/xl/", "xl/")
                break
        if target is None:
            raise KeyError(f"Relationship '{rid}' não encontrada em {xlsx_path}")

        ss: list[str] = []
        if "xl/sharedStrings.xml" in z.namelist():
            sst = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in sst.findall("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}si"):
                ss.append("".join(t.text or "" for t in si.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t")))

        root = ET.fromstring(z.read(target))
        rows_out: dict[int, dict[int, Any]] = {}
        for row in root.findall(".//m:sheetData/m:row", ns):
            rnum = int(row.attrib["r"])
            row_dict: dict[int, Any] = {}
            for c in row.findall("m:c", ns):
                cidx = col_letters_to_idx(c.attrib["r"])
                t = c.attrib.get("t")
                v = c.find("m:v", ns)
                if v is None or v.text is None:
                    continue
                raw_val = v.text
                if t == "s" and raw_val.isdigit():
                    row_dict[cidx] = ss[int(raw_val)]
                else:
                    num = to_float(raw_val)
                    row_dict[cidx] = num if num is not None else raw_val
            if row_dict:
                rows_out[rnum] = row_dict
    return rows_out


def parse_tesouro_rtn(xlsx_path: Path) -> dict[str, Any]:
    """
    Extrai séries oficiais do RTN (Tesouro Nacional):
      - Mensais (R$ milhões correntes):
          * Aba 1.1: Receita Líquida (3.), Despesa Primária Total (4.), Resultado Primário Acima da Linha (5.) [1997-01 a 2026-10]
          * Aba 1.3: Investimento Total do Governo Central (1.) e Investimentos GND 4 (1.1) [2008-01 a 2026-10]
      - Anuais (% do PIB, oficiais do Tesouro, convertidas de fração decimal para %):
          * Aba 2.2-A: Receita Líquida, Despesa Primária Total, Resultado Primário Acima da Linha [1997–2025]
          * Aba 2.3-A: Investimento Total do Governo Central e Investimentos GND 4 [2008–2025]
    """
    def find_row_by_prefix(sheet_rows: dict[int, dict[int, Any]], prefix: str) -> int:
        p_low = prefix.lower()
        for rnum in sorted(sheet_rows.keys()):
            lbl = str(sheet_rows[rnum].get(0, "")).strip().lower()
            if lbl.startswith(p_low):
                return rnum
        raise KeyError(f"Linha iniciando com '{prefix}' não encontrada.")

    # --- Mensal 1.1 ---
    s11 = read_xlsx_sheet(xlsx_path, "1.1")
    header_11 = s11[5]
    col_to_ym_11: dict[int, str] = {}
    for cidx, val in header_11.items():
        if cidx == 0:
            continue
        if isinstance(val, (int, float)) and val > 30000:
            d = excel_serial_to_date(val)
            col_to_ym_11[cidx] = ym_str(d.year, d.month)

    r_recliq_11 = find_row_by_prefix(s11, "3. receita")
    r_desp_11 = find_row_by_prefix(s11, "4. despesa total")
    r_prim_11 = find_row_by_prefix(s11, "5. resultado prim")

    rtn_mensal: dict[str, dict[str, float]] = defaultdict(dict)
    for cidx, ym in col_to_ym_11.items():
        v_rec = to_float(s11[r_recliq_11].get(cidx))
        v_desp = to_float(s11[r_desp_11].get(cidx))
        v_prim = to_float(s11[r_prim_11].get(cidx))
        if v_rec is not None:
            rtn_mensal[ym]["receita_liq_mi"] = v_rec
        if v_desp is not None:
            rtn_mensal[ym]["despesa_prim_mi"] = v_desp
        if v_prim is not None:
            rtn_mensal[ym]["resultado_prim_mi"] = v_prim

    # --- Mensal 1.3 (Investimento Governo Central) ---
    s13 = read_xlsx_sheet(xlsx_path, "1.3")
    header_13 = s13[5]
    col_to_ym_13: dict[int, str] = {}
    for cidx, val in header_13.items():
        if cidx == 0:
            continue
        if isinstance(val, (int, float)) and val > 30000:
            d = excel_serial_to_date(val)
            col_to_ym_13[cidx] = ym_str(d.year, d.month)

    r_inv_tot_13 = find_row_by_prefix(s13, "1. investimento total")
    r_inv_gnd4_13 = find_row_by_prefix(s13, "1.1 investimentos")
    for cidx, ym in col_to_ym_13.items():
        v_it = to_float(s13[r_inv_tot_13].get(cidx))
        v_g4 = to_float(s13[r_inv_gnd4_13].get(cidx))
        if v_it is not None:
            rtn_mensal[ym]["investimento_total_mi"] = v_it
        if v_g4 is not None:
            rtn_mensal[ym]["investimento_gnd4_mi"] = v_g4

    # --- Anual 2.2-A (% PIB, fração decimal -> *100) ---
    s22a = read_xlsx_sheet(xlsx_path, "2.2-A")
    header_22a = s22a[5]
    col_to_yr_22a: dict[int, int] = {}
    for cidx, val in header_22a.items():
        if cidx == 0:
            continue
        vf = to_float(val)
        if vf is not None and 1990 <= vf <= 2030:
            col_to_yr_22a[cidx] = int(round(vf))

    r_recliq_22a = find_row_by_prefix(s22a, "3. receita")
    r_desp_22a = find_row_by_prefix(s22a, "4. despesa total")
    r_prim_22a = find_row_by_prefix(s22a, "5. resultado prim")

    rtn_anual_pct_pib: dict[int, dict[str, float]] = defaultdict(dict)
    for cidx, yr in col_to_yr_22a.items():
        v_rec = to_float(s22a[r_recliq_22a].get(cidx))
        v_desp = to_float(s22a[r_desp_22a].get(cidx))
        v_prim = to_float(s22a[r_prim_22a].get(cidx))
        if v_rec is not None:
            rtn_anual_pct_pib[yr]["receita_liq_pct_pib"] = v_rec * 100.0
        if v_desp is not None:
            rtn_anual_pct_pib[yr]["despesa_prim_pct_pib"] = v_desp * 100.0
        if v_prim is not None:
            rtn_anual_pct_pib[yr]["resultado_prim_pct_pib"] = v_prim * 100.0

    # --- Anual 2.3-A (Investimento Governo Central % PIB, fração decimal -> *100) ---
    s23a = read_xlsx_sheet(xlsx_path, "2.3-A")
    header_23a = s23a[5]
    col_to_yr_23a: dict[int, int] = {}
    for cidx, val in header_23a.items():
        if cidx == 0:
            continue
        vf = to_float(val)
        if vf is not None and 1990 <= vf <= 2030:
            col_to_yr_23a[cidx] = int(round(vf))

    r_inv_tot_23a = find_row_by_prefix(s23a, "1. investimento total")
    r_inv_gnd4_23a = find_row_by_prefix(s23a, "1.1 investimentos")
    for cidx, yr in col_to_yr_23a.items():
        v_it = to_float(s23a[r_inv_tot_23a].get(cidx))
        v_g4 = to_float(s23a[r_inv_gnd4_23a].get(cidx))
        if v_it is not None:
            rtn_anual_pct_pib[yr]["investimento_total_pct_pib"] = v_it * 100.0
        if v_g4 is not None:
            rtn_anual_pct_pib[yr]["investimento_gnd4_pct_pib"] = v_g4 * 100.0

    yms_11 = sorted(col_to_ym_11.values())
    yms_13 = sorted(col_to_ym_13.values())
    yrs_22a = sorted(col_to_yr_22a.values())
    yrs_23a = sorted(col_to_yr_23a.values())

    return {
        "mensal": dict(rtn_mensal),
        "anual_pct_pib": dict(rtn_anual_pct_pib),
        "audit": {
            "fonte": "Tesouro Nacional (RTN - CKAN)",
            "mensal_fiscal_1_1": {"inicio": yms_11[0], "fim": yms_11[-1], "n_meses": len(yms_11)},
            "mensal_investimento_1_3": {"inicio": yms_13[0], "fim": yms_13[-1], "n_meses": len(yms_13)},
            "anual_fiscal_2_2A": {"inicio": yrs_22a[0], "fim": yrs_22a[-1], "n_anos": len(yrs_22a)},
            "anual_investimento_2_3A": {"inicio": yrs_23a[0], "fim": yrs_23a[-1], "n_anos": len(yrs_23a)},
        },
    }


# =============================================================================
# PROCESSAMENTO PRINCIPAL
# =============================================================================

def main() -> int:
    auditoria_f2: list[dict[str, Any]] = []

    # =========================================================================
    # 1. BLOCO C — MERCADO DE TRABALHO ESTRUTURAL (IBGE SIDRA 4092, 4097, 8529)
    # =========================================================================
    raw_4092 = load_json(RAW_F2 / "ibge_sidra_4092_pnadc_forca_trabalho_condicao.json")
    raw_4097 = load_json(RAW_F2 / "ibge_sidra_4097_pnadc_posicao_ocupacao_categoria.json")
    raw_8529 = load_json(RAW_F2 / "ibge_sidra_8529_pnadc_taxa_informalidade.json")

    d4092: dict[str, dict[str, float]] = defaultdict(dict)
    for r in raw_4092[1:]:
        p = str(r.get("D3C", "")).strip()
        c = str(r.get("D4C", "")).strip()
        v = to_float(r.get("V"))
        if p and c and v is not None:
            d4092[f"{p[:4]}Q{int(p[4:])}"][c] = v

    d4097: dict[str, dict[str, float]] = defaultdict(dict)
    for r in raw_4097[1:]:
        p = str(r.get("D3C", "")).strip()
        c = str(r.get("D4C", "")).strip()
        v = to_float(r.get("V"))
        if p and c and v is not None:
            d4097[f"{p[:4]}Q{int(p[4:])}"][c] = v

    d8529: dict[str, float] = {}
    for r in raw_8529[1:]:
        p = str(r.get("D3C", "")).strip()
        v = to_float(r.get("V"))
        if p and v is not None:
            d8529[f"{p[:4]}Q{int(p[4:])}"] = v

    tris_trab = sorted(set(d4092.keys()) | set(d4097.keys()))
    rows_trab: list[dict[str, Any]] = []
    trab_by_q: dict[str, dict[str, float | None]] = {}
    diffs_ocup_4092_4097: list[float] = []

    for qstr in tris_trab:
        y, q = int(qstr[:4]), int(qstr[5])
        c92 = d4092.get(qstr, {})
        c97 = d4097.get(qstr, {})

        pia = c92.get("32385")
        ft = c92.get("32386")
        ocup92 = c92.get("32387")
        desoc92 = c92.get("32446")
        fora_ft = c92.get("32447")

        tot97 = c97.get("96165")
        if ocup92 is not None and tot97 is not None:
            diffs_ocup_4092_4097.append(abs(ocup92 - tot97))

        priv_clt = c97.get("31722")
        priv_sc = c97.get("31723")
        dom_cc = c97.get("31725")
        dom_sc = c97.get("31726")
        pub_tot = c97.get("31727")
        pub_cc = c97.get("31728")
        pub_sc = c97.get("31729")
        pub_est = c97.get("31730")
        empr = c97.get("96170")
        cp = c97.get("96171")
        fam = c97.get("31731")

        def pct_ocup(x: float | None) -> float | None:
            return (100.0 * x / tot97) if (x is not None and tot97) else None

        tx_part = (100.0 * ft / pia) if (ft is not None and pia) else None
        tx_desoc = (100.0 * desoc92 / ft) if (desoc92 is not None and ft) else None
        niv_ocup = (100.0 * ocup92 / pia) if (ocup92 is not None and pia) else None

        assal_form = (
            100.0 * (priv_clt + dom_cc + pub_cc + pub_est) / tot97
            if all(v is not None for v in (priv_clt, dom_cc, pub_cc, pub_est, tot97))
            else None
        )
        sem_cart_priv_dom = (
            100.0 * (priv_sc + dom_sc) / tot97
            if all(v is not None for v in (priv_sc, dom_sc, tot97))
            else None
        )
        inf_proxy_ampla = (
            100.0 * (priv_sc + dom_sc + cp + fam) / tot97
            if all(v is not None for v in (priv_sc, dom_sc, cp, fam, tot97))
            else None
        )
        inf_oficial = d8529.get(qstr)
        form_oficial = (100.0 - inf_oficial) if inf_oficial is not None else None

        rec_num = {
            "taxa_participacao_pct": tx_part,
            "taxa_desocupacao_tri_pct": tx_desoc,
            "nivel_ocupacao_pct": niv_ocup,
            "privado_com_carteira_pct": pct_ocup(priv_clt),
            "privado_sem_carteira_pct": pct_ocup(priv_sc),
            "domestico_com_carteira_pct": pct_ocup(dom_cc),
            "domestico_sem_carteira_pct": pct_ocup(dom_sc),
            "setor_publico_total_pct": pct_ocup(pub_tot),
            "setor_publico_estatutario_pct": pct_ocup(pub_est),
            "empregador_pct": pct_ocup(empr),
            "conta_propria_pct": pct_ocup(cp),
            "familiar_auxiliar_pct": pct_ocup(fam),
            "assalariados_formais_pct": assal_form,
            "sem_carteira_priv_dom_pct": sem_cart_priv_dom,
            "informalidade_proxy_ampla_pct": inf_proxy_ampla,
            "taxa_informalidade_oficial_ibge_pct": inf_oficial,
            "taxa_formalidade_oficial_ibge_pct": form_oficial,
        }
        trab_by_q[qstr] = rec_num

        rows_trab.append(
            {
                "trimestre": qstr,
                "ano": y,
                "tri": q,
                "pia_14mais_mil": fmt(pia, 1),
                "forca_trabalho_mil": fmt(ft, 1),
                "ocupados_mil": fmt(ocup92, 1),
                "desocupados_mil": fmt(desoc92, 1),
                "fora_forca_mil": fmt(fora_ft, 1),
                "taxa_participacao_pct": fmt(tx_part, 2),
                "taxa_desocupacao_tri_pct": fmt(tx_desoc, 2),
                "nivel_ocupacao_pct": fmt(niv_ocup, 2),
                "privado_com_carteira_mil": fmt(priv_clt, 1),
                "privado_sem_carteira_mil": fmt(priv_sc, 1),
                "conta_propria_mil": fmt(cp, 1),
                "empregador_mil": fmt(empr, 1),
                "privado_com_carteira_pct": fmt(rec_num["privado_com_carteira_pct"], 2),
                "privado_sem_carteira_pct": fmt(rec_num["privado_sem_carteira_pct"], 2),
                "domestico_com_carteira_pct": fmt(rec_num["domestico_com_carteira_pct"], 2),
                "domestico_sem_carteira_pct": fmt(rec_num["domestico_sem_carteira_pct"], 2),
                "setor_publico_total_pct": fmt(rec_num["setor_publico_total_pct"], 2),
                "setor_publico_estatutario_pct": fmt(rec_num["setor_publico_estatutario_pct"], 2),
                "empregador_pct": fmt(rec_num["empregador_pct"], 2),
                "conta_propria_pct": fmt(rec_num["conta_propria_pct"], 2),
                "familiar_auxiliar_pct": fmt(rec_num["familiar_auxiliar_pct"], 2),
                "assalariados_formais_pct": fmt(assal_form, 2),
                "sem_carteira_priv_dom_pct": fmt(sem_cart_priv_dom, 2),
                "informalidade_proxy_ampla_pct": fmt(inf_proxy_ampla, 2),
                "taxa_informalidade_oficial_ibge_pct": fmt(inf_oficial, 2),
                "taxa_formalidade_oficial_ibge_pct": fmt(form_oficial, 2),
            }
        )

    write_csv(PROC_DIR / "painel_trabalho_estrutural_ibge.csv", list(rows_trab[0].keys()), rows_trab)
    auditoria_f2.extend(
        [
            {"fonte": "IBGE SIDRA", "codigo": "4092", "nome": "PNAD-C Força de trabalho e ocupação", "n_trimestres": len(d4092), "inicio": min(d4092), "fim": max(d4092)},
            {"fonte": "IBGE SIDRA", "codigo": "4097", "nome": "PNAD-C Posição na ocupação e categoria", "n_trimestres": len(d4097), "inicio": min(d4097), "fim": max(d4097)},
            {"fonte": "IBGE SIDRA", "codigo": "8529", "nome": "PNAD-C Taxa de informalidade oficial", "n_trimestres": len(d8529), "inicio": min(d8529), "fim": max(d8529)},
        ]
    )

    # =========================================================================
    # 2. CARREGAR BLOCOS A & B (BCB SGS + TESOURO RTN + IPEADATA + FRED)
    # =========================================================================
    nfsp_prim, a_5793 = load_bcb_monthly(RAW_F2 / "bcb_sgs_5793_nfsp_primario_12m_pct_pib.json", "5793", "NFSP Primário 12m (% PIB)")
    nfsp_jur, a_5760 = load_bcb_monthly(RAW_F2 / "bcb_sgs_5760_nfsp_juros_nominais_12m_pct_pib.json", "5760", "NFSP Juros Nominais 12m (% PIB)")
    nfsp_nom, a_5727 = load_bcb_monthly(RAW_F2 / "bcb_sgs_5727_nfsp_nominal_12m_pct_pib.json", "5727", "NFSP Nominal 12m (% PIB)")
    dlsp, a_4513 = load_bcb_monthly(RAW_F2 / "bcb_sgs_4513_dlsp_pct_pib.json", "4513", "DLSP (% PIB)")
    cred_tot, a_20622 = load_bcb_monthly(RAW_F2 / "bcb_sgs_20622_credito_total_pct_pib.json", "20622", "Crédito Total (% PIB)")
    cred_liv, a_20625 = load_bcb_monthly(RAW_F2 / "bcb_sgs_20625_credito_livre_pct_pib.json", "20625", "Crédito Livre (% PIB)")
    cred_dir, a_20628 = load_bcb_monthly(RAW_F2 / "bcb_sgs_20628_credito_direcionado_pct_pib.json", "20628", "Crédito Direcionado (% PIB)")
    tx_cred, a_20714 = load_bcb_monthly(RAW_F2 / "bcb_sgs_20714_taxa_juros_credito_total_aa.json", "20714", "Taxa média juros crédito (% a.a.)")
    spr_cred, a_20783 = load_bcb_monthly(RAW_F2 / "bcb_sgs_20783_spread_credito_total_pp.json", "20783", "Spread médio crédito (p.p.)")
    icbr_brl, a_27574 = load_bcb_monthly(RAW_F2 / "bcb_sgs_27574_icbr_geral_brl.json", "27574", "IC-Br Geral (R$)")
    icbr_usd, a_29042 = load_bcb_monthly(RAW_F2 / "bcb_sgs_29042_icbr_geral_usd.json", "29042", "IC-Br Geral (US$)")
    icbr_agro, a_27575 = load_bcb_monthly(RAW_F2 / "bcb_sgs_27575_icbr_agro_brl.json", "27575", "IC-Br Agropecuária (R$)")
    icbr_met, a_27576 = load_bcb_monthly(RAW_F2 / "bcb_sgs_27576_icbr_metal_brl.json", "27576", "IC-Br Metal (R$)")
    icbr_ene, a_27577 = load_bcb_monthly(RAW_F2 / "bcb_sgs_27577_icbr_energia_brl.json", "27577", "IC-Br Energia (R$)")
    tc_pib, a_23079 = load_bcb_monthly(RAW_F2 / "bcb_sgs_23079_transacoes_correntes_12m_pct_pib.json", "23079", "Transações Correntes 12m (% PIB)")
    idp_pib, a_23080 = load_bcb_monthly(RAW_F2 / "bcb_sgs_23080_idp_12m_pct_pib.json", "23080", "IDP 12m (% PIB)")

    ttr_m, a_ttr = load_ipea_f2(RAW_F2 / "ipeadata_FUNCEX12_TTR12_termos_de_troca_funcex.json", "FUNCEX12_TTR12", "Termos de Troca (Funcex, 2018=100)", "mensal")
    embi_m, a_embi = load_ipea_f2(RAW_F2 / "ipeadata_JPM366_EMBI366_embi_risco_brasil.json", "JPM366_EMBI366", "EMBI+ Risco-Brasil (bps)", "diaria->mensal")
    fedfunds_m, a_ff = load_fred_csv(RAW_F2 / "fred_FEDFUNDS_fed_funds_rate.csv", "FEDFUNDS", "US Fed Funds Rate (% a.a.)", "mensal")
    dgs10_m, a_dgs10 = load_fred_csv(RAW_F2 / "fred_DGS10_us_treasury_10y.csv", "DGS10", "US Treasury 10Y (% a.a.)", "diaria->mensal")

    rtn = parse_tesouro_rtn(RAW_F2 / "tesouro_rtn_serie_historica.xlsx")
    rtn_m = rtn["mensal"]
    rtn_anual = rtn["anual_pct_pib"]

    auditoria_f2.extend([
        a_5793, a_5760, a_5727, a_4513, a_20622, a_20625, a_20628, a_20714, a_20783,
        a_27574, a_29042, a_27575, a_27576, a_27577, a_23079, a_23080,
        a_ttr, a_embi, a_ff, a_dgs10, rtn["audit"],
    ])

    # Validação cruzada 1: Identidade NFSP Nominal = Primário + Juros Nominais
    comuns_nfsp = sorted(set(nfsp_nom) & set(nfsp_prim) & set(nfsp_jur))
    diff_nfsp_max = max(abs(nfsp_nom[k] - (nfsp_prim[k] + nfsp_jur[k])) for k in comuns_nfsp) if comuns_nfsp else None

    # Validação cruzada 2: Crédito Total = Livre + Direcionado
    comuns_cred = sorted(set(cred_tot) & set(cred_liv) & set(cred_dir))
    diff_cred_max = max(abs(cred_tot[k] - (cred_liv[k] + cred_dir[k])) for k in comuns_cred) if comuns_cred else None

    # =========================================================================
    # 3. PAINEL TRIMESTRAL EXPANDIDO (1996Q1–2026Q3)
    # =========================================================================
    base_tri = read_csv_dicts(PROC_DIR / "painel_trimestral_ibge.csv")
    base_men_rows = read_csv_dicts(PROC_DIR / "painel_mensal_bcb.csv")
    base_men: dict[str, dict[str, float | None]] = {}
    for r in base_men_rows:
        ym = r["ano_mes"]
        base_men[ym] = {k: to_float(v) for k, v in r.items() if k not in ("ano_mes", "ano", "mes")}

    # Mapear PIB corrente trimestral para calcular razões RTN 4-trimestres / PIB 4-trimestres
    pib_q_map: dict[str, float] = {}
    for r in base_tri:
        v = to_float(r["pib_corrente_mi"])
        if v is not None:
            pib_q_map[r["trimestre"]] = v

    # Agregar fluxos mensais do RTN por trimestre (exige 3 meses no trimestre)
    rtn_q: dict[str, dict[str, float]] = defaultdict(dict)
    for r in base_tri:
        qstr = r["trimestre"]
        ms = quarter_months(qstr)
        for campo in ("receita_liq_mi", "despesa_prim_mi", "resultado_prim_mi", "investimento_total_mi", "investimento_gnd4_mi"):
            if all(m in rtn_m and campo in rtn_m[m] for m in ms):
                rtn_q[qstr][campo] = sum(rtn_m[m][campo] for m in ms)

    q_list = [r["trimestre"] for r in base_tri]
    rows_tri_exp: list[dict[str, Any]] = []
    rtn_inv_4tri_q4: dict[int, float] = {}

    def q_mean(mp: dict[str, float], ms: list[str]) -> float | None:
        vs = [mp[m] for m in ms if m in mp]
        return mean_safe(vs) if len(vs) == 3 else None

    def q_end(mp: dict[str, float], ms: list[str]) -> float | None:
        return mp.get(ms[-1])

    def q_base_mean(col: str, ms: list[str]) -> float | None:
        vs = [base_men[m][col] for m in ms if m in base_men and base_men[m].get(col) is not None]
        return mean_safe(vs) if len(vs) == 3 else None  # type: ignore[arg-type]

    def q_base_end(col: str, ms: list[str]) -> float | None:
        return base_men.get(ms[-1], {}).get(col)

    for idx, r in enumerate(base_tri):
        qstr = r["trimestre"]
        ms = quarter_months(qstr)

        # IPCA composto no trimestre
        ipcas = [base_men[m]["ipca_mensal_pct"] for m in ms if m in base_men and base_men[m].get("ipca_mensal_pct") is not None]
        ipca_tri = None
        if len(ipcas) == 3:
            acc = 1.0
            for x in ipcas:
                acc *= 1.0 + x / 100.0  # type: ignore[operator]
            ipca_tri = (acc - 1.0) * 100.0

        # Selic acumulada no trimestre anualizada
        selics = [base_men[m]["selic_acum_mes_pct"] for m in ms if m in base_men and base_men[m].get("selic_acum_mes_pct") is not None]
        selic_tri_aa = None
        if len(selics) == 3:
            acc = 1.0
            for x in selics:
                acc *= 1.0 + x / 100.0  # type: ignore[operator]
            selic_tri_aa = (acc ** 4 - 1.0) * 100.0

        # RTN 4-trimestres (% PIB)
        rtn_rec_4t = rtn_desp_4t = rtn_prim_4t = rtn_inv_4t = rtn_gnd4_4t = None
        if idx >= 3:
            win = q_list[idx - 3 : idx + 1]
            if all(w in pib_q_map for w in win):
                pib_4t = sum(pib_q_map[w] for w in win)
                if all("receita_liq_mi" in rtn_q.get(w, {}) for w in win):
                    rtn_rec_4t = 100.0 * sum(rtn_q[w]["receita_liq_mi"] for w in win) / pib_4t
                if all("despesa_prim_mi" in rtn_q.get(w, {}) for w in win):
                    rtn_desp_4t = 100.0 * sum(rtn_q[w]["despesa_prim_mi"] for w in win) / pib_4t
                if all("resultado_prim_mi" in rtn_q.get(w, {}) for w in win):
                    rtn_prim_4t = 100.0 * sum(rtn_q[w]["resultado_prim_mi"] for w in win) / pib_4t
                if all("investimento_total_mi" in rtn_q.get(w, {}) for w in win):
                    rtn_inv_4t = 100.0 * sum(rtn_q[w]["investimento_total_mi"] for w in win) / pib_4t
                    if qstr.endswith("Q4"):
                        rtn_inv_4tri_q4[int(qstr[:4])] = rtn_inv_4t
                if all("investimento_gnd4_mi" in rtn_q.get(w, {}) for w in win):
                    rtn_gnd4_4t = 100.0 * sum(rtn_q[w]["investimento_gnd4_mi"] for w in win) / pib_4t

        nfsp_p_end = q_end(nfsp_prim, ms)
        prim_conv_end = (-nfsp_p_end) if nfsp_p_end is not None else None
        tb = trab_by_q.get(qstr, {})

        row_out = dict(r)
        row_out.update(
            {
                # Fase 1 Monetário / Preços / Câmbio / DBGG
                "ipca_tri_pct": fmt(ipca_tri, 4),
                "ipca_12m_fim_tri_pct": fmt(q_base_end("ipca_12m_pct", ms), 4),
                "selic_tri_anualizada_pct": fmt(selic_tri_aa, 4),
                "selic_12m_fim_tri_pct": fmt(q_base_end("selic_12m_pct", ms), 4),
                "selic_meta_media_tri_pct": fmt(q_base_mean("selic_meta_media_pct_aa", ms), 4),
                "juro_real_expost_12m_fim_tri_pct": fmt(q_base_end("juro_real_expost_12m_pct", ms), 4),
                "cambio_usd_brl_media_tri": fmt(q_base_mean("cambio_usd_brl_media", ms), 4),
                "cambio_real_usd_media_tri": fmt(q_base_mean("cambio_real_ipca_usd_idx", ms), 4),
                "cambio_efetivo_real_media_tri": fmt(q_base_mean("cambio_efetivo_real_ipca_idx", ms), 4),
                "dbgg_fim_tri_pct_pib": fmt(q_base_end("dbgg_pct_pib", ms), 4),
                "salario_minimo_real_media_tri": fmt(q_base_mean("salario_minimo_real_brl", ms), 2),
                # Bloco A — Fiscal Detalhado, RTN e Crédito
                "nfsp_primario_12m_fim_tri_pct_pib": fmt(nfsp_p_end, 4),
                "resultado_primario_conv_12m_fim_tri_pct_pib": fmt(prim_conv_end, 4),
                "nfsp_juros_12m_fim_tri_pct_pib": fmt(q_end(nfsp_jur, ms), 4),
                "nfsp_nominal_12m_fim_tri_pct_pib": fmt(q_end(nfsp_nom, ms), 4),
                "dlsp_fim_tri_pct_pib": fmt(q_end(dlsp, ms), 4),
                "rtn_receita_liq_4tri_pct_pib": fmt(rtn_rec_4t, 4),
                "rtn_despesa_prim_4tri_pct_pib": fmt(rtn_desp_4t, 4),
                "rtn_resultado_prim_4tri_pct_pib": fmt(rtn_prim_4t, 4),
                "rtn_investimento_pub_4tri_pct_pib": fmt(rtn_inv_4t, 4),
                "rtn_investimento_gnd4_4tri_pct_pib": fmt(rtn_gnd4_4t, 4),
                "credito_total_fim_tri_pct_pib": fmt(q_end(cred_tot, ms), 4),
                "credito_livre_fim_tri_pct_pib": fmt(q_end(cred_liv, ms), 4),
                "credito_direcionado_fim_tri_pct_pib": fmt(q_end(cred_dir, ms), 4),
                "taxa_juros_credito_media_tri_aa": fmt(q_mean(tx_cred, ms), 4),
                "spread_credito_media_tri_pp": fmt(q_mean(spr_cred, ms), 4),
                # Bloco B — Setor Externo, Commodities e Liquidez Global
                "icbr_geral_brl_media_tri": fmt(q_mean(icbr_brl, ms), 4),
                "icbr_geral_usd_media_tri": fmt(q_mean(icbr_usd, ms), 4),
                "icbr_agro_brl_media_tri": fmt(q_mean(icbr_agro, ms), 4),
                "icbr_metal_brl_media_tri": fmt(q_mean(icbr_met, ms), 4),
                "icbr_energia_brl_media_tri": fmt(q_mean(icbr_ene, ms), 4),
                "termos_de_troca_media_tri": fmt(q_mean(ttr_m, ms), 4),
                "embi_brasil_media_tri_bps": fmt(q_mean(embi_m, ms), 2),
                "transacoes_correntes_12m_fim_tri_pct_pib": fmt(q_end(tc_pib, ms), 4),
                "idp_12m_fim_tri_pct_pib": fmt(q_end(idp_pib, ms), 4),
                "fed_funds_media_tri_pct": fmt(q_mean(fedfunds_m, ms), 4),
                "us_treasury_10y_media_tri_pct": fmt(q_mean(dgs10_m, ms), 4),
                # Bloco C — Trabalho Estrutural (2012Q1+)
                "taxa_desocupacao_tri_pct": fmt(tb.get("taxa_desocupacao_tri_pct"), 2),
                "assalariados_formais_pct": fmt(tb.get("assalariados_formais_pct"), 2),
                "privado_com_carteira_pct": fmt(tb.get("privado_com_carteira_pct"), 2),
                "sem_carteira_priv_dom_pct": fmt(tb.get("sem_carteira_priv_dom_pct"), 2),
                "conta_propria_pct": fmt(tb.get("conta_propria_pct"), 2),
                "taxa_informalidade_oficial_ibge_pct": fmt(tb.get("taxa_informalidade_oficial_ibge_pct"), 2),
            }
        )
        rows_tri_exp.append(row_out)

    write_csv(PROC_DIR / "painel_trimestral_expandido.csv", list(rows_tri_exp[0].keys()), rows_tri_exp)

    # Validação cruzada 3: RTN Investimento 4-tri Q4 (1.3 / IBGE 1846) vs aba oficial 2.3-A (% PIB)
    comuns_rtn_inv = sorted(y for y in rtn_inv_4tri_q4 if y in rtn_anual and "investimento_total_pct_pib" in rtn_anual[y])
    diff_rtn_inv_max = (
        max(abs(rtn_inv_4tri_q4[y] - rtn_anual[y]["investimento_total_pct_pib"]) for y in comuns_rtn_inv)
        if comuns_rtn_inv
        else None
    )

    # =========================================================================
    # 4. BLOCO D — PAINEL INTERNACIONAL WDI + PWT TFP (1989–2025, 7 PAÍSES)
    # =========================================================================
    PAISES_MAP = {
        "BRA": "Brasil",
        "KOR": "Coreia do Sul",
        "CHN": "China",
        "POL": "Polônia",
        "CHL": "Chile",
        "MEX": "México",
        "USA": "Estados Unidos",
    }
    WDI_FILES = [
        ("NY.GDP.PCAP.PP.KD", "wdi_NY_GDP_PCAP_PP_KD_pib_per_capita_ppc_const.json", "pib_per_capita_ppc_const"),
        ("NE.GDI.FTOT.ZS", "wdi_NE_GDI_FTOT_ZS_fbkf_pct_pib.json", "fbkf_pct_pib_wdi"),
        ("NV.IND.MANF.ZS", "wdi_NV_IND_MANF_ZS_industria_transf_pct_pib.json", "industria_transf_pct_pib_wdi"),
        ("TX.VAL.MANF.ZS.UN", "wdi_TX_VAL_MANF_ZS_UN_exp_manufaturados_pct_merc.json", "exp_manufaturados_pct_merc"),
        ("TX.VAL.TECH.MF.ZS", "wdi_TX_VAL_TECH_MF_ZS_exp_alta_tec_pct_manuf.json", "exp_alta_tec_pct_manuf"),
        ("NY.GNS.ICTR.ZS", "wdi_NY_GNS_ICTR_ZS_poupanca_bruta_pct_pib.json", "poupanca_bruta_pct_pib"),
        ("SL.GDP.PCAP.EM.KD", "wdi_SL_GDP_PCAP_EM_KD_pib_por_ocupado_ppc_const.json", "pib_por_ocupado_ppc_const"),
        ("NE.TRD.GNFS.ZS", "wdi_NE_TRD_GNFS_ZS_abertura_comercial_pct_pib.json", "abertura_comercial_pct_pib"),
        ("GB.XPD.RSDV.GD.ZS", "wdi_GB_XPD_RSDV_GD_ZS_gasto_pd_pct_pib.json", "gasto_pd_pct_pib"),
    ]

    wdi_data: dict[tuple[str, int], dict[str, float]] = defaultdict(dict)
    for code, fname, colname in WDI_FILES:
        payload = load_json(RAW_F2 / fname)
        rows = payload[1]
        n_val = 0
        anos_v: list[int] = []
        for r in rows:
            iso = r.get("countryiso3code")
            yr_s = r.get("date")
            v = to_float(r.get("value"))
            if iso in PAISES_MAP and yr_s and yr_s.isdigit() and v is not None:
                yr = int(yr_s)
                wdi_data[(iso, yr)][colname] = v
                n_val += 1
                anos_v.append(yr)
        auditoria_f2.append(
            {
                "fonte": "World Bank WDI",
                "codigo": code,
                "nome": colname,
                "n_validos": n_val,
                "inicio": min(anos_v) if anos_v else None,
                "fim": max(anos_v) if anos_v else None,
            }
        )

    PWT_FILES = [
        ("BRA", "RTFPNABRA632NRUG", "fred_RTFPNABRA632NRUG_pwt_tfp_BRA.csv"),
        ("KOR", "RTFPNAKRA632NRUG", "fred_RTFPNAKRA632NRUG_pwt_tfp_KOR.csv"),
        ("CHN", "RTFPNACNA632NRUG", "fred_RTFPNACNA632NRUG_pwt_tfp_CHN.csv"),
        ("POL", "RTFPNAPLA632NRUG", "fred_RTFPNAPLA632NRUG_pwt_tfp_POL.csv"),
        ("CHL", "RTFPNACLA632NRUG", "fred_RTFPNACLA632NRUG_pwt_tfp_CHL.csv"),
        ("MEX", "RTFPNAMXA632NRUG", "fred_RTFPNAMXA632NRUG_pwt_tfp_MEX.csv"),
        ("USA", "RTFPNAUSA632NRUG", "fred_RTFPNAUSA632NRUG_pwt_tfp_USA.csv"),
    ]
    pwt_tfp: dict[tuple[str, int], float] = {}
    pwt_base1990: dict[str, float] = {}
    for iso, fid, fname in PWT_FILES:
        mp, a_pwt = load_fred_csv(RAW_F2 / fname, fid, f"PWT TFP ({iso})", "anual")
        auditoria_f2.append(a_pwt)
        for yr_s, val in mp.items():
            yr = int(yr_s)
            if 1989 <= yr <= 2025:
                pwt_tfp[(iso, yr)] = val
        if (iso, 1990) in pwt_tfp and pwt_tfp[(iso, 1990)]:
            pwt_base1990[iso] = pwt_tfp[(iso, 1990)]

    rows_intl: list[dict[str, Any]] = []
    for iso in ("BRA", "KOR", "CHN", "POL", "CHL", "MEX", "USA"):
        for yr in range(1989, 2026):
            d = wdi_data.get((iso, yr), {})
            tfp = pwt_tfp.get((iso, yr))
            tfp_idx90 = (100.0 * tfp / pwt_base1990[iso]) if (tfp is not None and iso in pwt_base1990) else None
            rows_intl.append(
                {
                    "pais_iso3": iso,
                    "pais_nome": PAISES_MAP[iso],
                    "ano": yr,
                    "pib_per_capita_ppc_const": fmt(d.get("pib_per_capita_ppc_const"), 2),
                    "pib_por_ocupado_ppc_const": fmt(d.get("pib_por_ocupado_ppc_const"), 2),
                    "pwt_tfp_idx": fmt(tfp, 4),
                    "pwt_tfp_base1990": fmt(tfp_idx90, 2),
                    "fbkf_pct_pib_wdi": fmt(d.get("fbkf_pct_pib_wdi"), 2),
                    "poupanca_bruta_pct_pib": fmt(d.get("poupanca_bruta_pct_pib"), 2),
                    "industria_transf_pct_pib_wdi": fmt(d.get("industria_transf_pct_pib_wdi"), 2),
                    "exp_manufaturados_pct_merc": fmt(d.get("exp_manufaturados_pct_merc"), 2),
                    "exp_alta_tec_pct_manuf": fmt(d.get("exp_alta_tec_pct_manuf"), 2),
                    "abertura_comercial_pct_pib": fmt(d.get("abertura_comercial_pct_pib"), 2),
                    "gasto_pd_pct_pib": fmt(d.get("gasto_pd_pct_pib"), 3),
                }
            )

    write_csv(PROC_DIR / "painel_internacional_wdi_pwt.csv", list(rows_intl[0].keys()), rows_intl)

    # =========================================================================
    # 5. PAINEL ANUAL EXPANDIDO BRASIL (1989–2025, ANOS COMPLETOS)
    # =========================================================================
    base_anual = read_csv_dicts(PROC_DIR / "painel_anual_consolidado.csv")
    rows_anual_exp: list[dict[str, Any]] = []
    diffs_wdi_fbkf: list[float] = []
    diffs_wdi_ind: list[float] = []

    def yr_mean(mp: dict[str, float], y: int, min_m: int = 10) -> float | None:
        vs = [mp[ym_str(y, m)] for m in range(1, 13) if ym_str(y, m) in mp]
        return mean_safe(vs) if len(vs) >= min_m else None

    def yr_dez(mp: dict[str, float], y: int) -> float | None:
        return mp.get(ym_str(y, 12))

    def yr_trab_mean(col: str, y: int) -> float | None:
        qs = [f"{y:04d}Q{q}" for q in (1, 2, 3, 4)]
        vs = [trab_by_q[q][col] for q in qs if q in trab_by_q and trab_by_q[q].get(col) is not None]
        return mean_safe(vs) if len(vs) == 4 else None  # type: ignore[arg-type]

    anual_exp_num: dict[int, dict[str, float | None]] = {}

    for r in base_anual:
        y = int(r["ano"])
        if y > 2025:
            continue

        nfsp_p_d = yr_dez(nfsp_prim, y)
        prim_conv_d = (-nfsp_p_d) if nfsp_p_d is not None else None
        rtn_y = rtn_anual.get(y, {})
        wdi_br = wdi_data.get(("BRA", y), {})
        tfp_br = pwt_tfp.get(("BRA", y))
        tfp_br_90 = (100.0 * tfp_br / pwt_base1990["BRA"]) if (tfp_br is not None and "BRA" in pwt_base1990) else None

        # Checagem cruzada IBGE 1846 vs WDI (Brasil)
        ibge_txi = to_float(r.get("taxa_investimento_ibge_pct"))
        wdi_txi = wdi_br.get("fbkf_pct_pib_wdi")
        if ibge_txi is not None and wdi_txi is not None:
            diffs_wdi_fbkf.append(abs(ibge_txi - wdi_txi))
        ibge_ind_pib = to_float(r.get("part_ind_transf_pib_pct"))
        wdi_ind = wdi_br.get("industria_transf_pct_pib_wdi")
        if ibge_ind_pib is not None and wdi_ind is not None:
            diffs_wdi_ind.append(abs(ibge_ind_pib - wdi_ind))

        extra_num = {
            "nfsp_primario_dez_pct_pib": nfsp_p_d,
            "resultado_primario_conv_dez_pct_pib": prim_conv_d,
            "nfsp_juros_dez_pct_pib": yr_dez(nfsp_jur, y),
            "nfsp_nominal_dez_pct_pib": yr_dez(nfsp_nom, y),
            "dlsp_dez_pct_pib": yr_dez(dlsp, y),
            "rtn_receita_liq_pct_pib": rtn_y.get("receita_liq_pct_pib"),
            "rtn_despesa_prim_pct_pib": rtn_y.get("despesa_prim_pct_pib"),
            "rtn_resultado_prim_pct_pib": rtn_y.get("resultado_prim_pct_pib"),
            "rtn_investimento_pub_pct_pib": rtn_y.get("investimento_total_pct_pib"),
            "rtn_investimento_gnd4_pct_pib": rtn_y.get("investimento_gnd4_pct_pib"),
            "credito_total_dez_pct_pib": yr_dez(cred_tot, y),
            "credito_livre_dez_pct_pib": yr_dez(cred_liv, y),
            "credito_direcionado_dez_pct_pib": yr_dez(cred_dir, y),
            "taxa_juros_credito_media_aa": yr_mean(tx_cred, y),
            "spread_credito_media_pp": yr_mean(spr_cred, y),
            "icbr_geral_brl_media": yr_mean(icbr_brl, y),
            "icbr_geral_usd_media": yr_mean(icbr_usd, y),
            "termos_de_troca_media": yr_mean(ttr_m, y),
            "embi_brasil_media_bps": yr_mean(embi_m, y, min_m=7),
            "transacoes_correntes_dez_pct_pib": yr_dez(tc_pib, y),
            "idp_dez_pct_pib": yr_dez(idp_pib, y),
            "fed_funds_media_pct": yr_mean(fedfunds_m, y),
            "us_treasury_10y_media_pct": yr_mean(dgs10_m, y),
            "assalariados_formais_media_pct": yr_trab_mean("assalariados_formais_pct", y),
            "privado_com_carteira_media_pct": yr_trab_mean("privado_com_carteira_pct", y),
            "sem_carteira_priv_dom_media_pct": yr_trab_mean("sem_carteira_priv_dom_pct", y),
            "conta_propria_media_pct": yr_trab_mean("conta_propria_pct", y),
            "taxa_informalidade_oficial_ibge_media_pct": yr_trab_mean("taxa_informalidade_oficial_ibge_pct", y),
            "pib_per_capita_ppc_const_wdi": wdi_br.get("pib_per_capita_ppc_const"),
            "pib_por_ocupado_ppc_const_wdi": wdi_br.get("pib_por_ocupado_ppc_const"),
            "pwt_tfp_brasil_idx": tfp_br,
            "pwt_tfp_brasil_base1990": tfp_br_90,
            "poupanca_bruta_pct_pib_wdi": wdi_br.get("poupanca_bruta_pct_pib"),
            "exp_manufaturados_pct_merc_wdi": wdi_br.get("exp_manufaturados_pct_merc"),
            "exp_alta_tec_pct_manuf_wdi": wdi_br.get("exp_alta_tec_pct_manuf"),
            "abertura_comercial_pct_pib_wdi": wdi_br.get("abertura_comercial_pct_pib"),
            "gasto_pd_pct_pib_wdi": wdi_br.get("gasto_pd_pct_pib"),
        }
        anual_exp_num[y] = extra_num

        row_out = dict(r)
        for k, v in extra_num.items():
            dec = 2 if any(t in k for t in ("bps", "ppc_const", "base1990", "pct")) and "gasto_pd" not in k else 4
            if "gasto_pd" in k:
                dec = 3
            if any(t in k for t in ("rtn_", "nfsp_", "resultado_prim", "dlsp_", "credito_", "transacoes_", "idp_", "taxa_juros_", "spread_", "fed_", "treasury")):
                dec = 4
            row_out[k] = fmt(v, dec)
        rows_anual_exp.append(row_out)

    write_csv(PROC_DIR / "painel_anual_expandido.csv", list(rows_anual_exp[0].keys()), rows_anual_exp)

    # =========================================================================
    # 6. QUADROS PANORÂMICOS FACTUAIS PARA O RELATÓRIO DA FASE 2
    # =========================================================================
    periodos_f2 = [
        ("1997–2002", 1997, 2002),
        ("2003–2010", 2003, 2010),
        ("2011–2014", 2011, 2014),
        ("2015–2016", 2015, 2016),
        ("2017–2019", 2017, 2019),
        ("2020–2025", 2020, 2025),
    ]
    metricas_f2_pan = [
        "rtn_receita_liq_pct_pib",
        "rtn_despesa_prim_pct_pib",
        "rtn_resultado_prim_pct_pib",
        "rtn_investimento_pub_pct_pib",
        "resultado_primario_conv_dez_pct_pib",
        "nfsp_juros_dez_pct_pib",
        "dlsp_dez_pct_pib",
        "credito_total_dez_pct_pib",
        "credito_livre_dez_pct_pib",
        "credito_direcionado_dez_pct_pib",
        "spread_credito_media_pp",
        "termos_de_troca_media",
        "embi_brasil_media_bps",
        "transacoes_correntes_dez_pct_pib",
        "idp_dez_pct_pib",
        "fed_funds_media_pct",
    ]
    pan_periodos: list[dict[str, Any]] = []
    for label, y0, y1 in periodos_f2:
        rec: dict[str, Any] = {"periodo": label}
        for m in metricas_f2_pan:
            vs = [anual_exp_num[y][m] for y in range(y0, y1 + 1) if y in anual_exp_num and anual_exp_num[y].get(m) is not None]
            rec[m] = {"media": round(statistics.fmean(vs), 2) if vs else None, "n": len(vs)}  # type: ignore[arg-type]
        pan_periodos.append(rec)

    # Marcos de Trabalho Estrutural (2012, 2014, 2016, 2019, 2020, 2022, 2025, 2026Q3)
    marcos_trab: dict[str, Any] = {}
    for yr in (2012, 2014, 2016, 2019, 2020, 2022, 2025):
        marcos_trab[str(yr)] = {
            col: round(yr_trab_mean(col, yr), 2) if yr_trab_mean(col, yr) is not None else None  # type: ignore[arg-type]
            for col in (
                "taxa_desocupacao_tri_pct",
                "assalariados_formais_pct",
                "privado_com_carteira_pct",
                "sem_carteira_priv_dom_pct",
                "conta_propria_pct",
                "taxa_informalidade_oficial_ibge_pct",
            )
        }
    marcos_trab["2026Q3"] = {
        col: round(trab_by_q["2026Q3"][col], 2) if trab_by_q.get("2026Q3", {}).get(col) is not None else None  # type: ignore[arg-type]
        for col in (
            "taxa_desocupacao_tri_pct",
            "assalariados_formais_pct",
            "privado_com_carteira_pct",
            "sem_carteira_priv_dom_pct",
            "conta_propria_pct",
            "taxa_informalidade_oficial_ibge_pct",
        )
    }

    # Quadro Comparado Internacional: 1990 vs. 2005 vs. 2023/2024 (último disponível <= 2024)
    def latest_val(iso: str, col: str, target_years: list[int]) -> tuple[float | None, int | None]:
        for yr in target_years:
            if col == "pwt_tfp_base1990":
                v = pwt_tfp.get((iso, yr))
                if v is not None and iso in pwt_base1990:
                    return round(100.0 * v / pwt_base1990[iso], 1), yr
            else:
                v = wdi_data.get((iso, yr), {}).get(col)
                if v is not None:
                    return round(v, 2), yr
        return None, None

    comp_intl: list[dict[str, Any]] = []
    for iso in ("BRA", "KOR", "CHN", "POL", "CHL", "MEX", "USA"):
        entry: dict[str, Any] = {"pais_iso3": iso, "pais": PAISES_MAP[iso]}
        for col in (
            "pib_per_capita_ppc_const",
            "fbkf_pct_pib_wdi",
            "industria_transf_pct_pib_wdi",
            "exp_manufaturados_pct_merc",
            "poupanca_bruta_pct_pib",
            "pib_por_ocupado_ppc_const",
            "gasto_pd_pct_pib",
            "pwt_tfp_base1990",
        ):
            v90, y90 = latest_val(iso, col, [1990, 1991, 1992, 1989])
            v05, y05 = latest_val(iso, col, [2005, 2004, 2006])
            v24, y24 = latest_val(iso, col, [2024, 2023, 2022, 2025])
            entry[col] = {"1990": [v90, y90], "2005": [v05, y05], "recente": [v24, y24]}
        comp_intl.append(entry)

    resumo_f2 = {
        "auditoria_series_fase2": auditoria_f2,
        "validacoes_cruzadas_fase2": {
            "nfsp_identidade_nominal_eq_primario_mais_juros": {
                "n_meses_comuns": len(comuns_nfsp),
                "diff_max_abs_pp": round(diff_nfsp_max, 4) if diff_nfsp_max is not None else None,
            },
            "credito_total_eq_livre_mais_direcionado": {
                "n_meses_comuns": len(comuns_cred),
                "diff_max_abs_pp": round(diff_cred_max, 4) if diff_cred_max is not None else None,
            },
            "rtn_investimento_4tri_Q4_vs_aba_2_3A_oficial": {
                "n_anos_comuns": len(comuns_rtn_inv),
                "periodo": f"{comuns_rtn_inv[0]}–{comuns_rtn_inv[-1]}" if comuns_rtn_inv else None,
                "diff_max_abs_pp": round(diff_rtn_inv_max, 4) if diff_rtn_inv_max is not None else None,
            },
            "ibge_4092_ocupados_vs_4097_total": {
                "n_trimestres_comuns": len(diffs_ocup_4092_4097),
                "diff_max_abs_mil": round(max(diffs_ocup_4092_4097), 4) if diffs_ocup_4092_4097 else None,
            },
            "brasil_ibge1846_vs_wdi_fbkf_pct_pib": {
                "n_anos_comuns": len(diffs_wdi_fbkf),
                "diff_media_abs_pp": round(statistics.fmean(diffs_wdi_fbkf), 4) if diffs_wdi_fbkf else None,
                "diff_max_abs_pp": round(max(diffs_wdi_fbkf), 4) if diffs_wdi_fbkf else None,
            },
            "brasil_ibge1846_vs_wdi_industria_pct_pib": {
                "n_anos_comuns": len(diffs_wdi_ind),
                "diff_media_abs_pp": round(statistics.fmean(diffs_wdi_ind), 4) if diffs_wdi_ind else None,
                "diff_max_abs_pp": round(max(diffs_wdi_ind), 4) if diffs_wdi_ind else None,
            },
        },
        "paineis_gerados_fase2": {
            "painel_trabalho_estrutural_ibge.csv": {"n_linhas": len(rows_trab), "n_colunas": len(rows_trab[0]), "inicio": rows_trab[0]["trimestre"], "fim": rows_trab[-1]["trimestre"]},
            "painel_trimestral_expandido.csv": {"n_linhas": len(rows_tri_exp), "n_colunas": len(rows_tri_exp[0]), "inicio": rows_tri_exp[0]["trimestre"], "fim": rows_tri_exp[-1]["trimestre"]},
            "painel_anual_expandido.csv": {"n_linhas": len(rows_anual_exp), "n_colunas": len(rows_anual_exp[0]), "inicio": rows_anual_exp[0]["ano"], "fim": rows_anual_exp[-1]["ano"]},
            "painel_internacional_wdi_pwt.csv": {"n_linhas": len(rows_intl), "n_colunas": len(rows_intl[0]), "paises": 7, "inicio": 1989, "fim": 2025},
        },
        "panoramica_fiscal_credito_externo_por_periodo": pan_periodos,
        "marcos_trabalho_estrutural": marcos_trab,
        "comparacao_internacional_7_paises": comp_intl,
        "marcos_pontuais_fase2": {
            "rtn_investimento_pub_pico": max(
                ((y, round(rtn_anual[y]["investimento_total_pct_pib"], 2)) for y in rtn_anual if "investimento_total_pct_pib" in rtn_anual[y] and y <= 2025),
                key=lambda t: t[1],
            ),
            "rtn_investimento_pub_vale": min(
                ((y, round(rtn_anual[y]["investimento_total_pct_pib"], 2)) for y in rtn_anual if "investimento_total_pct_pib" in rtn_anual[y] and y <= 2025),
                key=lambda t: t[1],
            ),
            "embi_pico_mensal": max(((k, round(v, 1)) for k, v in embi_m.items()), key=lambda t: t[1]),
            "embi_vale_mensal": min(((k, round(v, 1)) for k, v in embi_m.items()), key=lambda t: t[1]),
            "ttr_pico_mensal_1989_2026": max(((k, round(v, 2)) for k, v in ttr_m.items() if int(k[:4]) >= 1989), key=lambda t: t[1]),
            "ttr_vale_mensal_1989_2026": min(((k, round(v, 2)) for k, v in ttr_m.items() if int(k[:4]) >= 1989), key=lambda t: t[1]),
        },
    }

    with (PROC_DIR / "resumo_validacao_fase2.json").open("w", encoding="utf-8") as f:
        json.dump(resumo_f2, f, ensure_ascii=False, indent=2)

    print("=== Processamento e Validação — Fase 2 Concluídos ===")
    for nm, meta in resumo_f2["paineis_gerados_fase2"].items():
        print(f"  [OK] {nm}: {meta['n_linhas']} linhas × {meta['n_colunas']} colunas ({meta['inicio']} a {meta['fim']})")
    print("\n=== Validações Cruzadas — Fase 2 ===")
    for k, v in resumo_f2["validacoes_cruzadas_fase2"].items():
        print(f"  - {k}: {v}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
