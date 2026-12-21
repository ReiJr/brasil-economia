import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  agoraIso,
  fetchJsonComRetry,
  limparDigitos,
  mascararCpfLgpd,
  salvarRaw,
  validarCnpj,
} from './util.mjs';

const TGOV_BASE = 'https://api.transferegov.gestao.gov.br/transferenciasespeciais';

async function main() {
  const dirRaw = path.resolve('transparencia/dados/raw');
  const pilotoPath = path.resolve('transparencia/dados/piloto_sp_real.json');
  const bruto2025Path = path.join(dirRaw, 'sp/transferegov/transferegov_sp_postgrest_2025.json');
  const bruto2024Path = path.join(dirRaw, 'sp/transferegov/transferegov_sp_postgrest_2024.json');

  const piloto = JSON.parse(fs.readFileSync(pilotoPath, 'utf8'));
  const planos2025 = fs.existsSync(bruto2025Path) ? JSON.parse(fs.readFileSync(bruto2025Path, 'utf8')) : [];
  const planos2024 = fs.existsSync(bruto2024Path) ? JSON.parse(fs.readFileSync(bruto2024Path, 'utf8')) : [];
  const todosPlanos = new Map([...planos2025, ...planos2024].map((p) => [String(p.id_plano_acao), p]));

  const idsPlanos = piloto.repasses.map((r) => r.id.replace('REP-SP-', ''));
  const inClause = `in.(${idsPlanos.join(',')})`;
  const repassePorPlano = new Map(piloto.repasses.map((r) => [r.id.replace('REP-SP-', ''), r]));

  const docsExtras = [];
  const entidadesMap = new Map();
  const pagamentos = [];
  const socios = [];

  // 1. Ler empenhos e relatórios de gestão já salvos (ou buscar se ausentes)
  const carregarOuBuscar = async (endpoint, arquivo) => {
    const caminho = path.join(dirRaw, 'sp/transferegov', arquivo);
    const url = `${TGOV_BASE}${endpoint}?id_plano_acao=${inClause}&limit=80`;
    if (fs.existsSync(caminho)) {
      const texto = fs.readFileSync(caminho, 'utf8');
      const meta = salvarRaw({
        dirRaw,
        subpasta: 'sp/transferegov',
        nomeArquivo: arquivo,
        conteudo: texto,
        fonteSistema: 'TRANSFEREGOV',
        fonteUrl: url,
      });
      return { rows: JSON.parse(texto), meta, url };
    }
    try {
      const rows = await fetchJsonComRetry(url, { timeoutMs: 18000, tentativas: 2 });
      if (!Array.isArray(rows)) return { rows: [], meta: null, url };
      const meta = salvarRaw({
        dirRaw,
        subpasta: 'sp/transferegov',
        nomeArquivo: arquivo,
        conteudo: rows,
        fonteSistema: 'TRANSFEREGOV',
        fonteUrl: url,
      });
      return { rows, meta, url };
    } catch (err) {
      console.warn(`  [AVISO] Transferegov ${endpoint}: ${err.message}`);
      return { rows: [], meta: null, url };
    }
  };

  const { rows: empenhos, meta: metaEmp } = await carregarOuBuscar('/empenho_especial', 'transferegov_sp_empenho_especial.json');
  const { rows: relatorios, meta: metaRel } = await carregarOuBuscar('/relatorio_gestao_novo_especial', 'transferegov_sp_relatorio_gestao_novo_especial.json');
  const { rows: planosTrab, meta: metaPt } = await carregarOuBuscar('/plano_trabalho_especial', 'transferegov_sp_plano_trabalho_especial.json');
  const { rows: executores, meta: metaExec } = await carregarOuBuscar('/executor_especial', 'transferegov_sp_executor_especial.json');
  const { rows: finalidades, meta: metaFin } = await carregarOuBuscar('/finalidade_especial', 'transferegov_sp_finalidade_especial.json');

  console.log({
    empenhos: empenhos.length,
    relatorios_gestao: relatorios.length,
    planos_trabalho: planosTrab.length,
    executores: executores.length,
    finalidades: finalidades.length,
  });

  // 2. Atualizar emendas e repasses com empenho real, relatório de gestão e conta bancária
  const empenhoPorPlano = new Map();
  for (const emp of empenhos) {
    const id = String(emp.id_plano_acao);
    if (!empenhoPorPlano.has(id)) empenhoPorPlano.set(id, []);
    empenhoPorPlano.get(id).push(emp);
  }
  const relatorioPorPlano = new Map(relatorios.map((r) => [String(r.id_plano_acao), r]));
  const ptPorPlano = new Map(planosTrab.map((pt) => [String(pt.id_plano_acao), pt]));

  for (const rep of piloto.repasses) {
    const idPlano = rep.id.replace('REP-SP-', '');
    const p = todosPlanos.get(idPlano);
    const em = piloto.emendas.find((e) => e.codigo_emenda === rep.codigo_emenda);
    const emps = empenhoPorPlano.get(idPlano) || [];
    const rel = relatorioPorPlano.get(idPlano);
    const pt = ptPorPlano.get(idPlano);

    if (p) {
      if (em && p.codigo_descricao_areas_politicas_publicas_plano_acao) {
        em.funcao_governo = p.codigo_descricao_areas_politicas_publicas_plano_acao;
      }
      if (em && p.codigo_emenda_parlamentar_formatado_plano_acao) {
        em.modalidade_execucao = `Emenda ${p.codigo_emenda_parlamentar_formatado_plano_acao} · Situação: ${p.situacao_plano_acao || 'Registrado'}`;
      }
      if (p.nome_banco_plano_acao && p.numero_conta_plano_acao) {
        rep.titular_conta = `${p.nome_beneficiario_plano_acao} (${p.nome_banco_plano_acao} · Ag ${p.numero_agencia_plano_acao}-${p.dv_agencia_plano_acao || '0'} · CC ${p.numero_conta_plano_acao}-${p.dv_conta_plano_acao || '0'})`;
      }
    }

    const totalEmpenhado = emps.reduce((acc, e) => acc + Number(e.valor_empenho || 0), 0);
    if (em && totalEmpenhado > 0) {
      em.valor_empenhado = Math.round(totalEmpenhado * 100) / 100;
    }

    const partesStatus = [];
    if (emps.length > 0) {
      const nums = emps.map((e) => e.numero_empenho || e.status_processamento_empenho).filter(Boolean).join(', ');
      partesStatus.push(`Empenho(s): ${nums}`);
    }
    if (rel) {
      const execVal = Number(rel.valor_executado_relatorio_gestao_novo || 0);
      const pendVal = Number(rel.valor_pendente_relatorio_gestao_novo || 0);
      partesStatus.push(
        `Relatório ${rel.tipo_relatorio_gestao_novo} (${rel.situacao_relatorio_gestao_novo}): Executado R$ ${execVal.toLocaleString('pt-BR')} | Pendente R$ ${pendVal.toLocaleString('pt-BR')}`
      );
      if (em) em.valor_pago = execVal;
    }
    if (pt?.situacao_plano_trabalho) {
      partesStatus.push(`Plano de Trabalho: ${pt.situacao_plano_trabalho}`);
    }
    if (partesStatus.length > 0) {
      rep.status_execucao = partesStatus.join(' · ');
    }
  }

  // 3. Processar executores reais (CNPJs executores dos planos de ação em SP)
  for (const ex of executores) {
    const rep = repassePorPlano.get(String(ex.id_plano_acao));
    if (!rep) continue;
    const cnpj = limparDigitos(ex.cnpj_executor || '');
    if (!validarCnpj(cnpj)) continue;

    const nomeExec = String(ex.nome_executor || 'Executor não informado');
    const valorExec = Math.round((Number(ex.vl_custeio_executor || 0) + Number(ex.vl_investimento_executor || 0)) * 100) / 100;

    if (!entidadesMap.has(cnpj)) {
      entidadesMap.set(cnpj, {
        cnpj,
        razao_social: nomeExec,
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
        fonte_sistema: 'TRANSFEREGOV',
        fonte_url: metaExec.fonte_url,
        coletado_em: metaExec.coletado_em,
        raw_sha256: metaExec.raw_sha256,
      });
    }

    if (valorExec > 0) {
      const pgId = `PG-${rep.id}-${cnpj}`;
      if (!pagamentos.some((x) => x.id === pgId)) {
        pagamentos.push({
          id: pgId,
          repasse_id: rep.id,
          cnpj_beneficiario: cnpj,
          nome_beneficiario_extrato: nomeExec,
          valor_pago: valorExec,
          data_referencia: metaExec.coletado_em.slice(0, 10),
          fonte_sistema: 'TRANSFEREGOV',
          fonte_url: metaExec.fonte_url,
          coletado_em: metaExec.coletado_em,
          raw_sha256: metaExec.raw_sha256,
        });
      }
    }

    if (ex.objeto_executor && String(ex.objeto_executor).trim().length >= 10) {
      docsExtras.push({
        id: `TGOV-EXEC-${ex.id_executor || docsExtras.length}`,
        codigo_ibge: rep.codigo_ibge,
        cnpj_relacionado: cnpj,
        tipo_documento: 'TRANSFEREGOV_EXECUTOR',
        titulo: `Objeto do Executor — Plano ${rep.numero_plano_trabalho} (${nomeExec})`,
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

  // 4. Registrar relatórios de gestão e finalidades como documentos oficiais rastreáveis
  for (const rel of relatorios) {
    const rep = repassePorPlano.get(String(rel.id_plano_acao));
    if (!rep || !metaRel) continue;
    docsExtras.push({
      id: `TGOV-REL-${rel.id_relatorio_gestao_novo}`,
      codigo_ibge: rep.codigo_ibge,
      cnpj_relacionado: null,
      tipo_documento: 'TRANSFEREGOV_RELATORIO_GESTAO',
      titulo: `Relatório de Gestão ${rel.tipo_relatorio_gestao_novo} — Plano ${rep.numero_plano_trabalho}`,
      data_publicacao: String(rel.data_e_hora_relatorio_gestao_novo || '').slice(0, 10) || null,
      trecho_literal: `Situação: ${rel.situacao_relatorio_gestao_novo}. Valor executado: R$ ${Number(rel.valor_executado_relatorio_gestao_novo || 0).toLocaleString('pt-BR')}. Valor pendente: R$ ${Number(rel.valor_pendente_relatorio_gestao_novo || 0).toLocaleString('pt-BR')}.`,
      pagina: null,
      confianca_extracao: 1.0,
      revisado_por_humano: 1,
      fonte_sistema: 'TRANSFEREGOV',
      fonte_url: metaRel.fonte_url,
      coletado_em: metaRel.coletado_em,
      raw_sha256: metaRel.raw_sha256,
    });
  }

  for (const fin of finalidades) {
    const rep = repassePorPlano.get(String(fin.id_plano_acao));
    if (!rep || !metaFin) continue;
    const desc = fin.cd_area_politica_publica_finalidade || fin.descricao_finalidade || JSON.stringify(fin).slice(0, 200);
    if (String(desc).length >= 10) {
      docsExtras.push({
        id: `TGOV-FIN-${fin.id_finalidade || docsExtras.length}`,
        codigo_ibge: rep.codigo_ibge,
        cnpj_relacionado: null,
        tipo_documento: 'TRANSFEREGOV_FINALIDADE',
        titulo: `Finalidade Declarada — Plano ${rep.numero_plano_trabalho}`,
        data_publicacao: metaFin.coletado_em.slice(0, 10),
        trecho_literal: String(desc).slice(0, 500),
        pagina: null,
        confianca_extracao: 1.0,
        revisado_por_humano: 1,
        fonte_sistema: 'TRANSFEREGOV',
        fonte_url: metaFin.fonte_url,
        coletado_em: metaFin.coletado_em,
        raw_sha256: metaFin.raw_sha256,
      });
    }
  }

  // 5. Enriquecer CNPJs executores reais via BrasilAPI (Receita Federal)
  const cnpjsAlvo = [...entidadesMap.keys()].slice(0, 15);
  for (const cnpj of cnpjsAlvo) {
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
      const atual = entidadesMap.get(cnpj);
      entidadesMap.set(cnpj, {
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
      console.log(`  [OK] BrasilAPI ${cnpj}: ${bruto.nome_fantasia || bruto.razao_social} (${bruto.cnae_fiscal_descricao || 's/CNAE'})`);
    } catch (err) {
      console.warn(`  [AVISO] BrasilAPI ${cnpj}: ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  piloto.coletado_em = agoraIso();
  piloto.entidades_cnpj = [...entidadesMap.values()];
  piloto.socios_qsa = socios;
  piloto.pagamentos_ponta = pagamentos;
  piloto.documentos_fonte = docsExtras;

  fs.writeFileSync(pilotoPath, JSON.stringify(piloto, null, 2), 'utf8');
  console.log('\n=== Piloto SP Atualizado ===');
  console.log({
    municipios: piloto.municipios.length,
    parlamentares: piloto.parlamentares.length,
    emendas: piloto.emendas.length,
    repasses: piloto.repasses.length,
    pagamentos_executores: piloto.pagamentos_ponta.length,
    entidades_cnpj: piloto.entidades_cnpj.length,
    socios_qsa: piloto.socios_qsa.length,
    documentos_fonte: piloto.documentos_fonte.length,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error('Erro ao enriquecer SP:', err);
    process.exit(1);
  });
}
