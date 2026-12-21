# Protocolo de Transparência, Proveniência e Não-Acusação

Este protocolo complementa o [`PROTOCOLO_METODOLOGICO.md`](../PROTOCOLO_METODOLOGICO.md) do repositório `brasil_economia` e estabelece as regras obrigatórias para o módulo **`transparencia/`** e o portal **`saidas/radar_emendas/`**.

---

## 1. Natureza Estritamente Consultiva (Regra de Não-Acusação)

Este módulo tem caráter **informativo, consultivo e educacional**. Seu propósito é facilitar o acesso cidadão a dados públicos dispersos e identificar onde o rastro de transparência ativa está incompleto.

- **Proibido acusar ou julgar:** Nenhum script, agente ou texto publicado pode classificar um pagamento, contrato, parlamentar, prefeitura ou empresa como "corrupto", "fraudulento", "irregular", "superfaturado" ou "ilegal".
- **Separação obrigatória em 3 camadas:**
  1. **Fato Público Verificável:** registro proveniente de fonte oficial (CGU, Transferegov, TCU, PNCP, Receita Federal, TSE, Diário Oficial), sempre acompanhado de link/identificador oficial e data da coleta.
  2. **Sinal Objetivo / Lacuna de Transparência:** ausência de vínculo público localizável (ex.: *"contrato não localizado no PNCP para este CNPJ/município no período"* ou *"município sem conta bancária exclusiva integrada"*), sempre acompanhada de nota explicando hipóteses legítimas (ex.: contratação via dispensa publicada apenas em Diário local, credenciamento anterior à Lei nº 14.133/2021 ou atraso de envio ao PNCP).
  3. **Ação Cívica Sugerida:** minuta objetiva e respeitosa de pedido via **Lei de Acesso à Informação (Lei nº 12.527/2011)** para que o órgão esclareça ou publique o dado em formato aberto.

---

## 2. Separação entre Núcleo Determinístico e Agentes de IA

Para impedir alucinações sobre valores, CNPJs ou vínculos públicos:

1. **Núcleo Determinístico (Código Auditável):**
   - Toda ingestão de API estruturada, cálculo monetário, validação de dígitos verificadores de CNPJ, normalização de códigos IBGE e cruzamento relacional (SQL) deve ser executada por código determinístico versionado.
   - Arquivos brutos baixados das APIs ou importados permanecem imutáveis em `transparencia/dados/raw/`, com hash `SHA-256` registrado no manifesto de coleta.
2. **Camada de Agentes de IA:**
   - Restrita a tarefas não-estruturadas ou auxiliares: descoberta de URLs de portais públicos, extração estruturada de PDFs/Diários Oficiais, manutenção de conectores, redação de minutas de LAI e tradução cidadã.
   - Toda extração feita a partir de documento não-estruturado **deve obrigatoriamente carregar a citação literal** do trecho original (`trecho_literal`, `pagina`, `documento_url`) e passar por validação de schema antes de entrar no banco.

---

## 3. Proveniência Obrigatória

Nenhum registro pode ser exibido no portal `saidas/radar_emendas/` sem possuir, no banco de dados:
- `fonte_sistema` (ex.: `TCU_PAINEL`, `CGU_TRANSPARENCIA`, `TRANSFEREGOV`, `PNCP`, `BRASILAPI_RFB`, `QUERIDO_DIARIO`)
- `fonte_url` (URL pública consultável ou referência oficial do arquivo/export)
- `coletado_em` (timestamp ISO-8601 UTC)
- `raw_sha256` (hash do arquivo bruto arquivado em `raw/`)

---

## 4. Privacidade, LGPD e Uso Ético de Dados Públicos

- **Foco em Pessoas Jurídicas e Agentes Públicos:** A consulta pública prioriza órgãos públicos, parlamentares no exercício do mandato e **CNPJs** fornecedores.
- **Proteção de Dados Pessoais (LGPD — Lei nº 13.709/2018):**
  - Nunca publicar CPF completo, endereço residencial, telefone pessoal ou e-mail pessoal de pessoas físicas ou sócios.
  - Quando a base pública trouxer CPF parcialmente mascarado (como no QSA da Receita Federal), preservar a máscara oficial (`***XXX.XXX-**`).
  - Quando uma razão social de empresário individual coincidir com o nome de uma pessoa física (ex.: MEI/EI), explicitar claramente no portal que se trata de **CNPJ (Pessoa Jurídica)** e exibir o nome fantasia e o ramo de atividade (CNAE) em destaque.

---

## 5. Humano no Circuito (*Human-in-the-Loop*)

- **Pedidos de LAI:** O sistema gera minutas prontas para revisão, mas **nunca envia pedidos automaticamente** em massa. Um humano revisa, valida a pertinência e protocola no Fala.BR ou no e-SIC local.
- **Respeito a Controles de Acesso:** Nenhum agente ou script pode burlar CAPTCHAs, barreiras anti-bot, autenticação restrita ou limites abusivos de requisição (*rate limiting*).
- **Direito de Retificação:** Toda publicação deve explicar claramente como reportar correções ou dados complementares via Issue/PR no repositório.
