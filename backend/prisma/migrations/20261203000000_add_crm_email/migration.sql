ALTER TABLE "leads"
ADD COLUMN "data_nascimento" TIMESTAMP(3),
ADD COLUMN "marketing_opt_out_at" TIMESTAMP(3),
ADD COLUMN "crm_synced_at" TIMESTAMP(3),
ADD COLUMN "crm_contact_id" TEXT,
ADD COLUMN "crm_sync_erro_at" TIMESTAMP(3);

CREATE TABLE "email_envios" (
    "id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "ano" INTEGER NOT NULL,
    "resend_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_envios_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "email_envios_lead_id_tipo_ano_key" ON "email_envios"("lead_id", "tipo", "ano");

ALTER TABLE "email_envios" ADD CONSTRAINT "email_envios_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
