-- Carnage server schema for optional Postgres persistence.
-- Apply once before starting the server with DATABASE_URL set:
--   psql "$DATABASE_URL" -f packages/server/src/schema.sql

CREATE TABLE IF NOT EXISTS accounts (
  id        TEXT PRIMARY KEY,
  email     TEXT UNIQUE NOT NULL,
  pass_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS characters (
  id          TEXT PRIMARY KEY,
  account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  class       TEXT NOT NULL,
  align       TEXT NOT NULL,
  level       INTEGER NOT NULL,
  exp         BIGINT NOT NULL,
  base        JSONB NOT NULL,
  hp_now      INTEGER NOT NULL,
  mp_now      INTEGER NOT NULL,
  gold        INTEGER NOT NULL,
  location_id TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS characters_account_idx ON characters(account_id);
CREATE INDEX IF NOT EXISTS characters_name_lower_idx ON characters(LOWER(name));
CREATE INDEX IF NOT EXISTS characters_exp_idx ON characters(exp DESC);

CREATE TABLE IF NOT EXISTS inventory (
  char_id TEXT PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
  items   JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS gather_cooldowns (
  char_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  node    TEXT NOT NULL,
  until   BIGINT NOT NULL,
  PRIMARY KEY (char_id, node)
);

CREATE TABLE IF NOT EXISTS chat (
  id      BIGSERIAL PRIMARY KEY,
  room    TEXT NOT NULL,
  author  TEXT NOT NULL,
  text    TEXT NOT NULL,
  at      BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS chat_room_at_idx ON chat(room, at);

CREATE TABLE IF NOT EXISTS battle_logs (
  id         TEXT PRIMARY KEY,
  combatants JSONB NOT NULL,
  team_win   INTEGER NOT NULL,
  rounds     INTEGER NOT NULL,
  log        JSONB NOT NULL,
  at         BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS battle_logs_at_idx ON battle_logs(at);

CREATE TABLE IF NOT EXISTS mail (
  id        TEXT PRIMARY KEY,
  from_char TEXT NOT NULL,
  to_char   TEXT NOT NULL,
  subject   TEXT NOT NULL,
  body      TEXT NOT NULL,
  read      BOOLEAN NOT NULL DEFAULT FALSE,
  at        BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS mail_to_at_idx ON mail(to_char, at);

CREATE TABLE IF NOT EXISTS quests (
  char_id  TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  quest_id TEXT NOT NULL,
  status   TEXT NOT NULL,
  PRIMARY KEY (char_id, quest_id)
);
