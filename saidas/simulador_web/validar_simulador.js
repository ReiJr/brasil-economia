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

// 4. Checar integridade de IDs DOM referenciados em app.js
const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const jsIds = new Set([...appCode.matchAll(/getElementById\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]));
const missingIds = [...jsIds].filter((id) => !htmlIds.has(id));
assert(missingIds.length === 0, `Todos os IDs DOM de app.js existem em index.html (${jsIds.size} verificados; faltando: ${missingIds.join(", ") || "nenhum"})`);

// 5. Checar abas da navegação vinculadas aos painéis
const tabButtons = [...html.matchAll(/data-tab="([^"]+)"/g)].map((m) => m[1]);
const missingTabs = tabButtons.filter((t) => !htmlIds.has(t));
assert(tabButtons.length === 10 && missingTabs.length === 0, `Todas as ${tabButtons.length} abas de Economia possuem painel correspondente`);

// 6. Checar contagem de termos do Glossário (46 termos)
const glossCount = (appCode.match(/termo:\s*"/g) || []).length;
assert(glossCount === 46, `Glossário atualizado com exatamente ${glossCount} termos (esperado: 46)`);

// 7. Checar componentes v5/v6 (Visão Cidadã vs. Modo Técnico, Jornada v6 e Gráfico Largo)
assert(html.includes("Visão Cidadã") && html.includes("Modo Técnico"), "Toggle renomeado para Visão Cidadã <-> Modo Técnico (preservando data-mode)");
assert(
  htmlIds.has("sim-action-guide") && htmlIds.has("sim-conclusion-panel") && htmlIds.has("sim-two-sides") && htmlIds.has("sim-quiz-box"),
  "Componentes essenciais da Aba 2 presentes (Guia da Ação, Conclusão, Arena 2 Lados e Mini-Quiz)"
);
assert(
  htmlIds.has("sim-lens-bar") && htmlIds.has("sim-profile-banner") && htmlIds.has("sim-verdict-strip") && htmlIds.has("chart-sim-main") && htmlIds.has("sim-chart-tabs"),
  "Componentes v6 da Aba 2 presentes (Lente Visível, Banner de Perfil, Veredito Acima da Dobra e Gráfico Largo com 4 Abas)"
);

// 8. Testes unitários do motor matemático (6 presets — correções v6 de custeio e inflação)
const engine = require(appPath);
const baseData = D.baseline_simulador;
const presetsMap = {};
console.log("\n--- Verificação dos 6 Presets (v6 · 2036) ---");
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

if (failures > 0) {
  console.error(`\nTotal de falhas: ${failures}`);
  process.exit(1);
}
console.log("\nValidacao completa aprovada (0 falhas).");
