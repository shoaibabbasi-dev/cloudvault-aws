-- CloudVault PostgreSQL Schema (mirrors backend/prisma/schema.prisma)
-- Compatible with PostgreSQL 14+ and AWS RDS PostgreSQL

DO $$ BEGIN
  CREATE TYPE file_status AS ENUM ('PENDING', 'READY');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  name           VARCHAR(120) NOT NULL,
  email          VARCHAR(255) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  storage_used   BIGINT NOT NULL DEFAULT 0,
  storage_quota  BIGINT NOT NULL DEFAULT 524288000, -- 500 MB
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS folders (
  id                SERIAL PRIMARY KEY,
  user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  folder_name       VARCHAR(160) NOT NULL,
  parent_folder_id  INTEGER NULL REFERENCES folders(id) ON DELETE CASCADE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_folders_user_parent ON folders(user_id, parent_folder_id);

CREATE TABLE IF NOT EXISTS files (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  filename     VARCHAR(255) NOT NULL,
  s3_key       VARCHAR(512) NOT NULL UNIQUE,
  file_type    VARCHAR(32) NOT NULL,
  mime_type    VARCHAR(128) NOT NULL,
  file_size    BIGINT NOT NULL CHECK (file_size >= 0),
  folder_id    INTEGER NULL REFERENCES folders(id) ON DELETE SET NULL,
  status       file_status NOT NULL DEFAULT 'PENDING',
  deleted_at   TIMESTAMPTZ NULL,
  uploaded_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_files_user_deleted ON files(user_id, deleted_at);
CREATE INDEX IF NOT EXISTS idx_files_user_folder ON files(user_id, folder_id);
CREATE INDEX IF NOT EXISTS idx_files_user_type ON files(user_id, file_type);

CREATE TABLE IF NOT EXISTS shared_files (
  id               SERIAL PRIMARY KEY,
  file_id          INTEGER NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  owner_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash       VARCHAR(128) NOT NULL UNIQUE,
  token_prefix     VARCHAR(16) NOT NULL,
  recipient_email  VARCHAR(255) NULL,
  label            VARCHAR(120) NULL,
  expires_at       TIMESTAMPTZ NOT NULL,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  access_count     INTEGER NOT NULL DEFAULT 0,
  last_accessed_at TIMESTAMPTZ NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shared_owner_active ON shared_files(owner_id, is_active);
CREATE INDEX IF NOT EXISTS idx_shared_recipient_active ON shared_files(recipient_email, is_active);
CREATE INDEX IF NOT EXISTS idx_shared_file ON shared_files(file_id);

CREATE TABLE IF NOT EXISTS activity_logs (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action      VARCHAR(64) NOT NULL,
  description VARCHAR(255) NOT NULL,
  file_id     INTEGER NULL REFERENCES files(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_user_created ON activity_logs(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(128) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reset_user ON password_reset_tokens(user_id);
