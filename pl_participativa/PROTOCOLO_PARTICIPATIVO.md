# Protocolo de PL Participativa e Iniciativa Popular — Movimento Brasil Conhece (MBC)

## 1. Missão e Limites Constitucionais
Este pilar tem caráter **estritamente educativo, técnico, apartidário e consultivo**. Seu objetivo é facilitar que cidadãos brasileiros compreendam os 4 caminhos constitucionais para propor leis no Brasil:
1. **Ideia Legislativa no Senado Federal (Portal e-Cidadania)** — Resolução SF nº 19/2015 (20.000 apoios em 4 meses via Gov.br).
2. **Comissão de Legislação Participativa (CLP — Câmara dos Deputados)** — envio por associação civil/ONG legalmente registrada.
3. **Iniciativa Popular Municipal** — Art. 29, XIII da Constituição Federal (mínimo de 5% do eleitorado local).
4. **Iniciativa Popular Federal** — Art. 61, § 2º da Constituição Federal + Lei nº 9.709/1998 (mínimo de 1% do eleitorado nacional distribuído em ao menos 5 estados, com mínimo de 0,3% em cada um).

## 2. Regras de Não-Acusação e Neutralidade
- O **Rastreador de Sugestões Legislativas (SUG)** apresenta exclusivamente dados públicos da API oficial de Dados Abertos do Senado Federal (`legis.senado.leg.br`), exibindo datas oficiais, situação, relator e dias corridos desde a última movimentação, **sem emitir acusações de má-fé ou juízo partidário**.
- Toda proposta-piloto exibida na Vitrine deve conter **justificativa baseada em dados públicos auditáveis** e **Contraponto Equilibrado (Steelmanning)** expondo desafios práticos e custos de implementação.
- É vedado utilizar a ferramenta para propaganda eleitoral, promoção de candidatos ou partidos.

## 3. Proteção de Dados Pessoais (LGPD — Lei nº 13.709/2018)
- Na **Fase 1**, o Portal MBC **não coleta, não transmite e não armazena** CPF, Título de Eleitor, endereço ou assinatura de nenhum cidadão.
- O **Construtor de Minuta de PL** e o **Gerador de Folha de Assinaturas (A4)** executam 100% localmente no navegador do cidadão (`client-side`).
- Todo apoio digital com validade institucional acontece diretamente no ambiente oficial do Estado (**e-Cidadania / Gov.br**).

## 4. Proveniência Obrigatória
Todo conjunto de dados publicado carrega `fonte_sistema`, `fonte_url`, `coletado_em` e `raw_sha256` verificados pelo Agente 2 antes da publicação.
