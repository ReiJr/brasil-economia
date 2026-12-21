(function () {
  const DATA = window.RADAR_EMENDAS_DATA;
  if (!DATA) {
    console.error('RADAR_EMENDAS_DATA não encontrado.');
    return;
  }

  const GLOSSARIO = [
    {
      termo: 'Emenda Individual / Transferência Especial ("Emenda Pix")',
      categoria: 'Origem Federal',
      o_que_e: 'Recurso do orçamento federal indicado por um deputado ou senador e transferido diretamente para a conta bancária do estado ou município, sem necessidade de convênio prévio.',
      importancia: 'Por dispensar convênio tradicional, exige plano de trabalho, conta bancária exclusiva e relatório de gestão para que a população saiba em que empresa e obra o dinheiro foi gasto.',
    },
    {
      termo: 'Nota de Empenho (SIAFI)',
      categoria: 'Estágio 1 da Despesa',
      o_que_e: 'Primeiro ato formal da execução orçamentária: o governo reserva o dinheiro no orçamento e cria a obrigação de pagamento condicionada à entrega do bem ou serviço.',
      importancia: 'Sem empenho gerado (lacuna SEM_EMPENHO_SIAFI), a emenda ainda está apenas no papel — pode estar travada por impedimento técnico (LC 210/2024) ou aguardando liberação financeira.',
    },
    {
      termo: 'Liquidação da Despesa',
      categoria: 'Estágio 2 da Despesa',
      o_que_e: 'Verificação formal feita pelo órgão público de que o serviço foi efetivamente prestado ou o produto foi entregue conforme contrato e nota fiscal.',
      importancia: 'É o principal ponto de controle contra pagamentos por obras ou serviços não entregues.',
    },
    {
      termo: 'Pagamento / Ordem Bancária',
      categoria: 'Estágio 3 da Despesa',
      o_que_e: 'Transferência efetiva do dinheiro da conta pública para a conta do fornecedor ou órgão executor após a liquidação.',
      importancia: 'Quando há empenho federal mas execução declarada de R$ 0,00 (EMPENHO_SEM_EXECUCAO_DECLARADA), o recurso ainda não saiu do papel ou o município ainda não prestou contas no sistema.',
    },
    {
      termo: 'Conta Bancária Exclusiva',
      categoria: 'Rastreabilidade',
      o_que_e: 'Conta específica aberta em banco público (Caixa ou Banco do Brasil) dedicada a receber apenas o dinheiro daquela emenda, sem misturar com o caixa geral da prefeitura.',
      importancia: 'Sem conta exclusiva (SEM_CONTA_EXCLUSIVA), o dinheiro se dilui no caixa comum e se torna quase impossível provar qual pagamento saiu da emenda.',
    },
    {
      termo: 'Órgão Executor Público vs. Fornecedor Privado (CNPJ)',
      categoria: 'Ponta Municipal',
      o_que_e: 'Na base federal do Transferegov, o "executor" costuma ser a própria Prefeitura ou uma Subprefeitura. Já o "fornecedor privado" é a empresa contratada por licitação para executar a obra ou prestar o serviço.',
      importancia: 'Quando a base federal para no órgão público (SEM_FORNECEDOR_FINAL_PUBLICADO), o cidadão precisa cruzar com o TCE estadual, o PNCP ou pedir via LAI quem foi realmente contratado.',
    },
    {
      termo: 'Relatório de Gestão (Transferegov)',
      categoria: 'Prestação de Contas',
      o_que_e: 'Documento parcial ou final enviado pelo município ao governo federal informando quanto já foi executado, quanto está pendente e o andamento do objeto.',
      importancia: 'Permite conferir se recursos milionários repassados há meses já se converteram em obra/serviço real ou seguem parados em conta.',
    },
    {
      termo: 'PNCP (Portal Nacional de Contratações Públicas)',
      categoria: 'Contratos e Licitações',
      o_que_e: 'Repositório nacional oficial de editais, atas, dispensas e contratos criados pela Nova Lei de Licitações (Lei nº 14.133/2021).',
      importancia: 'Sem o contrato localizado no PNCP (SEM_CONTRATO_PNCP), não dá para conferir publicamente o objeto contratado, a modalidade de licitação ou o preço unitário.',
    },
    {
      termo: 'CNAE e QSA (Receita Federal)',
      categoria: 'Identidade da Empresa',
      o_que_e: 'CNAE é o ramo principal de atividade da empresa; QSA é o Quadro de Sócios e Administradores (com CPFs mascarados pela LGPD).',
      importancia: 'Ajuda a entender rapidamente quem está por trás de um CNPJ — por exemplo, saber se uma razão social com nome de pessoa física é na verdade um laboratório clínico ou construtora.',
    },
    {
      termo: 'TCE-SP (API de Despesas por Secretaria)',
      categoria: 'Controle Estadual',
      o_que_e: 'Tribunal de Contas do Estado de São Paulo, que publica via API aberta os lançamentos de empenho, liquidação e pagamento de 644 municípios paulistas por órgão/secretaria.',
      importancia: 'É a ponte mais direta para acompanhar os gastos reais dentro das secretarias municipais e identificar os principais fornecedores contratados.',
    },
    {
      termo: 'Restos a Pagar (Emenda de 2025 executada em 2026)',
      categoria: 'Anos no Orçamento',
      o_que_e: 'Despesas empenhadas em um exercício financeiro (ex.: 2025) que não foram pagas até 31 de dezembro e passam a ser executadas e pagas no ano seguinte (ex.: 2026).',
      importancia: 'Explica por que uma emenda de 2024 ou 2025 aparece ativa em 2026 com licitações ou relatórios de gestão recentes — sem confundir execução plurianual com erro de calendário.',
    },
    {
      termo: 'LAI e e-SIC (Lei nº 12.527/2011)',
      categoria: 'Direito do Cidadão',
      o_que_e: 'Lei de Acesso à Informação: garante a qualquer cidadão o direito de pedir dados públicos sem precisar justificar o motivo, com prazo de resposta de 20 dias (prorrogável por 10).',
      importancia: 'O art. 8º, § 3º obriga os órgãos a disponibilizar dados em formato aberto legível por máquina (CSV/JSON), impulsionando a transparência ativa.',
    },
  ];

  const ROTULO_CURTO_LACUNA = {
    SEM_EMPENHO_SIAFI: 'Sem Empenho SIAFI',
    EMPENHO_SEM_EXECUCAO_DECLARADA: 'Sem execução declarada',
    SEM_FORNECEDOR_FINAL_PUBLICADO: 'Sem fornecedor privado',
    SEM_PAGAMENTOS_PONTA: 'Sem pagamentos na ponta',
    SEM_CONTRATO_PNCP: 'Sem contrato no PNCP',
    SEM_CONTA_EXCLUSIVA: 'Sem conta exclusiva',
    CNPJ_SEM_ENRIQUECIMENTO_RFB: 'CNPJ pendente (RFB)',
  };

  const IMPORTANCIA_LACUNA = {
    SEM_EMPENHO_SIAFI: 'Sem Nota de Empenho no SIAFI, a verba anunciada ainda não foi formalmente reservada para pagamento — pode estar parada por impedimento técnico ou bloqueio orçamentário.',
    EMPENHO_SEM_EXECUCAO_DECLARADA: 'Indica que a verba já foi empenhada pela União, mas ainda não consta valor executado no relatório de gestão municipal (recurso pode estar parado ou em licitação).',
    SEM_FORNECEDOR_FINAL_PUBLICADO: 'Sem a lista dos CNPJs privados pagos na ponta, o cidadão sabe qual prefeitura recebeu, mas não sabe qual empresa executou a obra ou serviço nem quanto custou.',
    SEM_CONTRATO_PNCP: 'Sem vínculo com o contrato no PNCP, não é possível auditar a licitação, a vigência nem o objeto contratado com o fornecedor.',
    SEM_CONTA_EXCLUSIVA: 'Sem conta bancária exclusiva integrada, o recurso se mistura ao caixa comum do município e perde rastreabilidade bancária.',
    CNPJ_SEM_ENRIQUECIMENTO_RFB: 'Sem o CNAE da Receita Federal, fica difícil saber o ramo real da empresa que recebeu o pagamento.',
  };

  const fmtMoeda = (v) =>
    Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const fmtCompacto = (v) => {
    const n = Number(v || 0);
    if (n >= 1e9) return `R$ ${(n / 1e9).toFixed(2).replace('.', ',')} bi`;
    if (n >= 1e6) return `R$ ${(n / 1e6).toFixed(2).replace('.', ',')} mi`;
    if (n >= 1e3) return `R$ ${(n / 1e3).toFixed(1).replace('.', ',')} mil`;
    return fmtMoeda(n);
  };

  const esc = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const elAnoPill = document.getElementById('sidebar-ano-corrente');
  const elChips = document.getElementById('context-chips');
  const elAviso = document.getElementById('aviso-metodologico');
  const elMeta = document.getElementById('meta-atualizacao');
  const elKpi = document.getElementById('kpi-grid');
  const elBarraEstados = document.getElementById('barra-estados-uf');
  const elFiltroUf = document.getElementById('filtro-uf');
  const elFiltroAno = document.getElementById('filtro-ano');
  const elFiltroPartido = document.getElementById('filtro-partido');
  const elFiltroMun = document.getElementById('filtro-municipio');
  const elFiltroParl = document.getElementById('filtro-parlamentar');
  const elFiltroOrdem = document.getElementById('filtro-ordem');
  const elFiltroBusca = document.getElementById('filtro-busca');
  const elTituloTab = document.getElementById('titulo-tabela-emendas');
  const elPaginacao = document.getElementById('paginacao-emendas');
  const elTabelaEmendas = document.getElementById('tabela-emendas');

  const elKpiBancada = document.getElementById('kpi-bancada');
  const elCardCoberturaPartidos = document.getElementById('card-cobertura-partidos');
  const elBancPartido = document.getElementById('bancada-partido');
  const elBancCargo = document.getElementById('bancada-cargo');
  const elBancEmendas = document.getElementById('bancada-emendas');
  const elBancBusca = document.getElementById('bancada-busca');
  const elTabelaBancada = document.getElementById('tabela-bancada');

  const elSeletorRepasse = document.getElementById('seletor-repasse');
  const elCardTrilha = document.getElementById('card-trilha');
  const elCardLacunasRep = document.getElementById('card-lacunas-repasse');
  const elCardDocs = document.getElementById('card-documentos');
  const elTabelaPagamentos = document.getElementById('tabela-pagamentos');

  const elFunil = document.getElementById('funil-empenho');
  const elFiltroCritLac = document.getElementById('filtro-criticidade-lacuna');
  const elFiltroTipoLac = document.getElementById('filtro-tipo-lacuna');
  const elFiltroBuscaLac = document.getElementById('filtro-busca-lacuna');
  const elListaLacunas = document.getElementById('lista-lacunas');

  const elFiltroSecMun = document.getElementById('filtro-sec-mun');
  const elCardCruzamentos = document.getElementById('card-cruzamentos-agente2');
  const elListaSecretarias = document.getElementById('lista-secretarias');

  const elFiltroGloss = document.getElementById('filtro-glossario');
  const elListaGloss = document.getElementById('lista-glossario');

  const btnAbrirGuiaAnos = document.getElementById('btn-abrir-guia-anos');
  const btnExportarJson = document.getElementById('btn-exportar-json');
  const btnExportarCsv = document.getElementById('btn-exportar-csv');

  const elVideoBadge = document.getElementById('video-scene-badge');
  const elVideoVisual = document.getElementById('video-visual');
  const elVideoCaption = document.getElementById('video-caption');
  const elVideoBar = document.getElementById('video-progress-bar');
  const elVideoCenaSel = document.getElementById('video-cena-select');
  const elVideoVozSel = document.getElementById('video-voz-select');
  const elVideoVel = document.getElementById('video-velocidade');
  const elVideoChkLeg = document.getElementById('video-toggle-legenda');
  const elVideoStatus = document.getElementById('video-voice-status');
  const btnVideoPlay = document.getElementById('btn-video-play');
  const btnVideoPause = document.getElementById('btn-video-pause');
  const btnVideoRestart = document.getElementById('btn-video-restart');
  const btnBaixarSrt = document.getElementById('btn-baixar-srt');

  const anoCorrente = DATA.meta.ano_corrente || 2026;
  const exercicios = (DATA.meta.exercicios_coletados || [2024, 2025, 2026]).slice().sort();
  const dataColetaFmt = new Date(DATA.meta.gerado_em).toLocaleDateString('pt-BR');

  elAnoPill.textContent = `Ano corrente: ${anoCorrente} · Exercícios ${exercicios[0]}–${exercicios[exercicios.length - 1]}`;
  elChips.innerHTML = `
    <span class="context-chip"><strong>Ano Corrente:</strong> ${esc(anoCorrente)}</span>
    <span class="context-chip"><strong>Exercícios Coletados:</strong> ${esc(exercicios.join(', '))}</span>
    <span class="context-chip"><strong>Última Coleta Oficial:</strong> ${esc(dataColetaFmt)}</span>
  `;
  elAviso.textContent = DATA.meta.aviso_metodologico;
  elMeta.textContent = `Compilado em ${new Date(DATA.meta.gerado_em).toLocaleString('pt-BR')} · Schema v${DATA.meta.versao_schema}`;

  // Estado
  let paginaAtual = 1;
  const ITENS_POR_PAGINA = 20;
  let ultimasLinhasFiltradas = [];
  let etapaFunilSelecionada = null;

  // Alternador de modo (Cidadão / Auditoria)
  document.getElementById('mode-toggle').addEventListener('click', (ev) => {
    const btn = ev.target.closest('.mode-btn');
    if (!btn) return;
    document.body.dataset.mode = btn.dataset.mode;
    document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
    renderLacunas();
    if (elSeletorRepasse.value) renderDetalheRepasse(elSeletorRepasse.value);
  });

  function ativarAba(tabId) {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const ativo = b.dataset.tab === tabId;
      b.classList.toggle('active', ativo);
      b.setAttribute('aria-selected', ativo ? 'true' : 'false');
    });
    document.querySelectorAll('.panel').forEach((p) => {
      p.classList.toggle('active', p.id === tabId);
    });
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => ativarAba(btn.dataset.tab));
  });

  const emendaPorCodigo = new Map(DATA.emendas.map((e) => [e.codigo_emenda, e]));
  const parlPorId = new Map(DATA.parlamentares.map((p) => [p.id, p]));

  // Popular UFs e Anos (multi-estado dinâmico)
  const catUfs = DATA.catalogo_ufs || {};
  const ufs = [...new Set(DATA.municipios.map((m) => m.uf))].sort();
  ufs.forEach((uf) => {
    const opt = document.createElement('option');
    opt.value = uf;
    const nomeUf = catUfs[uf]?.nome || uf;
    opt.textContent = `${uf} — ${nomeUf}`;
    elFiltroUf.appendChild(opt);
  });
  // Se houver vários estados completos (>2), começa em "Todos os estados" para visão nacional comparativa
  elFiltroUf.value = ufs.length > 2 ? '' : (ufs.includes('SP') ? 'SP' : '');

  function renderBarraEstados() {
    if (!elBarraEstados) return;
    const ufAtual = elFiltroUf.value;
    const resumoPorUf = new Map();
    for (const r of DATA.repasses) {
      const u = r.municipio_uf;
      if (!resumoPorUf.has(u)) resumoPorUf.set(u, { uf: u, qtd: 0, total: 0 });
      const it = resumoPorUf.get(u);
      it.qtd += 1;
      it.total += Number(r.valor_repassado || 0);
    }
    const listaUfs = [...resumoPorUf.values()].sort((a, b) => b.total - a.total);
    elBarraEstados.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <strong>Cobertura Multi-Estado (${listaUfs.length} UF(s) integradas · ${DATA.repasses.length} emendas · ${DATA.parlamentares.length} parlamentares)</strong>
        <span class="muted" style="font-size:0.8rem;">Clique em um estado para filtrar instantaneamente</span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="${ufAtual === '' ? 'btn-primary' : 'btn-secondary'} btn-uf-chip" data-uf="">
          Brasil (${listaUfs.length} UFs · ${DATA.repasses.length})
        </button>
        ${listaUfs
          .map(
            (u) => `
          <button type="button" class="${ufAtual === u.uf ? 'btn-primary' : 'btn-secondary'} btn-uf-chip" data-uf="${esc(u.uf)}">
            <strong>${esc(u.uf)}</strong> · ${esc(catUfs[u.uf]?.nome || u.uf)} (${u.qtd} · ${esc(fmtCompacto(u.total))})
          </button>`
          )
          .join('')}
      </div>
    `;
    elBarraEstados.querySelectorAll('.btn-uf-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        elFiltroUf.value = btn.dataset.uf;
        popularFiltrosPorUf();
        atualizarTudo();
      });
    });
  }

  exercicios
    .slice()
    .reverse()
    .forEach((ano) => {
      const opt = document.createElement('option');
      opt.value = String(ano);
      opt.textContent = ano === anoCorrente ? `${ano} (Ano Corrente)` : String(ano);
      elFiltroAno.appendChild(opt);
    });

  function popularFiltrosPorUf() {
    const ufAtual = elFiltroUf.value;
    const muns = DATA.municipios.filter((m) => !ufAtual || m.uf === ufAtual);
    const parls = DATA.parlamentares.filter((p) => !ufAtual || p.uf === ufAtual);
    const partidos = [...new Set(parls.map((p) => p.partido).filter(Boolean))].sort();

    elFiltroPartido.innerHTML = '<option value="">Todos os partidos</option>';
    elBancPartido.innerHTML = '<option value="">Todos os partidos</option>';
    partidos.forEach((sigla) => {
      const o1 = document.createElement('option');
      o1.value = sigla;
      o1.textContent = sigla;
      elFiltroPartido.appendChild(o1);

      const o2 = document.createElement('option');
      o2.value = sigla;
      o2.textContent = sigla;
      elBancPartido.appendChild(o2);
    });

    elFiltroMun.innerHTML = '<option value="">Todos os municípios</option>';
    muns.forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m.codigo_ibge;
      opt.textContent = `${m.nome} (${m.uf})`;
      elFiltroMun.appendChild(opt);
    });

    elFiltroParl.innerHTML = '<option value="">Todos os autores</option>';
    parls.forEach((p) => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.nome}${p.partido ? ` (${p.partido}-${p.uf})` : ''}`;
      elFiltroParl.appendChild(opt);
    });

    const repassesUf = DATA.repasses.filter((rep) => !ufAtual || rep.municipio_uf === ufAtual);
    elSeletorRepasse.innerHTML = '';
    repassesUf.forEach((rep) => {
      const em = emendaPorCodigo.get(rep.codigo_emenda);
      const opt = document.createElement('option');
      opt.value = rep.id;
      opt.textContent = `[${em?.ano_emenda}] ${rep.municipio_nome} (${rep.municipio_uf}) — ${fmtCompacto(rep.valor_repassado)} · ${em?.parlamentar_nome || ''}${em?.parlamentar_partido ? ` (${em.parlamentar_partido})` : ''}`;
      elSeletorRepasse.appendChild(opt);
    });
  }

  function obterRepassesFiltrados() {
    const uf = elFiltroUf.value;
    const ano = elFiltroAno.value;
    const partido = elFiltroPartido.value;
    const mun = elFiltroMun.value;
    const parl = elFiltroParl.value;
    const busca = elFiltroBusca.value.trim().toLowerCase();
    const ordem = elFiltroOrdem.value;

    const filtrados = DATA.repasses.filter((rep) => {
      const em = emendaPorCodigo.get(rep.codigo_emenda);
      if (uf && rep.municipio_uf !== uf) return false;
      if (ano && String(em?.ano_emenda) !== ano) return false;
      if (partido && em?.parlamentar_partido !== partido) return false;
      if (mun && rep.codigo_ibge !== mun) return false;
      if (parl && em?.parlamentar_id !== parl) return false;
      if (!busca) return true;

      const pags = DATA.pagamentos.filter((p) => p.repasse_id === rep.id);
      const texto = [
        rep.codigo_emenda,
        rep.municipio_nome,
        rep.municipio_uf,
        rep.titular_conta,
        rep.status_execucao,
        em?.parlamentar_nome,
        em?.parlamentar_partido,
        em?.funcao_governo,
        ...pags.flatMap((p) => [p.nome_beneficiario_extrato, p.nome_fantasia, p.cnpj_formatado, p.cnpj_beneficiario]),
      ]
        .join(' ')
        .toLowerCase();
      return texto.includes(busca);
    });

    filtrados.sort((a, b) => {
      const ea = emendaPorCodigo.get(a.codigo_emenda);
      const eb = emendaPorCodigo.get(b.codigo_emenda);
      if (ordem === 'valor_asc') return a.valor_repassado - b.valor_repassado;
      if (ordem === 'ano_desc') return (eb?.ano_emenda || 0) - (ea?.ano_emenda || 0) || b.valor_repassado - a.valor_repassado;
      if (ordem === 'mun_asc') return a.municipio_nome.localeCompare(b.municipio_nome, 'pt-BR');
      return b.valor_repassado - a.valor_repassado;
    });

    return filtrados;
  }

  function renderKpis(repassesFiltrados) {
    const idsRep = new Set(repassesFiltrados.map((x) => x.id));
    const muns = new Set(repassesFiltrados.map((x) => x.codigo_ibge));
    let totalPrevisto = 0;
    let totalEmpenhado = 0;
    let totalExecutado = 0;

    for (const rep of repassesFiltrados) {
      const em = emendaPorCodigo.get(rep.codigo_emenda);
      totalPrevisto += Number(rep.valor_repassado || 0);
      totalEmpenhado += Number(em?.valor_empenhado || 0);
      totalExecutado += Number(em?.valor_pago || 0);
    }

    const pctEmp = totalPrevisto > 0 ? ((totalEmpenhado / totalPrevisto) * 100).toFixed(1) : '0.0';
    const pctExec = totalPrevisto > 0 ? ((totalExecutado / totalPrevisto) * 100).toFixed(1) : '0.0';
    const lacs = DATA.lacunas.filter((l) => idsRep.has(l.repasse_id));
    const lacIds = new Set(lacs.map((l) => l.id));
    const minutas = DATA.pedidos_lai.filter((m) => lacIds.has(m.lacuna_id));

    const kpis = [
      { lbl: 'Emendas / Planos', val: String(repassesFiltrados.length), sub: `${muns.size} município(s) atendido(s)` },
      { lbl: 'Volume Previsto', val: fmtCompacto(totalPrevisto), sub: fmtMoeda(totalPrevisto) },
      { lbl: 'Empenhado (SIAFI)', val: fmtCompacto(totalEmpenhado), sub: `${pctEmp}% do previsto (${fmtMoeda(totalEmpenhado)})` },
      { lbl: 'Executado Declarado', val: fmtCompacto(totalExecutado), sub: `${pctExec}% em relatórios/extrato` },
      { lbl: 'Lacunas Detectadas', val: String(lacs.length), sub: `${minutas.length} minuta(s) LAI pronta(s)` },
    ];

    elKpi.innerHTML = kpis
      .map(
        (k) => `
        <div class="kpi">
          <div class="kpi-lbl">${esc(k.lbl)}</div>
          <div class="kpi-val">${esc(k.val)}</div>
          <div class="kpi-sub">${esc(k.sub)}</div>
        </div>
      `
      )
      .join('');
  }

  function verEmendasDoParlamentar(parlId) {
    const parl = parlPorId.get(parlId);
    if (parl?.uf && elFiltroUf.value !== parl.uf) {
      elFiltroUf.value = parl.uf;
      popularFiltrosPorUf();
    }
    // Limpa filtros residuais para evitar conflito (ex.: partido PSOL ou município antigo)
    elFiltroAno.value = '';
    elFiltroPartido.value = '';
    elFiltroMun.value = '';
    elFiltroBusca.value = '';
    elFiltroParl.value = parlId;
    paginaAtual = 1;
    renderTabelaEmendas();
    ativarAba('tab-visao');
    document.getElementById('tab-visao')?.scrollIntoView({ behavior: 'smooth' });
  }

  function abrirLacunasDaEmenda(codigoEmenda) {
    elFiltroCritLac.value = '';
    elFiltroTipoLac.value = '';
    elFiltroBuscaLac.value = codigoEmenda;
    renderLacunas();
    ativarAba('tab-lai');
    document.getElementById('tab-lai')?.scrollIntoView({ behavior: 'smooth' });
  }

  function renderTabelaEmendas() {
    ultimasLinhasFiltradas = obterRepassesFiltrados();
    renderKpis(ultimasLinhasFiltradas);

    const totalPaginas = Math.max(1, Math.ceil(ultimasLinhasFiltradas.length / ITENS_POR_PAGINA));
    if (paginaAtual > totalPaginas) paginaAtual = totalPaginas;
    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
    const fatia = ultimasLinhasFiltradas.slice(inicio, inicio + ITENS_POR_PAGINA);

    elTituloTab.textContent = `Emendas e Repasses Rastreados (${ultimasLinhasFiltradas.length} registro(s))`;
    elPaginacao.innerHTML = `
      <span>Página ${paginaAtual} de ${totalPaginas}</span>
      <button type="button" class="btn-secondary" id="pg-prev" ${paginaAtual <= 1 ? 'disabled' : ''}>Anterior</button>
      <button type="button" class="btn-secondary" id="pg-next" ${paginaAtual >= totalPaginas ? 'disabled' : ''}>Próxima</button>
    `;
    document.getElementById('pg-prev')?.addEventListener('click', () => {
      paginaAtual -= 1;
      renderTabelaEmendas();
    });
    document.getElementById('pg-next')?.addEventListener('click', () => {
      paginaAtual += 1;
      renderTabelaEmendas();
    });

    if (fatia.length === 0) {
      const partidoSel = elFiltroPartido.value;
      const parlSel = elFiltroParl.value ? parlPorId.get(elFiltroParl.value) : null;
      const parlsDoPartido = partidoSel
        ? DATA.parlamentares.filter((p) => p.partido === partidoSel && (!elFiltroUf.value || p.uf === elFiltroUf.value))
        : [];
      const motivoExtra = partidoSel
        ? `<div class="why-box" style="margin-top:8px;text-align:left;">
            <strong>Por que o partido ${esc(partidoSel)} (${parlsDoPartido.length} parlamentar(es) na bancada) aparece sem registros neste recorte?</strong><br/>
            Este recorte consulta a API pública de <strong>Transferências Especiais ("Emendas Pix" — Transferegov, 2024–2026)</strong>. Todos os parlamentares de ${esc(partidoSel)} em SP retornaram <strong>0 planos</strong> nessa modalidade. Isso ocorre quando:
            (1) o parlamentar/partido opta por alocar emendas individuais apenas por <strong>Finalidade Definida</strong> (Saúde/SUS, Educação ou Convênios tradicionais, fora do módulo "Emenda Pix");
            (2) o parlamentar esteve licenciado (ex.: cargo de Ministro/Secretário); ou
            (3) trata-se de <strong>Emendas Conjuntas (Bancada RP7 ou Comissões RP8)</strong>, que pela Constituição (Art. 166-A) <strong>não podem</strong> ser executadas como Transferência Especial e exigem consulta ao Portal da Transparência (CGU) ou Siga Brasil.
          </div>`
        : parlSel
          ? `<div class="why-box" style="margin-top:8px;text-align:left;">
              <strong>Por que ${esc(parlSel.nome)} (${esc(parlSel.partido || 'S/P')}) não possui registros neste filtro?</strong><br/>
              Verifique se há outro filtro ativo (como Ano ou Município) ou considere que este recorte cobre apenas <strong>Transferências Especiais ("Emendas Pix")</strong> — emendas via Fundo a Fundo (Saúde/Educação), Convênios e <strong>Emendas Conjuntas (Bancada RP7 / Comissão RP8)</strong> tramitam em outros módulos (CGU / Siga Brasil).
            </div>`
          : '';
      elTabelaEmendas.innerHTML = `<tr><td colspan="7" class="muted">Nenhum registro encontrado para os filtros aplicados.${motivoExtra}</td></tr>`;
      return;
    }

    elTabelaEmendas.innerHTML = fatia
      .map((rep) => {
        const em = emendaPorCodigo.get(rep.codigo_emenda);
        const lacs = DATA.lacunas.filter((l) => l.repasse_id === rep.id);
        const empVal = Number(em?.valor_empenhado || 0);
        const ehMinutaPendente = String(rep.status_execucao || '').includes('Minuta pendente');
        const badgeEmp =
          empVal > 0 && !ehMinutaPendente
            ? `<span class="badge badge-ok">Empenhado: ${esc(fmtCompacto(empVal))}</span>`
            : ehMinutaPendente
              ? `<span class="badge badge-warn">Minuta pendente (${esc(fmtCompacto(empVal))})</span>`
              : `<span class="badge badge-crit">Sem Empenho SIAFI</span>`;
        const partidoHtml = em?.parlamentar_partido
          ? ` <span class="badge badge-party">${esc(em.parlamentar_partido)}</span>`
          : '';
        const badgesLacDetalhe = lacs
          .map((l) => {
            const cls = l.severidade === 'lacuna_critica' ? 'badge-crit' : l.severidade === 'atencao' ? 'badge-warn' : 'badge-info';
            return `<span class="badge ${cls}">${esc(ROTULO_CURTO_LACUNA[l.tipo_lacuna] || l.tipo_lacuna)}</span>`;
          })
          .join(' ');
        const blocoStatusLac =
          lacs.length > 0
            ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:5px;">${badgesLacDetalhe}</div><button type="button" class="btn-secondary btn-ver-lacunas-emenda" style="padding:4px 8px;font-size:0.75rem;" data-emenda="${esc(rep.codigo_emenda)}">Abrir ${lacs.length} lacuna(s) &amp; LAI →</button>`
            : '<span class="badge badge-ok">Completo</span>';

        return `
          <tr>
            <td>
              <strong>${esc(rep.codigo_emenda)}</strong><br/>
              <span class="badge badge-info">${esc(em?.ano_emenda)}</span>
              <span class="muted"> ${esc(em?.funcao_governo || '')}</span>
            </td>
            <td>
              <strong>${esc(em?.parlamentar_nome || '—')}</strong>${partidoHtml}<br/>
              <span class="muted">${esc(em?.parlamentar_cargo || '')}</span>
            </td>
            <td>
              <strong>${esc(rep.municipio_nome)} (${esc(rep.municipio_uf)})</strong><br/>
              <span class="muted">${esc(rep.titular_conta)}</span>
            </td>
            <td>
              <strong>${esc(fmtMoeda(rep.valor_repassado))}</strong><br/>
              ${badgeEmp}
            </td>
            <td>${blocoStatusLac}</td>
            <td class="audit-only">
              <div class="muted">${esc(rep.fonte_sistema)} · IBGE ${esc(rep.codigo_ibge)}</div>
              <a href="${esc(rep.fonte_url)}" target="_blank" rel="noopener noreferrer">Endpoint oficial</a>
              <div class="muted"><code>${esc(rep.raw_sha256.slice(0, 10))}…</code></div>
            </td>
            <td><button type="button" class="btn-secondary btn-ver-repasse" data-repasse="${esc(rep.id)}">Inspecionar</button></td>
          </tr>
        `;
      })
      .join('');

    elTabelaEmendas.querySelectorAll('.btn-ver-repasse').forEach((btn) => {
      btn.addEventListener('click', () => {
        elSeletorRepasse.value = btn.dataset.repasse;
        renderDetalheRepasse(btn.dataset.repasse);
        ativarAba('tab-detalhe');
      });
    });

    elTabelaEmendas.querySelectorAll('.btn-ver-lacunas-emenda').forEach((btn) => {
      btn.addEventListener('click', () => abrirLacunasDaEmenda(btn.dataset.emenda));
    });
  }

  // ABA 2: BANCADA & PARTIDOS
  function renderBancada() {
    const uf = elFiltroUf.value;
    const partido = elBancPartido.value;
    const cargo = elBancCargo.value;
    const modoEm = elBancEmendas.value;
    const busca = elBancBusca.value.trim().toLowerCase();

    const statsPorParl = new Map();
    for (const em of DATA.emendas) {
      if (!statsPorParl.has(em.parlamentar_id)) {
        statsPorParl.set(em.parlamentar_id, { qtd: 0, previsto: 0, empenhado: 0 });
      }
      const st = statsPorParl.get(em.parlamentar_id);
      st.qtd += 1;
      st.previsto += Number(em.valor_alocado || 0);
      st.empenhado += Number(em.valor_empenhado || 0);
    }

    const lista = DATA.parlamentares.filter((p) => {
      if (uf && p.uf !== uf) return false;
      if (partido && p.partido !== partido) return false;
      if (cargo && !String(p.cargo || '').includes(cargo)) return false;
      const st = statsPorParl.get(p.id) || { qtd: 0 };
      if (modoEm === 'com_emendas' && st.qtd === 0) return false;
      if (modoEm === 'em_exercicio' && p.em_exercicio !== 1) return false;
      if (busca && !`${p.nome} ${p.partido || ''} ${p.cargo || ''}`.toLowerCase().includes(busca)) return false;
      return true;
    });

    const partidosDistintos = new Set(lista.map((p) => p.partido).filter(Boolean)).size;
    const comEmendas = lista.filter((p) => (statsPorParl.get(p.id)?.qtd || 0) > 0).length;
    const emExercicio = lista.filter((p) => p.em_exercicio === 1).length;

    elKpiBancada.innerHTML = [
      { lbl: 'Parlamentares Listados', val: String(lista.length), sub: `${emExercicio} em exercício atual` },
      { lbl: 'Partidos Representados', val: String(partidosDistintos), sub: 'Dados oficiais Câmara + Senado' },
      { lbl: 'Com Emendas no Recorte', val: String(comEmendas), sub: 'Transferências Especiais 2024–2026' },
    ]
      .map((k) => `<div class="kpi"><div class="kpi-lbl">${esc(k.lbl)}</div><div class="kpi-val">${esc(k.val)}</div><div class="kpi-sub">${esc(k.sub)}</div></div>`)
      .join('');

    const todosDaUf = DATA.parlamentares.filter((p) => !uf || p.uf === uf);
    const resumoPorPartido = new Map();
    for (const p of todosDaUf) {
      const sig = p.partido || 'S/P';
      if (!resumoPorPartido.has(sig)) resumoPorPartido.set(sig, { sigla: sig, parls: 0, emendas: 0 });
      const item = resumoPorPartido.get(sig);
      item.parls += 1;
      item.emendas += statsPorParl.get(p.id)?.qtd || 0;
    }
    const partidosSemDados = [...resumoPorPartido.values()].filter((x) => x.emendas === 0).sort((a, b) => b.parls - a.parls);
    const chipsSemDados = partidosSemDados
      .map((x) => `<span class="badge badge-warn">${esc(x.sigla)} (${x.parls} parl. · 0 emendas no recorte)</span>`)
      .join(' ');

    const licenciadosComEmendas = lista.filter((p) => p.em_exercicio !== 1 && (statsPorParl.get(p.id)?.qtd || 0) > 0);
    const avisoLicenciados =
      licenciadosComEmendas.length > 0
        ? `<div style="margin:6px 0;"><strong>Inclui parlamentares licenciados / 57ª Legislatura com emendas (${licenciadosComEmendas.length}):</strong> ${licenciadosComEmendas
            .map((p) => `<span class="badge badge-info">${esc(p.nome)} (${esc(p.partido || 'S/P')})</span>`)
            .join(' ')}</div>`
        : '';

    elCardCoberturaPartidos.innerHTML = `
      <strong>Transparência da Cobertura (Transferegov + API Oficial da CGU Ativa):</strong>
      <p style="margin:6px 0;">
        Este painel combina <strong>Transferências Especiais ("Emendas Pix" — Transferegov, 2024–2026)</strong> com a <strong>API do Portal da Transparência (CGU)</strong>, incluindo <strong>Emendas com Finalidade Definida</strong> (Saúde, Educação, Convênios — cobrindo PSOL, NOVO, PCdoB e Senadores), <strong>Emendas Conjuntas da Bancada de SP (RP7)</strong> e checagem <strong>CEIS/CNEP</strong>.
      </p>
      ${avisoLicenciados}
      ${
        partidosSemDados.length > 0
          ? `<div style="margin:6px 0;"><strong>Partidos ainda sem registros neste recorte:</strong> ${chipsSemDados}</div>
             <p class="muted" style="margin:4px 0;"><strong>Por quê?</strong> Parlamentares podem ter estado licenciados em cargos no Poder Executivo (ex.: Ministérios) ou sem emendas liquidadas no período consultado.</p>`
          : '<p class="muted" style="margin:4px 0;">Todos os partidos representados na UF possuem emendas integradas neste recorte.</p>'
      }
    `;

    elTabelaBancada.innerHTML = lista
      .map((p) => {
        const st = statsPorParl.get(p.id) || { qtd: 0, previsto: 0, empenhado: 0 };
        const perfilLink = p.url_perfil
          ? `<a href="${esc(p.url_perfil)}" target="_blank" rel="noopener noreferrer">Perfil oficial</a>`
          : '<span class="muted">—</span>';
        const badgeLic =
          p.em_exercicio !== 1
            ? ' <span class="badge badge-info" title="Parlamentar licenciado ou fora de exercício atual na 57ª Legislatura">Licenciado / 57ª Leg.</span>'
            : '';
        return `
          <tr>
            <td><strong>${esc(p.nome)}</strong>${badgeLic}</td>
            <td><span class="badge badge-party">${esc(p.partido || 'S/P')}</span> <span class="muted">${esc(p.uf || '')}</span></td>
            <td>${esc(p.cargo)}</td>
            <td>${st.qtd > 0 ? `<span class="badge badge-ok">${st.qtd} emenda(s)</span>` : '<span class="muted">0 neste recorte</span>'}</td>
            <td>
              <strong>${esc(fmtCompacto(st.previsto))}</strong><br/>
              <span class="muted">Empenhado: ${esc(fmtCompacto(st.empenhado))}</span>
            </td>
            <td class="audit-only">
              ${perfilLink}
              ${p.email_oficial ? `<div class="muted">${esc(p.email_oficial)}</div>` : ''}
            </td>
            <td>
              <button type="button" class="btn-secondary btn-filtrar-parl" data-parl="${esc(p.id)}" ${st.qtd === 0 ? 'disabled' : ''}>Ver emendas</button>
            </td>
          </tr>
        `;
      })
      .join('');

    elTabelaBancada.querySelectorAll('.btn-filtrar-parl').forEach((btn) => {
      btn.addEventListener('click', () => verEmendasDoParlamentar(btn.dataset.parl));
    });
  }

  // ABA 3: RASTRO & FORNECEDORES
  function renderDetalheRepasse(repasseId) {
    const rep = DATA.repasses.find((x) => x.id === repasseId) || DATA.repasses[0];
    if (!rep) return;
    const em = emendaPorCodigo.get(rep.codigo_emenda);
    const parl = em ? parlPorId.get(em.parlamentar_id) : null;
    const pags = DATA.pagamentos.filter((p) => p.repasse_id === rep.id);
    const contratosMun = DATA.contratos.filter((c) => c.codigo_ibge === rep.codigo_ibge);
    const docsRep = (DATA.documentos || []).filter(
      (d) =>
        d.codigo_ibge === rep.codigo_ibge &&
        (!rep.numero_plano_trabalho || d.titulo.includes(rep.numero_plano_trabalho))
    );

    const empVal = Number(em?.valor_empenhado || 0);
    const execVal = Number(em?.valor_pago || 0);
    const ehMinutaPendente = String(rep.status_execucao || '').includes('Minuta pendente');
    const lacsRep = DATA.lacunas.filter((l) => l.repasse_id === rep.id);
    const minutaPorLac = new Map(DATA.pedidos_lai.map((p) => [p.lacuna_id, p]));
    const qtdMinutasRep = lacsRep.filter((l) => minutaPorLac.has(l.id)).length;

    elCardTrilha.innerHTML = `
      <h3>${esc(rep.municipio_nome)} (${esc(rep.municipio_uf)}) — ${esc(fmtMoeda(rep.valor_repassado))} <span class="badge badge-info">Ano ${esc(em?.ano_emenda)}</span></h3>
      <p class="muted">
        Autor: <strong>${esc(em?.parlamentar_nome)}</strong>
        ${em?.parlamentar_partido ? `<span class="badge badge-party">${esc(em.parlamentar_partido)}</span>` : ''}
        ${parl?.url_perfil ? `· <a href="${esc(parl.url_perfil)}" target="_blank" rel="noopener noreferrer">Perfil oficial</a>` : ''}
        · <a href="${esc(rep.fonte_url)}" target="_blank" rel="noopener noreferrer">Fonte oficial (${esc(rep.fonte_sistema)})</a>
      </p>
      ${rep.status_execucao ? `<p class="muted" style="margin-top:6px;"><strong>Situação do empenho e gestão:</strong> ${esc(rep.status_execucao)}</p>` : ''}
      <div class="trilha-grid">
        <div class="trilha-step">
          <strong>1. Emenda / Alocação</strong>
          <span class="badge badge-ok">${esc(fmtMoeda(rep.valor_repassado))}</span>
          <p class="muted">${esc(em?.funcao_governo || '')}</p>
        </div>
        <div class="trilha-step">
          <strong>2. Empenho Federal (SIAFI)</strong>
          <span class="badge ${empVal > 0 && !ehMinutaPendente ? 'badge-ok' : ehMinutaPendente ? 'badge-warn' : 'badge-crit'}">${empVal > 0 && !ehMinutaPendente ? fmtMoeda(empVal) : ehMinutaPendente ? `Minuta pendente (${fmtMoeda(empVal)})` : 'Sem Empenho'}</span>
          <p class="muted">${ehMinutaPendente ? `Minuta criada em ${esc(em?.data_emissao_empenho || 's/d')} (aguardando geração da Nota de Empenho)` : empVal > 0 ? (em?.data_emissao_empenho ? `Emitido em ${esc(em.data_emissao_empenho)}` : 'Nota de empenho registrada') : 'Aguardando emissão de empenho'}</p>
        </div>
        <div class="trilha-step">
          <strong>3. Execução Declarada</strong>
          <span class="badge ${execVal > 0 ? 'badge-ok' : 'badge-warn'}">${esc(fmtMoeda(execVal))}</span>
          <p class="muted">${execVal > 0 ? 'Reportado em gestão/extrato' : 'Sem execução reportada ainda'}</p>
        </div>
        <div class="trilha-step">
          <strong>4. Conta Exclusiva</strong>
          <span class="badge ${rep.conta_bancaria_exclusiva ? 'badge-ok' : 'badge-crit'}">${rep.conta_bancaria_exclusiva ? 'Vinculada' : 'Ausente'}</span>
          <p class="muted">${esc(rep.titular_conta)}</p>
        </div>
      </div>
      <p class="muted audit-only" style="margin-top:10px;">
        Plano: <code>${esc(rep.numero_plano_trabalho || '—')}</code> · IBGE: <code>${esc(rep.codigo_ibge)}</code> · Coleta: <code>${esc(rep.coletado_em)}</code> · SHA-256: <code>${esc(rep.raw_sha256.slice(0, 16))}…</code>
      </p>
    `;

    // Card dedicado mostrando exatamente QUAIS são as lacunas deste repasse + botão direto para LAI
    const modoAuditoriaAtual = document.body.dataset.mode === 'auditoria';
    const lacsRepVisiveis = modoAuditoriaAtual
      ? lacsRep
      : lacsRep.filter((l) => l.tipo_lacuna !== 'CNPJ_SEM_ENRIQUECIMENTO_RFB');
    const qtdTecnicasOcultasRep = lacsRep.length - lacsRepVisiveis.length;

    if (lacsRepVisiveis.length > 0 || qtdTecnicasOcultasRep > 0) {
      elCardLacunasRep.style.display = 'block';
      const rotSev = { lacuna_critica: 'CRÍTICA', atencao: 'ATENÇÃO', info: 'BAIXA / TÉCNICA' };
      elCardLacunasRep.innerHTML = `
        <div class="card-header-row">
          <div>
            <h3>Lacunas Identificadas Neste Repasse (${lacsRepVisiveis.length})</h3>
            <p class="muted" style="margin:2px 0 0;">${qtdMinutasRep} minuta(s) de pedido LAI pronta(s)${qtdTecnicasOcultasRep > 0 ? ` · ${qtdTecnicasOcultasRep} pendência(s) técnica(s) interna(s) oculta(s) no Modo Cidadão (ative Auditoria para ver)` : ''}.</p>
          </div>
          <button type="button" class="btn-primary" id="btn-detalhe-ir-lai">Abrir Lacunas &amp; Minutas LAI desta emenda →</button>
        </div>
        <div class="stack" style="gap:8px;margin-top:10px;">
          ${lacsRepVisiveis
            .map((l) => {
              const cls = l.severidade === 'lacuna_critica' ? 'badge-crit' : l.severidade === 'atencao' ? 'badge-warn' : 'badge-info';
              return `
                <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;background:#f8fafc;">
                  <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;">
                    <strong>${esc(ROTULO_CURTO_LACUNA[l.tipo_lacuna] || l.tipo_lacuna)} <span class="muted audit-only">(${esc(l.tipo_lacuna)})</span></strong>
                    <span class="badge ${cls}">${esc(rotSev[l.severidade] || l.severidade)}</span>
                  </div>
                  <p class="muted" style="margin:4px 0 0;">${esc(l.descricao_objetiva)}</p>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
      document.getElementById('btn-detalhe-ir-lai')?.addEventListener('click', () => abrirLacunasDaEmenda(rep.codigo_emenda));
    } else {
      elCardLacunasRep.style.display = 'none';
      elCardLacunasRep.innerHTML = '';
    }

    if (docsRep.length > 0) {
      elCardDocs.style.display = 'block';
      elCardDocs.innerHTML = `
        <h3>Documentos Oficiais Vinculados (${docsRep.length})</h3>
        <div class="stack">
          ${docsRep
            .map(
              (d) => `
              <div style="border-left:3px solid #1d4ed8;padding-left:12px;">
                <strong>${esc(d.titulo)}</strong> <span class="badge badge-info">${esc(d.tipo_documento)}</span>
                <p style="margin:4px 0;">${esc(d.trecho_literal)}</p>
                <p class="muted" style="margin:0;">
                  Data: ${esc(d.data_publicacao || 's/d')} ·
                  <a href="${esc(d.fonte_url)}" target="_blank" rel="noopener noreferrer">Abrir endpoint oficial</a>
                </p>
              </div>
            `
            )
            .join('')}
        </div>
      `;
    } else {
      elCardDocs.style.display = 'none';
      elCardDocs.innerHTML = '';
    }

    if (pags.length === 0) {
      elTabelaPagamentos.innerHTML = `
        <tr>
          <td colspan="5" class="muted">
            Ainda não há executores ou fornecedores detalhados para este repasse.
            <button type="button" class="btn-secondary" id="btn-pag-ir-lai" style="margin-left:8px;">Abrir Lacunas &amp; Minuta LAI desta emenda →</button>
          </td>
        </tr>
      `;
      document.getElementById('btn-pag-ir-lai')?.addEventListener('click', () => abrirLacunasDaEmenda(rep.codigo_emenda));
      return;
    }

    elTabelaPagamentos.innerHTML = pags
      .map((pg) => {
        const ehPublico =
          (pg.natureza_juridica || '').toLowerCase().includes('município') ||
          (pg.natureza_juridica || '').toLowerCase().includes('órgão público') ||
          String(pg.cnae_principal_codigo || '') === '8411600';
        const contrato =
          contratosMun.find((c) => c.cnpj_contratado === pg.cnpj_beneficiario) ||
          DATA.contratos.find((c) => c.cnpj_contratado === pg.cnpj_beneficiario);

        return `
          <tr>
            <td>
              <strong>${esc(pg.nome_beneficiario_extrato)}</strong><br/>
              <span class="badge ${ehPublico ? 'badge-info' : 'badge-ok'}">${ehPublico ? 'Órgão Executor Público' : 'CNPJ (Pessoa Jurídica)'}</span>
              <span class="muted"> ${esc(pg.cnpj_formatado)}</span>
            </td>
            <td>
              ${pg.nome_fantasia ? `<div><strong>Nome Fantasia:</strong> ${esc(pg.nome_fantasia)}</div>` : ''}
              ${pg.cnae_principal_descricao ? `<span class="badge badge-ok">CNAE ${esc(pg.cnae_principal_codigo)}</span> ${esc(pg.cnae_principal_descricao)}` : '<span class="badge badge-info">CNAE pendente (BrasilAPI)</span>'}
            </td>
            <td><strong>${esc(fmtMoeda(pg.valor_pago))}</strong></td>
            <td>
              ${contrato ? `<a href="${esc(contrato.fonte_url)}" target="_blank" rel="noopener noreferrer">Ver contrato PNCP</a>` : ehPublico ? '<span class="badge badge-info">Fornecedores finais via e-SIC / TCE-SP</span>' : '<span class="badge badge-warn">Não localizado no PNCP</span>'}
            </td>
            <td class="audit-only">
              <div class="muted">${esc(pg.fonte_sistema)}</div>
              <a href="${esc(pg.fonte_url)}" target="_blank" rel="noopener noreferrer">Fonte</a>
              <div class="muted"><code>${esc(pg.raw_sha256.slice(0, 12))}…</code></div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  // ABA 4: LACUNAS DE EMPENHO & LAI
  function ehFornecedorPrivado(p) {
    return (
      !(p.natureza_juridica || '').toLowerCase().includes('município') &&
      !(p.natureza_juridica || '').toLowerCase().includes('órgão público') &&
      String(p.cnae_principal_codigo || '') !== '8411600'
    );
  }

  function renderLacunas() {
    const uf = elFiltroUf.value;
    const crit = elFiltroCritLac.value;
    const tipo = elFiltroTipoLac.value;
    const busca = elFiltroBuscaLac.value.trim().toLowerCase();

    const repassesUf = DATA.repasses.filter((r) => !uf || r.municipio_uf === uf);
    const total = repassesUf.length || 1;
    const listaComEmpenho = repassesUf.filter((r) => Number(emendaPorCodigo.get(r.codigo_emenda)?.valor_empenhado || 0) > 0);
    const listaComExec = repassesUf.filter((r) => Number(emendaPorCodigo.get(r.codigo_emenda)?.valor_pago || 0) > 0);
    const listaComFornecedorPriv = repassesUf.filter((r) =>
      DATA.pagamentos.some((p) => p.repasse_id === r.id && ehFornecedorPrivado(p))
    );

    const etapas = [
      { id: 'alocadas', titulo: '1. Alocadas no Orçamento', lista: repassesUf, desc: 'Emendas identificadas na base federal' },
      { id: 'empenho', titulo: '2. Com Empenho SIAFI', lista: listaComEmpenho, desc: 'Reserva formal criada na STN' },
      { id: 'execucao', titulo: '3. Com Execução Reportada', lista: listaComExec, desc: 'Valor executado > R$ 0 em relatório/extrato' },
      { id: 'fornecedor_privado', titulo: '4. Com Fornecedor Privado', lista: listaComFornecedorPriv, desc: 'CNPJ da empresa final visível na base' },
    ];

    const etapaAtivaObj = etapas.find((e) => e.id === etapaFunilSelecionada) || null;
    let drawerHtml = '';
    if (etapaAtivaObj) {
      const linhasDrawer = etapaAtivaObj.lista
        .slice(0, 40)
        .map((rep) => {
          const em = emendaPorCodigo.get(rep.codigo_emenda);
          const privs = DATA.pagamentos.filter((p) => p.repasse_id === rep.id && ehFornecedorPrivado(p));
          const nomesPriv = [...new Set(privs.map((p) => p.nome_fantasia || p.razao_social || p.nome_beneficiario_extrato))].slice(0, 3);
          return `
            <tr>
              <td><strong>${esc(rep.codigo_emenda)}</strong> <span class="badge badge-info">${esc(em?.ano_emenda)}</span></td>
              <td><strong>${esc(em?.parlamentar_nome || '—')}</strong> ${em?.parlamentar_partido ? `<span class="badge badge-party">${esc(em.parlamentar_partido)}</span>` : ''}</td>
              <td>${esc(rep.municipio_nome)} (${esc(rep.municipio_uf)})</td>
              <td><strong>${esc(fmtMoeda(rep.valor_repassado))}</strong></td>
              <td>${nomesPriv.length > 0 ? nomesPriv.map((n) => `<span class="badge badge-ok">✓ ${esc(n)}</span>`).join(' ') : '<span class="muted">—</span>'}</td>
              <td><button type="button" class="btn-secondary btn-drawer-rastro" data-repasse="${esc(rep.id)}">Ver rastro</button></td>
            </tr>
          `;
        })
        .join('');

      drawerHtml = `
        <div class="funil-drawer">
          <div class="card-header-row">
            <div>
              <strong>Emendas em "${esc(etapaAtivaObj.titulo)}" (${etapaAtivaObj.lista.length})</strong>
              <span class="muted">${etapaAtivaObj.lista.length > 40 ? ' · exibindo as 40 primeiras' : ''}</span>
            </div>
            <button type="button" class="btn-secondary" id="btn-fechar-funil-drawer">Fechar lista</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Emenda / Ano</th>
                  <th>Autor &amp; Partido</th>
                  <th>Município</th>
                  <th>Valor</th>
                  <th>Fornecedores Privados (CNPJ)</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>${linhasDrawer || '<tr><td colspan="6" class="muted">Nenhuma emenda nesta etapa.</td></tr>'}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    elFunil.innerHTML = `
      <h3>Dashboard do Funil de Transparência (${esc(uf || 'Todos os Estados')})</h3>
      <p class="muted">Clique em qualquer cartão abaixo para listar <strong>exatamente quais emendas</strong> estão naquela etapa (por exemplo, clique no cartão <strong>4. Com Fornecedor Privado</strong>).</p>
      <div class="funil-grid">
        ${etapas
          .map((e) => {
            const pct = Math.round((e.lista.length / total) * 100);
            const ativo = etapaFunilSelecionada === e.id;
            return `
              <button type="button" class="funil-step funil-btn ${ativo ? 'active' : ''}" data-etapa="${esc(e.id)}">
                <strong>${esc(e.titulo)}</strong>
                <div><span style="font-size:1.15rem;font-weight:700;">${e.lista.length}</span> <span class="muted">(${pct}%)</span></div>
                <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
                <div class="muted" style="margin-top:4px;">${esc(e.desc)}</div>
                <div style="margin-top:6px;font-size:0.74rem;font-weight:600;color:#1d4ed8;">${ativo ? '▼ Ocultar lista' : '▶ Clique para listar emendas'}</div>
              </button>
            `;
          })
          .join('')}
      </div>
      ${drawerHtml}
    `;

    elFunil.querySelectorAll('.funil-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        etapaFunilSelecionada = etapaFunilSelecionada === btn.dataset.etapa ? null : btn.dataset.etapa;
        renderLacunas();
      });
    });
    document.getElementById('btn-fechar-funil-drawer')?.addEventListener('click', () => {
      etapaFunilSelecionada = null;
      renderLacunas();
    });
    elFunil.querySelectorAll('.btn-drawer-rastro').forEach((btn) => {
      btn.addEventListener('click', () => {
        elSeletorRepasse.value = btn.dataset.repasse;
        renderDetalheRepasse(btn.dataset.repasse);
        ativarAba('tab-detalhe');
      });
    });

    const minutaPorLacuna = new Map(DATA.pedidos_lai.map((p) => [p.lacuna_id, p]));
    const modoAuditoria = document.body.dataset.mode === 'auditoria';
    let ocultasTecnicas = 0;

    const lacunasFiltradas = DATA.lacunas.filter((l) => {
      if (uf && l.municipio_uf !== uf) return false;
      if (crit && l.severidade !== crit) return false;
      if (tipo && l.tipo_lacuna !== tipo) return false;
      // No Modo Cidadão (sem filtro explícito por info/técnica), oculta pendências internas de baixa severidade (CNPJ pendente RFB)
      if (!modoAuditoria && !crit && !tipo && l.tipo_lacuna === 'CNPJ_SEM_ENRIQUECIMENTO_RFB') {
        ocultasTecnicas += 1;
        return false;
      }
      if (
        busca &&
        !`${l.municipio_nome} ${l.codigo_emenda} ${l.descricao_objetiva} ${l.tipo_lacuna} ${l.parlamentar_nome || ''} ${l.parlamentar_partido || ''} ${l.ano_emenda || ''}`
          .toLowerCase()
          .includes(busca)
      ) {
        return false;
      }
      return true;
    });

    if (lacunasFiltradas.length === 0) {
      elListaLacunas.innerHTML = '<div class="card muted">Nenhuma lacuna encontrada para os filtros selecionados.</div>';
      return;
    }

    const rotuloSev = {
      lacuna_critica: 'CRÍTICA',
      atencao: 'ATENÇÃO',
      info: 'BAIXA / TÉCNICA',
    };

    const avisoFiltroAtivo =
      busca || crit || tipo || ocultasTecnicas > 0
        ? `<div class="card notice-soft" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;">
            <span>Exibindo <strong>${lacunasFiltradas.length}</strong> lacuna(s)${busca ? ` para <code>${esc(elFiltroBuscaLac.value.trim())}</code>` : ''}${ocultasTecnicas > 0 ? ` · <em>${ocultasTecnicas} pendência(s) técnica(s) interna(s) (CNPJ/RFB) oculta(s) no Modo Cidadão — ative Auditoria para ver</em>` : ''}.</span>
            ${busca || crit || tipo ? '<button type="button" class="btn-secondary" id="btn-limpar-filtro-lacuna">Mostrar todas as lacunas</button>' : ''}
          </div>`
        : '';

    const repPorId = new Map(DATA.repasses.map((r) => [r.id, r]));
    const pagPorId = new Map(DATA.pagamentos.map((p) => [p.id, p]));

    elListaLacunas.innerHTML = avisoFiltroAtivo + lacunasFiltradas
      .slice(0, 60)
      .map((lac) => {
        const minuta = minutaPorLacuna.get(lac.id);
        const rep = lac.repasse_id ? repPorId.get(lac.repasse_id) : null;
        const pagAlvo = lac.pagamento_id ? pagPorId.get(lac.pagamento_id) : null;
        const em = emendaPorCodigo.get(lac.codigo_emenda);
        const sevClass =
          lac.severidade === 'lacuna_critica'
            ? 'badge-crit'
            : lac.severidade === 'atencao'
              ? 'badge-warn'
              : 'badge-info';
        const importancia = IMPORTANCIA_LACUNA[lac.tipo_lacuna] || 'A ausência dessa etapa reduz a visibilidade do uso final do recurso público.';

        // Checklist exato ("tickizinhos") para a VISÃO CIDADÃ — conferindo pelo CNPJ específico do pagamento!
        const temEmpenho = Number(em?.valor_empenhado || 0) > 0;
        const temConta = rep ? Boolean(rep.conta_bancaria_exclusiva) : true;
        const pagsRepPriv = rep ? DATA.pagamentos.filter((p) => p.repasse_id === rep.id && ehFornecedorPrivado(p)) : [];
        const temFornPriv = pagsRepPriv.length > 0;
        const temContratoPncpExato = pagAlvo
          ? DATA.contratos.some((c) => c.cnpj_contratado === pagAlvo.cnpj_beneficiario)
          : pagsRepPriv.some((p) => DATA.contratos.some((c) => c.cnpj_contratado === p.cnpj_beneficiario));

        const checklistCidadaoHtml = `
          <div class="citizen-checks" aria-label="Resumo rápido de verificação">
            <span class="chk-pill chk-ok">✓ Emenda e Autor</span>
            <span class="chk-pill ${temEmpenho ? 'chk-ok' : 'chk-crit'}">${temEmpenho ? '✓' : '✗'} Empenho SIAFI</span>
            <span class="chk-pill ${temConta ? 'chk-ok' : 'chk-crit'}">${temConta ? '✓' : '✗'} Conta Exclusiva</span>
            <span class="chk-pill ${temFornPriv ? 'chk-ok' : 'chk-miss'}">${temFornPriv ? '✓ Fornecedor (CNPJ) encontrado' : '✗ Sem Fornecedor (CNPJ) na base federal'}</span>
            <span class="chk-pill ${temContratoPncpExato ? 'chk-ok' : 'chk-pending'}">${temContratoPncpExato ? '✓ Contrato PNCP vinculado' : '— Contrato PNCP não vinculado a este CNPJ'}</span>
          </div>
        `;

        // Classificação explícita da CAUSA da ausência: Não existe na fonte vs. Limitação/Erro técnico de API vs. Não consultado
        const auds = DATA.auditoria_buscas || [];
        const audFed = auds.find((a) => a.codigo_emenda === lac.codigo_emenda && (a.fonte_sistema === 'TRANSFEREGOV' || a.fonte_sistema === 'CGU_TRANSPARENCIA'));
        const audCguDoc = auds.find((a) => a.codigo_emenda === lac.codigo_emenda && a.fonte_sistema === 'CGU_EMENDAS_DOCUMENTOS');
        const audTce = auds.find((a) => a.codigo_ibge === lac.codigo_ibge && a.fonte_sistema === 'TCE_SP');
        const audQd = auds.find((a) => a.codigo_ibge === lac.codigo_ibge && a.fonte_sistema === 'QUERIDO_DIARIO');
        const audPncp = auds.find((a) => a.codigo_ibge === lac.codigo_ibge && a.fonte_sistema === 'PNCP');

        let badgeOrigemFalta = '';
        let resumoBuscaCidadao = '';
        if (lac.tipo_lacuna === 'SEM_CONTRATO_PNCP') {
          const pncpComErro = audPncp?.status_busca === 'ERRO_TECNICO_FONTE';
          badgeOrigemFalta = pncpComErro
            ? '<span class="badge badge-crit">⚠ Falha técnica na API do PNCP</span>'
            : '<span class="badge badge-info">⚠ Limitação de API (PNCP sem filtro direto por CNPJ)</span>';
          resumoBuscaCidadao = pncpComErro
            ? 'A API do PNCP retornou erro técnico nesta coleta — não significa que o contrato não exista.'
            : 'O fornecedor (CNPJ) já foi identificado na CGU/TCU, mas a API pública do PNCP só pagina por município/data (sem busca direta por CNPJ) — não significa que o contrato não exista no PNCP.';
        } else if (lac.tipo_lacuna === 'SEM_FORNECEDOR_FINAL_PUBLICADO' || lac.tipo_lacuna === 'SEM_PAGAMENTOS_PONTA') {
          badgeOrigemFalta = '<span class="badge badge-warn">○ Não consta na fonte federal consultada</span>';
          resumoBuscaCidadao =
            'Consultamos a base federal oficial e ela não publica esse campo (vai apenas até a prefeitura/órgão executor) — o CNPJ privado só consta no extrato do Painel TCU ou no portal da prefeitura via LAI.';
        } else if (lac.tipo_lacuna === 'SEM_CONTA_EXCLUSIVA' || lac.tipo_lacuna === 'SEM_EMPENHO_SIAFI') {
          badgeOrigemFalta = '<span class="badge badge-warn">○ Ausente na fonte federal consultada</span>';
          resumoBuscaCidadao =
            'Consultamos a API oficial do Transferegov/CGU e este campo realmente veio vazio/zerado até a data da coleta.';
        } else if (lac.tipo_lacuna === 'CNPJ_SEM_ENRIQUECIMENTO_RFB') {
          badgeOrigemFalta = '<span class="badge badge-unsearched">— Ainda não consultado na BrasilAPI</span>';
          resumoBuscaCidadao = 'Este CNPJ ainda aguarda execução do conector local da Receita Federal (BrasilAPI).';
        } else {
          badgeOrigemFalta = '<span class="badge badge-info">○ Confirmado na fonte federal</span>';
          resumoBuscaCidadao = lac.hipoteses_legitimas;
        }

        let blocoContatos = '';
        if (minuta) {
          const mailtoAssunto = encodeURIComponent(minuta.assunto || 'Pedido via Lei de Acesso à Informação');
          const mailtoCorpo = encodeURIComponent(minuta.minuta_texto || '');
          const linhaEmailOrgao = minuta.email_destino
            ? `<div class="contact-row"><strong>E-mail oficial (e-SIC / Ouvidoria):</strong> <code>${esc(minuta.email_destino)}</code> <a class="btn-secondary" href="mailto:${esc(minuta.email_destino)}?subject=${mailtoAssunto}&body=${mailtoCorpo}">Abrir e-mail</a></div>`
            : `<div class="contact-row"><span class="muted">Este município centraliza pedidos LAI em formulário web (sem e-mail direto listado).</span></div>`;
          const linhaPortal = minuta.url_canal
            ? `<div class="contact-row"><strong>Portal oficial LAI:</strong> <a href="${esc(minuta.url_canal)}" target="_blank" rel="noopener noreferrer">${esc(minuta.url_canal)}</a></div>`
            : '';
          const linhaParl = minuta.email_parlamentar
            ? `<div class="contact-row"><strong>E-mail oficial do gabinete (${esc(lac.parlamentar_nome)}):</strong> <code>${esc(minuta.email_parlamentar)}</code> <a class="btn-secondary" href="mailto:${esc(minuta.email_parlamentar)}?subject=${mailtoAssunto}&body=${mailtoCorpo}">Cobrar gabinete</a></div>`
            : '';
          blocoContatos = `<div class="contact-box"><strong>Canais Oficiais Verificados para Envio / Cobrança:</strong>${linhaEmailOrgao}${linhaPortal}${linhaParl}</div>`;
        }

        const blocoMinuta = minuta
          ? `
            <details style="margin-top:10px;">
              <summary style="cursor:pointer;font-weight:600;color:#1d4ed8;">Ver minuta pronta de pedido LAI e endereços oficiais (${esc(minuta.canal)})</summary>
              ${blocoContatos}
              <pre class="minuta-pre" id="minuta-${esc(minuta.id)}">${esc(minuta.minuta_texto)}</pre>
              <button type="button" class="btn-primary btn-copiar" data-target="minuta-${esc(minuta.id)}">Copiar minuta para revisão humana</button>
            </details>
          `
          : '';

        const btnRastro = lac.repasse_id
          ? `<button type="button" class="btn-secondary btn-ir-repasse" data-repasse="${esc(lac.repasse_id)}">Ver rastro</button>`
          : '';

        // Matriz técnica detalhada de 4 fontes -> EXCLUSIVA DO MODO AUDITORIA (.audit-only)
        const pillStatus = (st, labelOk, labelZero, labelErr, labelNao) => {
          if (st === 'BUSCADO_ENCONTRADO') return `<span class="badge badge-ok">✓ ${esc(labelOk)}</span>`;
          if (st === 'BUSCADO_NAO_ENCONTRADO') return `<span class="badge badge-warn">○ ${esc(labelZero)}</span>`;
          if (st === 'ERRO_TECNICO_FONTE') return `<span class="badge badge-crit">⚠ ${esc(labelErr)}</span>`;
          return `<span class="badge badge-unsearched">— ${esc(labelNao)}</span>`;
        };

        const matrizBuscaAuditoriaHtml = `
          <div class="search-audit-box audit-only">
            <strong>Auditoria Técnica de Fontes (Buscado vs. Não consultado):</strong>
            <div class="search-audit-grid">
              <div class="search-audit-item">
                <div><strong>1. Base Federal (Transferegov / CGU)</strong></div>
                ${pillStatus(audFed?.status_busca || 'BUSCADO_NAO_ENCONTRADO', 'Encontrado', 'Buscado: API sem CNPJ privado', 'Erro API', 'Não consultado')}
                <div class="muted" style="font-size:0.75rem;margin-top:2px;">${esc(audFed?.detalhe || 'Schema da API federal registra apenas órgão público executor.')}</div>
              </div>
              <div class="search-audit-item">
                <div><strong>2. CGU Documentos (/emendas/documentos)</strong></div>
                ${pillStatus(audCguDoc?.status_busca, `Buscado: ${audCguDoc?.qtd_registros || 0} doc(s)`, 'Buscado: 0 docs', 'Erro API CGU', 'Ainda não consultado')}
                <div class="muted" style="font-size:0.75rem;margin-top:2px;">${esc(audCguDoc?.detalhe || 'Emenda fora da amostra profunda de documentos CGU até o momento.')}</div>
              </div>
              <div class="search-audit-item">
                <div><strong>3. Tribunal de Contas (${esc(catUfs[lac.municipio_uf]?.tce_nome || `TCE-${lac.municipio_uf}`)})</strong></div>
                ${
                  lac.municipio_uf !== 'SP'
                    ? `<span class="badge badge-info">○ Portal estadual (${esc(catUfs[lac.municipio_uf]?.tce_nome || `TCE-${lac.municipio_uf}`)})</span><div class="muted" style="font-size:0.75rem;margin-top:2px;">Consulta estadual automática integrada ao TCE-SP; em ${esc(lac.municipio_uf)}, consulte diretamente ${catUfs[lac.municipio_uf]?.tce_url ? `<a href="${esc(catUfs[lac.municipio_uf].tce_url)}" target="_blank" rel="noopener noreferrer">${esc(catUfs[lac.municipio_uf].tce_nome)}</a>` : 'o portal do TCE estadual'}.</div>`
                    : lac.codigo_ibge === '3550308'
                      ? String(rep?.titular_conta || '').toLowerCase().includes('nacional')
                        ? '<span class="badge badge-info">○ Execução Federal (não municipal)</span><div class="muted" style="font-size:0.75rem;margin-top:2px;">Recurso executado por órgão/autarquia federal (SIAFI/CGU/PNCP), fora do escopo municipal do TCE-SP.</div>'
                        : '<span class="badge badge-info">○ Fora da jurisdição TCE-SP</span><div class="muted" style="font-size:0.75rem;margin-top:2px;">A Capital (São Paulo) é fiscalizada pelo TCM-SP (Tribunal de Contas do Município), não pelo TCE-SP.</div>'
                      : `${pillStatus(audTce?.status_busca, `Buscado: ${audTce?.qtd_registros || 0} lançamentos`, 'Buscado: 0 lançamentos', 'Erro API TCE-SP', 'Município sem cruzamento TCE-SP')}<div class="muted" style="font-size:0.75rem;margin-top:2px;">${esc(audTce?.detalhe || 'Sem CNPJ privado vinculado neste município para cruzar com o TCE-SP até o momento.')}</div>`
                }
              </div>
              <div class="search-audit-item">
                <div><strong>4. PNCP / Querido Diário / Painel TCU</strong></div>
                ${audPncp ? pillStatus(audPncp.status_busca, 'PNCP testado (sem chave da emenda)', 'PNCP: 0 na janela', 'PNCP erro técnico', 'PNCP não consultado') : '<span class="badge badge-unsearched">— PNCP / Portal local não consultados</span>'}
                ${audQd ? ' ' + pillStatus(audQd.status_busca, 'Diário: encontrado', 'Querido Diário: 0 edições', 'Diário indisponível', 'Diário não consultado') : ''}
                <div class="muted" style="font-size:0.75rem;margin-top:2px;">CSV do Painel TCU pode ser solto em <code>transparencia/dados/tcu_exports/</code>.</div>
              </div>
            </div>
          </div>
        `;

        return `
          <article class="card">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;">
              <strong>${esc(ROTULO_CURTO_LACUNA[lac.tipo_lacuna] || lac.tipo_lacuna)} · ${esc(lac.municipio_nome)} (${esc(lac.municipio_uf)})</strong>
              <div style="display:flex;gap:6px;align-items:center;">
                <span class="badge ${sevClass}">${esc(rotuloSev[lac.severidade] || lac.severidade)}</span>
                ${btnRastro}
              </div>
            </div>
            <div class="lacuna-author-bar">
              <span><strong>Autor:</strong> ${esc(lac.parlamentar_nome || 'Não informado')}</span>
              ${lac.parlamentar_partido ? `<span class="badge badge-party">${esc(lac.parlamentar_partido)}</span>` : ''}
              <span class="badge badge-info">Emenda ${esc(lac.ano_emenda || 's/d')}</span>
              ${lac.data_emissao_empenho ? `<span class="muted">Empenho: ${esc(lac.data_emissao_empenho)}</span>` : ''}
              ${lac.parlamentar_url ? `<a href="${esc(lac.parlamentar_url)}" target="_blank" rel="noopener noreferrer">Perfil oficial</a>` : ''}
            </div>
            ${checklistCidadaoHtml}
            <div style="margin:6px 0;">${badgeOrigemFalta}</div>
            <p style="margin:6px 0;">${esc(lac.descricao_objetiva)}</p>
            <div class="why-box"><strong>Por que está faltando e por que importa:</strong> ${esc(resumoBuscaCidadao)} ${esc(importancia)}</div>
            ${matrizBuscaAuditoriaHtml}
            <p class="muted audit-only" style="margin:8px 0 0;"><strong>Hipóteses técnicas:</strong> ${esc(lac.hipoteses_legitimas)} · Órgão: ${esc(lac.orgao_responsavel)} · Emenda: <code>${esc(lac.codigo_emenda)}</code></p>
            ${blocoMinuta}
          </article>
        `;
      })
      .join('');

    elListaLacunas.querySelectorAll('.btn-copiar').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pre = document.getElementById(btn.dataset.target);
        if (!pre) return;
        navigator.clipboard?.writeText(pre.textContent || '');
        const original = btn.textContent;
        btn.textContent = 'Minuta copiada!';
        setTimeout(() => {
          btn.textContent = original;
        }, 1600);
      });
    });

    document.getElementById('btn-limpar-filtro-lacuna')?.addEventListener('click', () => {
      elFiltroCritLac.value = '';
      elFiltroTipoLac.value = '';
      elFiltroBuscaLac.value = '';
      renderLacunas();
    });

    elListaLacunas.querySelectorAll('.btn-ir-repasse').forEach((btn) => {
      btn.addEventListener('click', () => {
        elSeletorRepasse.value = btn.dataset.repasse;
        renderDetalheRepasse(btn.dataset.repasse);
        ativarAba('tab-detalhe');
      });
    });
  }

  // ABA 5: SECRETARIAS MUNICIPAIS (TCE-SP)
  function popularSecretarias() {
    const secs = DATA.secretarias_tce || [];
    const muns = [...new Set(secs.map((s) => `${s.codigo_ibge}|${s.municipio_nome}`))];
    elFiltroSecMun.innerHTML = '<option value="">Todos os municípios coletados no TCE-SP</option>';
    muns.forEach((par) => {
      const [ibge, nome] = par.split('|');
      const opt = document.createElement('option');
      opt.value = ibge;
      opt.textContent = `${nome} (SP)`;
      elFiltroSecMun.appendChild(opt);
    });
  }

  function renderCruzamentos() {
    const lista = DATA.cruzamentos || [];
    const totalPncp = (DATA.contratos || []).length;
    const pncpErros = (DATA.auditoria_buscas || []).filter((a) => a.fonte_sistema === 'PNCP' && a.status_busca === 'ERRO_TECNICO_FONTE').length;

    const rotTipo = {
      PAGAMENTO_X_CONTRATO_PNCP: 'Pagamento × Contrato PNCP',
      EMENDA_FEDERAL_X_TCE_SP: 'Emenda Federal × Secretaria TCE-SP',
      CNPJ_MULTIPLAS_EMENDAS: 'CNPJ Recorrente em Múltiplas Emendas',
      SOCIO_MULTIPLOS_CNPJS: 'Sócio QSA em Múltiplos CNPJs',
    };

    const itensHtml =
      lista.length > 0
        ? lista
            .slice(0, 20)
            .map(
              (c) => `
              <div style="border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;background:#f8fafc;">
                <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;">
                  <strong>${esc(c.titulo)}</strong>
                  <span class="badge badge-info">${esc(rotTipo[c.tipo_cruzamento] || c.tipo_cruzamento)}</span>
                </div>
                <p style="margin:6px 0 4px;font-size:0.85rem;">${esc(c.descricao_objetiva)}</p>
                <div class="muted" style="font-size:0.78rem;">
                  Fontes cruzadas: <strong>${esc(c.fontes_envolvidas)}</strong>
                  ${c.link_evidencia ? ` · <a href="${esc(c.link_evidencia)}" target="_blank" rel="noopener noreferrer">Abrir fonte oficial</a>` : ''}
                </div>
              </div>
            `
            )
            .join('')
        : '<p class="muted">Nenhum cruzamento automático encontrado neste recorte.</p>';

    elCardCruzamentos.innerHTML = `
      <div class="card-header-row">
        <div>
          <h3>Cruzamentos Automáticos (Agente 2 — Executado em toda rodada do pipeline)</h3>
          <p class="muted" style="margin:2px 0 0;">${lista.length} cruzamento(s) detectado(s) · ${totalPncp} contrato(s) PNCP carregados${pncpErros > 0 ? ` · ${pncpErros} alerta(s) técnico(s) de API PNCP` : ''} · Fatos objetivos sem juízo de valor.</p>
        </div>
      </div>
      <div class="stack" style="gap:8px;margin-top:10px;">${itensHtml}</div>
    `;
  }

  function renderSecretarias() {
    renderCruzamentos();
    const secs = DATA.secretarias_tce || [];
    const mun = elFiltroSecMun.value;
    const filtradas = secs.filter((s) => !mun || s.codigo_ibge === mun);
    const contratosMun = (DATA.contratos || []).filter((c) => !mun || c.codigo_ibge === mun);

    const blocoPncpHtml =
      contratosMun.length > 0
        ? `
          <article class="card">
            <h3>Contratos Públicos Coletados no PNCP (${contratosMun.length}${mun ? '' : ' — exibindo 15 maiores'})</h3>
            <p class="muted">Amostra de contratos oficiais coletados na API do PNCP (Set/2025–Abr/2026) para cruzamento automático por CNPJ pelo Agente 2.</p>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Órgão Contratante</th><th>Fornecedor (CNPJ)</th><th>Objeto</th><th>Valor Global</th><th>Link Oficial</th></tr></thead>
                <tbody>
                  ${contratosMun
                    .slice(0, 15)
                    .map(
                      (c) => `
                      <tr>
                        <td><strong>${esc(c.orgao_contratante)}</strong></td>
                        <td><code>${esc(c.cnpj_contratado)}</code></td>
                        <td>${esc(String(c.objeto || '').slice(0, 140))}${String(c.objeto || '').length > 140 ? '…' : ''}</td>
                        <td><strong>${esc(fmtMoeda(c.valor_global))}</strong></td>
                        <td><a href="${esc(c.fonte_url)}" target="_blank" rel="noopener noreferrer">Abrir PNCP</a></td>
                      </tr>
                    `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </article>
        `
        : '';

    if (filtradas.length === 0) {
      elListaSecretarias.innerHTML = '<div class="card muted">Nenhum órgão municipal coletado para este filtro.</div>';
      return;
    }

    elListaSecretarias.innerHTML = blocoPncpHtml + filtradas
      .map((s) => {
        const fornRows = (s.top_fornecedores || [])
          .map(
            (f) => `
            <tr>
              <td><strong>${esc(f.nome_fornecedor)}</strong><br/><span class="muted">CNPJ ${esc(f.cnpj_formatado)}</span></td>
              <td>${esc(fmtMoeda(f.total_empenhado))}</td>
              <td><strong>${esc(fmtMoeda(f.total_pago))}</strong></td>
              <td><code>${esc(f.ultimo_empenho || '—')}</code> <span class="muted">${esc(f.ultima_data || '')}</span></td>
            </tr>
          `
          )
          .join('');

        return `
          <article class="card">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;">
              <div>
                <h3 style="margin:0;">${esc(s.orgao_secretaria)}</h3>
                <span class="muted">${esc(s.municipio_nome)} (SP) · Referência: <strong>${esc(s.periodo_referencia)}</strong> · ${esc(s.qtd_lancamentos)} lançamentos no mês</span>
              </div>
              <a href="${esc(s.fonte_url)}" target="_blank" rel="noopener noreferrer" class="btn-secondary">Abrir JSON oficial (TCE-SP)</a>
            </div>
            <div class="trilha-grid" style="margin-bottom:12px;">
              <div class="trilha-step"><strong>Empenhado no Mês</strong><span>${esc(fmtMoeda(s.total_empenhado))}</span></div>
              <div class="trilha-step"><strong>Liquidado no Mês</strong><span>${esc(fmtMoeda(s.total_liquidado))}</span></div>
              <div class="trilha-step"><strong>Pago no Mês</strong><span>${esc(fmtMoeda(s.total_pago))}</span></div>
            </div>
            ${
              fornRows
                ? `<div class="table-wrap"><table><thead><tr><th>Principais Fornecedores (CNPJ)</th><th>Empenhado</th><th>Pago</th><th>Último Empenho</th></tr></thead><tbody>${fornRows}</tbody></table></div>`
                : '<p class="muted">Sem fornecedores PJ destacados neste recorte mensal.</p>'
            }
            <p class="muted audit-only" style="margin-top:8px;">IBGE: <code>${esc(s.codigo_ibge)}</code> · Coleta: <code>${esc(s.coletado_em)}</code> · SHA-256: <code>${esc(s.raw_sha256.slice(0, 14))}…</code></p>
          </article>
        `;
      })
      .join('');
  }

  // ABA 6: GLOSSÁRIO
  function renderGlossario() {
    const q = elFiltroGloss.value.trim().toLowerCase();
    const lista = GLOSSARIO.filter(
      (g) => !q || `${g.termo} ${g.categoria} ${g.o_que_e} ${g.importancia}`.toLowerCase().includes(q)
    );
    elListaGloss.innerHTML = lista
      .map(
        (g) => `
        <article class="glossary-card">
          <span class="badge badge-info" style="margin-bottom:6px;">${esc(g.categoria)}</span>
          <h3>${esc(g.termo)}</h3>
          <p style="margin:0;font-size:0.86rem;">${esc(g.o_que_e)}</p>
          <div class="why-box"><strong>Por que importa:</strong> ${esc(g.importancia)}</div>
        </article>
      `
      )
      .join('');
  }

  // PLAYER DE VÍDEO EXPLICATIVO (VOZ FEMININA PT-BR + LEGENDAS SINCRONIZADAS)
  const CENAS_VIDEO = [
    {
      badge: 'Cena 1 de 5 · Abertura',
      titulo: 'Radar Consultivo de Emendas (Brasil Economia)',
      chips: [
        { k: '93 Parlamentares', v: 'Bancada federal completa de SP' },
        { k: '106 Municípios', v: 'R$ 352,86 mi rastreados em SP' },
        { k: '100% Fontes Oficiais', v: 'Câmara, Senado, Transferegov, TCE-SP e RFB' },
      ],
      fala: 'Olá! Bem-vinda e bem-vindo ao Radar Consultivo de Emendas. Aqui você acompanha o caminho do dinheiro público com fontes oficiais, sem acusações e sem mistério.',
      srtTempo: '00:00:00,000 --> 00:00:18,000',
    },
    {
      badge: 'Cena 2 de 5 · Ano Corrente vs. Exercícios Coletados',
      titulo: 'O que significam os anos no topo do painel?',
      chips: [
        { k: 'Ano Corrente: 2026', v: 'Data em que os dados foram coletados e auditados' },
        { k: 'Exercícios: 2024–2026', v: 'Anos dos orçamentos em que as emendas nasceram' },
      ],
      fala: 'Primeiro, entenda os anos que aparecem no painel: Ano Corrente é 2026, o ano em que os dados foram coletados e auditados. Já Exercícios Coletados mostra as emendas criadas nos orçamentos de 2024, 2025 e 2026.',
      srtTempo: '00:00:18,500 --> 00:00:38,000',
    },
    {
      badge: 'Cena 3 de 5 · Emenda de 2025 rodando em 2026',
      titulo: 'Por que uma emenda de 2025 aparece em 2026?',
      chips: [
        { k: '1. Indicação (2025)', v: 'Emenda aprovada na LOA de 2025' },
        { k: '2. Empenho SIAFI', v: 'Reserva formal criada na União' },
        { k: '3. Restos a Pagar (2026)', v: 'Obras, licitações e relatórios avançam para 2026' },
      ],
      fala: 'Por que uma emenda de 2025 aparece sendo executada em 2026? No orçamento brasileiro, uma emenda pode ser indicada e empenhada no segundo semestre de 2025 e só ter obras, licitações e relatórios de gestão concluídos em 2026, por meio dos chamados Restos a Pagar.',
      srtTempo: '00:00:38,500 --> 00:01:00,000',
    },
    {
      badge: 'Cena 4 de 5 · As 4 Etapas e as Lacunas',
      titulo: 'Onde o rastro público costuma parar?',
      chips: [
        { k: '1. Alocação', v: 'Previsto no orçamento' },
        { k: '2. Empenho SIAFI', v: 'Dinheiro reservado' },
        { k: '3. Execução', v: 'Relatório de gestão' },
        { k: '4. Empresa Final (CNPJ)', v: 'Onde surgem as lacunas' },
      ],
      fala: 'Para fiscalizar de verdade, olhe sempre quatro etapas: Alocação no orçamento, Nota de Empenho no SIAFI, Execução declarada no relatório de gestão e o CNPJ da empresa privada contratada na ponta. Quando falta uma dessas peças, o Radar marca uma lacuna de transparência.',
      srtTempo: '00:01:00,500 --> 00:01:22,000',
    },
    {
      badge: 'Cena 5 de 5 · Ação Cidadã via LAI',
      titulo: 'Como cobrar com respeito e base legal',
      chips: [
        { k: 'Filtre por Criticidade', v: 'Crítica, Atenção ou Informativa' },
        { k: 'Copie a Minuta LAI', v: 'Lei nº 12.527/2011 (formato aberto)' },
        { k: 'Envie nos Canais Oficiais', v: 'e-SIC municipal, Fala.BR e gabinete' },
      ],
      fala: 'Viu uma lacuna crítica ou de atenção? Abra a aba Lacunas de Empenho e LAI, confira o autor da emenda, copie a minuta pronta e envie pelos canais oficiais da Prefeitura ou pelo Fala ponto BR. Transparência ativa se constrói com participação cidadã.',
      srtTempo: '00:01:22,500 --> 00:01:42,000',
    },
  ];

  let cenaVideoIdx = 0;
  let reproduzindoVideo = false;
  let vozesDisponiveis = [];

  function renderCenaVideo(idx) {
    const c = CENAS_VIDEO[idx] || CENAS_VIDEO[0];
    elVideoBadge.textContent = c.badge;
    elVideoVisual.innerHTML = `
      <h4>${esc(c.titulo)}</h4>
      <div class="video-visual-cards">
        ${c.chips.map((ch) => `<div class="video-chip"><strong>${esc(ch.k)}</strong><span>${esc(ch.v)}</span></div>`).join('')}
      </div>
    `;
    elVideoCaption.textContent = c.fala;
    elVideoBar.style.width = `${Math.round(((idx + 1) / CENAS_VIDEO.length) * 100)}%`;
    elVideoCenaSel.value = String(idx);
  }

  function escolherVozFemininaPtBr(lista) {
    const pt = lista.filter((v) => /^pt(-BR|_BR)?/i.test(v.lang));
    const preferidas = ['francisca', 'maria', 'thalita', 'luciana', 'leda', 'fernanda', 'heloisa', 'google português'];
    for (const kw of preferidas) {
      const achou = pt.find((v) => v.name.toLowerCase().includes(kw));
      if (achou) return achou;
    }
    return pt[0] || lista[0] || null;
  }

  function carregarVozesNavegador() {
    if (!('speechSynthesis' in window)) {
      elVideoStatus.textContent = 'Seu navegador não suporta síntese de voz (Web Speech API); as legendas animadas funcionam normalmente.';
      return;
    }
    vozesDisponiveis = window.speechSynthesis.getVoices() || [];
    const ptVozes = vozesDisponiveis.filter((v) => /^pt/i.test(v.lang));
    const ideal = escolherVozFemininaPtBr(vozesDisponiveis);

    elVideoVozSel.innerHTML = '';
    const listaMostrar = ptVozes.length > 0 ? ptVozes : vozesDisponiveis.slice(0, 8);
    listaMostrar.forEach((v) => {
      const opt = document.createElement('option');
      opt.value = v.name;
      opt.textContent = `${v.name} (${v.lang})`;
      if (ideal && v.name === ideal.name) opt.selected = true;
      elVideoVozSel.appendChild(opt);
    });

    elVideoStatus.textContent = ideal
      ? `Voz selecionada automaticamente: ${ideal.name} (${ideal.lang}).`
      : 'Voz PT-BR padrão do sistema será utilizada ao iniciar.';
  }

  function falarCena(idx) {
    cenaVideoIdx = idx;
    renderCenaVideo(idx);
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(CENAS_VIDEO[idx].fala);
    utter.lang = 'pt-BR';
    utter.rate = Number(elVideoVel.value || 1.0);
    const nomeSel = elVideoVozSel.value;
    const voz = vozesDisponiveis.find((v) => v.name === nomeSel) || escolherVozFemininaPtBr(vozesDisponiveis);
    if (voz) utter.voice = voz;
    utter.onend = () => {
      if (!reproduzindoVideo) return;
      if (cenaVideoIdx + 1 < CENAS_VIDEO.length) {
        falarCena(cenaVideoIdx + 1);
      } else {
        reproduzindoVideo = false;
      }
    };
    window.speechSynthesis.speak(utter);
  }

  btnVideoPlay.addEventListener('click', () => {
    reproduzindoVideo = true;
    falarCena(cenaVideoIdx);
  });

  btnVideoPause.addEventListener('click', () => {
    reproduzindoVideo = false;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  });

  btnVideoRestart.addEventListener('click', () => {
    reproduzindoVideo = true;
    falarCena(0);
  });

  elVideoCenaSel.addEventListener('change', () => {
    const idx = Number(elVideoCenaSel.value || 0);
    if (reproduzindoVideo) falarCena(idx);
    else {
      cenaVideoIdx = idx;
      renderCenaVideo(idx);
    }
  });

  elVideoChkLeg.addEventListener('change', () => {
    elVideoCaption.classList.toggle('hidden', !elVideoChkLeg.checked);
  });

  btnBaixarSrt.addEventListener('click', () => {
    const srt = CENAS_VIDEO.map((c, i) => `${i + 1}\n${c.srtTempo}\n${c.fala}\n`).join('\n');
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'radar_emendas_legendas_ptbr.srt';
    a.click();
    URL.revokeObjectURL(url);
  });

  btnAbrirGuiaAnos.addEventListener('click', () => {
    ativarAba('tab-glossario');
    document.getElementById('card-video-explicativo')?.scrollIntoView({ behavior: 'smooth' });
  });

  if ('speechSynthesis' in window) {
    carregarVozesNavegador();
    window.speechSynthesis.onvoiceschanged = carregarVozesNavegador;
  }
  renderCenaVideo(0);

  // Exportações (Modo Auditoria)
  btnExportarJson.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(DATA, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `radar_emendas_auditado_${anoCorrente}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  btnExportarCsv.addEventListener('click', () => {
    const cab = ['codigo_emenda', 'ano', 'autor', 'partido', 'uf', 'municipio', 'ibge', 'valor_previsto', 'valor_empenhado', 'valor_executado', 'fonte_url'];
    const linhas = [cab.join(';')];
    for (const rep of ultimasLinhasFiltradas) {
      const em = emendaPorCodigo.get(rep.codigo_emenda);
      linhas.push(
        [
          rep.codigo_emenda,
          em?.ano_emenda || '',
          `"${String(em?.parlamentar_nome || '').replace(/"/g, '""')}"`,
          em?.parlamentar_partido || '',
          rep.municipio_uf,
          `"${String(rep.municipio_nome || '').replace(/"/g, '""')}"`,
          rep.codigo_ibge,
          rep.valor_repassado,
          em?.valor_empenhado || 0,
          em?.valor_pago || 0,
          rep.fonte_url,
        ].join(';')
      );
    }
    const blob = new Blob([linhas.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `radar_emendas_filtrado_${anoCorrente}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  function atualizarTudo() {
    paginaAtual = 1;
    renderBarraEstados();
    renderTabelaEmendas();
    renderBancada();
    renderLacunas();
    if (elSeletorRepasse.value) {
      renderDetalheRepasse(elSeletorRepasse.value);
    }
  }

  elFiltroUf.addEventListener('change', () => {
    popularFiltrosPorUf();
    atualizarTudo();
  });
  [elFiltroAno, elFiltroPartido, elFiltroMun, elFiltroParl, elFiltroOrdem].forEach((el) =>
    el.addEventListener('change', () => {
      paginaAtual = 1;
      renderTabelaEmendas();
    })
  );
  elFiltroBusca.addEventListener('input', () => {
    paginaAtual = 1;
    renderTabelaEmendas();
  });

  [elBancPartido, elBancCargo, elBancEmendas].forEach((el) => el.addEventListener('change', renderBancada));
  elBancBusca.addEventListener('input', renderBancada);
  elSeletorRepasse.addEventListener('change', () => renderDetalheRepasse(elSeletorRepasse.value));
  elFiltroCritLac.addEventListener('change', renderLacunas);
  elFiltroTipoLac.addEventListener('change', renderLacunas);
  elFiltroBuscaLac.addEventListener('input', renderLacunas);
  elFiltroSecMun.addEventListener('change', renderSecretarias);
  elFiltroGloss.addEventListener('input', renderGlossario);

  popularFiltrosPorUf();
  popularSecretarias();
  renderSecretarias();
  renderGlossario();
  atualizarTudo();
})();
