#!/usr/bin/env node
/**
 * Gerador MPA Determinístico (Single Source of Truth) — Pilar 5: Propor Lei (MBC)
 * Gera as 6 páginas HTML independentes com URL limpa, SEO/Open Graph próprio e zero duplicação de layout:
 *   1. saidas/pl_participativa_web/index.html             (/pl_participativa/)
 *   2. saidas/pl_participativa_web/caminhos/index.html    (/pl_participativa/caminhos/)
 *   3. saidas/pl_participativa_web/rastreador/index.html  (/pl_participativa/rastreador/)
 *   4. saidas/pl_participativa_web/construtor/index.html  (/pl_participativa/construtor/)
 *   5. saidas/pl_participativa_web/calculadora/index.html (/pl_participativa/calculadora/)
 *   6. saidas/pl_participativa_web/glossario/index.html   (/pl_participativa/glossario/)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const WEB_DIR = path.join(ROOT, 'saidas', 'pl_participativa_web');
const SITE_BASE = 'https://brasilconhece.com.br';

export const SUBPAGINAS_PL = [
  {
    id: 'inicio',
    slug: '',
    navLabel: 'Início & Vídeos',
    titulo: 'Propor Lei (PL Participativa & Iniciativa Popular) — Movimento Brasil Conhece (MBC)',
    h1: 'Propor Lei: da ideia cidadã ao Congresso e à sua cidade',
    lead: 'Descubra qual dos <strong>4 caminhos constitucionais</strong> funciona de verdade hoje, assista aos <strong>4 vídeos narrados</strong>, acompanhe as <strong>SUGs no Senado</strong>, monte sua <strong>minuta de PL</strong> e calcule assinaturas pelo TSE.',
    descricao: 'Oficina de Projeto de Lei por Iniciativa Popular (MBC): página inicial com 4 vídeos explicativos narrados dos caminhos constitucionais, rastreador de SUGs do Senado, construtor de minuta LC 95/98 e calculadora TSE.',
    incluirVideoJs: true,
  },
  {
    id: 'caminhos',
    slug: 'caminhos',
    navLabel: '4 Caminhos & Propostas',
    titulo: '4 Caminhos Constitucionais para Propor Lei & Propostas-Piloto — Portal MBC',
    h1: '4 Caminhos Constitucionais & Propostas-Piloto Cidadãs',
    lead: 'Compare em 1 clique <strong>Ideia Legislativa no Senado (20 mil apoios → SUG)</strong>, <strong>CLP na Câmara (0 assinaturas via entidade)</strong>, <strong>Iniciativa Popular Municipal (5%)</strong> e <strong>Federal (1% + 5 UFs)</strong>, além de 2 propostas-piloto do MBC.',
    descricao: 'Compare os 4 caminhos constitucionais reais para a população propor leis no Brasil (e-Cidadania Senado, CLP Câmara, Municipal 5% e Federal 1%) e consulte propostas-piloto cidadãs do Movimento Brasil Conhece.',
    incluirVideoJs: false,
  },
  {
    id: 'rastreador',
    slug: 'rastreador',
    navLabel: 'Rastreador de SUGs (Senado)',
    titulo: 'Rastreador de SUGs no Senado (CDH) — Ideias Populares ao Vivo — Portal MBC',
    h1: 'Rastreador Público de Sugestões Populares (SUGs) no Senado',
    lead: 'Acompanhe ao vivo as <strong>Ideias Legislativas</strong> que bateram <strong>20.000 apoios</strong> no e-Cidadania e viraram <strong>SUG</strong> na Comissão de Direitos Humanos (CDH): relator, situação atual e dias sem movimentação.',
    descricao: 'Acompanhe ao vivo todas as Sugestões Legislativas (SUGs) na CDH do Senado Federal (2024–2026) com relator, situação oficial, dias paradas e distinção entre Ideia Legislativa (20k) e enquete da SUG.',
    incluirVideoJs: false,
  },
  {
    id: 'construtor',
    slug: 'construtor',
    navLabel: 'Construtor de Minuta PL',
    titulo: 'Construtor Guiado de Minuta de Projeto de Lei (LC nº 95/1998) + Folha A4 — Portal MBC',
    h1: 'Construtor Guiado de Minuta de Projeto de Lei (LC nº 95/1998)',
    lead: 'Estruture sua ideia em linguagem de lei com <strong>checagem automática de armadilhas constitucionais</strong> e gere o texto pronto para o <strong>e-Cidadania</strong> ou a <strong>Folha Oficial de Assinaturas (A4)</strong> — 100% no seu navegador.',
    descricao: 'Escreva gratuitamente sua minuta de Projeto de Lei no padrão da Lei Complementar nº 95/1998 com verificador de armadilhas constitucionais (Art. 61 §1º CF), cópia para e-Cidadania e folha A4 de assinaturas.',
    incluirVideoJs: false,
  },
  {
    id: 'calculadora',
    slug: 'calculadora',
    navLabel: 'Calculadora TSE',
    titulo: 'Calculadora Oficial de Assinaturas para Iniciativa Popular (Base TSE) — Portal MBC',
    h1: 'Calculadora Oficial de Assinaturas (Base Eleitorado TSE)',
    lead: 'Descubra quantas assinaturas de eleitores a Constituição exige na <strong>sua cidade (5% — Art. 29 XIII)</strong> ou no <strong>Brasil inteiro (1% + 5 estados ≥ 0,3% — Art. 61 §2º)</strong>, com margem de segurança de +15%.',
    descricao: 'Calcule exatamente quantas assinaturas válidas de eleitores (TSE) são exigidas para Projeto de Lei de Iniciativa Popular Municipal (5%) ou Federal (1% Brasil + 0,3% em 5 estados), incluindo tabela das 27 UFs.',
    incluirVideoJs: false,
  },
  {
    id: 'glossario',
    slug: 'glossario',
    navLabel: 'Glossário & Regras',
    titulo: 'Glossário Legislativo Participativo & Fontes Auditadas — Portal MBC',
    h1: 'Glossário Legislativo Participativo & Auditoria de Fontes',
    lead: 'Entenda sem juridiquês a diferença entre <strong>Ideia Legislativa e SUG</strong>, <strong>Iniciativa Privativa (Art. 61 §1º)</strong>, <strong>Assunto Único (Lei 9.709/98)</strong> e confira todas as fontes oficiais com hash SHA-256.',
    descricao: 'Glossário sem juridiquês sobre Iniciativa Popular, Ideia Legislativa vs. SUG, Iniciativa Privativa, Unidade de Matéria, LC 95/1998 e fontes oficiais do Senado Federal e TSE auditadas com SHA-256.',
    incluirVideoJs: false,
  },
];

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSubNav(paginaAtivaId, basePrefix) {
  return SUBPAGINAS_PL.map((p) => {
    const href = p.slug ? `${basePrefix}${p.slug}/index.html` : `${basePrefix}index.html`;
    const ativo = p.id === paginaAtivaId;
    return `      <a class="tab-btn${ativo ? ' active' : ''}" href="${href}"${ativo ? ' aria-current="page"' : ''}>${escHtml(p.navLabel)}</a>`;
  }).join('\n');
}

function renderBodyInicio() {
  return `
      <!-- PÁGINA INICIAL & VÍDEOS DOS 4 CAMINHOS -->
      <section id="tab-inicio" class="tab-panel active" aria-labelledby="h2-inicio-pl">
        <div class="card" style="margin-bottom:20px">
          <div class="section-head">
            <div>
              <h2 id="h2-inicio-pl">Comece por aqui: 4 ferramentas para tirar sua ideia do papel</h2>
              <p class="card-sub">
                Resumo rápido do Pilar <strong>Propor Lei</strong> — cada ferramenta agora tem sua própria página dedicada, ou assista abaixo aos <strong>4 vídeos narrados</strong> explicando cada caminho constitucional em ~1 minuto.
              </p>
            </div>
            <a class="btn btn-primary" href="construtor/index.html">+ Montar minha minuta agora</a>
          </div>

          <div class="pl-home-grid">
            <a class="pl-home-card is-emerald" href="caminhos/index.html">
              <div class="pl-home-top">
                <span class="pill pill-emerald">Passo 1 · Guia</span>
                <strong>4 Caminhos</strong>
              </div>
              <h3>Escolha a Via Constitucional</h3>
              <p>Compare Ideia → SUG no Senado (20 mil apoios), CLP Câmara (0 assinaturas), Municipal (5%) e Federal (1%) + 2 propostas-piloto do portal.</p>
              <span class="pl-home-cta">Ver 4 Caminhos &amp; Propostas →</span>
            </a>

            <a class="pl-home-card is-blue" href="rastreador/index.html">
              <div class="pl-home-top">
                <span class="pill pill-blue">Passo 2 · Ao vivo</span>
                <strong>76 SUGs</strong>
              </div>
              <h3>Rastreador de SUGs (Senado)</h3>
              <p>Antídoto contra a gaveta: veja quais sugestões populares têm relator na CDH, quais viraram PL e quais estão paradas há 90+ dias.</p>
              <span class="pl-home-cta">Abrir Rastreador da CDH →</span>
            </a>

            <a class="pl-home-card is-gold" href="construtor/index.html">
              <div class="pl-home-top">
                <span class="pill pill-gold">Passo 3 · Oficina</span>
                <strong>LC 95/98</strong>
              </div>
              <h3>Construtor de Minuta &amp; Folha A4</h3>
              <p>Escreva sua lei com checagem automática de armadilhas da CF/88, copie para o e-Cidadania ou imprima a folha oficial de assinaturas.</p>
              <span class="pl-home-cta">Abrir Construtor de PL →</span>
            </a>

            <a class="pl-home-card is-purple" href="calculadora/index.html">
              <div class="pl-home-top">
                <span class="pill">Passo 4 · TSE</span>
                <strong>27 UFs</strong>
              </div>
              <h3>Calculadora Oficial de Assinaturas</h3>
              <p>Calcule o mínimo exato de assinaturas para sua cidade (5%) ou para o Brasil (1% + 5 UFs ≥ 0,3%) com margem de segurança de +15%.</p>
              <span class="pl-home-cta">Calcular minha meta TSE →</span>
            </a>
          </div>
        </div>

        <div class="card" id="secao-videos-caminhos" style="margin-bottom:20px">
          <div class="section-head">
            <div>
              <h2>Vídeos Explicativos: Entenda os 4 Caminhos Constitucionais (~1 min cada)</h2>
              <p class="card-sub">
                Selecione qualquer um dos <strong>4 caminhos</strong> abaixo para assistir à animação comentada com <strong>voz neural PT-BR natural</strong>, legendas sincronizadas e transcrição acessível.
              </p>
            </div>
            <span class="pill pill-emerald">4 Vídeos · Voz Neural PT-BR · WCAG</span>
          </div>
          <div id="pl-videos-hub"></div>
        </div>

        <div class="card">
          <div class="section-head">
            <div>
              <h2>Propostas-Piloto em Destaque (Nascidas dos Dados do Portal MBC)</h2>
              <p class="card-sub">Veja exemplos reais já estruturados na LC nº 95/1998 prontos para debate cidadão ou adaptação na sua cidade.</p>
            </div>
            <a class="btn btn-secondary btn-sm" href="caminhos/index.html">Ver detalhes completos →</a>
          </div>
          <div class="cards-grid-2">
            <article class="caminho-card is-emerald">
              <div>
                <span class="pill pill-emerald">Proposta-Piloto #1 · Meio Ambiente</span>
                <h3 style="margin-top:8px">Transparência Mensal do Saldo Líquido de Arborização Urbana</h3>
                <p>Obriga prefeituras e capitais a publicar mensalmente o saldo líquido (plantios reais − supressões) georreferenciado por bairro.</p>
              </div>
              <div class="actions-row">
                <a class="btn btn-primary btn-sm" href="propostas/transparencia-saldo-liquido-arborizacao-urbana/index.html">Ler página da proposta →</a>
              </div>
            </article>
            <article class="caminho-card is-blue">
              <div>
                <span class="pill pill-blue">Proposta-Piloto #2 · Emendas</span>
                <h3 style="margin-top:8px">Rastreabilidade do Fornecedor Final (CNPJ + PNCP) em Emendas Pix</h3>
                <p>Exige vínculo público obrigatório entre cada repasse de Transferência Especial, o CNPJ do fornecedor final e o contrato no PNCP.</p>
              </div>
              <div class="actions-row">
                <a class="btn btn-primary btn-sm" href="propostas/rastreabilidade-fornecedor-final-pncp-emendas-pix/index.html">Ler página da proposta →</a>
              </div>
            </article>
          </div>
        </div>
      </section>`;
}

function renderBodyCaminhos() {
  return `
      <!-- SUBPÁGINA: 4 CAMINHOS & PROPOSTAS-PILOTO -->
      <section id="tab-vitrine" class="tab-panel active" aria-labelledby="h2-vitrine">
        <div class="card" style="margin-bottom:20px">
          <div class="section-head">
            <div>
              <h2 id="h2-vitrine">Qual caminho constitucional funciona melhor para sua ideia?</h2>
              <p class="card-sub">Responda em 1 clique para ver a via recomendada hoje (sem pegadinhas e com base legal real).</p>
            </div>
            <div class="chips-row" id="wizard-caminhos" role="group" aria-label="Escolher objetivo da proposta">
              <button type="button" class="chip active" data-via="todos">Ver todos os 4 caminhos</button>
              <button type="button" class="chip" data-via="ecidadania_senado">100% digital hoje (Brasil)</button>
              <button type="button" class="chip" data-via="municipal_5pct">Problema na minha cidade</button>
              <button type="button" class="chip" data-via="clp_camara">Tenho associação / ONG</button>
              <button type="button" class="chip" data-via="federal_1pct">Mobilização nacional (1%)</button>
            </div>
          </div>
          <div id="grid-caminhos" class="cards-grid-2"></div>
        </div>

        <div class="card">
          <div class="section-head">
            <div>
              <h2>Propostas-Piloto Cidadãs do Portal MBC (Consulta Aberta)</h2>
              <p class="card-sub">
                Minutas técnicas nascidas diretamente dos dados oficiais auditados no portal — prontas para debate público, adaptação na sua cidade ou protocolo no <strong>e-Cidadania do Senado</strong>.
              </p>
            </div>
            <a class="btn btn-primary" href="../construtor/index.html">+ Criar minha própria minuta</a>
          </div>
          <div id="lista-propostas-piloto" class="cards-stack"></div>
        </div>
      </section>`;
}

function renderBodyRastreador() {
  return `
      <!-- SUBPÁGINA: RASTREADOR DE SUGs DO SENADO (CDH) -->
      <section id="tab-rastreador" class="tab-panel active" aria-labelledby="h2-rastreador">
        <div class="card">
          <h2 id="h2-rastreador">Rastreador Público de Sugestões Populares (SUGs) no Senado</h2>
          <p class="card-sub">
            Acompanhe ao vivo as <strong>Ideias Legislativas</strong> que já bateram <strong>20.000 apoios</strong> no e-Cidadania (ou foram enviadas por entidades civis pelo Art. 102-E RISF) e viraram <strong>SUG</strong> na Comissão de Direitos Humanos (CDH).
          </p>

          <div class="ideia-vs-sug-box" role="note" aria-label="Diferença entre Ideia Legislativa e SUG">
            <div class="ivs-step is-main">
              <span class="pill pill-emerald">Fase 1 · Onde seu voto é obrigatório</span>
              <strong>Ideia Legislativa (e-Cidadania)</strong>
              <p>Precisa atingir <strong>20.000 apoios em 4 meses</strong>. É essa votação que abre obrigatoriamente a porta do Senado e transforma a Ideia em SUG.</p>
              <a class="btn btn-primary btn-sm" href="https://www12.senado.leg.br/ecidadania/principalideia" target="_blank" rel="noopener noreferrer">Apoiar ou criar Ideia no e-Cidadania ↗</a>
            </div>
            <div class="ivs-arrow" aria-hidden="true">→</div>
            <div class="ivs-step">
              <span class="pill pill-blue">Fase 2 · Acompanhamento abaixo</span>
              <strong>Virou SUG na CDH do Senado</strong>
              <p>A enquete <em>"Sim / Não"</em> que aparece zerada na ficha da SUG é <strong>apenas termômetro político</strong> (não vinculante). Aqui quem decide são o <strong>relator e os senadores</strong> — por isso monitoramos dias parados e pauta.</p>
            </div>
          </div>

          <div class="mini-kpi-grid" id="sug-mini-kpis"></div>

          <div class="filters-grid">
            <label class="grow">
              Buscar por tema, palavra-chave, número ou relator
              <input type="search" id="filtro-sug-busca" class="search-input" aria-label="Buscar SUGs do Senado por tema, palavra-chave, número ou relator" placeholder="Ex.: BPC, imposto, saúde, servidor, Flávio Arns..." />
            </label>
            <label>
              Recorte rápido
              <select id="filtro-sug-status" class="select-input">
                <option value="todas">Todas as SUGs (2024–2026)</option>
                <option value="tramitando">Em tramitação na CDH</option>
                <option value="paradas90">Tramitando sem mover há 90+ dias</option>
                <option value="aprovadas">Aprovadas / transformadas em PL</option>
              </select>
            </label>
            <label>
              Tema cidadão
              <select id="filtro-sug-tema" class="select-input">
                <option value="">Todos os temas</option>
              </select>
            </label>
            <label>
              Ano
              <select id="filtro-sug-ano" class="select-input">
                <option value="">Todos os anos</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
              </select>
            </label>
            <label>
              Ordenar por
              <select id="filtro-sug-ordem" class="select-input">
                <option value="recentes">Mais recentes primeiro</option>
                <option value="paradas_desc">Mais dias sem movimentação</option>
              </select>
            </label>
          </div>

          <p class="results-meta" id="contagem-sugs">Carregando SUGs oficiais...</p>
          <div id="lista-sugs" class="cards-stack"></div>
        </div>
      </section>`;
}

function renderBodyConstrutor() {
  return `
      <!-- SUBPÁGINA: CONSTRUTOR GUIADO DE MINUTA DE PL (LC 95/1998) -->
      <section id="tab-construtor" class="tab-panel active" aria-labelledby="h2-construtor">
        <div class="card">
          <div class="section-head">
            <div>
              <h2 id="h2-construtor">Construtor Guiado de Minuta de Projeto de Lei (LC nº 95/1998)</h2>
              <p class="card-sub">
                Estruture sua ideia em linguagem de lei com <strong>checagem automática de armadilhas constitucionais</strong> e gere o texto pronto para o <strong>e-Cidadania</strong> ou a <strong>Folha Oficial de Coleta de Assinaturas (PDF A4)</strong>. Tudo roda 100% no seu navegador.
              </p>
            </div>
            <div class="chips-row">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-carregar-modelo-arvore">Usar modelo: Arborização</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-carregar-modelo-emenda">Usar modelo: Emendas Pix</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-limpar-builder">Limpar formulário</button>
            </div>
          </div>

          <div class="builder-grid">
            <div class="builder-form">
              <div class="form-row-2">
                <label>
                  Esfera da Lei
                  <select id="pl-esfera" class="select-input">
                    <option value="federal">Federal (Congresso / e-Cidadania Senado)</option>
                    <option value="municipal">Municipal (Câmara dos Vereadores · 5%)</option>
                    <option value="estadual">Estadual (Assembleia Legislativa)</option>
                  </select>
                </label>
                <label>
                  Cidade ou Estado (se municipal/estadual)
                  <input type="text" id="pl-local" class="search-input" placeholder="Ex.: São Paulo / SP (opcional)" />
                </label>
              </div>

              <label>
                Título curto da proposta (máx. 120 caracteres)
                <input type="text" id="pl-titulo" class="search-input" maxlength="120" placeholder="Ex.: Transparência Mensal de Árvores Plantadas e Cortadas" />
              </label>

              <label>
                Ementa (resumo em 1 frase do que a lei faz)
                <textarea id="pl-ementa" class="textarea-input" rows="2" placeholder="Ex.: Dispõe sobre a publicação mensal, em formato aberto, do saldo líquido de arborização urbana..."></textarea>
              </label>

              <label>
                Artigos da Lei (1 artigo por linha — padrão LC nº 95/1998)
                <textarea id="pl-artigos" class="textarea-input" rows="7" placeholder="Art. 1º Esta Lei estabelece...&#10;Art. 2º Os órgãos públicos divulgarão mensalmente...&#10;Art. 3º Esta Lei entra em vigor na data de sua publicação."></textarea>
              </label>

              <label>
                Justificativa (por que essa lei resolve um problema real? Cite dados oficiais)
                <textarea id="pl-justificativa" class="textarea-input" rows="4" placeholder="Explique o problema com dados oficiais, quem se beneficia e por que não cria despesa irregular..."></textarea>
              </label>
            </div>

            <div class="builder-preview-col">
              <div class="check-card" id="pl-checklist-box" aria-live="polite">
                <h3>Checklist Constitucional &amp; Técnica</h3>
                <ul id="pl-checklist-itens"></ul>
              </div>

              <div class="preview-card">
                <div class="preview-head">
                  <h3>Prévia Oficial da Minuta</h3>
                  <span class="pill" id="pl-char-count">0 caracteres</span>
                </div>
                <pre class="minuta-pre" id="pl-preview-texto"></pre>
                <div class="actions-row">
                  <button type="button" class="btn btn-primary" id="btn-copiar-ecidadania">Copiar p/ e-Cidadania</button>
                  <button type="button" class="btn btn-secondary" id="btn-baixar-minuta">Baixar Minuta (.TXT)</button>
                  <button type="button" class="btn btn-secondary" id="btn-imprimir-folha">Imprimir Folha de Assinaturas (A4)</button>
                </div>
                <div style="margin-top:10px">
                  <a class="btn btn-secondary btn-sm" href="https://www12.senado.leg.br/ecidadania/principalideia" target="_blank" rel="noopener noreferrer">Protocolar no Portal e-Cidadania (Gov.br) ↗</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>`;
}

function renderBodyCalculadora() {
  return `
      <!-- SUBPÁGINA: CALCULADORA OFICIAL DE ASSINATURAS (TSE) -->
      <section id="tab-calculadora" class="tab-panel active" aria-labelledby="h2-calc">
        <div class="card">
          <h2 id="h2-calc">Calculadora Oficial de Assinaturas (Base Eleitorado TSE)</h2>
          <p class="card-sub">
            Veja quantas assinaturas válidas de eleitores a Constituição exige na sua cidade ou no Brasil inteiro — já incluindo uma <strong>margem de segurança (+15%)</strong> recomendada por juristas para compensar rasuras ou títulos irregulares.
          </p>

          <div class="cards-grid-2" style="margin-top:16px">
            <article class="calc-box">
              <span class="pill pill-gold">Art. 29, XIII CF/88 · 5% do eleitorado</span>
              <h3>Iniciativa Popular Municipal (Sua Cidade)</h3>
              <label style="margin-top:10px">
                Escolha uma capital (referência TSE)
                <select id="calc-uf-select" class="select-input"></select>
              </label>
              <label style="margin-top:10px">
                Ou digite o nº exato de eleitores da sua cidade (TSE)
                <input type="number" id="calc-mun-eleitores" class="search-input" min="500" step="100" value="9322000" />
              </label>
              <div class="calc-result-grid" id="calc-mun-resultado"></div>
              <p class="card-sub" style="margin-top:10px">
                Confira o total oficial atualizado do seu município nas <a href="https://sig.tse.jus.br/ords/dwapr/r/seai/sig-eleicao-eleitorado/home" target="_blank" rel="noopener noreferrer">Estatísticas do Eleitorado (TSE) ↗</a>.
              </p>
            </article>

            <article class="calc-box">
              <span class="pill pill-emerald">Art. 61, § 2º CF/88 · 1% Brasil + 5 UFs (0,3%)</span>
              <h3>Iniciativa Popular Federal (Câmara dos Deputados)</h3>
              <div class="calc-result-grid" id="calc-fed-resultado"></div>
              <p class="card-sub" style="margin-top:10px">
                <strong>Regra dos 5 estados:</strong> além de atingir 1% do Brasil (~1,59 milhão), é obrigatório alcançar no mínimo <strong>0,3% dos eleitores em pelo menos 5 estados diferentes</strong>. Veja o piso de cada UF abaixo:
              </p>
            </article>
          </div>

          <div class="table-wrap" style="margin-top:18px">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Estado (UF)</th>
                  <th>Região</th>
                  <th class="num">Eleitores (Ref. TSE)</th>
                  <th class="num">Piso 0,3% (PL Federal)</th>
                  <th>Capital</th>
                  <th class="num">5% na Capital (PL Municipal)</th>
                </tr>
              </thead>
              <tbody id="tabela-tse-ufs"></tbody>
            </table>
          </div>
        </div>
      </section>`;
}

function renderBodyGlossario() {
  return `
      <!-- SUBPÁGINA: GLOSSÁRIO & REGRAS -->
      <section id="tab-glossario" class="tab-panel active" aria-labelledby="h2-gloss">
        <div class="card" style="margin-bottom:20px">
          <h2 id="h2-gloss">Glossário Legislativo Participativo (Sem Juridiquês)</h2>
          <p class="card-sub">Entenda os 6 termos essenciais para propor e acompanhar leis sem cair em armadilhas burocráticas.</p>
          <div id="lista-glossario-pl" class="cards-grid-2" style="margin-top:14px"></div>
        </div>

        <div class="card">
          <h3>Fontes Oficiais &amp; Auditoria de Integridade</h3>
          <p class="card-sub">Todas as fontes primárias deste módulo passam por verificação de integridade (SHA-256), checagem LGPD e protocolo de não-acusação.</p>
          <div id="lista-fontes-pl" class="cards-stack" style="margin-top:12px"></div>
        </div>
      </section>`;
}

function renderPaginaPl(pag) {
  const basePrefix = pag.slug ? '../' : '';
  const portalRoot = pag.slug ? '../../' : '../';
  const canonicalUrl = pag.slug
    ? `${SITE_BASE}/pl_participativa/${pag.slug}/`
    : `${SITE_BASE}/pl_participativa/`;

  const bodies = {
    inicio: renderBodyInicio,
    caminhos: renderBodyCaminhos,
    rastreador: renderBodyRastreador,
    construtor: renderBodyConstrutor,
    calculadora: renderBodyCalculadora,
    glossario: renderBodyGlossario,
  };

  const bcItems = [
    { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_BASE}/` },
    { '@type': 'ListItem', position: 2, name: 'Propor Lei', item: `${SITE_BASE}/pl_participativa/` },
  ];
  if (pag.slug) {
    bcItems.push({ '@type': 'ListItem', position: 3, name: pag.navLabel, item: canonicalUrl });
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: pag.titulo,
        description: pag.descricao,
        url: canonicalUrl,
        inLanguage: 'pt-BR',
        isAccessibleForFree: true,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: bcItems,
      },
    ],
  };

  const subNavHtml = renderSubNav(pag.id, basePrefix);
  const bodyContent = bodies[pag.id]();
  const videoScriptTag = pag.incluirVideoJs ? `\n  <script src="${basePrefix}video-player-pl.js"></script>` : '';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#0b4f3a" />
  <meta name="description" content="${escHtml(pag.descricao)}" />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta property="og:site_name" content="Movimento Brasil Conhece (MBC)" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escHtml(pag.titulo)}" />
  <meta property="og:description" content="${escHtml(pag.descricao)}" />
  <meta property="og:url" content="${canonicalUrl}" />
  <title>${escHtml(pag.titulo)}</title>
  <link rel="stylesheet" href="${basePrefix}styles.css" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body class="mode-cidadao" data-pl-page="${pag.id}" data-pl-root="${basePrefix}">
  <header class="hero">
    <div class="container">
      <div class="hero-top">
        <div>
          <div class="hero-eyebrow">
            <span class="hero-dot" aria-hidden="true"></span>
            <span>Pilar 5 · Democracia Participativa · Art. 61 §2º &amp; Art. 29 XIII CF/88</span>
          </div>
          <h1>${escHtml(pag.h1)}</h1>
          <p class="hero-lead">${pag.lead}</p>
        </div>

        <div class="mode-switch" role="group" aria-label="Modo de leitura">
          <button type="button" class="mode-btn active" data-mode="cidadao" aria-pressed="true">Modo Cidadão</button>
          <button type="button" class="mode-btn" data-mode="auditoria" aria-pressed="false">Modo Auditoria</button>
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-box">
          <strong id="kpi-total-sugs">—</strong>
          <span>SUGs do Senado monitoradas (2024–2026)</span>
        </div>
        <div class="kpi-box">
          <strong id="kpi-sugs-tram">—</strong>
          <span>Em tramitação ativa na CDH do Senado</span>
        </div>
        <div class="kpi-box">
          <strong id="kpi-sugs-pl">—</strong>
          <span>Aprovadas / convertidas em proposição</span>
        </div>
        <div class="kpi-box">
          <strong id="kpi-meta-senado">20.000</strong>
          <span>Apoios na Ideia p/ virar SUG no Senado</span>
        </div>
        <div class="kpi-box">
          <strong id="kpi-meta-federal">1,59 mi</strong>
          <span>1% do eleitorado (Iniciativa Popular Federal)</span>
        </div>
      </div>
    </div>
  </header>

  <div class="protocol-banner" role="note">
    <div class="container protocol-inner">
      <p>
        <strong>Zero coleta de CPF / Título de Eleitor (LGPD):</strong> o construtor de minuta e a folha de assinaturas rodam 100% no seu navegador. O apoio digital oficial acontece direto no <strong>e-Cidadania do Senado (Gov.br)</strong>.
      </p>
      <span class="protocol-meta" id="meta-auditoria">Dados oficiais: Senado Federal + TSE</span>
    </div>
  </div>

  <nav class="tabs-bar" aria-label="Seções da Oficina de PL Participativa">
    <div class="container tabs-inner">
${subNavHtml}
    </div>
  </nav>

  <main class="main-content" id="conteudo-principal">
    <div class="container">
      <div id="live-status" class="sr-only" role="status" aria-live="polite"></div>
${bodyContent}
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div>
        <strong>Movimento Brasil Conhece (MBC) — Pilar 5 · Propor Lei (PL Participativa)</strong>
        <p>Constituição Federal (Art. 29 XIII &amp; Art. 61 §2º) · Lei 9.709/1998 · API Dados Abertos Senado · TSE · Zero CDNs.</p>
      </div>
      <div class="footer-links">
        <a href="${portalRoot}index.html">Início MBC</a>
        <a href="${portalRoot}congresso/index.html">Congresso</a>
        <a href="${portalRoot}emendas/index.html">Emendas</a>
        <a href="${portalRoot}meio_ambiente/index.html">Meio Ambiente</a>
      </div>
    </div>
  </footer>

  <script src="${basePrefix}dados_pl_participativa.js"></script>${videoScriptTag}
  <script src="${basePrefix}app.js"></script>
</body>
</html>
`;
}

export function gerarPaginasWebPl() {
  const geradas = [];
  for (const pag of SUBPAGINAS_PL) {
    const outPath = pag.slug
      ? path.join(WEB_DIR, pag.slug, 'index.html')
      : path.join(WEB_DIR, 'index.html');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, renderPaginaPl(pag), 'utf8');
    geradas.push(path.relative(ROOT, outPath));
  }
  return geradas;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const lista = gerarPaginasWebPl();
  console.log(`OK: ${lista.length} páginas MPA geradas para Propor Lei:`);
  for (const p of lista) console.log(`  - ${p}`);
}
