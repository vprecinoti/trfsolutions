-- A tabela de formularios existia no banco principal, mas ficou ausente do
-- historico antigo de migrations. Este bloco atende o banco atual e instalações limpas.
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'LeadStatus' AND e.enumlabel = 'VISUALIZADO'
  ) THEN
    ALTER TABLE "leads" ALTER COLUMN "status" DROP DEFAULT;
    CREATE TYPE "LeadStatus_reconciled" AS ENUM (
      'NOVO', 'FORMULARIO_PREENCHIDO', 'PROPOSTA_ENVIADA', 'PROPOSTA_ACEITA',
      'PAGAMENTO_PENDENTE', 'ATIVO', 'INATIVO', 'CANCELADO'
    );
    ALTER TABLE "leads" ALTER COLUMN "status" TYPE "LeadStatus_reconciled"
      USING (
        CASE "status"::text
          WHEN 'CONVERTIDO' THEN 'ATIVO'
          WHEN 'DESCARTADO' THEN 'CANCELADO'
          WHEN 'VISUALIZADO' THEN 'NOVO'
          WHEN 'CONTATADO' THEN 'NOVO'
          ELSE "status"::text
        END
      )::"LeadStatus_reconciled";
    DROP TYPE "LeadStatus";
    ALTER TYPE "LeadStatus_reconciled" RENAME TO "LeadStatus";
    ALTER TABLE "leads" ALTER COLUMN "status" SET DEFAULT 'NOVO';
  END IF;
END $$;

ALTER TABLE "users"
ADD COLUMN IF NOT EXISTS "failed_login_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "locked_until" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "token_version" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "leads"
ADD COLUMN IF NOT EXISTS "cpf" TEXT,
ADD COLUMN IF NOT EXISTS "genero" TEXT,
ADD COLUMN IF NOT EXISTS "conjuge" TEXT;

CREATE TABLE IF NOT EXISTS "refresh_tokens" (
  "id" TEXT NOT NULL,
  "token" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "user_agent" TEXT,
  "ip_address" TEXT,
  CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "login_logs" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "success" BOOLEAN NOT NULL,
  "ip_address" TEXT,
  "user_agent" TEXT,
  "fail_reason" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "user_id" TEXT,
  CONSTRAINT "login_logs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "login_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "refresh_tokens_token_key" ON "refresh_tokens"("token");
CREATE INDEX IF NOT EXISTS "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");
CREATE INDEX IF NOT EXISTS "refresh_tokens_token_idx" ON "refresh_tokens"("token");
CREATE INDEX IF NOT EXISTS "login_logs_email_idx" ON "login_logs"("email");
CREATE INDEX IF NOT EXISTS "login_logs_user_id_idx" ON "login_logs"("user_id");
CREATE INDEX IF NOT EXISTS "login_logs_created_at_idx" ON "login_logs"("created_at");

DO $$ BEGIN
  CREATE TYPE "FormularioStatus" AS ENUM ('RASCUNHO', 'COMPLETO', 'ABANDONADO');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "formularios" (
  "id" TEXT NOT NULL,
  "cliente_nome" TEXT,
  "cliente_email" TEXT,
  "cliente_telefone" TEXT,
  "objetivos_selecionados" JSONB,
  "respostas" JSONB,
  "step_atual" INTEGER NOT NULL DEFAULT 0,
  "status" "FormularioStatus" NOT NULL DEFAULT 'RASCUNHO',
  "progresso" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "completed_at" TIMESTAMP(3),
  "user_id" TEXT NOT NULL,
  "lead_id" TEXT,
  CONSTRAINT "formularios_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "formularios_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "formularios_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "formularios_lead_id_key" ON "formularios"("lead_id");
CREATE INDEX IF NOT EXISTS "formularios_user_id_idx" ON "formularios"("user_id");
CREATE INDEX IF NOT EXISTS "formularios_status_idx" ON "formularios"("status");

ALTER TABLE "formularios"
ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "last_client_save_id" TEXT,
ADD COLUMN IF NOT EXISTS "content_hash" TEXT,
ADD COLUMN IF NOT EXISTS "last_saved_at" TIMESTAMP(3);

-- Metadados dos checkpoints para auditoria e recuperacao.
ALTER TABLE "formulario_snapshots"
ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "content_hash" TEXT;

CREATE INDEX IF NOT EXISTS "formulario_snapshots_formulario_id_version_idx"
ON "formulario_snapshots"("formulario_id", "version");

ALTER TABLE "leads"
ADD COLUMN IF NOT EXISTS "feedback" TEXT,
ADD COLUMN IF NOT EXISTS "feedback_updated_at" TIMESTAMP(3);
