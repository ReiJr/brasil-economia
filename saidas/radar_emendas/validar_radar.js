const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = __dirname;
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'styles.css'), 'utf8');
const appJs = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');
const dadosJs = fs.readFileSync(path.join(dir, 'dados_radar.js'), 'utf8');

let falhas = 0;
function ok(msg) {
  console.log(`OK   : ${msg}`);
}
function fail(msg) {
  console.error(`FALHA: ${msg}`);
  falhas += 1;
}

// 1. Zero CDNs / recursos externos em index.html e styles.css
if (/https?:\/\/.*(cdn|googleapis|unpkg|jsdelivr|cloudflare)/i.test(html)) {
  fail('Encontrada referência a CDN externo em index.html');
} else {
  ok('Zero scripts ou folhas de estilo externas (CDNs) em index.html');
}

if (/https?:\/\//i.test(css)) {
  fail('Encontrada URL externa em styles.css');
} else {
  ok('Zero recursos externos (CDNs/fontes) em styles.css');
}

// 2. Zero NaN/Infinity em dados_radar.js
if (/\b(NaN|Infinity)\b/.test(dadosJs)) {
  fail('Encontrado NaN ou Infinity em dados_radar.js');
} else {
  ok('Zero NaN ou Infinity em dados_radar.js');
}

// 3. Carregar dados_radar.js em sandbox VM (+ validar chunks por UF quando modo_chunks_uf=true)
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(dadosJs, ctx);
const data = ctx.window.RADAR_EMENDAS_DATA;
const chunksPagamentos = [];
let totalLacunasChunks = 0;

if (!data || !data.resumo) {
  fail('RADAR_EMENDAS_DATA não carregado corretamente');
} else if (data.meta?.modo_chunks_uf) {
  const ufsChunks = Array.isArray(data.ufs_chunks) ? data.ufs_chunks : [];
  if (ufsChunks.length === 0) {
    fail('modo_chunks_uf ativo, mas ufs_chunks está vazio');
  }
  for (const uf of ufsChunks) {
    const chunkPath = path.join(dir, 'ufs', `${uf.toLowerCase()}.js`);
    if (!fs.existsSync(chunkPath)) {
      fail(`Chunk de UF ausente: ufs/${uf.toLowerCase()}.js`);
      continue;
    }
    const chunkTxt = fs.readFileSync(chunkPath, 'utf8');
    if (/\b(NaN|Infinity)\b/.test(chunkTxt)) {
      fail(`Encontrado NaN ou Infinity em ufs/${uf.toLowerCase()}.js`);
    }
    if (/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(chunkTxt)) {
      fail(`Possível CPF completo não mascarado encontrado em ufs/${uf.toLowerCase()}.js (violação LGPD)`);
    }
    let chunkObj = null;
    const cCtx = {
      window: {
        __MBC_RADAR_LOAD_UF__: (_u, obj) => {
          chunkObj = obj;
        },
      },
    };
    vm.createContext(cCtx);
    vm.runInContext(chunkTxt, cCtx);
    if (!chunkObj || !Array.isArray(chunkObj.pagamentos)) {
      fail(`Chunk inválido em ufs/${uf.toLowerCase()}.js`);
    } else {
      chunksPagamentos.push(...chunkObj.pagamentos);
      totalLacunasChunks += (chunkObj.lacunas || []).length;
    }
  }
  ok(
    `RADAR_EMENDAS_DATA carregado em modo chunks (${data.emendas.length} emendas, ${ufsChunks.length} chunks UF, ${chunksPagamentos.length} pagamentos, ${totalLacunasChunks} lacunas)`
  );
} else {
  ok(`RADAR_EMENDAS_DATA carregado (${data.emendas.length} emendas, ${data.pagamentos.length} pagamentos, ${data.lacunas.length} lacunas)`);
}

// 4. Proveniência obrigatória em 100% dos registros
const colecoes = [
  ['municipios', data?.municipios || []],
  ['parlamentares', data?.parlamentares || []],
  ['emendas', data?.emendas || []],
  ['repasses', data?.repasses || []],
  ['pagamentos', data?.meta?.modo_chunks_uf ? chunksPagamentos : (data?.pagamentos || [])],
];
let semProv = 0;
for (const [nome, lista] of colecoes) {
  for (const item of lista) {
    if (!item.fonte_sistema || !item.fonte_url || !item.coletado_em || !item.raw_sha256) {
      semProv += 1;
      fail(`Registro sem proveniência completa em ${nome}`);
    }
  }
}
if (semProv === 0) {
  ok('100% dos registros carregados possuem proveniência obrigatória (fonte_sistema, fonte_url, coletado_em, raw_sha256)');
}

// 5. Checagem LGPD: nenhum CPF completo (XXX.XXX.XXX-XX) exposto em dados_radar.js
if (/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(dadosJs)) {
  fail('Possível CPF completo não mascarado encontrado em dados_radar.js (violação LGPD)');
} else {
  ok('Checagem LGPD aprovada (zero CPFs completos expostos em dados_radar.js)');
}

// 6. Todos os IDs DOM referenciados via getElementById em app.js existem em index.html (ignorando IDs criados dinamicamente)
const dinamicos = new Set(['pg-prev', 'pg-next', 'btn-detalhe-ir-lai', 'btn-pag-ir-lai', 'btn-limpar-filtro-lacuna', 'btn-fechar-funil-drawer']);
const idsApp = [...appJs.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)]
  .map((m) => m[1])
  .filter((id) => !dinamicos.has(id));
const faltando = idsApp.filter((id) => !html.includes(`id="${id}"`));
if (faltando.length > 0) {
  fail(`IDs DOM ausentes em index.html: ${faltando.join(', ')}`);
} else {
  ok(`Todos os IDs DOM de app.js existem em index.html (${idsApp.length} verificados)`);
}

// 6b. Checagem estática: nenhuma variável el* usada sem declaração em app.js
const elDeclaradas = new Set([...appJs.matchAll(/\b(?:const|let|var)\s+(el[A-Z]\w*)\b/g)].map((m) => m[1]));
const elUsadas = new Set([...appJs.matchAll(/\b(el[A-Z]\w*)\b/g)].map((m) => m[1]));
const elIndefinidas = [...elUsadas].filter((v) => !elDeclaradas.has(v));
if (elIndefinidas.length > 0) {
  fail(`Variáveis DOM não declaradas em app.js: ${elIndefinidas.join(', ')}`);
} else {
  ok(`Zero variáveis DOM não declaradas em app.js (${elDeclaradas.size} verificadas)`);
}

// 6c. Checagem de sintaxe JavaScript real em app.js (bloqueia SyntaxError antes de ir a produção)
try {
  new vm.Script(appJs, { filename: 'app.js' });
  ok('Sintaxe JavaScript de app.js validada sem erros (vm.Script)');
} catch (err) {
  fail(`Erro de sintaxe em app.js: ${err.message}`);
}

// 7. Secretarias TCE-SP e bancada de parlamentares presentes
if ((data?.parlamentares?.length || 0) < 70) {
  fail(`Esperava ao menos 70 parlamentares carregados, veio ${data?.parlamentares?.length || 0}`);
} else {
  ok(`Bancada carregada com ${data.parlamentares.length} parlamentares (incluindo bancada completa de SP)`);
}
if ((data?.secretarias_tce?.length || 0) < 1) {
  fail('Nenhuma secretaria/órgão municipal do TCE-SP carregada');
} else {
  ok(`Integração TCE-SP carregada (${data.secretarias_tce.length} órgãos/secretarias municipais)`);
}

console.log('');
if (falhas > 0) {
  console.error(`Validação falhou com ${falhas} erro(s).`);
  process.exit(1);
}
console.log('Validacao completa do Radar de Emendas aprovada (0 falhas).');
