import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  agoraIso,
  formatarDataCompacta,
  formatarDataIso,
  garantirDir,
} from './util.mjs';
import { coletarCamara } from './camara_api.mjs';
import { coletarSenado } from './senado_api.mjs';

function parseArgs(argv) {
  const opts = {
    dias: 45,
    casa: 'todas',
    dataRef: null,
  };
  for (const arg of argv) {
    if (arg.startsWith('--dias=')) opts.dias = Math.max(7, Math.min(Number(arg.split('=')[1]) || 45, 180));
    else if (arg.startsWith('--casa=')) opts.casa = arg.split('=')[1].toLowerCase();
    else if (arg.startsWith('--data=')) opts.dataRef = arg.split('=')[1];
  }
  return opts;
}

async function detectarDataServidor() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const resp = await fetch('https://dadosabertos.camara.leg.br/api/v2/referencias/situacoesEvento', {
      method: 'HEAD',
      signal: controller.signal,
    });
    clearTimeout(timer);
    const dateHdr = resp.headers.get('date');
    if (dateHdr) {
      const parsed = new Date(dateHdr);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
  } catch {
    // Fallback para relógio local
  }
  return new Date();
}

export async function coletarDiaLegislativo({
  dias = 45,
  casa = 'todas',
  dataRef = null,
  dirRaw = path.resolve('legislativo/dados/raw'),
  dirColetas = path.resolve('legislativo/dados/coletas'),
} = {}) {
  const hoje = dataRef ? new Date(`${dataRef}T12:00:00Z`) : await detectarDataServidor();
  const inicio = new Date(hoje.getTime() - dias * 86400 * 1000);
  const fimPauta = new Date(hoje.getTime() + 7 * 86400 * 1000);

  const dataInicio = formatarDataIso(inicio);
  const dataFim = formatarDataIso(hoje);
  const dataFimPauta = formatarDataIso(fimPauta);
  const dataFimCompacta = formatarDataCompacta(hoje);
  const subpastaRaw = `coleta_${dataFim}`;

  garantirDir(dirRaw);
  garantirDir(dirColetas);

  console.log(`\n==================================================================`);
  console.log(`=== Agente 1 Legislativo: Janela ${dataInicio} a ${dataFim} (Pauta até ${dataFimPauta}) ===`);
  console.log(`==================================================================`);

  let resCamara = null;
  let resSenado = null;

  if (casa === 'todas' || casa === 'camara') {
    console.log('  [1/2] Consultando API Dados Abertos da Câmara dos Deputados (v2)...');
    resCamara = await coletarCamara({
      dataInicio,
      dataFim,
      dataFimPauta,
      dirRaw,
      subpastaRaw,
    });
    console.log(
      `        Câmara: ${resCamara.parlamentares.length} deputados | ${resCamara.sessoes.length} sessões | ${resCamara.pauta_itens.length} itens pauta | ${resCamara.votacoes.length} votações | ${resCamara.votos.length} votos nominais | ${resCamara.proposicoes.length} proposições`
    );
  }

  if (casa === 'todas' || casa === 'senado') {
    console.log('  [2/2] Consultando API Dados Abertos do Senado Federal...');
    resSenado = await coletarSenado({
      dataInicio,
      dataFim,
      dataFimCompacta,
      dirRaw,
      subpastaRaw,
    });
    console.log(
      `        Senado: ${resSenado.parlamentares.length} senadores | ${resSenado.sessoes.length} sessões | ${resSenado.pauta_itens.length} itens pauta | ${resSenado.votacoes.length} votações | ${resSenado.votos.length} votos nominais | ${resSenado.proposicoes.length} matérias`
    );
  }

  const combinado = {
    meta: {
      coletado_em: agoraIso(),
      janela_inicio: dataInicio,
      janela_fim: dataFim,
      pauta_ate: dataFimPauta,
      casa,
    },
    parlamentares: [...(resCamara?.parlamentares || []), ...(resSenado?.parlamentares || [])],
    sessoes_plenarias: [...(resCamara?.sessoes || []), ...(resSenado?.sessoes || [])],
    proposicoes: [...(resCamara?.proposicoes || []), ...(resSenado?.proposicoes || [])],
    pauta_itens: [...(resCamara?.pauta_itens || []), ...(resSenado?.pauta_itens || [])],
    votacoes: [...(resCamara?.votacoes || []), ...(resSenado?.votacoes || [])],
    votos_parlamentares: [...(resCamara?.votos || []), ...(resSenado?.votos || [])],
    orientacoes_bancada: [...(resCamara?.orientacoes || []), ...(resSenado?.orientacoes || [])],
    auditoria_buscas: [...(resCamara?.auditoria || []), ...(resSenado?.auditoria || [])],
  };

  const outPath = path.join(dirColetas, 'congresso_atual.json');
  fs.writeFileSync(outPath, JSON.stringify(combinado, null, 2), 'utf8');
  console.log(`\nLote legislativo gravado em: ${outPath}`);

  return {
    caminho: outPath,
    totais: {
      parlamentares: combinado.parlamentares.length,
      sessoes: combinado.sessoes_plenarias.length,
      proposicoes: combinado.proposicoes.length,
      pauta_itens: combinado.pauta_itens.length,
      votacoes: combinado.votacoes.length,
      votos_nominais: combinado.votos_parlamentares.length,
      orientacoes: combinado.orientacoes_bancada.length,
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const opts = parseArgs(process.argv.slice(2));
  coletarDiaLegislativo(opts).catch((err) => {
    console.error(`ERRO na coleta legislativa: ${err.message}`);
    process.exit(1);
  });
}
