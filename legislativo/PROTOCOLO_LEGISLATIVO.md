# Protocolo Legislativo de Transparência, Proveniência e Simetria

Este protocolo complementa [`PROTOCOLO_METODOLOGICO.md`](../PROTOCOLO_METODOLOGICO.md) e [`transparencia/PROTOCOLO_TRANSPARENCIA.md`](../transparencia/PROTOCOLO_TRANSPARENCIA.md) e estabelece as regras obrigatórias para o módulo **`legislativo/`** e o portal **`saidas/congresso_web/`**.

---

## 1. Natureza Estritamente Consultiva e Apartidária

O módulo **Dia Legislativo Federal** tem caráter informativo, educacional e cívico.

- **Proibido ranquear parlamentares como "bons" ou "ruins":** nenhuma métrica, script ou texto publicado pode atribuir notas morais, rótulos ideológicos pejorativos ou acusações (ex.: *"traidor"*, *"corrupto"*, *"vendido"*, *"inimigo do povo"*, *"farra"*).
- **Separação obrigatória em 3 camadas:**
  1. **Fato Legislativo Verificável:** pauta, ementa oficial, placar, voto nominal individual, orientação de bancada e link oficial da Câmara dos Deputados ou do Senado Federal.
  2. **Sinal Objetivo / Lacuna de Transparência Legislativa:** ausência de registro nominal (votação simbólica), urgência sem parecer escrito indexado ou proposição fiscal/tributária sem estimativa de impacto localizada na API — sempre acompanhada de **hipóteses legítimas regimentais** (ex.: acordo de lideranças previsto no RICD/RISF, parecer proferido oralmente em plenário).
  3. **Ação Cívica Sugerida:** consulta direta à ata oficial ou minuta respeitosa de pedido via **Lei de Acesso à Informação (Lei nº 12.527/2011)** junto ao e-SIC da Câmara dos Deputados ou do Senado Federal.

---

## 2. Separação entre Núcleo Determinístico e Agentes de IA

1. **Núcleo Determinístico (`legislativo/conectores/`, `legislativo/banco/`):**
   - Toda coleta das APIs oficiais da Câmara e do Senado, cálculo de placares, classificação entre votação principal e acessória (requerimento/destaque), normalização de chaves canônicas (`camara:<id>`, `senado:<codigo>`) e cruzamento com `radar_emendas.sqlite` é executada exclusivamente por código determinístico versionado.
   - Respostas brutas permanecem imutáveis em `legislativo/dados/raw/`, com hash `SHA-256` em `manifesto_raw.json`.
2. **Camada de Agentes de IA (`legislativo/agentes/`, `legislativo/extracao_ia/`):**
   - Restrita à descoberta de pareceres/atas, extração estruturada de PDFs legislativos, manutenção de conectores, redação de minutas LAI e tradução cidadã com simetria (*steelmanning*).
   - Toda extração ou resumo cidadão precisa carregar `trecho_literal` verificável no texto original arquivado em `raw/` e passar por `legislativo/extracao_ia/validador_extracao.mjs`.

---

## 3. Proveniência Obrigatória e Consistência de Placar

Nenhum registro entra no banco `congresso.sqlite` ou no portal web sem:
- `fonte_sistema` (`CAMARA_DADOS_ABERTOS`, `SENADO_DADOS_ABERTOS`, `CONGRESSO_NACIONAL`)
- `fonte_url` (URL pública oficial consultável)
- `coletado_em` (ISO-8601 UTC)
- `raw_sha256` (hash SHA-256 do arquivo bruto em `raw/`)

Além disso, votações nominais passam por checagem determinística de consistência entre os totais exibidos e a soma dos registros individuais em `votos_parlamentares`.

---

## 4. Simetria nos Resumos Cidadãos (*Steelmanning*)

- Quando houver resumo cidadão de uma proposição controversa, os **argumentos favoráveis** e **argumentos contrários** devem ser apresentados em equilíbrio, sempre atribuídos a fontes oficiais (ementa, parecer do relator, voto em separado ou debate em plenário).
- Na ausência de resumo revisado por humano, o portal exibe exclusivamente a **ementa oficial literal** e os dados factuais da votação, sem inventar interpretações.

---

## 5. Humano no Circuito (*Human-in-the-Loop*) e LGPD

- **Pedidos LAI:** nascem sempre com status `rascunho_pendente_revisao`; nenhum envio automático é permitido.
- **LGPD:** exibir exclusivamente dados públicos funcionais de agentes públicos no exercício do mandato (nome parlamentar, partido, UF, e-mail institucional, voto e perfil oficial). Nunca publicar CPF ou dados privados.
