"use client";

import Image from "next/image";
import { FormEvent, useRef, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  HelpCircle,
  MessageCircle,
  Monitor,
  Phone,
  Plane,
  Quote,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import styles from "./page.module.css";

const WHATSAPP_PHONE = process.env.NEXT_PUBLIC_WHATSAPP_PHONE || "5516997000000";

const WHATSAPP_MESSAGES = {
  hero: "Olá Thiago, vi seu site e quero entender melhor como funciona o seu diagnóstico financeiro.",
  dados: "Olá Thiago, vi os dados sobre a realidade financeira no Brasil e me preocupei. Preciso de ajuda urgente para organizar minhas finanças.",
  pilares: "Olá Thiago, li sobre a sua metodologia 360º e quero saber como ela se aplica ao meu caso.",
  depoimentos: "Olá Thiago, vi os resultados dos seus clientes no site e quero ter esses mesmos resultados. Como começamos?",
  rodape: "Olá Thiago, li todo o site e estou pronto para agendar meu diagnóstico financeiro. Vamos conversar?",
  floating: "Olá Thiago, vi seu site e gostaria de falar com um especialista sobre o planejamento financeiro.",
};

function getWhatsAppUrl(message: string) {
  const cleanPhone = WHATSAPP_PHONE.replace(/\D/g, "");
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

type FormData = {
  name: string;
  email: string;
  phone: string;
  goal: string;
  incomeRange: string;
  city: string;
  servicePreference: string;
  challenge: string;
  previousPlanning: string;
  urgency: string;
  message: string;
  consent: boolean;
  website: string;
};

const initialForm: FormData = {
  name: "",
  email: "",
  phone: "",
  goal: "",
  incomeRange: "",
  city: "",
  servicePreference: "online",
  challenge: "",
  previousPlanning: "",
  urgency: "",
  message: "",
  consent: false,
  website: "",
};

const statsData = [
  {
    number: "15%",
    title: "Reserva de Emergência",
    text: "Apenas 15% dos brasileiros possuem segurança financeira através de uma reserva de emergência.",
    highlight: "85% vulneráveis",
  },
  {
    number: "10%",
    title: "Investimento Mensal",
    text: "Apenas 10% investem mensalmente em seus objetivos de longo prazo.",
    highlight: "90% sem foco futuro",
  },
  {
    number: "1%",
    title: "Aposentadoria com Padrão",
    text: "Apenas 1% da população brasileira consegue manter o padrão de vida ao se aposentar.",
    highlight: "99% dependentes",
  },
];

const challengesData = [
  {
    icon: HelpCircle,
    title: "Falta de Conhecimento",
    text: "Sem base técnica, você perde oportunidades valiosas e cai em ciladas do mercado tradicional.",
  },
  {
    icon: ShieldAlert,
    title: "Insegurança",
    text: "O medo de errar paralisa sua tomada de decisão e impede seu patrimônio de evoluir.",
  },
  {
    icon: Clock,
    title: "Falta de Tempo",
    text: "Parar de perder dinheiro por falta de tempo é o seu primeiro grande investimento.",
    quote: true,
  },
  {
    icon: Compass,
    title: "Inexperiência",
    text: "A dificuldade em navegar pela complexidade do mercado financeiro gera indecisão e perdas.",
  },
];

const philosophyData = [
  {
    phrase: "Pequenos gastos diários cavam grandes buracos no futuro.",
    detail: "Atenção ao fluxo invisível que drena suas conquistas mês a mês.",
  },
  {
    phrase: "Juros compostos: ou você os ganha ou você os paga.",
    detail: "Coloque o tempo e os juros para trabalhar a favor da sua liberdade.",
  },
  {
    phrase: "O melhor investimento é aquele que te deixa dormir em paz.",
    detail: "Rentabilidade sem estratégia vira ansiedade. Clareza traz tranquilidade.",
  },
];

const pillarsAccordionData = [
  {
    id: "fluxo",
    number: "01",
    title: "Fluxo de Caixa",
    summary: "Organização detalhada de entradas e saídas para eliminar desperdícios e fazer sobrar dinheiro todo mês.",
    icon: Wallet,
    details: [
      "Diagnóstico e mapeamento completo das suas fontes de renda e despesas fixas/variáveis.",
      "Identificação de 'vazamentos invisíveis' e eliminação de tarifas e custos desnecessários.",
      "Separação clara entre contas de Pessoa Física (PF) e Pessoa Jurídica (PJ) para empresários.",
      "Estruturação de um orçamento inteligente e sustentável, sem cortes radicais no seu estilo de vida.",
    ],
  },
  {
    id: "risco",
    number: "02",
    title: "Gestão de Risco & Proteção",
    summary: "Blindagem do patrimônio e da sua família contra imprevistos de saúde, invalidez e contingências.",
    icon: ShieldCheck,
    details: [
      "Dimensionamento e estruturação da sua Reserva de Emergência e Oportunidade com liquidez imediata.",
      "Análise técnica e imparcial de apólices de seguro de vida, invalidez e saúde (sem conflito bancário).",
      "Proteção jurídica e patrimonial contra riscos societários e contingências financeiras.",
      "Estruturação de blindagem para garantir que imprevistos nunca destruam o que você construiu.",
    ],
  },
  {
    id: "investimentos",
    number: "03",
    title: "Plano de Investimentos",
    summary: "Alocação estratégica de ativos personalizada para seu perfil e prazos, com 100% de imparcialidade.",
    icon: TrendingUp,
    details: [
      "Auditoria da carteira atual e eliminação de taxas abusivas e produtos de rentabilidade ruim.",
      "Alocação diversificada em Renda Fixa, Ações, Fundos Imobiliários e Ativos Internacionais.",
      "Planejamento de aportes mensais consistentes para potencializar o poder dos juros compostos.",
      "Consultoria isenta: não recebemos comissão sobre produtos indicados, o foco é exclusivamente o seu ganho.",
    ],
  },
  {
    id: "expansao",
    number: "04",
    title: "Expansão Patrimonial",
    summary: "Alavancagem consciente e aquisição inteligente de imóveis e veículos com o menor custo financeiro.",
    icon: Scale,
    details: [
      "Estratégia para compra e troca de imóveis e veículos sem recorrer a juros abusivos de financiamento.",
      "Uso estruturado e planejado de consórcios com análise estatística de lances e contemplação.",
      "Avaliação técnica de oportunidades na economia real e ativos geradores de renda passiva.",
      "Eficiência tributária para redução legal de impostos sobre ganho de capital e transferências.",
    ],
  },
  {
    id: "milhas",
    number: "05",
    title: "Gestão e Alavancagem de Milhas",
    summary: "Transformação de gastos do dia a dia em viagens de alto padrão ou geração de renda extra.",
    icon: Plane,
    details: [
      "Otimização do portfólio de cartões de crédito para maximizar acúmulo de pontos e benefícios (salas VIP e seguros).",
      "Estratégias de transferências bonificadas com bônus de até 100% para programas aéreos.",
      "Emissão inteligente de passagens nacionais e internacionais com economia de até 70%.",
      "Monetização e venda legal de milhas para criação de uma linha de receita passiva adicional.",
    ],
  },
  {
    id: "aposentadoria",
    number: "06",
    title: "Planejamento de Aposentadoria",
    summary: "Construção de independência financeira com renda passiva previsível e sucessão tranquila.",
    icon: Sparkles,
    details: [
      "Cálculo matemático do patrimônio necessário para alcançar a sua liberdade financeira no prazo desejado.",
      "Escolha técnica entre PGBL e VGBL para aproveitar até 12% de dedução fiscal no Imposto de Renda.",
      "Estruturação de carteira previdenciária geradora de dividendos e renda perpétua.",
      "Planejamento sucessório antecipado para evitar conflitos familiares e custos excessivos de inventário.",
    ],
  },
];

const testimonialsData = [
  {
    id: "01",
    tag: "Patrimônio",
    author: "Empresário · São Paulo/SP",
    text: "Em apenas 6 meses de consultoria, o Thiago mudou o jogo para mim. Eu saí de um cenário de dívidas para a construção de um patrimônio de",
    highlight: "2 milhões de reais",
    continuation: ".",
  },
  {
    id: "02",
    tag: "Estratégia & Sonhos",
    author: "Médica · Ribeirão Preto/SP",
    text: "Graças às estratégias tributárias personalizadas, recebi uma",
    highlight: "restituição inesperada de Imposto de Renda",
    continuation: " e consegui realizar o sonho de viajar para Portugal sem comprometer meu futuro.",
  },
  {
    id: "03",
    tag: "Juros & Economia",
    author: "Executivo de TI · Curitiba/PR",
    text: "Eu pagava cerca de",
    highlight: "2 mil reais por mês só em juros",
    continuation: " de cheque especial. Com a consultoria, em apenas 6 meses, não só parei de pagar juros como passei a guardar dinheiro todos os meses.",
  },
  {
    id: "04",
    tag: "Auditoria Bancária",
    author: "Advogado · Rio de Janeiro/RJ",
    text: "O banco que eu tinha relacionamento de anos me cobrava anuidade, tarifas, seguros e investimentos com rentabilidade ruim e eu nem fazia ideia! Só no primeiro mês, o Thiago abriu meus olhos e me mostrou tudo. Conseguimos uma liberação de",
    highlight: "5 mil reais no meu fluxo mensal",
    continuation: " só ajustando isso.",
  },
  {
    id: "05",
    tag: "Tempo & Tecnologia",
    author: "Consultora · Belo Horizonte/MG",
    text: "Eu perdia mais de",
    highlight: "2 horas por semana alimentando planilhas complexas",
    continuation: ". Com o aplicativo que o Thiago disponibiliza, hoje em apenas ",
    highlight2: "10 minutos",
    continuation2: " eu tenho a visão completa de toda a minha vida financeira.",
  },
];

const technologyFeatures = [
  {
    icon: BarChart3,
    title: "Orçamento Inteligente",
    text: "Controle e categorize receitas, despesas e investimentos em tempo real.",
  },
  {
    icon: Smartphone,
    title: "App no Seu Bolso",
    text: "Acompanhe a evolução do seu patrimônio e metas de qualquer lugar pelo celular.",
  },
  {
    icon: Monitor,
    title: "Painel 360° Completo",
    text: "Visão consolidada de todas as suas contas, aplicações e projetos de vida.",
  },
  {
    icon: Zap,
    title: "Planejamento Ativo",
    text: "Seu planejador usa a tecnologia para orientações rápidas e decisões data-driven.",
  },
];

const faqs = [
  {
    q: "Como funciona a consultoria financeira 360º?",
    a: "É um acompanhamento consultivo e imparcial estruturado em 6 pilares: Fluxo de Caixa, Gestão de Risco, Investimentos, Expansão, Milhas e Aposentadoria. Diagnosticamos seu momento atual e desenhamos um plano personalizado com reuniões estratégicas e suporte contínuo.",
  },
  {
    q: "A consultoria tem conflito de interesse com bancos?",
    a: "Não! A TRF Solutions não comercializa produtos financeiros com comissões ocultas. Nosso modelo é 100% consultivo: trabalhamos ao seu lado, analisando as melhores opções do mercado para o seu objetivo.",
  },
  {
    q: "Preciso ter muito dinheiro acumulado para começar?",
    a: "Não. O planejamento começa organizando sua realidade atual — quer você esteja organizando dívidas, construindo a primeira reserva ou já gerindo um patrimônio expressivo.",
  },
  {
    q: "Como é feito o atendimento?",
    a: "O atendimento é 100% flexível: pode ser realizado de forma online em todo o Brasil (e exterior) por videoconferência com suporte digital, ou presencialmente em locais confirmados pela equipe.",
  },
  {
    q: "O planejador tem acesso direto às minhas contas bancárias?",
    a: "De forma alguma. O controle e as decisões finais de movimentação permanecem 100% com você. A TRF orienta a estratégia, indica o caminho e acompanha os resultados.",
  },
];

function onlyDigits(value: string) {
  return value.replace(/\D/g, "").slice(0, 11);
}

function formatPhone(value: string) {
  const digits = onlyDigits(value);
  if (!digits) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export default function LandingPage() {
  const [openAccordion, setOpenAccordion] = useState<string | null>("fluxo");
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormData>(initialForm);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [heroError, setHeroError] = useState("");
  const submissionId = useRef<string | null>(null);

  const toggleAccordion = (id: string) => {
    setOpenAccordion((current) => (current === id ? null : id));
  };

  const update = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (status === "error") setStatus("idle");
    if (heroError) setHeroError("");
  };

  const continueFromHero = (event: FormEvent) => {
    event.preventDefault();
    const contactIsValid =
      form.name.trim().length >= 2 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) &&
      onlyDigits(form.phone).length >= 10;

    if (!contactIsValid) {
      setHeroError("Preencha nome, e-mail e WhatsApp corretamente.");
      return;
    }

    setStep(2);
    setStatus("idle");
    document.getElementById("diagnostico")?.scrollIntoView({ behavior: "smooth" });
  };

  const isStepValid = () => {
    if (step === 1) {
      return (
        form.name.trim().length >= 2 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) &&
        onlyDigits(form.phone).length >= 10
      );
    }
    if (step === 2) {
      return Boolean(
        form.goal && form.incomeRange && form.city.trim() && form.servicePreference,
      );
    }
    return Boolean(
      form.challenge && form.previousPlanning && form.urgency && form.consent,
    );
  };

  const nextStep = () => {
    if (!isStepValid()) {
      setStatus("error");
      setErrorMessage("Preencha corretamente os campos desta etapa para continuar.");
      return;
    }
    setStatus("idle");
    setStep((current) => Math.min(3, current + 1));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isStepValid()) {
      setStatus("error");
      setErrorMessage("Revise os campos obrigatórios antes de enviar.");
      return;
    }

    setStatus("sending");
    setErrorMessage("");

    if (!submissionId.current) submissionId.current = crypto.randomUUID();
    const params = new URLSearchParams(window.location.search);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

    try {
      const response = await fetch(`${apiUrl}/public/leads/financial-planning`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          phone: onlyDigits(form.phone),
          submissionId: submissionId.current,
          landingPage: window.location.href.slice(0, 300),
          referrer: document.referrer.slice(0, 500),
          utm: {
            source: params.get("utm_source") || undefined,
            medium: params.get("utm_medium") || undefined,
            campaign: params.get("utm_campaign") || undefined,
            content: params.get("utm_content") || undefined,
            term: params.get("utm_term") || undefined,
          },
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as
          | { message?: string | { message?: string } }
          | null;
        const message =
          typeof body?.message === "string"
            ? body.message
            : body?.message?.message;
        throw new Error(message || "Não foi possível concluir o envio agora.");
      }

      setStatus("success");
    } catch (error) {
      setStatus("error");
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível concluir o envio. Tente novamente.",
      );
    }
  };

  return (
    <div className={styles.page}>
      {/* Botão Flutuante (Sticky) de WhatsApp */}
      <aside className={styles.floatingWhatsappWrap} aria-label="Atendimento rápido no WhatsApp">
        <a
          href={getWhatsAppUrl(WHATSAPP_MESSAGES.floating)}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.floatingWhatsappBtn}
          title="Fale conosco no WhatsApp"
        >
          <span className={styles.floatingWhatsappPulse} />
          <MessageCircle className={styles.floatingWhatsappIcon} />
          <span className={styles.floatingWhatsappLabel}>Falar no WhatsApp</span>
        </a>
      </aside>

      {/* Header Fixo */}
      <header className={styles.header}>
        <a href="#inicio" className={styles.brand} aria-label="TRF Finance — início">
          <Image
            src="/white.png"
            alt="TRF Solutions"
            width={120}
            height={43}
            priority
            className={styles.brandLogo}
          />
          <span className={styles.brandText}>FINANCE</span>
        </a>
        <div className={styles.headerActions}>
          <a
            href={getWhatsAppUrl(WHATSAPP_MESSAGES.hero)}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.headerCta}
          >
            <Phone size={14} /> Falar com Especialista
          </a>
        </div>
      </header>

      {/* 1. HERO SECTION (Impacto) */}
      <section className={styles.hero} id="inicio">
        <div className={styles.gridLines} />
        <div className={styles.heroGlow} />
        <div className={styles.container}>
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>CONSULTORIA 360º · SEM CONFLITO BANCÁRIO</p>
              <h1>
                Dinheiro não compra felicidade, mas compra a <span>liberdade</span> de escolher como você vai viver o seu amanhã.
              </h1>
              <p className={styles.heroText}>
                A consultoria 360º que organiza, protege e expande o seu patrimônio. Sem conflitos de interesse bancário, apenas o plano exato para o seu objetivo.
              </p>
              
              <div className={styles.heroActions}>
                <a
                  href={getWhatsAppUrl(WHATSAPP_MESSAGES.hero)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.primaryButton}
                >
                  <MessageCircle size={20} /> Quero meu diagnóstico financeiro
                </a>
                <a href="#pilares" className={styles.secondaryButton}>
                  Conhecer os pilares 360º <ArrowRight size={17} />
                </a>
              </div>

              <div className={styles.heroSupportPhrase}>
                <Sparkles size={18} />
                <span>Você trabalha para viver ou vive para trabalhar?</span>
              </div>
            </div>

            <div className={styles.heroFormWrap}>
              <form className={styles.heroFormCard} onSubmit={continueFromHero} noValidate>
                <div className={styles.heroFormHeader}>
                  <p className={styles.formKicker}>DIAGNÓSTICO INICIAL</p>
                  <span className={styles.heroFormBadge}>360º</span>
                </div>
                <h2>Vamos começar?</h2>
                <p>Preencha os dados e receba uma análise personalizada da sua situação.</p>
                <label>
                  Nome completo
                  <input
                    value={form.name}
                    onChange={(e) => update("name", e.target.value)}
                    placeholder="Seu nome"
                    autoComplete="name"
                    required
                  />
                </label>
                <label>
                  E-mail
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                    placeholder="voce@email.com"
                    autoComplete="email"
                    required
                  />
                </label>
                <label>
                  WhatsApp
                  <input
                    type="tel"
                    value={formatPhone(form.phone)}
                    onChange={(e) => update("phone", onlyDigits(e.target.value))}
                    placeholder="(00) 00000-0000"
                    autoComplete="tel"
                    required
                  />
                </label>
                {heroError && (
                  <p className={styles.heroFormError} role="alert">
                    {heroError}
                  </p>
                )}
                <button type="submit" className={styles.formSubmit}>
                  Continuar diagnóstico <ArrowRight size={18} />
                </button>
                <small>
                  <ShieldCheck /> Seus dados ficam 100% protegidos e confidenciais.
                </small>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      <section className={styles.trustBar} aria-label="Diferenciais da consultoria TRF">
        <div className={styles.container}>
          <div className={styles.trustGrid}>
            <div>
              <ShieldCheck />
              <div>
                <strong>Imparcialidade Total</strong>
                <span>Zero comissão de bancos ou corretoras</span>
              </div>
            </div>
            <div>
              <Compass />
              <div>
                <strong>Plano Sob Medida</strong>
                <span>Estratégia desenhada para o seu momento</span>
              </div>
            </div>
            <div>
              <BarChart3 />
              <div>
                <strong>Acompanhamento 360º</strong>
                <span>Tecnologia de ponta e suporte constante</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. O CHOQUE DE REALIDADE (Dados) */}
      <section className={styles.dataSection} id="dados">
        <div className={styles.container}>
          <div className={styles.sectionHeaderCenter}>
            <p className={styles.blueEyebrow}>O CHOQUE DE REALIDADE</p>
            <h2>A maioria das pessoas está caminhando no escuro. Onde você está?</h2>
            <p className={styles.sectionLead}>
              Estatísticas mostram que a falta de planejamento estruturado compromete o futuro da esmagadora maioria dos brasileiros.
            </p>
          </div>

          <div className={styles.statsGrid}>
            {statsData.map((stat) => (
              <article className={styles.statCard} key={stat.number}>
                <div className={styles.statNumberWrap}>
                  <span className={styles.statNumber}>{stat.number}</span>
                  <span className={styles.statBadge}>{stat.highlight}</span>
                </div>
                <h3 className={styles.statTitle}>{stat.title}</h3>
                <p className={styles.statText}>{stat.text}</p>
              </article>
            ))}
          </div>

          <div className={styles.quoteBridgeBox}>
            <p className={styles.quoteBridgeText}>
              &ldquo;Não planejamos fracassar, mas fracassamos por não planejar.&rdquo;
            </p>
            <a
              href={getWhatsAppUrl(WHATSAPP_MESSAGES.dados)}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.sectionCtaButton}
            >
              <MessageCircle size={19} /> Preciso organizar minhas finanças agora
            </a>
          </div>
        </div>
      </section>

      {/* 3. O DESAFIO (Diagnóstico do Brasileiro) */}
      <section className={styles.challengesSection}>
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <p className={styles.blueEyebrow}>O DESAFIO</p>
            <h2>Por que você se sente travado nas suas finanças?</h2>
            <p>
              Entenda os principais gargalos que impedem pessoas e famílias qualificadas de multiplicar e proteger seu patrimônio.
            </p>
          </div>

          <div className={styles.challengesGrid}>
            {challengesData.map(({ icon: Icon, title, text, quote }) => (
              <article
                className={`${styles.challengeCard} ${quote ? styles.challengeCardHighlight : ""}`}
                key={title}
              >
                <div className={styles.challengeIconWrap}>
                  <Icon size={24} />
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FILOSOFIA TRF (Mentalidade) */}
      <section className={styles.philosophySection}>
        <div className={styles.container}>
          <div className={styles.sectionHeaderCenter}>
            <p className={styles.blueEyebrow}>FILOSOFIA TRF</p>
            <h2>O nosso norte é a sua tranquilidade.</h2>
            <p className={styles.sectionLead}>
              Princípios inegociáveis para quem busca liberdade financeira sustentável e paz de espírito.
            </p>
          </div>

          <div className={styles.philosophyGrid}>
            {philosophyData.map((item, index) => (
              <div className={styles.philosophyCard} key={index}>
                <Quote className={styles.philosophyQuoteIcon} size={32} />
                <p className={styles.philosophyPhrase}>&ldquo;{item.phrase}&rdquo;</p>
                <span className={styles.philosophyDetail}>{item.detail}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. NOSSA ENTREGA (Pilares com Acordeons) */}
      <section className={styles.pillarsSection} id="pilares">
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <p className={styles.blueEyebrow}>METODOLOGIA 360º</p>
            <h2>O ecossistema 360º de gestão patrimonial.</h2>
            <p>
              Uma metodologia consultiva completa estruturada em 6 macro pilares. Clique em cada pilar para explorar o detalhamento técnico.
            </p>
          </div>

          <div className={styles.accordionContainer}>
            {pillarsAccordionData.map((pillar) => {
              const isOpen = openAccordion === pillar.id;
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.id}
                  className={`${styles.accordionItem} ${isOpen ? styles.accordionItemOpen : ""}`}
                >
                  <button
                    type="button"
                    className={styles.accordionHeader}
                    onClick={() => toggleAccordion(pillar.id)}
                    aria-expanded={isOpen}
                  >
                    <div className={styles.accordionTitleArea}>
                      <span className={styles.accordionNumber}>{pillar.number}</span>
                      <div className={styles.accordionIconBadge}>
                        <Icon size={20} />
                      </div>
                      <div>
                        <h3 className={styles.accordionHeading}>{pillar.title}</h3>
                        <p className={styles.accordionSummary}>{pillar.summary}</p>
                      </div>
                    </div>
                    <div className={styles.accordionChevronWrap}>
                      <ChevronDown
                        size={20}
                        className={`${styles.accordionChevron} ${isOpen ? styles.accordionChevronOpen : ""}`}
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <div className={styles.accordionBody}>
                      <ul className={styles.accordionList}>
                        {pillar.details.map((detail, idx) => (
                          <li key={idx}>
                            <CheckCircle2 size={16} />
                            <span>{detail}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className={styles.pillarsCtaWrap}>
            <a
              href={getWhatsAppUrl(WHATSAPP_MESSAGES.pilares)}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.primaryButton}
            >
              <MessageCircle size={20} /> Falar com Especialista no WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* 6. RESULTADOS REAIS (Prova Social) */}
      <section className={styles.testimonialsSection} id="depoimentos">
        <div className={styles.container}>
          <div className={styles.sectionHeaderCenter}>
            <p className={styles.blueEyebrow}>PROVA SOCIAL</p>
            <h2>Resultados reais de quem decidiu assumir o controle.</h2>
            <p className={styles.sectionLead}>
              Histórias de clientes que transformaram suas finanças com o acompanhamento 360º da TRF.
            </p>
          </div>

          <div className={styles.testimonialsGrid}>
            {testimonialsData.map((item) => (
              <article className={styles.testimonialCard} key={item.id}>
                <div className={styles.testimonialCardTop}>
                  <span className={styles.testimonialBadge}>{item.tag}</span>
                  <div className={styles.starsWrap}>
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className={styles.starIcon}>★</span>
                    ))}
                  </div>
                </div>
                <p className={styles.testimonialText}>
                  &ldquo;{item.text}{" "}
                  <strong className={styles.highlightText}>{item.highlight}</strong>
                  {item.continuation}
                  {item.highlight2 && (
                    <>
                      {" "}
                      <strong className={styles.highlightText}>{item.highlight2}</strong>
                      {item.continuation2}
                    </>
                  )}
                  &rdquo;
                </p>
                <div className={styles.testimonialAuthor}>
                  <div className={styles.authorAvatar}>
                    <Check size={14} />
                  </div>
                  <span>{item.author}</span>
                </div>
              </article>
            ))}
          </div>

          <div className={styles.testimonialsCtaWrap}>
            <a
              href={getWhatsAppUrl(WHATSAPP_MESSAGES.depoimentos)}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.sectionCtaButton}
            >
              <MessageCircle size={19} /> Quero resultados como estes
            </a>
          </div>
        </div>
      </section>

      {/* 7. SOBRE (Autoridade - Thiago Faria) */}
      <section className={styles.profileSection} id="sobre">
        <div className={styles.container}>
          <div className={styles.profileGrid}>
            <div className={styles.profilePortrait}>
              <div className={styles.portraitCard}>
                <Image
                  src="/thiago-faria.jpg"
                  alt="Thiago Faria, planejador financeiro"
                  width={720}
                  height={1028}
                  className={styles.portrait}
                />
                <div className={styles.portraitCaption}>
                  <div>
                    <strong>Thiago Faria</strong>
                    <span>Planejador Financeiro & Fundador TRF</span>
                  </div>
                  <span className={styles.badge}>360º</span>
                </div>
              </div>
            </div>

            <div className={styles.profileContent}>
              <p className={styles.blueEyebrow}>AUTORIDADE & EXPERIÊNCIA</p>
              <h2>Quem conduz o seu planejamento</h2>
              
              <blockquote className={styles.profileQuote}>
                &ldquo;A segurança financeira não é um privilégio de quem nasce rico, é a decisão de quem planeja.&rdquo;
              </blockquote>

              <div className={styles.profileBioText}>
                <p>
                  Com mais de 3 anos de mercado e mais de 100 famílias assessoradas, minha missão é levar educação financeira de verdade para o Brasil. Acredito que o conhecimento é a única ferramenta capaz de transformar a relação das famílias com o dinheiro, permitindo que assumam o controle e construam um futuro de liberdade.
                </p>
              </div>

              <div className={styles.statsCounters}>
                <div className={styles.counterBox}>
                  <strong>+3 Anos</strong>
                  <span>de Atuação no Mercado</span>
                </div>
                <div className={styles.counterBox}>
                  <strong>+100 Famílias</strong>
                  <span>Assessoradas e Protegidas</span>
                </div>
                <div className={styles.counterBox}>
                  <strong>100%</strong>
                  <span>Isenção Bancária</span>
                </div>
              </div>

              <div className={styles.credentials}>
                <span>
                  <Check size={16} /> <strong>Imparcialidade Total</strong>
                </span>
                <span>
                  <Check size={16} /> <strong>Ecossistema 360º</strong>
                </span>
                <span>
                  <Check size={16} /> <strong>Tecnologia Data-Driven</strong>
                </span>
              </div>

              <div className={styles.profileClosingBox}>
                <p className={styles.profileClosing}>
                  &ldquo;Meu compromisso não é com metas bancárias, mas com a sua liberdade.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. TECNOLOGIA VISTA */}
      <section className={styles.technologySection} id="tecnologia">
        <div className={styles.container}>
          <div className={styles.sectionIntroDark}>
            <p className={styles.eyebrow}>TECNOLOGIA EXCLUSIVA</p>
            <h2>Seu planejamento financeiro com a tecnologia Vista.</h2>
            <p>
              Um diferencial que poucos planejadores oferecem: tecnologia de ponta para acompanhar cada detalhe das suas finanças em tempo real.
            </p>
          </div>

          <div className={styles.technologyGrid}>
            <div className={styles.deviceStage} aria-label="Tecnologia Vista no computador e celular">
              <Image
                className={styles.vistaDesktop}
                src="/vista-desktop.png"
                alt="Vista - painel desktop"
                width={828}
                height={764}
              />
              <Image
                className={styles.vistaMobile}
                src="/vista-mobile.png"
                alt="Vista - aplicativo mobile"
                width={998}
                height={644}
              />
            </div>
            <div className={styles.technologyFeatures}>
              {technologyFeatures.map(({ icon: Icon, title, text }) => (
                <article className={styles.technologyFeature} key={title}>
                  <span>
                    <Icon />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. PERGUNTAS FREQUENTES */}
      <section className={styles.faqSection} id="faq">
        <div className={styles.container}>
          <div className={styles.faqGrid}>
            <div>
              <p className={styles.eyebrow}>DÚVIDAS FREQUENTES</p>
              <h2>Informação clara antes de qualquer decisão.</h2>
              <p className={styles.faqSubtitle}>
                Transparência completa sobre como funciona o acompanhamento e os próximos passos.
              </p>
            </div>
            <div className={styles.faqList}>
              {faqs.map((faq) => (
                <details key={faq.q}>
                  <summary>
                    {faq.q}
                    <span>+</span>
                  </summary>
                  <p>{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 10. CTA FINAL & FORMULÁRIO DE DIAGNÓSTICO */}
      <section className={styles.formSection} id="diagnostico">
        <div className={styles.formGlow} />
        <div className={styles.container}>
          <div className={styles.formLayout}>
            <div className={styles.formCopy}>
              <p className={styles.eyebrow}>DIAGNÓSTICO FINANCEIRO</p>
              <h2>Chegou a hora de parar de &apos;vazar&apos; dinheiro e começar a construir o seu futuro.</h2>
              <p className={styles.formCopyMicro}>
                O primeiro passo para a sua independência começa aqui. Escolha a forma de contato que preferir:
              </p>

              <div className={styles.directWhatsappBox}>
                <p>Prefere agendar diretamente pelo WhatsApp?</p>
                <a
                  href={getWhatsAppUrl(WHATSAPP_MESSAGES.rodape)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.whatsappPrimaryBtn}
                >
                  <MessageCircle size={20} /> Agendar meu Diagnóstico no WhatsApp
                </a>
              </div>

              <div className={styles.privacyNote}>
                <ShieldCheck />
                <span>
                  Seus dados não serão vendidos ou compartilhados para ofertas de terceiros. Total confidencialidade garantida.
                </span>
              </div>
            </div>

            <div className={styles.formCard}>
              {status === "success" ? (
                <div className={styles.successState} role="status">
                  <span>
                    <CheckCircle2 />
                  </span>
                  <p className={styles.formKicker}>SOLICITAÇÃO RECEBIDA</p>
                  <h3>Obrigado, {form.name.split(" ")[0]}.</h3>
                  <p>
                    Seus dados já foram cadastrados na plataforma e a equipe da TRF foi notificada. Em breve entraremos em contato.
                  </p>
                  <a href="#inicio" className={styles.secondaryButton}>
                    Voltar ao início
                  </a>
                </div>
              ) : (
                <form onSubmit={submit} noValidate>
                  <div className={styles.stepHeader}>
                    {["Contato", "Momento", "Perfil"].map((label, index) => (
                      <div
                        className={index + 1 <= step ? styles.stepActive : ""}
                        key={label}
                      >
                        <span>{index + 1 < step ? <Check size={14} /> : index + 1}</span>
                        <small>{label}</small>
                      </div>
                    ))}
                  </div>

                  {step === 1 && (
                    <div className={styles.formStep}>
                      <div className={styles.formHeading}>
                        <p className={styles.formKicker}>ETAPA 1 DE 3</p>
                        <h3>Como podemos falar com você?</h3>
                      </div>
                      <label>
                        Nome completo
                        <input
                          value={form.name}
                          onChange={(e) => update("name", e.target.value)}
                          placeholder="Seu nome"
                          autoComplete="name"
                          required
                        />
                      </label>
                      <label>
                        E-mail
                        <input
                          type="email"
                          value={form.email}
                          onChange={(e) => update("email", e.target.value)}
                          placeholder="voce@email.com"
                          autoComplete="email"
                          required
                        />
                      </label>
                      <label>
                        WhatsApp
                        <input
                          type="tel"
                          value={formatPhone(form.phone)}
                          onChange={(e) => update("phone", onlyDigits(e.target.value))}
                          placeholder="(00) 00000-0000"
                          autoComplete="tel"
                          required
                        />
                      </label>
                    </div>
                  )}

                  {step === 2 && (
                    <div className={styles.formStep}>
                      <div className={styles.formHeading}>
                        <p className={styles.formKicker}>ETAPA 2 DE 3</p>
                        <h3>Conte sobre seu momento.</h3>
                      </div>
                      <label>
                        Principal objetivo
                        <select
                          value={form.goal}
                          onChange={(e) => update("goal", e.target.value)}
                          required
                        >
                          <option value="">Selecione</option>
                          <option value="organizar">Organizar minhas finanças</option>
                          <option value="investir">Investir com estratégia</option>
                          <option value="proteger">Proteger meu patrimônio</option>
                          <option value="aposentadoria">Planejar minha aposentadoria</option>
                          <option value="patrimonio">Expandir meu patrimônio</option>
                          <option value="outro">Outro objetivo</option>
                        </select>
                      </label>
                      <label>
                        Faixa de renda mensal
                        <select
                          value={form.incomeRange}
                          onChange={(e) => update("incomeRange", e.target.value)}
                          required
                        >
                          <option value="">Selecione</option>
                          <option value="ate-5k">Até R$ 5 mil</option>
                          <option value="5k-10k">R$ 5 mil a R$ 10 mil</option>
                          <option value="10k-20k">R$ 10 mil a R$ 20 mil</option>
                          <option value="20k-40k">R$ 20 mil a R$ 40 mil</option>
                          <option value="acima-40k">Acima de R$ 40 mil</option>
                        </select>
                      </label>
                      <div className={styles.formRow}>
                        <label>
                          Cidade / UF
                          <input
                            value={form.city}
                            onChange={(e) => update("city", e.target.value)}
                            placeholder="Ex.: Ribeirão Preto/SP"
                            required
                          />
                        </label>
                        <label>
                          Atendimento
                          <select
                            value={form.servicePreference}
                            onChange={(e) => update("servicePreference", e.target.value)}
                            required
                          >
                            <option value="online">Online</option>
                            <option value="presencial">Presencial</option>
                            <option value="ambos">Ambos</option>
                          </select>
                        </label>
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className={styles.formStep}>
                      <div className={styles.formHeading}>
                        <p className={styles.formKicker}>ETAPA 3 DE 3</p>
                        <h3>Últimos detalhes.</h3>
                      </div>
                      <label>
                        Maior desafio financeiro hoje
                        <select
                          value={form.challenge}
                          onChange={(e) => update("challenge", e.target.value)}
                          required
                        >
                          <option value="">Selecione</option>
                          <option value="controle">Falta de controle financeiro</option>
                          <option value="dividas">Dívidas acumuladas</option>
                          <option value="investimentos">Insegurança para investir</option>
                          <option value="planejamento">Falta de planejamento</option>
                          <option value="protecao">Proteção patrimonial</option>
                          <option value="outro">Outro desafio</option>
                        </select>
                      </label>
                      <div className={styles.formRow}>
                        <label>
                          Já fez planejamento?
                          <select
                            value={form.previousPlanning}
                            onChange={(e) => update("previousPlanning", e.target.value)}
                            required
                          >
                            <option value="">Selecione</option>
                            <option value="sim">Sim</option>
                            <option value="nao">Não</option>
                          </select>
                        </label>
                        <label>
                          Quando quer começar?
                          <select
                            value={form.urgency}
                            onChange={(e) => update("urgency", e.target.value)}
                            required
                          >
                            <option value="">Selecione</option>
                            <option value="imediata">Imediatamente</option>
                            <option value="semanas">Nas próximas semanas</option>
                            <option value="mes">No próximo mês</option>
                            <option value="pesquisando">Ainda estou pesquisando</option>
                          </select>
                        </label>
                      </div>
                      <label>
                        Quer acrescentar algo? <em>Opcional</em>
                        <textarea
                          value={form.message}
                          onChange={(e) => update("message", e.target.value)}
                          rows={3}
                          maxLength={1200}
                          placeholder="Conte brevemente o que considera importante..."
                        />
                      </label>
                      <label className={styles.consent}>
                        <input
                          type="checkbox"
                          checked={form.consent}
                          onChange={(e) => update("consent", e.target.checked)}
                          required
                        />
                        <span>
                          Concordo que a TRF use estes dados para entrar em contato sobre o diagnóstico financeiro.
                        </span>
                      </label>
                    </div>
                  )}

                  <label className={styles.honeypot} aria-hidden="true">
                    Website
                    <input
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.website}
                      onChange={(e) => update("website", e.target.value)}
                    />
                  </label>

                  {status === "error" && (
                    <p className={styles.formError} role="alert">
                      {errorMessage}
                    </p>
                  )}

                  <div className={styles.formActions}>
                    {step > 1 && (
                      <button
                        type="button"
                        className={styles.backButton}
                        onClick={() => {
                          setStep((current) => current - 1);
                          setStatus("idle");
                        }}
                      >
                        Voltar
                      </button>
                    )}
                    {step < 3 ? (
                      <button
                        type="button"
                        className={styles.formSubmit}
                        onClick={nextStep}
                      >
                        Continuar <ArrowRight size={18} />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        className={styles.formSubmit}
                        disabled={status === "sending"}
                      >
                        {status === "sending" ? (
                          <>
                            <RefreshCw size={18} className={styles.spin} /> Enviando
                          </>
                        ) : (
                          <>
                            Solicitar diagnóstico <ArrowRight size={18} />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerGrid}>
            <div className={styles.brand}>
              <Image
                src="/white.png"
                alt="TRF Solutions"
                width={100}
                height={36}
                className={styles.brandLogo}
              />
              <span className={styles.brandText}>FINANCE</span>
            </div>
            <p>Planejamento financeiro 360º com total imparcialidade e foco na sua liberdade.</p>
            <p>© {new Date().getFullYear()} TRF Solutions. Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
