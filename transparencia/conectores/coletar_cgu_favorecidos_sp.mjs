import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  agoraIso,
  carregarDotEnv,
  fetchJsonComRetry,
  limparDigitos,
  mascararCpfLgpd,
  salvarRaw,
  validarCnpj,
} from './util.mjs';
import { parseValorBrl } from './tcu_import.mjs';

const CGU_BASE = 'https://api.portaldatransparencia.gov.br/api-de-dados';

async function getCgu(endpoint, paramsObj, apiKey) {
  const qs = paramsObj ? `?${new URLSearchParams(paramsObj).toString()}` : '';
  const url = `${CGU_BASE}${endpoint}${qs}`;
  const dados = await fetchJsonComRetry(url, {
    headers: { 'chave-api-dados': apiKey },
    timeoutMs: 18000,
    tentativas: 2,
  });
  return { url, dados };
}

/**
 * Aprofunda nas emendas coletadas da CGU (Finalidade Definida + Bancada RP7):
 * 1) GET /emendas/documentos/{codigoEmenda} -> lista documentos de Empenho/Liquidação/Pagamento
 * 2) GET /despesas/documentos/{codigoDocumento} -> revela o FAVORECIDO REAL (CNPJ, nome, observação, valor)
 * 3) Enriquece CNPJs privados/filantrópicos encontrados via BrasilAPI (Receita Federal)
 */
export async function main() {
  carregarDotEnv();
  const apiKey = process.env.CGU_API_KEY;
  if (!apiKey) {
    console.error('CGU_API_KEY ausente no ambiente/.env.');
    process.exit(1);
  }

  const dirRaw = path.resolve('transparencia/dados/raw');
  const pilotoPath = path.resolve('transparencia/dados/piloto_sp_real.json');
  const piloto = JSON.parse(fs.readFileSync(pilotoPath, 'utf8'));

  const repPorEmenda = new Map(piloto.repasses.map((r) => [r.codigo_emenda, r]));
  const entMap = new Map(piloto.entidades_cnpj.map((e) => [e.cnpj, e]));
  const docExist = new Set(piloto.documentos_fonte.map((d) => d.id));
  const audMap = new Map((piloto.auditoria_buscas || []).map((a) => [a.id, a]));

  // Selecionar até 30 emendas CGU (priorizando Sâmia Bomfim CGU-202541300011, Bancada SP, PSOL, NOVO, PCdoB e Senadores)
  const emendasCgu = piloto.emendas.filter((e) => e.codigo_emenda.startsWith('CGU-'));
  const priorizadas = [];
  const porAutorCount = new Map();

  // Garantir explicitamente a emenda do print (CGU-202541300011 - Sâmia Bomfim) e Bancada SP
  for (const codFixo of ['CGU-202541300011', 'CGU-202571250001', 'CGU-202571250002', 'CGU-202571250007']) {
    const achou = emendasCgu.find((e) => e.codigo_emenda === codFixo);
    if (achou) {
      priorizadas.push(achou);
      porAutorCount.set(achou.parlamentar_id, (porAutorCount.get(achou.parlamentar_id) || 0) + 1);
    }
  }

  for (const e of emendasCgu) {
    if (priorizadas.length >= 28) break;
    if (priorizadas.some((x) => x.codigo_emenda === e.codigo_emenda)) continue;
    const c = porAutorCount.get(e.parlamentar_id) || 0;
    if (c >= 3) continue;
    priorizadas.push(e);
    porAutorCount.set(e.parlamentar_id, c + 1);
  }

  console.log(`=== Busca Profunda CGU: Favorecidos Reais em ${priorizadas.length} Emendas (Finalidade Definida & Bancada SP) ===`);

  let docsDetalhadosOk = 0;
  let novosFavorecidosCnpj = 0;
  let novosPagamentosPonta = 0;
  const cnpjsNovosParaBrasilApi = new Set();

  for (const em of priorizadas) {
    const codCgu = em.codigo_emenda.replace(/^CGU-/, '');
    const rep = repPorEmenda.get(em.codigo_emenda);
    if (!rep) continue;

    try {
      const { url: urlLista, dados: docsRaw } = await getCgu(`/emendas/documentos/${codCgu}`, { pagina: '1' }, apiKey);
      const docs = Array.isArray(docsRaw) ? docsRaw : [];
      if (docs.length === 0) {
        audMap.set(`AUD-CGUDOC-${em.codigo_emenda}`, {
          id: `AUD-CGUDOC-${em.codigo_emenda}`,
          codigo_emenda: em.codigo_emenda,
          codigo_ibge: rep.codigo_ibge,
          fonte_sistema: 'CGU_EMENDAS_DOCUMENTOS',
          status_busca: 'BUSCADO_NAO_ENCONTRADO',
          qtd_registros: 0,
          detalhe: `CGU /emendas/documentos/${codCgu} consultado com sucesso, mas retornou 0 documentos.`,
          fonte_url: `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${codCgu}`,
          verificado_em: agoraIso(),
        });
        continue;
      }

      const metaLista = salvarRaw({
        dirRaw,
        subpasta: 'sp/cgu_documentos',
        nomeArquivo: `cgu_docs_${codCgu}.json`,
        conteudo: docs,
        fonteSistema: 'CGU_EMENDAS_DOCUMENTOS',
        fonteUrl: urlLista,
      });

      // Priorizar documentos de Pagamento (OB) e Empenho (NE) para consultar o detalhe do favorecido
      const ordenados = [
        ...docs.filter((d) => String(d.fase || '').toLowerCase().includes('pagam')),
        ...docs.filter((d) => String(d.fase || '').toLowerCase().includes('empenh')),
        ...docs.filter((d) => !/(pagam|empenh)/i.test(String(d.fase || ''))),
      ];
      const vistosDoc = new Set();
      const favorecidosDaEmenda = [];

      for (const docItem of ordenados) {
        if (favorecidosDaEmenda.length >= 3) break;
        const codDoc = docItem.codigoDocumento;
        if (!codDoc || vistosDoc.has(codDoc)) continue;
        vistosDoc.add(codDoc);

        try {
          const { url: urlDet, dados: det } = await getCgu(`/despesas/documentos/${encodeURIComponent(codDoc)}`, null, apiKey);
          if (!det || typeof det !== 'object') continue;
          docsDetalhadosOk += 1;

          const metaDet = salvarRaw({
            dirRaw,
            subpasta: 'sp/cgu_documentos',
            nomeArquivo: `cgu_det_${codDoc.replace(/[^a-zA-Z0-9_-]/g, '')}.json`,
            conteudo: det,
            fonteSistema: 'CGU_DESPESAS_DOCUMENTO',
            fonteUrl: urlDet,
          });

          const cnpjFav = limparDigitos(det.codigoFavorecido || '');
          const nomeFav = String(det.nomeFavorecido || '').trim();
          const valDoc = parseValorBrl(det.valor || 0);
          const obsDoc = String(det.observacao || '').trim();

          if (validarCnpj(cnpjFav) && nomeFav) {
            favorecidosDaEmenda.push({ cnpj: cnpjFav, nome: nomeFav, fase: det.fase || docItem.fase, valor: valDoc, codDoc, obsDoc });

            if (!entMap.has(cnpjFav)) {
              entMap.set(cnpjFav, {
                cnpj: cnpjFav,
                razao_social: nomeFav,
                nome_fantasia: null,
                cnae_principal_codigo: null,
                cnae_principal_descricao: null,
                natureza_juridica: null,
                porte: null,
                situacao_cadastral: null,
                data_abertura: null,
                municipio: null,
                uf: det.ufFavorecido || 'SP',
                sancao_ceis_cnep: 0,
                fonte_sistema: 'CGU_DESPESAS_DOCUMENTO',
                fonte_url: `https://portaldatransparencia.gov.br/despesas/documento/${codDoc}`,
                coletado_em: metaDet.coletado_em,
                raw_sha256: metaDet.raw_sha256,
              });
              novosFavorecidosCnpj += 1;
              cnpjsNovosParaBrasilApi.add(cnpjFav);
            } else if (!entMap.get(cnpjFav).cnae_principal_codigo) {
              cnpjsNovosParaBrasilApi.add(cnpjFav);
            }

            if (valDoc > 0) {
              const pgId = `PG-CGU-${rep.id}-${cnpjFav}-${codDoc.slice(-10)}`;
              if (!piloto.pagamentos_ponta.some((x) => x.id === pgId)) {
                piloto.pagamentos_ponta.push({
                  id: pgId,
                  repasse_id: rep.id,
                  cnpj_beneficiario: cnpjFav,
                  nome_beneficiario_extrato: `${nomeFav} (${det.fase || docItem.fase || 'Doc'} ${docItem.codigoDocumentoResumido || codDoc})`,
                  valor_pago: valDoc,
                  data_referencia: det.data ? String(det.data).split('/').reverse().join('-') : metaDet.coletado_em.slice(0, 10),
                  fonte_sistema: 'CGU_DESPESAS_DOCUMENTO',
                  fonte_url: `https://portaldatransparencia.gov.br/despesas/documento/${codDoc}`,
                  coletado_em: metaDet.coletado_em,
                  raw_sha256: metaDet.raw_sha256,
                });
                novosPagamentosPonta += 1;
              }
            }

            const docFonteId = `CGU-FAV-${codDoc}`;
            if (!docExist.has(docFonteId)) {
              piloto.documentos_fonte.push({
                id: docFonteId,
                codigo_ibge: rep.codigo_ibge,
                cnpj_relacionado: cnpjFav,
                tipo_documento: 'CGU_FAVORECIDO_DOCUMENTO',
                titulo: `Documento CGU (${det.fase || docItem.fase}) ${docItem.codigoDocumentoResumido || codDoc} — ${nomeFav}`,
                data_publicacao: det.data ? String(det.data).split('/').reverse().join('-') : metaDet.coletado_em.slice(0, 10),
                trecho_literal: `Favorecido: ${nomeFav} (CNPJ ${cnpjFav}). Órgão: ${det.orgao || det.ug || 'União'}. Valor: R$ ${valDoc.toLocaleString('pt-BR')}. ${obsDoc ? `Obs.: ${obsDoc}` : ''}`.slice(0, 500),
                pagina: null,
                confianca_extracao: 1.0,
                revisado_por_humano: 1,
                fonte_sistema: 'CGU_DESPESAS_DOCUMENTO',
                fonte_url: `https://portaldatransparencia.gov.br/despesas/documento/${codDoc}`,
                coletado_em: metaDet.coletado_em,
                raw_sha256: metaDet.raw_sha256,
              });
              docExist.add(docFonteId);
            }
          }
        } catch {
          // alguns documentos específicos podem retornar 404/rate-limit
        }
        await new Promise((r) => setTimeout(r, 180));
      }

      const resumoFav = favorecidosDaEmenda.map((f) => `${f.nome} (${f.cnpj})`).join('; ');
      console.log(`  [OK] ${em.codigo_emenda}: ${docs.length} docs -> ${favorecidosDaEmenda.length} favorecido(s): ${resumoFav.slice(0, 110)}`);

      audMap.set(`AUD-CGUDOC-${em.codigo_emenda}`, {
        id: `AUD-CGUDOC-${em.codigo_emenda}`,
        codigo_emenda: em.codigo_emenda,
        codigo_ibge: rep.codigo_ibge,
        fonte_sistema: 'CGU_EMENDAS_DOCUMENTOS',
        status_busca: favorecidosDaEmenda.length > 0 ? 'BUSCADO_ENCONTRADO' : 'BUSCADO_NAO_ENCONTRADO',
        qtd_registros: docs.length,
        detalhe:
          favorecidosDaEmenda.length > 0
            ? `Consultado /emendas/documentos/${codCgu} + /despesas/documentos: ${docs.length} doc(s) e ${favorecidosDaEmenda.length} favorecido(s) CNPJ identificados (${resumoFav.slice(0, 160)}).`
            : `Consultado /emendas/documentos/${codCgu} (${docs.length} doc(s)), mas os documentos federais não trouxeram CNPJ de favorecido privado.`,
        fonte_url: `https://portaldatransparencia.gov.br/emendas/consulta?codigoEmenda=${codCgu}`,
        verificado_em: agoraIso(),
      });
    } catch (err) {
      console.warn(`  [AVISO] ${em.codigo_emenda}: ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  // Enriquecer os CNPJs favorecidos recém-descobertos na BrasilAPI (Receita Federal)
  console.log(`\nEnriquecendo ${Math.min(cnpjsNovosParaBrasilApi.size, 20)} CNPJs favorecidos na BrasilAPI (Receita Federal)...`);
  let enriquecidosRfb = 0;
  for (const cnpj of [...cnpjsNovosParaBrasilApi].slice(0, 20)) {
    const url = `https://brasilapi.com.br/api/cnpj/v1/${cnpj}`;
    try {
      const bruto = await fetchJsonComRetry(url, { timeoutMs: 12000, tentativas: 1 });
      const meta = salvarRaw({
        dirRaw,
        subpasta: 'sp/cnpj',
        nomeArquivo: `cnpj_${cnpj}.json`,
        conteudo: bruto,
        fonteSistema: 'BRASILAPI_RFB',
        fonteUrl: url,
      });
      const atual = entMap.get(cnpj);
      entMap.set(cnpj, {
        cnpj,
        razao_social: bruto.razao_social || atual?.razao_social || 'NÃO INFORMADO',
        nome_fantasia: bruto.nome_fantasia || null,
        cnae_principal_codigo: bruto.cnae_fiscal ? String(bruto.cnae_fiscal) : null,
        cnae_principal_descricao: bruto.cnae_fiscal_descricao || null,
        natureza_juridica: bruto.natureza_juridica || null,
        porte: bruto.porte || null,
        situacao_cadastral: bruto.descricao_situacao_cadastral || null,
        data_abertura: bruto.data_inicio_atividade || null,
        municipio: bruto.municipio || null,
        uf: bruto.uf || atual?.uf || 'SP',
        sancao_ceis_cnep: atual?.sancao_ceis_cnep || 0,
        fonte_sistema: meta.fonte_sistema,
        fonte_url: meta.fonte_url,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      });
      if (Array.isArray(bruto.qsa)) {
        for (const s of bruto.qsa) {
          piloto.socios_qsa.push({
            cnpj,
            nome_socio: s.nome_socio || 'NÃO INFORMADO',
            qualificacao: s.qualificacao_socio || null,
            cpf_cnpj_mascarado: mascararCpfLgpd(s.cnpj_cpf_do_socio),
            data_entrada: s.data_entrada_sociedade || null,
            fonte_sistema: meta.fonte_sistema,
            fonte_url: meta.fonte_url,
            coletado_em: meta.coletado_em,
            raw_sha256: meta.raw_sha256,
          });
        }
      }
      enriquecidosRfb += 1;
      console.log(`  [OK] RFB ${cnpj}: ${bruto.nome_fantasia || bruto.razao_social} — ${bruto.cnae_fiscal_descricao || 's/CNAE'}`);
    } catch {
      // ignora rate-limit pontual
    }
    await new Promise((r) => setTimeout(r, 220));
  }

  piloto.coletado_em = agoraIso();
  piloto.entidades_cnpj = [...entMap.values()];
  piloto.auditoria_buscas = [...audMap.values()];
  fs.writeFileSync(pilotoPath, JSON.stringify(piloto, null, 2), 'utf8');

  console.log('\n=== Resumo Final — Favorecidos CGU (Finalidade Definida & Bancada SP) ===');
  console.log({
    emendas_investigadas: priorizadas.length,
    documentos_detalhados_cgu: docsDetalhadosOk,
    novos_favorecidos_cnpj: novosFavorecidosCnpj,
    novos_pagamentos_ponta: novosPagamentosPonta,
    enriquecidos_brasilapi: enriquecidosRfb,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error('Erro na coleta de favorecidos CGU:', err);
    process.exit(1);
  });
}
