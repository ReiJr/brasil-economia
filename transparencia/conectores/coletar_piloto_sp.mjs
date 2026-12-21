import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  agoraIso,
  fetchJsonComRetry,
  garantirDir,
  limparDigitos,
  mascararCpfLgpd,
  salvarRaw,
  validarCnpj,
} from './util.mjs';

function normalizarNome(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function tentarTransferegovSp(dirRaw) {
  const tentativas = [
    {
      url: 'https://api.transferegov.gestao.gov.br/transferenciasespeciais/plano_acao_especial?uf_beneficiario_plano_acao=eq.SP&ano_plano_acao=eq.2025&limit=40&order=valor_investimento_plano_acao.desc.nullslast',
      tag: 'postgrest_2025',
    },
    {
      url: 'https://api.transferegov.gestao.gov.br/transferenciasespeciais/plano_acao_especial?uf_beneficiario_plano_acao=eq.SP&ano_plano_acao=eq.2024&limit=40&order=valor_investimento_plano_acao.desc.nullslast',
      tag: 'postgrest_2024',
    },
    {
      url: 'https://api-publica.transferegov.gestao.gov.br/transferenciasespeciais/plano_acao_especial?uf_beneficiario_plano_acao=eq.SP&limit=40',
      tag: 'api_publica_sp',
    },
  ];

  const resultados = [];
  for (const t of tentativas) {
    try {
      const bruto = await fetchJsonComRetry(t.url, { timeoutMs: 20000, tentativas: 2 });
      const lista = Array.isArray(bruto) ? bruto : Array.isArray(bruto?.data) ? bruto.data : [];
      if (lista.length > 0) {
        const meta = salvarRaw({
          dirRaw,
          subpasta: 'sp/transferegov',
          nomeArquivo: `transferegov_sp_${t.tag}.json`,
          conteudo: bruto,
          fonteSistema: 'TRANSFEREGOV',
          fonteUrl: t.url,
        });
        console.log(`  [OK] Transferegov (${t.tag}): ${lista.length} planos de ação em SP`);
        resultados.push({ lista, meta });
        if (resultados.length >= 2) break;
      }
    } catch (err) {
      console.warn(`  [AVISO] Transferegov (${t.tag}): ${err.message}`);
    }
  }
  return resultados;
}

async function tentarExecucaoTransferegov(idsPlanos, dirRaw) {
  const execucoes = [];
  for (const idPlano of idsPlanos.slice(0, 10)) {
    const url = `https://api.transferegov.gestao.gov.br/transferenciasespeciais/ordem_pagamento_ordem_bancaria_especial?id_plano_acao=eq.${idPlano}&limit=25`;
    try {
      const bruto = await fetchJsonComRetry(url, { timeoutMs: 12000, tentativas: 1 });
      const lista = Array.isArray(bruto) ? bruto : [];
      if (lista.length > 0) {
        const meta = salvarRaw({
          dirRaw,
          subpasta: 'sp/transferegov',
          nomeArquivo: `transferegov_op_${idPlano}.json`,
          conteudo: bruto,
          fonteSistema: 'TRANSFEREGOV',
          fonteUrl: url,
        });
        execucoes.push({ idPlano, lista, meta });
      }
    } catch {
      // Nem todo plano tem ordem bancária especial nesse endpoint
    }
  }
  return execucoes;
}

async function coletarMunicipiosIbgeSp(dirRaw) {
  const url = 'https://servicodados.ibge.gov.br/api/v1/localidades/estados/SP/municipios';
  const bruto = await fetchJsonComRetry(url, { timeoutMs: 20000, tentativas: 2 });
  const meta = salvarRaw({
    dirRaw,
    subpasta: 'sp/ibge',
    nomeArquivo: 'ibge_municipios_sp.json',
    conteudo: bruto,
    fonteSistema: 'IBGE',
    fonteUrl: url,
  });

  const mapaPorNome = new Map();
  const mapaPorCodigo = new Map();
  for (const m of Array.isArray(bruto) ? bruto : []) {
    const cod = String(m.id);
    const entry = { codigo_ibge: cod, nome: m.nome, uf: 'SP' };
    mapaPorNome.set(normalizarNome(m.nome), entry);
    mapaPorCodigo.set(cod, entry);
  }
  console.log(`  [OK] IBGE SP: ${mapaPorCodigo.size} municípios carregados`);
  return { mapaPorNome, mapaPorCodigo, meta };
}

async function coletarPncpSp({ municipiosAlvo, dirRaw }) {
  const contratosColetados = [];
  const janelas = [
    { inicio: '20260101', fim: '20260331' },
    { inicio: '20250701', fim: '20251231' },
  ];

  for (const mun of municipiosAlvo.slice(0, 8)) {
    for (const j of janelas) {
      const url = `https://pncp.gov.br/api/consulta/v1/contratos?dataInicial=${j.inicio}&dataFinal=${j.fim}&uf=SP&codigoMunicipioIbge=${mun.codigo_ibge}&pagina=1&tamanhoPagina=20`;
      try {
        const bruto = await fetchJsonComRetry(url, { timeoutMs: 18000, tentativas: 2 });
        const itens = Array.isArray(bruto?.data) ? bruto.data : [];
        if (itens.length > 0) {
          const meta = salvarRaw({
            dirRaw,
            subpasta: 'sp/pncp',
            nomeArquivo: `pncp_sp_${mun.codigo_ibge}_${j.inicio}_${j.fim}.json`,
            conteudo: bruto,
            fonteSistema: 'PNCP',
            fonteUrl: url,
          });
          console.log(`  [OK] PNCP ${mun.nome} (${j.inicio}-${j.fim}): ${itens.length} contratos`);
          for (const item of itens) {
            const cnpj = limparDigitos(item.niFornecedor);
            if (!validarCnpj(cnpj)) continue;
            contratosColetados.push({
              id: item.numeroControlePNCP || `PNCP-${cnpj}-${item.anoContrato}-${item.sequencialContrato}`,
              numero_controle_pncp: item.numeroControlePNCP || null,
              codigo_ibge: String(item.unidadeOrgao?.codigoIbge || mun.codigo_ibge),
              orgao_contratante: item.orgaoEntidade?.razaoSocial || `Prefeitura de ${mun.nome}`,
              cnpj_contratado: cnpj,
              nome_fornecedor: item.nomeRazaoSocialFornecedor || 'NÃO INFORMADO',
              modalidade: item.tipoContrato?.nome || item.categoriaProcesso?.nome || 'Contrato PNCP',
              objeto: item.objetoContrato || 'Objeto não informado no PNCP',
              valor_global: Number(item.valorGlobal ?? item.valorInicial ?? 0),
              data_assinatura: item.dataAssinatura || null,
              vigencia_inicio: item.dataVigenciaInicio || null,
              vigencia_fim: item.dataVigenciaFim || null,
              fonte_sistema: 'PNCP',
              fonte_url: item.numeroControlePNCP
                ? `https://pncp.gov.br/app/contratos/${item.numeroControlePNCP}`
                : meta.fonte_url,
              coletado_em: meta.coletado_em,
              raw_sha256: meta.raw_sha256,
            });
          }
          break; // já coletou contratos válidos para esse município
        }
      } catch (err) {
        console.warn(`  [AVISO] PNCP ${mun.nome} (${j.inicio}): ${err.message}`);
      }
    }
  }
  return contratosColetados;
}

async function enriquecerCnpjsBrasilApi(cnpjsUnicos, dirRaw) {
  const entidades = [];
  const socios = [];
  for (const cnpj of cnpjsUnicos.slice(0, 12)) {
    if (!validarCnpj(cnpj)) continue;
    const url = `https://brasilapi.com.br/api/cnpj/v1/${cnpj}`;
    try {
      const bruto = await fetchJsonComRetry(url, { timeoutMs: 15000, tentativas: 2 });
      const meta = salvarRaw({
        dirRaw,
        subpasta: 'sp/cnpj',
        nomeArquivo: `cnpj_${cnpj}.json`,
        conteudo: bruto,
        fonteSistema: 'BRASILAPI_RFB',
        fonteUrl: url,
      });
      entidades.push({
        cnpj,
        razao_social: bruto.razao_social || 'NÃO INFORMADO',
        nome_fantasia: bruto.nome_fantasia || null,
        cnae_principal_codigo: bruto.cnae_fiscal ? String(bruto.cnae_fiscal) : null,
        cnae_principal_descricao: bruto.cnae_fiscal_descricao || null,
        natureza_juridica: bruto.natureza_juridica || null,
        porte: bruto.porte || null,
        situacao_cadastral: bruto.descricao_situacao_cadastral || null,
        data_abertura: bruto.data_inicio_atividade || null,
        municipio: bruto.municipio || null,
        uf: bruto.uf || 'SP',
        sancao_ceis_cnep: 0,
        fonte_sistema: meta.fonte_sistema,
        fonte_url: meta.fonte_url,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      });
      if (Array.isArray(bruto.qsa)) {
        for (const s of bruto.qsa) {
          socios.push({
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
      console.log(`  [OK] BrasilAPI ${cnpj}: ${bruto.nome_fantasia || bruto.razao_social}`);
    } catch (err) {
      console.warn(`  [AVISO] BrasilAPI ${cnpj}: ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return { entidades, socios };
}

async function coletarQueridoDiarioSp(municipiosAlvo, dirRaw) {
  const docs = [];
  for (const mun of municipiosAlvo.slice(0, 6)) {
    const url = `https://queridodiario.ok.org.br/api/gazettes?territory_ids=${mun.codigo_ibge}&querystring=emenda+parlamentar&published_since=2024-01-01&size=3&excerpt_size=400`;
    try {
      const bruto = await fetchJsonComRetry(url, { timeoutMs: 15000, tentativas: 1 });
      const diarios = Array.isArray(bruto?.gazettes) ? bruto.gazettes : [];
      if (diarios.length > 0) {
        const meta = salvarRaw({
          dirRaw,
          subpasta: 'sp/querido_diario',
          nomeArquivo: `qd_sp_${mun.codigo_ibge}.json`,
          conteudo: bruto,
          fonteSistema: 'QUERIDO_DIARIO',
          fonteUrl: url,
        });
        console.log(`  [OK] Querido Diário ${mun.nome}: ${diarios.length} edição(ões) com menção a emenda parlamentar`);
        diarios.forEach((g, idx) => {
          const trecho = Array.isArray(g.excerpts) && g.excerpts[0] ? String(g.excerpts[0]).trim() : `Menção em Diário Oficial de ${mun.nome} (${g.date})`;
          docs.push({
            id: `QD-${mun.codigo_ibge}-${g.date || idx}-${idx}`,
            codigo_ibge: mun.codigo_ibge,
            cnpj_relacionado: null,
            tipo_documento: 'DIARIO_OFICIAL_MUNICIPAL',
            titulo: `Diário Oficial de ${mun.nome}/SP (${g.date || 's/d'})`,
            data_publicacao: g.date || null,
            trecho_literal: trecho,
            pagina: g.edition ? `Edição ${g.edition}` : null,
            confianca_extracao: 1.0,
            revisado_por_humano: 0,
            fonte_sistema: 'QUERIDO_DIARIO',
            fonte_url: g.url || meta.fonte_url,
            coletado_em: meta.coletado_em,
            raw_sha256: meta.raw_sha256,
          });
        });
      }
    } catch (err) {
      console.warn(`  [AVISO] Querido Diário ${mun.nome}: ${err.message}`);
    }
  }
  return docs;
}

export async function coletarPilotoSp({
  dirRaw = path.resolve('transparencia/dados/raw'),
  caminhoSaida = path.resolve('transparencia/dados/piloto_sp_real.json'),
} = {}) {
  garantirDir(dirRaw);
  console.log('=== Coleta Ao Vivo — Piloto Estado de São Paulo (SP) ===');

  const { mapaPorNome, mapaPorCodigo, meta: metaIbge } = await coletarMunicipiosIbgeSp(dirRaw);
  const lotesTransferegov = await tentarTransferegovSp(dirRaw);

  const municipiosMap = new Map();
  const parlamentaresMap = new Map();
  const emendas = [];
  const repasses = [];
  const entidadesMap = new Map();
  const pagamentos = [];

  const adicionarMunicipio = (entry) => {
    if (!municipiosMap.has(entry.codigo_ibge)) {
      municipiosMap.set(entry.codigo_ibge, {
        ...entry,
        fonte_sistema: 'IBGE',
        fonte_url: `https://servicodados.ibge.gov.br/api/v1/localidades/municipios/${entry.codigo_ibge}`,
        coletado_em: metaIbge.coletado_em,
        raw_sha256: metaIbge.raw_sha256,
      });
    }
  };

  const idsPlanos = [];

  for (const lote of lotesTransferegov) {
    for (const p of lote.lista) {
      const nomeBenefRaw = String(p.nome_beneficiario_plano_acao || '');
      const nomeLimpo = normalizarNome(
        nomeBenefRaw
          .replace(/^MUNICIPIO\s+DE\s+/i, '')
          .replace(/^PREFEITURA\s+MUNICIPAL\s+DE\s+/i, '')
          .replace(/\s*-\s*SP$/i, '')
      );
      let mun = mapaPorNome.get(nomeLimpo);
      if (!mun && p.codigo_municipio_ibge) {
        mun = mapaPorCodigo.get(String(p.codigo_municipio_ibge));
      }
      if (!mun) continue;

      adicionarMunicipio(mun);

      const nomeParl = String(p.nome_parlamentar_emenda_plano_acao || 'Parlamentar não informado no Transferegov').trim();
      const parlId = `PARL-SP-${normalizarNome(nomeParl).replace(/\s+/g, '-').slice(0, 40)}`;
      if (!parlamentaresMap.has(parlId)) {
        parlamentaresMap.set(parlId, {
          id: parlId,
          nome: nomeParl,
          cargo: 'Parlamentar Federal (Autor de Emenda Especial)',
          partido: null,
          uf: 'SP',
          fonte_sistema: 'TRANSFEREGOV',
          fonte_url: lote.meta.fonte_url,
          coletado_em: lote.meta.coletado_em,
          raw_sha256: lote.meta.raw_sha256,
        });
      }

      const idPlano = String(p.id_plano_acao || p.codigo_plano_acao || emendas.length + 1);
      idsPlanos.push(idPlano);
      const codEmenda = p.codigo_plano_acao
        ? `TGOV-SP-${p.codigo_plano_acao}`
        : `TGOV-SP-${p.ano_plano_acao || 2025}-${idPlano}`;
      const valorCusteio = Number(p.valor_custeio_plano_acao || 0);
      const valorInvest = Number(p.valor_investimento_plano_acao || 0);
      const valorTotal = Math.round((valorCusteio + valorInvest) * 100) / 100;
      if (valorTotal <= 0) continue;

      const ano = Number(p.ano_plano_acao || 2025);
      const urlPlano = `https://api.transferegov.gestao.gov.br/transferenciasespeciais/plano_acao_especial?id_plano_acao=eq.${idPlano}`;

      if (!emendas.some((e) => e.codigo_emenda === codEmenda)) {
        emendas.push({
          codigo_emenda: codEmenda,
          ano_emenda: ano,
          ano_pago: ano,
          parlamentar_id: parlId,
          tipo_emenda: 'Transferência Especial (Emenda Individual — Transferegov)',
          valor_alocado: valorTotal,
          valor_empenhado: valorTotal,
          valor_liquidado: valorTotal,
          valor_pago: valorTotal,
          funcao_governo: valorInvest >= valorCusteio ? 'Investimento Municipal' : 'Custeio Municipal',
          modalidade_execucao: `Transferegov · Situação: ${p.situacao_plano_acao || 'Registrado'}`,
          fonte_sistema: 'TRANSFEREGOV',
          fonte_url: urlPlano,
          coletado_em: lote.meta.coletado_em,
          raw_sha256: lote.meta.raw_sha256,
        });

        const temConta = Boolean(p.numero_conta_plano_acao || p.nome_banco_plano_acao);
        repasses.push({
          id: `REP-SP-${idPlano}`,
          codigo_emenda: codEmenda,
          codigo_ibge: mun.codigo_ibge,
          titular_conta: nomeBenefRaw || `Município de ${mun.nome}`,
          conta_bancaria_exclusiva: temConta ? 1 : 0,
          ano_pago: ano,
          valor_repassado: valorTotal,
          numero_plano_trabalho: p.codigo_plano_acao || idPlano,
          status_execucao: `${p.situacao_plano_acao || 'Registrado'} (Custeio: R$ ${valorCusteio.toLocaleString('pt-BR')} | Investimento: R$ ${valorInvest.toLocaleString('pt-BR')})`,
          fonte_sistema: 'TRANSFEREGOV',
          fonte_url: urlPlano,
          coletado_em: lote.meta.coletado_em,
          raw_sha256: lote.meta.raw_sha256,
        });
      }

      if (emendas.length >= 15) break;
    }
    if (emendas.length >= 15) break;
  }

  // Fallback de municípios SP se Transferegov retornar poucos municípios
  const spFallback = ['3550308', '3509502', '3543402', '3548500', '3549904']; // São Paulo, Campinas, Ribeirão Preto, Santos, São José dos Campos
  for (const cod of spFallback) {
    if (municipiosMap.size >= 6) break;
    const m = mapaPorCodigo.get(cod);
    if (m) adicionarMunicipio(m);
  }

  const execucoes = await tentarExecucaoTransferegov(idsPlanos, dirRaw);
  console.log(`  [INFO] Ordens bancárias especiais encontradas: ${execucoes.length}`);

  const municipiosAlvo = [...municipiosMap.values()];
  const contratosPncp = await coletarPncpSp({ municipiosAlvo, dirRaw });

  // Registrar CNPJs encontrados nos contratos PNCP
  const cnpjsParaEnriquecer = new Set();
  for (const c of contratosPncp) {
    cnpjsParaEnriquecer.add(c.cnpj_contratado);
    if (!entidadesMap.has(c.cnpj_contratado)) {
      entidadesMap.set(c.cnpj_contratado, {
        cnpj: c.cnpj_contratado,
        razao_social: c.nome_fornecedor,
        nome_fantasia: null,
        cnae_principal_codigo: null,
        cnae_principal_descricao: null,
        natureza_juridica: null,
        porte: null,
        situacao_cadastral: null,
        data_abertura: null,
        municipio: null,
        uf: 'SP',
        sancao_ceis_cnep: 0,
        fonte_sistema: 'PNCP',
        fonte_url: c.fonte_url,
        coletado_em: c.coletado_em,
        raw_sha256: c.raw_sha256,
      });
    }
  }

  const { entidades: entidadesEnriquecidas, socios } = await enriquecerCnpjsBrasilApi(
    [...cnpjsParaEnriquecer],
    dirRaw
  );
  for (const ent of entidadesEnriquecidas) {
    entidadesMap.set(ent.cnpj, ent);
  }

  const documentos = await coletarQueridoDiarioSp(municipiosAlvo, dirRaw);

  const snapshot = {
    descricao: 'Piloto real do Estado de São Paulo (SP) coletado diretamente de APIs públicas oficiais: IBGE, Transferegov (Transferências Especiais), PNCP (Contratos), BrasilAPI (Receita Federal CNPJ/QSA) e Querido Diário (OKBR).',
    uf_piloto: 'SP',
    coletado_em: agoraIso(),
    municipios: [...municipiosMap.values()],
    parlamentares: [...parlamentaresMap.values()],
    emendas,
    repasses,
    entidades_cnpj: [...entidadesMap.values()],
    socios_qsa: socios,
    pagamentos_ponta: pagamentos,
    contratos_pncp: contratosPncp,
    documentos_fonte: documentos,
  };

  fs.writeFileSync(caminhoSaida, JSON.stringify(snapshot, null, 2), 'utf8');
  console.log('\n=== Resumo da Coleta Real — SP ===');
  console.log({
    municipios: snapshot.municipios.length,
    parlamentares: snapshot.parlamentares.length,
    emendas: snapshot.emendas.length,
    repasses: snapshot.repasses.length,
    contratos_pncp: snapshot.contratos_pncp.length,
    entidades_cnpj: snapshot.entidades_cnpj.length,
    socios_qsa: snapshot.socios_qsa.length,
    documentos_diario: snapshot.documentos_fonte.length,
    arquivo: caminhoSaida,
  });

  return snapshot;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  coletarPilotoSp().catch((err) => {
    console.error('Erro na coleta do piloto SP:', err);
    process.exit(1);
  });
}
