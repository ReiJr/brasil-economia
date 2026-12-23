#!/usr/bin/env node
/**
 * Agente 04 — Orquestrador da Produção Editorial Multimídia (MBC)
 * Centraliza e audita toda a produção de artigos (Seg, Qua e Sex às 08h00 BRT):
 *   1. Atualiza Boletins Cross-Pilar (Economia + Emendas + Congresso)
 *   2. Produz o Artigo v2.0.0 (Azure AI Foundry + Gate Editorial + Fallback determinístico)
 *   3. Renderiza Carrossel 4 Slides (1080x1350) + Infográfico Editorial (1200x675)
 *   4. Produz Vídeo Reels 9:16 (1080x1920 MP4 H.264/AAC) com Narração Neural PT-BR (Azure AI Speech) + Poster
 *   5. Valida legendas de Carrossel + Reels no Gate Social (--dry-run)
 *   6. Grava relatório auditável em escritor/dados/relatorio_producao_editorial.json
 *
 * Uso:
 *   node escritor/orquestrar_producao_editorial.mjs [--com-ia] [--forcar] [--gerar-reels] [--sem-audio] [--data=YYYY-MM-DD] [--trilha=economia]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gerarBoletins } from './gerar_boletins.mjs';
import { gerarArtigoDiario } from './gerar_artigo_diario.mjs';
import { obterDataBrasiliaIso } from './calendario_civico_br.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const RELATORIO_FILE = path.join(ROOT, 'escritor', 'dados', 'relatorio_producao_editorial.json');

function rodarCmd(cmd, args, label) {
  const res = spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: 'pipe',
    encoding: 'utf8',
    env: process.env,
  });
  if (res.stdout) process.stdout.write(res.stdout);
  if (res.stderr) process.stderr.write(res.stderr);
  if (res.status !== 0) {
    throw new Error(`Etapa "${label}" falhou (exit=${res.status})`);
  }
  return res.stdout || '';
}

function detectarPython() {
  for (const py of ['python3', 'python']) {
    const r = spawnSync(py, ['--version'], { stdio: 'pipe', encoding: 'utf8' });
    if (r.status === 0) return py;
  }
  throw new Error('Python 3 não encontrado no PATH.');
}

export async function orquestrarProducao({
  dataIso = obterDataBrasiliaIso(),
  trilhaForcada = null,
  comIa = false,
  forcar = false,
  gerarReels = true,
  semAudio = false,
  ultimosCards = 15,
  ultimosReels = 1,
} = {}) {
  const iniciadoEm = new Date().toISOString();
  const pythonExe = detectarPython();

  console.log(`\n=== Agente 04 — Produção Editorial Multimídia MBC (${dataIso}) ===`);

  // 1. Boletins cross-pilar
  const bolRes = await gerarBoletins({ comIa: false });
  console.log(`[1/5] Boletins cross-pilar atualizados: ${bolRes.boletins.length}`);

  // 2. Artigo v2.0.0
  const artRes = await gerarArtigoDiario({ dataIso, trilhaForcada, comIa, forcar });
  if (artRes.aviso) {
    console.log(`[2/5] ${artRes.aviso}`);
  } else {
    console.log(`[2/5] Artigo v2.0.0 gerado: ${artRes.gerados.map((a) => a.id).join(', ')}`);
  }

  const acervo = JSON.parse(fs.readFileSync(path.join(ROOT, 'escritor', 'dados', 'artigos_diarios.json'), 'utf8'));
  const artigoRecente = artRes.gerados?.[0] || acervo.artigos?.[0];

  // 3. Carrossel (4 slides 1080x1350) + Infográfico Editorial (1200x675)
  console.log(`[3/5] Gerando carrosséis e infográficos (últimos ${ultimosCards})...`);
  rodarCmd(pythonExe, ['escritor/social/gerar_cards_artigo.py', `--ultimos=${ultimosCards}`], 'gerar_cards_artigo');

  // 4. Vídeo Reels 9:16 com Voz Neural PT-BR
  let reelStatus = 'pulado';
  if (gerarReels && artigoRecente) {
    console.log(`[4/5] Produzindo Reels 9:16 (1080x1920) para ${artigoRecente.id}...`);
    const reelArgs = ['escritor/social/gerar_reels_artigo.py', `--ultimos=${ultimosReels}`];
    if (artRes.gerados?.[0]) {
      reelArgs.splice(1, 1, `--artigo-id=${artRes.gerados[0].id}`);
    }
    if (semAudio) reelArgs.push('--sem-audio');
    rodarCmd(pythonExe, reelArgs, 'gerar_reels_artigo');
    reelStatus = semAudio ? 'gerado_sem_audio' : 'gerado_com_narracao_ptbr';
  } else {
    console.log('[4/5] Geração de Reels ignorada por configuração.');
  }

  // 5. Dry-run do Publicador Social (valida Carrossel + Reels no Gate Editorial)
  console.log('[5/5] Validando pacote social (Facebook + Instagram Carrossel & Reels)...');
  rodarCmd(process.execPath, ['escritor/social/publicar_redes_sociais.mjs', '--dry-run'], 'validar_social');

  const relatorio = {
    agente: 'Agente 04 — Produtor Editorial Multimídia (MBC)',
    iniciado_em_utc: iniciadoEm,
    concluido_em_utc: new Date().toISOString(),
    data_edicao: dataIso,
    modo_ia: comIa,
    artigo_principal: artigoRecente
      ? {
          id: artigoRecente.id,
          data: artigoRecente.data,
          trilha: artigoRecente.trilha,
          titulo: artigoRecente.titulo,
          versao_schema: artigoRecente.versao_schema || '1.0.0',
          tem_grafico: Boolean(artigoRecente.grafico_principal),
          tem_exemplo_pratico: Boolean(artigoRecente.exemplo_pratico),
          tem_infografico_fluxo: Boolean(artigoRecente.infografico_fluxo),
          tem_roteiro_reels: Boolean(artigoRecente.roteiro_reels),
        }
      : null,
    reel_status: reelStatus,
    total_artigos_acervo: (acervo.artigos || []).length,
  };

  fs.writeFileSync(RELATORIO_FILE, JSON.stringify(relatorio, null, 2), 'utf8');
  console.log(`=== Agente 04 concluído com sucesso! Relatório salvo em ${path.relative(ROOT, RELATORIO_FILE)} ===\n`);
  return relatorio;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const comIa = args.includes('--com-ia');
  const forcar = args.includes('--forcar');
  const semAudio = args.includes('--sem-audio');
  const semReels = args.includes('--sem-reels');
  const dataArg = args.find((a) => a.startsWith('--data='));
  const trilhaArg = args.find((a) => a.startsWith('--trilha='));
  const dataIso = dataArg ? dataArg.split('=')[1] : obterDataBrasiliaIso();
  const trilhaForcada = trilhaArg ? trilhaArg.split('=')[1] : null;

  orquestrarProducao({
    dataIso,
    trilhaForcada,
    comIa,
    forcar,
    gerarReels: !semReels,
    semAudio,
  }).catch((err) => {
    console.error(`ERRO no Agente 04: ${err.message}`);
    process.exit(1);
  });
}
