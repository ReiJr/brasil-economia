import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const DIST = path.join(ROOT, 'dist', 'mbc');

let falhas = 0;
function ok(msg) {
  console.log(`OK   : ${msg}`);
}
function fail(msg) {
  console.error(`FALHA: ${msg}`);
  falhas += 1;
}

if (!fs.existsSync(DIST)) {
  fail('Diretório dist/mbc não existe. Rode primeiro: node portal_mbc/scripts/build_portal.mjs');
  process.exit(1);
}

// 1. Arquivos essenciais presentes
const obrigatorios = [
  'index.html',
  'mbc-design-system.css',
  'styles.css',
  'app.js',
  'dados_portal.js',
  'mbc-shell.css',
  'mbc-shell.js',
  'mbc-nav-manifest.js',
  'manifest.webmanifest',
  'sw.js',
  'assets/icon.svg',
  'congresso/index.html',
  'artigos/index.html',
  'artigos/artigos.js',
  'boletins/index.html',
  'boletins/boletins.js',
  'sobre/index.html',
  'economia/index.html',
  'emendas/index.html',
  'staticwebapp.config.json',
  'api/v1/catalog.json',
  'api/v1/resumo.json',
  'api/v1/economia.json',
  'api/v1/emendas.json',
  'api/v1/congresso.json',
  'api/v1/boletins.json',
  'api/v1/artigos.json',
  'api/v1/search_index.json',
  'api/v1/openapi.json',
  'robots.txt',
  'sitemap.xml',
  'feed.xml',
  'llms.txt',
  'llms-full.txt',
];

for (const rel of obrigatorios) {
  if (!fs.existsSync(path.join(DIST, rel))) {
    fail(`Arquivo obrigatório ausente em dist/mbc: ${rel}`);
  }
}
if (falhas === 0) ok(`Todos os ${obrigatorios.length} arquivos essenciais presentes em dist/mbc`);

// 2. Zero CDNs externos no Portal MBC
const arquivosSemCdn = ['index.html', 'mbc-design-system.css', 'styles.css', 'mbc-shell.css', 'congresso/index.html', 'artigos/index.html', 'boletins/index.html', 'sobre/index.html'];
for (const rel of arquivosSemCdn) {
  const txt = fs.readFileSync(path.join(DIST, rel), 'utf8');
  if (/https?:\/\/.*(cdn|googleapis|unpkg|jsdelivr|cloudflare)/i.test(txt)) {
    fail(`Referência a CDN externo encontrada em ${rel}`);
  }
}
ok('Zero CDNs externos nos arquivos do Portal MBC');

// 3. JSONs de api/v1 válidos, sem NaN/Infinity e sem CPF completo (LGPD)
const apiFiles = ['catalog.json', 'resumo.json', 'economia.json', 'emendas.json', 'congresso.json', 'boletins.json', 'artigos.json', 'search_index.json', 'openapi.json'];
for (const nome of apiFiles) {
  const txt = fs.readFileSync(path.join(DIST, 'api', 'v1', nome), 'utf8');
  if (/\b(NaN|Infinity)\b/.test(txt)) fail(`NaN/Infinity detectado em api/v1/${nome}`);
  if (/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(txt)) fail(`Possível CPF não mascarado detectado em api/v1/${nome}`);
  try {
    JSON.parse(txt);
  } catch (err) {
    fail(`JSON inválido em api/v1/${nome}: ${err.message}`);
  }
}
ok('Todos os 9 arquivos de api/v1 são JSON válidos, sem NaN/Infinity e em conformidade LGPD');

// 4. Validar manifest.webmanifest
try {
  const mf = JSON.parse(fs.readFileSync(path.join(DIST, 'manifest.webmanifest'), 'utf8'));
  if (!mf.name || !mf.start_url || !Array.isArray(mf.icons) || mf.icons.length === 0) {
    fail('manifest.webmanifest incompleto');
  } else {
    ok(`manifest.webmanifest válido (${mf.name})`);
  }
} catch (err) {
  fail(`manifest.webmanifest inválido: ${err.message}`);
}

// 5. Validar dados_portal.js em VM sandbox
const dadosJs = fs.readFileSync(path.join(DIST, 'dados_portal.js'), 'utf8');
if (/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(dadosJs)) {
  fail('Possível CPF não mascarado encontrado em dados_portal.js');
}
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(dadosJs, ctx);
const data = ctx.window.MBC_PORTAL_DATA;
if (!data?.resumo?.emendas?.total_emendas || !data?.search_index?.itens?.length) {
  fail('MBC_PORTAL_DATA não carregou KPIs reais ou índice de busca');
} else {
  ok(`MBC_PORTAL_DATA carregado (${data.resumo.emendas.total_emendas} emendas, ${data.search_index.itens.length} itens na busca global)`);
}

// 6. Verificar IDs DOM referenciados em app.js contra index.html
const htmlHome = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(DIST, 'app.js'), 'utf8');
const idsRef = new Set([
  ...[...appJs.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]),
  ...[...appJs.matchAll(/setText\(['"]([^'"]+)['"]/g)].map((m) => m[1]),
]);
const ausentes = [...idsRef].filter((id) => !htmlHome.includes(`id="${id}"`));
if (ausentes.length > 0) {
  fail(`IDs DOM ausentes em dist/mbc/index.html: ${ausentes.join(', ')}`);
} else {
  ok(`Todos os ${idsRef.size} IDs DOM de app.js existem em index.html`);
}

// 7. Verificar injeção não-invasiva da barra MBC nas cópias em dist/mbc e integridade dos originais
for (const [mod, origRel] of [
  ['economia', 'saidas/simulador_web/index.html'],
  ['emendas', 'saidas/radar_emendas/index.html'],
  ['congresso', 'saidas/congresso_web/index.html'],
]) {
  const builtHtml = fs.readFileSync(path.join(DIST, mod, 'index.html'), 'utf8');
  const origHtml = fs.readFileSync(path.join(ROOT, origRel), 'utf8');
  if (!builtHtml.includes('mbc-shell.js') || !builtHtml.includes('mbc-shell.css')) {
    fail(`Barra MBC não foi injetada corretamente em dist/mbc/${mod}/index.html`);
  }
  if (origHtml.includes('mbc-shell.js')) {
    fail(`Arquivo original ${origRel} foi modificado indevidamente!`);
  }
}
ok('Shell MBC injetado apenas em dist/mbc/{economia,emendas,congresso} — módulos originais preservados 100% intactos');

if (falhas > 0) {
  console.error(`\nVALIDAÇÃO FALHOU com ${falhas} erro(s).`);
  process.exit(1);
}
console.log('\nVALIDAÇÃO DO PORTAL MBC APROVADA COM SUCESSO.');
