# CRM de e-mail (Resend) + aniversário automático Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sincronizar os clientes (`Lead`) da plataforma com o Resend, enviar e-mail de aniversário automático e padronizar os layouts de marketing (fundo branco e fundo azul), com descadastro funcional.

**Architecture:** Novo módulo `backend/src/crm/` com jobs agendados (`@nestjs/schedule`): um job de sync (a cada 10 min, por `Lead.crmSyncedAt`) e um job de aniversário (08h, 12h e 16h de Brasília, idempotente por `EmailEnvio`). Layouts HTML em `backend/src/email/templates/marketing/`. Descadastro por endpoint público com token assinado (GET mostra confirmação, POST efetiva) mais webhook do Resend convergindo no mesmo estado (`Lead.marketingOptOutAt`). O front só ganha o campo de data de nascimento.

**Tech Stack:** NestJS 11, Prisma 5 (Postgres/Neon), Jest 30, `resend` ^6.9, `@nestjs/schedule` (novo), `@nestjs/jwt` (já existe), Next.js (frontend).

**Spec:** `docs/superpowers/specs/2026-12-03-crm-email-resend-design.md`

## Global Constraints

- Conta Resend: **a da TRF**, nunca a do Affify (`affify.app`). Chave de sync em variável própria `RESEND_FULL_API_KEY` (acesso total); `RESEND_API_KEY` continua só de envio.
- Remetente de marketing: variável `RESEND_MARKETING_FROM` (padrão: `RESEND_FROM_EMAIL`, hoje `TRF Solutions <contato@noreply.trfsolutions.com.br>`).
- Aniversário vai para **todos os status** (incluindo `INATIVO` e `CANCELADO`), exceto quem tem `marketingOptOutAt` ou não tem e-mail válido.
- Horário do aniversário: 08h `America/Sao_Paulo` (retentativas 12h e 16h). Nascidos em 29/02 recebem em 28/02 nos anos não bissextos.
- Data de nascimento é data civil: gravada como meia-noite UTC (`new Date('YYYY-MM-DDT00:00:00.000Z')`) e lida com `getUTC*`.
- Cores: azul da marca `#2563eb`; logo `https://app.trfsolutions.com.br/trf-logo.png`. Dois temas: `'claro'` (fundo branco) e `'azul'` (fundo azul).
- Não migrar os templates transacionais existentes; não mexer em `base.template.ts`.
- Todo e-mail de marketing leva link de descadastro e os cabeçalhos `List-Unsubscribe` e `List-Unsubscribe-Post: List-Unsubscribe=One-Click`.
- Segmentos no Resend (nomes exatos): `crm_novos` (NOVO), `crm_negociacao` (FORMULARIO_PREENCHIDO, PROPOSTA_ENVIADA, PROPOSTA_ACEITA, PAGAMENTO_PENDENTE), `crm_ativos` (ATIVO), `crm_inativos` (INATIVO), `crm_cancelados` (CANCELADO). Propriedades do contato: `status`, `cidade`, `estado`, `origem`, `data_nascimento` (formato `YYYY-MM-DD`).
- O working tree tem alterações não commitadas do dono (inclusive em `frontend/src/app/dashboard/clientes/novo/page.tsx`, `clientes/[id]/page.tsx` e `clientes/[id]/editar/page.tsx`). Use sempre `git add` com caminhos explícitos (ou `git add -p` nesses três arquivos) e nunca `git add -A`.
- A migração deve ser criada com `--create-only` e revisada; **não aplicar no banco de produção** sem o dono pedir.
- Testes do backend: `cd backend && npx jest <caminho>`.

## Review Focus

1. Lead com e-mail vazio/inválido: o aniversário e o sync pulam o lead sem derrubar o job (Task 8, Task 9).
2. Nascido em 29/02: recebe em 28/02 em ano não bissexto e em 29/02 em ano bissexto, uma única vez (Task 2, Task 9).
3. Nome com HTML (`<script>`, `&`, aspas): sai escapado no e-mail (Task 4).
4. Falha ou limite de requisições do Resend (429/erro de rede): o job registra e segue; o lead continua pendente para a próxima rodada e o app não cai (Task 8, Task 9).
5. Descadastro: GET com token válido **não** descadastra (só mostra confirmação, pois leitores de e-mail abrem links sozinhos); token adulterado ou de outro propósito é rejeitado (Task 6).

---

### Task 1: Esquema do banco e campo de data de nascimento na API

**Files:**
- Modify: `backend/prisma/schema.prisma` (model `Lead`, linhas ~98-165; novo model no fim)
- Create: `backend/prisma/migrations/20261203000000_add_crm_email/migration.sql` (gerada)
- Modify: `backend/src/leads/leads.service.ts` (interfaces `CreateLeadData`/`UpdateLeadData`, métodos `create` e `update`)
- Modify: `backend/src/leads/leads.controller.ts` (interfaces `CreateLeadDto`/`UpdateLeadDto`)

**Interfaces:**
- Produces: campos `Lead.dataNascimento: Date | null`, `Lead.marketingOptOutAt: Date | null`, `Lead.crmSyncedAt: Date | null`, `Lead.crmContactId: String | null`; model `EmailEnvio { id, leadId, tipo: String, ano: Int, resendId: String?, createdAt }` com `@@unique([leadId, tipo, ano])` e relação com `Lead` (`onDelete: Cascade`). Colunas mapeadas em snake_case (`data_nascimento`, `marketing_opt_out_at`, `crm_synced_at`, `crm_contact_id`, tabela `email_envios`).
- A API de leads passa a aceitar `dataNascimento?: string` (`YYYY-MM-DD` ou `null` para limpar) em `POST /leads` e `PUT /leads/:id`, gravando `Date` UTC-meia-noite.

- [ ] **Step 1: Escrever o teste que falha** em `backend/src/leads/leads.service.spec.ts`: `create` chama `prisma.lead.create` com `dataNascimento: new Date('1990-05-17T00:00:00.000Z')` quando recebe `'1990-05-17'`; `update` com `dataNascimento: null` grava `null`; `update` com `'1990-13-45'` lança `BadRequestException`. Mocks: `PrismaService` e `EmailService` (padrão de `public-leads.service.spec.ts`).
- [ ] **Step 2: Rodar e ver falhar:** `npx jest src/leads/leads.service.spec.ts` → FAIL.
- [ ] **Step 3: Editar o schema** com os campos e o model acima; rodar `npx prisma migrate dev --create-only --name add_crm_email` contra um banco de desenvolvimento, conferir o SQL e renomear a pasta para `20261203000000_add_crm_email` se necessário; `npx prisma generate`.
- [ ] **Step 4: Implementar** a conversão: `LeadsService.create/update` convertem `dataNascimento` com o helper `parseDataCivil` da Task 2 (se a Task 2 ainda não existir, executar a Task 2 antes deste step; ordem de execução: Task 2 → Task 1). Valor inválido → `BadRequestException('Data de nascimento inválida')`.
- [ ] **Step 5: Rodar e ver passar:** `npx jest src/leads/leads.service.spec.ts` → PASS; `npx tsc --noEmit -p tsconfig.json` sem erros.
- [ ] **Step 6: Commit:** `git add backend/prisma backend/src/leads && git commit -m "feat: data de nascimento, opt-out e controle de sync no lead"`

### Task 2: Helpers de data civil e aniversário

**Files:**
- Create: `backend/src/crm/datas.ts`
- Test: `backend/src/crm/datas.spec.ts`

**Interfaces:**
- Produces:
  - `parseDataCivil(valor: string | null | undefined): Date | null | undefined` — `undefined`→`undefined` (campo ausente), `null`/`''`→`null`, `'YYYY-MM-DD'` válido→`Date` UTC-meia-noite; qualquer outra coisa (inclusive `'1990-02-30'`) → lança `Error('data inválida')`.
  - `hojeEmSaoPaulo(agora: Date = new Date()): { ano: number; mes: number; dia: number }` (mes 1-12), usando `Intl.DateTimeFormat` com `timeZone: 'America/Sao_Paulo'`.
  - `fazAniversarioEm(nascimento: Date, hoje: { ano: number; mes: number; dia: number }): boolean` — compara dia/mês UTC do nascimento; 29/02 só bate em 29/02 de ano bissexto, senão em 28/02.
  - `formatarDataCivil(d: Date): string` → `'YYYY-MM-DD'` (UTC).

- [ ] **Step 1: Escrever os testes:** `parseDataCivil('1990-05-17')` igual a `new Date('1990-05-17T00:00:00.000Z')`; `parseDataCivil('1990-02-30')` lança; `fazAniversarioEm(29/02/2000, {2027,2,28})` true; `{2027,3,1}` false; `{2028,2,28}` false e `{2028,2,29}` true; `hojeEmSaoPaulo(new Date('2026-12-04T02:30:00Z'))` → `{ ano: 2026, mes: 12, dia: 3 }` (ainda é dia 3 em Brasília).
- [ ] **Step 2:** `npx jest src/crm/datas.spec.ts` → FAIL.
- [ ] **Step 3: Implementar** as quatro funções em `datas.ts` (sem dependências externas).
- [ ] **Step 4:** `npx jest src/crm/datas.spec.ts` → PASS.
- [ ] **Step 5: Commit:** `git add backend/src/crm/datas.ts backend/src/crm/datas.spec.ts && git commit -m "feat: helpers de data civil e aniversário"`

### Task 3: Layout base de marketing (claro e azul)

**Files:**
- Create: `backend/src/email/templates/marketing/layout.ts`
- Create: `backend/src/email/templates/marketing/blocos.ts`
- Test: `backend/src/email/templates/marketing/layout.spec.ts`

**Interfaces:**
- Produces:
  - `type TemaEmail = 'claro' | 'azul'`
  - `emailLayout(opts: { tema: TemaEmail; conteudo: string; linkDescadastro: string; preheader?: string }): string` — HTML completo (`<!DOCTYPE html>`), 600px, estilos inline, logo no cabeçalho, rodapé "TRF Solutions - Consultoria Financeira" com link "Cancelar inscrição" apontando para `linkDescadastro`. `claro`: fundo `#ffffff`, texto `#0f172a`, destaque `#2563eb`. `azul`: fundo `#2563eb`, texto `#ffffff`, botões brancos com texto `#2563eb`.
  - Em `blocos.ts`: `escapeHtml(s: string): string`; `bloco.titulo(texto, tema)`, `bloco.texto(texto, tema)`, `bloco.imagem(url, alt)`, `bloco.botao(texto, url, tema)` — cada um devolve string HTML e **escapa** os textos recebidos.

- [ ] **Step 1: Escrever os testes:** `emailLayout({tema:'claro',...})` contém `background:#ffffff`, a URL da logo e o `linkDescadastro`; `tema:'azul'` contém `background:#2563eb`; `escapeHtml('<script>"&')` → `&lt;script&gt;&quot;&amp;`; `bloco.botao('Ver', 'https://x.com', 'azul')` contém `href="https://x.com"`.
- [ ] **Step 2:** `npx jest src/email/templates/marketing/layout.spec.ts` → FAIL.
- [ ] **Step 3: Implementar** `layout.ts` e `blocos.ts` seguindo o estilo dos templates existentes (`base.template.ts`) mas com os temas acima; sem CSS externo.
- [ ] **Step 4:** mesmo comando → PASS.
- [ ] **Step 5: Commit:** `git add backend/src/email/templates/marketing && git commit -m "feat: layout de marketing claro e azul"`

### Task 4: Templates de aniversário e newsletter

**Files:**
- Create: `backend/src/email/templates/marketing/aniversario.template.ts`
- Create: `backend/src/email/templates/marketing/newsletter.template.ts`
- Test: `backend/src/email/templates/marketing/templates.spec.ts`

**Interfaces:**
- Consumes: `emailLayout`, `bloco.*`, `escapeHtml`, `TemaEmail` (Task 3).
- Produces:
  - `aniversarioTemplate(opts: { nome: string; tema: TemaEmail; linkDescadastro: string }): { subject: string; html: string }` — subject `Feliz aniversário, {primeiro nome}! 🎉`; texto curto e caloroso assinado "Equipe TRF Solutions" (texto final sujeito à revisão do dono).
  - `newsletterTemplate(opts: { assunto: string; tema: TemaEmail; blocos: string[]; linkDescadastro: string }): { subject: string; html: string }` — `blocos` já são HTML de `bloco.*`.

- [ ] **Step 1: Testes:** `aniversarioTemplate({nome:'Maria Silva',...}).subject` contém `Maria`; com `nome:'<script>alert(1)</script>'` o `html` **não** contém `<script>` e contém `&lt;script&gt;`; nome vazio usa o fallback `Feliz aniversário! 🎉` sem "undefined"; `newsletterTemplate` inclui todos os `blocos` e o link de descadastro.
- [ ] **Step 2:** `npx jest src/email/templates/marketing/templates.spec.ts` → FAIL.
- [ ] **Step 3: Implementar** as duas funções (primeiro nome = primeira palavra do `nome`, escapado).
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit:** `git add backend/src/email/templates/marketing && git commit -m "feat: templates de aniversario e newsletter"`

### Task 5: Prévia dos layouts e aprovação do dono (checkpoint)

**Files:**
- Create: `backend/scripts/preview-email-layouts.ts`
- Output (versionado): `docs/email-previews/aniversario-claro.html`, `aniversario-azul.html`, `newsletter-claro.html`, `newsletter-azul.html`

**Interfaces:**
- Consumes: `aniversarioTemplate`, `newsletterTemplate`, `bloco.*` (Tasks 3-4).

- [ ] **Step 1:** Criar o script (executável com `npx ts-node backend/scripts/preview-email-layouts.ts`) que grava os 4 HTMLs de exemplo (nome "Maria Silva", newsletter com título, texto, imagem e botão, `linkDescadastro: '#'`).
- [ ] **Step 2:** Executar e abrir os arquivos no navegador integrado; conferir os dois temas.
- [ ] **Step 3: Parar e pedir aprovação do dono** (mandar os arquivos); só seguir para as Tasks 6+ se aprovar ou pedir ajustes que voltam às Tasks 3-4.
- [ ] **Step 4: Commit:** `git add backend/scripts docs/email-previews && git commit -m "docs: previa dos layouts de marketing"`

### Task 6: Descadastro (token + endpoint público)

**Files:**
- Create: `backend/src/crm/optout.service.ts`, `backend/src/crm/optout.controller.ts`
- Test: `backend/src/crm/optout.service.spec.ts`
- Modify: `backend/src/crm/crm.module.ts` (criado na Task 8; se ainda não existir, criá-lo aqui com estes providers e completar depois)

**Interfaces:**
- Produces:
  - `OptoutService.gerarLink(leadId: string): string` → `${BACKEND_PUBLIC_URL}/public/marketing/unsubscribe?token=<jwt>`; JWT com `{ sub: leadId, purpose: 'marketing-unsub' }`, sem expiração, assinado com `JWT_SECRET`.
  - `OptoutService.lerToken(token: string): string` → `leadId`; lança `BadRequestException` se a assinatura falhar ou `purpose` for outro.
  - `OptoutService.descadastrar(leadId: string): Promise<void>` → `prisma.lead.update({ where:{id}, data:{ marketingOptOutAt: new Date() } })` (idempotente: se já houver data, mantém) e marca o contato `unsubscribed: true` no Resend via `CrmResendClient` (Task 8; chamada que falha só registra erro).
  - Rotas `@Public()` com `@Throttle` (10/min): `GET /public/marketing/unsubscribe?token=` → HTML de confirmação com formulário POST (**não altera nada**); `POST /public/marketing/unsubscribe` (`token` em query ou corpo, para o one-click do `List-Unsubscribe-Post`) → descadastra e responde HTML "Inscrição cancelada".
- Novas variáveis: `BACKEND_PUBLIC_URL`.

- [ ] **Step 1: Testes:** `lerToken(gerarLink(...).token)` devolve o `leadId`; token com `purpose:'outro'` ou assinatura trocada → `BadRequestException`; `descadastrar` chama `prisma.lead.update` com `marketingOptOutAt` data; chamar duas vezes não sobrescreve a data original; o controller `GET` **não** chama `descadastrar`.
- [ ] **Step 2:** `npx jest src/crm/optout.service.spec.ts` → FAIL.
- [ ] **Step 3: Implementar** serviço e controller (HTML mínimo em português, sem dependências).
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit:** `git add backend/src/crm && git commit -m "feat: descadastro de marketing com token assinado"`

### Task 7: Envio de marketing no EmailService

**Files:**
- Modify: `backend/src/email/email.service.ts` (novo método; não alterar os existentes)
- Test: `backend/src/email/email.service.marketing.spec.ts`

**Interfaces:**
- Consumes: `aniversarioTemplate` (Task 4).
- Produces: `EmailService.enviarAniversario(para: string, nome: string, linkDescadastro: string, tema?: TemaEmail): Promise<{ success: boolean; id?: string; error?: unknown }>` — usa `RESEND_MARKETING_FROM` (fallback `RESEND_FROM_EMAIL`) e envia `headers: { 'List-Unsubscribe': '<link>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }`. Tema padrão `'azul'`.

- [ ] **Step 1: Teste:** com `Resend` mockado (`jest.mock('resend')`), `enviarAniversario('a@b.com','Maria','https://x/u?token=t')` chama `emails.send` com `to:'a@b.com'`, `headers['List-Unsubscribe']` igual a `<https://x/u?token=t>` e `from` igual a `RESEND_MARKETING_FROM`; erro do Resend → `{success:false}` sem lançar.
- [ ] **Step 2:** `npx jest src/email/email.service.marketing.spec.ts` → FAIL.
- [ ] **Step 3: Implementar** o método reaproveitando o padrão de `enviar` (try/catch + log).
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit:** `git add backend/src/email && git commit -m "feat: envio de e-mail de aniversario com List-Unsubscribe"`

### Task 8: Cliente Resend para CRM e mapeamento Lead → contato

**Files:**
- Create: `backend/src/crm/crm-resend.client.ts`, `backend/src/crm/crm-sync.service.ts`, `backend/src/crm/crm.module.ts`
- Modify: `backend/src/app.module.ts` (importar `CrmModule`)
- Test: `backend/src/crm/crm-sync.service.spec.ts`

**Interfaces:**
- Produces:
  - `segmentoDoStatus(status: LeadStatus): 'crm_novos' | 'crm_negociacao' | 'crm_ativos' | 'crm_inativos' | 'crm_cancelados'` (função pura exportada de `crm-sync.service.ts`, segue a tabela dos Global Constraints).
  - `CrmResendClient` (injeta `ConfigService`, usa `new Resend(RESEND_FULL_API_KEY)`): `upsertContato(c: { email: string; nome: string; unsubscribed: boolean; properties: Record<string,string> }): Promise<string>` (devolve o id do contato); `definirSegmento(contatoId: string, nomeSegmento: string): Promise<void>` (garante que o segmento exista, adiciona o contato e remove dos demais `crm_*`); `marcarDescadastrado(email: string): Promise<void>`. Conferir as assinaturas reais em `node_modules/resend` (tipos de `contacts` e `segments`) antes de codar.
  - `CrmSyncService.sincronizarLead(lead: Lead): Promise<'ok' | 'ignorado' | 'erro'>` — `ignorado` se e-mail vazio/inválido (regex simples `^[^\s@]+@[^\s@]+\.[^\s@]+$`); monta as propriedades (`status`, `cidade`, `estado`, `origem` = `origemLead`, `data_nascimento` = `formatarDataCivil` ou vazio); `unsubscribed` = `marketingOptOutAt != null`; após sucesso grava `crmContactId` e `crmSyncedAt: new Date()` **e `updatedAt: lead.updatedAt`** (para a gravação do próprio sync não parecer edição); em erro registra e devolve `'erro'` sem lançar.

- [ ] **Step 1: Testes** (cliente mockado): `segmentoDoStatus('PROPOSTA_ACEITA')` → `'crm_negociacao'` e os demais da tabela; lead sem e-mail → `'ignorado'` e nenhuma chamada ao cliente; lead com `marketingOptOutAt` → `upsertContato` recebe `unsubscribed:true`; lead ok → `prisma.lead.update` recebe `crmSyncedAt` e `updatedAt` igual ao do lead; `upsertContato` rejeitando (ex.: erro 429) → retorna `'erro'` e **não** atualiza `crmSyncedAt`.
- [ ] **Step 2:** `npx jest src/crm/crm-sync.service.spec.ts` → FAIL.
- [ ] **Step 3: Implementar** cliente e serviço; módulo `CrmModule` importa `PrismaModule`, `JwtModule` (se necessário para a Task 6) e provê os serviços; registrar em `app.module.ts`.
- [ ] **Step 4:** → PASS; `npx tsc --noEmit -p tsconfig.json`.
- [ ] **Step 5: Commit:** `git add backend/src/crm backend/src/app.module.ts && git commit -m "feat: sync de leads com contatos do Resend"`

### Task 9: Jobs agendados (sync e aniversário) e carga inicial

**Files:**
- Modify: `backend/package.json` (`npm install @nestjs/schedule`), `backend/src/crm/crm.module.ts` (`ScheduleModule.forRoot()`)
- Create: `backend/src/crm/crm-sync.job.ts`, `backend/src/crm/aniversario.job.ts`, `backend/scripts/crm-backfill.ts`
- Test: `backend/src/crm/crm-sync.job.spec.ts`, `backend/src/crm/aniversario.job.spec.ts`

**Interfaces:**
- Consumes: `CrmSyncService.sincronizarLead` (Task 8), `OptoutService.gerarLink` (Task 6), `EmailService.enviarAniversario` (Task 7), `hojeEmSaoPaulo`, `fazAniversarioEm` (Task 2).
- Produces:
  - `CrmSyncJob.executar(limite = 100): Promise<{ ok: number; ignorados: number; erros: number }>` — busca leads com `crmSyncedAt = null` ou `crmSyncedAt < updatedAt`, ordem `updatedAt asc`, até `limite`, processando **em série** com pausa de 600 ms entre chamadas (limite de 2 req/s do Resend); `@Cron('*/10 * * * *')` chama `executar()`; não roda se `RESEND_FULL_API_KEY` ausente (log de aviso); trava em memória para impedir execuções sobrepostas.
  - `AniversarioJob.executar(agora = new Date()): Promise<{ enviados: number; pulados: number; erros: number }>` — `@Cron('0 8,12,16 * * *', { timeZone: 'America/Sao_Paulo' })`; seleciona leads com `dataNascimento` não nulo, `marketingOptOutAt` nulo e e-mail válido; filtra com `fazAniversarioEm`; para cada um, `prisma.emailEnvio.create({ leadId, tipo:'aniversario', ano })` (violação de unicidade `P2002` = já enviado → pula); envia; sucesso grava `resendId`; falha apaga o registro (retenta na próxima rodada). Se `ANIVERSARIO_TEST_RECIPIENT` estiver definido, **todos** os envios vão para esse endereço (modo de teste do primeiro dia) e o registro de `EmailEnvio` não é criado.
  - `backend/scripts/crm-backfill.ts`: roda `CrmSyncJob.executar` em laço até não restar lead pendente (usa `NestFactory.createApplicationContext(AppModule)`); uso: `npx ts-node scripts/crm-backfill.ts`.

- [ ] **Step 1: Testes do sync job:** com 3 leads (um sem e-mail, um ok, um cujo cliente rejeita), `executar` devolve `{ok:1, ignorados:1, erros:1}` e processa os três mesmo com erro no terceiro; segunda chamada simultânea é descartada pela trava.
- [ ] **Step 2: Testes do aniversário job:** lead nascido em 17/05 com `agora` = 17/05 → 1 envio e 1 `emailEnvio.create`; segunda execução no mesmo dia (create lança `P2002`) → 0 envios; lead com `marketingOptOutAt` não aparece na consulta; status `CANCELADO` **é** enviado; nascido em 29/02 com `agora` = 28/02/2027 → envia, com `agora` = 01/03/2027 não; `enviarAniversario` retornando `success:false` → `emailEnvio.delete` chamado e `erros:1`; com `ANIVERSARIO_TEST_RECIPIENT=teste@trf.com` o `to` é sempre esse endereço e `emailEnvio.create` não é chamado.
- [ ] **Step 3:** `npx jest src/crm` → FAIL.
- [ ] **Step 4: Implementar** os dois jobs e o script; instalar `@nestjs/schedule` e registrar `ScheduleModule.forRoot()`.
- [ ] **Step 5:** `npx jest src/crm` → PASS; `npm run build`.
- [ ] **Step 6: Commit:** `git add backend/package.json backend/package-lock.json backend/src/crm backend/scripts && git commit -m "feat: jobs de sync e aniversario automatico"`

### Task 10: Campo de data de nascimento no frontend

**Files:**
- Modify: `frontend/src/app/dashboard/clientes/novo/page.tsx` (estado `formData` ~linha 18; campo ao lado de `telefone` ~linha 160)
- Modify: `frontend/src/app/dashboard/clientes/[id]/editar/page.tsx`
- Modify: `frontend/src/app/dashboard/clientes/[id]/page.tsx` (exibir a data formatada `dd/mm/aaaa`)
- Test: validação manual com `preview_start` (o projeto não tem testes de componente para estas telas)

**Interfaces:**
- Consumes: `POST /leads` e `PUT /leads/:id` com `dataNascimento?: string | null` (Task 1).

- [ ] **Step 1:** Adicionar `dataNascimento: ""` ao estado e um `<input type="date">` com rótulo "Data de nascimento" no padrão visual dos campos vizinhos; enviar `dataNascimento || undefined` ao criar e `dataNascimento || null` ao editar; pré-preencher na edição cortando `lead.dataNascimento` em `YYYY-MM-DD` (`slice(0,10)`, sem passar por `new Date` para não deslocar o dia por fuso).
- [ ] **Step 2:** Na tela de detalhe, mostrar "Nascimento: dd/mm/aaaa" quando existir, formatando por `split('-')` (sem `Date`).
- [ ] **Step 3: Verificar** no navegador (backend e frontend locais): criar cliente com 17/05/1990, reabrir, editar para vazio e salvar; conferir que a data não anda um dia para trás.
- [ ] **Step 4: Commit** (caminhos explícitos; nos três arquivos já modificados pelo dono, usar `git add -p` e incluir só os hunks desta tarefa): `git commit -m "feat: campo de data de nascimento no cadastro de cliente"`

### Task 11: Webhook do Resend convergindo o descadastro

**Files:**
- Create: `backend/src/crm/resend-webhook.controller.ts`
- Test: `backend/src/crm/resend-webhook.controller.spec.ts`

**Interfaces:**
- Consumes: `OptoutService.descadastrar` (Task 6).
- Produces: `POST /public/resend/webhook` (`@Public()`, corpo cru para verificar a assinatura Svix com `RESEND_WEBHOOK_SECRET` via `resend.webhooks.verify`); em evento de contato atualizado com `unsubscribed: true`, localiza o lead por e-mail (case-insensitive) e chama `descadastrar`; assinatura inválida → `401`; evento sem lead correspondente → `200` sem ação. Confirmar nos docs do Resend o nome exato do evento de contato e o formato do payload antes de codar.
- Nova variável: `RESEND_WEBHOOK_SECRET`.

- [ ] **Step 1: Testes:** assinatura inválida → `UnauthorizedException`; payload de descadastro de `maria@x.com` com lead existente → `descadastrar` chamado com o id do lead; sem lead → nenhuma chamada.
- [ ] **Step 2:** `npx jest src/crm/resend-webhook.controller.spec.ts` → FAIL.
- [ ] **Step 3: Implementar** o controller (habilitar `rawBody` só para esta rota conforme o padrão do Nest 11) e registrar no `CrmModule`.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit:** `git add backend/src/crm && git commit -m "feat: webhook do Resend sincroniza descadastro"`

### Task 12: Variáveis de ambiente e roteiro de entrada em produção

**Files:**
- Modify: `backend/.env.example` (adicionar `RESEND_FULL_API_KEY`, `RESEND_MARKETING_FROM`, `RESEND_WEBHOOK_SECRET`, `BACKEND_PUBLIC_URL`, `ANIVERSARIO_TEST_RECIPIENT`, comentando o propósito de cada)
- Create: `docs/superpowers/specs/2026-12-03-crm-email-rollout.md` (roteiro curto)

- [ ] **Step 1:** Atualizar `.env.example` (sem valores reais).
- [ ] **Step 2:** Escrever o roteiro, nesta ordem: (1) dono cria a chave de acesso total na conta Resend da TRF e define as variáveis no Railway; (2) aplicar a migração; (3) rodar `crm-backfill.ts`; (4) conferir contatos e segmentos no painel do Resend; (5) ativar `ANIVERSARIO_TEST_RECIPIENT` com o e-mail do dono por 1 dia e conferir o envio; (6) remover a variável de teste; (7) cadastrar o webhook no Resend apontando para `/public/resend/webhook`.
- [ ] **Step 3: Commit:** `git add backend/.env.example docs/superpowers/specs/2026-12-03-crm-email-rollout.md && git commit -m "docs: variaveis e roteiro de entrada do CRM de e-mail"`

---

**Ordem de execução:** 2 → 1 → 3 → 4 → 5 (aprovação do dono) → 6 → 7 → 8 → 9 → 10 → 11 → 12. Tasks 10 e 11 são independentes entre si.
