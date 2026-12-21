import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  agoraIso,
  fetchJsonComRetry,
  limparDigitos,
  salvarRaw,
  validarCnpj,
} from './util.mjs';

const PNCP_SEARCH = 'https://pncp.gov.br/api/search/';
const PNCP_API = 'https://pncp.gov.br/api/pncp/v1';

/**
 * Converte numeroControlePNCP (ex.: 33781055000135-2-005778/2025) na URL real que abre no portal web do PNCP:
 * https://pncp.gov.br/app/contratos/33781055000135/2025/5778
 */
function montarUrlWebContratoPncp(cnpjOrg, ano, seq, numeroControle = null) {
  if (cnpjOrg && ano && seq) {
    return `https://pncp.gov.br/app/contratos/${limparDigitos(cnpjOrg)}/${ano}/${Number(seq)}`;
  }
  const m = String(numeroControle || '').match(/^(\d{14})-\d+-0*(\d+)\/(\d{4})$/);
  if (m) {
    return `https://pncp.gov.br/app/contratos/${m[1]}/${m[3]}/${Number(m[2])}`;
  }
  return numeroControle ? `https://pncp.gov.br/app/contratos/${numeroControle}` : 'https://pncp.gov.br/app/contratos';
}

/**
 * Busca automática no PNCP pelos números de Processo SEI já coletados nos documentos da CGU:
 *  1) Lê cgu_det_*.json em transparencia/dados/raw/sp/cgu_documentos/
 *  2) Consulta GET /api/search/?q=<numeroProcesso>&tipos_documento=contrato (API pública sem auth)
 *  3) Busca o detalhe oficial em GET /api/pncp/v1/orgaos/{cnpj}/contratos/{ano}/{seq}
 *  4) Verifica GET /api/pncp/v1/orgaos/{cnpj}/compras/{anoCompra}/{seqCompra}/fonte-orcamentaria
 *  5) Indexa em piloto_sp_real.json (preservando os contratos estaduais/municipais já coletados)
 */
export async function main() {
  const dirRaw = path.resolve('transparencia/dados/raw');
  const dirCgu = path.join(dirRaw, 'sp', 'cgu_documentos');
  const pilotoPath = path.resolve('transparencia/dados/piloto_sp_real.json');
  const piloto = JSON.parse(fs.readFileSync(pilotoPath, 'utf8'));

  // Corrigir eventuais URLs antigas de contratos PNCP já gravados para o formato real do portal web
  const contratosMap = new Map();
  for (const ct of piloto.contratos_pncp || []) {
    const urlCorrigida = montarUrlWebContratoPncp(null, null, null, ct.numero_controle_pncp);
    contratosMap.set(ct.id, {
      ...ct,
      fonte_url: ct.numero_controle_pncp ? urlCorrigida : ct.fonte_url,
    });
  }

  const entMap = new Map((piloto.entidades_cnpj || []).map((e) => [e.cnpj, e]));
  const audMap = new Map((piloto.auditoria_buscas || []).map((a) => [a.id, a]));
  const munExist = new Set((piloto.municipios || []).map((m) => m.codigo_ibge));

  // Mapear codigoDocumento -> codigo_emenda + codigo_ibge a partir de pagamentos_ponta e repasses
  const repPorId = new Map((piloto.repasses || []).map((r) => [r.id, r]));
  const docParaEmenda = new Map();
  for (const pg of piloto.pagamentos_ponta || []) {
    const m = String(pg.fonte_url || '').match(/\/documento\/([^/?#]+)$/);
    if (m) {
      const rep = repPorId.get(pg.repasse_id);
      if (rep) {
        docParaEmenda.set(decodeURIComponent(m[1]), {
          codigo_emenda: rep.codigo_emenda,
          codigo_ibge: rep.codigo_ibge,
        });
      }
    }
  }

  // Normaliza número de processo SEI de 17 dígitos para o formato padrão XXXXX.XXXXXX/AAAA-DD
  function normalizarProcessoSei(raw) {
    const limpo = String(raw || '').trim();
    const d = limparDigitos(limpo);
    if (d.length === 17) {
      return `${d.slice(0, 5)}.${d.slice(5, 11)}/${d.slice(11, 15)}-${d.slice(15, 17)}`;
    }
    return limpo;
  }

  // Extrair processos SEI únicos dos arquivos cgu_det_*.json
  const processosMap = new Map();
  if (fs.existsSync(dirCgu)) {
    const arqs = fs.readdirSync(dirCgu).filter((f) => f.startsWith('cgu_det_') && f.endsWith('.json'));
    for (const arq of arqs) {
      const j = JSON.parse(fs.readFileSync(path.join(dirCgu, arq), 'utf8'));
      const procRaw = String(j.numeroProcesso || '').trim();
      if (!procRaw || /^(n[aã]o se aplica|sem informa)/i.test(procRaw) || procRaw.length < 6) continue;
      const proc = normalizarProcessoSei(procRaw);
      const vinc = docParaEmenda.get(j.documento) || { codigo_emenda: null, codigo_ibge: '3550308' };
      if (!processosMap.has(proc)) {
        processosMap.set(proc, {
          processo: proc,
          orgaoCgu: j.orgao || j.ug || '',
          cnpjFavCgu: limparDigitos(j.codigoFavorecido || ''),
          codigo_emenda: vinc.codigo_emenda,
          codigo_ibge: vinc.codigo_ibge,
        });
      }
    }
  }

  console.log(`=== Busca PNCP por Processo SEI (CGU -> PNCP /api/search) — ${processosMap.size} processos únicos ===`);

  let contratosNovos = 0;
  let processosAchados = 0;
  let comEmendaPncp = 0;
  let comFonteOrcPncp = 0;
  let errosApi = 0;

  for (const info of processosMap.values()) {
    const urlBusca = `${PNCP_SEARCH}?q=${encodeURIComponent(info.processo)}&tipos_documento=contrato&pagina=1&tam_pagina=5`;
    try {
      const resBusca = await fetchJsonComRetry(urlBusca, {
        headers: { Connection: 'close' },
        timeoutMs: 20000,
        tentativas: 3,
      });
      const items = Array.isArray(resBusca?.items) ? resBusca.items : [];

      if (items.length === 0) {
        console.log(`  [ZERO] Processo ${info.processo} (${info.orgaoCgu}): 0 contratos no PNCP`);
        if (info.codigo_emenda) {
          audMap.set(`AUD-PNCP-PROC-${info.codigo_emenda}`, {
            id: `AUD-PNCP-PROC-${info.codigo_emenda}`,
            codigo_emenda: info.codigo_emenda,
            codigo_ibge: info.codigo_ibge,
            fonte_sistema: 'PNCP',
            status_busca: 'BUSCADO_NAO_ENCONTRADO',
            qtd_registros: 0,
            detalhe: `PNCP /api/search consultado pelo Processo SEI ${info.processo} (${info.orgaoCgu}): 0 contratos retornados (pode ser convênio/termo fora da Lei 14.133 ou publicado sob outro número).`,
            fonte_url: urlBusca,
            verificado_em: agoraIso(),
          });
        }
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }

      processosAchados += 1;
      let contratosDesteProcesso = 0;
      let detalhesResumo = [];

      for (const it of items.slice(0, 3)) {
        const cnpjOrg = limparDigitos(it.orgao_cnpj || '');
        const ano = it.ano;
        const seq = it.numero_sequencial;
        if (!validarCnpj(cnpjOrg) || !ano || !seq) continue;

        await new Promise((r) => setTimeout(r, 350));
        const urlDet = `${PNCP_API}/orgaos/${cnpjOrg}/contratos/${ano}/${seq}`;
        let det = null;
        try {
          det = await fetchJsonComRetry(urlDet, { headers: { Connection: 'close' }, timeoutMs: 20000, tentativas: 3 });
        } catch (eDet) {
          console.warn(`    [AVISO] Detalhe falhou ${urlDet}: ${eDet.message}`);
          continue;
        }
        if (!det || typeof det !== 'object') continue;

        const cnpjForn = limparDigitos(det.niFornecedor || '');
        if (!validarCnpj(cnpjForn)) continue;

        // Verificar endpoint fonte-orcamentaria quando houver numeroControlePncpCompra
        let qtdFontesOrc = null;
        const mCompra = String(det.numeroControlePncpCompra || '').match(/^(\d{14})-\d+-0*(\d+)\/(\d{4})$/);
        if (mCompra) {
          await new Promise((r) => setTimeout(r, 300));
          const urlFonte = `${PNCP_API}/orgaos/${mCompra[1]}/compras/${mCompra[3]}/${Number(mCompra[2])}/fonte-orcamentaria`;
          try {
            const fontes = await fetchJsonComRetry(urlFonte, { headers: { Connection: 'close' }, timeoutMs: 15000, tentativas: 2 });
            qtdFontesOrc = Array.isArray(fontes) ? fontes.length : 0;
            if (qtdFontesOrc > 0) comFonteOrcPncp += 1;
          } catch {
            qtdFontesOrc = null;
          }
        }
        if (det.emendaParlamentar) comEmendaPncp += 1;

        const meta = salvarRaw({
          dirRaw,
          subpasta: 'sp/pncp_processos',
          nomeArquivo: `pncp_ct_${cnpjOrg}_${ano}_${seq}.json`,
          conteudo: { processo_cgu: info.processo, contrato: det, qtd_fontes_orcamentarias: qtdFontesOrc },
          fonteSistema: 'PNCP',
          fonteUrl: urlDet,
        });

        const id = det.numeroControlePNCP || `PNCP-${cnpjOrg}-${ano}-${seq}`;
        const urlPortal = montarUrlWebContratoPncp(cnpjOrg, ano, seq, det.numeroControlePNCP);
        const ibgeContrato = String(det.unidadeOrgao?.codigoIbge || '');
        const ibgeFinal = munExist.has(ibgeContrato) ? ibgeContrato : (munExist.has(info.codigo_ibge) ? info.codigo_ibge : '3550308');

        if (!entMap.has(cnpjForn)) {
          entMap.set(cnpjForn, {
            cnpj: cnpjForn,
            razao_social: det.nomeRazaoSocialFornecedor || 'NÃO INFORMADO',
            nome_fantasia: null,
            cnae_principal_codigo: null,
            cnae_principal_descricao: null,
            natureza_juridica: null,
            porte: null,
            situacao_cadastral: null,
            data_abertura: null,
            municipio: det.unidadeOrgao?.municipioNome || null,
            uf: det.unidadeOrgao?.ufSigla || null,
            sancao_ceis_cnep: 0,
            fonte_sistema: 'PNCP',
            fonte_url: urlPortal,
            coletado_em: meta.coletado_em,
            raw_sha256: meta.raw_sha256,
          });
        }

        const tagAudFonte =
          qtdFontesOrc === null
            ? ''
            : qtdFontesOrc > 0
              ? ` | Fonte orçamentária PNCP: ${qtdFontesOrc} reg.`
              : ' | Fonte orçamentária PNCP: vazia ([])';
        const tagEmenda = det.emendaParlamentar ? ` | Emenda PNCP: ${det.emendaParlamentar}` : ' | Campo emendaParlamentar PNCP: vazio';

        const objTexto = `[Processo SEI ${info.processo}] ${String(det.objetoContrato || 'Objeto não informado').slice(0, 360)}${tagEmenda}${tagAudFonte}`;

        if (!contratosMap.has(id)) contratosNovos += 1;
        contratosMap.set(id, {
          id,
          numero_controle_pncp: det.numeroControlePNCP || null,
          codigo_ibge: ibgeFinal,
          orgao_contratante: det.orgaoEntidade?.razaoSocial || it.orgao_nome || info.orgaoCgu,
          cnpj_contratado: cnpjForn,
          modalidade: `${det.tipoContrato?.nome || 'Contrato'} (Processo SEI)`,
          objeto: objTexto,
          valor_global: Number(det.valorGlobal ?? det.valorInicial ?? 0),
          data_assinatura: det.dataAssinatura || null,
          vigencia_inicio: det.dataVigenciaInicio || null,
          vigencia_fim: det.dataVigenciaFim || null,
          fonte_sistema: 'PNCP',
          fonte_url: urlPortal,
          coletado_em: meta.coletado_em,
          raw_sha256: meta.raw_sha256,
        });

        contratosDesteProcesso += 1;
        detalhesResumo.push(`${det.numeroControlePNCP} (${det.orgaoEntidade?.razaoSocial || 'Órgão'}, R$ ${Number(det.valorGlobal || 0).toLocaleString('pt-BR')})`);
      }

      console.log(`  [MATCH] Processo ${info.processo}: ${contratosDesteProcesso} contrato(s) PNCP detalhado(s) -> ${detalhesResumo.join('; ')}`);

      if (info.codigo_emenda && contratosDesteProcesso > 0) {
        audMap.set(`AUD-PNCP-PROC-${info.codigo_emenda}`, {
          id: `AUD-PNCP-PROC-${info.codigo_emenda}`,
          codigo_emenda: info.codigo_emenda,
          codigo_ibge: info.codigo_ibge,
          fonte_sistema: 'PNCP',
          status_busca: 'BUSCADO_ENCONTRADO',
          qtd_registros: contratosDesteProcesso,
          detalhe: `Contrato localizado no PNCP pelo Processo SEI ${info.processo}: ${detalhesResumo.join('; ')}.`,
          fonte_url: urlBusca,
          verificado_em: agoraIso(),
        });
      }
    } catch (err) {
      errosApi += 1;
      console.warn(`  [ERRO API] Processo ${info.processo}: ${err.cause?.code || ''} ${err.message}`);
      if (info.codigo_emenda && !audMap.has(`AUD-PNCP-PROC-${info.codigo_emenda}`)) {
        audMap.set(`AUD-PNCP-PROC-${info.codigo_emenda}`, {
          id: `AUD-PNCP-PROC-${info.codigo_emenda}`,
          codigo_emenda: info.codigo_emenda,
          codigo_ibge: info.codigo_ibge,
          fonte_sistema: 'PNCP',
          status_busca: 'ERRO_TECNICO_FONTE',
          qtd_registros: 0,
          detalhe: `Erro técnico na API PNCP /api/search (${err.cause?.code || err.message}) ao buscar Processo SEI ${info.processo}.`,
          fonte_url: urlBusca,
          verificado_em: agoraIso(),
        });
      }
    }
    await new Promise((r) => setTimeout(r, 700));
  }

  piloto.coletado_em = agoraIso();
  piloto.contratos_pncp = [...contratosMap.values()];
  piloto.entidades_cnpj = [...entMap.values()];
  piloto.auditoria_buscas = [...audMap.values()];
  fs.writeFileSync(pilotoPath, JSON.stringify(piloto, null, 2), 'utf8');

  console.log('\n=== Resumo Busca PNCP por Processo SEI (CGU -> PNCP) ===');
  console.log({
    processos_cgu_consultados: processosMap.size,
    processos_localizados_pncp: processosAchados,
    contratos_novos_indexados: contratosNovos,
    total_contratos_pncp_na_base: piloto.contratos_pncp.length,
    com_campo_emenda_preenchido_pncp: comEmendaPncp,
    com_fonte_orcamentaria_preenchida_pncp: comFonteOrcPncp,
    erros_api: errosApi,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error('Erro na busca PNCP por processo:', err);
    process.exit(1);
  });
}
