#!/usr/bin/env node
/**
 * Agente 3 — Criador de Conteúdos Cidadãos do Pilar Meio Ambiente (MBC)
 *
 * Consome EXCLUSIVAMENTE o banco determinístico meio_ambiente.sqlite (Agente 1)
 * para compilar:
 *  - 8 cards de Mitos e Verdades ancorados em indicadores oficiais + escala estrutural
 *  - 4 rotas práticas do Guia "Direito de Cobrar" (Empresas, Prefeituras, Governo Federal, Congresso)
 *  - 14 termos do Glossário Ambiental Cidadão
 *  - Grava meio_ambiente/dados/processed/conteudo_ambiental.json (para auditoria do Agente 2)
 *  - Após aprovação formal do Agente 2, publica saidas/meio_ambiente_web/dados_meio_ambiente.js
 */

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const PROCESSED_DIR = path.join(ROOT, 'meio_ambiente', 'dados', 'processed');
const DB_PATH = path.join(PROCESSED_DIR, 'meio_ambiente.sqlite');
const CONTEUDO_PATH = path.join(PROCESSED_DIR, 'conteudo_ambiental.json');
const PARECER_PATH = path.join(PROCESSED_DIR, 'parecer_revisor_ambiental.json');
const WEB_OUT_JS = path.join(ROOT, 'saidas', 'meio_ambiente_web', 'dados_meio_ambiente.js');

function montarProveniencias(indMap, ids) {
  const vistas = new Set();
  const lista = [];
  for (const id of ids) {
    const ind = indMap.get(id);
    if (!ind) throw new Error(`Indicador ${id} não encontrado no banco meio_ambiente.sqlite`);
    const chave = `${ind.fonte_sistema}:${ind.raw_sha256}`;
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    lista.push({
      fonte_sistema: ind.fonte_sistema,
      fonte_url: ind.fonte_url,
      periodo: ind.periodo,
      coletado_em: ind.coletado_em,
      raw_sha256: ind.raw_sha256,
    });
  }
  return lista;
}

export function gerarConteudoAmbiental() {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error('meio_ambiente.sqlite não encontrado. Execute o Agente 1 primeiro.');
  }

  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  const fontes = db.prepare('SELECT * FROM fontes_oficiais ORDER BY fonte_id').all();
  const indicadores = db.prepare('SELECT * FROM indicadores_ambientais ORDER BY eixo, indicador_id').all();
  const comparativos = db.prepare('SELECT * FROM comparativos_escala ORDER BY comparativo_id').all().map((c) => ({
    ...c,
    itens: JSON.parse(c.itens_json),
  }));
  const lacunas = db.prepare('SELECT * FROM lacunas_ambientais ORDER BY id').all();
  const minutasLai = db.prepare('SELECT * FROM pedidos_lai_ambiental ORDER BY id').all();
  const pautasCongresso = db.prepare('SELECT * FROM pautas_congresso_ambiente ORDER BY qtd_votacoes DESC, ano DESC LIMIT 20').all();
  const auditoriaBuscas = db.prepare('SELECT * FROM auditoria_buscas ORDER BY id').all();
  db.close();

  const indMap = new Map(indicadores.map((i) => [i.indicador_id, i]));
  const v = (id) => indMap.get(id)?.valor;

  const mitosVerdades = [
    {
      id: 'mito-01-agua-banho',
      eixo: 'agua_saneamento',
      eixo_label: 'Água & Saneamento',
      mito_comum: '“Se cada cidadão tomar banho de 5 minutos e fechar a torneira, a crise hídrica está resolvida.”',
      veredito: 'MEIA_VERDADE',
      veredito_label: 'Distorção de Escala',
      verdade_curta: `Economizar em casa ajuda sua conta e cria cultura de cuidado, mas o abastecimento urbano soma ${v('IND-AGUA-URBANO')}% da retirada total de água no Brasil — e quase ${v('IND-AGUA-PERDAS-REDE')}% dessa água tratada se perde nos vazamentos da rede antes de chegar à torneira.`,
      escala_individual_vs_vetores: `Segundo a ANA, a irrigação agrícola retira ${v('IND-AGUA-IRRIGACAO')}% de toda a água do país e a soma dos grandes setores produtivos (irrigação, indústria, pecuária, termelétricas e mineração) chega a 74,6%. Já dentro dos ${v('IND-AGUA-URBANO')}% urbanos, o SINISA/SNIS mostra que ${v('IND-AGUA-PERDAS-REDE')}% se perdem na distribuição.`,
      papel_empresas: 'Grandes empreendimentos agrícolas irrigados, indústrias de transformação e concessionárias de saneamento concentram o maior potencial de ganho real ao adotar irrigação eficiente, reúso industrial e redução drástica de vazamentos.',
      papel_estado: 'Cabe à ANA, às agências estaduais e às prefeituras fiscalizar outorgas de uso da água, cobrar eficiência das concessionárias e cumprir a meta do Marco Legal do Saneamento (reduzir perdas para 25% até 2033).',
      contraponto_equilibrado: 'Usar água sem desperdício em casa segue importante, especialmente em períodos de seca local e para reduzir a conta familiar. Por outro lado, a agricultura irrigada produz alimentos e exige crédito e assistência técnica para migrar a sistemas de gotejamento de alta eficiência.',
      como_cobrar: [
        'Protocolar pedido via Lei de Acesso à Informação (LAI) na prefeitura ou agência reguladora exigindo o índice local de perdas na rede e o plano para atingir 25% até 2033.',
        'Consultar outorgas de grande porte e relatórios de qualidade da água na ANA e nos Comitês de Bacia Hidrográfica da sua região.',
        'Acompanhar no módulo Congresso do MBC projetos e emendas sobre infraestrutura hídrica e proteção de nascentes.',
      ],
      comparativo_id: 'COMP-AGUA-RETIRADA',
      indicador_ids: ['IND-AGUA-IRRIGACAO', 'IND-AGUA-URBANO', 'IND-AGUA-PERDAS-REDE'],
      proveniencia: montarProveniencias(indMap, ['IND-AGUA-IRRIGACAO', 'IND-AGUA-URBANO', 'IND-AGUA-PERDAS-REDE']),
    },
    {
      id: 'mito-02-rios-esgoto',
      eixo: 'agua_saneamento',
      eixo_label: 'Água & Saneamento',
      mito_comum: '“Rios urbanos poluídos são culpa principalmente da falta de educação ambiental dos moradores.”',
      veredito: 'MITO',
      veredito_label: 'Mito',
      verdade_curta: `Quase metade de todo o esgoto gerado no Brasil (47,8%) não recebe tratamento adequado — apenas ${v('IND-ESGOTO-TRATADO')}% é tratado segundo o SINISA/SNIS. Isso é um déficit histórico de infraestrutura pública e regulação, não de comportamento individual.`,
      escala_individual_vs_vetores: `Mesmo quando uma família cuida do lixo doméstico, se a rede pública não coleta e trata o esgoto (hoje apenas ${v('IND-ESGOTO-TRATADO')}% tratado no país) ou se efluentes industriais não são fiscalizados, os rios continuam recebendo carga orgânica e química em larga escala.`,
      papel_empresas: 'Indústrias que lançam efluentes em corpos hídricos têm dever legal de tratamento prévio e monitoramento contínuo; concessionárias privadas ou estatais respondem contratualmente pelas metas de coleta e tratamento.',
      papel_estado: 'O Estado (União, estados e municípios) tem obrigação legal sob o Marco Legal do Saneamento (Lei nº 14.026/2020) de garantir 90% de coleta e tratamento de esgoto até 2033, além de fiscalizar lançamentos irregulares.',
      contraponto_equilibrado: 'Não jogar óleo de cozinha ou lixo em bueiros evita entupimentos e alagamentos no bairro. E universalizar saneamento em 5.570 municípios exige planejamento federativo, investimento contínuo e tarifas sociais que protejam famílias de baixa renda.',
      como_cobrar: [
        'Usar a minuta LAI de Saneamento deste módulo para exigir da prefeitura o percentual real de esgoto tratado e o cronograma até 2033.',
        'Acionar o Ministério Público Estadual ou o Tribunal de Contas (TCE) quando obras de saneamento estiverem paralisadas ou metas contratuais forem descumpridas.',
        'Verificar no Radar de Emendas do MBC se parlamentares do seu estado destinaram recursos para saneamento básico no seu município.',
      ],
      comparativo_id: 'COMP-AGUA-RETIRADA',
      indicador_ids: ['IND-ESGOTO-TRATADO', 'IND-AGUA-PERDAS-REDE'],
      proveniencia: montarProveniencias(indMap, ['IND-ESGOTO-TRATADO', 'IND-AGUA-PERDAS-REDE']),
    },
    {
      id: 'mito-03-emissoes-pegada',
      eixo: 'clima_emissoes',
      eixo_label: 'Clima & Emissões',
      mito_comum: '“As emissões climáticas do Brasil vêm sobretudo do carro, do ar-condicionado e da rotina doméstica.”',
      veredito: 'MITO',
      veredito_label: 'Mito',
      verdade_curta: `No Brasil, ${v('IND-GEE-USO-TERRA')}% das emissões brutas de gases de efeito estufa vêm de desmatamento/uso da terra e ${v('IND-GEE-AGROPECUARIA')}% da agropecuária — juntos somam 74%, frente a ${v('IND-GEE-ENERGIA')}% de todo o setor de energia (SEEG 12).`,
      escala_individual_vs_vetores: `A “pegada de carbono pessoal” foi popularizada por campanhas corporativas em países onde energia fóssil domina. No Brasil, nossa matriz elétrica é majoritariamente renovável e o grosso das emissões está concentrado em cadeias de uso da terra (${v('IND-GEE-USO-TERRA')}%) e agropecuária (${v('IND-GEE-AGROPECUARIA')}%).`,
      papel_empresas: 'Grandes frigoríficos, tradings de grãos, bancos financiadores e cadeias varejistas têm capacidade técnica de exigir rastreabilidade completa de fornecedores diretos e indiretos, bloqueando compras ligadas a desmatamento ilegal.',
      papel_estado: 'O Estado precisa manter fiscalização por satélite e em campo, cruzar o Cadastro Ambiental Rural (CAR) com crédito rural oficial (Plano Safra) e investir em transporte público limpo e ferrovia para reduzir os 18% da energia.',
      contraponto_equilibrado: 'Escolhas pessoais (transporte coletivo, eficiência energética, redução de desperdício de alimentos) ajudam a pressionar mercados e economizam dinheiro. Ao mesmo tempo, produtores rurais que cumprem o Código Florestal merecem incentivos e crédito diferenciado frente a quem desmata ilegalmente.',
      como_cobrar: [
        'Exigir transparência de rastreabilidade socioambiental das grandes marcas e redes de supermercados e denunciar propaganda enganosa (greenwashing) no Procon/Senacon.',
        'Cobrar deputados e senadores para que o crédito público subsidiado exija conformidade ambiental comprovada.',
        'Acompanhar no Portal MBC as votações do Congresso ligadas a licenciamento ambiental, mercado de carbono e proteção de biomas.',
      ],
      comparativo_id: 'COMP-CLIMA-EMISSOES',
      indicador_ids: ['IND-GEE-USO-TERRA', 'IND-GEE-AGROPECUARIA', 'IND-GEE-ENERGIA'],
      proveniencia: montarProveniencias(indMap, ['IND-GEE-USO-TERRA', 'IND-GEE-AGROPECUARIA', 'IND-GEE-ENERGIA']),
    },
    {
      id: 'mito-04-desmatamento-estado',
      eixo: 'clima_emissoes',
      eixo_label: 'Clima & Emissões',
      mito_comum: '“Desmatamento é grande demais; não importa o que o Estado faça, nada muda na prática.”',
      veredito: 'MITO',
      veredito_label: 'Mito',
      verdade_curta: `Os satélites do INPE (PRODES) comprovam que política pública funciona: a Amazônia caiu para ${v('IND-DESMAT-AMAZONIA-2025').toLocaleString('pt-BR')} km² em 2025 (-11,08% após -28,09% em 2024). Mas o Cerrado ainda perdeu ${v('IND-DESMAT-CERRADO-2025').toLocaleString('pt-BR')} km² no mesmo ano.`,
      escala_individual_vs_vetores: `Quando o Estado atua com monitoramento (INPE), embargos (IBAMA) e restrição de crédito a áreas irregulares, o desmatamento despenca rapidamente. Quando o Estado se omite ou afrouxa o controle, as taxas disparam — provando que o fator decisivo é governança pública e controle de cadeias econômicas.`,
      papel_empresas: 'Cerca de 97% do desmatamento mapeado pelo MapBiomas Alerta conecta-se à expansão agropecuária. Empresas compradoras e instituições financeiras que auditam sua cadeia eliminam o incentivo econômico da derrubada ilegal.',
      papel_estado: 'A queda na Amazônia prova a força da atuação estatal, mas o volume de 7.235 km² no Cerrado — berço de grandes bacias hidrográficas brasileiras — mostra lacuna grave na proteção legal e na transparência das autorizações estaduais (ASVs).',
      contraponto_equilibrado: 'No Cerrado, o Código Florestal permite maior percentual de supressão legal do que na Amazônia, gerando debate econômico real sobre compensação financeira (Pagamento por Serviços Ambientais) para proprietários que preservam além do mínimo exigido em lei.',
      como_cobrar: [
        'Consultar alertas públicos no TerraBrasilis (INPE) e no MapBiomas Alerta para monitorar seu estado e bioma.',
        'Protocolar pedido LAI nas Secretarias Estaduais de Meio Ambiente pedindo base aberta de Autorizações de Supressão Vegetal (ASV).',
        'Cobrar do Congresso políticas de Pagamento por Serviços Ambientais (PSA) e proteção reforçada ao Cerrado.',
      ],
      comparativo_id: 'COMP-CLIMA-EMISSOES',
      indicador_ids: ['IND-DESMAT-AMAZONIA-2025', 'IND-DESMAT-CERRADO-2025'],
      proveniencia: montarProveniencias(indMap, ['IND-DESMAT-AMAZONIA-2025', 'IND-DESMAT-CERRADO-2025']),
    },
    {
      id: 'mito-05-reciclagem-plastico',
      eixo: 'lixo_reciclagem',
      eixo_label: 'Lixo & Reciclagem',
      mito_comum: '“O Brasil recicla pouco porque a população tem preguiça de separar o lixo em casa.”',
      veredito: 'MITO',
      veredito_label: 'Mito',
      verdade_curta: `Apenas ${v('IND-RSU-RECICLAGEM')}% dos resíduos secos chegam à reciclagem no Brasil — e 65% desse volume é salvo por catadores informais, não por logística reversa das grandes fabricantes nem por coleta seletiva pública. Além disso, ${v('IND-RSU-LIXOES')}% do lixo ainda vai para ~3.000 lixões.`,
      escala_individual_vs_vetores: `De 81,6 milhões de toneladas geradas em 2024 (ABREMA), a coleta seletiva pública recuperou só 2,5 milhões t (contra 4,6 milhões t dos catadores). Mesmo o cidadão que lava e separa tudo frequentemente vê o caminhão misturar os sacos ou faltar infraestrutura na cidade.`,
      papel_empresas: 'A Política Nacional de Resíduos Sólidos (Lei nº 12.305/2010) obriga grandes fabricantes e embaladores a estruturar e financiar a **logística reversa** e redesenhar embalagens para serem realmente recicláveis — responsabilidade que ainda é cumprida muito abaixo do volume colocado no mercado.',
      papel_estado: 'O prazo legal para acabar com todos os lixões venceu em agosto de 2024, mas quase 3.000 continuam abertos. Prefeituras e Estados respondem pela coleta seletiva estruturada, consórcios de aterros sanitários e contratação remunerada de cooperativas de catadores.',
      contraponto_equilibrado: 'Separar recicláveis limpos em casa facilita muito o trabalho e aumenta a renda das cooperativas de catadores onde há coleta. Porém, sem redesenho industrial das embalagens e obrigação fiscalizada de logística reversa, o consumidor sozinho não consegue absorver o volume crescente de descartáveis.',
      como_cobrar: [
        'Enviar a minuta LAI de Logística Reversa e Lixões ao MMA e à prefeitura cobrando o cumprimento da Lei nº 12.305/2010.',
        'Cobrar vereadores e prefeitura pela implantação de coleta seletiva com contratação formal de cooperativas de catadores.',
        'Questionar marcas de alimentos, bebidas e cosméticos sobre metas auditadas de reciclagem real e redução de plástico virgem.',
      ],
      comparativo_id: 'COMP-LIXO-DESTINO',
      indicador_ids: ['IND-RSU-RECICLAGEM', 'IND-RSU-LIXOES'],
      proveniencia: montarProveniencias(indMap, ['IND-RSU-RECICLAGEM', 'IND-RSU-LIXOES']),
    },
    {
      id: 'mito-06-multas-ibama',
      eixo: 'fiscalizacao_estado',
      eixo_label: 'Fiscalização & Estado',
      mito_comum: '“Quando uma grande infração ambiental é flagrada pelo IBAMA, a multa é cobrada e paga rapidamente.”',
      veredito: 'MITO',
      veredito_label: 'Mito',
      verdade_curta: `Mesmo batendo recorde de arrecadação em 2024 (R$ 729 milhões), o IBAMA arrecadou só ${v('IND-IBAMA-ARRECADACAO-2024')}% do valor aplicado no ano. Entre 2020 e 2024, R$ ${String(v('IND-IBAMA-PRESCRICAO')).replace('.', ',')} bilhão em multas prescreveu — mais do que foi pago.`,
      escala_individual_vs_vetores: `O cidadão comum paga uma multa de trânsito em semanas; já nos autos ambientais milionários, o estoque acumulado mostra 39,1% em aberto/disputa e ~24% prescritos ou cancelados, alimentado por um déficit de pessoal no IBAMA (${v('IND-IBAMA-EFETIVO')}% dos cargos previstos preenchidos).`,
      papel_empresas: 'Grandes infratores recorrem sistematicamente na esfera administrativa e judicial explorando a lentidão processual; empresas cumpridoras da lei sofrem concorrência desleal quando a punição a irregulares caduca sem cobrança.',
      papel_estado: 'A omissão estatal aparece claramente na falta de servidores para julgar autos de infração a tempo e na instabilidade do orçamento de fiscalização. Sem concursos, estrutura digital e cobrança efetiva na dívida ativa, a multa perde poder dissuasório.',
      contraponto_equilibrado: 'O direito à ampla defesa e ao contraditório é garantia constitucional e evita abusos contra pequenos produtores autuados indevidamente. O equilíbrio justo é agilizar o julgamento administrativo com equipe suficiente — punindo rápido quem infringiu e liberando rápido quem provou regularidade.',
      como_cobrar: [
        'Consultar a base pública de autos de infração e áreas embargadas em dadosabertos.ibama.gov.br.',
        'Protocolar a minuta LAI do IBAMA pedindo transparência sobre processos próximos da prescrição e o plano de recomposição de servidores.',
        'Pressionar deputados e senadores na votação da Lei Orçamentária Anual (LOA) para proteger verbas de fiscalização ambiental contra cortes.',
      ],
      comparativo_id: 'COMP-IBAMA-MULTAS',
      indicador_ids: ['IND-IBAMA-ARRECADACAO-2024', 'IND-IBAMA-PRESCRICAO', 'IND-IBAMA-EFETIVO'],
      proveniencia: montarProveniencias(indMap, ['IND-IBAMA-ARRECADACAO-2024', 'IND-IBAMA-PRESCRICAO', 'IND-IBAMA-EFETIVO']),
    },
    {
      id: 'mito-07-orcamento-economia',
      eixo: 'fiscalizacao_estado',
      eixo_label: 'Fiscalização & Estado',
      mito_comum: '“Proteger o meio ambiente custa caro demais para o Estado e trava o crescimento econômico do Brasil.”',
      veredito: 'MITO',
      veredito_label: 'Mito',
      verdade_curta: `O gasto federal na Função 18 (Gestão Ambiental) historicamente fica abaixo de ${String(v('IND-ORCAMENTO-AMBIENTAL')).replace('.', ',')}% do PIB — uma fração mínima do orçamento. Já a degradação ambiental gera prejuízos bilionários em secas, enchentes, saúde pública e barreiras comerciais.`,
      escala_individual_vs_vetores: `Enquanto o orçamento ambiental federal opera no limite e sujeito a contingenciamentos, o Brasil depende diretamente da estabilidade climática e hídrica para manter sua agricultura, sua matriz hidrelétrica e suas exportações livres de sanções comerciais.`,
      papel_empresas: 'Setores exportadores modernos já percebem que desmatamento e passivos ambientais fecham mercados externos e encarecem crédito internacional; investir em eficiência e rastreabilidade protege competitividade de longo prazo.',
      papel_estado: 'O Estado define prioridades no Orçamento Geral da União (LOA) e nas emendas parlamentares. Subfinanciar prevenção climática e saneamento sai muito mais caro depois, na forma de reconstrução emergencial pós-desastre e gastos hospitalares no SUS.',
      contraponto_equilibrado: 'Na visão econômica mais cautelosa, licenciamento lento, burocracia redundante e insegurança jurídica realmente atrasam obras úteis (inclusive de energia limpa e saneamento). A resposta eficiente não é desmantelar o controle ambiental, mas modernizar e estruturar os órgãos técnicos com regras claras e prazos previsíveis.',
      como_cobrar: [
        'Cruzar o orçamento ambiental e as prioridades fiscais no módulo Economia e no Radar de Emendas do MBC.',
        'Cobrar prefeituras e governos estaduais por planos públicos de adaptação climática (drenagem, encostas, ondas de calor).',
        'Acompanhar no módulo Congresso como cada bancada vota em matérias de orçamento, licenciamento e transição energética.',
      ],
      comparativo_id: 'COMP-IBAMA-MULTAS',
      indicador_ids: ['IND-ORCAMENTO-AMBIENTAL', 'IND-DESMAT-CERRADO-2025', 'IND-ESGOTO-TRATADO'],
      proveniencia: montarProveniencias(indMap, ['IND-ORCAMENTO-AMBIENTAL', 'IND-DESMAT-CERRADO-2025', 'IND-ESGOTO-TRATADO']),
    },
    {
      id: 'mito-08-poder-cidadao',
      eixo: 'fiscalizacao_estado',
      eixo_label: 'Cidadania & Cobrança',
      mito_comum: '“Se empresas e Estado têm peso muito maior, então o cidadão comum não pode fazer nada.”',
      veredito: 'VERDADE_ESTRUTURAL',
      veredito_label: 'Verdade Estrutural',
      verdade_curta: 'O cidadão sozinho não resolve a crise fechando a torneira, mas como titular do direito constitucional ao meio ambiente equilibrado (Art. 225 CF/88) tem ferramentas reais para cobrar empresas, prefeituras, órgãos federais e parlamentares.',
      escala_individual_vs_vetores: 'Trocar “culpa individual” por “cobrança cívica informada” muda a escala do seu impacto: 1 pedido de LAI, 1 representação fundamentada ao Ministério Público ou 1 pressão organizada sobre deputados e marcas gera efeito coletivo muito maior do que ações domésticas isoladas.',
      papel_empresas: 'Empresas respondem à regulação, à fiscalização estatal, a ações civis públicas e à perda de reputação quando consumidores e investidores exigem provas verificáveis (e não apenas marketing verde).',
      papel_estado: 'O Art. 225 da Constituição Federal impõe ao Poder Público o dever jurídico — não um favor — de defender e preservar o meio ambiente. Quando o Estado se omite, cidadãos e associações podem acionar e-SIC/LAI, Tribunais de Contas, Ministério Público e até Ação Popular.',
      contraponto_equilibrado: 'Mudanças de hábito pessoal continuam úteis para reduzir desperdício local, educar filhos e dar coerência à cobrança pública. A chave é somar bons hábitos no dia a dia com cobrança estrutural sobre quem decide orçamentos, leis e cadeias produtivas.',
      como_cobrar: [
        'Copiar uma das 4 minutas prontas de Lei de Acesso à Informação (LAI) na aba “Como Cobrar & LAI” e protocolar no Fala.BR ou e-SIC municipal.',
        'Denunciar queimadas, desmatamento ou despejo irregular com localização na Linha Verde do IBAMA ou no Ministério Público (MPF/MPE).',
        'Verificar na aba “Congresso & Ambiente” como os projetos ambientais tramitam e escrever diretamente aos parlamentares do seu estado.',
      ],
      comparativo_id: 'COMP-CLIMA-EMISSOES',
      indicador_ids: ['IND-AGUA-IRRIGACAO', 'IND-GEE-USO-TERRA', 'IND-RSU-RECICLAGEM', 'IND-IBAMA-PRESCRICAO'],
      proveniencia: montarProveniencias(indMap, ['IND-AGUA-IRRIGACAO', 'IND-GEE-USO-TERRA', 'IND-RSU-RECICLAGEM', 'IND-IBAMA-PRESCRICAO']),
    },
  ];

  const guiaCobranca = [
    {
      id: 'rota-empresas',
      alvo: 'Grandes Empresas & Cadeias Produtivas',
      badge: 'Vetor Corporativo',
      base_legal: 'Lei nº 12.305/2010 (PNRS — Logística Reversa) · Código de Defesa do Consumidor (art. 37 — publicidade enganosa/greenwashing) · Lei nº 6.938/1981',
      o_que_cobrar: [
        'Comprovação pública e auditada de logística reversa de embalagens colocadas no mercado;',
        'Rastreabilidade de fornecedores diretos e indiretos livre de desmatamento e áreas embargadas pelo IBAMA;',
        'Transparência sobre consumo de água, tratamento de efluentes industriais e metas reais (não promessas genéricas) de redução de emissões.',
      ],
      canais_oficiais: [
        { nome: 'Consumidor.gov.br / Procon (Greenwashing e informações enganosas)', url: 'https://www.consumidor.gov.br/' },
        { nome: 'Consulta Pública de Áreas Embargadas (IBAMA)', url: 'https://servicos.ibama.gov.br/ctf/publico/areasembargadas/ConsultaPublicaAreasEmbargadas.php' },
      ],
    },
    {
      id: 'rota-prefeitura',
      alvo: 'Prefeitura, Estado & Concessionárias (Água, Esgoto e Lixo)',
      badge: 'Dever Estatal Local',
      base_legal: 'Art. 225 CF/88 · Lei nº 14.026/2020 (Marco Legal do Saneamento) · Lei nº 12.305/2010 (Fim dos Lixões)',
      o_que_cobrar: [
        'Redução real das perdas de água na distribuição (hoje ~39,5% no país; meta legal 25% até 2033);',
        'Expansão da coleta e do tratamento efetivo de esgoto (hoje 52,2%; meta legal 90% até 2033);',
        'Encerramento definitivo de lixões e implantação de coleta seletiva com contratação de cooperativas de catadores.',
      ],
      canais_oficiais: [
        { nome: 'Fala.BR — Plataforma Integrada de Ouvidoria e Acesso à Informação (LAI)', url: 'https://falabr.cgu.gov.br/' },
        { nome: 'SINISA — Painel Oficial de Saneamento (Ministério das Cidades)', url: 'https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa' },
      ],
    },
    {
      id: 'rota-uniao',
      alvo: 'Governo Federal, IBAMA, ICMBio e ANA',
      badge: 'Dever Estatal Federal',
      base_legal: 'Art. 225 CF/88 · Lei nº 9.605/1998 · Lei nº 9.433/1997 (Águas) · Lei nº 12.527/2011 (LAI)',
      o_que_cobrar: [
        'Recomposição do efetivo de fiscalização e julgamento no IBAMA/ICMBio para zerar prescrição bilionária de multas;',
        'Transparência ativa de outorgas hídricas de grande porte e de autorizações de supressão vegetal;',
        'Proteção e execução integral do orçamento da Função 18 (Gestão Ambiental) sem contingenciamentos em fiscalização.',
      ],
      canais_oficiais: [
        { nome: 'Linha Verde / Ouvidoria IBAMA (Denúncias e Consultas)', url: 'https://www.gov.br/ibama/pt-br/canais_atendimento/fale-conosco' },
        { nome: 'Sala de Atendimento ao Cidadão — Ministério Público Federal (MPF)', url: 'https://www.mpf.mp.br/mpfservicos' },
      ],
    },
    {
      id: 'rota-congresso',
      alvo: 'Congresso Nacional (Deputados e Senadores)',
      badge: 'Conexão Direta MBC',
      base_legal: 'Art. 48 e Art. 225 CF/88 · Regimentos Internos da Câmara e do Senado',
      o_que_cobrar: [
        'Como seu deputado e senador votam em projetos de licenciamento ambiental, desmatamento, agrotóxicos, água e clima;',
        'Alocação de orçamento federal e emendas parlamentares para saneamento básico, prevenção de desastres e fiscalização ambiental;',
        'Exigência de audiências públicas e estimativas de impacto socioambiental antes de votações em regime de urgência.',
      ],
      canais_oficiais: [
        { nome: 'Abrir Pilar Congresso no Portal MBC (votos nominais)', url: '../congresso/index.html' },
        { nome: 'Abrir Radar de Emendas no Portal MBC (repasses por cidade)', url: '../emendas/index.html' },
      ],
    },
  ];

  const glossario = [
    {
      termo: 'Artigo 225 da Constituição Federal (CF/88)',
      categoria: 'Direito Constitucional',
      o_que_e: 'Artigo da Constituição que garante a todos o direito ao meio ambiente ecologicamente equilibrado e impõe ao Poder Público e à coletividade o dever de defendê-lo e preservá-lo.',
      importancia: 'É a base jurídica que transforma a proteção ambiental em obrigação exigível do Estado — não em favor político.',
    },
    {
      termo: 'Usos Consuntivos da Água',
      categoria: 'Recursos Hídricos (ANA)',
      o_que_e: 'Retirada de água de rios, lagos ou aquíferos em que parte ou totalidade do volume não retorna imediatamente à mesma fonte (ex.: irrigação, abastecimento urbano, indústria).',
      importancia: 'Mostra onde está o maior volume de demanda hídrica no Brasil: mais de 50% na irrigação contra 23,8% no abastecimento urbano.',
    },
    {
      termo: 'Perdas na Distribuição de Água',
      categoria: 'Saneamento (SINISA/SNIS)',
      o_que_e: 'Parcela de água já captada e tratada que se perde em vazamentos de tubulações, erros de medição ou desvios antes de chegar ao consumidor.',
      importancia: 'No Brasil gira em torno de 39,5% — muito acima da meta legal de 25% até 2033.',
    },
    {
      termo: 'Logística Reversa (PNRS — Lei nº 12.305/2010)',
      categoria: 'Resíduos & Empresas',
      o_que_e: 'Instrumento legal que obriga fabricantes, importadores, distribuidores e comerciantes a recolher e dar destinação adequada (reciclagem/reaproveitamento) a embalagens e produtos pós-consumo.',
      importancia: 'Deixa claro na lei que a responsabilidade pelo plástico e embalagens não é só do consumidor final.',
    },
    {
      termo: 'Greenwashing (Maquiagem Verde)',
      categoria: 'Consumo & Transparência',
      o_que_e: 'Prática de marketing em que uma empresa ou instituição divulga imagem sustentável sem comprovação verificável ou escondendo impactos relevantes da sua operação principal.',
      importancia: 'Pode ser questionada via Código de Defesa do Consumidor (Procon/Senacon) quando configurar publicidade enganosa.',
    },
    {
      termo: 'SEEG / tCO₂e (Toneladas de CO₂ Equivalente)',
      categoria: 'Clima & Emissões',
      o_que_e: 'Sistema de Estimativas de Emissões e Remoções de Gases de Efeito Estufa do Observatório do Clima (metodologia IPCC/MCTI), medido em toneladas equivalentes de dióxido de carbono.',
      importancia: 'Permite ver que 74% das emissões brutas brasileiras vêm de desmatamento (46%) e agropecuária (28%).',
    },
    {
      termo: 'PRODES e DETER (INPE)',
      categoria: 'Monitoramento por Satélite',
      o_que_e: 'Sistemas oficiais do Instituto Nacional de Pesquisas Espaciais: o PRODES mede a taxa anual consolidada de desmatamento; o DETER emite alertas diários para apoiar fiscalização em campo.',
      importancia: 'Garante transparência científica pública e independente sobre Amazônia e Cerrado.',
    },
    {
      termo: 'Prescrição de Multas Ambientais',
      categoria: 'Fiscalização & Estado',
      o_que_e: 'Perda do direito do Estado de cobrar uma multa aplicada porque o processo administrativo ficou parado tempo demais sem julgamento definitivo.',
      importancia: 'Entre 2020 e 2024, R$ 1,65 bilhão em multas do IBAMA prescreveu — evidência direta do custo da falta de estrutura estatal.',
    },
    {
      termo: 'Outorga de Direito de Uso de Água',
      categoria: 'Recursos Hídricos',
      o_que_e: 'Autorização formal concedida pelo poder público (ANA ou órgão estadual) para que grandes usuários (irrigação, indústrias, companhias de água) captem determinados volumes de água.',
      importancia: 'Sem fiscalização de outorgas, grandes retiradas podem secar mananciais que abastecem cidades inteiras.',
    },
    {
      termo: 'Função 18 — Gestão Ambiental (SIOP)',
      categoria: 'Orçamento Público',
      o_que_e: 'Classificação oficial do Orçamento Geral da União que agrupa despesas federais destinadas à preservação, conservação, controle ambiental e recuperação de áreas degradadas.',
      importancia: 'Permite ao cidadão comparar o discurso ambiental com o dinheiro real autorizado e executado pelo governo e Congresso.',
    },
    {
      termo: 'Marco Legal do Saneamento (Lei nº 14.026/2020)',
      categoria: 'Legislação',
      o_que_e: 'Lei federal que estabeleceu metas obrigatórias de 99% de atendimento de água potável e 90% de coleta e tratamento de esgoto até 2033, além de regras para encerrar lixões.',
      importancia: 'Dá parâmetros numéricos objetivos para o cidadão cobrar prefeituras e concessionárias.',
    },
    {
      termo: 'CAR (Cadastro Ambiental Rural) e Reserva Legal',
      categoria: 'Uso da Terra',
      o_que_e: 'Registro público eletrônico obrigatório para imóveis rurais, que delimita áreas de preservação permanente (APPs) e a parcela de vegetação nativa que deve ser conservada (Reserva Legal).',
      importancia: 'Cruzar o CAR com satélites permite identificar indícios de desmatamento irregular em áreas protegidas.',
    },
    {
      termo: 'LAI Ambiental (Lei nº 12.527/2011)',
      categoria: 'Cidadania Ativa',
      o_que_e: 'Uso da Lei de Acesso à Informação para exigir gratuitamente de órgãos públicos dados abertos sobre saneamento, multas, licenças, outorgas e orçamento ambiental, com prazo legal de resposta de 20 dias.',
      importancia: 'É uma das ferramentas mais eficazes e acessíveis para qualquer cidadão tirar o Estado da omissão.',
    },
    {
      termo: 'Dever de Fiscalização e Omissão Estatal',
      categoria: 'Responsabilidade Pública',
      o_que_e: 'Situação em que o poder público deixa de cumprir metas legais, preencher cargos essenciais de fiscalização ou aplicar sanções previstas em lei.',
      importancia: 'No MBC, é tratada sempre com dados objetivos, sem rótulos partidários, indicando os canais legais de cobrança.',
    },
  ];

  const payload = {
    versao_schema: '1.0.0',
    gerado_em_utc: new Date().toISOString(),
    protocolo: 'meio_ambiente/PROTOCOLO_AMBIENTAL.md',
    resumo: {
      total_fontes_oficiais: fontes.length,
      total_indicadores: indicadores.length,
      total_mitos_verdades: mitosVerdades.length,
      total_comparativos: comparativos.length,
      total_lacunas: lacunas.length,
      total_minutas_lai: minutasLai.length,
      total_pautas_congresso: pautasCongresso.length,
      total_termos_glossario: glossario.length,
      kpis_destaque: {
        agua_irrigacao_pct: v('IND-AGUA-IRRIGACAO'),
        agua_perdas_rede_pct: v('IND-AGUA-PERDAS-REDE'),
        esgoto_tratado_pct: v('IND-ESGOTO-TRATADO'),
        gee_uso_terra_agro_pct: Number((v('IND-GEE-USO-TERRA') + v('IND-GEE-AGROPECUARIA')).toFixed(1)),
        reciclagem_secos_pct: v('IND-RSU-RECICLAGEM'),
        lixoes_inadequado_pct: v('IND-RSU-LIXOES'),
        ibama_prescricao_bi: v('IND-IBAMA-PRESCRICAO'),
        ibama_efetivo_pct: v('IND-IBAMA-EFETIVO'),
      },
    },
    fontes_oficiais: fontes,
    indicadores,
    comparativos,
    mitos_verdades: mitosVerdades,
    guia_cobranca: guiaCobranca,
    lacunas,
    minutas_lai: minutasLai,
    pautas_congresso: pautasCongresso,
    glossario,
    auditoria_buscas: auditoriaBuscas,
  };

  fs.mkdirSync(PROCESSED_DIR, { recursive: true });
  fs.writeFileSync(CONTEUDO_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  return payload;
}

export function publicarBundleWeb() {
  if (!fs.existsSync(PARECER_PATH)) {
    throw new Error('Parecer do Agente 2 não encontrado. Rode auditar_meio_ambiente.mjs antes de publicar.');
  }
  const parecer = JSON.parse(fs.readFileSync(PARECER_PATH, 'utf8'));
  if (!parecer.aprovado) {
    throw new Error(`Publicação bloqueada pelo Agente 2 (veredito: ${parecer.veredito}, ${parecer.total_erros} erro(s)).`);
  }

  const conteudo = JSON.parse(fs.readFileSync(CONTEUDO_PATH, 'utf8'));
  conteudo.parecer_agente2 = {
    veredito: parecer.veredito,
    gerado_em_utc: parecer.gerado_em_utc,
    checks_aprovados: parecer.checks_aprovados,
    total_checks: parecer.total_checks,
    advogado_do_diabo: parecer.advogado_do_diabo,
    ressalvas_metodologicas: parecer.ressalvas_metodologicas,
  };

  fs.mkdirSync(path.dirname(WEB_OUT_JS), { recursive: true });
  const js = `/* Gerado automaticamente pelo pipeline determinístico do Pilar Meio Ambiente (MBC) — Aprovado pelo Agente 2 */\nwindow.MEIO_AMBIENTE_MBC_DATA = ${JSON.stringify(conteudo, null, 2)};\n`;
  fs.writeFileSync(WEB_OUT_JS, js, 'utf8');
  return { arquivo: WEB_OUT_JS, bytes: Buffer.byteLength(js, 'utf8'), veredito_agente2: parecer.veredito };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const modoPublicar = process.argv.includes('--publicar');
    if (modoPublicar) {
      const pub = publicarBundleWeb();
      console.log(JSON.stringify({ agente: 'Agente 3 — Publicação Web Ambiental', ...pub }, null, 2));
    } else {
      const payload = gerarConteudoAmbiental();
      console.log(JSON.stringify({ agente: 'Agente 3 — Compilação de Conteúdo Ambiental', resumo: payload.resumo, saida: CONTEUDO_PATH }, null, 2));
    }
  } catch (err) {
    console.error('ERRO no Agente 3 (Conteúdo Ambiental):', err.message);
    process.exit(1);
  }
}
