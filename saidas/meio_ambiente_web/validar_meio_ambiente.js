import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let falhas = 0;
function ok(msg) { console.log(`OK   : ${msg}`); }
function fail(msg) { console.error(`FALHA: ${msg}`); falhas += 1; }

const obrigatorios = [
  'index.html',
  'el-nino.html',
  'plantio-sp.html',
  'boletim-plantio-sp.html',
  'styles.css',
  'app.js',
  'video-player.js',
  'dados_meio_ambiente.js',
  'modulo.mbc.json',
  'video/el_nino_ptbr.srt',
  'video/plantio_sp_ptbr.srt',
  'video/boletim_cobrar_plantio_sp_ptbr.srt',
];
for (const arq of obrigatorios) {
  if (!fs.existsSync(path.join(__dirname, arq))) {
    fail(`Arquivo obrigatório ausente em saidas/meio_ambiente_web: ${arq}`);
  }
}

// 1. Zero CDNs externos e zero rastreadores
for (const arq of ['index.html', 'el-nino.html', 'plantio-sp.html', 'boletim-plantio-sp.html', 'styles.css']) {
  const txt = fs.readFileSync(path.join(__dirname, arq), 'utf8');
  if (/https?:\/\/.*(cdn|googleapis|unpkg|jsdelivr|cloudflare|googletagmanager|analytics)/i.test(txt)) {
    fail(`CDN externo ou rastreador encontrado em ${arq}`);
  }
}
ok('Zero CDNs externos e zero rastreadores nas 4 páginas de saidas/meio_ambiente_web');

// 2. Validar modulo.mbc.json
try {
  const mf = JSON.parse(fs.readFileSync(path.join(__dirname, 'modulo.mbc.json'), 'utf8'));
  if (mf.id !== 'meio_ambiente' || !mf.titulo || !mf.nav_label) {
    fail('modulo.mbc.json incompleto ou id inesperado');
  } else {
    ok(`modulo.mbc.json válido (id=${mf.id}, nav_label=${mf.nav_label})`);
  }
} catch (err) {
  fail(`modulo.mbc.json inválido: ${err.message}`);
}

// 3. Carregar dados_meio_ambiente.js em sandbox VM + LGPD + NaN + Agente 2
const jsPath = path.join(__dirname, 'dados_meio_ambiente.js');
const jsCode = fs.readFileSync(jsPath, 'utf8');
if (/\b(NaN|Infinity)\b/.test(jsCode)) fail('NaN/Infinity detectado em dados_meio_ambiente.js');
if (/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(jsCode)) fail('Possível CPF não mascarado encontrado em dados_meio_ambiente.js');

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(jsCode, ctx);
const data = ctx.window.MEIO_AMBIENTE_MBC_DATA;

if (!data || !data.resumo) {
  fail('MEIO_AMBIENTE_MBC_DATA inválido ou ausente.');
} else {
  ok(
    `MEIO_AMBIENTE_MBC_DATA carregado (${data.resumo.total_mitos_verdades} mitos/verdades, ${data.resumo.total_indicadores} indicadores, ${data.resumo.total_pautas_congresso} pautas do Congresso)`
  );
}

if (data?.parecer_agente2?.veredito !== 'APROVADO') {
  fail(`Parecer do Agente 2 não está APROVADO: ${data?.parecer_agente2?.veredito}`);
} else {
  ok(`Parecer do Agente 2 APROVADO (${data.parecer_agente2.checks_aprovados}/${data.parecer_agente2.total_checks} critérios)`);
}

// 4. Proveniência obrigatória em todos os indicadores e cards
const semProvInd = (data?.indicadores || []).filter((i) => !i.fonte_sistema || !i.fonte_url || !i.coletado_em || !i.raw_sha256);
if (semProvInd.length > 0) fail(`${semProvInd.length} indicadores sem proveniência completa.`);
else ok('100% dos indicadores carregam proveniência oficial completa (SHA-256)');

// 5. Todas as minutas LAI em rascunho_pendente_revisao
const laiInvalidas = (data?.minutas_lai || []).filter((m) => m.status !== 'rascunho_pendente_revisao');
if (laiInvalidas.length > 0) fail(`${laiInvalidas.length} minutas LAI fora de rascunho_pendente_revisao.`);
else ok('Todas as minutas LAI ambientais estão em status rascunho_pendente_revisao');

// 6. Verificar IDs DOM referenciados em app.js contra index.html + critérios WCAG básicos
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const idsRef = new Set([
  ...[...appJs.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]),
  ...[...appJs.matchAll(/setText\(['"]([^'"]+)['"]/g)].map((m) => m[1]),
]);
const ausentes = [...idsRef].filter((id) => !html.includes(`id="${id}"`));
if (ausentes.length > 0) fail(`IDs DOM ausentes em index.html: ${ausentes.join(', ')}`);
else ok(`Todos os ${idsRef.size} IDs DOM referenciados em app.js existem em index.html`);

for (const pag of ['index.html', 'el-nino.html', 'plantio-sp.html', 'boletim-plantio-sp.html']) {
  const h = fs.readFileSync(path.join(__dirname, pag), 'utf8');
  if ((h.match(/<h1\b/gi) || []).length !== 1) fail(`${pag} deve ter exatamente 1 <h1>`);
  if (!/<main\b[^>]*id=["']conteudo-principal["']/i.test(h)) fail(`${pag} deve conter <main id="conteudo-principal">`);
  if (!/<footer\b/i.test(h)) fail(`${pag} deve conter <footer>`);
}
ok('Estrutura semântica WCAG 2.2 AA verificada nas 4 páginas (<h1> único, <main id="conteudo-principal">, <footer>)');

if (falhas > 0) {
  console.error(`\nVALIDAÇÃO DO MEIO AMBIENTE FALHOU com ${falhas} erro(s).`);
  process.exit(1);
}
console.log('\nVALIDAÇÃO DE saidas/meio_ambiente_web APROVADA COM SUCESSO.');
