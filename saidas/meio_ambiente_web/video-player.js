/* ============================================================================
   Player Explicativo Narrado com Voz Neural PT-BR & Animações Vivas (MBC)
   - Zero CDNs externos · 100% offline/estático · WCAG 2.2 AA
   - Narração humana neural (Microsoft pt-BR-ThalitaMultilingualNeural em .mp3)
     com fallback automático para Web Speech API caso o .mp3 esteja indisponível
   - 13 ilustrações SVG 16:9 animadas sob medida (sem cortes, sem repetição)
   - Legendas sincronizadas frase a frase + barra contínua 60fps + velocidade 1x/1,25x/1,5x
   ============================================================================ */
(function () {
  'use strict';

  let manifestPromise = null;

  function carregarManifestoAudio() {
    if (!manifestPromise) {
      manifestPromise = fetch('video/audio/manifest_audio.json')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
    }
    return manifestPromise;
  }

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

  function dividirFrases(texto) {
    const clean = String(texto || '').trim();
    const partes = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
    if (partes.length <= 1 && clean.length > 110) {
      return clean.split(/(?<=[,:;])\s+/).filter(Boolean);
    }
    return partes.length ? partes : [clean];
  }

  function desenharIlustracaoSvg(visual) {
    if (visual === 'oceano') {
      return `
        <svg class="vid-svg-anim" viewBox="0 0 640 220" width="100%" role="img" aria-label="Animação do aquecimento das águas do Oceano Pacífico Equatorial no El Niño">
          <defs>
            <linearGradient id="skyOc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#05212c"/>
              <stop offset="100%" stop-color="#0c3a4a"/>
            </linearGradient>
            <clipPath id="clipOc"><rect x="0" y="0" width="640" height="220" rx="14"/></clipPath>
          </defs>
          <g clip-path="url(#clipOc)">
            <rect x="0" y="0" width="640" height="220" fill="url(#skyOc)"/>
            <circle class="anim-pulse" cx="552" cy="52" r="44" fill="#f5b82e" opacity="0.16"/>
            <circle class="anim-pulse" cx="552" cy="52" r="26" fill="#f5b82e"/>
            <g class="anim-heat-rise">
              <path d="M120 124 Q126 108 120 92" fill="none" stroke="#ffd87a" stroke-width="2.2" opacity="0.55" stroke-linecap="round"/>
              <path d="M260 118 Q266 102 260 86" fill="none" stroke="#ffd87a" stroke-width="2.2" opacity="0.55" stroke-linecap="round"/>
              <path d="M395 122 Q401 106 395 90" fill="none" stroke="#ffd87a" stroke-width="2.2" opacity="0.55" stroke-linecap="round"/>
            </g>
            <path class="anim-wind-flow" d="M84 88 C195 54, 325 54, 456 88" fill="none" stroke="#ffd87a" stroke-width="4" stroke-dasharray="12 8" stroke-linecap="round"/>
            <polygon points="462,90 444,80 448,97" fill="#ffd87a"/>
            <g class="anim-wave-slow">
              <path d="M-160 126 Q-80 106 0 126 T160 126 T320 126 T480 126 T640 126 T800 126 L800 220 L-160 220 Z" fill="#b4431e" opacity="0.9"/>
            </g>
            <g class="anim-wave-fast">
              <path d="M-160 152 Q-80 136 0 152 T160 152 T320 152 T480 152 T640 152 T800 152 L800 220 L-160 220 Z" fill="#d96b27" opacity="0.94"/>
            </g>
            <rect x="20" y="18" width="372" height="32" rx="8" fill="rgba(5,33,44,0.72)" stroke="rgba(255,216,122,0.4)"/>
            <text x="32" y="39" fill="#ffd87a" font-size="13" font-weight="700" font-family="Inter, Segoe UI, sans-serif">PACÍFICO EQUATORIAL +1,5°C a +2,5°C ACIMA DO NORMAL</text>
            <text x="24" y="194" fill="#ffffff" font-size="13" font-weight="600" font-family="Inter, Segoe UI, sans-serif">Águas quentes → mudam ventos globais → alteram chuvas e calor no Brasil</text>
          </g>
        </svg>`;
    }

    if (visual === 'mapa_regioes') {
      return `
        <svg class="vid-svg-anim" viewBox="0 0 640 220" width="100%" role="img" aria-label="Impactos animados do El Niño por região do Brasil">
          <rect x="0" y="0" width="640" height="220" rx="14" fill="#092720"/>
          <g class="anim-card-1">
            <rect x="18" y="22" width="190" height="176" rx="12" fill="#5c2810" stroke="#f5b82e" stroke-width="1.5"/>
            <circle class="anim-pulse" cx="180" cy="48" r="12" fill="#f5b82e"/>
            <text x="32" y="50" fill="#ffd87a" font-size="12.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">NORTE &amp; NORDESTE</text>
            <text x="32" y="82" fill="#ffffff" font-size="17" font-weight="700" font-family="Inter, Segoe UI, sans-serif">SECA SEVERA</text>
            <text x="32" y="112" fill="#f5e6d8" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Rios em níveis críticos</text>
            <text x="32" y="136" fill="#f5e6d8" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Maior risco de queimadas</text>
            <text x="32" y="160" fill="#f5e6d8" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Estresse hídrico e safra</text>
          </g>
          <g class="anim-card-2">
            <rect x="225" y="22" width="190" height="176" rx="12" fill="#5e1d1c" stroke="#f28b82" stroke-width="1.5"/>
            <rect x="384" y="36" width="8" height="24" rx="4" fill="#3a0d0c" stroke="#ffd4cf" stroke-width="1.2"/>
            <rect class="anim-bar-grow" x="386" y="42" width="4" height="16" rx="2" fill="#ff7043"/>
            <circle cx="388" cy="60" r="6" fill="#ff7043"/>
            <text x="239" y="50" fill="#ffd4cf" font-size="12.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">SUDESTE &amp; C.-OESTE</text>
            <text x="239" y="82" fill="#ffffff" font-size="17" font-weight="700" font-family="Inter, Segoe UI, sans-serif">ONDAS DE CALOR</text>
            <text x="239" y="112" fill="#fbe4e1" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Recordes de temperatura</text>
            <text x="239" y="136" fill="#fbe4e1" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Ilhas de calor urbanas</text>
            <text x="239" y="160" fill="#fbe4e1" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Temporais concentrados</text>
          </g>
          <g class="anim-card-3">
            <rect x="432" y="22" width="190" height="176" rx="12" fill="#10395c" stroke="#7ec4ff" stroke-width="1.5"/>
            <g class="anim-rain-fall">
              <line x1="582" y1="36" x2="578" y2="50" stroke="#9ecfff" stroke-width="2.2" stroke-linecap="round"/>
              <line x1="594" y1="40" x2="590" y2="54" stroke="#9ecfff" stroke-width="2.2" stroke-linecap="round"/>
              <line x1="606" y1="34" x2="602" y2="48" stroke="#9ecfff" stroke-width="2.2" stroke-linecap="round"/>
            </g>
            <text x="446" y="50" fill="#b8e1ff" font-size="12.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">REGIÃO SUL</text>
            <text x="446" y="82" fill="#ffffff" font-size="17" font-weight="700" font-family="Inter, Segoe UI, sans-serif">CHUVAS EXTREMAS</text>
            <text x="446" y="112" fill="#e1f2ff" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Cheias rápidas de rios</text>
            <text x="446" y="136" fill="#e1f2ff" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Enchentes urbanas</text>
            <text x="446" y="160" fill="#e1f2ff" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Risco em encostas</text>
          </g>
        </svg>`;
    }

    if (visual === 'termometro') {
      return `
        <svg class="vid-svg-anim" viewBox="0 0 640 220" width="100%" role="img" aria-label="El Niño somado ao aquecimento global elevando o patamar térmico">
          <rect x="0" y="0" width="640" height="220" rx="14" fill="#1b1416"/>
          <g class="anim-card-1">
            <rect x="24" y="28" width="272" height="164" rx="12" fill="#2e2124" stroke="rgba(255,255,255,0.16)"/>
            <text x="40" y="56" fill="#ffd87a" font-size="12.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">CICLO NATURAL + BASE MAIS QUENTE</text>
            <path d="M44 152 Q92 122 140 136 T236 104 T276 82" fill="none" stroke="#ff8a65" stroke-width="4" stroke-linecap="round" class="anim-wind-flow" stroke-dasharray="280" stroke-dashoffset="0"/>
            <line x1="44" y1="164" x2="276" y2="122" stroke="#f5b82e" stroke-width="2" stroke-dasharray="6 5" opacity="0.7"/>
            <text x="42" y="178" fill="#e5d5d8" font-size="11.5" font-family="Inter, Segoe UI, sans-serif">Cada novo El Niño parte de um piso mais alto</text>
          </g>
          <g class="anim-card-2">
            <rect x="316" y="28" width="300" height="164" rx="12" fill="#4f1b16" stroke="#f28b82" stroke-width="1.5"/>
            <text x="334" y="58" fill="#ffd4cf" font-size="12.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">IMPACTO NO COTIDIANO</text>
            <text x="334" y="96" fill="#ffffff" font-size="22" font-weight="700" font-family="Inter, Segoe UI, sans-serif">Recordes de Calor</text>
            <text x="334" y="126" fill="#fbe4e1" font-size="12.5" font-family="Inter, Segoe UI, sans-serif">• Mais gasto de energia e água</text>
            <text x="334" y="148" fill="#fbe4e1" font-size="12.5" font-family="Inter, Segoe UI, sans-serif">• Risco à saúde de idosos e crianças</text>
            <text x="334" y="170" fill="#fbe4e1" font-size="12.5" font-family="Inter, Segoe UI, sans-serif">• Infraestrutura urbana sob estresse</text>
          </g>
        </svg>`;
    }

    if (visual === 'ilhas_calor' || visual === 'cidade_calor') {
      return `
        <svg class="vid-svg-anim" viewBox="0 0 640 220" width="100%" role="img" aria-label="Comparação animada entre bairro sem árvores e bairro arborizado">
          <rect x="0" y="0" width="640" height="220" rx="14" fill="#102029"/>
          <g class="anim-card-1">
            <rect x="18" y="18" width="292" height="184" rx="12" fill="#5e1d16" stroke="#f28b82" stroke-width="1.3"/>
            <g class="anim-heat-rise" opacity="0.6">
              <path d="M256 64 Q261 52 256 40" fill="none" stroke="#ffd4cf" stroke-width="2" stroke-linecap="round"/>
              <path d="M272 64 Q277 52 272 40" fill="none" stroke="#ffd4cf" stroke-width="2" stroke-linecap="round"/>
              <path d="M288 64 Q293 52 288 40" fill="none" stroke="#ffd4cf" stroke-width="2" stroke-linecap="round"/>
            </g>
            <text x="34" y="46" fill="#ffd4cf" font-size="11.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">ZONA URBANA SEM ÁRVORES</text>
            <text x="34" y="82" fill="#ffffff" font-size="22" font-weight="700" font-family="Inter, Segoe UI, sans-serif">33,65% cobertura</text>
            <text x="34" y="114" fill="#fde8e6" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Asfalto retém calor (Ilha de Calor)</text>
            <text x="34" y="138" fill="#fde8e6" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Conta de luz maior e desconforto</text>
            <text x="34" y="162" fill="#fde8e6" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Enxurradas rápidas sem drenagem</text>
          </g>
          <g class="anim-card-2">
            <rect x="330" y="18" width="292" height="184" rx="12" fill="#0b4f3a" stroke="#7ddbb6" stroke-width="1.3"/>
            <g class="anim-tree-sway" style="transform-origin: 586px 74px;">
              <rect x="583" y="56" width="6" height="18" rx="2" fill="#d9a05b"/>
              <circle cx="586" cy="46" r="14" fill="#34d399"/>
              <circle cx="576" cy="52" r="9" fill="#10b981"/>
              <circle cx="596" cy="52" r="9" fill="#10b981"/>
            </g>
            <text x="346" y="46" fill="#c8f5e3" font-size="11.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">BAIRRO ARBORIZADO</text>
            <text x="346" y="82" fill="#ffffff" font-size="22" font-weight="700" font-family="Inter, Segoe UI, sans-serif">Sombra + Drenagem</text>
            <text x="346" y="114" fill="#e4f7ef" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Menos calor na rua e dentro de casa</text>
            <text x="346" y="138" fill="#e4f7ef" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Solo permeável absorve a chuva forte</text>
            <text x="346" y="162" fill="#e4f7ef" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Proteção real contra extremos</text>
          </g>
        </svg>`;
    }

    if (visual === 'leis_sp') {
      return `
        <svg class="vid-svg-anim" viewBox="0 0 640 220" width="100%" role="img" aria-label="Leis e planos de arborização que já existem em São Paulo">
          <rect x="0" y="0" width="640" height="220" rx="14" fill="#072c22"/>
          <text x="26" y="40" fill="#ffd87a" font-size="13" font-weight="700" font-family="Inter, Segoe UI, sans-serif">A LEI JÁ EXISTE EM SÃO PAULO — NÃO FALTA PAPEL</text>
          <g class="anim-card-1">
            <rect x="24" y="56" width="138" height="136" rx="10" fill="#0f513b" stroke="#6ee7b7" stroke-width="1.3"/>
            <text x="38" y="86" fill="#6ee7b7" font-size="16" font-weight="700" font-family="Inter, Segoe UI, sans-serif">✓ PMAU</text>
            <text x="38" y="112" fill="#ffffff" font-size="12" font-weight="600" font-family="Inter, Segoe UI, sans-serif">Plano Municipal</text>
            <text x="38" y="132" fill="#d7f3e7" font-size="11.5" font-family="Inter, Segoe UI, sans-serif">de Arborização</text>
            <text x="38" y="156" fill="#ffd87a" font-size="11" font-family="Inter, Segoe UI, sans-serif">Foco: periferias</text>
          </g>
          <g class="anim-card-2">
            <rect x="176" y="56" width="138" height="136" rx="10" fill="#0f513b" stroke="#6ee7b7" stroke-width="1.3"/>
            <text x="190" y="86" fill="#6ee7b7" font-size="15" font-weight="700" font-family="Inter, Segoe UI, sans-serif">✓ Lei 17.794</text>
            <text x="190" y="112" fill="#ffffff" font-size="12" font-weight="600" font-family="Inter, Segoe UI, sans-serif">Manejo &amp; TCAs</text>
            <text x="190" y="132" fill="#d7f3e7" font-size="11.5" font-family="Inter, Segoe UI, sans-serif">Compensação</text>
            <text x="190" y="156" fill="#ffd87a" font-size="11" font-family="Inter, Segoe UI, sans-serif">Espécies nativas</text>
          </g>
          <g class="anim-card-3">
            <rect x="328" y="56" width="138" height="136" rx="10" fill="#0f513b" stroke="#6ee7b7" stroke-width="1.3"/>
            <text x="342" y="86" fill="#6ee7b7" font-size="15" font-weight="700" font-family="Inter, Segoe UI, sans-serif">✓ PlanClima</text>
            <text x="342" y="112" fill="#ffffff" font-size="12" font-weight="600" font-family="Inter, Segoe UI, sans-serif">Metas 2020–50</text>
            <text x="342" y="132" fill="#d7f3e7" font-size="11.5" font-family="Inter, Segoe UI, sans-serif">Jardins de chuva</text>
            <text x="342" y="156" fill="#ffd87a" font-size="11" font-family="Inter, Segoe UI, sans-serif">Bosques urbanos</text>
          </g>
          <g class="anim-card-4">
            <rect x="480" y="56" width="136" height="136" rx="10" fill="#154975" stroke="#9ecfff" stroke-width="1.3"/>
            <text x="494" y="86" fill="#9ecfff" font-size="15" font-weight="700" font-family="Inter, Segoe UI, sans-serif">✓ GeoSampa</text>
            <text x="494" y="112" fill="#ffffff" font-size="12" font-weight="600" font-family="Inter, Segoe UI, sans-serif">Mapa Aberto</text>
            <text x="494" y="132" fill="#e1f2ff" font-size="11.5" font-family="Inter, Segoe UI, sans-serif">Cobertura por</text>
            <text x="494" y="156" fill="#ffd87a" font-size="11" font-family="Inter, Segoe UI, sans-serif">cada distrito</text>
          </g>
        </svg>`;
    }

    if (visual === 'o_que_falta') {
      return `
        <svg class="vid-svg-anim" viewBox="0 0 640 220" width="100%" role="img" aria-label="O que falta na prática para o plano de plantio sair do papel">
          <rect x="0" y="0" width="640" height="220" rx="14" fill="#211214"/>
          <text x="26" y="40" fill="#ffd4cf" font-size="13" font-weight="700" font-family="Inter, Segoe UI, sans-serif">ONDE A EXECUÇÃO TRAVA HOJE NA PRÁTICA</text>
          <g class="anim-card-1">
            <rect x="24" y="58" width="186" height="136" rx="12" fill="#5a1d19" stroke="#f28b82" stroke-width="1.4"/>
            <text x="38" y="88" fill="#ffd87a" font-size="14" font-weight="700" font-family="Inter, Segoe UI, sans-serif">1. Saldo Líquido</text>
            <text x="38" y="114" fill="#ffffff" font-size="12" font-family="Inter, Segoe UI, sans-serif">Plantadas × Cortadas</text>
            <text x="38" y="136" fill="#fde8e6" font-size="12" font-family="Inter, Segoe UI, sans-serif">e taxa de sobrevivência</text>
            <text x="38" y="158" fill="#fde8e6" font-size="12" font-family="Inter, Segoe UI, sans-serif">após 24 meses</text>
          </g>
          <g class="anim-card-2">
            <rect x="227" y="58" width="186" height="136" rx="12" fill="#5a1d19" stroke="#f28b82" stroke-width="1.4"/>
            <text x="241" y="88" fill="#ffd87a" font-size="14" font-weight="700" font-family="Inter, Segoe UI, sans-serif">2. Plantio Reativo</text>
            <text x="241" y="114" fill="#ffffff" font-size="12" font-family="Inter, Segoe UI, sans-serif">Só sob pedido SP156</text>
            <text x="241" y="136" fill="#fde8e6" font-size="12" font-family="Inter, Segoe UI, sans-serif">em vez de atacar direto</text>
            <text x="241" y="158" fill="#fde8e6" font-size="12" font-family="Inter, Segoe UI, sans-serif">as periferias quentes</text>
          </g>
          <g class="anim-card-3">
            <rect x="430" y="58" width="186" height="136" rx="12" fill="#5a1d19" stroke="#f28b82" stroke-width="1.4"/>
            <text x="444" y="88" fill="#ffd87a" font-size="14" font-weight="700" font-family="Inter, Segoe UI, sans-serif">3. Contratos &amp; TCAs</text>
            <text x="444" y="114" fill="#ffffff" font-size="12" font-family="Inter, Segoe UI, sans-serif">Falta painel mensal</text>
            <text x="444" y="136" fill="#fde8e6" font-size="12" font-family="Inter, Segoe UI, sans-serif">por Subprefeitura com</text>
            <text x="444" y="158" fill="#fde8e6" font-size="12" font-family="Inter, Segoe UI, sans-serif">prazo e custo real</text>
          </g>
        </svg>`;
    }

    if (visual === 'tres_esferas' || visual === 'controle_social') {
      return `
        <svg class="vid-svg-anim" viewBox="0 0 640 220" width="100%" role="img" aria-label="Divisão de responsabilidades: Município, Estado e Governo Federal">
          <rect x="0" y="0" width="640" height="220" rx="14" fill="#092920"/>
          <g class="anim-card-1">
            <rect x="18" y="26" width="186" height="168" rx="12" fill="#0b4f3a" stroke="#e5a928" stroke-width="1.5"/>
            <text x="32" y="56" fill="#ffd87a" font-size="12.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">1. CIDADE (SP)</text>
            <text x="32" y="86" fill="#ffffff" font-size="15.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">Calçadas &amp; Praças</text>
            <text x="32" y="114" fill="#e4f3ec" font-size="12" font-family="Inter, Segoe UI, sans-serif">• PMAU · Lei 17.794</text>
            <text x="32" y="138" fill="#e4f3ec" font-size="12" font-family="Inter, Segoe UI, sans-serif">• SP156 · e-SIC SP</text>
            <text x="32" y="162" fill="#e4f3ec" font-size="12" font-family="Inter, Segoe UI, sans-serif">• CADES · TCM-SP</text>
          </g>
          <path class="anim-wind-flow" d="M206 110 L224 110" stroke="#ffd87a" stroke-width="3" stroke-dasharray="4 3"/>
          <g class="anim-card-2">
            <rect x="227" y="26" width="186" height="168" rx="12" fill="#15538a" stroke="#9ecfff" stroke-width="1.5"/>
            <text x="241" y="56" fill="#d8eeff" font-size="12.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">2. ESTADO (SP)</text>
            <text x="241" y="86" fill="#ffffff" font-size="15.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">Mananciais &amp; Bacias</text>
            <text x="241" y="114" fill="#e8f1fa" font-size="12" font-family="Inter, Segoe UI, sans-serif">• SEMIL · Refloresta-SP</text>
            <text x="241" y="138" fill="#e8f1fa" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Programa Nascentes</text>
            <text x="241" y="162" fill="#e8f1fa" font-size="12" font-family="Inter, Segoe UI, sans-serif">• SIC.SP · MP-SP</text>
          </g>
          <path class="anim-wind-flow" d="M415 110 L433 110" stroke="#ffd87a" stroke-width="3" stroke-dasharray="4 3"/>
          <g class="anim-card-3">
            <rect x="436" y="26" width="186" height="168" rx="12" fill="#233747" stroke="#e5a928" stroke-width="1.5"/>
            <text x="450" y="56" fill="#ffd87a" font-size="12.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">3. UNIÃO (BRASIL)</text>
            <text x="450" y="86" fill="#ffffff" font-size="15.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">12 mi ha (2030)</text>
            <text x="450" y="114" fill="#eef3f0" font-size="12" font-family="Inter, Segoe UI, sans-serif">• PLANAVEG 2025–28</text>
            <text x="450" y="138" fill="#eef3f0" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Fundo Clima / MMA</text>
            <text x="450" y="162" fill="#eef3f0" font-size="12" font-family="Inter, Segoe UI, sans-serif">• Fala.BR · Congresso</text>
          </g>
        </svg>`;
    }

    if (visual === 'sp156' || visual === 'lai_copiar' || visual === 'abertura_boletim' || visual === 'compartilhar' || visual === 'acao') {
      const steps =
        visual === 'sp156'
          ? [
              { n: '1', t: 'GeoSampa', d: 'Veja seu bairro' },
              { n: '2', t: 'SP156', d: 'Peça o plantio' },
              { n: '3', t: 'Protocolo', d: 'Guarde data e nº' },
              { n: '4', t: 'Cobre prazo', d: 'Subprefeitura' },
            ]
          : visual === 'lai_copiar'
            ? [
                { n: '1', t: 'Copie Minuta', d: 'Pronta no MBC' },
                { n: '2', t: 'e-SIC / Fala.BR', d: 'Envio grátis' },
                { n: '3', t: '20 dias', d: 'Prazo da Lei' },
                { n: '4', t: 'Dados Abertos', d: 'Prestação real' },
              ]
            : [
                { n: '1', t: 'GeoSampa', d: 'Mapa oficial' },
                { n: '2', t: 'SP156', d: 'Pedido na rua' },
                { n: '3', t: 'e-SIC · LAI', d: '3 minutas prontas' },
                { n: '4', t: 'Compartilhe', d: 'Grupo do bairro' },
              ];

      return `
        <svg class="vid-svg-anim" viewBox="0 0 640 220" width="100%" role="img" aria-label="Roteiro animado em 4 passos de cobrança cidadã">
          <defs>
            <linearGradient id="mbcActGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#062e23"/>
              <stop offset="55%" stop-color="#0b4f3a"/>
              <stop offset="100%" stop-color="#13456b"/>
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="640" height="220" rx="14" fill="url(#mbcActGrad)"/>
          <text x="26" y="42" fill="#ffd87a" font-size="13" font-weight="700" font-family="Inter, Segoe UI, sans-serif">DIREITO CIDADÃO NA PRÁTICA · ART. 225 CF/88 &amp; LEI DE ACESSO À INFORMAÇÃO</text>
          <line class="anim-wind-flow" x1="88" y1="108" x2="552" y2="108" stroke="#ffd87a" stroke-width="3" stroke-dasharray="10 6" opacity="0.65"/>
          ${steps
            .map((st, k) => {
              const cx = 88 + k * 154;
              return `
                <g class="anim-card-${k + 1}">
                  <rect x="${cx - 64}" y="70" width="128" height="114" rx="12" fill="rgba(7,34,26,0.82)" stroke="rgba(255,216,122,0.45)" stroke-width="1.3"/>
                  <circle cx="${cx}" cy="98" r="17" fill="#e5a928"/>
                  <text x="${cx}" y="104" text-anchor="middle" fill="#07221a" font-size="14" font-weight="800" font-family="Inter, Segoe UI, sans-serif">${st.n}</text>
                  <text x="${cx}" y="140" text-anchor="middle" fill="#ffffff" font-size="13.5" font-weight="700" font-family="Inter, Segoe UI, sans-serif">${st.t}</text>
                  <text x="${cx}" y="162" text-anchor="middle" fill="#d8f2e7" font-size="11.5" font-family="Inter, Segoe UI, sans-serif">${st.d}</text>
                </g>`;
            })
            .join('')}
        </svg>`;
    }

    return desenharIlustracaoSvg('acao');
  }

  function escolherVozFallback() {
    if (!('speechSynthesis' in window)) return null;
    const vozes = window.speechSynthesis.getVoices() || [];
    const ptBr = vozes.filter((v) => /^pt[-_]?br/i.test(v.lang));
    return (
      ptBr.find((v) => /thalita|francisca|maria|luciana|google portugu/i.test(v.name)) ||
      ptBr[0] ||
      vozes.find((v) => /^pt/i.test(v.lang)) ||
      null
    );
  }

  window.montarPlayerExplicativoMbc = function montarPlayerExplicativoMbc(containerId, videoObj) {
    const el = document.getElementById(containerId);
    if (!el || !videoObj || !Array.isArray(videoObj.cenas) || videoObj.cenas.length === 0) return;

    const cenas = videoObj.cenas;
    const vidId = videoObj.id || containerId;
    let manifestVideo = null;
    let idx = 0;
    let tocando = false;
    let pausadoNoMeio = false;
    let narracaoAtiva = true;
    let velocidade = 1.0;
    let timer = null;
    let rafId = null;

    const audioEl = new Audio();
    audioEl.preload = 'auto';
    const preloadNextEl = new Audio();
    preloadNextEl.preload = 'auto';

    el.innerHTML = `
      <div class="vid-shell">
        <div class="vid-top-bar">
          <div>
            <span class="pill pill-verdade" id="${containerId}-badge">Vídeo Explicativo · Voz Neural PT-BR · ${esc(videoObj.duracao_estimada_seg || 90)}s</span>
            <h2 class="vid-title">${esc(videoObj.titulo)}</h2>
            <p class="card-sub">${esc(videoObj.subtitulo)}</p>
          </div>
          <div class="vid-top-actions">
            ${videoObj.srt_rel ? `<a class="btn btn-secondary btn-sm" href="${esc(videoObj.srt_rel)}" download>Baixar Legendas (.SRT)</a>` : ''}
          </div>
        </div>

        <div class="vid-stage" id="${containerId}-stage" aria-live="polite">
          <div class="vid-stage-head">
            <div class="vid-kicker" id="${containerId}-kicker"></div>
            <div class="vid-status-pill" id="${containerId}-eq" aria-hidden="true">
              <span class="eq-bars"><i></i><i></i><i></i><i></i></span>
              <span id="${containerId}-clock">00:00 / ${fmtTempo(videoObj.duracao_estimada_seg || 90)}</span>
            </div>
          </div>

          <h3 class="vid-scene-title" id="${containerId}-title"></h3>

          <div class="vid-visual-wrap">
            <div class="vid-visual" id="${containerId}-visual"></div>
            <button type="button" class="vid-play-overlay" id="${containerId}-overlay" aria-label="Iniciar vídeo narrado">
              <span class="vid-play-circle">▶</span>
              <span>Assistir com voz natural PT-BR</span>
            </button>
          </div>

          <div class="vid-highlight" id="${containerId}-highlight"></div>
          <div class="vid-caption" id="${containerId}-caption"></div>

          <div class="vid-progress-track" id="${containerId}-track" aria-hidden="true">
            <div class="vid-progress-fill" id="${containerId}-progress"></div>
          </div>
        </div>

        <div class="vid-controls">
          <button type="button" class="btn btn-primary" id="${containerId}-play">▶ Assistir vídeo</button>
          <button type="button" class="btn btn-secondary btn-sm" id="${containerId}-prev">← Anterior</button>
          <button type="button" class="btn btn-secondary btn-sm" id="${containerId}-next">Próxima →</button>
          <button type="button" class="btn btn-secondary btn-sm" id="${containerId}-mute" aria-pressed="true">🔊 Narração: Ligada</button>
          <button type="button" class="btn btn-secondary btn-sm" id="${containerId}-speed" aria-label="Alterar velocidade de reprodução">Velocidade: 1× (normal)</button>
        </div>

        <div class="vid-chapters" role="tablist" aria-label="Capítulos do vídeo explicativo">
          ${cenas
            .map(
              (c, i) =>
                `<button type="button" class="chip ${i === 0 ? 'active' : ''}" data-scene="${i}">${i + 1}. ${esc(c.kicker.replace(/^\d\/\d\s*·\s*/, ''))}</button>`
            )
            .join('')}
        </div>

        <details class="vid-transcript">
          <summary>Ler transcrição completa do vídeo (Acessibilidade WCAG)</summary>
          <ol>
            ${cenas.map((c) => `<li><strong>${esc(c.titulo)}:</strong> ${esc(c.narracao)}</li>`).join('')}
          </ol>
        </details>
      </div>
    `;

    const elStage = document.getElementById(`${containerId}-stage`);
    const elBadge = document.getElementById(`${containerId}-badge`);
    const elKicker = document.getElementById(`${containerId}-kicker`);
    const elClock = document.getElementById(`${containerId}-clock`);
    const elTitle = document.getElementById(`${containerId}-title`);
    const elVisual = document.getElementById(`${containerId}-visual`);
    const elOverlay = document.getElementById(`${containerId}-overlay`);
    const elHighlight = document.getElementById(`${containerId}-highlight`);
    const elCaption = document.getElementById(`${containerId}-caption`);
    const elProgress = document.getElementById(`${containerId}-progress`);
    const btnPlay = document.getElementById(`${containerId}-play`);
    const btnPrev = document.getElementById(`${containerId}-prev`);
    const btnNext = document.getElementById(`${containerId}-next`);
    const btnMute = document.getElementById(`${containerId}-mute`);
    const btnSpeed = document.getElementById(`${containerId}-speed`);
    const chapBtns = [...el.querySelectorAll('[data-scene]')];

    function obterMetaCena(i) {
      return manifestVideo?.cenas?.[i] || null;
    }

    function obterDuracaoCena(i) {
      const m = obterMetaCena(i);
      if (m && m.duracao_seg > 0) return m.duracao_seg;
      const c = cenas[i];
      return Math.max(6, (c?.fim_seg || 15) - (c?.inicio_seg || 0));
    }

    function obterDuracaoTotal() {
      let tot = 0;
      for (let i = 0; i < cenas.length; i++) tot += obterDuracaoCena(i);
      return tot;
    }

    function obterOffsetCena(i) {
      let off = 0;
      for (let k = 0; k < i; k++) off += obterDuracaoCena(k);
      return off;
    }

    function renderLegendaSincronizada(i, tempoCenaSeg) {
      const c = cenas[i];
      const meta = obterMetaCena(i);
      const cues =
        meta?.cues?.length
          ? meta.cues
          : (() => {
              const fr = dividirFrases(c.narracao);
              const dur = obterDuracaoCena(i);
              const tot = Math.max(1, fr.reduce((a, b) => a + b.length, 0));
              let acc = 0;
              return fr.map((txt, k) => {
                const d = (txt.length / tot) * dur;
                const fim = k === fr.length - 1 ? dur : acc + d;
                const item = { ini: acc, fim, texto: txt };
                acc = fim;
                return item;
              });
            })();

      let ativoIdx = 0;
      for (let k = 0; k < cues.length; k++) {
        if (tempoCenaSeg >= cues[k].ini) ativoIdx = k;
      }

      if (!tocando && !pausadoNoMeio) {
        elCaption.textContent = c.narracao;
        return;
      }

      elCaption.innerHTML = cues
        .map((q, k) => `<span class="vid-cue ${k === ativoIdx ? 'is-now' : k < ativoIdx ? 'is-past' : ''}">${esc(q.texto)}</span>`)
        .join(' ');
    }

    function atualizarProgressoVisual(tempoNaCena) {
      const durTotal = Math.max(1, obterDuracaoTotal());
      const decorrido = Math.min(durTotal, obterOffsetCena(idx) + Math.max(0, tempoNaCena));
      const pct = Math.min(100, Math.max(0, (decorrido / durTotal) * 100));
      elProgress.style.width = `${pct.toFixed(2)}%`;
      elClock.textContent = `${fmtTempo(decorrido)} / ${fmtTempo(durTotal)}`;
      renderLegendaSincronizada(idx, tempoNaCena);
    }

    function pararLoopRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function pararTudo(resetarAudio = true) {
      pararLoopRaf();
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (resetarAudio) {
        try {
          audioEl.pause();
          audioEl.currentTime = 0;
        } catch {
          // noop
        }
      } else {
        try {
          audioEl.pause();
        } catch {
          // noop
        }
      }
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // noop
        }
      }
      elStage.classList.remove('is-playing');
    }

    function renderCena(i) {
      idx = Math.max(0, Math.min(cenas.length - 1, i));
      const c = cenas[idx];
      const off = obterOffsetCena(idx);
      const dur = obterDuracaoCena(idx);
      elKicker.textContent = `${c.kicker} · ${fmtTempo(off)} – ${fmtTempo(off + dur)}`;
      elTitle.textContent = c.titulo;
      elVisual.classList.remove('vid-scene-enter');
      void elVisual.offsetWidth;
      elVisual.innerHTML = desenharIlustracaoSvg(c.visual);
      elVisual.classList.add('vid-scene-enter');
      elHighlight.textContent = c.destaque;
      chapBtns.forEach((b, k) => b.classList.toggle('active', k === idx));
      atualizarProgressoVisual(0);

      // Pré-carregar próxima cena para transição instantânea
      const nextMeta = obterMetaCena(idx + 1);
      if (nextMeta?.audio_rel) {
        preloadNextEl.src = nextMeta.audio_rel;
      }
    }

    function avancarCena() {
      if (!tocando) return;
      if (idx < cenas.length - 1) {
        idx += 1;
        pausadoNoMeio = false;
        tocarCenaAtual(false);
      } else {
        tocando = false;
        pausadoNoMeio = false;
        pararTudo(true);
        elOverlay.classList.remove('is-hidden');
        btnPlay.textContent = '↻ Assistir novamente';
        atualizarProgressoVisual(obterDuracaoCena(idx));
      }
    }

    function iniciarLoopAudio() {
      pararLoopRaf();
      const tick = () => {
        if (!tocando) return;
        atualizarProgressoVisual(audioEl.currentTime || 0);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    function iniciarModoSilencioso(inicioSeg = 0) {
      const dur = obterDuracaoCena(idx);
      const t0 = performance.now() - inicioSeg * 1000;
      const tick = (now) => {
        if (!tocando) return;
        const elapsed = ((now - t0) / 1000) * velocidade;
        atualizarProgressoVisual(Math.min(dur, elapsed));
        if (elapsed >= dur) {
          avancarCena();
          return;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    function tocarCenaAtual(retomar) {
      if (!retomar) {
        pararTudo(true);
        renderCena(idx);
      }
      elOverlay.classList.add('is-hidden');
      elStage.classList.add('is-playing');

      const meta = obterMetaCena(idx);
      const audioUrl = meta?.audio_rel || `video/audio/${vidId}/cena_${String(idx + 1).padStart(2, '0')}.mp3`;

      if (!narracaoAtiva) {
        iniciarModoSilencioso(retomar ? audioEl.currentTime || 0 : 0);
        return;
      }

      if (!retomar || !audioEl.src.endsWith(audioUrl)) {
        audioEl.src = audioUrl;
      }
      audioEl.playbackRate = velocidade;
      audioEl.onended = () => {
        pararLoopRaf();
        timer = setTimeout(avancarCena, 320);
      };
      audioEl.onerror = () => {
        // Fallback gracioso se arquivo .mp3 não carregar
        if ('speechSynthesis' in window) {
          const utt = new SpeechSynthesisUtterance(cenas[idx].narracao);
          utt.lang = 'pt-BR';
          utt.rate = velocidade;
          const voz = escolherVozFallback();
          if (voz) utt.voice = voz;
          utt.onend = () => {
            timer = setTimeout(avancarCena, 500);
          };
          utt.onerror = () => iniciarModoSilencioso(0);
          window.speechSynthesis.speak(utt);
          iniciarModoSilencioso(0);
        } else {
          iniciarModoSilencioso(0);
        }
      };

      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            iniciarLoopAudio();
          })
          .catch(() => {
            iniciarModoSilencioso(0);
          });
      } else {
        iniciarLoopAudio();
      }
    }

    function alternarPlay() {
      if (tocando) {
        tocando = false;
        pausadoNoMeio = true;
        pararTudo(false);
        btnPlay.textContent = '▶ Continuar vídeo';
      } else {
        if (!pausadoNoMeio && idx === cenas.length - 1) idx = 0;
        tocando = true;
        btnPlay.textContent = '⏸ Pausar vídeo';
        tocarCenaAtual(pausadoNoMeio);
        pausadoNoMeio = false;
      }
    }

    btnPlay.addEventListener('click', alternarPlay);
    elOverlay.addEventListener('click', alternarPlay);

    btnPrev.addEventListener('click', () => {
      pausadoNoMeio = false;
      pararTudo(true);
      renderCena(idx - 1);
      if (tocando) tocarCenaAtual(false);
    });

    btnNext.addEventListener('click', () => {
      pausadoNoMeio = false;
      pararTudo(true);
      renderCena(idx + 1);
      if (tocando) tocarCenaAtual(false);
    });

    btnMute.addEventListener('click', () => {
      narracaoAtiva = !narracaoAtiva;
      btnMute.setAttribute('aria-pressed', String(narracaoAtiva));
      btnMute.textContent = narracaoAtiva ? '🔊 Narração: Ligada' : '🔇 Narração: Mudo (só legendas)';
      if (tocando) {
        const tAtual = audioEl.currentTime || 0;
        pararTudo(false);
        if (narracaoAtiva) {
          audioEl.currentTime = tAtual;
          tocarCenaAtual(true);
        } else {
          elStage.classList.add('is-playing');
          iniciarModoSilencioso(tAtual);
        }
      }
    });

    const velocidades = [1.0, 1.25, 1.5];
    btnSpeed.addEventListener('click', () => {
      const nextIdx = (velocidades.indexOf(velocidade) + 1) % velocidades.length;
      velocidade = velocidades[nextIdx];
      audioEl.playbackRate = velocidade;
      btnSpeed.textContent = velocidade === 1.0 ? 'Velocidade: 1× (normal)' : `Velocidade: ${String(velocidade).replace('.', ',')}×`;
    });

    chapBtns.forEach((b) => {
      b.addEventListener('click', () => {
        pausadoNoMeio = false;
        pararTudo(true);
        renderCena(Number(b.dataset.scene));
        if (tocando) tocarCenaAtual(false);
      });
    });

    window.addEventListener('beforeunload', () => pararTudo(true));

    renderCena(0);

    carregarManifestoAudio().then((m) => {
      if (m && m.videos && m.videos[vidId]) {
        manifestVideo = m.videos[vidId];
        const totalReal = Math.round(manifestVideo.duracao_total_seg || obterDuracaoTotal());
        elBadge.textContent = `Vídeo Explicativo · Voz Neural PT-BR · ${totalReal}s`;
        renderCena(idx);
      }
    });
  };
})();
