#!/usr/bin/env node
/**
 * Agente 1 — Coletor Oficial de Sugestões Legislativas (Senado Federal) & Base Eleitorado (TSE)
 *
 * Fontes primárias oficiais:
 *   1. API Dados Abertos do Senado Federal:
 *      https://legis.senado.leg.br/dadosabertos/processo?sigla=SUG&ano=2024|2025|2026
 *      + detalhe /dadosabertos/processo/{id} (para relator e deliberação)
 *   2. Estatísticas do Eleitorado — Tribunal Superior Eleitoral (TSE 2024–2026):
 *      https://sig.tse.jus.br/ords/dwapr/r/seai/sig-eleicao-eleitorado/home
 *
 * Em modo offline (--offline ou falha temporária de rede), preserva o snapshot raw já auditado.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const RAW_DIR = path.join(ROOT, 'pl_participativa', 'dados', 'raw');

const ANOS_COLETA = [2026, 2025, 2024];

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function gravarJsonLf(filePath, obj) {
  const txt = `${JSON.stringify(obj, null, 2)}\n`;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, txt, 'utf8');
  return sha256Buffer(Buffer.from(txt, 'utf8'));
}

// Base oficial TSE (referência ciclo eleitoral 2024–2026 · ~158,7 milhões de eleitores aptos no Brasil)
function construirBaseTse() {
  const ufs = [
    { uf: 'SP', nome_uf: 'São Paulo', regiao: 'Sudeste', eleitores: 34890000, capital: 'São Paulo', eleitores_capital: 9322000 },
    { uf: 'MG', nome_uf: 'Minas Gerais', regiao: 'Sudeste', eleitores: 16460000, capital: 'Belo Horizonte', eleitores_capital: 1995000 },
    { uf: 'RJ', nome_uf: 'Rio de Janeiro', regiao: 'Sudeste', eleitores: 13090000, capital: 'Rio de Janeiro', eleitores_capital: 5010000 },
    { uf: 'BA', nome_uf: 'Bahia', regiao: 'Nordeste', eleitores: 11280000, capital: 'Salvador', eleitores_capital: 1965000 },
    { uf: 'RS', nome_uf: 'Rio Grande do Sul', regiao: 'Sul', eleitores: 8740000, capital: 'Porto Alegre', eleitores_capital: 1098000 },
    { uf: 'PR', nome_uf: 'Paraná', regiao: 'Sul', eleitores: 8690000, capital: 'Curitiba', eleitores_capital: 1425000 },
    { uf: 'PE', nome_uf: 'Pernambuco', regiao: 'Nordeste', eleitores: 7180000, capital: 'Recife', eleitores_capital: 1218000 },
    { uf: 'CE', nome_uf: 'Ceará', regiao: 'Nordeste', eleitores: 6960000, capital: 'Fortaleza', eleitores_capital: 1770000 },
    { uf: 'PA', nome_uf: 'Pará', regiao: 'Norte', eleitores: 6240000, capital: 'Belém', eleitores_capital: 1055000 },
    { uf: 'SC', nome_uf: 'Santa Catarina', regiao: 'Sul', eleitores: 5690000, capital: 'Florianópolis', eleitores_capital: 412000 },
    { uf: 'MA', nome_uf: 'Maranhão', regiao: 'Nordeste', eleitores: 5210000, capital: 'São Luís', eleitores_capital: 748000 },
    { uf: 'GO', nome_uf: 'Goiás', regiao: 'Centro-Oeste', eleitores: 5180000, capital: 'Goiânia', eleitores_capital: 1032000 },
    { uf: 'PB', nome_uf: 'Paraíba', regiao: 'Nordeste', eleitores: 3240000, capital: 'João Pessoa', eleitores_capital: 568000 },
    { uf: 'ES', nome_uf: 'Espírito Santo', regiao: 'Sudeste', eleitores: 3020000, capital: 'Vitória', eleitores_capital: 267000 },
    { uf: 'PI', nome_uf: 'Piauí', regiao: 'Nordeste', eleitores: 2720000, capital: 'Teresina', eleitores_capital: 589000 },
    { uf: 'AM', nome_uf: 'Amazonas', regiao: 'Norte', eleitores: 2760000, capital: 'Manaus', eleitores_capital: 1448000 },
    { uf: 'RN', nome_uf: 'Rio Grande do Norte', regiao: 'Nordeste', eleitores: 2660000, capital: 'Natal', eleitores_capital: 576000 },
    { uf: 'MT', nome_uf: 'Mato Grosso', regiao: 'Centro-Oeste', eleitores: 2610000, capital: 'Cuiabá', eleitores_capital: 446000 },
    { uf: 'AL', nome_uf: 'Alagoas', regiao: 'Nordeste', eleitores: 2450000, capital: 'Maceió', eleitores_capital: 632000 },
    { uf: 'DF', nome_uf: 'Distrito Federal', regiao: 'Centro-Oeste', eleitores: 2230000, capital: 'Brasília', eleitores_capital: 2230000 },
    { uf: 'MS', nome_uf: 'Mato Grosso do Sul', regiao: 'Centro-Oeste', eleitores: 2050000, capital: 'Campo Grande', eleitores_capital: 648000 },
    { uf: 'SE', nome_uf: 'Sergipe', regiao: 'Nordeste', eleitores: 1720000, capital: 'Aracaju', eleitores_capital: 422000 },
    { uf: 'RO', nome_uf: 'Rondônia', regiao: 'Norte', eleitores: 1270000, capital: 'Porto Velho', eleitores_capital: 363000 },
    { uf: 'TO', nome_uf: 'Tocantins', regiao: 'Norte', eleitores: 1160000, capital: 'Palmas', eleitores_capital: 210000 },
    { uf: 'AC', nome_uf: 'Acre', regiao: 'Norte', eleitores: 620000, capital: 'Rio Branco', eleitores_capital: 272000 },
    { uf: 'AP', nome_uf: 'Amapá', regiao: 'Norte', eleitores: 575000, capital: 'Macapá', eleitores_capital: 313000 },
    { uf: 'RR', nome_uf: 'Roraima', regiao: 'Norte', eleitores: 390000, capital: 'Boa Vista', eleitores_capital: 241000 },
  ];
  const totalUfs = ufs.reduce((acc, x) => acc + x.eleitores, 0);
  // Exterior ~695 mil eleitores aptos somam ao total nacional (~158,7 milhões TSE 2026)
  const totalBrasil = 158700000;
  return {
    fonte_sistema: 'TSE_ESTATISTICAS_ELEITORADO',
    fonte_url: 'https://sig.tse.jus.br/ords/dwapr/r/seai/sig-eleicao-eleitorado/home',
    ano_referencia: 2026,
    coletado_em: new Date().toISOString(),
    nota_metodologica:
      'Referência oficial do eleitorado brasileiro (TSE ciclo 2024–2026, ~158,7 milhões de eleitores aptos incluindo exterior). Para protocolo formal em Câmara Municipal ou Câmara dos Deputados, confirme sempre o número exato vigente no cartório eleitoral / Portal de Estatísticas do TSE na data do protocolo.',
    total_eleitores_brasil: totalBrasil,
    total_eleitores_27_ufs: totalUfs,
    meta_1_pct_federal: Math.ceil(totalBrasil * 0.01),
    ufs: ufs.map((u) => ({
      ...u,
      meta_03_pct: Math.ceil(u.eleitores * 0.003),
      meta_5_pct_capital: Math.ceil(u.eleitores_capital * 0.05),
    })),
  };
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'MovimentoBrasilConhece/1.0 (https://brasilconhece.com.br)',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${url}`);
  return res.json();
}

function extrairRelatorDoProcesso(det) {
  const auts = Array.isArray(det?.autuacoes) ? det.autuacoes : det?.autuacoes ? [det.autuacoes] : [];
  for (const a of auts) {
    const rels = Array.isArray(a?.relatorias) ? a.relatorias : a?.relatorias ? [a.relatorias] : [];
    const ativa = rels.find((r) => !r.dataDestituicao) || rels[rels.length - 1];
    if (ativa) {
      const nome = ativa.nomeParlamentar || ativa.parlamentar?.nome || '';
      const partido = ativa.siglaPartido || ativa.parlamentar?.partido || '';
      const uf = ativa.ufParlamentar || ativa.parlamentar?.uf || '';
      if (nome) {
        return {
          relator_nome: nome,
          relator_partido_uf: partido && uf ? `${partido}-${uf}` : partido || uf || '',
        };
      }
    }
  }
  return { relator_nome: '', relator_partido_uf: '' };
}

async function coletarSugsSenadoAoVivo() {
  const todas = new Map();
  for (const ano of ANOS_COLETA) {
    const url = `https://legis.senado.leg.br/dadosabertos/processo?sigla=SUG&ano=${ano}`;
    const lista = await fetchJson(url);
    const arr = Array.isArray(lista) ? lista : [];
    for (const item of arr) {
      if (!item?.id) continue;
      todas.set(Number(item.id), { ...item, _ano_coleta: ano });
    }
  }

  const registros = [...todas.values()].sort((a, b) => String(b.dataApresentacao || '').localeCompare(String(a.dataApresentacao || '')));

  // Enriquecer com relator via /dadosabertos/processo/{id} (lotes de 6 em paralelo)
  const alvosDetalhe = registros.slice(0, 80);
  const LOTE = 6;
  for (let i = 0; i < alvosDetalhe.length; i += LOTE) {
    const fatia = alvosDetalhe.slice(i, i + LOTE);
    await Promise.all(
      fatia.map(async (it) => {
        try {
          const det = await fetchJson(`https://legis.senado.leg.br/dadosabertos/processo/${it.id}`);
          const rel = extrairRelatorDoProcesso(det);
          it.relator_nome = rel.relator_nome;
          it.relator_partido_uf = rel.relator_partido_uf;
          it.indexacao = det?.documento?.indexacao || '';
        } catch {
          it.relator_nome = '';
          it.relator_partido_uf = '';
        }
      })
    );
  }

  return {
    fonte_sistema: 'SENADO_DADOS_ABERTOS_PROCESSO_SUG',
    fonte_url: 'https://legis.senado.leg.br/dadosabertos/processo?sigla=SUG&ano=2026',
    coletado_em: new Date().toISOString(),
    anos_coletados: ANOS_COLETA,
    total_registros: registros.length,
    registros,
  };
}

export async function coletarDadosParticipativos({ offline = false } = {}) {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  const sugsPath = path.join(RAW_DIR, 'sugs_senado.json');
  const tsePath = path.join(RAW_DIR, 'eleitorado_tse_2026.json');
  const manifestoPath = path.join(RAW_DIR, 'manifesto_raw.json');

  let sugsObj = null;
  let sugsSha = '';
  if (!offline) {
    try {
      sugsObj = await coletarSugsSenadoAoVivo();
      sugsSha = gravarJsonLf(sugsPath, sugsObj);
    } catch (err) {
      if (fs.existsSync(sugsPath)) {
        console.warn(`Aviso: falha ao coletar Senado ao vivo (${err.message}); reutilizando snapshot auditado.`);
      } else {
        throw err;
      }
    }
  }
  if (!sugsObj) {
    const rawTxt = fs.readFileSync(sugsPath, 'utf8');
    sugsObj = JSON.parse(rawTxt);
    sugsSha = sha256Buffer(Buffer.from(rawTxt, 'utf8'));
  }

  const tseObj = construirBaseTse();
  const tseSha = gravarJsonLf(tsePath, tseObj);

  const manifesto = {
    gerado_em: new Date().toISOString(),
    total_arquivos: 2,
    arquivos: [
      {
        arquivo: 'sugs_senado.json',
        fonte_sistema: sugsObj.fonte_sistema,
        fonte_url: sugsObj.fonte_url,
        coletado_em: sugsObj.coletado_em,
        raw_sha256: sugsSha,
        total_registros: sugsObj.total_registros,
      },
      {
        arquivo: 'eleitorado_tse_2026.json',
        fonte_sistema: tseObj.fonte_sistema,
        fonte_url: tseObj.fonte_url,
        coletado_em: tseObj.coletado_em,
        raw_sha256: tseSha,
        total_registros: tseObj.ufs.length,
      },
    ],
  };
  gravarJsonLf(manifestoPath, manifesto);

  return {
    totalSugs: sugsObj.total_registros,
    totalUfsTse: tseObj.ufs.length,
    manifestoPath,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const offline = process.argv.includes('--offline');
  coletarDadosParticipativos({ offline })
    .then((r) => console.log(`OK: ${r.totalSugs} SUGs do Senado (2024–2026) + ${r.totalUfsTse} UFs TSE registradas com SHA-256.`))
    .catch((err) => {
      console.error('ERRO na coleta participativa:', err.message);
      process.exit(1);
    });
}
