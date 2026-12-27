-- Schema Unificado do Pilar 3: Dia Legislativo Federal (Congresso Nacional)
-- Compatível com SQLite (node:sqlite) com proveniência obrigatória em toda tabela.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS parlamentares_leg (
    parlamentar_id TEXT PRIMARY KEY,           -- Chave canônica: camara:<id> ou senado:<codigo>
    casa TEXT NOT NULL CHECK (casa IN ('camara', 'senado')),
    id_externo TEXT NOT NULL,
    nome TEXT NOT NULL,
    nome_civil TEXT,
    cargo TEXT NOT NULL,
    partido TEXT,
    uf TEXT CHECK (uf IS NULL OR length(uf) = 2),
    legislatura TEXT,
    email_oficial TEXT,
    url_perfil TEXT,
    url_foto TEXT,
    em_exercicio INTEGER NOT NULL DEFAULT 1 CHECK (em_exercicio IN (0, 1)),
    emendas_parlamentar_id TEXT,               -- Ponte determinística para radar_emendas.sqlite
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessoes_plenarias (
    id TEXT PRIMARY KEY,                       -- camara_ev:<id> ou senado_ses:<id>
    casa TEXT NOT NULL CHECK (casa IN ('camara', 'senado', 'congresso')),
    data_inicio TEXT NOT NULL,
    data_fim TEXT,
    tipo_evento TEXT NOT NULL,
    situacao TEXT,
    orgao TEXT,
    descricao TEXT,
    url_oficial TEXT,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS proposicoes (
    proposicao_id TEXT PRIMARY KEY,            -- camara_prop:<id> ou senado_mat:<codigo>
    casa TEXT NOT NULL CHECK (casa IN ('camara', 'senado', 'congresso')),
    id_externo TEXT NOT NULL,
    sigla_tipo TEXT NOT NULL,
    numero TEXT NOT NULL,
    ano INTEGER NOT NULL,
    identificacao TEXT NOT NULL,               -- Ex.: PL 1234/2025, PEC 45/2024
    ementa TEXT NOT NULL,
    ementa_detalhada TEXT,
    situacao TEXT,
    temas_json TEXT DEFAULT '[]',
    regime_tramitacao TEXT,
    url_inteiro_teor TEXT,
    url_oficial TEXT,
    tem_tema_fiscal INTEGER NOT NULL DEFAULT 0 CHECK (tem_tema_fiscal IN (0, 1)),
    tem_estimativa_impacto INTEGER NOT NULL DEFAULT 0 CHECK (tem_estimativa_impacto IN (0, 1)),
    tem_parecer_publico INTEGER NOT NULL DEFAULT 0 CHECK (tem_parecer_publico IN (0, 1)),
    links_economia_json TEXT DEFAULT '[]',
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pauta_itens (
    id TEXT PRIMARY KEY,
    sessao_id TEXT NOT NULL REFERENCES sessoes_plenarias(id),
    proposicao_id TEXT REFERENCES proposicoes(proposicao_id),
    ordem INTEGER,
    titulo_item TEXT NOT NULL,
    regime TEXT,
    situacao_item TEXT,
    relator_nome TEXT,
    relator_parlamentar_id TEXT REFERENCES parlamentares_leg(parlamentar_id),
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS votacoes (
    votacao_id TEXT PRIMARY KEY,               -- camara_vot:<id> ou senado_vot:<codigo>
    casa TEXT NOT NULL CHECK (casa IN ('camara', 'senado', 'congresso')),
    id_externo TEXT NOT NULL,
    data_hora TEXT NOT NULL,
    data_dia TEXT NOT NULL,
    proposicao_id TEXT REFERENCES proposicoes(proposicao_id),
    sigla_orgao TEXT,
    descricao_oficial TEXT NOT NULL,
    aprovacao INTEGER CHECK (aprovacao IS NULL OR aprovacao IN (0, 1)),
    resultado_texto TEXT,
    tipo_votacao TEXT NOT NULL CHECK (tipo_votacao IN ('nominal', 'simbolica', 'secreta')),
    eh_votacao_principal INTEGER NOT NULL DEFAULT 1 CHECK (eh_votacao_principal IN (0, 1)),
    categoria_votacao TEXT NOT NULL DEFAULT 'merito', -- merito, urgencia, destaque, requerimento, redacao_final
    placar_sim INTEGER NOT NULL DEFAULT 0 CHECK (placar_sim >= 0),
    placar_nao INTEGER NOT NULL DEFAULT 0 CHECK (placar_nao >= 0),
    placar_abstencao INTEGER NOT NULL DEFAULT 0 CHECK (placar_abstencao >= 0),
    placar_obstrucao INTEGER NOT NULL DEFAULT 0 CHECK (placar_obstrucao >= 0),
    placar_outros INTEGER NOT NULL DEFAULT 0 CHECK (placar_outros >= 0),
    total_votos_nominais INTEGER NOT NULL DEFAULT 0 CHECK (total_votos_nominais >= 0),
    parecer_plenario TEXT,
    url_parecer_plenario TEXT,
    url_oficial TEXT,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS votos_parlamentares (
    votacao_id TEXT NOT NULL REFERENCES votacoes(votacao_id),
    parlamentar_id TEXT NOT NULL REFERENCES parlamentares_leg(parlamentar_id),
    voto_bruto TEXT NOT NULL,
    voto_normalizado TEXT NOT NULL CHECK (
        voto_normalizado IN ('SIM', 'NAO', 'ABSTENCAO', 'OBSTRUCAO', 'ART17', 'AUSENTE', 'OUTRO')
    ),
    partido_no_dia TEXT,
    uf_no_dia TEXT,
    alinhado_partido INTEGER CHECK (alinhado_partido IS NULL OR alinhado_partido IN (0, 1)),
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL,
    PRIMARY KEY (votacao_id, parlamentar_id)
);

CREATE TABLE IF NOT EXISTS orientacoes_bancada (
    votacao_id TEXT NOT NULL REFERENCES votacoes(votacao_id),
    bancada TEXT NOT NULL,
    orientacao_bruta TEXT NOT NULL,
    orientacao_normalizada TEXT NOT NULL,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL,
    PRIMARY KEY (votacao_id, bancada)
);

CREATE TABLE IF NOT EXISTS documentos_legislativos (
    id TEXT PRIMARY KEY,
    proposicao_id TEXT REFERENCES proposicoes(proposicao_id),
    votacao_id TEXT REFERENCES votacoes(votacao_id),
    tipo_documento TEXT NOT NULL,
    titulo TEXT NOT NULL,
    data_publicacao TEXT,
    trecho_literal TEXT NOT NULL,
    pagina TEXT,
    confianca_extracao REAL NOT NULL CHECK (confianca_extracao >= 0 AND confianca_extracao <= 1),
    revisado_por_humano INTEGER NOT NULL DEFAULT 0 CHECK (revisado_por_humano IN (0, 1)),
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS resumos_cidadaos (
    proposicao_id TEXT PRIMARY KEY REFERENCES proposicoes(proposicao_id),
    resumo_uma_frase TEXT NOT NULL,
    argumentos_pro_json TEXT NOT NULL DEFAULT '[]',
    argumentos_contra_json TEXT NOT NULL DEFAULT '[]',
    trecho_literal_base TEXT NOT NULL,
    origem_resumo TEXT NOT NULL CHECK (origem_resumo IN ('ementa_oficial_deterministica', 'extracao_ia_revisada')),
    revisado_por_humano INTEGER NOT NULL DEFAULT 0 CHECK (revisado_por_humano IN (0, 1)),
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cruzamento_parlamentar_emendas (
    parlamentar_id TEXT PRIMARY KEY REFERENCES parlamentares_leg(parlamentar_id),
    emendas_parlamentar_id TEXT,
    qtd_emendas INTEGER NOT NULL DEFAULT 0,
    valor_alocado REAL NOT NULL DEFAULT 0,
    valor_empenhado REAL NOT NULL DEFAULT 0,
    valor_pago REAL NOT NULL DEFAULT 0,
    qtd_municipios_atendidos INTEGER NOT NULL DEFAULT 0,
    qtd_votacoes_nominais INTEGER NOT NULL DEFAULT 0,
    taxa_alinhamento_partido_pct REAL,
    atualizado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lacunas_legislativas (
    id TEXT PRIMARY KEY,
    casa TEXT NOT NULL CHECK (casa IN ('camara', 'senado', 'congresso')),
    votacao_id TEXT REFERENCES votacoes(votacao_id),
    proposicao_id TEXT REFERENCES proposicoes(proposicao_id),
    parlamentar_id TEXT REFERENCES parlamentares_leg(parlamentar_id),
    tipo_lacuna TEXT NOT NULL,
    severidade TEXT NOT NULL CHECK (severidade IN ('info', 'atencao', 'lacuna_critica')),
    descricao_objetiva TEXT NOT NULL,
    hipoteses_legitimas TEXT NOT NULL,
    orgao_responsavel TEXT NOT NULL,
    canal_lai TEXT NOT NULL,
    detectado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pedidos_lai_legislativo (
    id TEXT PRIMARY KEY,
    lacuna_id TEXT NOT NULL REFERENCES lacunas_legislativas(id),
    orgao_destino TEXT NOT NULL,
    canal TEXT NOT NULL,
    url_canal TEXT NOT NULL,
    assunto TEXT NOT NULL,
    minuta_texto TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'rascunho_pendente_revisao'
        CHECK (status IN ('rascunho_pendente_revisao', 'aprovado_para_envio', 'protocolado', 'respondido', 'arquivado')),
    protocolo_oficial TEXT,
    criado_em TEXT NOT NULL,
    atualizado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auditoria_buscas (
    id TEXT PRIMARY KEY,
    casa TEXT NOT NULL CHECK (casa IN ('camara', 'senado', 'congresso', 'cruzamento')),
    escopo TEXT NOT NULL,
    fonte_sistema TEXT NOT NULL,
    status_busca TEXT NOT NULL CHECK (
        status_busca IN ('BUSCADO_ENCONTRADO', 'BUSCADO_NAO_ENCONTRADO', 'ERRO_TECNICO_FONTE', 'NAO_CONSULTADO_AINDA')
    ),
    qtd_registros INTEGER NOT NULL DEFAULT 0,
    detalhe TEXT NOT NULL,
    fonte_url TEXT,
    verificado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS liderancas_mesa (
    id TEXT PRIMARY KEY,
    casa TEXT NOT NULL CHECK (casa IN ('camara', 'senado', 'congresso')),
    cargo TEXT NOT NULL,
    ordem_cargo INTEGER NOT NULL DEFAULT 99,
    parlamentar_id TEXT,
    nome TEXT NOT NULL,
    partido TEXT,
    uf TEXT,
    url_perfil TEXT,
    data_inicio TEXT,
    papel_cidadao TEXT NOT NULL,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS comissoes (
    comissao_id TEXT PRIMARY KEY,
    casa TEXT NOT NULL CHECK (casa IN ('camara', 'senado', 'congresso')),
    id_externo TEXT NOT NULL,
    sigla TEXT NOT NULL,
    nome TEXT NOT NULL,
    tipo_comissao TEXT NOT NULL DEFAULT 'Permanente',
    para_que_serve TEXT NOT NULL,
    por_que_importa TEXT NOT NULL,
    tema_macro TEXT,
    presidente_nome TEXT,
    presidente_partido TEXT,
    presidente_uf TEXT,
    presidente_parlamentar_id TEXT,
    vice_presidente_nome TEXT,
    vice_presidente_partido TEXT,
    vice_presidente_uf TEXT,
    total_membros INTEGER NOT NULL DEFAULT 0,
    total_titulares INTEGER NOT NULL DEFAULT 0,
    total_suplentes INTEGER NOT NULL DEFAULT 0,
    sessoes_2026 INTEGER NOT NULL DEFAULT 0,
    votacoes_2026 INTEGER NOT NULL DEFAULT 0,
    url_oficial TEXT,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS comissoes_membros (
    id TEXT PRIMARY KEY,
    comissao_id TEXT NOT NULL REFERENCES comissoes(comissao_id),
    parlamentar_id TEXT,
    nome TEXT NOT NULL,
    partido TEXT,
    uf TEXT,
    cargo_comissao TEXT NOT NULL,
    eh_lideranca INTEGER NOT NULL DEFAULT 0 CHECK (eh_lideranca IN (0, 1)),
    data_inicio TEXT,
    url_perfil TEXT,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS comissoes_atividades_2026 (
    id TEXT PRIMARY KEY,
    comissao_id TEXT NOT NULL REFERENCES comissoes(comissao_id),
    casa TEXT NOT NULL CHECK (casa IN ('camara', 'senado', 'congresso')),
    data_dia TEXT NOT NULL,
    tipo_atividade TEXT NOT NULL CHECK (tipo_atividade IN ('votacao', 'reuniao_deliberativa', 'audiencia_publica', 'sabatina')),
    titulo TEXT NOT NULL,
    proposicao_ident TEXT,
    descricao TEXT NOT NULL,
    resultado TEXT,
    url_oficial TEXT,
    fonte_sistema TEXT NOT NULL,
    fonte_url TEXT NOT NULL,
    coletado_em TEXT NOT NULL,
    raw_sha256 TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_parl_casa_uf ON parlamentares_leg(casa, uf);
CREATE INDEX IF NOT EXISTS idx_parl_emendas ON parlamentares_leg(emendas_parlamentar_id);
CREATE INDEX IF NOT EXISTS idx_sessoes_data ON sessoes_plenarias(data_inicio);
CREATE INDEX IF NOT EXISTS idx_pauta_sessao ON pauta_itens(sessao_id);
CREATE INDEX IF NOT EXISTS idx_votacoes_data ON votacoes(data_hora);
CREATE INDEX IF NOT EXISTS idx_votacoes_prop ON votacoes(proposicao_id);
CREATE INDEX IF NOT EXISTS idx_votos_parl ON votos_parlamentares(parlamentar_id);
CREATE INDEX IF NOT EXISTS idx_orient_vot ON orientacoes_bancada(votacao_id);
CREATE INDEX IF NOT EXISTS idx_lacunas_tipo ON lacunas_legislativas(tipo_lacuna);
CREATE INDEX IF NOT EXISTS idx_com_membros_com ON comissoes_membros(comissao_id);
CREATE INDEX IF NOT EXISTS idx_com_ativ_com ON comissoes_atividades_2026(comissao_id);
CREATE INDEX IF NOT EXISTS idx_com_ativ_data ON comissoes_atividades_2026(data_dia);
