# CRM de e-mail — roteiro de entrada em produção

Ordem importa. Nada é enviado a clientes até o passo 5.

1. **Chave do Resend.** Na conta Resend **da TRF** (não a do Affify), crie uma chave de acesso total em *API Keys*. No Railway (backend), defina:
   - `RESEND_FULL_API_KEY` (a chave nova)
   - `BACKEND_PUBLIC_URL` (URL pública do backend; vai no link de descadastro)
   - `RESEND_MARKETING_FROM` (opcional; padrão = `RESEND_FROM_EMAIL`)
   - `ANIVERSARIO_TEST_RECIPIENT` = seu e-mail (modo de teste: só você recebe, com `[TESTE]` no assunto e link de cancelar sem efeito)
   - `CRM_JOBS_ENABLED=true` — **por último**: enquanto não for `true`, o sync e o aniversário não rodam (o padrão é desligado)
2. **Migração.** O `Procfile`/`railway.json` já rodam `prisma migrate deploy` a cada deploy, então a migração `20261203000000_add_crm_email` é aplicada automaticamente no deploy do passo 3. Confira o SQL antes de fazer o deploy.
3. **Deploy** do backend e do frontend (o frontend publica `blue.png`/`white.png`, usadas como logo nos e-mails).
4. **Carga inicial.** Com as variáveis do passo 1 no ambiente: `cd backend && npx ts-node scripts/crm-backfill.ts`. Depois confira no painel do Resend: contatos criados, propriedades (`status`, `cidade`, `estado`, `origem`, `data_nascimento`) e os 3 segmentos `crm_negociacao` (novos, formulário, proposta, pagamento pendente), `crm_ativos` e `crm_inativos` (inativos e cancelados). O plano do Resend permite 3 segmentos; apague no painel segmentos antigos como `crm_novos`/`crm_cancelados`, se existirem, para liberar vaga. A partir daí o sync roda sozinho a cada 10 minutos.
5. **Teste do aniversário.** Cadastre um cliente de teste com a data de nascimento de hoje (ou espere um aniversariante real). Com `ANIVERSARIO_TEST_RECIPIENT` ativo, o e-mail chega só para você (às 8h, 12h ou 16h de Brasília). Confira o layout e o link de cancelar inscrição (a página deve pedir confirmação; só o botão descadastra).
6. **Liberar.** Remova `ANIVERSARIO_TEST_RECIPIENT`. A partir do próximo ciclo, os aniversariantes recebem o e-mail (uma vez por ano cada).
7. **Webhook.** No Resend > Webhooks, crie um endpoint para `https://<BACKEND_PUBLIC_URL>/public/resend/webhook` com o evento `contact.updated`, copie o *signing secret* para `RESEND_WEBHOOK_SECRET` e reinicie o backend.

## Antes de mandar newsletter em massa

- Revisar a base legal (LGPD) para marketing a quem está `INATIVO`/`CANCELADO`.
- Newsletters: usar os segmentos `crm_*` como público e o layout `newsletterTemplate` (temas claro e azul). Para broadcasts do Resend, incluir o link de descadastro do próprio Resend.
- Os clientes antigos não têm data de nascimento: preencher pela tela de edição do cliente.
