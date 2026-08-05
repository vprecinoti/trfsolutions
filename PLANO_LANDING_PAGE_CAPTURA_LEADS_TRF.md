# Plano — Landing Page de Captura de Leads da TRF Finance

## Objetivo

Criar uma landing page pública dentro da plataforma TRF, inspirada na jornada de conversão do Meu Planejador e visualmente alinhada ao site TRF Finance.

O fluxo deve:

1. apresentar a proposta de Planejamento Financeiro 360º;
2. coletar o contexto do visitante em três etapas;
3. cadastrar o contato na tabela atual de leads da plataforma;
4. enviar uma notificação por e-mail usando o Resend já configurado;
5. preservar respostas, consentimento e UTMs para um CRM futuro;
6. não criar um novo painel de CRM neste momento.

## Referências analisadas

- estrutura e jornada: `https://meuplanejador.com/p/trf`;
- identidade e posicionamento: `https://trfsolutions.com.br/financas/index.html`.

## Arquitetura adotada

### Frontend

- rota pública: `/planejamento-financeiro`;
- Next.js App Router;
- landing responsiva com identidade TRF Finance;
- formulário em três etapas;
- captura de UTMs e referrer;
- identificador único por submissão;
- validação por etapa;
- estados de carregamento, erro e sucesso;
- nenhuma credencial exposta no navegador.

### Backend

- endpoint: `POST /public/leads/financial-planning`;
- rota marcada como pública no NestJS;
- limite de cinco solicitações por IP a cada hora;
- validação e remoção de campos inesperados pelo `ValidationPipe` global;
- honeypot contra robôs;
- cadastro idempotente com `submissionId`;
- status inicial `NOVO`;
- envio de notificação pelo `EmailService` existente.

### Banco de dados

A tabela `leads` recebe:

- nome;
- e-mail;
- WhatsApp;
- cidade;
- responsável;
- origem da captação;
- consentimento;
- identificador da submissão;
- respostas do formulário;
- UTMs, página e referrer.

Os novos campos ficam opcionais para não alterar os leads já existentes.

## Responsável pelo lead

O backend procura o usuário configurado em `PUBLIC_LEAD_OWNER_EMAIL`.

Se a variável não estiver definida ou o usuário não estiver ativo, o sistema usa o primeiro administrador ativo da plataforma. Assim, o lead nunca é criado sem dono e continua respeitando a separação atual por usuário.

## Notificação por e-mail

O destinatário é configurado em `LEAD_NOTIFICATION_TO`. Sem essa variável, o e-mail é enviado ao responsável pelo lead.

A notificação contém:

- nome, e-mail e WhatsApp;
- link direto para o WhatsApp;
- cidade e preferência de atendimento;
- objetivo, renda, desafio e urgência;
- experiência anterior;
- mensagem opcional;
- UTMs e origem;
- ID do registro criado na plataforma.

O `reply-to` é configurado com o e-mail do visitante.

## Estrutura de conteúdo

1. hero com proposta de valor e CTA;
2. diferenciais da TRF;
3. apresentação de Thiago Faria, com os seis pilares e os diferenciais da consultoria;
4. especialidades e áreas de atuação;
5. benefícios de ter um planejador;
6. tecnologia Vista, com painel, aplicativo e recursos de acompanhamento;
7. processo em três passos;
8. perguntas frequentes;
9. formulário de diagnóstico;
10. rodapé institucional.

Essa organização preserva os blocos e a copy do perfil de referência, mas os
encaixa nas seções já existentes e mantém a identidade visual própria da TRF.

## Formulário

### Etapa 1 — Contato

- nome completo;
- e-mail;
- WhatsApp.

### Etapa 2 — Momento

- principal objetivo;
- faixa de renda;
- cidade/UF;
- preferência de atendimento.

### Etapa 3 — Perfil

- maior desafio atual;
- experiência anterior com planejamento;
- urgência;
- mensagem opcional;
- consentimento para contato.

## Segurança e confiabilidade

- validação no frontend e no backend;
- sanitização de todos os valores usados no template de e-mail;
- rate limit no endpoint;
- honeypot invisível;
- `submissionId` único e `upsert` para impedir duplicidade;
- dados pessoais omitidos dos logs operacionais;
- sucesso exibido somente após cadastro e notificação aceitos;
- nova tentativa reaproveita o mesmo lead caso apenas o e-mail falhe.

## Variáveis necessárias

```env
PUBLIC_LEAD_OWNER_EMAIL=admin@thiagoplatform.com
LEAD_NOTIFICATION_TO=finance@trfsolutions.com.br
```

As variáveis existentes `RESEND_API_KEY` e `RESEND_FROM_EMAIL` continuam sendo reutilizadas.

## Publicação

Antes de publicar:

1. revisar copy, credenciais e foto com o cliente;
2. confirmar o usuário responsável;
3. confirmar o destinatário da notificação;
4. aplicar a migração `20260805000000_add_public_lead_capture`;
5. configurar as duas variáveis no backend;
6. publicar backend e frontend;
7. fazer um envio controlado em produção;
8. confirmar o registro em Clientes e o recebimento do e-mail.

## Fora do escopo atual

- funil visual de CRM;
- distribuição automática de leads;
- automações de WhatsApp;
- sequência de e-mails;
- pontuação comercial;
- captura de abandono parcial;
- agenda automática;
- publicação sem autorização separada.

## Situação da implementação local

- estrutura frontend criada;
- endpoint público criado;
- cadastro na tabela de leads criado;
- template de e-mail criado;
- migração criada;
- testes unitários do fluxo criados;
- build do frontend e backend validado;
- landing validada no navegador em desktop e celular;
- publicação e migração do banco de produção ainda não executadas.
