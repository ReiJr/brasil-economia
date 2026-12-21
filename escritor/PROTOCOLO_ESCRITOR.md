# Protocolo Editorial do Agente Escritor (`escritor/`)

Este protocolo unifica e subordina o **Agente Escritor** do **Movimento Brasil Conhece (MBC)** aos três protocolos fundadores do repositório:
- [`PROTOCOLO_METODOLOGICO.md`](../PROTOCOLO_METODOLOGICO.md) (Economia — anti-viés e simetria)
- [`transparencia/PROTOCOLO_TRANSPARENCIA.md`](../transparencia/PROTOCOLO_TRANSPARENCIA.md) (Emendas — proveniência `SHA-256` e não-acusação)
- [`legislativo/PROTOCOLO_LEGISLATIVO.md`](../legislativo/PROTOCOLO_LEGISLATIVO.md) (Congresso — consistência de placar e simetria)

---

## 1. Regra de Ouro: Dossiê Primeiro, Texto Depois

O Agente Escritor **nunca consulta a memória do modelo para citar números, datas, valores de emendas ou placares**. Todo boletim nasce em 3 etapas obrigatórias:

1. **Montador Determinístico (`escritor/dossie/montar_dossie.mjs`):** cruza `dados_simulador_audit.json`, `radar_emendas.sqlite` e `congresso.sqlite` e produz um `dossie_fatos.json` fechado, contendo apenas números verificados, URLs oficiais e hashes `SHA-256`.
2. **Redação Estruturada (`escritor/gerar_boletins.mjs`):** traduz o dossiê para linguagem cidadã em **4 blocos obrigatórios**:
   - **Bloco 1 — O que aconteceu no Congresso** (fatos, placar, ementa oficial e link)
   - **Bloco 2 — Como isso conversa com a Economia** (séries oficiais + **visão ortodoxa** + **visão heterodoxa** em equilíbrio)
   - **Bloco 3 — Contexto Orçamentário & Emendas** (dados factuais de execução e cobertura)
   - **Bloco 4 — O que ainda falta saber (Transparência & LAI)** (lacunas objetivas + caminhos legais)
3. **Gate Editorial Automático (`escritor/validador_editorial.mjs`) + Revisão Humana:**
   - Bloqueia termos acusatórios e insinuações de falsa causalidade.
   - Exige nota explícita de **não-acusação** e **independência entre voto e emenda** (*correlação ≠ troca de voto*).
   - Exige conformidade LGPD (zero CPF completo).
   - Todo texto gerado por LLM (ex.: Azure AI Foundry com `--com-ia`) nasce com `status: "rascunho_pendente_revisao"` e **só vai para o portal após revisão humana**.

---

## 2. Proibição Absoluta de Falsa Causalidade

Cruzar **Votações no Congresso** com **Emendas Parlamentares** é poderoso, mas exige rigor jurídico e jornalístico:

- **Proibido escrever:** *"Fulano votou a favor porque recebeu R$ X em emendas"*, *"toma lá dá cá"*, *"compra de voto"*, *"esquema"*, *"corrupto"*, *"farra"* ou *"traidor"*.
- **Obrigatório explicitar:** emendas parlamentares são instrumentos previstos na Constituição Federal (impositivas individuais/bancada) e sua presença na base **não prova vínculo causal com nenhum voto específico**.

---

## 3. Simetria Obrigatória (*Steelmanning*)

Sempre que um boletim comentar efeitos econômicos de uma pauta legislativa ou fiscal:
- Apresentar a **melhor leitura ortodoxa / novo-keynesiana (NK)** (credibilidade fiscal, prêmio de risco, juro neutro, *crowding-in*).
- Apresentar a **melhor leitura heterodoxa / pós-keynesiana (SFC)** (multiplicador fiscal, investimento público `GND 4`, demanda agregada, peso dos juros sobre a dívida).
- Jamais declarar uma escola como "vencedora" ou fazer recomendação eleitoral/partidária.
