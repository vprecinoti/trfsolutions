# CRM de e-mail (Resend) + aniversário automático + layouts padrão — Design

Data: 2026-12-03 · Status: aguardando aprovação · Projeto 1 de 2 (o projeto 2, MCP com Gemini, é tratado depois e separado).

## Intenção e porquê

A TRF quer se comunicar com a base de clientes da plataforma (newsletter, mensagem de aniversário, futuras campanhas) sem montar cada envio na mão. Para isso os clientes da plataforma (`Lead`) viram contatos no Resend, e todo e-mail de marketing usa um padrão visual único da plataforma, em duas versões: fundo branco e fundo azul. O aniversário é um e-mail padrão da plataforma, enviado sozinho todo ano; não depende de pedido de ninguém.

## Objetivos

1. Todo cliente com e-mail vira (e se mantém atualizado como) contato no Resend, com segmentos por status.
2. Campo de data de nascimento no cliente, preenchível na plataforma.
3. E-mail de aniversário automático, diário, para todos os clientes com data de nascimento e e-mail, sem duplicar no mesmo ano.
4. Dois layouts base (claro e azul) usados por aniversário, newsletter e tudo o que for marketing daqui para frente.
5. Link de descadastro funcional em todo e-mail de marketing; quem sair nunca mais recebe marketing.

## Não objetivos

- MCP/Gemini (projeto 2).
- Migrar os e-mails transacionais atuais (boas-vindas, reunião, formulário, contrato) para os novos layouts. Ficam como estão, a menos que o dono peça depois.
- Editor visual de newsletter dentro da plataforma, agendamento de campanhas, métricas. O envio de newsletter por enquanto é feito pelo Resend (broadcast) usando o layout e o segmento.

## Anti-objetivos (seria falha mesmo funcionando)

- Mandar marketing para quem se descadastrou.
- Mandar o mesmo aniversário duas vezes, ou na data errada por causa de fuso horário.
- Sincronizar clientes da TRF para a conta Affify (conta errada).

## Restrições e fatos do projeto

- Backend NestJS + Prisma; `Lead` em `backend/prisma/schema.prisma` não tem data de nascimento nem controle de descadastro.
- Envio hoje: `backend/src/email/email.service.ts`, com `RESEND_API_KEY` **restrita a envio** (a API recusa listar domínios). Remetente atual: `TRF Solutions <contato@noreply.trfsolutions.com.br>`. Contatos/segmentos exigem chave de **acesso total** da conta Resend da TRF.
- A conta Resend conectada às ferramentas da sessão é a do Affify (domínio `affify.app`) e não deve ser usada para este projeto.
- Status do `Lead`: automático até `PROPOSTA_ACEITA` (formulário, ZapSign); `PAGAMENTO_PENDENTE`, `ATIVO`, `INATIVO`, `CANCELADO` são manuais (consultor/admin, `LeadsService.updateStatus`).
- Identidade visual: azul `#2563eb` (`--primary` em `frontend/src/app/globals.css`), logo `https://app.trfsolutions.com.br/trf-logo.png`; `base.template.ts` atual é escuro.
- Não há agendador no backend hoje (sem `@nestjs/schedule`).
- Clientes existentes não têm data de nascimento: o aniversário só funciona para quem tiver o campo preenchido; é preciso preencher aos poucos (cadastro/edição, formulário).

## Abordagens consideradas

- **A (escolhida pelo dono):** backend da plataforma como fonte de verdade (sync por job + cron de aniversário no próprio backend), layouts no código, Resend como motor de envio e de audiência. Mais controle; cabe com o MCP depois.
- **B:** só o MCP oficial do Resend direto no Gemini, layouts guardados no Resend. Mais rápido, mas sem regra nossa, sem confirmação de envio e layout fora do código.
- **C:** tela "Comunicação" na plataforma sem MCP. Seguro, mas não entrega o "peço e ele manda".

Escolhida: A, em fases. O MCP (projeto 2) vem depois, em cima do que este projeto entregar.

## Design

### 1. Dados
- `Lead.dataNascimento DateTime? @map("data_nascimento")` (guardar só a data, sem hora; tratar como data civil).
- `Lead.marketingOptOutAt DateTime? @map("marketing_opt_out_at")` — preenchido no descadastro.
- Tabela `EmailEnvio` (registro de envios de marketing): `leadId`, `tipo` (ex.: `aniversario`), `ano`, `resendId`, `createdAt`, único em (`leadId`, `tipo`, `ano`). Garante um aniversário por cliente por ano.
- Campo "Data de nascimento" no cadastro/edição de cliente (telas `clientes/novo` e `clientes/[id]/editar`) e opcional no formulário.

### 2. Sync Lead → Resend
- Serviço novo (`CrmSyncService`) com chave de acesso total (variável separada, ex.: `RESEND_FULL_API_KEY`, para não ampliar a permissão da chave de envio).
- Cada `Lead` com e-mail vira contato: `email`, nome, e propriedades `status`, `cidade`, `estado`, `origem`, `data_nascimento` (criadas no Resend se não existirem).
- Carga inicial: comando/rotina única que percorre todos os leads; depois, atualização a cada criação/edição de lead ou troca de status (sem derrubar a operação se o Resend falhar: registrar erro e seguir).
- Segmentos no Resend por status: ativos (`ATIVO`), em negociação (`FORMULARIO_PREENCHIDO`, `PROPOSTA_ENVIADA`, `PROPOSTA_ACEITA`, `PAGAMENTO_PENDENTE`), inativos (`INATIVO`), cancelados (`CANCELADO`), novos (`NOVO`). Contato muda de segmento quando o status muda.
- Contato descadastrado no Resend ⇒ `marketingOptOutAt` no lead (e vice-versa).

### 3. Layouts
- `emailLayout({ tema: 'claro' | 'azul', conteudo })` em `backend/src/email/templates/`, no padrão dos templates existentes (HTML com estilos inline, largura 600px, compatível com clientes de e-mail).
  - Claro: fundo branco, texto escuro, destaques azul `#2563eb`.
  - Azul: fundo azul da marca, texto branco, botões brancos.
  - Ambos: logo TRF no cabeçalho, rodapé padrão da TRF com link de descadastro.
- Blocos reutilizáveis para a newsletter (título, texto, imagem, botão) que compõem `conteudo`.
- Templates concretos: `aniversario` e `newsletter`. Antes de ligar o envio real, gerar os dois temas em HTML estático para o dono aprovar visualmente.

### 4. Aniversário automático
- Rotina diária às 8h no fuso `America/Sao_Paulo`. Seleciona leads com `dataNascimento` com dia/mês de hoje, e-mail válido e sem `marketingOptOutAt`, **todos os status** (decisão do dono: "envia para todos"), inclusive `INATIVO` e `CANCELADO`.
- Antes de enviar, grava em `EmailEnvio` (a unicidade impede duplicar mesmo com duas instâncias rodando); depois envia pelo `EmailService` e guarda o `resendId`. Falha de envio apaga/ marca o registro para nova tentativa no mesmo dia.
- Nascidos em 29/02: enviar em 28/02 em anos não bissextos.
- Primeiro dia em produção: modo de teste que manda só para o e-mail do dono antes de liberar para a base.

### 5. Descadastro
- Link no rodapé aponta para endpoint público da plataforma (token assinado por lead) que marca `marketingOptOutAt` e remove/descadastra o contato no Resend; página simples de confirmação. Nas newsletters enviadas como broadcast do Resend, vale também o descadastro nativo do Resend; os dois caminhos convergem no mesmo estado.

## Decisões do dono (registradas como ditas)

- Dois layouts padrão: fundo branco e fundo azul, usados sempre.
- Aniversário é e-mail padrão da plataforma, automático.
- Aniversário vai para todos os clientes (não só ativos).
- MCP/Gemini é um projeto separado.

## Escolhas minhas (podem ser revistas)

- Segmentos por status como descritos acima.
- 8h Brasília como horário do aniversário.
- Chave Resend separada (acesso total) só para o sync.
- Descadastro próprio + nativo do Resend convergindo.
- Aniversariantes de 29/02 em 28/02.
- Modo de teste no primeiro dia.
- Não migrar os templates transacionais atuais.

## Pendências do dono antes de construir

- Criar chave de **acesso total** na conta Resend **da TRF** e colocá-la no `.env`/Railway (o valor não precisa ser enviado a mim).
- Confirmar o domínio/remetente a usar nos e-mails de marketing (o atual é `contato@noreply.trfsolutions.com.br`).
- Aprovar visualmente os dois layouts (será gerada uma prévia antes de ligar o envio).

## Fica a cargo de quem construir

- Escolha do agendador (`@nestjs/schedule` ou cron externo da hospedagem), desde que a unicidade em `EmailEnvio` valha.
- Formato exato do token de descadastro e das telas de confirmação.
- Texto da mensagem de aniversário (com revisão do dono) e conteúdo inicial da newsletter.
- Estratégia de preenchimento retroativo das datas de nascimento (importação em planilha, preenchimento manual ou ambos).

## Riscos

- Sem data de nascimento cadastrada, ninguém recebe aniversário; a cobertura cresce com o preenchimento.
- Enviar marketing a `INATIVO`/`CANCELADO` aumenta risco de reclamação/spam; o descadastro funcional e o registro de consentimento (`consentAcceptedAt` já existe no lead) mitigam, mas vale revisar a base legal (LGPD) antes de enviar newsletter em massa.
