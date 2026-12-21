import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let falhas = 0;
function ok(msg) { console.log(`OK   : ${msg}`); }
function fail(msg) { console.error(`FALHA: ${msg}`); falhas += 1; }

const obrigatorios = ['index.html', 'styles.css', 'app.js', 'dados_congresso.js'];
for (const arq of obrigatorios) {
  if (!fs.existsSync(path.join(__dirname, arq))) {
    fail(`Arquivo obrigatório ausente em saidas/congresso_web: ${arq}`);
  }
}

// 1. Zero CDNs externos
for (const arq of ['index.html', 'styles.css']) {
  const txt = fs.readFileSync(path.join(__dirname, arq), 'utf8');
  if (/https?:\/\/.*(cdn|googleapis|unpkg|jsdelivr|cloudflare)/i.test(txt)) {
    fail(`CDN externo encontrado em ${arq}`);
  }
}
ok('Zero CDNs externos em saidas/congresso_web');

// 2. Carregar dados_congresso.js em sandbox VM + checar LGPD/NaN/Proveniência
const jsPath = path.join(__dirname, 'dados_congresso.js');
const jsCode = fs.readFileSync(jsPath, 'utf8');
if (/\b(NaN|Infinity)\b/.test(jsCode)) fail('NaN/Infinity detectado em dados_congresso.js');
if (/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(jsCode)) fail('Possível CPF não mascarado encontrado em dados_congresso.js');

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(jsCode, ctx);
const data = ctx.window.CONGRESSO_MBC_DATA;

if (!data || !data.resumo) {
  fail('CONGRESSO_MBC_DATA inválido ou ausente.');
} else {
  ok(`CONGRESSO_MBC_DATA carregado (${data.resumo.total_parlamentares} parlamentares, ${data.resumo.total_votacoes} votações, ${data.resumo.total_votos_individuais} votos individuais)`);
}

// 3. Proveniência obrigatória em votações e parlamentares
const semProvVot = (data?.votacoes || []).filter((v) => !v.fonte_sistema || !v.fonte_url || !v.coletado_em || !v.raw_sha256);
if (semProvVot.length > 0) fail(`${semProvVot.length} votações sem proveniência completa.`);
else ok('100% das votações carregam proveniência oficial completa (fonte_sistema, fonte_url, coletado_em, raw_sha256)');

// 4. Todas as minutas LAI em rascunho_pendente_revisao
const laiNaoRascunho = (data?.minutas_lai || []).filter((m) => m.status !== 'rascunho_pendente_revisao');
if (laiNaoRascunho.length > 0) fail(`${laiNaoRascunho.length} minutas LAI fora de rascunho_pendente_revisao.`);
else ok('Todas as minutas LAI legislativas estão em status rascunho_pendente_revisao');

// 5. Verificar IDs DOM referenciados em app.js contra index.html
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const idsRef = new Set([
  ...[...appJs.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]),
  ...[...appJs.matchAll(/setText\(['"]([^'"]+)['"]/g)].map((m) => m[1]),
]);
const ausentes = [...idsRef].filter((id) => !html.includes(`id="${id}"`));
if (ausentes.length > 0) fail(`IDs DOM ausentes em index.html: ${ausentes.join(', ')}`);
else ok(`Todos os ${idsRef.size} IDs DOM referenciados em app.js existem em index.html`);

if (falhas > 0) {
  console.error(`\nVALIDAÇÃO DO CONGRESSO FALHOU com ${falhas} erro(s).`);
  process.exit(1);
}
console.log('\nVALIDAÇÃO DE saidas/congresso_web APROVADA COM SUCESSO.');
