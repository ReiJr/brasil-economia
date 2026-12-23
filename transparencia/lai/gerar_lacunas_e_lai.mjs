import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { agoraIso, formatarCnpj, garantirDir } from '../conectores/util.mjs';

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function ehEntePublico(naturezaJuridica, cnaeCodigo) {
  const nat = String(naturezaJuridica || '').toLowerCase();
  const cnae = String(cnaeCodigo || '');
  return (
    nat.includes('município') ||
    nat.includes('municipio') ||
    nat.includes('órgão público') ||
    nat.includes('orgao publico') ||
    nat.includes('administração pública') ||
    cnae === '8411600'
  );
}

function montarMinutaLai({
  orgaoDestino,
  municipioNome,
  uf,
  codigoEmenda,
  anoEmenda,
  dataEmpenho,
  parlamentarNome,
  parlamentarPartido,
  valorRepasse,
  titularConta,
  numeroPlano,
  statusExecucao,
  pagamento = null,
  tipoLacuna,
}) {
  const saudacao = `À Ouvidoria / Serviço de Informação ao Cidadão (e-SIC) — ${orgaoDestino} (${municipioNome}/${uf})`;
  const autorLinha = `- Autor da emenda: ${parlamentarNome}${parlamentarPartido ? ` (${parlamentarPartido})` : ''} · Ano da emenda: ${anoEmenda}${dataEmpenho ? ` · Empenho emitido em: ${dataEmpenho}` : ''}`;

  if (tipoLacuna === 'SEM_CONTA_EXCLUSIVA') {
    return [
      saudacao,
      '',
      'Com fundamento na Lei nº 12.527/2011 (Lei de Acesso à Informação, art. 8º, § 3º, incisos II e III) e nas regras de rastreabilidade bancária da ADPF 854/STF e da Lei Complementar nº 210/2024, solicito esclarecimentos sobre a conta bancária vinculada à seguinte emenda parlamentar federal:',
      '',
      `- Referência da emenda/plano: ${codigoEmenda}${numeroPlano ? ` (Plano Transferegov: ${numeroPlano})` : ''}`,
      autorLinha,
      `- Valor previsto: ${formatarMoeda(valorRepasse)} · Titular informado: ${titularConta}`,
      '',
      'Solicito:',
      '1. Confirmação se já foi aberta conta bancária específica/exclusiva em banco oficial (Caixa ou Banco do Brasil) para movimentação deste recurso;',
      '2. Caso a conta já exista, o número da agência/conta pública ou o link do extrato/execução no Portal da Transparência em formato aberto (CSV/JSON);',
      '3. Situação atual da execução física e financeira dessa emenda.',
      '',
      'Observação: trata-se de consulta estritamente informativa para fins de transparência pública. Agradeço a colaboração.',
    ].join('\n');
  }

  if (tipoLacuna === 'SEM_EMPENHO_SIAFI') {
    return [
      'Ao Serviço de Informação ao Cidadão (Informa.BR) — Secretaria do Tesouro Nacional / Ministério da Gestão (Transferegov)',
      '',
      'Com fundamento na Lei nº 12.527/2011 (Lei de Acesso à Informação), solicito esclarecimentos sobre a situação de empenho da seguinte emenda parlamentar federal:',
      '',
      `- Referência da emenda/plano: ${codigoEmenda}${numeroPlano ? ` (Plano Transferegov: ${numeroPlano})` : ''}`,
      autorLinha,
      `- Município beneficiário: ${municipioNome}/${uf} · Valor alocado: ${formatarMoeda(valorRepasse)}`,
      '',
      'Solicito:',
      '1. Informar se existe impedimento técnico registrado (LC 210/2024) ou pendência de documentação do município que impeça a emissão da Nota de Empenho no SIAFI;',
      '2. Previsão ou status atualizado da liberação e do respectivo número de empenho.',
      '',
      'Observação: consulta estritamente informativa para fins de acompanhamento cívico. Agradeço a atenção.',
    ].join('\n');
  }

  if (tipoLacuna === 'SEM_CONTRATO_PNCP' && pagamento) {
    const cnpjFmt = formatarCnpj(pagamento.cnpj_beneficiario);
    return [
      saudacao,
      '',
      'Com fundamento na Lei nº 12.527/2011 (Lei de Acesso à Informação, art. 8º, § 3º, incisos II e III), solicito esclarecimentos e documentos públicos referentes à execução de recurso oriundo de emenda parlamentar federal:',
      '',
      `- Referência da emenda/repasse: ${codigoEmenda}`,
      autorLinha,
      `- Beneficiário listado na conta exclusiva: ${pagamento.nome_beneficiario_extrato} — CNPJ ${cnpjFmt}`,
      `- Valor pago registrado até ${pagamento.data_referencia}: ${formatarMoeda(pagamento.valor_pago)}`,
      '',
      'Solicito, em formato aberto (CSV/JSON) ou link direto no Portal da Transparência:',
      '1. Número do processo licitatório, dispensa, inexigibilidade ou credenciamento e do respectivo contrato/ata que amparou os pagamentos ao CNPJ acima;',
      '2. Caso o contrato já esteja publicado no PNCP, o respectivo número de controle PNCP ou link direto;',
      '3. Relação dos empenhos, liquidações e ordens de pagamento vinculados a essa despesa, com descrição resumida do objeto/serviço prestado.',
      '',
      'Observação: trata-se de pedido estritamente informativo voltado ao acompanhamento cívico da transparência ativa. Agradeço desde já a atenção.',
    ].join('\n');
  }

  return [
    saudacao,
    '',
    'Com fundamento na Lei nº 12.527/2011 (Lei de Acesso à Informação, art. 8º, § 3º, incisos II e III), solicito informações públicas em formato aberto (CSV/JSON) ou link direto no Portal da Transparência municipal referentes à execução da seguinte emenda parlamentar federal:',
    '',
    `- Referência da emenda/plano de ação: ${codigoEmenda}${numeroPlano ? ` (Plano de Ação Transferegov: ${numeroPlano})` : ''}`,
    autorLinha,
    `- Valor previsto: ${formatarMoeda(valorRepasse)} · Conta/Titular: ${titularConta}`,
    statusExecucao ? `- Situação registrada na base federal: ${statusExecucao}` : null,
    '',
    'Solicito:',
    '1. Relação das notas de empenho, liquidações e pagamentos realizados com os recursos dessa emenda (data, CNPJ do fornecedor privado contratado, razão social, objeto resumido e valor);',
    '2. Indicação dos respectivos processos licitatórios, contratos/atas e links no PNCP (quando aplicável);',
    '3. Caso o recurso ainda esteja em fase de licitação ou aguardando início de execução, confirmação dessa situação e previsão de divulgação em transparência ativa.',
    '',
    'Observação: trata-se de consulta estritamente informativa para fins de transparência pública. Agradeço a colaboração.',
  ]
    .filter((l) => l !== null)
    .join('\n');
}

export function gerarLacunasELai({
  caminhoDb = path.resolve('transparencia/dados/processed/radar_emendas.sqlite'),
  dirMinutas = path.resolve('transparencia/lai/minutas_geradas'),
  caminhoCanais = path.resolve('transparencia/dados/canais_lai_oficiais.json'),
  caminhoCatalogoUfs = path.resolve('transparencia/dados/catalogo_ufs_brasil.json'),
} = {}) {
  const db = new DatabaseSync(caminhoDb);
  const agora = agoraIso();
  const canais = fs.existsSync(caminhoCanais)
    ? JSON.parse(fs.readFileSync(caminhoCanais, 'utf8'))
    : { federal: { url: 'https://informabr.cgu.gov.br' }, municipios: {} };
  const catalogoUfs = fs.existsSync(caminhoCatalogoUfs)
    ? JSON.parse(fs.readFileSync(caminhoCatalogoUfs, 'utf8'))
    : {};
  const esicPorIbgeCapital = new Map();
  for (const ufInfo of Object.values(catalogoUfs)) {
    if (ufInfo?.capital_ibge && ufInfo?.esic_capital_url) {
      esicPorIbgeCapital.set(String(ufInfo.capital_ibge), ufInfo.esic_capital_url);
    }
  }

  db.exec('BEGIN; DELETE FROM pedidos_lai; DELETE FROM lacunas_transparencia;');

  const insLacuna = db.prepare(`
    INSERT INTO lacunas_transparencia
    (id, codigo_emenda, repasse_id, pagamento_id, codigo_ibge, tipo_lacuna, severidade,
     descricao_objetiva, hipoteses_legitimas, orgao_responsavel, canal_lai, detectado_em)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insLai = db.prepare(`
    INSERT INTO pedidos_lai
    (id, lacuna_id, orgao_destino, canal, email_destino, url_canal, email_parlamentar, assunto, minuta_texto, status, protocolo_oficial, criado_em, atualizado_em)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'rascunho_pendente_revisao', NULL, ?, ?)
  `);

  const repasses = db.prepare(`
    SELECT r.*, e.ano_emenda, e.data_emissao_empenho, e.valor_empenhado, e.valor_pago AS emenda_valor_pago,
           p.nome AS parlamentar_nome, p.partido AS parlamentar_partido, p.email_oficial AS parlamentar_email,
           m.nome AS municipio_nome, m.uf AS municipio_uf
    FROM repasses r
    JOIN emendas e ON e.codigo_emenda = r.codigo_emenda
    JOIN parlamentares p ON p.id = e.parlamentar_id
    JOIN municipios m ON m.codigo_ibge = r.codigo_ibge
  `).all();

  const lacunasCriadas = [];
  const minutasCriadas = [];

  const registrarMinuta = ({ lacunaId, orgaoDestino, canal, emailDestino, urlCanal, emailParl, assunto, minuta }) => {
    const laiId = `LAI-${lacunaId}`;
    insLai.run(
      laiId,
      lacunaId,
      orgaoDestino,
      canal,
      emailDestino || null,
      urlCanal || null,
      emailParl || null,
      assunto,
      minuta,
      agora,
      agora
    );
    minutasCriadas.push({ laiId, assunto, minuta, emailDestino, urlCanal, emailParl });
  };

  for (const rep of repasses) {
    const canalMunInfo = canais.municipios?.[rep.codigo_ibge] || null;
    const urlEsicResolvida = canalMunInfo?.url_esic || esicPorIbgeCapital.get(String(rep.codigo_ibge)) || null;
    const orgaoMunicipal = `Prefeitura Municipal de ${rep.municipio_nome}`;
    const canalMunicipal = urlEsicResolvida
      ? `e-SIC ${rep.municipio_nome} (${urlEsicResolvida.replace(/^https?:\/\//, '')})`
      : `e-SIC Municipal de ${rep.municipio_nome} (${rep.municipio_uf}) / Informa.BR`;
    const emailMun = canalMunInfo?.email_ouvidoria || null;
    const urlMun = urlEsicResolvida || canais.federal?.url || 'https://informabr.cgu.gov.br';

    const ctxComum = {
      orgaoDestino: orgaoMunicipal,
      municipioNome: rep.municipio_nome,
      uf: rep.municipio_uf,
      codigoEmenda: rep.codigo_emenda,
      anoEmenda: rep.ano_emenda,
      dataEmpenho: rep.data_emissao_empenho,
      parlamentarNome: rep.parlamentar_nome,
      parlamentarPartido: rep.parlamentar_partido,
      valorRepasse: rep.valor_repassado,
      titularConta: rep.titular_conta,
      numeroPlano: rep.numero_plano_trabalho,
      statusExecucao: rep.status_execucao,
    };

    // 1. Lacunas do ciclo do empenho
    if (Number(rep.valor_empenhado || 0) <= 0) {
      const lacunaId = `LAC-EMP-${rep.id}`;
      insLacuna.run(
        lacunaId,
        rep.codigo_emenda,
        rep.id,
        null,
        rep.codigo_ibge,
        'SEM_EMPENHO_SIAFI',
        'lacuna_critica',
        `Emenda de ${rep.parlamentar_nome}${rep.parlamentar_partido ? ` (${rep.parlamentar_partido})` : ''} (${rep.ano_emenda}, ${formatarMoeda(rep.valor_repassado)}) em ${rep.municipio_nome}/${rep.municipio_uf} sem Nota de Empenho emitida no Transferegov.`,
        'A emenda pode estar em análise técnica de impedimentos (LC 210/2024), aguardando liberação financeira pela STN ou com minuta ainda em processamento no SIAFI.',
        'Secretaria do Tesouro Nacional / MGI (Transferegov)',
        'Informa.BR (informabr.cgu.gov.br)',
        agora
      );
      lacunasCriadas.push(lacunaId);
      registrarMinuta({
        lacunaId,
        orgaoDestino: 'Secretaria do Tesouro Nacional / MGI (Transferegov)',
        canal: 'Informa.BR (Governo Federal)',
        emailDestino: null,
        urlCanal: canais.federal?.url || 'https://informabr.cgu.gov.br',
        emailParl: rep.parlamentar_email,
        assunto: `Situação de empenho da emenda ${rep.codigo_emenda} — ${rep.parlamentar_nome} (${rep.municipio_nome}/${rep.municipio_uf})`,
        minuta: montarMinutaLai({ ...ctxComum, tipoLacuna: 'SEM_EMPENHO_SIAFI' }),
      });
    } else if (Number(rep.emenda_valor_pago || 0) <= 0 && rep.fonte_sistema === 'TRANSFEREGOV') {
      const lacunaId = `LAC-EXEC-${rep.id}`;
      insLacuna.run(
        lacunaId,
        rep.codigo_emenda,
        rep.id,
        null,
        rep.codigo_ibge,
        'EMPENHO_SEM_EXECUCAO_DECLARADA',
        'info',
        `Empenho federal de ${formatarMoeda(rep.valor_empenhado)} (emenda ${rep.ano_emenda} de ${rep.parlamentar_nome}${rep.parlamentar_partido ? ` / ${rep.parlamentar_partido}` : ''}${rep.data_emissao_empenho ? `, empenhada em ${rep.data_emissao_empenho}` : ''}) ainda com execução declarada de R$ 0,00 em ${rep.municipio_nome}/${rep.municipio_uf}.`,
        'Emendas de 2025/2026 frequentemente entram em Restos a Pagar ou seguem em licitação/projeto básico antes da primeira medição e envio do relatório de gestão.',
        orgaoMunicipal,
        canalMunicipal,
        agora
      );
      lacunasCriadas.push(lacunaId);
    }

    // 2. Lacuna crítica: sem conta bancária exclusiva
    if (rep.conta_bancaria_exclusiva === 0) {
      const lacunaId = `LAC-CONTA-${rep.id}`;
      insLacuna.run(
        lacunaId,
        rep.codigo_emenda,
        rep.id,
        null,
        rep.codigo_ibge,
        'SEM_CONTA_EXCLUSIVA',
        'lacuna_critica',
        `Repasse de ${formatarMoeda(rep.valor_repassado)} (emenda ${rep.ano_emenda} de ${rep.parlamentar_nome}${rep.parlamentar_partido ? ` / ${rep.parlamentar_partido}` : ''}) para ${rep.municipio_nome}/${rep.municipio_uf} sem conta bancária exclusiva vinculada no painel federal.`,
        'Emendas ainda em fase inicial de abertura de conta específica na Caixa/BB ou em adequação cadastral no Transferegov.',
        orgaoMunicipal,
        canalMunicipal,
        agora
      );
      lacunasCriadas.push(lacunaId);
      registrarMinuta({
        lacunaId,
        orgaoDestino: orgaoMunicipal,
        canal: canalMunicipal,
        emailDestino: emailMun,
        urlCanal: urlMun,
        emailParl: rep.parlamentar_email,
        assunto: `Conta bancária exclusiva e execução da emenda ${rep.codigo_emenda} (${rep.municipio_nome}/${rep.municipio_uf})`,
        minuta: montarMinutaLai({ ...ctxComum, tipoLacuna: 'SEM_CONTA_EXCLUSIVA' }),
      });
    }

    const pagamentos = db.prepare(`
      SELECT p.*, c.cnae_principal_codigo, c.natureza_juridica
      FROM pagamentos_ponta p
      JOIN entidades_cnpj c ON c.cnpj = p.cnpj_beneficiario
      WHERE p.repasse_id = ?
    `).all(rep.id);

    const fornecedoresPrivados = pagamentos.filter(
      (pg) => !ehEntePublico(pg.natureza_juridica, pg.cnae_principal_codigo)
    );

    if (fornecedoresPrivados.length === 0) {
      const temExecutorPublico = pagamentos.length > 0;
      const tipoLacuna = temExecutorPublico ? 'SEM_FORNECEDOR_FINAL_PUBLICADO' : 'SEM_PAGAMENTOS_PONTA';
      const lacunaId = `LAC-PONTA-${rep.id}`;
      const descricao = temExecutorPublico
        ? `A base federal (Transferegov) identifica o órgão executor público (${pagamentos.map((p) => p.nome_beneficiario_extrato).join(', ')}) para a emenda ${rep.ano_emenda} de ${rep.parlamentar_nome}${rep.parlamentar_partido ? ` (${rep.parlamentar_partido})` : ''} (${formatarMoeda(rep.valor_repassado)}), mas não lista os CNPJs privados contratados na ponta.`
        : `O repasse de ${formatarMoeda(rep.valor_repassado)} (emenda ${rep.ano_emenda} de ${rep.parlamentar_nome}) para ${rep.municipio_nome}/${rep.municipio_uf} foi identificado, mas ainda não há lista detalhada de fornecedores pagos na ponta.`;

      insLacuna.run(
        lacunaId,
        rep.codigo_emenda,
        rep.id,
        null,
        rep.codigo_ibge,
        tipoLacuna,
        'atencao',
        descricao,
        'O recurso pode estar em licitação ou execução inicial zerada, ou os pagamentos a fornecedores podem constar apenas no Portal da Transparência municipal / TCE estadual sem vínculo direto com o código da emenda federal.',
        orgaoMunicipal,
        canalMunicipal,
        agora
      );
      lacunasCriadas.push(lacunaId);
      registrarMinuta({
        lacunaId,
        orgaoDestino: orgaoMunicipal,
        canal: canalMunicipal,
        emailDestino: emailMun,
        urlCanal: urlMun,
        emailParl: rep.parlamentar_email,
        assunto: `Fornecedores, empenhos e contratos da emenda ${rep.codigo_emenda} — ${rep.parlamentar_nome} (${rep.municipio_nome}/${rep.municipio_uf})`,
        minuta: montarMinutaLai({ ...ctxComum, tipoLacuna }),
      });
      continue;
    }

    // Agrupar pagamentos privados por CNPJ para evitar lacunas duplicadas no mesmo repasse
    const privadosPorCnpj = new Map();
    for (const pg of fornecedoresPrivados) {
      if (!privadosPorCnpj.has(pg.cnpj_beneficiario)) {
        privadosPorCnpj.set(pg.cnpj_beneficiario, {
          ...pg,
          qtd_docs: 1,
          valor_somado: Number(pg.valor_pago || 0),
        });
      } else {
        const agg = privadosPorCnpj.get(pg.cnpj_beneficiario);
        agg.qtd_docs += 1;
        agg.valor_somado = Math.round((agg.valor_somado + Number(pg.valor_pago || 0)) * 100) / 100;
      }
    }

    for (const pg of privadosPorCnpj.values()) {
      const contrato = db.prepare(`
        SELECT id FROM contratos_pncp
        WHERE cnpj_contratado = ?
        LIMIT 1
      `).get(pg.cnpj_beneficiario);

      const nomeLimpo = String(pg.nome_beneficiario_extrato || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
      const docResumo = pg.qtd_docs > 1 ? ` (${pg.qtd_docs} documentos somando ${formatarMoeda(pg.valor_somado)})` : ` (${formatarMoeda(pg.valor_pago)})`;

      if (!contrato) {
        const lacunaId = `LAC-PNCP-${rep.id}-${pg.cnpj_beneficiario}`;
        insLacuna.run(
          lacunaId,
          rep.codigo_emenda,
          rep.id,
          pg.id,
          rep.codigo_ibge,
          'SEM_CONTRATO_PNCP',
          'atencao',
          `Fornecedor ${nomeLimpo} (CNPJ ${formatarCnpj(pg.cnpj_beneficiario)})${docResumo} na emenda de ${rep.parlamentar_nome} ainda sem contrato vinculado no PNCP para ${rep.municipio_nome}/${rep.municipio_uf}.`,
          'A API pública do PNCP não permite busca direta por CNPJ do fornecedor (apenas paginação por município/data), ou o repasse pode ser termo de fomento/convênio/concessionária fora da Lei nº 14.133/2021.',
          orgaoMunicipal,
          canalMunicipal,
          agora
        );
        lacunasCriadas.push(lacunaId);
        registrarMinuta({
          lacunaId,
          orgaoDestino: orgaoMunicipal,
          canal: canalMunicipal,
          emailDestino: emailMun,
          urlCanal: urlMun,
          emailParl: rep.parlamentar_email,
          assunto: `Contrato e empenhos do pagamento ao CNPJ ${formatarCnpj(pg.cnpj_beneficiario)} — Emenda ${rep.codigo_emenda}`,
          minuta: montarMinutaLai({ ...ctxComum, pagamento: { ...pg, valor_pago: pg.valor_somado }, tipoLacuna: 'SEM_CONTRATO_PNCP' }),
        });
      }

      if (!pg.cnae_principal_codigo) {
        const lacunaId = `LAC-RFB-${rep.id}-${pg.cnpj_beneficiario}`;
        insLacuna.run(
          lacunaId,
          rep.codigo_emenda,
          rep.id,
          pg.id,
          rep.codigo_ibge,
          'CNPJ_SEM_ENRIQUECIMENTO_RFB',
          'info',
          `Pendência técnica interna (baixo impacto): o CNPJ ${formatarCnpj(pg.cnpj_beneficiario)} (${nomeLimpo}) já está identificado na emenda, faltando apenas rodar nossa consulta local de CNAE/QSA na BrasilAPI.`,
          'Não representa falha de transparência do órgão público; basta executar o conector local de enriquecimento na Receita Federal.',
          'Receita Federal / Dados Abertos CNPJ (tarefa interna)',
          'Execução local do conector cnpj_qsa.mjs (não exige LAI)',
          agora
        );
        lacunasCriadas.push(lacunaId);
      }
    }
  }

  db.exec('COMMIT;');
  db.close();

  garantirDir(dirMinutas);
  for (const arqAntigo of fs.readdirSync(dirMinutas).filter((f) => f.endsWith('.md'))) {
    fs.unlinkSync(path.join(dirMinutas, arqAntigo));
  }
  for (const m of minutasCriadas.slice(0, 30)) {
    const arq = path.join(dirMinutas, `${m.laiId}.md`);
    const contatos = [
      m.emailDestino ? `- E-mail oficial e-SIC/Ouvidoria: \`${m.emailDestino}\`` : null,
      m.urlCanal ? `- Portal oficial LAI/e-SIC: ${m.urlCanal}` : null,
      m.emailParl ? `- E-mail oficial do gabinete parlamentar (cópia/acompanhamento): \`${m.emailParl}\`` : null,
    ]
      .filter(Boolean)
      .join('\n');
    const conteudo = `# ${m.assunto}\n\n> Status: \`rascunho_pendente_revisao\` (revisar antes de protocolar)\n\n## Canais Oficiais Verificados\n${contatos}\n\n\`\`\`text\n${m.minuta}\n\`\`\`\n`;
    fs.writeFileSync(arq, conteudo, 'utf8');
  }

  return {
    totalLacunas: lacunasCriadas.length,
    totalMinutasLai: minutasCriadas.length,
    dirMinutas,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const res = gerarLacunasELai();
  console.log('Detecção de lacunas e geração de minutas LAI concluída:');
  console.log(JSON.stringify(res, null, 2));
}
