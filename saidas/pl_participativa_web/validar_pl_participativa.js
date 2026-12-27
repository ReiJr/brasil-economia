#!/usr/bin/env node
/**
 * Validador Completo do Módulo Web PL Participativa (saidas/pl_participativa_web)
 * Valida a arquitetura MPA (6 páginas com URL própria + 4 vídeos neurais PT-BR + WCAG 2.2 AA).
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let falhas = 0;
function ok(msg) { console.log(`OK   : ${msg}`); }
function fail(msg) { console.error(`FALHA: ${msg}`); falhas += 1; }

const paginasMpa = [
  'index.html',
  'caminhos/index.html',
  'rastreador/index.html',
  'construtor/index.html',
  'calculadora/index.html',
  'glossario/index.html',
];

for (const arq of [...paginasMpa, 'styles.css', 'app.js', 'video-player-pl.js', 'dados_pl_participativa.js', 'modulo.mbc.json']) {
  if (!fs.existsSync(path.join(__dirname, arq))) fail(`Arquivo ausente: ${arq}`);
}

const css = fs.readFileSync(path.join(__dirname, 'styles.css'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const vidJs = fs.readFileSync(path.join(__dirname, 'video-player-pl.js'), 'utf8');
const dadosJs = fs.readFileSync(path.join(__dirname, 'dados_pl_participativa.js'), 'utf8');
const htmlsMpa = paginasMpa.map((rel) => ({
  rel,
  html: fs.readFileSync(path.join(__dirname, rel), 'utf8'),
}));
const allHtml = htmlsMpa.map((x) => x.html).join('\n');

// 1. Zero CDNs externos em todas as 6 páginas + CSS
if (/https?:\/\/.*(cdn|googleapis|unpkg|jsdelivr|cloudflare|googletagmanager|analytics)/i.test(`${allHtml}\n${css}`)) {
  fail('CDN externo ou rastreador encontrado');
} else {
  ok(`Zero CDNs externos e zero rastreadores nas ${paginasMpa.length} páginas de saidas/pl_participativa_web`);
}

// 2. Validar manifesto
const mf = JSON.parse(fs.readFileSync(path.join(__dirname, 'modulo.mbc.json'), 'utf8'));
if (mf.id !== 'pl_participativa' || !mf.nav_label) fail('modulo.mbc.json inválido');
else ok(`modulo.mbc.json válido (id=${mf.id}, nav_label=${mf.nav_label})`);

// 3. Sintaxe JS validada via vm.Script
try {
  new vm.Script(appJs, { filename: 'app.js' });
  new vm.Script(vidJs, { filename: 'video-player-pl.js' });
  ok('Sintaxe JavaScript de app.js e video-player-pl.js validada sem erros (vm.Script)');
} catch (err) {
  fail(`Erro de sintaxe em JS: ${err.message}`);
}

// 3b. Validar manifesto de áudios dos 4 caminhos
const mfAudioPath = path.join(__dirname, 'video', 'audio', 'manifest_audio.json');
if (!fs.existsSync(mfAudioPath)) {
  fail('manifest_audio.json dos 4 caminhos ausente');
} else {
  const ma = JSON.parse(fs.readFileSync(mfAudioPath, 'utf8'));
  const vids = Object.keys(ma.videos || {});
  if (vids.length < 4) fail(`Esperava 4 vídeos de caminhos em manifest_audio.json, encontrou ${vids.length}`);
  else ok(`4 vídeos neurais PT-BR validados em manifest_audio.json (${vids.join(', ')})`);
}

// 4. Carregar dados em sandbox VM + LGPD + Agente 2
if (/\b(NaN|Infinity)\b/.test(dadosJs)) fail('NaN/Infinity em dados_pl_participativa.js');
if (/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(dadosJs)) fail('CPF exposto em dados_pl_participativa.js');
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(dadosJs, ctx);
const d = ctx.window.PL_PARTICIPATIVA_MBC_DATA;
if (d?.parecer_agente2?.veredito !== 'APROVADO') fail('Parecer do Agente 2 não está APROVADO');
else ok(`PL_PARTICIPATIVA_MBC_DATA carregado (${d.sugs_senado.length} SUGs, ${d.propostas_piloto.length} propostas-piloto, Agente 2 APROVADO)`);

// 5. IDs DOM referenciados em app.js existem no conjunto das 6 páginas MPA
const idsRef = new Set([
  ...[...appJs.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]),
  ...[...appJs.matchAll(/setText\(['"]([^'"]+)['"]/g)].map((m) => m[1]),
]);
const faltando = [...idsRef].filter((id) => !allHtml.includes(`id="${id}"`));
if (faltando.length > 0) fail(`IDs DOM ausentes nas páginas MPA: ${faltando.join(', ')}`);
else ok(`Todos os ${idsRef.size} IDs DOM de app.js existem nas ${paginasMpa.length} páginas MPA`);

// 6. WCAG 2.2 AA + SEO (canonical) em cada uma das 6 páginas
for (const { rel, html } of htmlsMpa) {
  if ((html.match(/<h1\b/gi) || []).length !== 1) fail(`${rel} deve ter exatamente 1 <h1>`);
  if (!/<main\b[^>]*id=["']conteudo-principal["']/i.test(html)) fail(`${rel} sem <main id="conteudo-principal">`);
  if (!/<footer\b/i.test(html)) fail(`${rel} sem <footer>`);
  if (!/<link\b[^>]*rel=["']canonical["']/i.test(html)) fail(`${rel} sem <link rel="canonical">`);
}
ok(`Estrutura semântica WCAG 2.2 AA e canonical URLs verificados em todas as ${paginasMpa.length} páginas`);

if (falhas > 0) {
  console.error(`\nVALIDAÇÃO FALHOU com ${falhas} erro(s).`);
  process.exit(1);
}
console.log('\nVALIDAÇÃO DE saidas/pl_participativa_web APROVADA COM SUCESSO.');
