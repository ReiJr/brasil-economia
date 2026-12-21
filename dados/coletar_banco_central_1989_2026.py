"""
Coleta Oficial Complementar — Estudo 07:
Banco Central do Brasil (1989–2026): Metas de Inflação, Reservas Internacionais,
Decomposição do IPCA (Núcleo, Serviços, Livres, Administrados), Inadimplência
e Agregados Monetários / Operações Compromissadas.

Fonte oficial única: BCB SGS (API pública REST JSON), com fatiamento automático
em janelas de 10 anos quando exigido (HTTP 400), retries com backoff exponencial
e cache local reproduzível.

Saídas em `dados/raw/estudo07/` + `dados/raw/estudo07/manifesto_extracao_estudo07.json`.
Não sobrescreve nenhum arquivo das Fases 1–2 nem dos Estudos 03–06.
"""

from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.request
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "dados" / "raw" / "estudo07"
RAW_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {
    "User-Agent": "BrasilEconomia-Curadoria/7.0 (Pesquisa Academica; Python-urllib)",
    "Accept": "application/json, */*",
}

TODAY = date.today()

# (codigo_sgs, ano_inicial, frequencia, slug, descricao)
BCB_SERIES: list[tuple[int, int, str, str, str]] = [
    (13521, 1999, "anual", "meta_inflacao_cmn_centro", "Meta para a inflação — centro oficial CMN (% a.a.)"),
    (3546, 1989, "mensal", "reservas_internacionais_liquidez_usd_mi", "Reservas internacionais — conceito liquidez — Total (US$ milhões)"),
    (21082, 2011, "mensal", "inadimplencia_credito_total_pct", "Inadimplência da carteira de crédito — Total (%)"),
    (21083, 2011, "mensal", "inadimplencia_credito_pj_pct", "Inadimplência da carteira de crédito — Pessoas Jurídicas (%)"),
    (21084, 2011, "mensal", "inadimplencia_credito_pf_pct", "Inadimplência da carteira de crédito — Pessoas Físicas (%)"),
    (21085, 2011, "mensal", "inadimplencia_credito_livre_pct", "Inadimplência da carteira de crédito com recursos livres — Total (%)"),
    (4466, 1991, "mensal", "ipca_nucleo_medias_aparadas_suav", "IPCA — Núcleo médias aparadas com suavização (var. mensal %)"),
    (10844, 1991, "mensal", "ipca_servicos_mensal", "IPCA — Serviços (var. mensal %)"),
    (11428, 1991, "mensal", "ipca_livres_mensal", "IPCA — Itens livres (var. mensal %)"),
    (4449, 1991, "mensal", "ipca_monitorados_mensal", "IPCA — Preços administrados/monitorados (var. mensal %)"),
    (1788, 1994, "mensal", "base_monetaria_restrita_fim", "Base monetária restrita — saldo em final de período"),
    (27815, 2001, "mensal", "m4_meios_pagamento_amplos_novo", "Meios de pagamento amplos — M4 — saldo em final de período (Novo)"),
    (1839, 1994, "mensal", "operacoes_compromissadas_selic_fim", "Meios de pagamento amplos — Operações compromissadas/Selic (saldo fim período)"),
    (4382, 1990, "mensal", "pib_acum_12m_corrente_mi_bcb", "PIB acumulado dos últimos 12 meses — Valores correntes (R$ milhões)"),
]


def http_get_json(url: str, timeout: int = 35, retries: int = 4, sleep_base: float = 2.5) -> Any:
    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        req = urllib.request.Request(url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw = resp.read()
                cs = resp.headers.get_content_charset() or "utf-8"
                return json.loads(raw.decode(cs, errors="replace"))
        except urllib.error.HTTPError as exc:
            last_err = exc
            if exc.code in (400, 404):
                raise
            if attempt < retries:
                time.sleep(sleep_base * (2 ** (attempt - 1)))
        except Exception as exc:
            last_err = exc
            if attempt < retries:
                time.sleep(sleep_base * (2 ** (attempt - 1)))
    raise RuntimeError(f"Falha em {url} após {retries} tentativas: {last_err}")


def parse_br_date(s: str) -> date:
    return datetime.strptime(s, "%d/%m/%Y").date()


def gerar_janelas_10a(ano_ini: int, dt_fim: date) -> list[tuple[str, str]]:
    janelas: list[tuple[str, str]] = []
    cur = ano_ini
    while cur <= dt_fim.year:
        y_end = min(cur + 9, dt_fim.year)
        d_ini = f"01/01/{cur}"
        d_fim = dt_fim.strftime("%d/%m/%Y") if y_end == dt_fim.year else f"31/12/{y_end}"
        janelas.append((d_ini, d_fim))
        cur = y_end + 1
    return janelas


def save_json(path: Path, data: Any) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def main() -> int:
    try:
        sys.stdout.reconfigure(line_buffering=True)
    except Exception:
        pass

    inicio = datetime.now(timezone.utc)
    print(f"Iniciando coleta do Estudo 07 — Banco Central do Brasil (1989–2026) ({inicio.isoformat()})")
    print(f"Python: {sys.version.split()[0]} | Destino: {RAW_DIR}")

    registros: list[dict[str, Any]] = []
    s_fim = TODAY.strftime("%d/%m/%Y")

    for cod, ano_ini, freq, slug, desc in BCB_SERIES:
        out_file = RAW_DIR / f"bcb_{cod}_{slug}.json"
        if out_file.exists() and out_file.stat().st_size > 100:
            try:
                cached = json.loads(out_file.read_text(encoding="utf-8"))
                if isinstance(cached, list) and len(cached) > 0:
                    print(f"  [CACHE] BCB {cod:<5} ({slug}): {len(cached)} obs ({cached[0].get('data')} a {cached[-1].get('data')})")
                    registros.append({
                        "fonte": "BCB SGS",
                        "codigo": str(cod),
                        "slug": slug,
                        "descricao": desc,
                        "frequencia": freq,
                        "status": "ok",
                        "n_registros": len(cached),
                        "primeira_data": cached[0].get("data"),
                        "ultima_data": cached[-1].get("data"),
                        "arquivo_raw": str(out_file.relative_to(ROOT)),
                        "urls": [f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados?formato=json&dataInicial=01/01/{ano_ini}&dataFinal={s_fim}"],
                    })
                    continue
            except Exception:
                pass

        s_ini = f"01/01/{ano_ini}"
        url_full = f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados?formato=json&dataInicial={s_ini}&dataFinal={s_fim}"
        urls = [url_full]
        obs_notes: list[str] = []

        try:
            por_data: dict[str, dict[str, Any]] = {}
            falhas: list[str] = []
            try:
                chunk = http_get_json(url_full)
                if isinstance(chunk, list):
                    for r in chunk:
                        if isinstance(r, dict) and r.get("data"):
                            por_data[r["data"]] = r
            except urllib.error.HTTPError as exc_http:
                if exc_http.code == 400:
                    obs_notes.append("Consulta completa retornou HTTP 400; fatiada em janelas de 10 anos.")
                    for ji, jf in gerar_janelas_10a(ano_ini, TODAY):
                        u_sub = f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados?formato=json&dataInicial={ji}&dataFinal={jf}"
                        urls.append(u_sub)
                        try:
                            sc = http_get_json(u_sub)
                            if isinstance(sc, list):
                                for r in sc:
                                    if isinstance(r, dict) and r.get("data"):
                                        por_data[r["data"]] = r
                        except urllib.error.HTTPError as e2:
                            if e2.code != 404:
                                falhas.append(f"{ji}-{jf} (HTTP {e2.code})")
                        except Exception as e2:
                            falhas.append(f"{ji}-{jf} ({e2})")
                        time.sleep(1.2)
                else:
                    raise

            dados = sorted(por_data.values(), key=lambda r: parse_br_date(r["data"]))
            if not dados:
                raise RuntimeError("Nenhum registro retornado pelo BCB SGS.")

            save_json(out_file, dados)
            status = "ok" if not falhas else "parcial"
            tag = "OK" if status == "ok" else "PARCIAL"
            print(f"  [{tag}] BCB {cod:<5} ({slug}): {len(dados)} obs ({dados[0].get('data')} a {dados[-1].get('data')})")
            registros.append({
                "fonte": "BCB SGS",
                "codigo": str(cod),
                "slug": slug,
                "descricao": desc,
                "frequencia": freq,
                "status": status,
                "n_registros": len(dados),
                "primeira_data": dados[0].get("data"),
                "ultima_data": dados[-1].get("data"),
                "janelas_com_falha": falhas,
                "arquivo_raw": str(out_file.relative_to(ROOT)),
                "urls": urls,
                "observacoes": obs_notes,
            })
        except Exception as exc:
            print(f"  [ERRO] BCB {cod:<5} ({slug}): {exc}")
            registros.append({
                "fonte": "BCB SGS",
                "codigo": str(cod),
                "slug": slug,
                "descricao": desc,
                "frequencia": freq,
                "status": "erro",
                "erro": str(exc),
                "urls": urls,
                "observacoes": obs_notes,
            })
        time.sleep(1.5)

    fim = datetime.now(timezone.utc)
    n_ok = sum(1 for r in registros if r.get("status") == "ok")
    n_parc = sum(1 for r in registros if r.get("status") == "parcial")
    n_err = sum(1 for r in registros if r.get("status") == "erro")

    manifesto = {
        "projeto": "Brasil Economia — Estudo 07: Banco Central do Brasil (1989–2026)",
        "data_extracao_utc": inicio.isoformat(),
        "conclusao_utc": fim.isoformat(),
        "duracao_segundos": round((fim - inicio).total_seconds(), 2),
        "python_versao": sys.version,
        "resumo": {
            "total_series": len(registros),
            "sucesso": n_ok,
            "parcial": n_parc,
            "erro": n_err,
        },
        "series": registros,
    }
    man_path = RAW_DIR / "manifesto_extracao_estudo07.json"
    save_json(man_path, manifesto)

    print("\n=== Resumo da Coleta — Estudo 07 ===")
    print(f"Sucesso: {n_ok}/{len(registros)} | Parcial: {n_parc} | Erros: {n_err}")
    print(f"Manifesto salvo em: {man_path}")
    return 0 if n_err == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
