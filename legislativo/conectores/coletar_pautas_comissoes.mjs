#!/usr/bin/env node
/**
 * Coletor de PLs e Itens de Pauta das Reuniões das Comissões Permanentes (2026)
 * Câmara dos Deputados (/eventos/{id}/pauta) + Senado Federal (/comissao/reuniao/{cod})
 *
 * Gera: legislativo/dados/coletas/comissoes_pautas_2026.json
 * Zero dependências externas · 100% fontes oficiais com proveniência SHA-256.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { agoraIso, comoArray, fetchJsonComRetry } from './util.mjs';

const CAMARA_BASE = 'https://dadosabertos.camara.leg.br/api/v2';
const SENADO_BASE = 'https://legis.senado.leg.br/dadosabertos';

function sha256Text(txt) {
  return crypto.createHash('sha256').update(txt).digest('hex');
}

function limparTexto(s, max = 420) {
  const clean = String(s || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

async function mapLotes(lista, tamanho, fn) {
  const out = [];
  for (let i = 0; i < lista.length; i += tamanho) {
    const res = await Promise.all(lista.slice(i, i + tamanho).map(fn));
    out.push(...res);
  }
  return out;
}

function classificarPrioridadeItem(sigla = '') {
  const s = String(sigla || '').toUpperCase().trim();
  if (['PEC', 'PLP', 'PL', 'MPV', 'PDL', 'PRS', 'PRC', 'SUG', 'PLC', 'PLS'].includes(s)) return 1;
  if (['REQ', 'RIC', 'INC', 'MSC', 'OFS', 'OF'].includes(s)) return 3;
  return 2;
}

export async function coletarPautasComissoes({
  coletaComissoesPath = path.resolve('legislativo/dados/coletas/comissoes_liderancas_2026.json'),
  outPath = path.resolve('legislativo/dados/coletas/comissoes_pautas_2026.json'),
  maxReunioesPorComissao = 4,
} = {}) {
  const base = JSON.parse(fs.readFileSync(coletaComissoesPath, 'utf8'));
  const comissoes = base.comissoes || [];
  const atividades = base.comissoes_atividades_2026 || [];

  // Mapear códigos de reuniões recentes por comissão
  const eventosPorCom = new Map();
  for (const a of atividades) {
    const cid = a.comissao_id;
    if (!eventosPorCom.has(cid)) eventosPorCom.set(cid, new Map());
    const mapEv = eventosPorCom.get(cid);
    const u = String(a.url_oficial || '');

    if (a.casa === 'camara') {
      const m = u.match(/evento-legislativo\/(\d+)/);
      if (m) {
        mapEv.set(m[1], {
          codigo: m[1],
          data_dia: a.data_dia || '2026-01-01',
          titulo: a.titulo || 'Reunião Deliberativa',
          url_reuniao: `https://www.camara.leg.br/evento-legislativo/${m[1]}`,
        });
      }
    } else if (a.casa === 'senado') {
      const m = u.match(/reuniao=(\d+)/);
      if (m) {
        mapEv.set(m[1], {
          codigo: m[1],
          data_dia: a.data_dia || '2026-01-01',
          titulo: a.titulo || 'Reunião de Comissão',
          url_reuniao: `https://legis.senado.leg.br/comissoes/reuniao?reuniao=${m[1]}`,
        });
      }
    }
  }

  console.log(`\n=== Coletando PLs e Pautas das Reuniões (2026) de ${comissoes.length} Comissões ===`);
  const resultadoPorComissao = {};
  let totalReunioesColetadas = 0;
  let totalItensColetados = 0;
  let totalProjetosLei = 0;

  await mapLotes(comissoes, 5, async (com) => {
    const mapEv = eventosPorCom.get(com.comissao_id) || new Map();
    const candidatas = [...mapEv.values()]
      .sort((a, b) => String(b.data_dia).localeCompare(String(a.data_dia)))
      .slice(0, maxReunioesPorComissao + 2);

    const reunioesComItens = [];

    if (com.casa === 'camara') {
      for (const ev of candidatas) {
        if (reunioesComItens.length >= maxReunioesPorComissao) break;
        const urlApi = `${CAMARA_BASE}/eventos/${ev.codigo}/pauta`;
        try {
          const j = await fetchJsonComRetry(urlApi, { timeoutMs: 18000, tentativas: 2 });
          const rawDados = comoArray(j?.dados);
          if (rawDados.length === 0) continue;
          const itens = rawDados
            .map((it) => {
              const p = it.proposicao_ || {};
              const sigla = String(p.siglaTipo || '').toUpperCase().trim() || String(it.titulo || '').split(/\s+/)[0] || '';
              const ident = p.siglaTipo && p.numero && p.ano
                ? `${p.siglaTipo} ${p.numero}/${p.ano}`
                : String(it.titulo || '').trim();
              if (!ident) return null;
              const rel = it.relator || null;
              const relatorTxt = rel?.nome
                ? `${rel.nome}${rel.siglaPartido ? ` (${rel.siglaPartido}${rel.siglaUf ? `-${rel.siglaUf}` : ''})` : ''}`
                : null;
              const idProp = p.id ? String(p.id) : '';
              return {
                ordem: Number(it.ordem || 0),
                identificacao: ident,
                sigla_tipo: sigla,
                eh_materia_principal: classificarPrioridadeItem(sigla) <= 2,
                regime: limparTexto(it.regime || it.topico || '', 90) || null,
                terminativo: /conclusiv/i.test(`${it.regime || ''} ${it.topico || ''}`),
                ementa: limparTexto(p.ementa || '', 420) || null,
                relator: relatorTxt,
                autoria: null,
                resultado: limparTexto(it.situacaoItem || '', 260) || null,
                url_proposicao: idProp
                  ? `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${idProp}`
                  : ev.url_reuniao,
              };
            })
            .filter(Boolean);

          if (itens.length > 0) {
            reunioesComItens.push({
              codigo_reuniao: ev.codigo,
              data_dia: ev.data_dia,
              titulo: ev.titulo,
              url_reuniao: ev.url_reuniao,
              fonte_sistema: 'CAMARA_DADOS_ABERTOS',
              fonte_url: urlApi,
              raw_sha256: sha256Text(JSON.stringify(j)),
              itens,
            });
            totalReunioesColetadas += 1;
            totalItensColetados += itens.length;
            totalProjetosLei += itens.filter((x) => x.eh_materia_principal).length;
          }
        } catch {
          // segue para próxima reunião
        }
      }
    } else if (com.casa === 'senado') {
      for (const ev of candidatas) {
        if (reunioesComItens.length >= maxReunioesPorComissao) break;
        const urlApi = `${SENADO_BASE}/comissao/reuniao/${ev.codigo}`;
        try {
          const j = await fetchJsonComRetry(urlApi, { timeoutMs: 18000, tentativas: 2 });
          const rObj = j?.DetalheReuniao?.reuniao;
          if (!rObj) continue;
          const partes = comoArray(rObj.partes);
          const itensBrutos = partes.flatMap((pt) => comoArray(pt?.itens));
          if (itensBrutos.length === 0) continue;

          const itens = itensBrutos
            .map((it) => {
              const doma = it.doma || {};
              const ident = String(doma.identificacao || it.nome || '').trim();
              if (!ident) return null;
              const sigla = String(doma.sigla || ident.split(/\s+/)[0] || '').toUpperCase().trim();
              const relArr = comoArray(doma.relatorias);
              const relParl = relArr[0]?.relator?.parlamentar || null;
              const relatorTxt = relParl?.nomeComCargo
                ? `${relParl.nomeComCargo}${relParl.siglaPartido ? ` (${relParl.siglaPartido}${relParl.ufPartido ? `-${relParl.ufPartido}` : ''})` : ''}`
                : null;
              const codMat = doma.codigoMateria ? String(doma.codigoMateria).trim() : '';
              return {
                ordem: Number(it.ordem || 0),
                identificacao: ident,
                sigla_tipo: sigla,
                eh_materia_principal: classificarPrioridadeItem(sigla) <= 2,
                regime: String(it.isTerminativo) === 'true' ? 'Apreciação terminativa' : (it.categoria || null),
                terminativo: String(it.isTerminativo) === 'true',
                ementa: limparTexto(doma.ementa || '', 420) || null,
                explicacao_cidada: limparTexto(doma.explicacaoEmenta || '', 360) || null,
                relator: relatorTxt,
                autoria: limparTexto(doma.autoria || it.autorItemPauta?.nomeAutoria || '', 140) || null,
                relatorio: limparTexto(it.relatorio || '', 220) || null,
                resultado: limparTexto(it.descricaoResultado || it.resultado?.texto || it.resultado?.descricao || '', 280) || null,
                url_proposicao: codMat
                  ? `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codMat}`
                  : ev.url_reuniao,
              };
            })
            .filter(Boolean);

          if (itens.length > 0) {
            reunioesComItens.push({
              codigo_reuniao: ev.codigo,
              data_dia: String(rObj.dataInicio || ev.data_dia || '2026-01-01').slice(0, 10),
              titulo: rObj.titulo || ev.titulo || `Reunião da ${com.sigla}`,
              url_reuniao: `https://legis.senado.leg.br/comissoes/reuniao?reuniao=${ev.codigo}`,
              fonte_sistema: 'SENADO_DADOS_ABERTOS',
              fonte_url: urlApi,
              raw_sha256: sha256Text(JSON.stringify(j)),
              itens,
            });
            totalReunioesColetadas += 1;
            totalItensColetados += itens.length;
            totalProjetosLei += itens.filter((x) => x.eh_materia_principal).length;
          }
        } catch {
          // segue para próxima reunião
        }
      }
    }

    resultadoPorComissao[com.comissao_id] = {
      comissao_id: com.comissao_id,
      casa: com.casa,
      sigla: com.sigla,
      total_reunioes_pauta: reunioesComItens.length,
      total_itens_pauta: reunioesComItens.reduce((acc, r) => acc + r.itens.length, 0),
      total_materias_principais: reunioesComItens.reduce(
        (acc, r) => acc + r.itens.filter((i) => i.eh_materia_principal).length,
        0
      ),
      reunioes: reunioesComItens,
    };
  });

  const payload = {
    meta: {
      coletado_em: agoraIso(),
      ano: 2026,
      total_comissoes_mapeadas: Object.keys(resultadoPorComissao).length,
      total_reunioes_coletadas: totalReunioesColetadas,
      total_itens_pauta: totalItensColetados,
      total_materias_principais: totalProjetosLei,
    },
    por_comissao: resultadoPorComissao,
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
  console.log('=== Coleta de Pautas & PLs de Comissões Concluída ===');
  console.log(JSON.stringify(payload.meta, null, 2));
  return payload;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  coletarPautasComissoes().catch((err) => {
    console.error(`ERRO: ${err.message}`);
    process.exit(1);
  });
}
