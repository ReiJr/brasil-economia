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
  const elPanorama = document.getElementById('painel-panorama-emendas');
  const elBarraEstados = document.getElementById('barra-estados-uf');
  const elBarraTipos = document.getElementById('barra-tipos-emenda');
  const elFiltroUf = document.getElementById('filtro-uf');
  const elFiltroTipoEmenda = document.getElementById('filtro-tipo-emenda');
  const elFiltroArea = document.getElementById('filtro-area');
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
  const elFiltroTipoEmendaLac = document.getElementById('filtro-tipo-emenda-lacuna');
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

  elAnoPill.textContent = `Pilar 2 · Radar de Emendas · ${DATA.ufs_chunks?.length || 27} UFs (${exercicios[0]}–${exercicios[exercicios.length - 1]})`;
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

  const SUB_ROOT = window.MBC_SUBTOPIC_ROOT || '';

  function ativarAba(tabId) {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const ativo = b.dataset.tab === tabId;
      b.classList.toggle('active', ativo);
      b.setAttribute('aria-selected', ativo ? 'true' : 'false');
      if (ativo) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    document.querySelectorAll('.panel').forEach((p) => {
      p.classList.toggle('active', p.id === tabId);
    });
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    if (btn.tagName === 'A') return;
    btn.addEventListener('click', () => ativarAba(btn.dataset.tab));
  });

  const emendaPorCodigo = new Map(DATA.emendas.map((e) => [e.codigo_emenda, e]));
  const parlPorId = new Map(DATA.parlamentares.map((p) => [p.id, p]));
  const modoChunksUf = Boolean(DATA.meta?.modo_chunks_uf);
  const ufsCarregadas = new Set();
  const ufsEmCarga = new Map();
  const idsPagVistos = new Set();
  const idsSocioVistos = new Set();
  const idsContratoVistos = new Set();
  const idsDocVistos = new Set();
  const idsAudVistos = new Set();
  const idsLacVistos = new Set();
  const idsLaiVistos = new Set();

  const pagamentosPorRepasse = new Map();
  const pagamentosPrivPorRepasse = new Map();
  const contratosCnpjSet = new Set();
  const audFedPorEmenda = new Map();
  const audCguPorEmenda = new Map();
  const audTcePorIbge = new Map();
  const audQdPorIbge = new Map();
  const audPncpPorIbge = new Map();

  function indexarLote({ pagamentos = [], socios = [], contratos = [], documentos = [], auditoria_buscas = [], lacunas = [], pedidos_lai = [] }, jaNoData = false) {
    for (const p of pagamentos) {
      if (idsPagVistos.has(p.id)) continue;
      idsPagVistos.add(p.id);
      if (!jaNoData) DATA.pagamentos.push(p);
      if (!pagamentosPorRepasse.has(p.repasse_id)) pagamentosPorRepasse.set(p.repasse_id, []);
      pagamentosPorRepasse.get(p.repasse_id).push(p);
      if (ehFornecedorPrivado(p)) {
        if (!pagamentosPrivPorRepasse.has(p.repasse_id)) pagamentosPrivPorRepasse.set(p.repasse_id, []);
        pagamentosPrivPorRepasse.get(p.repasse_id).push(p);
      }
    }
    for (const s of socios) {
      const sk = `${s.cnpj}|${s.nome_socio}`;
      if (idsSocioVistos.has(sk)) continue;
      idsSocioVistos.add(sk);
      if (!jaNoData) DATA.socios.push(s);
    }
    for (const c of contratos) {
      if (idsContratoVistos.has(c.id)) continue;
      idsContratoVistos.add(c.id);
      if (!jaNoData) DATA.contratos.push(c);
      if (c.cnpj_contratado) contratosCnpjSet.add(c.cnpj_contratado);
    }
    for (const d of documentos) {
      if (idsDocVistos.has(d.id)) continue;
      idsDocVistos.add(d.id);
      if (!jaNoData) DATA.documentos.push(d);
    }
    for (const a of auditoria_buscas) {
      if (idsAudVistos.has(a.id)) continue;
      idsAudVistos.add(a.id);
      if (!jaNoData) DATA.auditoria_buscas.push(a);
      if (a.codigo_emenda && (a.fonte_sistema === 'TRANSFEREGOV' || a.fonte_sistema === 'CGU_TRANSPARENCIA') && !audFedPorEmenda.has(a.codigo_emenda)) {
        audFedPorEmenda.set(a.codigo_emenda, a);
      }
      if (a.codigo_emenda && a.fonte_sistema === 'CGU_EMENDAS_DOCUMENTOS' && !audCguPorEmenda.has(a.codigo_emenda)) {
        audCguPorEmenda.set(a.codigo_emenda, a);
      }
      if (a.codigo_ibge && a.fonte_sistema === 'TCE_SP' && !audTcePorIbge.has(a.codigo_ibge)) audTcePorIbge.set(a.codigo_ibge, a);
      if (a.codigo_ibge && a.fonte_sistema === 'QUERIDO_DIARIO' && !audQdPorIbge.has(a.codigo_ibge)) audQdPorIbge.set(a.codigo_ibge, a);
      if (a.codigo_ibge && a.fonte_sistema === 'PNCP' && !audPncpPorIbge.has(a.codigo_ibge)) audPncpPorIbge.set(a.codigo_ibge, a);
    }
    for (const l of lacunas) {
      if (idsLacVistos.has(l.id)) continue;
      idsLacVistos.add(l.id);
      if (!jaNoData) DATA.lacunas.push(l);
    }
    for (const m of pedidos_lai) {
      if (idsLaiVistos.has(m.id)) continue;
      idsLaiVistos.add(m.id);
      if (!jaNoData) DATA.pedidos_lai.push(m);
    }
  }

  indexarLote(DATA, true);

  const resolversUf = new Map();
  window.__MBC_RADAR_LOAD_UF__ = function (uf, chunk) {
    const sigla = String(uf || '').toUpperCase();
    if (!sigla || !chunk) return;
    indexarLote(chunk, false);
    ufsCarregadas.add(sigla);
    const rList = resolversUf.get(sigla) || [];
    resolversUf.delete(sigla);
    rList.forEach((fn) => fn(true));
  };

  function carregarUfSobDemanda(uf) {
    const sigla = String(uf || '').toUpperCase();
    if (!modoChunksUf || !sigla || ufsCarregadas.has(sigla)) return Promise.resolve(true);
    if (ufsEmCarga.has(sigla)) return ufsEmCarga.get(sigla);
    const p = new Promise((resolve) => {
      if (!resolversUf.has(sigla)) resolversUf.set(sigla, []);
      resolversUf.get(sigla).push(resolve);
      const sc = document.createElement('script');
      sc.src = `${SUB_ROOT}ufs/${sigla.toLowerCase()}.js`;
      sc.async = true;
      sc.onerror = () => {
        ufsEmCarga.delete(sigla);
        const rList = resolversUf.get(sigla) || [];
        resolversUf.delete(sigla);
        rList.forEach((fn) => fn(false));
      };
      document.head.appendChild(sc);
    }).finally(() => {
      ufsEmCarga.delete(sigla);
    });
    ufsEmCarga.set(sigla, p);
    return p;
  }

  async function carregarTodasUfsSobDemanda() {
    if (!modoChunksUf) return;
    const pendentes = (DATA.ufs_chunks || ufs).filter((u) => !ufsCarregadas.has(u));
    for (let i = 0; i < pendentes.length; i += 6) {
      await Promise.all(pendentes.slice(i, i + 6).map((u) => carregarUfSobDemanda(u)));
    }
  }

  // Popular UFs agrupadas por Macro-Região (Lei de Hick) e Anos
  const catUfs = DATA.catalogo_ufs || {};
  const ORDEM_REGIOES = ['Sudeste', 'Nordeste', 'Sul', 'Centro-Oeste', 'Norte'];
  const ufs = [...new Set(DATA.municipios.map((m) => m.uf))].sort();
  let regiaoAtiva = '';
  let mostrarTodasUfs = false;

  const ufsPorRegiao = new Map();
  for (const uf of ufs) {
    const reg = catUfs[uf]?.regiao || 'Outras';
    if (!ufsPorRegiao.has(reg)) ufsPorRegiao.set(reg, []);
    ufsPorRegiao.get(reg).push(uf);
  }
  const regioesPresentes = [
    ...ORDEM_REGIOES.filter((r) => ufsPorRegiao.has(r)),
    ...[...ufsPorRegiao.keys()].filter((r) => !ORDEM_REGIOES.includes(r)),
  ];
  regioesPresentes.forEach((reg) => {
    const grp = document.createElement('optgroup');
    grp.label = reg;
    (ufsPorRegiao.get(reg) || []).forEach((uf) => {
      const opt = document.createElement('option');
      opt.value = uf;
      const nomeUf = catUfs[uf]?.nome || uf;
      opt.textContent = `${uf} — ${nomeUf}`;
      grp.appendChild(opt);
    });
    elFiltroUf.appendChild(grp);
  });
  // Se houver vários estados completos (>2), começa em "Todos os estados" para visão nacional comparativa
  elFiltroUf.value = ufs.length > 2 ? '' : (ufs.includes('SP') ? 'SP' : '');

  function atualizarContextoUfChip() {
    const ufAtual = elFiltroUf.value;
    const baseChips = `
      <span class="context-chip"><strong>Ano Corrente:</strong> ${esc(anoCorrente)}</span>
      <span class="context-chip"><strong>Exercícios:</strong> ${esc(exercicios.join(', '))}</span>
      <span class="context-chip"><strong>Coleta:</strong> ${esc(dataColetaFmt)}</span>
    `;
    const ufChip = ufAtual
      ? `<span class="uf-active-chip">UF ativa: ${esc(ufAtual)} (${esc(catUfs[ufAtual]?.nome || ufAtual)}) <button type="button" class="btn-limpar-uf-top" aria-label="Limpar filtro de estado">×</button></span>
         <a class="context-chip" href="${SUB_ROOT}uf/${esc(ufAtual.toLowerCase())}/index.html" style="text-decoration:none;font-weight:700;color:#0b4f3a;border-color:#9fc9b8;background:#eef7f2;">Página dedicada de ${esc(ufAtual)} ↗</a>`
      : `<span class="context-chip"><strong>Abrangência:</strong> Brasil (${ufs.length} UFs)</span>`;
    elChips.innerHTML = baseChips + ufChip;
    const btnLimpar = elChips.querySelector('.btn-limpar-uf-top');
    if (btnLimpar) {
      btnLimpar.addEventListener('click', () => {
        elFiltroUf.value = '';
        regiaoAtiva = '';
        popularFiltrosPorUf();
        atualizarTudo();
      });
    }
  }

  function renderBarraEstados() {
    if (!elBarraEstados) return;
    const ufAtual = elFiltroUf.value;
    if (ufAtual && catUfs[ufAtual]?.regiao) {
      regiaoAtiva = catUfs[ufAtual].regiao;
    }

    const resumoPorUf = new Map();
    for (const r of DATA.repasses) {
      const u = r.municipio_uf;
      if (!resumoPorUf.has(u)) resumoPorUf.set(u, { uf: u, regiao: catUfs[u]?.regiao || 'Outras', qtd: 0, total: 0 });
      const it = resumoPorUf.get(u);
      it.qtd += 1;
      it.total += Number(r.valor_repassado || 0);
    }
    const listaUfs = [...resumoPorUf.values()].sort((a, b) => b.total - a.total);
    const resumoPorReg = new Map();
    for (const u of listaUfs) {
      if (!resumoPorReg.has(u.regiao)) resumoPorReg.set(u.regiao, { regiao: u.regiao, ufs: 0, qtd: 0, total: 0 });
      const rg = resumoPorReg.get(u.regiao);
      rg.ufs += 1;
      rg.qtd += u.qtd;
      rg.total += u.total;
    }

    let ufsExibidas = listaUfs;
    let mostrarToggleTodos = false;
    if (regiaoAtiva) {
      ufsExibidas = listaUfs.filter((u) => u.regiao === regiaoAtiva);
    } else if (listaUfs.length > 8 && !mostrarTodasUfs) {
      ufsExibidas = listaUfs.slice(0, 6);
      mostrarToggleTodos = true;
    } else if (listaUfs.length > 8 && mostrarTodasUfs) {
      mostrarToggleTodos = true;
    }

    const botoesRegiaoHtml = `
      <button type="button" class="btn-regiao-chip ${!regiaoAtiva && !ufAtual ? 'active' : ''}" data-regiao="" aria-pressed="${!regiaoAtiva && !ufAtual ? 'true' : 'false'}">
        Brasil (${listaUfs.length} UFs)
      </button>
      ${regioesPresentes
        .filter((r) => resumoPorReg.has(r))
        .map((r) => {
          const rg = resumoPorReg.get(r);
          const ativo = regiaoAtiva === r;
          return `<button type="button" class="btn-regiao-chip ${ativo ? 'active' : ''}" data-regiao="${esc(r)}" aria-pressed="${ativo ? 'true' : 'false'}">${esc(r)} (${rg.ufs})</button>`;
        })
        .join('')}
    `;

    const tituloLinha2 = regiaoAtiva
      ? `Estados da Região ${regiaoAtiva} (${ufsExibidas.length} UFs):`
      : mostrarTodasUfs
        ? `Todas as ${listaUfs.length} UFs por volume:`
        : `Destaques nacionais (Top 6 de ${listaUfs.length} UFs):`;

    elBarraEstados.innerHTML = `
      <div class="regioes-header">
        <strong>Cobertura Nacional · ${listaUfs.length} UFs integradas (${DATA.repasses.length.toLocaleString('pt-BR')} emendas · ${DATA.parlamentares.length.toLocaleString('pt-BR')} parlamentares)</strong>
        <span class="muted" style="font-size:0.8rem;">Filtre por região ou estado sem sobrecarregar a tela</span>
      </div>
      <div class="regioes-bar" role="group" aria-label="Filtrar por região do Brasil">
        ${botoesRegiaoHtml}
      </div>
      <div class="uf-chips-grid" role="group" aria-label="Estados da região selecionada">
        <span class="muted" style="font-size:0.78rem;font-weight:600;">${esc(tituloLinha2)}</span>
        ${
          ufAtual
            ? `<button type="button" class="btn-secondary btn-uf-chip" data-uf="" aria-pressed="false">× Voltar para Brasil (${listaUfs.length} UFs)</button>
               <a class="btn-secondary btn-uf-chip" href="${SUB_ROOT}uf/${esc(ufAtual.toLowerCase())}/index.html" style="text-decoration:none;border-color:#0b4f3a;color:#0b4f3a;font-weight:700;">Página dedicada de ${esc(ufAtual)} (compartilhar) ↗</a>`
            : ''
        }
        ${ufsExibidas
          .map(
            (u) => `
          <button type="button" class="${ufAtual === u.uf ? 'btn-primary' : 'btn-secondary'} btn-uf-chip" data-uf="${esc(u.uf)}" aria-pressed="${ufAtual === u.uf ? 'true' : 'false'}">
            <strong>${esc(u.uf)}</strong> · ${esc(catUfs[u.uf]?.nome || u.uf)} (${u.qtd} · ${esc(fmtCompacto(u.total))})
          </button>`
          )
          .join('')}
        ${
          mostrarToggleTodos
            ? `<button type="button" class="btn-secondary btn-uf-chip btn-toggle-todas-ufs">${mostrarTodasUfs ? 'Recolher lista' : `Ver todas as ${listaUfs.length} UFs ▾`}</button>`
            : ''
        }
      </div>
    `;

    elBarraEstados.querySelectorAll('.btn-regiao-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const reg = btn.dataset.regiao || '';
        regiaoAtiva = reg;
        if (!reg) {
          mostrarTodasUfs = false;
          if (elFiltroUf.value) {
            elFiltroUf.value = '';
            popularFiltrosPorUf();
            atualizarTudo();
            return;
          }
        } else if (elFiltroUf.value && catUfs[elFiltroUf.value]?.regiao !== reg) {
          elFiltroUf.value = '';
          popularFiltrosPorUf();
          atualizarTudo();
          return;
        }
        renderBarraEstados();
      });
    });

    elBarraEstados.querySelectorAll('.btn-uf-chip[data-uf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        elFiltroUf.value = btn.dataset.uf;
        if (!btn.dataset.uf) regiaoAtiva = '';
        popularFiltrosPorUf();
        atualizarTudo();
      });
    });

    const btnToggle = elBarraEstados.querySelector('.btn-toggle-todas-ufs');
    if (btnToggle) {
      btnToggle.addEventListener('click', () => {
        mostrarTodasUfs = !mostrarTodasUfs;
        renderBarraEstados();
      });
    }
    atualizarContextoUfChip();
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
    const repassesLimitados = repassesUf.slice(0, 150);
    elSeletorRepasse.innerHTML = '';
    repassesLimitados.forEach((rep) => {
      const em = emendaPorCodigo.get(rep.codigo_emenda);
      const opt = document.createElement('option');
      opt.value = rep.id;
      opt.textContent = `[${em?.ano_emenda}] ${rep.municipio_nome} (${rep.municipio_uf}) — ${fmtCompacto(rep.valor_repassado)} · ${em?.parlamentar_nome || ''}${em?.parlamentar_partido ? ` (${em.parlamentar_partido})` : ''}`;
      elSeletorRepasse.appendChild(opt);
    });
  }

  function garantirOpcaoSeletorRepasse(repasseId) {
    if (!repasseId) return;
    const existe = [...elSeletorRepasse.options].some((o) => o.value === repasseId);
    if (!existe) {
      const rep = DATA.repasses.find((r) => r.id === repasseId);
      if (rep) {
        const em = emendaPorCodigo.get(rep.codigo_emenda);
        const opt = document.createElement('option');
        opt.value = rep.id;
        opt.textContent = `[${em?.ano_emenda}] ${rep.municipio_nome} (${rep.municipio_uf}) — ${fmtCompacto(rep.valor_repassado)} · ${em?.parlamentar_nome || ''}`;
        elSeletorRepasse.insertBefore(opt, elSeletorRepasse.firstChild);
      }
    }
    elSeletorRepasse.value = repasseId;
  }

  function construirTextoMinutaLai(minuta, lac, rep, pagAlvo) {
    if (minuta?.minuta_texto) return minuta.minuta_texto;
    const orgaoDestino = minuta?.orgao_destino || lac.orgao_responsavel || `Prefeitura Municipal de ${lac.municipio_nome}`;
    const saudacao = `À Ouvidoria / Serviço de Informação ao Cidadão (e-SIC) — ${orgaoDestino} (${lac.municipio_nome}/${lac.municipio_uf})`;
    const autorLinha = `- Autor da emenda: ${lac.parlamentar_nome}${lac.parlamentar_partido ? ` (${lac.parlamentar_partido})` : ''} · Ano da emenda: ${lac.ano_emenda}${lac.data_emissao_empenho ? ` · Empenho emitido em: ${lac.data_emissao_empenho}` : ''}`;
    const numPlano = rep?.numero_plano_trabalho ? ` (Plano Transferegov: ${rep.numero_plano_trabalho})` : '';
    const valorRep = fmtMoeda(rep?.valor_repassado ?? lac.valor_alocado ?? 0);

    if (lac.tipo_lacuna === 'SEM_CONTA_EXCLUSIVA') {
      return [
        saudacao, '',
        'Com fundamento na Lei nº 12.527/2011 (Lei de Acesso à Informação, art. 8º, § 3º, incisos II e III) e nas regras de rastreabilidade bancária da ADPF 854/STF e da Lei Complementar nº 210/2024, solicito esclarecimentos sobre a conta bancária vinculada à seguinte emenda parlamentar federal:', '',
        `- Referência da emenda/plano: ${lac.codigo_emenda}${numPlano}`,
        autorLinha,
        `- Valor previsto: ${valorRep} · Titular informado: ${rep?.titular_conta || lac.municipio_nome}`, '',
        'Solicito:',
        '1. Confirmação se já foi aberta conta bancária específica/exclusiva em banco oficial (Caixa ou Banco do Brasil) para movimentação deste recurso;',
        '2. Caso a conta já exista, o número da agência/conta pública ou o link do extrato/execução no Portal da Transparência em formato aberto (CSV/JSON);',
        '3. Situação atual da execução física e financeira dessa emenda.', '',
        'Observação: trata-se de consulta estritamente informativa para fins de transparência pública. Agradeço a colaboração.',
      ].join('\n');
    }
    if (lac.tipo_lacuna === 'SEM_EMPENHO_SIAFI') {
      return [
        'Ao Serviço de Informação ao Cidadão (Informa.BR) — Secretaria do Tesouro Nacional / Ministério da Gestão (Transferegov)', '',
        'Com fundamento na Lei nº 12.527/2011 (Lei de Acesso à Informação), solicito esclarecimentos sobre a situação de empenho da seguinte emenda parlamentar federal:', '',
        `- Referência da emenda/plano: ${lac.codigo_emenda}${numPlano}`,
        autorLinha,
        `- Município beneficiário: ${lac.municipio_nome}/${lac.municipio_uf} · Valor alocado: ${valorRep}`, '',
        'Solicito:',
        '1. Informar se existe impedimento técnico registrado (LC 210/2024) ou pendência de documentação do município que impeça a emissão da Nota de Empenho no SIAFI;',
        '2. Previsão ou status atualizado da liberação e do respectivo número de empenho.', '',
        'Observação: consulta estritamente informativa para fins de acompanhamento cívico. Agradeço a atenção.',
      ].join('\n');
    }
    if (lac.tipo_lacuna === 'SEM_CONTRATO_PNCP' && pagAlvo) {
      return [
        saudacao, '',
        'Com fundamento na Lei nº 12.527/2011 (Lei de Acesso à Informação, art. 8º, § 3º, incisos II e III), solicito esclarecimentos e documentos públicos referentes à execução de recurso oriundo de emenda parlamentar federal:', '',
        `- Referência da emenda/repasse: ${lac.codigo_emenda}`,
        autorLinha,
        `- Beneficiário listado: ${pagAlvo.nome_beneficiario_extrato} — CNPJ ${pagAlvo.cnpj_formatado || pagAlvo.cnpj_beneficiario}`,
        `- Valor registrado até ${pagAlvo.data_referencia || 'a coleta'}: ${fmtMoeda(pagAlvo.valor_pago)}`, '',
        'Solicito, em formato aberto (CSV/JSON) ou link direto no Portal da Transparência:',
        '1. Número do processo licitatório, dispensa, inexigibilidade ou credenciamento e do respectivo contrato/ata que amparou os pagamentos ao CNPJ acima;',
        '2. Caso o contrato já esteja publicado no PNCP, o respectivo número de controle PNCP ou link direto;',
        '3. Relação dos empenhos, liquidações e ordens de pagamento vinculados a essa despesa, com descrição resumida do objeto/serviço prestado.', '',
        'Observação: trata-se de pedido estritamente informativo voltado ao acompanhamento cívico da transparência ativa. Agradeço desde já a atenção.',
      ].join('\n');
    }
    return [
      saudacao, '',
      'Com fundamento na Lei nº 12.527/2011 (Lei de Acesso à Informação, art. 8º, § 3º, incisos II e III), solicito informações públicas em formato aberto (CSV/JSON) ou link direto no Portal da Transparência municipal referentes à execução da seguinte emenda parlamentar federal:', '',
      `- Referência da emenda/plano de ação: ${lac.codigo_emenda}${numPlano}`,
      autorLinha,
      `- Valor previsto: ${valorRep} · Conta/Titular: ${rep?.titular_conta || lac.municipio_nome}`,
      rep?.status_execucao ? `- Situação registrada na base federal: ${rep.status_execucao}` : null, '',
      'Solicito:',
      '1. Relação das notas de empenho, liquidações e pagamentos realizados com os recursos dessa emenda (data, CNPJ do fornecedor privado contratado, razão social, objeto resumido e valor);',
      '2. Indicação dos respectivos processos licitatórios, contratos/atas e links no PNCP (quando aplicável);',
      '3. Caso o recurso ainda esteja em fase de licitação ou aguardando início de execução, confirmação dessa situação e previsão de divulgação em transparência ativa.', '',
      'Observação: trata-se de consulta estritamente informativa para fins de transparência pública. Agradeço a colaboração.',
    ].filter((l) => l !== null).join('\n');
  }

  const MODALIDADES_EMENDA = {
    pix: {
      slug: 'pix',
      rotulo: 'Pix · RP6',
      curto: 'Pix',
      nome: 'Transferência Especial ("Emenda Pix")',
      cls: 'badge-mod-pix',
      explicacao: 'Repasse individual direto à conta exclusiva do município/estado, sem convênio prévio (exige plano de ação e conta exclusiva pela ADPF 854/STF e LC 210/2024).',
    },
    finalidade: {
      slug: 'finalidade',
      rotulo: 'Finalidade · RP6',
      curto: 'Finalidade',
      nome: 'Individual — Finalidade Definida',
      cls: 'badge-mod-finalidade',
      explicacao: 'Emenda individual vinculada a projeto, obra, convênio ou ação específica pré-aprovada em ministério, com prestação de contas dedicada.',
    },
    bancada: {
      slug: 'bancada',
      rotulo: 'Bancada · RP7',
      curto: 'Bancada',
      nome: 'Emenda de Bancada Estadual (RP7)',
      cls: 'badge-mod-bancada',
      explicacao: 'Emenda coletiva escolhida em consenso pelos deputados e senadores do estado; pela Constituição (Art. 166-A), não pode tramitar como "Emenda Pix".',
    },
    saude: {
      slug: 'saude',
      rotulo: 'Saúde · SUS',
      curto: 'SUS',
      nome: 'Fundo a Fundo — Saúde (SUS)',
      cls: 'badge-mod-saude',
      explicacao: 'Recurso transferido diretamente do Fundo Nacional de Saúde ao Fundo Municipal ou Estadual de Saúde para ações e serviços do SUS.',
    },
    comissao: {
      slug: 'comissao',
      rotulo: 'Comissão · RP8',
      curto: 'Comissão',
      nome: 'Emenda de Comissão (RP8)',
      cls: 'badge-mod-comissao',
      explicacao: 'Emenda coletiva proposta por comissão temática permanente da Câmara dos Deputados ou do Senado Federal.',
    },
  };
  const ORDEM_MODALIDADES = ['pix', 'finalidade', 'bancada', 'saude', 'comissao'];

  function obterSlugModalidade(em) {
    if (!em) return 'finalidade';
    if (em.tipo_emenda_slug && MODALIDADES_EMENDA[em.tipo_emenda_slug]) return em.tipo_emenda_slug;
    const t = String(em.tipo_emenda || '').toLowerCase();
    if (t.includes('bancada') || t.includes('rp7')) return 'bancada';
    if (t.includes('comiss') || t.includes('rp8')) return 'comissao';
    if (t.includes('fundo a fundo') || (t.includes('saúde') && !t.includes('finalidade') && !t.includes('especial'))) return 'saude';
    if (t.includes('finalidade definida')) return 'finalidade';
    if (t.includes('especia') || t.includes('pix')) return 'pix';
    return 'finalidade';
  }

  function obterModalidade(em) {
    return MODALIDADES_EMENDA[obterSlugModalidade(em)] || MODALIDADES_EMENDA.finalidade;
  }

  function badgeModalidadeHtml(em) {
    const mod = obterModalidade(em);
    return `<span class="badge ${mod.cls}" title="${esc(`${mod.nome}: ${mod.explicacao}`)}">${esc(mod.rotulo)}</span>`;
  }

  const slugifyRadar = (str) =>
    String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 72);

  const MAPA_AREAS_CANON = {
    saude: 'Saúde',
    educacao: 'Educação',
    'seguranca publica': 'Segurança Pública',
    'assistencia social': 'Assistência Social',
    'transferencia especial': 'Transferência Especial',
    urbanismo: 'Urbanismo',
    agricultura: 'Agricultura',
    'encargos especiais': 'Encargos Especiais',
    'comercio e servicos': 'Comércio e Serviços',
    'desporto e lazer': 'Desporto e Lazer',
    transporte: 'Transporte',
    'direitos da cidadania': 'Direitos da Cidadania',
    'ciencia e tecnologia': 'Ciência e Tecnologia',
    'defesa nacional': 'Defesa Nacional',
    'organizacao agraria': 'Organização Agrária',
    cultura: 'Cultura',
    saneamento: 'Saneamento',
    'gestao ambiental': 'Gestão Ambiental',
    habitacao: 'Habitação',
    comunicacoes: 'Comunicações',
    trabalho: 'Trabalho',
    industria: 'Indústria',
    energia: 'Energia',
    'area nao detalhada': 'Área Não Detalhada',
    administracao: 'Administração',
    'previdencia social': 'Previdência Social',
    'essencial a justica': 'Essencial à Justiça',
    'relacoes exteriores': 'Relações Exteriores',
  };

  function normalizarAreaEmenda(raw) {
    const s = String(raw || 'Transferência Especial').trim();
    const first = s.split(',')[0].split('/')[0].trim().replace(/^\d+\s*-\s*/, '').trim();
    if (!first) return 'Outras Áreas';
    const key = first
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    return MAPA_AREAS_CANON[key] || first.charAt(0).toUpperCase() + first.slice(1);
  }

  function obterAreaInfo(em) {
    const label = normalizarAreaEmenda(em?.funcao_governo);
    return { label, slug: slugifyRadar(label) };
  }

  // Pré-computar conjunto de Top 50 cidades SSG para links diretos seguros (zero 404)
  const top50CidsSlugSet = (() => {
    const porMun = new Map();
    for (const r of DATA.repasses || []) {
      const k = r.codigo_ibge;
      if (!porMun.has(k)) porMun.set(k, { nome: r.municipio_nome, uf: r.municipio_uf, val: 0 });
      porMun.get(k).val += Number(r.valor_repassado || 0);
    }
    const top = [...porMun.values()].sort((a, b) => b.val - a.val).slice(0, 50);
    return new Set(top.map((m) => `${String(m.uf || '').toLowerCase()}-${slugifyRadar(m.nome)}`));
  })();

  function popularFiltroAreas() {
    if (!elFiltroArea) return;
    const prev = elFiltroArea.value;
    const mapa = new Map();
    for (const rep of DATA.repasses || []) {
      const em = emendaPorCodigo.get(rep.codigo_emenda);
      const info = obterAreaInfo(em);
      if (!mapa.has(info.slug)) mapa.set(info.slug, { slug: info.slug, label: info.label, qtd: 0, val: 0 });
      const it = mapa.get(info.slug);
      it.qtd += 1;
      it.val += Number(rep.valor_repassado || 0);
    }
    const lista = [...mapa.values()].sort((a, b) => b.val - a.val);
    elFiltroArea.innerHTML = '<option value="">Todas as áreas</option>';
    for (const a of lista) {
      const opt = document.createElement('option');
      opt.value = a.slug;
      opt.textContent = `${a.label} (${a.qtd})`;
      elFiltroArea.appendChild(opt);
    }
    if (prev && lista.some((a) => a.slug === prev)) elFiltroArea.value = prev;
  }

  function renderBarraTiposEmenda() {
    if (!elBarraTipos) return;
    const uf = elFiltroUf.value;
    const ano = elFiltroAno.value;
    const areaAtiva = elFiltroArea?.value || '';
    const partido = elFiltroPartido.value;
    const mun = elFiltroMun.value;
    const parl = elFiltroParl.value;
    const tipoAtivo = elFiltroTipoEmenda?.value || '';

    const resumo = new Map();
    let totalBase = 0;
    let valorBase = 0;
    for (const rep of DATA.repasses) {
      const em = emendaPorCodigo.get(rep.codigo_emenda);
      if (uf && rep.municipio_uf !== uf) continue;
      if (areaAtiva && obterAreaInfo(em).slug !== areaAtiva) continue;
      if (ano && String(em?.ano_emenda) !== ano) continue;
      if (partido && em?.parlamentar_partido !== partido) continue;
      if (mun && rep.codigo_ibge !== mun) continue;
      if (parl && em?.parlamentar_id !== parl) continue;
      const slug = obterSlugModalidade(em);
      const val = Number(rep.valor_repassado || 0);
      totalBase += 1;
      valorBase += val;
      if (!resumo.has(slug)) resumo.set(slug, { slug, qtd: 0, total: 0 });
      const it = resumo.get(slug);
      it.qtd += 1;
      it.total += val;
    }

    const presentes = ORDEM_MODALIDADES.filter((s) => resumo.has(s)).map((s) => ({
      ...MODALIDADES_EMENDA[s],
      ...resumo.get(s),
    }));
    const ativaObj = tipoAtivo ? MODALIDADES_EMENDA[tipoAtivo] : null;
    const linkTipoDedicado =
      ativaObj && resumo.has(ativaObj.slug)
        ? `<a class="btn-tipo-chip" href="${SUB_ROOT}tipos/${esc(ativaObj.slug)}/index.html" style="text-decoration:none;border-color:#0b4f3a;color:#0b4f3a;font-weight:700;">Página dedicada (${esc(ativaObj.rotulo)}) ↗</a>`
        : '';

    elBarraTipos.innerHTML = `
      <div class="tipo-emenda-head">
        <strong>Modalidade da Emenda (Art. 166 / 166-A CF)</strong>
        <span class="muted" style="font-size:0.79rem;">${
          ativaObj
            ? `${esc(ativaObj.nome)}: ${esc(ativaObj.explicacao)}`
            : 'Clique em uma modalidade para comparar Emenda Pix, Finalidade Definida, Bancada RP7 e SUS'
        }</span>
      </div>
      <div class="tipo-emenda-pills" role="group" aria-label="Filtrar por tipo de emenda">
        <button type="button" class="btn-tipo-chip btn-tipo-all ${!tipoAtivo ? 'active' : ''}" data-tipo="" aria-pressed="${!tipoAtivo ? 'true' : 'false'}">
          Todas (${totalBase.toLocaleString('pt-BR')} · ${esc(fmtCompacto(valorBase))})
        </button>
        ${presentes
          .map(
            (m) => `
          <button type="button" class="btn-tipo-chip ${m.cls} ${tipoAtivo === m.slug ? 'active' : ''}" data-tipo="${esc(m.slug)}" aria-pressed="${tipoAtivo === m.slug ? 'true' : 'false'}" title="${esc(m.explicacao)}">
            <strong>${esc(m.rotulo)}</strong>
            <span>${m.qtd.toLocaleString('pt-BR')} · ${esc(fmtCompacto(m.total))}</span>
          </button>`
          )
          .join('')}
        ${linkTipoDedicado}
      </div>
    `;

    elBarraTipos.querySelectorAll('button.btn-tipo-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.tipo || '';
        if (elFiltroTipoEmenda) elFiltroTipoEmenda.value = val;
        if (elFiltroTipoEmendaLac) elFiltroTipoEmendaLac.value = val;
        paginaAtual = 1;
        renderTabelaEmendas();
        renderLacunas();
      });
    });
  }

  function analisarEscopoEConta(rep) {
    const titular = String(rep?.titular_conta || '').trim();
    const titularUp = titular.toUpperCase();
    const fonte = String(rep?.fonte_sistema || '');
    const ehCgu = fonte === 'CGU_TRANSPARENCIA';
    const ehMultiplo = titularUp.startsWith('MÚLTIPLO') || titularUp.startsWith('MULTIPLO');
    const ehNacional = titularUp.startsWith('NACIONAL');
    const ehEstadual = /\(UF\)/i.test(titular);

    let badgeEscopo = '';
    let avisoEscopo = '';
    if (ehCgu && ehMultiplo) {
      badgeEscopo = '<span class="badge badge-info" title="A CGU consolidou vários municípios/beneficiários nesta emenda sob Localidade: MÚLTIPLO; a capital aparece apenas como referência estadual.">Vários municípios (MÚLTIPLO)</span>';
      avisoEscopo = 'Localidade consolidada como MÚLTIPLO na CGU (emenda dividida entre vários municípios/beneficiários; a capital aparece apenas como referência estadual).';
    } else if (ehCgu && ehNacional) {
      badgeEscopo = '<span class="badge badge-info" title="Recurso classificado como Nacional na API da CGU.">Execução Nacional</span>';
      avisoEscopo = 'Recurso classificado como Nacional na CGU (execução federal ou multirregional; a capital aparece apenas como referência estadual).';
    } else if (ehCgu && ehEstadual) {
      badgeEscopo = '<span class="badge badge-info" title="Recurso de abrangência estadual (UF) na API da CGU.">Abrangência Estadual (UF)</span>';
      avisoEscopo = 'Recurso de abrangência estadual (UF) na CGU; a capital aparece apenas como referência do estado.';
    }

    if (ehCgu) {
      if (ehMultiplo) {
        return {
          badgeEscopo,
          avisoEscopo,
          contaCls: 'badge-info',
          contaLabel: 'Múltiplas contas (CGU)',
          contaDesc: 'Emenda dividida entre vários municípios/beneficiários (Localidade: MÚLTIPLO). A API da CGU não publica agência/conta — cada município contemplado possui sua própria conta exclusiva no Transferegov / Painel TCU.',
          chkCls: 'chk-pending',
          chkText: '— Múltiplas contas (não exibidas pela API CGU)',
        };
      }
      if (ehNacional) {
        return {
          badgeEscopo,
          avisoEscopo,
          contaCls: 'badge-info',
          contaLabel: 'Não informada (API CGU)',
          contaDesc: 'Execução federal/nacional (Localidade: Nacional). A API /emendas da CGU não retorna número de agência/conta bancária — consulte os documentos SIAFI vinculados.',
          chkCls: 'chk-pending',
          chkText: '— Conta não exibida pela API CGU',
        };
      }
      return {
        badgeEscopo,
        avisoEscopo,
        contaCls: 'badge-info',
        contaLabel: 'Não informada (API CGU)',
        contaDesc: `${titular}. A API /emendas da CGU não publica número de agência/conta bancária — esse dado só consta nos planos individuais do Transferegov ou extratos do Painel TCU.`,
        chkCls: 'chk-pending',
        chkText: '— Conta não exibida pela API CGU',
      };
    }

    if (rep?.conta_bancaria_exclusiva) {
      return {
        badgeEscopo,
        avisoEscopo,
        contaCls: 'badge-ok',
        contaLabel: fonte === 'TRANSFEREGOV' ? 'Conta verificada' : 'Vinculada',
        contaDesc: titular || 'Conta bancária específica registrada na fonte oficial.',
        chkCls: 'chk-ok',
        chkText: '✓ Conta Exclusiva',
      };
    }

    return {
      badgeEscopo,
      avisoEscopo,
      contaCls: 'badge-crit',
      contaLabel: 'Ausente / não aberta',
      contaDesc: `${titular || 'Beneficiário'} — ainda sem agência e conta exclusiva registradas no Transferegov.`,
      chkCls: 'chk-crit',
      chkText: '✗ Conta Exclusiva',
    };
  }

  function obterRepassesFiltrados() {
    const uf = elFiltroUf.value;
    const tipoMod = elFiltroTipoEmenda?.value || '';
    const areaSlug = elFiltroArea?.value || '';
    const ano = elFiltroAno.value;
    const partido = elFiltroPartido.value;
    const mun = elFiltroMun.value;
    const parl = elFiltroParl.value;
    const busca = elFiltroBusca.value.trim().toLowerCase();
    const ordem = elFiltroOrdem.value;

    const filtrados = DATA.repasses.filter((rep) => {
      const em = emendaPorCodigo.get(rep.codigo_emenda);
      if (uf && rep.municipio_uf !== uf) return false;
      if (tipoMod && obterSlugModalidade(em) !== tipoMod) return false;
      if (areaSlug && obterAreaInfo(em).slug !== areaSlug) return false;
      if (ano && String(em?.ano_emenda) !== ano) return false;
      if (partido && em?.parlamentar_partido !== partido) return false;
      if (mun && rep.codigo_ibge !== mun) return false;
      if (parl && em?.parlamentar_id !== parl) return false;
      if (!busca) return true;

      const pags = pagamentosPorRepasse.get(rep.id) || [];
      const mod = obterModalidade(em);
      const areaInfo = obterAreaInfo(em);
      const texto = [
        rep.codigo_emenda,
        rep.municipio_nome,
        rep.municipio_uf,
        rep.titular_conta,
        rep.status_execucao,
        em?.parlamentar_nome,
        em?.parlamentar_partido,
        em?.funcao_governo,
        areaInfo.label,
        em?.tipo_emenda,
        mod.rotulo,
        mod.nome,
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
    let qtdLacunas = 0;
    let qtdMinutas = 0;
    if (modoChunksUf && DATA.repasse_stats) {
      for (const rep of repassesFiltrados) {
        const st = DATA.repasse_stats[rep.id];
        if (st) {
          qtdLacunas += st.l || 0;
          qtdMinutas += st.m || 0;
        }
      }
    } else {
      const lacs = DATA.lacunas.filter((l) => idsRep.has(l.repasse_id));
      const lacIds = new Set(lacs.map((l) => l.id));
      qtdLacunas = lacs.length;
      qtdMinutas = DATA.pedidos_lai.filter((m) => lacIds.has(m.lacuna_id)).length;
    }

    const kpis = [
      { lbl: 'Emendas / Planos', val: repassesFiltrados.length.toLocaleString('pt-BR'), sub: `${muns.size.toLocaleString('pt-BR')} município(s) atendido(s)` },
      { lbl: 'Volume Previsto', val: fmtCompacto(totalPrevisto), sub: fmtMoeda(totalPrevisto) },
      { lbl: 'Empenhado (SIAFI)', val: fmtCompacto(totalEmpenhado), sub: `${pctEmp}% do previsto` },
      { lbl: 'Executado Declarado', val: fmtCompacto(totalExecutado), sub: `${pctExec}% em relatórios/extrato` },
      { lbl: 'Lacunas & Minutas LAI', val: qtdLacunas.toLocaleString('pt-BR'), sub: `${qtdMinutas.toLocaleString('pt-BR')} minuta(s) LAI pronta(s)` },
    ];

    elKpi.innerHTML = kpis
      .map(
        (k) => `
        <div class="kpi-box">
          <strong>${esc(k.val)}</strong>
          <span class="kpi-box-lbl">${esc(k.lbl)}</span>
          <span>${esc(k.sub)}</span>
        </div>
      `
      )
      .join('');

    renderPanoramaEmendas(repassesFiltrados, { totalPrevisto, totalEmpenhado, totalExecutado, pctEmp, pctExec });
  }

  function renderPanoramaEmendas(repassesFiltrados, totais) {
    if (!elPanorama) return;
    const ufAtual = elFiltroUf.value;
    const anoAtual = elFiltroAno.value;
    const areaAtual = elFiltroArea?.value || '';

    // 1. Top 6 Estados (quando Brasil inteiro) ou Top 6 Municípios (quando 1 UF selecionada)
    const mapaDest = new Map();
    const mapaAreas = new Map();
    const mapaAnos = new Map();

    for (const rep of repassesFiltrados) {
      const em = emendaPorCodigo.get(rep.codigo_emenda);
      const val = Number(rep.valor_repassado || 0);

      // Destino (UF ou Município)
      const destKey = ufAtual ? rep.codigo_ibge : rep.municipio_uf;
      const destLabel = ufAtual
        ? rep.municipio_nome
        : `${rep.municipio_uf} · ${catUfs[rep.municipio_uf]?.nome || rep.municipio_uf}`;
      if (!mapaDest.has(destKey)) mapaDest.set(destKey, { key: destKey, label: destLabel, uf: rep.municipio_uf, total: 0, qtd: 0 });
      const dIt = mapaDest.get(destKey);
      dIt.total += val;
      dIt.qtd += 1;

      // Área / Função de Governo (normalizada e unificada)
      const areaInfo = obterAreaInfo(em);
      if (!mapaAreas.has(areaInfo.slug)) mapaAreas.set(areaInfo.slug, { slug: areaInfo.slug, label: areaInfo.label, total: 0, qtd: 0 });
      const aIt = mapaAreas.get(areaInfo.slug);
      aIt.total += val;
      aIt.qtd += 1;

      // Ano da Emenda
      const ano = String(em?.ano_emenda || anoCorrente);
      if (!mapaAnos.has(ano)) mapaAnos.set(ano, { ano, total: 0, qtd: 0 });
      const yIt = mapaAnos.get(ano);
      yIt.total += val;
      yIt.qtd += 1;
    }

    const topDest = [...mapaDest.values()].sort((a, b) => b.total - a.total).slice(0, 6);
    const maxDest = Math.max(...topDest.map((x) => x.total), 1);

    const topAreas = [...mapaAreas.values()].sort((a, b) => b.total - a.total).slice(0, 5);
    const maxArea = Math.max(...topAreas.map((x) => x.total), 1);
    const areaCores = ['', 'hbar-fill-gold', 'hbar-fill-blue', 'hbar-fill-teal', 'hbar-fill-purple'];

    const listaAnos = exercicios.map((a) => {
      const k = String(a);
      return mapaAnos.get(k) || { ano: k, total: 0, qtd: 0 };
    });

    const pctEmpNum = Math.min(100, Math.max(0, Number(totais.pctEmp || 0)));
    const pctExecNum = Math.min(100, Math.max(0, Number(totais.pctExec || 0)));

    elPanorama.innerHTML = `
      <div class="panorama-card">
        <h3>${ufAtual ? `Execução & Principais Cidades em ${esc(catUfs[ufAtual]?.nome || ufAtual)}` : 'Execução Orçamentária & Top Estados (27 UFs)'}</h3>
        <p class="panorama-sub">${ufAtual ? 'Clique em uma cidade para abrir sua página dedicada ou filtrar direto na tabela.' : 'Clique em qualquer estado abaixo para abrir a página dedicada da UF ↗'}</p>

        <div class="exec-bar-group">
          <div class="exec-bar-item">
            <div class="exec-bar-head">
              <strong>Empenhado no SIAFI (reservado pela União)</strong>
              <span>${esc(totais.pctEmp)}% · ${esc(fmtCompacto(totais.totalEmpenhado))}</span>
            </div>
            <div class="exec-track"><div class="exec-fill-emp" style="width:${pctEmpNum}%"></div></div>
          </div>
          <div class="exec-bar-item">
            <div class="exec-bar-head">
              <strong>Executado Declarado (prestação de contas na ponta)</strong>
              <span>${esc(totais.pctExec)}% · ${esc(fmtCompacto(totais.totalExecutado))}</span>
            </div>
            <div class="exec-track"><div class="exec-fill-exec" style="width:${pctExecNum}%"></div></div>
          </div>
        </div>

        <div class="hbar-list">
          ${
            topDest.length
              ? topDest
                  .map((d) => {
                    const w = Math.max(5, Math.round((d.total / maxDest) * 100));
                    if (!ufAtual) {
                      const ufHref = `${SUB_ROOT}uf/${esc(String(d.key || '').toLowerCase())}/index.html`;
                      return `
                        <a class="hbar-row" href="${ufHref}" title="Abrir página dedicada de ${esc(d.label)}: ${esc(fmtMoeda(d.total))} (${d.qtd} emendas)">
                          <span class="hbar-lbl">${esc(d.label)} <span class="hbar-arrow" aria-hidden="true">↗</span></span>
                          <div class="hbar-track"><div class="hbar-fill" style="width:${w}%"></div></div>
                          <span class="hbar-val">${esc(fmtCompacto(d.total))} (${d.qtd})</span>
                        </a>`;
                    }
                    const cSlug = `${String(d.uf || ufAtual).toLowerCase()}-${slugifyRadar(d.label)}`;
                    if (top50CidsSlugSet.has(cSlug)) {
                      return `
                        <a class="hbar-row" href="${SUB_ROOT}cidades/${esc(cSlug)}/index.html" title="Abrir página dedicada de ${esc(d.label)}: ${esc(fmtMoeda(d.total))} (${d.qtd} emendas)">
                          <span class="hbar-lbl">${esc(d.label)} <span class="hbar-arrow" aria-hidden="true">↗</span></span>
                          <div class="hbar-track"><div class="hbar-fill" style="width:${w}%"></div></div>
                          <span class="hbar-val">${esc(fmtCompacto(d.total))} (${d.qtd})</span>
                        </a>`;
                    }
                    const ativo = elFiltroMun.value === d.key;
                    return `
                      <button type="button" class="hbar-row btn-pan-dest ${ativo ? 'is-active' : ''}" data-dest="${esc(d.key)}" data-modo="mun" title="${esc(d.label)}: ${esc(fmtMoeda(d.total))} (${d.qtd} emendas)">
                        <span class="hbar-lbl">${esc(d.label)}</span>
                        <div class="hbar-track"><div class="hbar-fill" style="width:${w}%"></div></div>
                        <span class="hbar-val">${esc(fmtCompacto(d.total))} (${d.qtd})</span>
                      </button>`;
                  })
                  .join('')
              : '<span class="muted" style="font-size:0.84rem;">Sem destinos para exibir com os filtros atuais.</span>'
          }
        </div>
      </div>

      <div class="panorama-card">
        <h3>Para onde vai o recurso (por Área) &amp; Exercícios</h3>
        <p class="panorama-sub">Clique em uma área para abrir sua página dedicada ↗ ou filtre por ano (2024–2026) abaixo.</p>

        <div class="hbar-list">
          ${
            topAreas.length
              ? topAreas
                  .map((a, idx) => {
                    const w = Math.max(5, Math.round((a.total / maxArea) * 100));
                    const ativo = areaAtual === a.slug;
                    return `
                      <a class="hbar-row ${ativo ? 'is-active' : ''}" href="${SUB_ROOT}areas/${esc(a.slug)}/index.html" title="Abrir página dedicada de ${esc(a.label)}: ${esc(fmtMoeda(a.total))} (${a.qtd} emendas)">
                        <span class="hbar-lbl">${esc(a.label)} <span class="hbar-arrow" aria-hidden="true">↗</span></span>
                        <div class="hbar-track"><div class="hbar-fill ${areaCores[idx % areaCores.length]}" style="width:${w}%"></div></div>
                        <span class="hbar-val">${esc(fmtCompacto(a.total))} (${a.qtd})</span>
                      </a>`;
                  })
                  .join('')
              : '<span class="muted" style="font-size:0.84rem;">Sem áreas para exibir com os filtros atuais.</span>'
          }
        </div>

        <div class="year-mini-grid" aria-label="Filtrar por ano da emenda">
          ${listaAnos
            .map(
              (y) => `
            <button type="button" class="year-mini-btn ${anoAtual === y.ano ? 'active' : ''}" data-ano="${esc(y.ano)}">
              <strong>${esc(y.ano)} · ${esc(fmtCompacto(y.total))}</strong>
              <span>${y.qtd.toLocaleString('pt-BR')} emenda(s)</span>
            </button>`
            )
            .join('')}
        </div>
      </div>
    `;

    elPanorama.querySelectorAll('.btn-pan-dest').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.dest;
        elFiltroMun.value = elFiltroMun.value === val ? '' : val;
        paginaAtual = 1;
        renderTabelaEmendas();
      });
    });

    elPanorama.querySelectorAll('.year-mini-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ano = btn.dataset.ano || '';
        elFiltroAno.value = elFiltroAno.value === ano ? '' : ano;
        paginaAtual = 1;
        renderTabelaEmendas();
      });
    });
  }

  function verEmendasDoParlamentar(parlId) {
    const parl = parlPorId.get(parlId);
    if (parl?.uf && elFiltroUf.value !== parl.uf) {
      elFiltroUf.value = parl.uf;
      popularFiltrosPorUf();
    }
    // Limpa filtros residuais para evitar conflito (ex.: partido PSOL ou município antigo)
    elFiltroAno.value = '';
    if (elFiltroArea) elFiltroArea.value = '';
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
    const repAlvo = DATA.repasses.find((r) => r.codigo_emenda === codigoEmenda);
    if (repAlvo?.municipio_uf && modoChunksUf && !ufsCarregadas.has(repAlvo.municipio_uf)) {
      elListaLacunas.innerHTML = `<div class="card muted">Carregando lacunas e minutas LAI de ${esc(repAlvo.municipio_uf)} sob demanda...</div>`;
      ativarAba('tab-lai');
      carregarUfSobDemanda(repAlvo.municipio_uf).then(() => renderLacunas());
      return;
    }
    renderLacunas();
    ativarAba('tab-lai');
    document.getElementById('tab-lai')?.scrollIntoView({ behavior: 'smooth' });
  }

  function renderTabelaEmendas() {
    renderBarraTiposEmenda();
    ultimasLinhasFiltradas = obterRepassesFiltrados();
    renderKpis(ultimasLinhasFiltradas);

    const totalPaginas = Math.max(1, Math.ceil(ultimasLinhasFiltradas.length / ITENS_POR_PAGINA));
    if (paginaAtual > totalPaginas) paginaAtual = totalPaginas;
    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
    const fatia = ultimasLinhasFiltradas.slice(inicio, inicio + ITENS_POR_PAGINA);

    elTituloTab.textContent = `Emendas e Repasses Rastreados (${ultimasLinhasFiltradas.length} registro(s))`;
    const temFiltroAtivo = Boolean(
      elFiltroUf.value || elFiltroTipoEmenda?.value || elFiltroArea?.value || elFiltroAno.value || elFiltroPartido.value || elFiltroMun.value || elFiltroParl.value || elFiltroBusca.value.trim()
    );
    elPaginacao.innerHTML = `
      ${temFiltroAtivo ? '<button type="button" class="btn-secondary btn-limpar-filtros-visao" style="font-size:0.78rem;padding:5px 10px;">× Limpar filtros</button>' : ''}
      <span>Página ${paginaAtual} de ${totalPaginas}</span>
      <button type="button" class="btn-secondary" id="pg-prev" ${paginaAtual <= 1 ? 'disabled' : ''}>Anterior</button>
      <button type="button" class="btn-secondary" id="pg-next" ${paginaAtual >= totalPaginas ? 'disabled' : ''}>Próxima</button>
    `;
    elPaginacao.querySelector('.btn-limpar-filtros-visao')?.addEventListener('click', () => {
      elFiltroUf.value = '';
      if (elFiltroTipoEmenda) elFiltroTipoEmenda.value = '';
      if (elFiltroTipoEmendaLac) elFiltroTipoEmendaLac.value = '';
      if (elFiltroArea) elFiltroArea.value = '';
      elFiltroAno.value = '';
      elFiltroPartido.value = '';
      elFiltroMun.value = '';
      elFiltroParl.value = '';
      elFiltroBusca.value = '';
      regiaoAtiva = '';
      popularFiltrosPorUf();
      atualizarTudo();
    });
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
            Este recorte consulta as APIs públicas de <strong>Transferências Especiais ("Emendas Pix" — Transferegov)</strong> e <strong>Portal da Transparência (CGU, 2024–2026)</strong>. No recorte selecionado (${esc(elFiltroUf.value || 'Brasil — 27 UFs')}), ${esc(partidoSel)} retornou <strong>0 registros</strong> com os filtros atuais. Isso ocorre quando:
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
        const stRep = DATA.repasse_stats?.[rep.id];
        const qtdLacRep = lacs.length > 0 ? lacs.length : (stRep?.l || 0);
        const empVal = Number(em?.valor_empenhado || 0);
        const ehMinutaPendente = String(rep.status_execucao || '').includes('Minuta pendente');
        const badgeEmp =
          empVal > 0 && !ehMinutaPendente
            ? `<div class="status-dot status-dot-ok">Empenhado: ${esc(fmtCompacto(empVal))}</div>`
            : ehMinutaPendente
              ? `<div class="status-dot status-dot-warn">Minuta pendente (${esc(fmtCompacto(empVal))})</div>`
              : `<div class="status-dot status-dot-crit">Sem Empenho SIAFI</div>`;
        const partidoHtml = em?.parlamentar_partido
          ? ` <span class="badge badge-party">${esc(em.parlamentar_partido)}</span>`
          : '';
        const tiposResumo = lacs.length > 0
          ? lacs.map((l) => [l.tipo_lacuna, l.severidade])
          : (stRep?.t || []);
        const temCritica = tiposResumo.some(([, sevL]) => sevL === 'lacuna_critica');
        const badgesLacDetalhe = tiposResumo
          .map(([tipoL, sevL]) => {
            const cls = sevL === 'lacuna_critica' ? 'badge-crit' : sevL === 'atencao' ? 'badge-warn' : 'badge-info';
            return `<span class="badge ${cls}">${esc(ROTULO_CURTO_LACUNA[tipoL] || tipoL)}</span>`;
          })
          .join(' ');
        const blocoStatusLac =
          qtdLacRep > 0
            ? `
              <div class="audit-only" style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;">${badgesLacDetalhe}</div>
              <button type="button" class="lac-summary-link btn-ver-lacunas-emenda" data-emenda="${esc(rep.codigo_emenda)}">
                <span class="status-dot ${temCritica ? 'status-dot-crit' : 'status-dot-warn'}" style="margin:0">${qtdLacRep} lacuna(s)</span> · LAI →
              </button>
            `
            : '<div class="status-dot status-dot-ok">Rastro completo</div>';

        const cargoCurto = String(em?.parlamentar_cargo || '')
          .replace(/Senador\(a\) da República/i, 'Senador(a)')
          .replace(/Deputado\(a\) Federal/i, 'Deputado(a)')
          .replace(/\s*\(Em exercício\)/i, '')
          .replace(/\s*\(Licenciado[^)]*\)/i, ' · Licenciado');

        const escopoContaTab = analisarEscopoEConta(rep);
        return `
          <tr>
            <td>
              <div class="cell-primary">${esc(rep.codigo_emenda)}</div>
              <div class="cell-badges-row">
                <span class="badge badge-info">${esc(em?.ano_emenda || '')}</span>
                ${badgeModalidadeHtml(em)}
              </div>
              ${em?.funcao_governo ? `<div class="cell-meta">${esc(em.funcao_governo)}</div>` : ''}
            </td>
            <td>
              <div class="cell-primary">${esc(em?.parlamentar_nome || '—')}${partidoHtml}</div>
              <div class="cell-meta">${esc(cargoCurto)}</div>
            </td>
            <td>
              <div class="cell-primary">${esc(rep.municipio_nome)} (${esc(rep.municipio_uf)}) ${escopoContaTab.badgeEscopo}</div>
              <div class="cell-meta">${esc(rep.titular_conta)}</div>
            </td>
            <td>
              <div class="cell-money">${esc(fmtMoeda(rep.valor_repassado))}</div>
              ${badgeEmp}
            </td>
            <td>${blocoStatusLac}</td>
            <td class="audit-only">
              <div class="muted">${esc(rep.fonte_sistema)} · IBGE ${esc(rep.codigo_ibge)}</div>
              <a href="${esc(rep.fonte_url)}" target="_blank" rel="noopener noreferrer">Endpoint oficial</a>
              <div class="muted"><code>${esc(rep.raw_sha256.slice(0, 10))}…</code></div>
            </td>
            <td><button type="button" class="btn-secondary btn-ver-repasse" data-repasse="${esc(rep.id)}">Inspecionar →</button></td>
          </tr>
        `;
      })
      .join('');

    elTabelaEmendas.querySelectorAll('.btn-ver-repasse').forEach((btn) => {
      btn.addEventListener('click', () => {
        garantirOpcaoSeletorRepasse(btn.dataset.repasse);
        ativarAba('tab-detalhe');
        renderDetalheRepasse(btn.dataset.repasse);
        window.scrollTo({ top: 0, behavior: 'smooth' });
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
        statsPorParl.set(em.parlamentar_id, { qtd: 0, previsto: 0, empenhado: 0, tipos: {} });
      }
      const st = statsPorParl.get(em.parlamentar_id);
      st.qtd += 1;
      st.previsto += Number(em.valor_alocado || 0);
      st.empenhado += Number(em.valor_empenhado || 0);
      const slug = obterSlugModalidade(em);
      st.tipos[slug] = (st.tipos[slug] || 0) + 1;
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
    const resumoMeta = [
      `Transferegov + API CGU (${uf || `${ufs.length} UFs`})`,
      licenciadosComEmendas.length > 0 ? `${licenciadosComEmendas.length} licenciado(s) c/ emendas` : null,
      partidosSemDados.length > 0 ? `${partidosSemDados.length} sigla(s) sem registro neste recorte` : 'Todas as siglas com cobertura',
    ]
      .filter(Boolean)
      .join(' · ');

    const avisoLicenciados =
      licenciadosComEmendas.length > 0
        ? `<div class="cobertura-subbloco">
             <strong>Parlamentares licenciados / 57ª Legislatura com emendas (${licenciadosComEmendas.length}):</strong>
             <div class="cobertura-chips-wrap">${licenciadosComEmendas
               .map((p) => `<span class="badge badge-info">${esc(p.nome)} (${esc(p.partido || 'S/P')})</span>`)
               .join('')}</div>
           </div>`
        : '';

    elCardCoberturaPartidos.innerHTML = `
      <details class="cobertura-details">
        <summary class="cobertura-summary">
          <div class="cobertura-summary-left">
            <span class="badge badge-info">Cobertura</span>
            <span><strong>Transparência da Cobertura:</strong> ${esc(resumoMeta)}</span>
          </div>
          <span class="cobertura-toggle-lbl">Ver detalhes ▾</span>
        </summary>
        <div class="cobertura-body">
          <p style="margin:0 0 8px;">
            Este painel combina <strong>Transferências Especiais ("Emendas Pix" — Transferegov, 2024–2026)</strong> com a <strong>API do Portal da Transparência (CGU)</strong>, incluindo <strong>Emendas com Finalidade Definida</strong> (Saúde, Educação, Convênios), <strong>Emendas Conjuntas das Bancadas Estaduais (RP7)</strong> e checagem <strong>CEIS/CNEP</strong>.
          </p>
          ${avisoLicenciados}
          ${
            partidosSemDados.length > 0
              ? `<div class="cobertura-subbloco">
                   <strong>Siglas/bancadas ainda sem registros neste recorte (${partidosSemDados.length}):</strong>
                   <div class="cobertura-chips-wrap">${chipsSemDados}</div>
                   <p class="muted" style="margin:6px 0 0;"><strong>Por quê?</strong> Parlamentares podem ter estado licenciados em cargos no Poder Executivo (ex.: Ministérios) ou sem emendas liquidadas no período consultado.</p>
                 </div>`
              : '<p class="muted" style="margin:6px 0 0;">Todos os partidos representados na UF possuem emendas integradas neste recorte.</p>'
          }
        </div>
      </details>
    `;

    elTabelaBancada.innerHTML = lista
      .map((p) => {
        const st = statsPorParl.get(p.id) || { qtd: 0, previsto: 0, empenhado: 0, tipos: {} };
        const perfilLink = p.url_perfil
          ? `<a href="${esc(p.url_perfil)}" target="_blank" rel="noopener noreferrer">Perfil oficial</a>`
          : '<span class="muted">—</span>';
        const badgeLic =
          p.em_exercicio !== 1
            ? ' <span class="badge badge-info" title="Parlamentar licenciado ou fora de exercício atual na 57ª Legislatura">Licenciado / 57ª Leg.</span>'
            : '';
        const mixPartes = ORDEM_MODALIDADES
          .filter((s) => (st.tipos?.[s] || 0) > 0)
          .map((s) => ({ slug: s, n: st.tipos[s], curto: MODALIDADES_EMENDA[s].curto }));
        const mixTexto = mixPartes.map((x) => `${x.n} ${x.curto}`).join(' · ');
        const mixBarHtml =
          st.qtd > 0 && mixPartes.length > 0
            ? `<div class="parl-mix-line">${esc(mixTexto)}</div>
               <div class="parl-mix-bar" role="img" aria-label="Composição por tipo: ${esc(mixTexto)}">
                 ${mixPartes.map((x) => `<span class="parl-mix-seg-${esc(x.slug)}" style="width:${((x.n / st.qtd) * 100).toFixed(1)}%"></span>`).join('')}
               </div>`
            : '';
        return `
          <tr>
            <td><strong>${esc(p.nome)}</strong>${badgeLic}</td>
            <td><span class="badge badge-party">${esc(p.partido || 'S/P')}</span> <span class="muted">${esc(p.uf || '')}</span></td>
            <td>${esc(p.cargo)}</td>
            <td>${st.qtd > 0 ? `<span class="badge badge-ok">${st.qtd} emenda(s)</span>${mixBarHtml}` : '<span class="muted">0 neste recorte</span>'}</td>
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
    if (modoChunksUf && rep.municipio_uf && !ufsCarregadas.has(rep.municipio_uf)) {
      elCardTrilha.innerHTML = `<div class="muted" style="padding:8px 0;">Carregando detalhes oficiais, pagamentos (CNPJ), sócios QSA e contratos PNCP de <strong>${esc(rep.municipio_uf)}</strong>...</div>`;
      elCardLacunasRep.style.display = 'none';
      elCardDocs.style.display = 'none';
      elTabelaPagamentos.innerHTML = '<tr><td colspan="5" class="muted">Carregando dados do estado sob demanda...</td></tr>';
      carregarUfSobDemanda(rep.municipio_uf).then((ok) => {
        if (ok) {
          renderDetalheRepasse(rep.id);
        } else {
          elCardTrilha.innerHTML = `<div class="muted">Não foi possível carregar o pacote detalhado de <strong>${esc(rep.municipio_uf)}</strong> agora. Recarregue a página para tentar novamente.</div>`;
        }
      });
      return;
    }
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

    const modRep = obterModalidade(em);
    const infoConta = analisarEscopoEConta(rep);
    elCardTrilha.innerHTML = `
      <h3>${esc(rep.municipio_nome)} (${esc(rep.municipio_uf)}) — ${esc(fmtMoeda(rep.valor_repassado))} <span class="badge badge-info">Ano ${esc(em?.ano_emenda)}</span> ${badgeModalidadeHtml(em)} ${infoConta.badgeEscopo}</h3>
      <div class="mod-explain-box ${modRep.cls}">
        <strong>Como funciona (${esc(modRep.nome)}):</strong>
        <span>${esc(modRep.explicacao)}</span>
      </div>
      ${infoConta.avisoEscopo ? `<p class="muted" style="margin:6px 0 0;"><strong>Abrangência na CGU:</strong> ${esc(infoConta.avisoEscopo)}</p>` : ''}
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
          <span class="badge ${infoConta.contaCls}">${esc(infoConta.contaLabel)}</span>
          <p class="muted">${esc(infoConta.contaDesc)}</p>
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
      (pagamentosPrivPorRepasse.get(r.id)?.length || 0) > 0 || (DATA.repasse_stats?.[r.id]?.p || 0) > 0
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
        garantirOpcaoSeletorRepasse(btn.dataset.repasse);
        ativarAba('tab-detalhe');
        renderDetalheRepasse(btn.dataset.repasse);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    if (modoChunksUf) {
      if (uf && !ufsCarregadas.has(uf)) {
        elListaLacunas.innerHTML = `<div class="card muted">Carregando lacunas e minutas LAI oficiais de <strong>${esc(uf)}</strong> sob demanda...</div>`;
        carregarUfSobDemanda(uf).then(() => renderLacunas());
        return;
      }
      if (!uf && ufsCarregadas.size === 0) {
        const ufInicial = ufs.includes('SP') ? 'SP' : ufs[0];
        if (ufInicial) {
          elListaLacunas.innerHTML = `<div class="card muted">Carregando amostra inicial de lacunas (${esc(ufInicial)}) sob demanda...</div>`;
          carregarUfSobDemanda(ufInicial).then(() => renderLacunas());
          return;
        }
      }
    }

    const minutaPorLacuna = new Map(DATA.pedidos_lai.map((p) => [p.lacuna_id, p]));
    const modoAuditoria = document.body.dataset.mode === 'auditoria';
    const tipoModLac = elFiltroTipoEmendaLac?.value || '';
    let ocultasTecnicas = 0;

    const lacunasFiltradas = DATA.lacunas.filter((l) => {
      if (uf && l.municipio_uf !== uf) return false;
      if (crit && l.severidade !== crit) return false;
      if (tipo && l.tipo_lacuna !== tipo) return false;
      if (tipoModLac && obterSlugModalidade(emendaPorCodigo.get(l.codigo_emenda)) !== tipoModLac) return false;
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

    const bannerChunksHtml =
      modoChunksUf && !uf && ufsCarregadas.size < ufs.length
        ? `<div class="card notice-soft" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;">
            <span><strong>Carregamento leve ativo:</strong> ${ufsCarregadas.size} de ${ufs.length} UF(s) carregadas para detalhes de lacunas (${[...ufsCarregadas].sort().join(', ')}). Filtre qualquer estado na Aba 1 ou carregue todos de uma vez.</span>
            <button type="button" class="btn-primary btn-carregar-todas-ufs">Carregar todas as ${ufs.length} UFs agora</button>
          </div>`
        : '';

    if (lacunasFiltradas.length === 0) {
      elListaLacunas.innerHTML = `${bannerChunksHtml}<div class="card muted">Nenhuma lacuna encontrada nas UFs já carregadas para os filtros selecionados.</div>`;
      elListaLacunas.querySelector('.btn-carregar-todas-ufs')?.addEventListener('click', (ev) => {
        ev.currentTarget.disabled = true;
        ev.currentTarget.textContent = 'Carregando 27 UFs...';
        carregarTodasUfsSobDemanda().then(() => renderLacunas());
      });
      return;
    }

    const rotuloSev = {
      lacuna_critica: 'CRÍTICA',
      atencao: 'ATENÇÃO',
      info: 'BAIXA / TÉCNICA',
    };

    const avisoFiltroAtivo =
      busca || crit || tipo || tipoModLac || ocultasTecnicas > 0
        ? `<div class="card notice-soft" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;">
            <span>Exibindo <strong>${lacunasFiltradas.length}</strong> lacuna(s)${tipoModLac ? ` · modalidade <strong>${esc(MODALIDADES_EMENDA[tipoModLac]?.rotulo || tipoModLac)}</strong>` : ''}${busca ? ` para <code>${esc(elFiltroBuscaLac.value.trim())}</code>` : ''}${ocultasTecnicas > 0 ? ` · <em>${ocultasTecnicas} pendência(s) técnica(s) interna(s) (CNPJ/RFB) oculta(s) no Modo Cidadão — ative Auditoria para ver</em>` : ''}.</span>
            ${busca || crit || tipo || tipoModLac ? '<button type="button" class="btn-secondary" id="btn-limpar-filtro-lacuna">Mostrar todas as lacunas</button>' : ''}
          </div>`
        : '';

    const repPorId = new Map(DATA.repasses.map((r) => [r.id, r]));
    const pagPorId = new Map(DATA.pagamentos.map((p) => [p.id, p]));

    elListaLacunas.innerHTML = bannerChunksHtml + avisoFiltroAtivo + lacunasFiltradas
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

        // Checklist exato ("tickizinhos") para a VISÃO CIDADÃ — pré-indexado O(1)
        const temEmpenho = Number(em?.valor_empenhado || 0) > 0;
        const infoContaLac = rep ? analisarEscopoEConta(rep) : { chkCls: 'chk-ok', chkText: '✓ Conta Exclusiva' };
        const pagsRepPriv = rep ? (pagamentosPrivPorRepasse.get(rep.id) || []) : [];
        const temFornPriv = pagsRepPriv.length > 0;
        const temContratoPncpExato = pagAlvo
          ? contratosCnpjSet.has(pagAlvo.cnpj_beneficiario)
          : pagsRepPriv.some((p) => contratosCnpjSet.has(p.cnpj_beneficiario));

        const checklistCidadaoHtml = `
          <div class="citizen-checks" aria-label="Resumo rápido de verificação">
            <span class="chk-pill chk-ok">✓ Emenda e Autor</span>
            <span class="chk-pill ${temEmpenho ? 'chk-ok' : 'chk-crit'}">${temEmpenho ? '✓' : '✗'} Empenho SIAFI</span>
            <span class="chk-pill ${infoContaLac.chkCls}">${esc(infoContaLac.chkText)}</span>
            <span class="chk-pill ${temFornPriv ? 'chk-ok' : 'chk-miss'}">${temFornPriv ? '✓ Fornecedor (CNPJ) encontrado' : '✗ Sem Fornecedor (CNPJ) na base federal'}</span>
            <span class="chk-pill ${temContratoPncpExato ? 'chk-ok' : 'chk-pending'}">${temContratoPncpExato ? '✓ Contrato PNCP vinculado' : '— Contrato PNCP não vinculado a este CNPJ'}</span>
          </div>
        `;

        // Classificação explícita da CAUSA da ausência (O(1) pré-indexado)
        const audFed = audFedPorEmenda.get(lac.codigo_emenda);
        const audCguDoc = audCguPorEmenda.get(lac.codigo_emenda);
        const audTce = audTcePorIbge.get(lac.codigo_ibge);
        const audQd = audQdPorIbge.get(lac.codigo_ibge);
        const audPncp = audPncpPorIbge.get(lac.codigo_ibge);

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
        const textoMinuta = minuta ? construirTextoMinutaLai(minuta, lac, rep, pagAlvo) : '';
        if (minuta) {
          const mailtoAssunto = encodeURIComponent(minuta.assunto || 'Pedido via Lei de Acesso à Informação');
          const mailtoCorpo = encodeURIComponent(textoMinuta);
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
              <pre class="minuta-pre" id="minuta-${esc(minuta.id)}">${esc(textoMinuta)}</pre>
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
              ${badgeModalidadeHtml(em)}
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

    elListaLacunas.querySelector('.btn-carregar-todas-ufs')?.addEventListener('click', (ev) => {
      ev.currentTarget.disabled = true;
      ev.currentTarget.textContent = 'Carregando 27 UFs...';
      carregarTodasUfsSobDemanda().then(() => renderLacunas());
    });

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
      if (elFiltroTipoEmendaLac) elFiltroTipoEmendaLac.value = '';
      elFiltroBuscaLac.value = '';
      renderLacunas();
    });

    elListaLacunas.querySelectorAll('.btn-ir-repasse').forEach((btn) => {
      btn.addEventListener('click', () => {
        garantirOpcaoSeletorRepasse(btn.dataset.repasse);
        ativarAba('tab-detalhe');
        renderDetalheRepasse(btn.dataset.repasse);
        window.scrollTo({ top: 0, behavior: 'smooth' });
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
      titulo: `Radar Consultivo de Emendas (${ufs.length} UFs do Brasil)`,
      chips: [
        { k: `${DATA.resumo.total_parlamentares} Parlamentares`, v: `57ª Legislatura + ${ufs.length} Bancadas RP7` },
        { k: `${DATA.resumo.total_municipios} Municípios`, v: `${fmtCompacto(DATA.resumo.total_alocado)} rastreados em ${ufs.length} UFs` },
        { k: '100% Fontes Oficiais', v: 'Câmara, Senado, Transferegov, CGU, PNCP, TCEs e RFB' },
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
  btnExportarJson.addEventListener('click', async () => {
    const labelOrig = btnExportarJson.textContent;
    if (modoChunksUf && ufsCarregadas.size < ufs.length) {
      btnExportarJson.disabled = true;
      btnExportarJson.textContent = 'Montando JSON (27 UFs)...';
      await carregarTodasUfsSobDemanda();
      btnExportarJson.disabled = false;
      btnExportarJson.textContent = labelOrig;
    }
    const blob = new Blob([JSON.stringify(DATA, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `radar_emendas_auditado_${anoCorrente}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  btnExportarCsv.addEventListener('click', () => {
    const cab = ['codigo_emenda', 'ano', 'modalidade', 'tipo_emenda_oficial', 'autor', 'partido', 'uf', 'municipio', 'ibge', 'valor_previsto', 'valor_empenhado', 'valor_executado', 'fonte_url'];
    const linhas = [cab.join(';')];
    for (const rep of ultimasLinhasFiltradas) {
      const em = emendaPorCodigo.get(rep.codigo_emenda);
      const mod = obterModalidade(em);
      linhas.push(
        [
          rep.codigo_emenda,
          em?.ano_emenda || '',
          `"${mod.rotulo}"`,
          `"${String(em?.tipo_emenda || '').replace(/"/g, '""')}"`,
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
    const ufAtual = elFiltroUf.value;
    if (modoChunksUf && ufAtual && !ufsCarregadas.has(ufAtual)) {
      carregarUfSobDemanda(ufAtual).then(() => {
        renderTabelaEmendas();
        renderLacunas();
        if (elSeletorRepasse.value) renderDetalheRepasse(elSeletorRepasse.value);
      });
    }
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
  elFiltroTipoEmenda?.addEventListener('change', () => {
    if (elFiltroTipoEmendaLac) elFiltroTipoEmendaLac.value = elFiltroTipoEmenda.value;
    paginaAtual = 1;
    renderTabelaEmendas();
    renderLacunas();
  });
  [elFiltroArea, elFiltroAno, elFiltroPartido, elFiltroMun, elFiltroParl, elFiltroOrdem].filter(Boolean).forEach((el) =>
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
  elFiltroTipoEmendaLac?.addEventListener('change', renderLacunas);
  elFiltroBuscaLac.addEventListener('input', renderLacunas);
  elFiltroSecMun.addEventListener('change', renderSecretarias);
  elFiltroGloss.addEventListener('input', renderGlossario);

  function aplicarDeepLinkEmendas() {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = (params.get('q') || '').trim();
      const tab = (params.get('tab') || window.MBC_INITIAL_TAB || '').trim();
      const uf = (params.get('uf') || '').trim().toUpperCase();
      const tipo = (params.get('tipo') || '').trim().toLowerCase();
      const area = (params.get('area') || '').trim();
      let alterou = false;

      if (uf && elFiltroUf && [...elFiltroUf.options].some((o) => o.value === uf)) {
        elFiltroUf.value = uf;
        popularFiltrosPorUf();
        alterou = true;
      }
      if (tipo && MODALIDADES_EMENDA[tipo]) {
        if (elFiltroTipoEmenda) elFiltroTipoEmenda.value = tipo;
        if (elFiltroTipoEmendaLac) elFiltroTipoEmendaLac.value = tipo;
        alterou = true;
      }
      if (area && elFiltroArea) {
        const areaSlug = slugifyRadar(area);
        if ([...elFiltroArea.options].some((o) => o.value === areaSlug)) {
          elFiltroArea.value = areaSlug;
          alterou = true;
        }
      }
      if (q) {
        if (tab === 'tab-bancada' && elBancBusca) {
          elBancBusca.value = q;
          renderBancada();
        } else if (tab === 'tab-lai' && elFiltroBuscaLac) {
          elFiltroBuscaLac.value = q;
          renderLacunas();
        } else if (tab === 'tab-glossario' && elFiltroGloss) {
          elFiltroGloss.value = q;
          renderGlossario();
        } else if (elFiltroBusca) {
          elFiltroBusca.value = q;
          alterou = true;
        }
      }
      if (alterou) atualizarTudo();
      if (tab && document.getElementById(tab)) {
        ativarAba(tab);
      }
    } catch (_err) {
      // ignora em ambientes sem URLSearchParams
    }
  }

  popularFiltrosPorUf();
  popularFiltroAreas();
  popularSecretarias();
  renderSecretarias();
  renderGlossario();
  atualizarTudo();
  aplicarDeepLinkEmendas();
})();
