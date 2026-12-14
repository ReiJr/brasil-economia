# Estudo Piloto 01 — Diagnóstico Econométrico e Simulações Estruturais no Painel Base (1996–2025)

**Responsável:** Agente 2 (Econometrista e Modelador)  
**Status:** Concluído (aguardando revisão crítica do Agente 3)  
**Dados utilizados:** Exclusivamente painéis validados pelo Agente 1 em `dados/processed/` (extração auditada em 14/12/2026, execução 100% offline).

---

## 1. Pergunta do Estudo Piloto

> **Como reagem o PIB, o investimento (FBKF) e a indústria de transformação brasileira a choques de juros reais, câmbio efetivo real, investimento público e produtividade nos dados trimestrais de 1996–2025, e onde divergem ou convergem simulações estruturais ortodoxas (Novo-Keynesianas) e heterodoxas (Pós-Keynesianas/SFC) calibradas ao ponto de partida de 2025?**

Adicionalmente, este piloto executa um **benchmark computacional real** no hardware local para responder objetivamente **quando a CPU é mais do que suficiente e quando simulações econômicas avançadas realmente justificam GPUs**.

---

## 2. Hipóteses Rivais Testadas (Regra de Simetria)

Em conformidade com `PROTOCOLO_METODOLOGICO.md`, o estudo contrasta explicitamente duas matrizes teóricas na sua melhor formulação (*steelmanning*):

1. **Hipótese Ortodoxa / Novo-Keynesiana de Pequena Economia Aberta (estilo BCB):**
   - No médio prazo, o crescimento depende da oferta e da produtividade total dos fatores (PTF).
   - Expansões fiscais financiadas por dívida acima da capacidade fiscal elevam a DBGG, aumentam o prêmio de risco e a taxa de juros neutra ($r^*$), acionam a Regra de Taylor e geram *crowding-out* do investimento privado.
   - Depreciações cambiais reais têm repasse relevante à inflação (*pass-through*), exigindo juros reais mais altos para reancorar expectativas e limitando ganhos líquidos de produto.
   - Reduções sustentáveis de juros exigem queda de $r^*$ (âncora fiscal crível e ganhos de produtividade), não cortes artificiais na regra monetária.

2. **Hipótese Heterodoxa / Pós-Keynesiana e Estruturalista (SFC / Kaldor-Verdoorn):**
   - A economia brasileira opera frequentemente com subutilização de recursos; o crescimento é liderado pela demanda agregada e induz investimento privado (acelerador + *crowding-in* do investimento público em infraestrutura).
   - A taxa de juros real persistentemente elevada comprime diretamente a FBKF e infla o serviço da dívida pública via canal financeiro ($r - g$).
   - Uma taxa de câmbio real competitiva estimula a indústria de transformação e gera ganhos dinâmicos de produtividade (efeito Kaldor-Verdoorn), enquanto o crescimento acelerado do PIB ajuda a estabilizar a razão DBGG/PIB pelo denominador e pela arrecadação endógena.

---

## 3. Escopo, Amostras e Limitações Declaradas

- **Amostra anual fechada:** `1996`–`2025` (30 anos completos; o ano parcial `2026`, com `ano_completo_cnt = 0`, é excluído das estimações).
- **Amostra trimestral econométrica:** `1996Q1`–`2025Q4` (120 trimestres em nível; `1996Q2`–`2025Q4`, 119 trimestres em primeiras diferenças).
- **Amostra DBGG:** `2007Q1`–`2025Q4` (76 trimestres em nível; `2007Q1`–`2025Q4` / `2007Q2`–`2025Q4` em diferenças, conforme início oficial da metodologia 2008 em dez/2006).
- **Variáveis ainda ausentes no painel base** (mapeadas para estudos futuros): PTF / produtividade do trabalho (FGV IBRE / PWT), investimento público federal e resultado primário (RTN/Tesouro Nacional), e termos de troca / preços de commodities (Funcex/FMI).

---

## 4. Estrutura de Arquivos do Estudo

| Arquivo | Descrição |
| :--- | :--- |
| `README.md` | Este guia de escopo, hipóteses e reprodutibilidade. |
| `scripts/rodar_modelos_piloto.py` | Script Python 100% reproduzível (Camadas 1, 2, 3 + Benchmark + geração do painel HTML/SVG). |
| `02_analise_modelos.md` | Relatório técnico completo (equações, resultados, sensibilidade, trade-offs e parecer sobre GPU). |
| `resultados/resultados_piloto.json` | Todos os resultados numéricos estruturados (tabelas, IRFs, FEVDs, simulações, benchmarks). |
| `resultados/*.csv` | Tabelas CSV auditáveis por camada (ciclos, correlações, ADF, SVAR, LP, simulações, Monte Carlo, benchmark). |
| `resultados/painel_visual_piloto.html` | Painel visual interativo autocontido em HTML + SVG puro (sem CDNs externos). |

---

## 5. Como Reproduzir

```powershell
& "C:\Users\reina\AppData\Local\Python\pythoncore-3.14-64\python.exe" estudos\01_piloto_painel_base\scripts\rodar_modelos_piloto.py
```
