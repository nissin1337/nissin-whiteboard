-- Banco D1 da sincronização. Aplicar: npx wrangler d1 execute nissin-quadros --remote --file esquema.sql
CREATE TABLE IF NOT EXISTS quadros (
  uid TEXT PRIMARY KEY,
  etag TEXT NOT NULL,
  nome TEXT NOT NULL DEFAULT '',
  atualizado TEXT NOT NULL DEFAULT '',
  excluido INTEGER NOT NULL DEFAULT 0,
  apagado INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS arquivos (
  uid TEXT NOT NULL,
  nome TEXT NOT NULL,
  PRIMARY KEY (uid, nome)
);
-- Documentos avulsos (ex.: progresso do Controle de Estudos).
CREATE TABLE IF NOT EXISTS dados (
  nome TEXT PRIMARY KEY,
  etag TEXT NOT NULL
);
-- Conteúdo em pedaços (o D1 aceita no máximo 2 MB por linha).
-- chave: "q/<uid>/<etag>" para o quadro, "d/<nome>/<etag>" para um documento, "a/<uid>/<nome>" para um arquivo (em base64).
CREATE TABLE IF NOT EXISTS partes (
  chave TEXT NOT NULL,
  n INTEGER NOT NULL,
  texto TEXT NOT NULL,
  PRIMARY KEY (chave, n)
);
