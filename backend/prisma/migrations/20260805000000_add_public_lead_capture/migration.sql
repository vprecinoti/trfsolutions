ALTER TABLE "leads"
ADD COLUMN "origem_lead" TEXT,
ADD COLUMN "captura_lead" JSONB,
ADD COLUMN "consent_accepted_at" TIMESTAMP(3),
ADD COLUMN "submission_id" TEXT;

CREATE UNIQUE INDEX "leads_submission_id_key" ON "leads"("submission_id");
