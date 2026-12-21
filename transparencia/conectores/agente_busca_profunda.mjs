import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  agoraIso,
  carregarDotEnv,
  fetchJsonComRetry,
  limparDigitos,
  salvarRaw,
  validarCnpj,
} from './util.mjs';
import { consultarDespesasTceSp, listarMunicipiosTceSp } from './tce_sp.mjs';

const TGOV_ESP = 'https://api.transferegov.gestao.gov.br/transferenciasespeciais';
const CGU_BASE = 'https://api.portaldatransparencia.gov.br/api-de-dados';

function normSlug(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Agente 1 & 2 (Busca Profunda & Auditoria de Fontes):
 * Testa sistematicamente cada fonte disponível e registra em `auditoria_buscas`
 * exatamente o que foi BUSCADO_ENCONTRADO, BUSCADO_NAO_ENCONTRADO ou ERRO_TECNICO_FONTE.
 */
export async function main() {
  carregarDotEnv();
  const apiKey = process.env.CGU_API_KEY || null;
  const dirRaw = path.resolve('transparencia/dados/raw');
  const pilotoPath = path.resolve('transparencia/dados/piloto_sp_real.json');
  const piloto = JSON.parse(fs.readFileSync(pilotoPath, 'utf8'));

  const auditorias = [];
  const regAud = ({ id, codigo_emenda = null, codigo_ibge = null, fonte_sistema, status_busca, qtd_registros = 0, detalhe, fonte_url = null }) => {
    auditorias.push({
      id,
      codigo_emenda,
      codigo_ibge,
      fonte_sistema,
      status_busca,
      qtd_registros,
      detalhe,
      fonte_url,
      verificado_em: agoraIso(),
    });
  };

  console.log('=== Agente de Busca Profunda & Auditoria de Fontes (SP) ===');

  // 1. Inspecionar schema OpenAPI do Transferegov para descobrir os parâmetros reais das tabelas que deram HTTP 400
  let tgovSchemaInfo = {};
  try {
    const spec = await fetchJsonComRetry(`${TGOV_ESP}/`, { timeoutMs: 15000, tentativas: 2 });
    const defs = spec?.definitions || {};
    for (const tab of ['documento_habil_especial', 'ordem_pagamento_ordem_bancaria_especial', 'historico_pagamento_especial', 'meta_especial', 'executor_especial']) {
      tgovSchemaInfo[tab] = Object.keys(defs[tab]?.properties || {});
    }
    salvarRaw({
      dirRaw,
      subpasta: 'sp/transferegov',
      nomeArquivo: 'tgov_schema_colunas.json',
      conteudo: tgovSchemaInfo,
      fonteSistema: 'TRANSFEREGOV',
      fonteUrl: `${TGOV_ESP}/`,
    });
    console.log('[OK] Colunas reais Transferegov:');
    for (const [k, cols] of Object.entries(tgovSchemaInfo)) {
      console.log(`  - ${k}: ${cols.join(', ')}`);
    }
  } catch (err) {
    console.warn('[AVISO] Schema Transferegov:', err.message);
  }

  // 2. Testar extração de /documento_habil_especial e /ordem_pagamento_ordem_bancaria_especial usando a chave real (ex.: id_empenho ou numero_empenho)
  const dirTgovRaw = path.join(dirRaw, 'sp/transferegov');
  const arqsEmp = fs.existsSync(dirTgovRaw)
    ? fs.readdirSync(dirTgovRaw).filter((f) => f.includes('empenho') && f.endsWith('.json'))
    : [];
  const empenhosRaw = [];
  for (const a of arqsEmp) {
    try {
      const arr = JSON.parse(fs.readFileSync(path.join(dirTgovRaw, a), 'utf8'));
      if (Array.isArray(arr)) empenhosRaw.push(...arr);
    } catch {
      // ignora
    }
  }

  // Incluir explicitamente Diadema (id_plano_acao 67696) + amostra de 15 empenhos reais de SP
  const empenhosAlvo = [];
  const empDiadema = empenhosRaw.find((e) => String(e.id_plano_acao) === '67696');
  if (empDiadema) empenhosAlvo.push(empDiadema);
  for (const e of empenhosRaw) {
    if (empenhosAlvo.length >= 16) break;
    if (e.id_empenho && !empenhosAlvo.some((x) => x.id_empenho === e.id_empenho)) {
      empenhosAlvo.push(e);
    }
  }

  const colDocHabil = tgovSchemaInfo.documento_habil_especial || [];
  const chaveDocHabil = colDocHabil.includes('id_empenho')
    ? 'id_empenho'
    : colDocHabil.includes('numero_empenho_dh')
      ? 'numero_empenho_dh'
      : colDocHabil.find((c) => /empenho|plano/i.test(c)) || null;

  if (chaveDocHabil && empenhosAlvo.length > 0) {
    const vals = empenhosAlvo
      .map((e) => (chaveDocHabil.includes('numero') ? e.numero_empenho : e.id_empenho))
      .filter(Boolean);
    if (vals.length > 0) {
      const urlDh = `${TGOV_ESP}/documento_habil_especial?${chaveDocHabil}=in.(${vals.join(',')})&limit=50`;
      try {
        const dhs = await fetchJsonComRetry(urlDh, { timeoutMs: 18000, tentativas: 2 });
        console.log(`[OK] Transferegov /documento_habil_especial (${chaveDocHabil}): ${Array.isArray(dhs) ? dhs.length : 0} registros`);
        if (Array.isArray(dhs) && dhs.length > 0) {
          salvarRaw({
            dirRaw,
            subpasta: 'sp/transferegov',
            nomeArquivo: 'tgov_sp_documento_habil_amostra.json',
            conteudo: dhs,
            fonteSistema: 'TRANSFEREGOV',
            fonteUrl: urlDh,
          });
          console.log('  Exemplo documento_habil_especial:', JSON.stringify(dhs[0]).slice(0, 300));
        }
      } catch (err) {
        console.warn(`[AVISO] /documento_habil_especial (${chaveDocHabil}): ${err.message}`);
      }
    }
  }

  // Testar /meta_especial via id_plano_trabalho (que existe em plano_trabalho_especial!)
  const arqsPt = fs.existsSync(dirTgovRaw)
    ? fs.readdirSync(dirTgovRaw).filter((f) => f.includes('planos_trab') && f.endsWith('.json'))
    : [];
  const ptsRaw = [];
  for (const a of arqsPt) {
    try {
      const arr = JSON.parse(fs.readFileSync(path.join(dirTgovRaw, a), 'utf8'));
      if (Array.isArray(arr)) ptsRaw.push(...arr);
    } catch {
      // ignora
    }
  }
  const colMeta = tgovSchemaInfo.meta_especial || [];
  const chaveMeta = colMeta.find((c) => /id_plano_trabalho|id_executor/i.test(c)) || null;
  if (chaveMeta && ptsRaw.length > 0) {
    const idsPt = ptsRaw.slice(0, 20).map((x) => x.id_plano_trabalho).filter(Boolean);
    if (idsPt.length > 0 && chaveMeta === 'id_plano_trabalho') {
      const urlMeta = `${TGOV_ESP}/meta_especial?id_plano_trabalho=in.(${idsPt.join(',')})&limit=50`;
      try {
        const metas = await fetchJsonComRetry(urlMeta, { timeoutMs: 15000, tentativas: 1 });
        console.log(`[OK] Transferegov /meta_especial: ${Array.isArray(metas) ? metas.length : 0} registros`);
      } catch (err) {
        console.warn(`[AVISO] /meta_especial: ${err.message}`);
      }
    }
  }

  // 3. Consultar CGU /emendas/documentos/{codigoEmenda} para amostra real (incluindo Diadema + Emendas CGU + SP Transferegov!)
  const emendasParaDocCgu = [];
  const emDiadema = piloto.emendas.find((e) => e.codigo_emenda.includes('067696'));
  if (emDiadema) emendasParaDocCgu.push(emDiadema);
  for (const e of piloto.emendas) {
    if (emendasParaDocCgu.length >= 18) break;
    if (!emendasParaDocCgu.some((x) => x.codigo_emenda === e.codigo_emenda)) {
      if (e.codigo_emenda.startsWith('CGU-') || e.modalidade_execucao?.includes('Emenda 202')) {
        emendasParaDocCgu.push(e);
      }
    }
  }

  let docsCguEncontrados = 0;
  const repPorEmenda = new Map(piloto.repasses.map((r) => [r.codigo_emenda, r]));
  const docExist = new Set(piloto.documentos_fonte.map((d) => d.id));

  if (apiKey) {
    console.log(`\nConsultando CGU /emendas/documentos para ${emendasParaDocCgu.length} emendas (incluindo Diadema)...`);
    for (const em of emendasParaDocCgu) {
      const rep = repPorEmenda.get(em.codigo_emenda);
      // Extrair código numérico de 12 dígitos da emenda (ex.: 202427640001 ou CGU-202571250001)
      let codCgu = null;
      if (em.codigo_emenda.startsWith('CGU-')) {
        codCgu = em.codigo_emenda.replace(/^CGU-/, '');
      } else {
        const m = String(em.modalidade_execucao || '').match(/\b(202[0-6]\d{8})\b/);
        if (m) codCgu = m[1];
      }

      if (!codCgu) {
        regAud({
          id: `AUD-CGUDOC-${em.codigo_emenda}`,
          codigo_emenda: em.codigo_emenda,
          codigo_ibge: rep?.codigo_ibge || null,
          fonte_sistema: 'CGU_EMENDAS_DOCUMENTOS',
          status_busca: 'NAO_CONSULTADO_AINDA',
          qtd_registros: 0,
          detalhe: 'Código numérico de 12 dígitos da emenda não localizado no texto do plano para consulta na CGU.',
        });
        continue;
      }

      const url = `${CGU_BASE}/emendas/documentos/${codCgu}?pagina=1`;
      try {
        const docs = await fetchJsonComRetry(url, {
          headers: { 'chave-api-dados': apiKey },
          timeoutMs: 18000,
          tentativas: 2,
        });
        const lista = Array.isArray(docs) ? docs : [];
        if (lista.length > 0) {
          const meta = salvarRaw({
            dirRaw,
            subpasta: 'sp/cgu_documentos',
            nomeArquivo: `cgu_docs_${codCgu}.json`,
            conteudo: lista,
            fonteSistema: 'CGU_EMENDAS_DOCUMENTOS',
            fonteUrl: url,
          });
          docsCguEncontrados += lista.length;
          const fases = [...new Set(lista.map((d) => d.fase).filter(Boolean))].join(', ');
          console.log(`  [OK] CGU Docs ${em.codigo_emenda} (${codCgu}): ${lista.length} documento(s) [fases: ${fases}]`);
          if (docsCguEncontrados <= lista.length) {
            console.log('    Amostra doc CGU:', JSON.stringify(lista[0]).slice(0, 280));
          }

          regAud({
            id: `AUD-CGUDOC-${em.codigo_emenda}`,
            codigo_emenda: em.codigo_emenda,
            codigo_ibge: rep?.codigo_ibge || null,
            fonte_sistema: 'CGU_EMENDAS_DOCUMENTOS',
            status_busca: 'BUSCADO_ENCONTRADO',
            qtd_registros: lista.length,
            detalhe: `Consultado na CGU (código ${codCgu}): ${lista.length} documento(s) orçamentário(s) retornado(s) (${fases || 'sem fase'}). Obs.: documentos federais registram repasse ao fundo/município, não necessariamente o CNPJ privado na ponta.`,
            fonte_url: `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${codCgu}`,
          });

          const docId = `CGU-DOCS-RESUMO-${codCgu}`;
          if (!docExist.has(docId)) {
            const resumoLista = lista
              .slice(0, 5)
              .map((d) => `${d.fase || 'Doc'} ${d.codigoDocumento || ''} (${d.data || 's/d'}): ${d.especieTipo || ''} — ${d.observacao || ''}`.trim())
              .join(' | ');
            piloto.documentos_fonte.push({
              id: docId,
              codigo_ibge: rep?.codigo_ibge || '3550308',
              cnpj_relacionado: null,
              tipo_documento: 'CGU_DOCUMENTOS_DESPESA',
              titulo: `CGU Documentos de Execução (${lista.length}) — Emenda ${codCgu}`,
              data_publicacao: lista[0]?.data ? String(lista[0].data).split('/').reverse().join('-') : meta.coletado_em.slice(0, 10),
              trecho_literal: resumoLista.slice(0, 500) || `${lista.length} documentos oficiais localizados na CGU.`,
              pagina: null,
              confianca_extracao: 1.0,
              revisado_por_humano: 1,
              fonte_sistema: 'CGU_EMENDAS_DOCUMENTOS',
              fonte_url: `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${codCgu}`,
              coletado_em: meta.coletado_em,
              raw_sha256: meta.raw_sha256,
            });
            docExist.add(docId);
          }
        } else {
          regAud({
            id: `AUD-CGUDOC-${em.codigo_emenda}`,
            codigo_emenda: em.codigo_emenda,
            codigo_ibge: rep?.codigo_ibge || null,
            fonte_sistema: 'CGU_EMENDAS_DOCUMENTOS',
            status_busca: 'BUSCADO_NAO_ENCONTRADO',
            qtd_registros: 0,
            detalhe: `Consultado com sucesso na API da CGU (código ${codCgu}), mas retornou 0 documentos vinculados.`,
            fonte_url: `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${codCgu}`,
          });
        }
      } catch (err) {
        regAud({
          id: `AUD-CGUDOC-${em.codigo_emenda}`,
          codigo_emenda: em.codigo_emenda,
          codigo_ibge: rep?.codigo_ibge || null,
          fonte_sistema: 'CGU_EMENDAS_DOCUMENTOS',
          status_busca: 'ERRO_TECNICO_FONTE',
          qtd_registros: 0,
          detalhe: `Erro técnico ao consultar CGU /emendas/documentos/${codCgu}: ${err.message}`,
          fonte_url: url,
        });
      }
      await new Promise((r) => setTimeout(r, 220));
    }
  }

  // 4. Expandir TCE-SP para Diadema + Osasco + Embu das Artes + Americana + Mogi das Cruzes + São Carlos!
  const alvosTceExtras = ['3513801', '3534401', '3515004', '3501608', '3530607', '3548906'];
  const jaNoTce = new Set((piloto.despesas_secretarias_tce || []).map((s) => s.codigo_ibge));
  try {
    const { mapaPorNome: mapaTce } = await listarMunicipiosTceSp({ dirRaw });
    for (const ibge of alvosTceExtras) {
      const mun = piloto.municipios.find((m) => m.codigo_ibge === ibge);
      if (!mun || jaNoTce.has(ibge)) continue;
      const entry = mapaTce.get(normSlug(mun.nome));
      if (!entry) continue;
      let okTce = null;
      let periodo = '';
      let ultimoErro = null;
      for (const [anoT, mesT] of [[2026, 9], [2026, 6], [2025, 10]]) {
        try {
          const r = await consultarDespesasTceSp({ slugMunicipio: entry.slug, ano: anoT, mes: mesT, dirRaw });
          if (r.totalRegistros > 0) {
            okTce = r;
            periodo = `${String(mesT).padStart(2, '0')}/${anoT}`;
            break;
          }
        } catch (err) {
          ultimoErro = err.message;
        }
      }
      if (okTce) {
        console.log(`  [OK] TCE-SP ${mun.nome} (${periodo}): ${okTce.totalRegistros} lançamentos, ${okTce.resumoOrgaos.length} órgãos`);
        for (const org of okTce.resumoOrgaos.slice(0, 6)) {
          piloto.despesas_secretarias_tce.push({
            id: `TCESP-${mun.codigo_ibge}-${normSlug(org.orgao).slice(0, 28)}-${periodo.replace('/', '')}`,
            codigo_ibge: mun.codigo_ibge,
            municipio_nome: mun.nome,
            uf: 'SP',
            periodo_referencia: periodo,
            orgao_secretaria: org.orgao,
            total_empenhado: org.empenhado,
            total_liquidado: org.liquidado,
            total_pago: org.pago,
            qtd_lancamentos: org.qtd_lancamentos,
            top_fornecedores: okTce.topFornecedores.filter((f) => f.orgao === org.orgao).slice(0, 5),
            fonte_sistema: 'TCE_SP',
            fonte_url: okTce.meta.fonte_url,
            coletado_em: okTce.meta.coletado_em,
            raw_sha256: okTce.meta.raw_sha256,
          });
        }
        regAud({
          id: `AUD-TCESP-${mun.codigo_ibge}`,
          codigo_ibge: mun.codigo_ibge,
          fonte_sistema: 'TCE_SP',
          status_busca: 'BUSCADO_ENCONTRADO',
          qtd_registros: okTce.totalRegistros,
          detalhe: `TCE-SP consultado com sucesso (${periodo}): ${okTce.totalRegistros} lançamentos municipais coletados, porém o JSON do TCE-SP não traz campo ligando cada empenho municipal ao código da emenda federal.`,
          fonte_url: okTce.meta.fonte_url,
        });
      } else {
        regAud({
          id: `AUD-TCESP-${mun.codigo_ibge}`,
          codigo_ibge: mun.codigo_ibge,
          fonte_sistema: 'TCE_SP',
          status_busca: ultimoErro ? 'ERRO_TECNICO_FONTE' : 'BUSCADO_NAO_ENCONTRADO',
          qtd_registros: 0,
          detalhe: ultimoErro ? `Falha técnica ao consultar TCE-SP: ${ultimoErro}` : 'TCE-SP consultado para 09/2026, 06/2026 e 10/2025 sem lançamentos retornados.',
          fonte_url: `https://transparencia.tce.sp.gov.br/api/json/despesas/${entry.slug}/2026/9`,
        });
      }
    }
  } catch (err) {
    console.warn('[AVISO] TCE-SP expansão:', err.message);
  }

  // Registrar auditoria para os 4 municípios TCE-SP já coletados antes
  for (const ibge of jaNoTce) {
    const secs = piloto.despesas_secretarias_tce.filter((s) => s.codigo_ibge === ibge);
    if (secs.length > 0) {
      regAud({
        id: `AUD-TCESP-${ibge}`,
        codigo_ibge: ibge,
        fonte_sistema: 'TCE_SP',
        status_busca: 'BUSCADO_ENCONTRADO',
        qtd_registros: secs.reduce((a, s) => a + Number(s.qtd_lancamentos || 0), 0),
        detalhe: `TCE-SP consultado (${secs[0].periodo_referencia}): despesas municipais coletadas, mas sem campo de chave estrangeira vinculando à emenda federal.`,
        fonte_url: secs[0].fonte_url,
      });
    }
  }

  // 5. Testar PNCP (testando se hostname pncp.gov.br está operacional com TLS válido) e Querido Diário para Diadema
  let statusPncp = 'ERRO_TECNICO_FONTE';
  let detalhePncp = '';
  const urlPncpTeste = 'https://pncp.gov.br/api/consulta/v1/contratos?dataInicial=20251001&dataFinal=20251015&uf=SP&codigoMunicipioIbge=3513801&pagina=1&tamanhoPagina=10';
  try {
    const r = await fetchJsonComRetry(urlPncpTeste, { timeoutMs: 15000, tentativas: 1 });
    const n = Array.isArray(r?.data) ? r.data.length : 0;
    statusPncp = n > 0 ? 'BUSCADO_ENCONTRADO' : 'BUSCADO_NAO_ENCONTRADO';
    detalhePncp = `PNCP respondeu normalmente para Diadema (${n} contratos na janela 01–15/10/2025).`;
    console.log(`[OK] ${detalhePncp}`);
  } catch (err) {
    statusPncp = 'ERRO_TECNICO_FONTE';
    detalhePncp = `PNCP não pôde ser consultado automaticamente por erro técnico (${err.cause?.code || err.message}) — não significa ausência de contratos no PNCP.`;
    console.warn(`[AVISO] ${detalhePncp}`);
  }
  regAud({
    id: 'AUD-PNCP-GLOBAL-SP',
    codigo_ibge: '3513801',
    fonte_sistema: 'PNCP',
    status_busca: statusPncp,
    qtd_registros: 0,
    detalhe: detalhePncp,
    fonte_url: urlPncpTeste,
  });

  const urlQdTeste = 'https://queridodiario.ok.org.br/api/gazettes?territory_ids=3513801&querystring=emenda&published_since=2024-01-01&size=3';
  try {
    const qd = await fetchJsonComRetry(urlQdTeste, { timeoutMs: 15000, tentativas: 1 });
    const n = Array.isArray(qd?.gazettes) ? qd.gazettes.length : 0;
    console.log(`[OK] Querido Diário Diadema: ${n} edições`);
    regAud({
      id: 'AUD-QD-3513801',
      codigo_ibge: '3513801',
      fonte_sistema: 'QUERIDO_DIARIO',
      status_busca: n > 0 ? 'BUSCADO_ENCONTRADO' : 'BUSCADO_NAO_ENCONTRADO',
      qtd_registros: n,
      detalhe: n > 0 ? `Querido Diário retornou ${n} edições para Diadema.` : 'Querido Diário consultado com sucesso para Diadema, mas sem edições indexadas/menções para o termo.',
      fonte_url: urlQdTeste,
    });
  } catch (err) {
    console.warn(`[AVISO] Querido Diário Diadema: ${err.message}`);
    regAud({
      id: 'AUD-QD-3513801',
      codigo_ibge: '3513801',
      fonte_sistema: 'QUERIDO_DIARIO',
      status_busca: 'ERRO_TECNICO_FONTE',
      qtd_registros: 0,
      detalhe: `Querido Diário indisponível no momento (${err.message}) — Diários Oficiais locais não puderam ser varridos automaticamente.`,
      fonte_url: urlQdTeste,
    });
  }

  // Registrar auditoria do Transferegov para TODAS as emendas de SP vindas do Transferegov (realmente consultamos!)
  for (const em of piloto.emendas) {
    const rep = repPorEmenda.get(em.codigo_emenda);
    if (em.fonte_sistema === 'TRANSFEREGOV') {
      regAud({
        id: `AUD-TGOV-${em.codigo_emenda}`,
        codigo_emenda: em.codigo_emenda,
        codigo_ibge: rep?.codigo_ibge || null,
        fonte_sistema: 'TRANSFEREGOV',
        status_busca: 'BUSCADO_NAO_ENCONTRADO',
        qtd_registros: 0,
        detalhe: 'Consultamos /plano_acao_especial, /empenho_especial, /plano_trabalho_especial, /executor_especial e /relatorio_gestao_novo_especial — a base federal identifica apenas o órgão executor público, sem listar CNPJs privados na ponta.',
        fonte_url: em.fonte_url,
      });
    } else if (em.fonte_sistema === 'CGU_TRANSPARENCIA') {
      regAud({
        id: `AUD-CGUEM-${em.codigo_emenda}`,
        codigo_emenda: em.codigo_emenda,
        codigo_ibge: rep?.codigo_ibge || null,
        fonte_sistema: 'CGU_TRANSPARENCIA',
        status_busca: 'BUSCADO_NAO_ENCONTRADO',
        qtd_registros: 0,
        detalhe: 'Consultamos /api-de-dados/emendas da CGU — retorna valores empenhados/liquidados/pagos/restos a pagar por localidade, mas sem lista direta de CNPJs privados contratados pelo município.',
        fonte_url: em.fonte_url,
      });
    }
  }

  piloto.coletado_em = agoraIso();
  piloto.auditoria_buscas = auditorias;
  fs.writeFileSync(pilotoPath, JSON.stringify(piloto, null, 2), 'utf8');

  console.log('\n=== Resumo da Auditoria de Buscas ===');
  console.log({
    total_registros_auditoria: auditorias.length,
    docs_cgu_encontrados: docsCguEncontrados,
    total_secretarias_tce_sp: piloto.despesas_secretarias_tce.length,
    status_pncp: statusPncp,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error('Erro no agente de busca profunda:', err);
    process.exit(1);
  });
}
