/* ============================================================================
   Player Explicativo dos 4 Caminhos Constitucionais — Pilar Propor Lei (MBC)
   - Zero CDNs externos · 100% offline/estático · WCAG 2.2 AA
   - Narração neural PT-BR natural (pt-BR-ThalitaMultilingualNeural .mp3)
     com fallback automático para Web Speech API
   - 16 cenas SVG 16:9 animadas (4 vídeos × 4 cenas) + legendas sincronizadas
   ============================================================================ */
(function () {
  'use strict';

  const FALLBACK_VIDEOS = {
    ecidadania_senado: {
      id: 'ecidadania_senado',
      titulo: 'Caminho 1: Ideia Legislativa no Senado (e-Cidadania)',
      subtitulo: '100% digital hoje · Grátis via Gov.br · Meta: 20.000 apoios em 4 meses',
      tag: 'Via 1 · 100% Digital',
      cor: 'emerald',
      cta_tab: 'tab-rastreador',
      cta_label: 'Abrir Rastreador de SUGs →',
      duracao_total_seg: 56,
      cenas: [
        { id: 'c1', etapa: '1. CADASTRO GOV.BR', titulo: 'Qualquer cidadão publica sua ideia de graça', visual: 'ecid_cadastro', destaque: 'Sem papel, sem cartório e sem precisar de partido político', narracao: 'O caminho mais rápido e 100% digital hoje é a Ideia Legislativa no portal e-Cidadania do Senado Federal. Qualquer brasileiro com conta Gov.br pode cadastrar uma proposta de graça, em poucos minutos.', duracao_seg: 13 },
        { id: 'c2', etapa: '2. META DE 20 MIL APOIOS', titulo: '20.000 apoios em 4 meses abrem as portas do Senado', visual: 'ecid_meta', destaque: 'Apoio oficial com validação Gov.br direto no site do Senado', narracao: 'Publicada a ideia, você tem quatro meses para reunir vinte mil apoios digitais de outros cidadãos. Bateu a meta? Ela deixa de ser apenas uma ideia e vira oficialmente uma Sugestão Legislativa (SUG).', duracao_seg: 14 },
        { id: 'c3', etapa: '3. COMISSÃO CDH', titulo: 'A proposta entra na pauta da CDH com relator oficial', visual: 'ecid_cdh', destaque: 'Se aprovada na CDH, vira Projeto de Lei oficial do Senado', narracao: 'A SUG vai para a Comissão de Direitos Humanos e Legislação Participativa do Senado, onde ganha um senador relator. Se os senadores aprovarem o relatório, ela se transforma em Projeto de Lei de verdade.', duracao_seg: 14 },
        { id: 'c4', etapa: '4. ANTÍDOTO CONTRA A GAVETA', titulo: 'O risco da gaveta existe — por isso criamos o Rastreador', visual: 'ecid_rastreador', destaque: 'Acompanhe 76 SUGs reais e cobre o relator com fatos públicos', narracao: 'Atenção ao ponto crítico: o presidente da comissão não é obrigado a pautar a proposta na hora, e muitas ficam paradas. Por isso o Brasil Conhece monitora ao vivo todas as SUGs do Senado.', duracao_seg: 15 },
      ],
    },
  };

  let manifestCache = null;

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtTempo(seg) {
    const s = Math.max(0, Math.floor(Number(seg || 0)));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function desenharCenaSvg(visual, etapa, titulo) {
    const mapas = {
      ecid_cadastro: {
        bg1: '#072a20', bg2: '#0f4c3a', acento: '#4ade80', badge: 'GOV.BR · GRATUITO',
        kicker: 'ETAPA 1 · SEM BUROCRACIA', big: '100% Digital',
        l1: '• Login com conta Gov.br (qualquer cidadão)',
        l2: '• Sem assinatura em papel nem cartório',
        l3: '• Fica pública no portal oficial do Senado',
        statTop: '0', statSub: 'Custo p/ cadastrar',
      },
      ecid_meta: {
        bg1: '#082b24', bg2: '#135743', acento: '#f5b82e', badge: 'PRAZO: 4 MESES',
        kicker: 'ETAPA 2 · MOBILIZAÇÃO ONLINE', big: '20.000 apoios',
        l1: '• Compartilhe o link oficial do e-Cidadania',
        l2: '• Cada cidadão apoia em 2 cliques com Gov.br',
        l3: '• Bateu 20 mil? Vira SUG oficial no Senado',
        statTop: '20 mil', statSub: 'Apoios em 4 meses',
      },
      ecid_cdh: {
        bg1: '#0b2538', bg2: '#15538a', acento: '#7ec4ff', badge: 'COMISSÃO CDH · SENADO',
        kicker: 'ETAPA 3 · TRAMITAÇÃO OFICIAL', big: 'SUG → Projeto de Lei',
        l1: '• Recebe número oficial (ex.: SUG 26/2026)',
        l2: '• Ganha senador relator na Comissão CDH',
        l3: '• Aprovada na CDH, vira PL oficial da Casa',
        statTop: '16', statSub: 'Aprovadas / PL (24–26)',
      },
      ecid_rastreador: {
        bg1: '#23190c', bg2: '#5c3c0e', acento: '#f5b82e', badge: 'TRANSPARÊNCIA ATIVA MBC',
        kicker: 'ETAPA 4 · ANTÍDOTO DA GAVETA', big: '76 SUGs ao vivo',
        l1: '• Veja quem é o relator e há quantos dias espera',
        l2: '• Filtre SUGs sem movimento há 90+ dias',
        l3: '• Cobre pauta na CDH com dados oficiais',
        statTop: '90+ d', statSub: 'Alerta de parada',
      },
      clp_entidades: {
        bg1: '#0b2238', bg2: '#154776', acento: '#7ec4ff', badge: 'CÂMARA DOS DEPUTADOS · CLP',
        kicker: 'ENTIDADES CIVIS REGULARES', big: 'ONGs & Associações',
        l1: '• Associações de bairro, ONGs e sindicatos',
        l2: '• Conselhos profissionais e entidades civis',
        l3: '• Canal direto na Comissão de Legislação Participativa',
        statTop: 'CNPJ', statSub: 'Entidade registrada',
      },
      clp_zero: {
        bg1: '#082738', bg2: '#11506b', acento: '#4ade80', badge: 'VANTAGEM EXCLUSIVA',
        kicker: 'SEM COLETA DE FICHAS', big: '0 assinaturas',
        l1: '• Não exige coletar assinaturas individuais',
        l2: '• Basta ata da diretoria + estatuto + CNPJ',
        l3: '• Protocolo direto na secretaria da CLP',
        statTop: 'ZERO', statSub: 'Assinaturas exigidas',
      },
      clp_tramite: {
        bg1: '#0f223d', bg2: '#1e4273', acento: '#ffd87a', badge: 'DEBATE PÚBLICO NA CÂMARA',
        kicker: 'AUDIÊNCIA & PARECER', big: 'Relator + Audiência',
        l1: '• Deputado relator analisa mérito e legalidade',
        l2: '• Entidade pode defender a ideia em audiência',
        l3: '• Aprovada, passa a tramitar como PL da Câmara',
        statTop: 'CLP', statSub: 'Vira PL oficial',
      },
      clp_construtor: {
        bg1: '#072a20', bg2: '#0f4c3a', acento: '#4ade80', badge: 'LEI COMPLEMENTAR Nº 95/1998',
        kicker: 'QUALIDADE TÉCNICA MBC', big: 'Minuta Pronta',
        l1: '• Estrutura correta: Ementa, Artigos e Justificativa',
        l2: '• Checagem automática de armadilhas da CF/88',
        l3: '• Exporte em .TXT pronto para protocolar',
        statTop: 'LC 95', statSub: 'Padrão legislativo',
      },
      mun_cidade: {
        bg1: '#261b08', bg2: '#6e4c0e', acento: '#ffd87a', badge: 'ART. 29, INCISO XIII · CF/88',
        kicker: 'MAIOR TAXA DE SUCESSO REAL', big: 'Lei na Sua Cidade',
        l1: '• Arborização, praças, transporte e transparência',
        l2: '• Pressão próxima dos vereadores da cidade',
        l3: '• Resultados concretos no dia a dia do bairro',
        statTop: '5%', statSub: 'Do eleitorado local',
      },
      mun_conta: {
        bg1: '#241a0b', bg2: '#593d12', acento: '#f5b82e', badge: 'CALCULADORA TSE DO PORTAL',
        kicker: 'META EXATA + MARGEM', big: '5% + 15% extra',
        l1: '• Ex.: cidade com 50 mil eleitores = 2.500 mín.',
        l2: '• +15% de margem cobre rasuras ou títulos inválidos',
        l3: '• Calcule para sua cidade na aba Calculadora TSE',
        statTop: '+15%', statSub: 'Margem de segurança',
      },
      mun_folha: {
        bg1: '#082921', bg2: '#114d3d', acento: '#4ade80', badge: 'ZERO COLETA DE CPF · LGPD',
        kicker: 'COLETA PRESENCIAL SEGURA', big: 'Folha A4 Oficial',
        l1: '• Nome completo, Título de Eleitor, Zona e Seção',
        l2: '• Gerada e impressa 100% no seu navegador',
        l3: '• Nenhum dado pessoal trafega na internet',
        statTop: 'A4', statSub: 'Pronta p/ imprimir',
      },
      mun_camara: {
        bg1: '#1c1830', bg2: '#3f3273', acento: '#c4b5fd', badge: 'CÂMARA DOS VEREADORES',
        kicker: 'PROTOCOLO + TRIBUNA LIVRE', big: 'Acompanhe a Pauta',
        l1: '• Entregue as listas numeradas no protocolo',
        l2: '• Peça espaço na Tribuna Livre da Câmara',
        l3: '• Mobilize vizinhos na votação em plenário',
        statTop: '100%', statSub: 'Controle cidadão',
      },
      fed_regra: {
        bg1: '#1d1433', bg2: '#462a82', acento: '#d8b4fe', badge: 'ART. 61, § 2º CF · LEI 9.709/98',
        kicker: 'MOBILIZAÇÃO NACIONAL', big: '1% Brasil + 5 UFs',
        l1: '• ~1,59 milhão de eleitores no país inteiro',
        l2: '• Mínimo de 0,3% em pelo menos 5 estados',
        l3: '• Consulte o piso dos 27 estados na Calculadora',
        statTop: '1,59 mi', statSub: 'Eleitores (TSE)',
      },
      fed_historia: {
        bg1: '#1a1a36', bg2: '#323a75', acento: '#ffd87a', badge: 'HISTÓRIA DESDE 1988',
        kicker: '4 LEIS HISTÓRICAS APROVADAS', big: 'Ficha Limpa & +3',
        l1: '• Crimes Hediondos (1994) e Compra de Votos (1999)',
        l2: '• Fundo Nacional de Habitação (FNHIS · 2005)',
        l3: '• Lei da Ficha Limpa (LC 135/2010 · 1,6 mi)',
        statTop: '4 leis', statSub: 'Em 38 anos de CF',
      },
      fed_estrategia: {
        bg1: '#0a2538', bg2: '#15538a', acento: '#7ec4ff', badge: 'ESTRATÉGIA MODERNA',
        kicker: 'COMO ACELERAR O TRÂMITE', big: 'Rua + Digital + PL',
        l1: '• Conferência manual de 1,6 mi fichas é lenta',
        l2: '• Combine mobilização com e-Cidadania (20 mil)',
        l3: '• Articule endosso de parlamentares p/ protocolar',
        statTop: '3 vias', statSub: 'Pressão combinada',
      },
      fed_armadilhas: {
        bg1: '#361314', bg2: '#6b1d1d', acento: '#fca5a5', badge: 'CHECKLIST CONSTITUCIONAL',
        kicker: 'EVITE REJEIÇÃO NA CCJ', big: '2 Regras de Ouro',
        l1: '• Tema único obrigatório (Art. 13 §1º Lei 9.709/98)',
        l2: '• Não invadir Art. 61 §1º (cargos/salários/ministérios)',
        l3: '• Nosso Construtor alerta automaticamente!',
        statTop: 'CCJ', statSub: 'Filtro preventivo',
      },
    };

    const m = mapas[visual] || mapas.ecid_cadastro;
    return `
      <svg class="pl-vid-svg" viewBox="0 0 640 220" width="100%" role="img" aria-label="${esc(etapa)}: ${esc(titulo)}">
        <defs>
          <linearGradient id="bg_${esc(visual)}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${m.bg1}"/>
            <stop offset="100%" stop-color="${m.bg2}"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="640" height="220" rx="14" fill="url(#bg_${esc(visual)})"/>
        <circle class="pl-anim-pulse" cx="560" cy="48" r="56" fill="${m.acento}" opacity="0.10"/>
        <rect x="22" y="18" width="248" height="26" rx="13" fill="rgba(255,255,255,0.12)" stroke="${m.acento}" stroke-opacity="0.5"/>
        <text x="36" y="35" fill="${m.acento}" font-size="11" font-weight="700" font-family="Inter, Segoe UI, sans-serif">${esc(m.badge)}</text>

        <g class="pl-anim-slide">
          <text x="24" y="70" fill="rgba(255,255,255,0.78)" font-size="11.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">${esc(m.kicker)}</text>
          <text x="24" y="104" fill="#ffffff" font-size="27" font-weight="800" font-family="Georgia, Cambria, serif">${esc(m.big)}</text>
          <text x="24" y="136" fill="#edf7f3" font-size="12.5" font-family="Inter, Segoe UI, sans-serif">${esc(m.l1)}</text>
          <text x="24" y="160" fill="#edf7f3" font-size="12.5" font-family="Inter, Segoe UI, sans-serif">${esc(m.l2)}</text>
          <text x="24" y="184" fill="#edf7f3" font-size="12.5" font-family="Inter, Segoe UI, sans-serif">${esc(m.l3)}</text>
        </g>

        <g class="pl-anim-card">
          <rect x="456" y="42" width="162" height="136" rx="14" fill="rgba(0,0,0,0.28)" stroke="${m.acento}" stroke-width="1.5" stroke-opacity="0.65"/>
          <text x="537" y="106" text-anchor="middle" fill="${m.acento}" font-size="30" font-weight="800" font-family="Georgia, Cambria, serif">${esc(m.statTop)}</text>
          <text x="537" y="134" text-anchor="middle" fill="#ffffff" font-size="12" font-weight="600" font-family="Inter, Segoe UI, sans-serif">${esc(m.statSub)}</text>
          <line x1="484" y1="152" x2="590" y2="152" stroke="${m.acento}" stroke-width="2" stroke-opacity="0.45" stroke-dasharray="6 4"/>
        </g>
      </svg>
    `;
  }

  function montarCentralVideos(container) {
    if (!container) return;

    const ordemVias = ['ecidadania_senado', 'clp_camara', 'municipal_5pct', 'federal_1pct'];
    let videosMap = FALLBACK_VIDEOS;
    let viaAtiva = 'ecidadania_senado';
    let cenaIdx = 0;
    let tocando = false;
    let mudo = false;
    let velocidade = 1.0;
    let rafId = null;
    let fallbackTimer = null;
    let inicioFallbackMs = 0;
    const audioEl = new Audio();
    audioEl.preload = 'none';

    function pararTudo() {
      tocando = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      try {
        audioEl.pause();
        audioEl.currentTime = 0;
      } catch (_e) {}
      if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (_e) {}
      }
      atualizarBotaoPlay();
    }

    function getVideo() {
      return videosMap[viaAtiva] || Object.values(videosMap)[0];
    }

    function atualizarBotaoPlay() {
      const btn = container.querySelector('#pl-vid-play');
      if (btn) btn.textContent = tocando ? '⏸ Pausar vídeo' : '▶ Assistir com narração';
    }

    function atualizarProgresso(pctCena) {
      const vid = getVideo();
      const total = vid.cenas.length || 1;
      const pctGlobal = ((cenaIdx + Math.max(0, Math.min(1, pctCena))) / total) * 100;
      const fill = container.querySelector('#pl-vid-prog-fill');
      if (fill) fill.style.width = `${pctGlobal.toFixed(1)}%`;
    }

    function atualizarLegendaPorTempo(tSeg) {
      const vid = getVideo();
      const cena = vid.cenas[cenaIdx];
      const legEl = container.querySelector('#pl-vid-legenda');
      if (!cena || !legEl) return;
      if (Array.isArray(cena.cues) && cena.cues.length) {
        const cue = cena.cues.find((c) => tSeg >= c.ini && tSeg <= c.fim) || cena.cues[cena.cues.length - 1];
        if (cue) legEl.textContent = cue.texto;
      } else {
        legEl.textContent = cena.narracao;
      }
    }

    function renderizarCena() {
      const vid = getVideo();
      const cena = vid.cenas[cenaIdx];
      if (!cena) return;

      const metaEl = container.querySelector('#pl-vid-meta');
      const titleEl = container.querySelector('#pl-vid-title');
      const subEl = container.querySelector('#pl-vid-sub');
      const etapaEl = container.querySelector('#pl-vid-etapa');
      const hCenaEl = container.querySelector('#pl-vid-cena-titulo');
      const svgBox = container.querySelector('#pl-vid-svg-box');
      const destEl = container.querySelector('#pl-vid-destaque');
      const legEl = container.querySelector('#pl-vid-legenda');
      const ctaBtn = container.querySelector('#pl-vid-cta');

      if (titleEl) titleEl.textContent = vid.titulo;
      if (subEl) subEl.textContent = vid.subtitulo;
      if (metaEl) metaEl.textContent = `Duração ~${fmtTempo(vid.duracao_total_seg)} · Voz Neural PT-BR · 4 cenas animadas`;
      if (etapaEl) etapaEl.textContent = `${cenaIdx + 1}/${vid.cenas.length} · ${cena.etapa}`;
      if (hCenaEl) hCenaEl.textContent = cena.titulo;
      if (svgBox) svgBox.innerHTML = desenharCenaSvg(cena.visual, cena.etapa, cena.titulo);
      if (destEl) destEl.textContent = cena.destaque;
      if (legEl) legEl.textContent = Array.isArray(cena.cues) && cena.cues[0] ? cena.cues[0].texto : cena.narracao;
      if (ctaBtn) {
        ctaBtn.textContent = vid.cta_label || 'Explorar ferramenta →';
        ctaBtn.dataset.jumpTab = vid.cta_tab || 'tab-vitrine';
      }

      // Chips de capítulo
      const capsBox = container.querySelector('#pl-vid-capitulos');
      if (capsBox) {
        capsBox.innerHTML = vid.cenas
          .map(
            (c, i) =>
              `<button type="button" class="pl-cap-btn${i === cenaIdx ? ' active' : ''}" data-cidx="${i}">${esc(c.etapa)}</button>`
          )
          .join('');
        capsBox.querySelectorAll('.pl-cap-btn').forEach((b) => {
          b.addEventListener('click', () => {
            const estava = tocando;
            pararTudo();
            cenaIdx = Number(b.dataset.cidx);
            renderizarCena();
            if (estava) tocarCenaAtual();
          });
        });
      }

      // Transcrição acessível WCAG
      const transBox = container.querySelector('#pl-vid-transcricao');
      if (transBox) {
        transBox.innerHTML = vid.cenas
          .map((c) => `<p><strong>${esc(c.etapa)} — ${esc(c.titulo)}:</strong> ${esc(c.narracao)}</p>`)
          .join('');
      }

      // Botões de seleção dos 4 caminhos
      container.querySelectorAll('.pl-vid-selector-btn').forEach((b) => {
        const ativo = b.dataset.via === viaAtiva;
        b.classList.toggle('active', ativo);
        b.setAttribute('aria-pressed', String(ativo));
      });

      atualizarProgresso(0);
    }

    function avancarOuEncerrar() {
      const vid = getVideo();
      if (cenaIdx < vid.cenas.length - 1) {
        cenaIdx += 1;
        renderizarCena();
        if (tocando) tocarCenaAtual();
      } else {
        pararTudo();
        atualizarProgresso(1);
      }
    }

    function tocarFallbackTexto(cena) {
      const durMs = ((Number(cena.duracao_seg) || 12) * 1000) / velocidade;
      inicioFallbackMs = performance.now();

      if (!mudo && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(cena.narracao);
          u.lang = 'pt-BR';
          u.rate = velocidade;
          window.speechSynthesis.speak(u);
        } catch (_e) {}
      }

      function tick(now) {
        if (!tocando) return;
        const elapsed = now - inicioFallbackMs;
        const pct = Math.min(1, elapsed / durMs);
        atualizarProgresso(pct);
        atualizarLegendaPorTempo((elapsed / 1000) * velocidade);
        if (pct < 1) {
          rafId = requestAnimationFrame(tick);
        }
      }
      rafId = requestAnimationFrame(tick);
      fallbackTimer = setTimeout(avancarOuEncerrar, durMs + 150);
    }

    function tocarCenaAtual() {
      const vid = getVideo();
      const cena = vid.cenas[cenaIdx];
      if (!cena) return;

      tocando = true;
      atualizarBotaoPlay();

      if (cena.audio_rel) {
        audioEl.src = cena.audio_rel;
        audioEl.muted = mudo;
        audioEl.playbackRate = velocidade;

        audioEl.onended = () => {
          if (tocando) avancarOuEncerrar();
        };
        audioEl.onerror = () => {
          if (tocando) tocarFallbackTexto(cena);
        };

        const loopAudio = () => {
          if (!tocando) return;
          const dur = audioEl.duration || Number(cena.duracao_seg) || 12;
          atualizarProgresso(audioEl.currentTime / dur);
          atualizarLegendaPorTempo(audioEl.currentTime);
          rafId = requestAnimationFrame(loopAudio);
        };

        const p = audioEl.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            rafId = requestAnimationFrame(loopAudio);
          }).catch(() => {
            if (tocando) tocarFallbackTexto(cena);
          });
        } else {
          rafId = requestAnimationFrame(loopAudio);
        }
      } else {
        tocarFallbackTexto(cena);
      }
    }

    function selecionarVia(viaId, autoPlay) {
      if (!videosMap[viaId]) return;
      pararTudo();
      viaAtiva = viaId;
      cenaIdx = 0;
      renderizarCena();
      if (autoPlay) {
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => tocarCenaAtual(), 180);
      }
    }

    // Construir estrutura HTML do player dos 4 caminhos
    container.innerHTML = `
      <div class="pl-vid-selector" role="group" aria-label="Escolher vídeo de um dos 4 caminhos constitucionais">
        <button type="button" class="pl-vid-selector-btn active" data-via="ecidadania_senado" aria-pressed="true">
          <span class="pl-vs-tag">Via 1 · 100% Digital</span>
          <strong>Senado (e-Cidadania · 20 mil)</strong>
        </button>
        <button type="button" class="pl-vid-selector-btn" data-via="clp_camara" aria-pressed="false">
          <span class="pl-vs-tag">Via 2 · 0 Assinaturas</span>
          <strong>Câmara (CLP · ONGs/Associações)</strong>
        </button>
        <button type="button" class="pl-vid-selector-btn" data-via="municipal_5pct" aria-pressed="false">
          <span class="pl-vs-tag">Via 3 · Sua Cidade</span>
          <strong>Municipal (5% Eleitores)</strong>
        </button>
        <button type="button" class="pl-vid-selector-btn" data-via="federal_1pct" aria-pressed="false">
          <span class="pl-vs-tag">Via 4 · Nacional</span>
          <strong>Federal (1% Brasil + 5 UFs)</strong>
        </button>
      </div>

      <div class="pl-vid-shell">
        <div class="pl-vid-top">
          <div>
            <h3 id="pl-vid-title">Carregando vídeo explicativo...</h3>
            <p id="pl-vid-sub" class="pl-vid-sub"></p>
          </div>
          <span class="pl-vid-badge" id="pl-vid-meta">Voz Neural PT-BR</span>
        </div>

        <div class="pl-vid-stage">
          <div class="pl-vid-etapa" id="pl-vid-etapa"></div>
          <div class="pl-vid-cena-titulo" id="pl-vid-cena-titulo"></div>
          <div id="pl-vid-svg-box"></div>
          <div class="pl-vid-destaque" id="pl-vid-destaque"></div>
          <div class="pl-vid-legenda" id="pl-vid-legenda" aria-live="polite"></div>
          <div class="pl-vid-prog" aria-hidden="true"><div class="pl-vid-prog-fill" id="pl-vid-prog-fill"></div></div>
        </div>

        <div class="pl-vid-controls">
          <button type="button" class="btn btn-primary" id="pl-vid-play">▶ Assistir com narração</button>
          <button type="button" class="btn btn-secondary btn-sm" id="pl-vid-prev">← Cena anterior</button>
          <button type="button" class="btn btn-secondary btn-sm" id="pl-vid-next">Próxima cena →</button>
          <button type="button" class="btn btn-secondary btn-sm" id="pl-vid-mute">🔊 Som: Ligado</button>
          <button type="button" class="btn btn-secondary btn-sm" id="pl-vid-speed">1x</button>
          <button type="button" class="btn btn-secondary btn-sm" id="pl-vid-cta" data-jump-tab="tab-rastreador">Abrir ferramenta →</button>
        </div>

        <div class="pl-vid-caps" id="pl-vid-capitulos"></div>

        <details class="pl-vid-trans">
          <summary>Ler transcrição completa do vídeo (Acessibilidade WCAG)</summary>
          <div id="pl-vid-transcricao"></div>
        </details>
      </div>
    `;

    // Eventos
    container.querySelectorAll('.pl-vid-selector-btn').forEach((b) => {
      b.addEventListener('click', () => selecionarVia(b.dataset.via, false));
    });

    container.querySelector('#pl-vid-play').addEventListener('click', () => {
      if (tocando) pararTudo();
      else tocarCenaAtual();
    });

    container.querySelector('#pl-vid-prev').addEventListener('click', () => {
      const estava = tocando;
      pararTudo();
      cenaIdx = Math.max(0, cenaIdx - 1);
      renderizarCena();
      if (estava) tocarCenaAtual();
    });

    container.querySelector('#pl-vid-next').addEventListener('click', () => {
      const estava = tocando;
      const vid = getVideo();
      pararTudo();
      cenaIdx = Math.min(vid.cenas.length - 1, cenaIdx + 1);
      renderizarCena();
      if (estava) tocarCenaAtual();
    });

    container.querySelector('#pl-vid-mute').addEventListener('click', (e) => {
      mudo = !mudo;
      audioEl.muted = mudo;
      e.currentTarget.textContent = mudo ? '🔇 Som: Mudo' : '🔊 Som: Ligado';
    });

    container.querySelector('#pl-vid-speed').addEventListener('click', (e) => {
      velocidade = velocidade === 1.0 ? 1.25 : velocidade === 1.25 ? 1.5 : 1.0;
      audioEl.playbackRate = velocidade;
      e.currentTarget.textContent = `${String(velocidade).replace('.', ',')}x`;
    });

    container.querySelector('#pl-vid-cta').addEventListener('click', (e) => {
      const tab = e.currentTarget.dataset.jumpTab;
      if (tab && typeof window.mbcAtivarAbaPl === 'function') {
        pararTudo();
        window.mbcAtivarAbaPl(tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    window.abrirVideoCaminhoPl = (viaId, autoPlay) => {
      if (typeof window.mbcAtivarAbaPl === 'function') {
        window.mbcAtivarAbaPl('tab-inicio');
      }
      selecionarVia(viaId, Boolean(autoPlay));
    };

    // Carregar manifesto oficial de áudios neurais
    fetch('video/audio/manifest_audio.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json && json.videos) {
          manifestCache = json.videos;
          videosMap = json.videos;
        }
        renderizarCena();
      })
      .catch(() => {
        renderizarCena();
      });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const el = document.getElementById('pl-videos-hub');
    if (el) montarCentralVideos(el);
  });
})();
