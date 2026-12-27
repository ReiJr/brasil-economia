-- Schema SQLite — Pilar 5: PL Participativa & Iniciativa Popular (MBC)

CREATE TABLE IF NOT EXISTS fontes_raw (
  arquivo TEXT PRIMARY KEY,
  fonte_sistema TEXT NOT NULL,
  fonte_url TEXT NOT NULL,
  coletado_em TEXT NOT NULL,
  raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sugs_senado (
  id_processo INTEGER PRIMARY KEY,
  codigo_materia INTEGER,
  identificacao TEXT NOT NULL,
  ano INTEGER NOT NULL,
  ementa TEXT NOT NULL,
  autoria TEXT NOT NULL,
  ente_identificador TEXT,
  situacao_atual TEXT NOT NULL,
  tramitando INTEGER NOT NULL,
  virou_proposicao INTEGER NOT NULL DEFAULT 0,
  data_apresentacao TEXT,
  data_situacao_atual TEXT,
  data_ultima_atualizacao TEXT,
  dias_na_situacao INTEGER NOT NULL DEFAULT 0,
  relator_nome TEXT,
  relator_partido_uf TEXT,
  tema_cidadao TEXT,
  url_ficha_senado TEXT NOT NULL,
  url_documento TEXT,
  fonte_sistema TEXT NOT NULL,
  fonte_url TEXT NOT NULL,
  coletado_em TEXT NOT NULL,
  raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS eleitorado_tse (
  uf TEXT PRIMARY KEY,
  nome_uf TEXT NOT NULL,
  regiao TEXT NOT NULL,
  eleitores INTEGER NOT NULL,
  meta_03_pct INTEGER NOT NULL,
  capital TEXT NOT NULL,
  eleitores_capital INTEGER NOT NULL,
  meta_5_pct_capital INTEGER NOT NULL,
  ano_referencia INTEGER NOT NULL,
  fonte_sistema TEXT NOT NULL,
  fonte_url TEXT NOT NULL,
  coletado_em TEXT NOT NULL,
  raw_sha256 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS propostas_mbc (
  slug TEXT PRIMARY KEY,
  titulo TEXT NOT NULL,
  esfera TEXT NOT NULL,
  pilar_origem TEXT NOT NULL,
  status TEXT NOT NULL,
  ementa TEXT NOT NULL,
  resumo_cidadao TEXT NOT NULL,
  justificativa_dados TEXT NOT NULL,
  contraponto_equilibrado TEXT NOT NULL,
  artigos_json TEXT NOT NULL,
  url_ecidadania TEXT,
  fonte_dados_mbc TEXT NOT NULL
);
