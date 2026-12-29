import path from 'node:path';
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_PATH = path.resolve(__dirname, '..', 'mcp', 'server.mjs');

function runMcpTests() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER_PATH], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const rl = readline.createInterface({ input: child.stdout });
    const pending = new Map();
    let nextId = 1;

    rl.on('line', (line) => {
      if (!line.trim()) return;
      const msg = JSON.parse(line);
      const handler = pending.get(msg.id);
      if (handler) {
        pending.delete(msg.id);
        handler(msg);
      }
    });

    let stderrBuf = '';
    child.stderr.on('data', (d) => {
      stderrBuf += d.toString();
    });

    function call(method, params = {}) {
      return new Promise((res, rej) => {
        const id = nextId++;
        const timer = setTimeout(
          () => rej(new Error(`Timeout aguardando resposta de ${method}${stderrBuf ? ` | stderr: ${stderrBuf.trim()}` : ''}`)),
          20000
        );
        pending.set(id, (msg) => {
          clearTimeout(timer);
          if (msg.error) rej(new Error(`${method} erro ${msg.error.code}: ${msg.error.message}`));
          else res(msg.result);
        });
        child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
      });
    }

    (async () => {
      try {
        const init = await call('initialize', {
          protocolVersion: '2024-11-05',
          clientInfo: { name: 'mbc-test-client', version: '1.0.0' },
          capabilities: {},
        });
        console.log(`OK   : initialize -> ${init.serverInfo.name} v${init.serverInfo.version}`);

        const toolsRes = await call('tools/list');
        if (!Array.isArray(toolsRes.tools) || toolsRes.tools.length !== 18) {
          throw new Error(`Esperava 18 tools MCP, recebeu ${toolsRes.tools?.length}`);
        }
        console.log(`OK   : tools/list -> ${toolsRes.tools.map((t) => t.name).join(', ')}`);

        const resList = await call('resources/list');
        if (!Array.isArray(resList.resources) || resList.resources.length !== 5) {
          throw new Error(`Esperava 5 resources MCP, recebeu ${resList.resources?.length}`);
        }
        console.log(`OK   : resources/list -> ${resList.resources.length} resources`);

        // Testar todas as 6 tools com dados reais
        const resumo = JSON.parse((await call('tools/call', { name: 'mbc_resumo_portal', arguments: {} })).content[0].text);
        if (!resumo.resumo?.emendas?.total_emendas) throw new Error('mbc_resumo_portal sem dados de emendas');
        console.log(`OK   : mbc_resumo_portal -> ${resumo.resumo.emendas.total_emendas} emendas / ${resumo.resumo.economia.total_termos_glossario} termos economia`);

        const busca = JSON.parse((await call('tools/call', { name: 'mbc_buscar_geral', arguments: { termo: 'Selic', limite: 5 } })).content[0].text);
        if (busca.total_encontrados < 1) throw new Error('mbc_buscar_geral("Selic") retornou 0 resultados');
        console.log(`OK   : mbc_buscar_geral("Selic") -> ${busca.total_encontrados} resultado(s)`);

        const emendas = JSON.parse((await call('tools/call', { name: 'mbc_consultar_emendas', arguments: { uf: 'SP', limite: 5 } })).content[0].text);
        if (emendas.total_registros_encontrados < 1 || !emendas.registros[0]?.proveniencia?.fonte_url) {
          throw new Error('mbc_consultar_emendas(uf=SP) sem registros ou sem proveniência');
        }
        console.log(`OK   : mbc_consultar_emendas(uf=SP) -> ${emendas.total_registros_encontrados} registro(s) com proveniência`);

        const lacunas = JSON.parse((await call('tools/call', { name: 'mbc_consultar_lacunas_transparencia', arguments: { uf: 'SP', limite: 3 } })).content[0].text);
        if (!lacunas.nota_nao_acusacao || lacunas.total_lacunas_encontradas < 1) {
          throw new Error('mbc_consultar_lacunas_transparencia falhou');
        }
        console.log(`OK   : mbc_consultar_lacunas_transparencia(uf=SP) -> ${lacunas.total_lacunas_encontradas} lacuna(s) com nota de não-acusação`);

        const eco = JSON.parse((await call('tools/call', { name: 'mbc_consultar_economia', arguments: { ano_inicio: 2020, ano_fim: 2026 } })).content[0].text);
        if (!eco.serie_anual?.length) throw new Error('mbc_consultar_economia sem série anual');
        console.log(`OK   : mbc_consultar_economia(2020..2026) -> ${eco.serie_anual.length} pontos oficiais`);

        const gloss = JSON.parse((await call('tools/call', { name: 'mbc_consultar_glossario', arguments: { termo: 'DBGG' } })).content[0].text);
        if (gloss.total_encontrados < 1) throw new Error('mbc_consultar_glossario("DBGG") sem resultados');
        console.log(`OK   : mbc_consultar_glossario("DBGG") -> ${gloss.total_encontrados} termo(s)`);

        const pauta = JSON.parse((await call('tools/call', { name: 'mbc_pauta_congresso_hoje', arguments: { limite: 5 } })).content[0].text);
        if (!Array.isArray(pauta.sessoes) || pauta.total_sessoes_retornadas < 1) {
          throw new Error('mbc_pauta_congresso_hoje retornou 0 sessões');
        }
        console.log(`OK   : mbc_pauta_congresso_hoje -> ${pauta.total_sessoes_retornadas} sessão(ões)`);

        const vots = JSON.parse((await call('tools/call', { name: 'mbc_votacoes_recentes', arguments: { apenas_merito: false, limite: 5 } })).content[0].text);
        if (vots.total_encontradas < 1 || !vots.votacoes[0]?.proveniencia?.raw_sha256) {
          throw new Error('mbc_votacoes_recentes falhou ou sem proveniência');
        }
        console.log(`OK   : mbc_votacoes_recentes -> ${vots.total_encontradas} votação(ões) com SHA-256`);

        const perfil = JSON.parse((await call('tools/call', { name: 'mbc_perfil_parlamentar_completo', arguments: { parlamentar: 'Adriana Ventura' } })).content[0].text);
        if (!perfil.encontrado || !perfil.parlamentar?.parlamentar_id) {
          throw new Error('mbc_perfil_parlamentar_completo("Adriana Ventura") falhou');
        }
        console.log(`OK   : mbc_perfil_parlamentar_completo -> ${perfil.parlamentar.nome} (${perfil.parlamentar.parlamentar_id} · ${perfil.emendas.qtd_emendas_base} emendas)`);

        const comoVotou = JSON.parse((await call('tools/call', { name: 'mbc_como_votou_parlamentar', arguments: { parlamentar: 'a', limite: 5 } })).content[0].text);
        if (!comoVotou.erro) {
          throw new Error('Esperava erro de validação para termo curto em mbc_como_votou_parlamentar');
        }
        const comoVotouReal = JSON.parse((await call('tools/call', { name: 'mbc_como_votou_parlamentar', arguments: { parlamentar: 'Carlos', limite: 5 } })).content[0].text);
        if (comoVotouReal.total_votos_encontrados < 1) {
          throw new Error('mbc_como_votou_parlamentar("Carlos") retornou 0 votos');
        }
        console.log(`OK   : mbc_como_votou_parlamentar("Carlos") -> ${comoVotouReal.total_votos_encontrados} voto(s) nominal(is)`);

        const coms = JSON.parse((await call('tools/call', { name: 'mbc_consultar_comissoes_liderancas', arguments: { limite: 5 } })).content[0].text);
        if (!coms.liderancas_mesa?.length || !coms.comissoes?.length) {
          throw new Error('mbc_consultar_comissoes_liderancas retornou vazio');
        }
        console.log(`OK   : mbc_consultar_comissoes_liderancas -> ${coms.liderancas_mesa.length} cargos de Mesa / ${coms.comissoes.length} comissões exibidas`);

        const boletins = JSON.parse((await call('tools/call', { name: 'mbc_consultar_boletins', arguments: { limite: 5 } })).content[0].text);
        if (!Array.isArray(boletins.boletins) || boletins.total_encontrados < 1) {
          throw new Error('mbc_consultar_boletins retornou 0 boletins');
        }
        console.log(`OK   : mbc_consultar_boletins -> ${boletins.total_encontrados} boletim(ns) auditado(s)`);

        const artigos = JSON.parse((await call('tools/call', { name: 'mbc_consultar_artigos', arguments: { limite: 5 } })).content[0].text);
        if (!Array.isArray(artigos.artigos) || artigos.total_encontrados < 1) {
          throw new Error('mbc_consultar_artigos retornou 0 artigos');
        }
        console.log(`OK   : mbc_consultar_artigos -> ${artigos.total_encontrados} artigo(s) diário(s)`);

        const sugs = JSON.parse((await call('tools/call', { name: 'mbc_consultar_sugs_senado', arguments: { status: 'todas', limite: 5 } })).content[0].text);
        if (!Array.isArray(sugs.sugs) || sugs.total_encontradas < 1) {
          throw new Error('mbc_consultar_sugs_senado retornou 0 SUGs');
        }
        console.log(`OK   : mbc_consultar_sugs_senado -> ${sugs.total_encontradas} SUG(s) do Senado`);

        const calcAssin = JSON.parse((await call('tools/call', { name: 'mbc_calcular_assinaturas_iniciativa_popular', arguments: { esfera: 'municipal', uf: 'SP', eleitores_municipio: 9322000 } })).content[0].text);
        if (!calcAssin.assinaturas_minimas_5_pct || calcAssin.assinaturas_minimas_5_pct < 100000) {
          throw new Error('mbc_calcular_assinaturas_iniciativa_popular retornou valor inválido');
        }
        console.log(`OK   : mbc_calcular_assinaturas_iniciativa_popular(SP) -> mínimo ${calcAssin.assinaturas_minimas_5_pct} assinaturas (5%)`);

        const e11Res = JSON.parse((await call('tools/call', { name: 'mbc_consultar_saidas_divida', arguments: { categoria: 'todas', lente: 'EMP_PURA' } })).content[0].text);
        if (e11Res.total_hipoteses_retornadas !== 9 || !e11Res.placar_pacotes_2036?.length) {
          throw new Error('mbc_consultar_saidas_divida falhou');
        }
        console.log(`OK   : mbc_consultar_saidas_divida -> ${e11Res.total_hipoteses_retornadas} hipóteses / ${e11Res.placar_pacotes_2036.length} pacotes 2036`);

        const e12Res = JSON.parse((await call('tools/call', { name: 'mbc_consultar_responsabilidades_economia', arguments: { ator: 'bcb' } })).content[0].text);
        if (!e12Res.atores?.length || e12Res.total_elos_retornados < 1) {
          throw new Error('mbc_consultar_responsabilidades_economia falhou');
        }
        console.log(`OK   : mbc_consultar_responsabilidades_economia(bcb) -> ${e12Res.atores[0].nome} / ${e12Res.total_elos_retornados} elos`);

        const envRes = JSON.parse((await call('tools/call', { name: 'mbc_consultar_meio_ambiente', arguments: { eixo: 'agua' } })).content[0].text);
        if (!envRes.resumo_kpis || envRes.total_indicadores_retornados < 1) {
          throw new Error('mbc_consultar_meio_ambiente(agua) falhou');
        }
        console.log(`OK   : mbc_consultar_meio_ambiente(agua) -> ${envRes.total_indicadores_retornados} indicador(es) / ${envRes.mitos_e_verdades.length} mito(s)`);

        const cat = await call('resources/read', { uri: 'mbc://catalog' });
        if (!cat.contents?.[0]?.text?.includes('Movimento Brasil Conhece')) {
          throw new Error('resources/read mbc://catalog falhou');
        }
        console.log('OK   : resources/read(mbc://catalog) -> JSON válido');

        if (stderrBuf.trim()) {
          console.warn('STDERR do servidor MCP:', stderrBuf.trim());
        }

        child.kill();
        console.log('\nTESTES E2E DO MCP SERVER MBC APROVADOS COM SUCESSO.');
        resolve();
      } catch (err) {
        child.kill();
        reject(err);
      }
    })();
  });
}

runMcpTests().catch((err) => {
  console.error(`FALHA NO TESTE MCP: ${err.message}`);
  process.exit(1);
});
