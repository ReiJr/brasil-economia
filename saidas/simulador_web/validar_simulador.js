#!/usr/bin/env node
/**
 * Validador automatizado de integridade do Simulador Web (CI & local).
 * Execução: node saidas/simulador_web/validar_simulador.js
 */
const fs = require("fs");
const path = require("path");

const root = __dirname;
const htmlPath = path.join(root, "index.html");
const cssPath = path.join(root, "styles.css");
const dataPath = path.join(root, "dados_simulador.js");
const appPath = path.join(root, "app.js");

let failures = 0;
function assert(cond, msg) {
  if (!cond) {
    console.error("FALHA:", msg);
    failures += 1;
  } else {
    console.log("OK   :", msg);
  }
}

const html = fs.readFileSync(htmlPath, "utf8");
const css = fs.readFileSync(cssPath, "utf8");
const dataCode = fs.readFileSync(dataPath, "utf8");
const appCode = fs.readFileSync(appPath, "utf8");

// 1. Checar ausência de CDNs externos (scripts/estilos)
const externalAssetRegex = /<(script|link)\b[^>]+(src|href)\s*=\s*["']https?:\/\//i;
assert(!externalAssetRegex.test(html), "Zero scripts ou folhas de estilo externas (CDNs) em index.html");
assert(!/url\(\s*["']?https?:\/\//i.test(css), "Zero recursos externos (CDNs/fontes) em styles.css");

// 2. Checar ausência de NaN / Infinity no bundle de dados
assert(!/\bNaN\b|\bInfinity\b/.test(dataCode), "Zero NaN ou Infinity em dados_simulador.js");

// 3. Carregar dados_simulador.js via module.exports e validar estrutura
const D = require(dataPath);
assert(D && typeof D === "object", "BRASIL_ECONOMIA_DATA carregado com sucesso");
assert(D.aba1 && Array.isArray(D.aba1.serie_anual) && D.aba1.serie_anual.length >= 35, `Série anual Brasil presente (${D.aba1?.serie_anual?.length || 0} anos)`);
assert(D.estudo05 && Array.isArray(D.estudo05.regimes_brasil) && D.estudo05.regimes_brasil.length >= 4, "Estudo 05 embarcado (Fiscal vs. Juros)");
assert(D.estudo06 && typeof D.estudo06 === "object", "Estudo 06 embarcado (Produtividade, Poupança e Salário Mínimo)");
assert(D.estudo07 && Array.isArray(D.estudo07.metas_anuais) && D.estudo07.metas_anuais.length >= 26 && Array.isArray(D.estudo07.taylor_trimestral) && D.estudo07.taylor_trimestral.length >= 95 && Array.isArray(D.estudo07.sim_4modelos_2036) && D.estudo07.sim_4modelos_2036.length === 8, "Estudo 07 embarcado (Banco Central 1989–2026, Regra de Taylor e 4 Modelos BC)");
assert(D.estudo08 && Array.isArray(D.estudo08.cenarios_def) && D.estudo08.cenarios_def.length === 4 && Array.isArray(D.estudo08.decomposicao_pilares) && D.estudo08.decomposicao_pilares.length >= 24 && Array.isArray(D.estudo08.sensibilidade_mc) && D.estudo08.sensibilidade_mc.length === 8, "Estudo 08 embarcado (Equipe Econômica Lula IV 2027–2036, Decomposição e Monte Carlo)");
assert(D.estudo09 && Array.isArray(D.estudo09.balancos_godley) && D.estudo09.balancos_godley.length >= 24 && Array.isArray(D.estudo09.moeda_endogena) && D.estudo09.moeda_endogena.length >= 25 && Array.isArray(D.estudo09.shapley_fbkf) && D.estudo09.shapley_fbkf.length >= 4 && Array.isArray(D.estudo09.invest_publico_amplo) && D.estudo09.invest_publico_amplo.length >= 30, "Estudo 09 v2 embarcado (Godley, Moeda Endógena + Passivo BCB 4516, Shapley FBKF e Investimento Público Amplo FGV)");
assert(D.estudo10 && Array.isArray(D.estudo10.comparacao_9presets) && D.estudo10.comparacao_9presets.length === 9 && Array.isArray(D.estudo10.trajetorias_2026_2036) && D.estudo10.trajetorias_2026_2036.length === 99 && Array.isArray(D.estudo10.decomposicao_divergencia) && D.estudo10.decomposicao_divergencia.length >= 72, "Estudo 10 embarcado (Ponte Empírica Fiscal vs. Juros x Projeções 2027–2036, 9 presets, 99 pts trajetória, Shapley)");
assert(
  D.estudo11 &&
    Array.isArray(D.estudo11.balanco_2026) &&
    D.estudo11.balanco_2026.length === 13 &&
    Array.isArray(D.estudo11.econometria_risco) &&
    D.estudo11.econometria_risco.length === 11 &&
    D.estudo11.rotas_historicas &&
    Array.isArray(D.estudo11.rotas_historicas.consolidado) &&
    D.estudo11.rotas_historicas.consolidado.length === 5 &&
    Array.isArray(D.estudo11.simulacao_v2) &&
    D.estudo11.simulacao_v2.length === 30 &&
    Array.isArray(D.estudo11.hipoteses_9) &&
    D.estudo11.hipoteses_9.length === 9 &&
    Array.isArray(D.estudo11.capitulos_video) &&
    D.estudo11.capitulos_video.length === 7,
  "Estudo 11 embarcado (Saídas da Dívida v1+v2: 13 itens balanço, 11 coefs E1, 5 rotas E2, 30 linhas simulação v2, 9 hipóteses, 7 capítulos vídeo)"
);
assert(
  D.estudo12 &&
    Array.isArray(D.estudo12.revisao_11_estudos) &&
    D.estudo12.revisao_11_estudos.length === 11 &&
    Array.isArray(D.estudo12.elos_12) &&
    D.estudo12.elos_12.length === 12 &&
    D.estudo12.matriz_correlacoes &&
    Array.isArray(D.estudo12.matriz_correlacoes.variaveis) &&
    D.estudo12.matriz_correlacoes.variaveis.length === 10 &&
    Array.isArray(D.estudo12.matriz_correlacoes.pares_45) &&
    D.estudo12.matriz_correlacoes.pares_45.length === 45 &&
    Array.isArray(D.estudo12.marcos_8) &&
    D.estudo12.marcos_8.length === 8 &&
    Array.isArray(D.estudo12.atores_6) &&
    D.estudo12.atores_6.length === 6 &&
    Array.isArray(D.estudo12.matriz_acoes_atores) &&
    D.estudo12.matriz_acoes_atores.length === 10,
  "Estudo 12 embarcado (Responsabilidades & Ações: 11 estudos revisados, 12 elos, matriz 10x10 / 45 pares, 8 marcos, 6 atores, 10 ações)"
);

// 4. Checar integridade de IDs DOM referenciados em app.js
const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const jsIds = new Set([...appCode.matchAll(/getElementById\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]));
const missingIds = [...jsIds].filter((id) => !htmlIds.has(id));
assert(missingIds.length === 0, `Todos os IDs DOM de app.js existem em index.html (${jsIds.size} verificados; faltando: ${missingIds.join(", ") || "nenhum"})`);

// 5. Checar abas da navegação vinculadas aos painéis
const tabButtons = [...html.matchAll(/data-tab="([^"]+)"/g)].map((m) => m[1]);
const missingTabs = tabButtons.filter((t) => !htmlIds.has(t));
assert(tabButtons.length === 12 && missingTabs.length === 0, `Todas as ${tabButtons.length} abas de Economia possuem painel correspondente (esperado: 12)`);

// 6. Checar contagem de termos do Glossário (52 termos)
const glossCount = (appCode.match(/termo:\s*"/g) || []).length;
assert(glossCount === 52, `Glossário atualizado com exatamente ${glossCount} termos (esperado: 52)`);

// 7. Checar componentes v5/v6 (Visão Cidadã vs. Modo Técnico, Jornada v6 e Gráfico Largo)
assert(html.includes("Visão Cidadã") && html.includes("Modo Técnico"), "Toggle renomeado para Visão Cidadã <-> Modo Técnico (preservando data-mode)");
assert(
  htmlIds.has("eco-quiz-section") &&
    htmlIds.has("sim-quiz-box") &&
    htmlIds.has("chk-sim-anchor") &&
    htmlIds.has("sim-reality-card") &&
    htmlIds.has("sim-empirical-scorecard") &&
    htmlIds.has("chart-sim-fato-premissa") &&
    htmlIds.has("e10-table-body") &&
    html.includes("Projeções 2027–2036"),
  "Componentes Estudo 10 presentes (Quiz na Primeira Página, Projeções 2027–2036, Toggle Âncora Empírica, Teste de Realidade e Dumbbell 9 cenários)"
);
assert(
  [
    "tab-divida",
    "e11-video-desktop",
    "e11-video-mobile",
    "btn-e11-vid-desktop",
    "btn-e11-vid-mobile",
    "e11-hyp-filters",
    "e11-hyp-grid",
    "chart-e11-risco-fiscal",
    "e11-lens-bar",
    "chart-e11-pacotes",
    "e11-lens-summary",
    "e11-table-balanco",
    "e11-table-rotas",
  ].every((id) => htmlIds.has(id)),
  "Componentes Estudo 11 presentes (Aba Saídas da Dívida, Player Dual 16:9 + 9:16, 9 Hipóteses, Forest Plot, Placar 2036 e Tabelas Técnicas)"
);
assert(
  [
    "tab-responsabilidades",
    "e12-actor-tabs",
    "e12-actor-detail",
    "e12-viz-mode",
    "chart-e12-rede",
    "chart-e12-heatmap",
    "e12-elo-detail",
    "e12-matrix-acoes",
    "e12-studies-filter",
    "e12-studies-grid",
    "e12-timeline-table",
    "btn-dl-e12",
  ].every((id) => htmlIds.has(id)),
  "Componentes Estudo 12 presentes (Aba Responsabilidades & Ações, 6 Atores, Teia 12 Elos, Heatmap 10x10, Matriz 10x6, Revisão 11 Estudos, 8 Marcos e CSV)"
);
assert(
  htmlIds.has("sim-lens-bar") && htmlIds.has("sim-profile-banner") && htmlIds.has("sim-verdict-strip") && htmlIds.has("chart-sim-main") && htmlIds.has("sim-chart-tabs"),
  "Componentes v6 da Aba 2 presentes (Lente Visível, Banner de Perfil, Veredito Acima da Dobra e Gráfico Largo com 4 Abas)"
);
assert(
  htmlIds.has("sim-lula4-xray") &&
    htmlIds.has("chart-e08-pilares") &&
    htmlIds.has("e08-horizons-grid") &&
    htmlIds.has("e08-mc-table-body") &&
    htmlIds.has("btn-jump-e08") &&
    htmlIds.has("sim-subnav") &&
    htmlIds.has("sim-page-simular") &&
    htmlIds.has("sim-page-equipe") &&
    htmlIds.has("sim-page-debate") &&
    html.includes("lula4-citizen-grid") &&
    html.includes("lula4-bignums"),
  "Componentes v6.2/UX do Estudo 08 presentes (3 sub-páginas, Big Numbers, Tradução Cidadã, Pilares, Horizontes e Monte Carlo)"
);

// 8. Testes unitários do motor matemático (9 presets — 6 clássicos + 3 Equipe Lula IV)
const engine = require(appPath);
assert(engine.PRESETS.length === 9, `PRESETS contém exatamente ${engine.PRESETS.length} cenários (6 clássicos + 3 Lula IV)`);
const baseData = D.baseline_simulador;
const presetsMap = {};
console.log("\n--- Verificação dos 9 Presets (v6.2 · 2036) ---");
for (const pr of engine.PRESETS) {
  const res = engine.simulateScenario(pr.inputs, null, baseData);
  presetsMap[pr.id] = res;
  console.log(
    `  ${pr.id.padEnd(18)} | PIB(SFC/NK): ${res.SFC.dPIB_vs_base_pct.toFixed(1)}% / ${res.NK.dPIB_vs_base_pct.toFixed(1)}% | DBGG: ${res.SFC.final.dbgg.toFixed(1)}% / ${res.NK.final.dbgg.toFixed(1)}% | Juro: ${res.SFC.final.r.toFixed(1)}% / ${res.NK.final.r.toFixed(1)}% | IPCA: ${res.SFC.final.pi.toFixed(1)}% / ${res.NK.final.pi.toFixed(1)}% | Cust: ${res.SFC.final.custeio.toFixed(2)}% (asfixia=${res.SFC.asfixiaReal}/${res.NK.asfixiaReal})`
  );
}

const rInercia = presetsMap.inercia;
const rDesenv = presetsMap.desenvolvimentista;
const rAsfixia = presetsMap.ec143_asfixia;
const rPacto = presetsMap.pacto_hibrido;

assert(rInercia.SFC.final.custeio >= 0.53 && !rInercia.SFC.asfixiaReal && !rInercia.NK.asfixiaReal, "Preset 1 (Inércia): custeio >= 0,53% PIB e asfixiaReal === false");
assert(rDesenv.SFC.final.custeio >= 0.55 && !rDesenv.SFC.asfixiaReal && !rDesenv.NK.asfixiaReal, "Preset 5 (Desenvolvimentista): custeio >= 0,55% PIB (protegido) e asfixiaReal === false");
assert(rDesenv.NK.final.pi > rDesenv.SFC.final.pi + 0.8, `Preset 5 (Desenvolvimentista): inflação NK (${rDesenv.NK.final.pi}%) > SFC (${rDesenv.SFC.final.pi}%) refletindo divergência real`);
assert(rAsfixia.SFC.final.custeio <= 0.36 && rAsfixia.SFC.asfixiaReal && rAsfixia.NK.asfixiaReal, "Preset 3 (EC 143 Asfixia 40%): custeio <= 0,36% PIB e asfixiaReal === true");
assert(!rPacto.SFC.asfixiaReal && !rPacto.NK.asfixiaReal && rPacto.SFC.dPIB_vs_base_pct > 8 && rPacto.NK.dPIB_vs_base_pct > 8, "Preset 6 (Pacto Híbrido): convergência positiva robusta sem asfixia final");

const rL1 = presetsMap.lula4_ortodoxa;
const rL2 = presetsMap.lula4_travada;
const rL3 = presetsMap.lula4_plural;
assert(rL1 && !rL1.NK.asfixiaReal && rL1.NK.anoDesligouGatilho === 2031 && rL1.NK.dPIB_vs_base_pct > 10 && rL1.SFC.dPIB_vs_base_pct < 1.5 && rL1.SFC.dRenda40_vs_base_pct < -2.0 && rL1.SFC.asfixiaReal, "Preset 7 (L1 Agenda Samuel Pessôa): divergência simétrica — NK vê sucesso (+10,3% PIB, OFF 2031) e SFC alerta (+0,5% PIB, -3,1% Renda 40%, custeio comprimido)");
assert(rL2 && rL2.SFC.asfixiaReal && rL2.NK.asfixiaReal && rL2.SFC.dPIB_vs_base_pct < -3 && rL2.NK.dPIB_vs_base_pct < -1, "Preset 8 (L2 Ortodoxa Travada): perda de PIB e asfixiaReal === true em ambas as escolas");
assert(rL3 && rL3.SFC.dPIB_vs_base_pct > 6 && rL3.NK.dPIB_vs_base_pct > 10.5 && rL3.SFC.dRenda40_vs_base_pct > 4.5 && rL3.NK.dRenda40_vs_base_pct > 9.5, "Preset 9 (L3 Equipe Plural Lula IV): ganho positivo de PIB (+6,3%/+10,9%) e Renda 40% (+4,9%/+10,0%) em ambas as escolas");

if (failures > 0) {
  console.error(`\nTotal de falhas: ${failures}`);
  process.exit(1);
}
console.log("\nValidacao completa aprovada (0 falhas).");
