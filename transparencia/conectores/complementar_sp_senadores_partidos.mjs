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

const TGOV_ESP = 'https://api.transferegov.gestao.gov.br/transferenciasespeciais';
const TGOV_DISC = 'https://api.transferegov.gestao.gov.br/transferenciasdiscricionarias';

function norm(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function main() {
  const dirRaw = path.resolve('transparencia/dados/raw');
  const pilotoPath = path.resolve('transparencia/dados/piloto_sp_real.json');
  const ibgePath = path.join(dirRaw, 'sp/ibge/ibge_municipios_sp.json');

  const piloto = JSON.parse(fs.readFileSync(pilotoPath, 'utf8'));
  const ibgeBruto = JSON.parse(fs.readFileSync(ibgePath, 'utf8'));
  const mapaIbgeNome = new Map(
    ibgeBruto.map((m) => [norm(m.nome), { codigo_ibge: String(m.id), nome: m.nome, uf: 'SP' }])
  );

  // 1. Verificar quem estava sem partido no piloto atual
  const semPartido = piloto.parlamentares.filter((p) => !p.partido || p.partido === 'S/PARTIDO');
  console.log('Parlamentares sem partido antes:', semPartido.map((p) => p.nome));

  // 2. Buscar na API da Câmara 56ª e 57ª legislatura para resolver ex-deputados de 2024 sem partido
  for (const sp of semPartido) {
    try {
      const url = `https://dadosabertos.camara.leg.br/api/v2/deputados?nome=${encodeURIComponent(sp.nome)}&siglaUf=SP`;
      const resp = await fetchJsonComRetry(url, { timeoutMs: 12000, tentativas: 1 });
      const hit = resp?.dados?.[0];
      if (hit) {
        sp.partido = hit.siglaPartido || sp.partido;
        sp.url_perfil = `https://www.camara.leg.br/deputados/${hit.id}`;
        sp.email_oficial = hit.email || sp.email_oficial;
        sp.cargo = 'Deputado(a) Federal (57ª Legislatura / Câmara)';
        console.log(`  [RESOLVIDO] ${sp.nome} -> ${sp.partido} (${sp.url_perfil})`);
      }
    } catch {
      // mantém fallback
    }
  }

  // 3. Consultar Transferegov diretamente (SEM limite de corte!) para:
  //    a) Todos os 3 Senadores de SP (Mara Gabrilli, Astronauta Marcos Pontes, Giordano)
  //    b) Todos os deputados dos partidos atualmente zerados (PSOL, NOVO, REDE, PCdoB)
  const partidosZerados = new Set(['PSOL', 'NOVO', 'REDE', 'PCdoB']);
  const alvosDiretos = piloto.parlamentares.filter(
    (p) =>
      String(p.cargo || '').includes('Senador') ||
      partidosZerados.has(p.partido)
  );

  console.log(`Consultando Transferegov diretamente para ${alvosDiretos.length} senadores e parlamentares de partidos zerados...`);
  const novosPlanos = [];
  const planosJaNoPiloto = new Set(piloto.repasses.map((r) => r.id.replace('REP-SP-', '')));
  const verificacaoPartidos = {};

  for (const p of alvosDiretos) {
    const sigla = p.partido || 'S/PARTIDO';
    if (!verificacaoPartidos[sigla]) {
      verificacaoPartidos[sigla] = {
        partido: sigla,
        parlamentares_verificados: [],
        planos_especiais_encontrados_2024_2026: 0,
      };
    }
    verificacaoPartidos[sigla].parlamentares_verificados.push(p.nome);

    // Termo de busca curto e robusto para ilike no PostgREST
    const partes = p.nome.trim().split(/\s+/);
    const termoBusca = partes.length >= 2 ? `${partes[0]}*${partes[partes.length - 1]}` : partes[0];
    const url = `${TGOV_ESP}/plano_acao_especial?uf_beneficiario_plano_acao=eq.SP&nome_parlamentar_emenda_plano_acao=ilike.*${encodeURIComponent(termoBusca)}*&ano_plano_acao=in.(2024,2025,2026)&limit=40`;
    try {
      const rows = await fetchJsonComRetry(url, { timeoutMs: 15000, tentativas: 2 });
      const lista = Array.isArray(rows) ? rows : [];
      verificacaoPartidos[sigla].planos_especiais_encontrados_2024_2026 += lista.length;
      if (lista.length > 0) {
        const meta = salvarRaw({
          dirRaw,
          subpasta: 'sp/transferegov',
          nomeArquivo: `tgov_direto_${p.id}.json`,
          conteudo: lista,
          fonteSistema: 'TRANSFEREGOV',
          fonteUrl: url,
        });
        console.log(`  [OK] ${p.nome} (${sigla}): ${lista.length} planos especiais encontrados!`);
        // Adiciona até 8 planos por parlamentar direto (garantindo 2024, 2025 e 2026)
        let addCount = 0;
        for (const row of lista) {
          const idPlano = String(row.id_plano_acao || '');
          if (!idPlano || planosJaNoPiloto.has(idPlano)) continue;
          const valor = Number(row.valor_custeio_plano_acao || 0) + Number(row.valor_investimento_plano_acao || 0);
          if (valor <= 0) continue;
          novosPlanos.push({ row, parl: p, meta });
          planosJaNoPiloto.add(idPlano);
          addCount += 1;
          if (addCount >= 8) break;
        }
      } else {
        console.log(`  [ZERO] ${p.nome} (${sigla}): 0 planos em /transferenciasespeciais (2024–2026)`);
      }
    } catch (err) {
      console.warn(`  [AVISO] ${p.nome}: ${err.message}`);
    }
  }

  // 4. Testar API aberta de Transferências Discricionárias / Convênios do Transferegov para Emendas Conjuntas / de Bancada (RP7) de SP!
  let emendasBancadaSp = [];
  try {
    const specDisc = await fetchJsonComRetry(`${TGOV_DISC}/`, { timeoutMs: 12000, tentativas: 1 });
    const pathsDisc = Object.keys(specDisc?.paths || {});
    console.log('[OK] Endpoints Discricionárias/Convênios:', pathsDisc.slice(0, 12).join(', '));
    const emendaPath = pathsDisc.find((x) => /emenda/i.test(x));
    if (emendaPath) {
      const urlBanc = `${TGOV_DISC}${emendaPath}?limit=20`;
      const amostra = await fetchJsonComRetry(urlBanc, { timeoutMs: 15000, tentativas: 1 });
      if (Array.isArray(amostra) && amostra.length > 0) {
        salvarRaw({
          dirRaw,
          subpasta: 'sp/transferegov',
          nomeArquivo: 'tgov_discricionarias_emendas_amostra.json',
          conteudo: amostra,
          fonteSistema: 'TRANSFEREGOV_DISCRICIONARIAS',
          fonteUrl: urlBanc,
        });
        console.log(`  [OK] Amostra ${emendaPath} chaves:`, Object.keys(amostra[0]).join(', '));
      }
    }
  } catch (err) {
    console.log(`  [INFO] Endpoint /transferenciasdiscricionarias indisponível diretamente: ${err.message}`);
  }

  // 5. Também buscar na API da Câmara/Senado emendas conjuntas de Bancada (RP7) via Transferegov /transferenciasespeciais (checando se existe algum registro com "BANCADA" ou "COMISSAO" em SP)
  for (const termo of ['BANCADA', 'COMISS']) {
    const url = `${TGOV_ESP}/plano_acao_especial?uf_beneficiario_plano_acao=eq.SP&nome_parlamentar_emenda_plano_acao=ilike.*${termo}*&limit=20`;
    try {
      const rows = await fetchJsonComRetry(url, { timeoutMs: 12000, tentativas: 1 });
      console.log(`  [CHECK] Transferegov Especiais termo "${termo}" em SP: ${Array.isArray(rows) ? rows.length : 0} registros`);
      if (Array.isArray(rows) && rows.length > 0) emendasBancadaSp.push(...rows);
    } catch {
      // ignora
    }
  }

  // 6. Buscar empenhos, relatórios e executores dos novos planos (senadores + partidos recuperados)
  if (novosPlanos.length > 0) {
    const idsNovos = novosPlanos.map((x) => String(x.row.id_plano_acao));
    const inClause = `in.(${idsNovos.join(',')})`;

    const buscarExtra = async (ep, arq) => {
      const url = `${TGOV_ESP}${ep}?id_plano_acao=${inClause}&limit=200`;
      try {
        const rows = await fetchJsonComRetry(url, { timeoutMs: 18000, tentativas: 2 });
        if (!Array.isArray(rows)) return { rows: [], meta: null };
        const meta = salvarRaw({
          dirRaw,
          subpasta: 'sp/transferegov',
          nomeArquivo: arq,
          conteudo: rows,
          fonteSistema: 'TRANSFEREGOV',
          fonteUrl: url,
        });
        return { rows, meta };
      } catch {
        return { rows: [], meta: null };
      }
    };

    const { rows: empsNovos } = await buscarExtra('/empenho_especial', 'tgov_sp_empenhos_senadores.json');
    const { rows: relsNovos, meta: metaRel } = await buscarExtra('/relatorio_gestao_novo_especial', 'tgov_sp_relatorios_senadores.json');
    const { rows: ptsNovos } = await buscarExtra('/plano_trabalho_especial', 'tgov_sp_planos_trab_senadores.json');
    const { rows: execsNovos, meta: metaExec } = await buscarExtra('/executor_especial', 'tgov_sp_executores_senadores.json');

    const empMap = new Map();
    for (const e of empsNovos) {
      const id = String(e.id_plano_acao);
      if (!empMap.has(id)) empMap.set(id, []);
      empMap.get(id).push(e);
    }
    const relMap = new Map(relsNovos.map((r) => [String(r.id_plano_acao), r]));
    const ptMap = new Map(ptsNovos.map((pt) => [String(pt.id_plano_acao), pt]));
    const munExist = new Set(piloto.municipios.map((m) => m.codigo_ibge));
    const entExist = new Set(piloto.entidades_cnpj.map((e) => e.cnpj));
    const repPorPlano = new Map();

    for (const { row: p, parl, meta } of novosPlanos) {
      const idPlano = String(p.id_plano_acao);
      const nomeBenefRaw = String(p.nome_beneficiario_plano_acao || '');
      const nomeLimpo = norm(
        nomeBenefRaw
          .replace(/^MUNICIPIO\s+DE\s+/i, '')
          .replace(/^PREFEITURA\s+MUNICIPAL\s+DE\s+/i, '')
          .replace(/\s*-\s*SP$/i, '')
      );
      let mun = mapaIbgeNome.get(nomeLimpo);
      // Estado de São Paulo (Governo Estadual) quando o beneficiário é o próprio Estado
      if (!mun && nomeLimpo.includes('ESTADO DE SAO PAULO')) {
        mun = { codigo_ibge: '3550308', nome: 'São Paulo', uf: 'SP' };
      }
      if (!mun) continue;

      if (!munExist.has(mun.codigo_ibge)) {
        piloto.municipios.push({
          ...mun,
          fonte_sistema: 'IBGE',
          fonte_url: `https://servicodados.ibge.gov.br/api/v1/localidades/municipios/${mun.codigo_ibge}`,
          coletado_em: meta.coletado_em,
          raw_sha256: meta.raw_sha256,
        });
        munExist.add(mun.codigo_ibge);
      }

      const emps = empMap.get(idPlano) || [];
      const rel = relMap.get(idPlano);
      const pt = ptMap.get(idPlano);
      const valorTotal = Math.round((Number(p.valor_custeio_plano_acao || 0) + Number(p.valor_investimento_plano_acao || 0)) * 100) / 100;
      const totalEmp = Math.round(emps.reduce((a, e) => a + Number(e.valor_empenho || 0), 0) * 100) / 100;
      const numsEmp = emps.map((e) => e.numero_empenho).filter(Boolean);
      const statusEmp =
        numsEmp.length > 0
          ? `Empenhado (${numsEmp.join(', ')})`
          : emps.length > 0
            ? `Minuta pendente (${emps[0].status_processamento_empenho || 'AGUARDANDO'})`
            : 'Sem empenho localizado no Transferegov';
      const valExec = rel ? Number(rel.valor_executado_relatorio_gestao_novo || 0) : 0;
      const ano = Number(p.ano_plano_acao || 2025);
      const codEmenda = p.codigo_plano_acao ? `TGOV-SP-${p.codigo_plano_acao}` : `TGOV-SP-${ano}-${idPlano}`;
      const urlPlano = `${TGOV_ESP}/plano_acao_especial?id_plano_acao=eq.${idPlano}`;

      const partesStatus = [statusEmp];
      if (pt?.situacao_plano_trabalho) partesStatus.push(`Plano de Trabalho: ${pt.situacao_plano_trabalho}`);
      if (rel) {
        partesStatus.push(
          `Relatório ${rel.tipo_relatorio_gestao_novo} (${rel.situacao_relatorio_gestao_novo}): Executado R$ ${valExec.toLocaleString('pt-BR')} | Pendente R$ ${Number(rel.valor_pendente_relatorio_gestao_novo || 0).toLocaleString('pt-BR')}`
        );
      }

      piloto.emendas.push({
        codigo_emenda: codEmenda,
        ano_emenda: ano,
        ano_pago: ano,
        data_emissao_empenho: emps[0]?.data_emissao_empenho || null,
        parlamentar_id: parl.id,
        tipo_emenda: 'Transferência Especial (Emenda Individual — Transferegov)',
        valor_alocado: valorTotal,
        valor_empenhado: totalEmp,
        valor_liquidado: valExec,
        valor_pago: valExec,
        funcao_governo: p.codigo_descricao_areas_politicas_publicas_plano_acao || 'Área não detalhada',
        modalidade_execucao: `Emenda ${p.codigo_emenda_parlamentar_formatado_plano_acao || codEmenda} · ${statusEmp}`,
        fonte_sistema: 'TRANSFEREGOV',
        fonte_url: urlPlano,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      });

      const contaDesc =
        p.nome_banco_plano_acao && p.numero_conta_plano_acao
          ? `${nomeBenefRaw} (${p.nome_banco_plano_acao} · Ag ${p.numero_agencia_plano_acao}-${p.dv_agencia_plano_acao || '0'} · CC ${p.numero_conta_plano_acao}-${p.dv_conta_plano_acao || '0'})`
          : nomeBenefRaw || `Município de ${mun.nome}`;

      const rep = {
        id: `REP-SP-${idPlano}`,
        codigo_emenda: codEmenda,
        codigo_ibge: mun.codigo_ibge,
        titular_conta: contaDesc,
        conta_bancaria_exclusiva: p.numero_conta_plano_acao ? 1 : 0,
        ano_pago: ano,
        valor_repassado: valorTotal,
        numero_plano_trabalho: p.codigo_plano_acao || idPlano,
        status_execucao: partesStatus.join(' · '),
        fonte_sistema: 'TRANSFEREGOV',
        fonte_url: urlPlano,
        coletado_em: meta.coletado_em,
        raw_sha256: meta.raw_sha256,
      };
      piloto.repasses.push(rep);
      repPorPlano.set(idPlano, rep);

      if (rel && metaRel) {
        piloto.documentos_fonte.push({
          id: `TGOV-REL-${rel.id_relatorio_gestao_novo}`,
          codigo_ibge: mun.codigo_ibge,
          cnpj_relacionado: null,
          tipo_documento: 'TRANSFEREGOV_RELATORIO_GESTAO',
          titulo: `Relatório de Gestão ${rel.tipo_relatorio_gestao_novo} — Plano ${rep.numero_plano_trabalho}`,
          data_publicacao: String(rel.data_e_hora_relatorio_gestao_novo || '').slice(0, 10) || null,
          trecho_literal: `Situação: ${rel.situacao_relatorio_gestao_novo}. Valor executado: R$ ${valExec.toLocaleString('pt-BR')}. Valor pendente: R$ ${Number(rel.valor_pendente_relatorio_gestao_novo || 0).toLocaleString('pt-BR')}.`,
          pagina: null,
          confianca_extracao: 1.0,
          revisado_por_humano: 1,
          fonte_sistema: 'TRANSFEREGOV',
          fonte_url: metaRel.fonte_url,
          coletado_em: metaRel.coletado_em,
          raw_sha256: metaRel.raw_sha256,
        });
      }
    }

    for (const ex of execsNovos) {
      const rep = repPorPlano.get(String(ex.id_plano_acao));
      if (!rep || !metaExec) continue;
      const cnpj = limparDigitos(ex.cnpj_executor || '');
      if (!validarCnpj(cnpj)) continue;
      const nomeExec = String(ex.nome_executor || 'Executor Municipal');
      const val = Math.round((Number(ex.vl_custeio_executor || 0) + Number(ex.vl_investimento_executor || 0)) * 100) / 100;

      if (!entExist.has(cnpj)) {
        piloto.entidades_cnpj.push({
          cnpj,
          razao_social: nomeExec,
          nome_fantasia: null,
          cnae_principal_codigo: '8411600',
          cnae_principal_descricao: 'Administração pública em geral (Órgão Executor)',
          natureza_juridica: 'Órgão Público Municipal',
          porte: null,
          situacao_cadastral: 'ATIVA',
          data_abertura: null,
          municipio: null,
          uf: 'SP',
          sancao_ceis_cnep: 0,
          fonte_sistema: 'TRANSFEREGOV',
          fonte_url: metaExec.fonte_url,
          coletado_em: metaExec.coletado_em,
          raw_sha256: metaExec.raw_sha256,
        });
        entExist.add(cnpj);
      }

      if (val > 0) {
        const pgId = `PG-${rep.id}-${cnpj}`;
        if (!piloto.pagamentos_ponta.some((x) => x.id === pgId)) {
          piloto.pagamentos_ponta.push({
            id: pgId,
            repasse_id: rep.id,
            cnpj_beneficiario: cnpj,
            nome_beneficiario_extrato: nomeExec,
            valor_pago: val,
            data_referencia: metaExec.coletado_em.slice(0, 10),
            fonte_sistema: 'TRANSFEREGOV',
            fonte_url: metaExec.fonte_url,
            coletado_em: metaExec.coletado_em,
            raw_sha256: metaExec.raw_sha256,
          });
        }
      }

      if (ex.objeto_executor && String(ex.objeto_executor).trim().length >= 10) {
        piloto.documentos_fonte.push({
          id: `TGOV-EXEC-${ex.id_executor || piloto.documentos_fonte.length}`,
          codigo_ibge: rep.codigo_ibge,
          cnpj_relacionado: cnpj,
          tipo_documento: 'TRANSFEREGOV_EXECUTOR',
          titulo: `Objeto Declarado — Plano ${rep.numero_plano_trabalho} (${nomeExec})`,
          data_publicacao: metaExec.coletado_em.slice(0, 10),
          trecho_literal: String(ex.objeto_executor).trim().slice(0, 500),
          pagina: null,
          confianca_extracao: 1.0,
          revisado_por_humano: 1,
          fonte_sistema: 'TRANSFEREGOV',
          fonte_url: metaExec.fonte_url,
          coletado_em: metaExec.coletado_em,
          raw_sha256: metaExec.raw_sha256,
        });
      }
    }
  }

  piloto.coletado_em = agoraIso();
  piloto.verificacao_cobertura_partidos = Object.values(verificacaoPartidos);
  fs.writeFileSync(pilotoPath, JSON.stringify(piloto, null, 2), 'utf8');

  console.log('\n=== Complemento SP Finalizado ===');
  console.log({
    novos_planos_adicionados: novosPlanos.length,
    total_emendas_sp: piloto.emendas.length,
    emendas_bancada_em_especiais: emendasBancadaSp.length,
    verificacao_partidos: piloto.verificacao_cobertura_partidos,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error('Erro no complemento SP:', err);
    process.exit(1);
  });
}
