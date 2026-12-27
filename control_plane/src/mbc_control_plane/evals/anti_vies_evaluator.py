"""Custom Evaluator MBC (compatível com Azure AI Foundry Evaluation SDK).

Valida deterministicamente artigos/rascunhos do Agente 04 antes de submetê-los
à fila de aprovação HITL para redes sociais:
  1. Ausência de termos acusatórios (Protocolo de Transparência e Não-Acusação)
  2. Conformidade LGPD (zero CPF não mascarado)
  3. Simetria econômica (debate_economico com visao_ortodoxa + visao_heterodoxa)
  4. Proveniência de fontes oficiais nos destaques/gráficos
"""

from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass, field
from typing import Any

TERMOS_ACUSATORIOS = (
    "corrupto",
    "corrupta",
    "ladrão",
    "ladrao",
    "desvio comprovado",
    "criminoso",
    "criminosa",
    "quadrilha",
    "propina comprovada",
    "roubo de verba",
)

CPF_REGEX = re.compile(r"\b\d{3}\.\d{3}\.\d{3}-\d{2}\b")


@dataclass(frozen=True)
class AntiViesEvaluation:
    passed: bool
    score: float
    symmetry_ok: bool
    non_accusation_ok: bool
    lgpd_ok: bool
    provenance_ok: bool
    findings: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def evaluate_article_object(article: dict[str, Any]) -> AntiViesEvaluation:
    """Avalia um objeto de artigo v2.0.0 segundo os protocolos do MBC."""
    serialized = json.dumps(article, ensure_ascii=False).lower()
    findings: list[str] = []

    # 1. Não-acusação
    hits = [t for t in TERMOS_ACUSATORIOS if t in serialized]
    non_accusation_ok = len(hits) == 0
    if not non_accusation_ok:
        findings.append(f"Termos acusatórios detectados: {', '.join(hits)}")

    # 2. LGPD (zero CPF completo)
    lgpd_ok = CPF_REGEX.search(json.dumps(article, ensure_ascii=False)) is None
    if not lgpd_ok:
        findings.append("Possível CPF não mascarado detectado (violação LGPD).")

    # 3. Simetria econômica (quando aplicável ou presente)
    debate = article.get("debate_economico") or {}
    ort = str(debate.get("visao_ortodoxa", "")).strip()
    het = str(debate.get("visao_heterodoxa", "")).strip()
    if article.get("trilha") == "economia":
        symmetry_ok = len(ort) >= 40 and len(het) >= 40
        if not symmetry_ok:
            findings.append(
                "Artigo de economia exige simetria (visao_ortodoxa e visao_heterodoxa >= 40 chars)."
            )
    else:
        symmetry_ok = True

    # 4. Proveniência mínima em destaques ou gráfico
    destaques = article.get("destaques_numericos") or []
    grafico = article.get("grafico_principal") or {}
    has_source_in_destaques = any(str(d.get("fonte", "")).strip() for d in destaques)
    has_source_in_chart = bool(str(grafico.get("fonte", "")).strip())
    provenance_ok = has_source_in_destaques or has_source_in_chart
    if not provenance_ok:
        findings.append("Ausência de fonte oficial explícita em destaques_numericos ou grafico_principal.")

    checks = [non_accusation_ok, lgpd_ok, symmetry_ok, provenance_ok]
    score = round(sum(1.0 for c in checks if c) / len(checks), 2)
    passed = all(checks)
    return AntiViesEvaluation(
        passed=passed,
        score=score,
        symmetry_ok=symmetry_ok,
        non_accusation_ok=non_accusation_ok,
        lgpd_ok=lgpd_ok,
        provenance_ok=provenance_ok,
        findings=findings,
    )
