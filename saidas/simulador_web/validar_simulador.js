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

// 5. Checar abas da sidebar vinculadas aos painéis
const tabButtons = [...html.matchAll(/data-tab="([^"]+)"/g)].map((m) => m[1]);
const missingTabs = tabButtons.filter((t) => !htmlIds.has(t));
assert(tabButtons.length === 9 && missingTabs.length === 0, `Todas as ${tabButtons.length} abas da sidebar possuem painel correspondente`);

// 6. Checar contagem de termos do Glossário (46 termos)
const glossCount = (appCode.match(/termo:\s*"/g) || []).length;
assert(glossCount === 46, `Glossário atualizado com exatamente ${glossCount} termos (esperado: 46)`);

// 7. Checar componentes v5 (Visão Cidadã vs. Modo Técnico, Guia Dinâmico, Conclusão, Arena e Mini-Quiz)
assert(html.includes("Visão Cidadã") && html.includes("Modo Técnico"), "Toggle renomeado para Visão Cidadã <-> Modo Técnico (preservando data-mode)");
assert(
  htmlIds.has("sim-action-guide") && htmlIds.has("sim-conclusion-panel") && htmlIds.has("sim-two-sides") && htmlIds.has("sim-quiz-box"),
  "Componentes v5 da Aba 2 presentes (Guia da Ação, Conclusão Inteligente, Arena 2 Lados e Mini-Quiz)"
);

if (failures > 0) {
  console.error(`\nTotal de falhas: ${failures}`);
  process.exit(1);
}
console.log("\nValidacao completa aprovada (0 falhas).");
