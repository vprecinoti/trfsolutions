"use client";

import Image from "next/image";
import { FormEvent, useRef, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Compass,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Star,
  Zap,
} from "lucide-react";
import styles from "./page.module.css";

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

const specialties = [
  "MILHAS",
  "ORGANIZAÇÃO",
  "GESTÃO DE RISCO",
  "ALAVANCAGEM PATRIMONIAL",
  "PLANEJAMENTO SUCESSÓRIO",
  "ASSESSORIA DE INVESTIMENTOS",
  "PLANEJAMENTO DE APOSENTADORIA",
  "SEPARAÇÃO PF/PJ",
  "PLANEJAMENTO TRIBUTÁRIO",
];

const benefits = [
  {
    title: "Clareza sobre sua situação financeira real",
    text: "Diagnóstico completo do seu cenário atual",
  },
  {
    title: "Estratégias personalizadas",
    text: "Plano sob medida para seus objetivos de vida",
  },
  {
    title: "Segurança nas decisões",
    text: "Embasamento técnico para cada passo financeiro",
  },
  {
    title: "Menos estresse, mais controle",
    text: "Tranquilidade para focar no que importa",
  },
];

const technologyFeatures = [
  {
    icon: BarChart3,
    title: "Orçamento inteligente",
    text: "Controle de receitas, despesas e investimentos em tempo real.",
  },
  {
    icon: Smartphone,
    title: "App no seu bolso",
    text: "Acompanhe seu patrimônio e planos de qualquer lugar.",
  },
  {
    icon: Monitor,
    title: "Painel completo",
    text: "Visão 360° dos seus sonhos e metas financeiras.",
  },
  {
    icon: Zap,
    title: "Planejamento ativo",
    text: "Seu planejador usa a tecnologia para decisões mais rápidas.",
  },
];

const faqs = [
  {
    q: "Quanto custa o planejamento financeiro?",
    a: "O investimento depende da complexidade e do tipo de acompanhamento necessário. As opções são apresentadas com transparência depois da análise inicial.",
  },
  {
    q: "Preciso ter muito dinheiro para começar?",
    a: "Não. O planejamento começa pela organização da realidade atual. O mais importante é querer tomar decisões melhores e construir um plano possível para os seus objetivos.",
  },
  {
    q: "Como funciona o atendimento online?",
    a: "Sim. O atendimento pode acontecer online, com acompanhamento e materiais digitais. A disponibilidade presencial é confirmada pela equipe de acordo com a localização.",
  },
  {
    q: "Em quanto tempo verei resultados?",
    a: "A clareza sobre o cenário e as prioridades começa já nas primeiras etapas. A evolução financeira depende dos objetivos, do ponto de partida e da execução do plano definido em conjunto.",
  },
  {
    q: "O planejador tem acesso ao meu dinheiro?",
    a: "Não. O papel da TRF é orientar, estruturar e acompanhar suas decisões. O controle das contas e dos investimentos continua sempre com você.",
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
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormData>(initialForm);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [heroError, setHeroError] = useState("");
  const submissionId = useRef<string | null>(null);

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
      <header className={styles.header}>
        <a href="#inicio" className={styles.brand} aria-label="TRF Finance — início">
          <Image src="/logowhite.svg" alt="TRF" width={58} height={34} priority />
          <span>FINANCE</span>
        </a>
        <a href="#diagnostico" className={styles.headerCta}>
          Solicitar diagnóstico <ArrowRight size={16} />
        </a>
      </header>

      <section className={styles.hero} id="inicio">
        <div className={styles.gridLines} />
        <div className={styles.heroGlow} />
        <div className={styles.container}>
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>PLANEJAMENTO FINANCEIRO 360º</p>
              <h1>
                Seu patrimônio precisa de <span>direção</span>, não de improviso.
              </h1>
              <p className={styles.heroText}>
                Especialista em Planejamento Financeiro 360°, te ajudo a colocar o
                dinheiro para trabalhar a seu favor com foco, segurança e total
                imparcialidade, conectando tecnologia de ponta a um time completo de
                especialistas para guiar suas decisões, proteger seu patrimônio e
                conquistar seus objetivos de forma inteligente.
              </p>
              <div className={styles.heroActions}>
                <a href="#diagnostico" className={styles.primaryButton}>
                  Quero meu diagnóstico <ArrowRight size={19} />
                </a>
                <a href="#metodo" className={styles.secondaryButton}>
                  Entender como funciona
                </a>
              </div>
              <div className={styles.heroNote}>
                <CheckCircle2 size={17} />
                Conversa inicial, online e sem compromisso.
              </div>
            </div>

            <div className={styles.heroFormWrap}>
              <form className={styles.heroFormCard} onSubmit={continueFromHero} noValidate>
                <p className={styles.formKicker}>CONVERSA INICIAL</p>
                <h2>Vamos começar?</h2>
                <p>Deixe seu contato e continue o diagnóstico em poucos minutos.</p>
                <label>
                  Nome completo
                  <input value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Seu nome" autoComplete="name" required />
                </label>
                <label>
                  E-mail
                  <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="voce@email.com" autoComplete="email" required />
                </label>
                <label>
                  WhatsApp
                  <input type="tel" value={formatPhone(form.phone)} onChange={(e) => update("phone", onlyDigits(e.target.value))} placeholder="(00) 00000-0000" autoComplete="tel" required />
                </label>
                {heroError && <p className={styles.heroFormError} role="alert">{heroError}</p>}
                <button type="submit" className={styles.formSubmit}>
                  Continuar diagnóstico <ArrowRight size={18} />
                </button>
                <small><ShieldCheck /> Seus dados ficam protegidos.</small>
              </form>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.trustBar} aria-label="Diferenciais TRF">
        <div className={styles.container}>
          <div className={styles.trustGrid}>
            <div><ShieldCheck /><span>Imparcialidade total</span></div>
            <div><Compass /><span>Plano construído para você</span></div>
            <div><BarChart3 /><span>Acompanhamento contínuo</span></div>
          </div>
        </div>
      </section>

      <section className={styles.profileSection}>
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
                    <span>Planejador Financeiro · CFP</span>
                  </div>
                  <span className={styles.badge}>360º</span>
                </div>
              </div>
            </div>
            <div>
              <p className={styles.blueEyebrow}>QUEM SOU</p>
              <h2>Direção clara para sua vida financeira.</h2>
              <div className={styles.profileText}>
                <p>
                  O mercado financeiro tradicional foi desenhado para fazer as grandes
                  instituições lucrarem, e não para o seu patrimônio crescer. Atuo como
                  o “Waze” da sua vida financeira: oferecendo direção clara, removendo
                  obstáculos invisíveis e orientando as melhores decisões para você
                  alcançar seus objetivos com segurança.
                </p>
                <p>
                  Sou especialista na metodologia de Planejamento Financeiro 360°, uma
                  abordagem consultiva estruturada em 6 macro pilares:
                </p>
              </div>
              <div className={styles.profilePillars} aria-label="Pilares do planejamento financeiro 360 graus">
                {[
                  "Gestão de fluxo de caixa",
                  "Proteção de patrimônio",
                  "Plano de investimentos",
                  "Alavancagem patrimonial",
                  "Gestão e alavancagem de milhas",
                  "Planejamento de aposentadoria",
                ].map((pillar, index) => (
                  <div key={pillar}><span>0{index + 1}</span>{pillar}</div>
                ))}
              </div>
              <h3 className={styles.profileSubtitle}>Por que trabalhar comigo?</h3>
              <div className={styles.credentials}>
                <span><Check /> <strong>Imparcialidade Total</strong></span>
                <span><Check /> <strong>Ecossistema Integrado</strong></span>
                <span><Check /> <strong>Tecnologia Data-Driven</strong></span>
              </div>
              <p className={styles.profileClosing}>
                Desenho o caminho exato para transformar suas metas em resultados previsíveis.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.lightSection}>
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <p className={styles.blueEyebrow}>ESPECIALIDADES</p>
            <h2>Áreas de atuação</h2>
          </div>
          <div className={styles.specialtiesGrid}>
            {specialties.map((specialty) => (
              <article className={styles.specialtyCard} key={specialty}>
                <span><Star /></span>
                <h3>{specialty}</h3>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.benefitsSection}>
        <div className={styles.container}>
          <div className={styles.benefitsGrid}>
            <div>
              <p className={styles.blueEyebrow}>BENEFÍCIOS</p>
              <h2>Por que ter um planejador?</h2>
              <p className={styles.benefitsLead}>
                Uma visão integrada transforma informação em decisões mais seguras e
                um caminho possível para os seus objetivos.
              </p>
            </div>
            <div className={styles.benefitsList}>
              {benefits.map((benefit) => (
                <div key={benefit.title}>
                  <CheckCircle2 />
                  <span><strong>{benefit.title}</strong><small>{benefit.text}</small></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className={styles.pillarsSection} id="metodo">
        <div className={styles.container}>
          <div className={styles.sectionIntroDark}>
            <p className={styles.eyebrow}>TECNOLOGIA EXCLUSIVA</p>
            <h2>Seu planejamento financeiro com a tecnologia Vista.</h2>
            <p>
              Um diferencial que poucos planejadores oferecem: tecnologia de ponta
              para acompanhar cada detalhe das suas finanças.
            </p>
          </div>
          <div className={styles.technologyGrid}>
            <div className={styles.deviceStage} aria-label="Tecnologia Vista no computador e celular">
              <Image className={styles.vistaDesktop} src="/vista-desktop.png" alt="Vista - painel desktop" width={828} height={764} />
              <Image className={styles.vistaMobile} src="/vista-mobile.png" alt="Vista - aplicativo mobile" width={998} height={644} />
            </div>
            <div className={styles.technologyFeatures}>
              {technologyFeatures.map(({ icon: Icon, title, text }) => (
                <article className={styles.technologyFeature} key={title}>
                  <span><Icon /></span>
                  <div><h3>{title}</h3><p>{text}</p></div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className={styles.processSection}>
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
              <p className={styles.blueEyebrow}>PROCESSO</p>
              <h2>Como funciona?</h2>
          </div>
          <div className={styles.processGrid}>
            {[
              ["01", "Preencha o formulário", "Conte rapidamente sobre seu momento e objetivos financeiros."],
              ["02", "Thiago analisa seu perfil", "Entende suas necessidades e prepara uma abordagem personalizada."],
              ["03", "Conversa inicial", "Uma conversa prática e sem compromisso para traçar seus próximos passos."],
            ].map(([number, title, text]) => (
              <article className={styles.processCard} key={number}>
                <span>{number}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.faqSection}>
        <div className={styles.container}>
          <div className={styles.faqGrid}>
            <div>
              <p className={styles.eyebrow}>DÚVIDAS FREQUENTES</p>
              <h2>Informação clara antes de qualquer decisão.</h2>
            </div>
            <div className={styles.faqList}>
              {faqs.map((faq) => (
                <details key={faq.q}>
                  <summary>{faq.q}<span>+</span></summary>
                  <p>{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className={styles.formSection} id="diagnostico">
        <div className={styles.formGlow} />
        <div className={styles.container}>
          <div className={styles.formLayout}>
            <div className={styles.formCopy}>
              <p className={styles.eyebrow}>DIAGNÓSTICO FINANCEIRO</p>
              <h2>Vamos entender onde você está e aonde quer chegar.</h2>
              <p>
                Preencha as três etapas. Seus dados serão cadastrados com segurança na
                plataforma da TRF e a equipe receberá uma notificação para entrar em contato.
              </p>
              <div className={styles.privacyNote}>
                <ShieldCheck />
                <span>Seus dados não serão vendidos ou compartilhados para ofertas de terceiros.</span>
              </div>
            </div>

            <div className={styles.formCard}>
              {status === "success" ? (
                <div className={styles.successState} role="status">
                  <span><CheckCircle2 /></span>
                  <p className={styles.formKicker}>SOLICITAÇÃO RECEBIDA</p>
                  <h3>Obrigado, {form.name.split(" ")[0]}.</h3>
                  <p>
                    Seus dados já foram cadastrados na plataforma e a equipe da TRF foi
                    notificada. Em breve entraremos em contato.
                  </p>
                  <a href="#inicio" className={styles.secondaryButton}>Voltar ao início</a>
                </div>
              ) : (
                <form onSubmit={submit} noValidate>
                  <div className={styles.stepHeader}>
                    {["Contato", "Momento", "Perfil"].map((label, index) => (
                      <div className={index + 1 <= step ? styles.stepActive : ""} key={label}>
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
                        <input value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Seu nome" autoComplete="name" required />
                      </label>
                      <label>
                        E-mail
                        <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="voce@email.com" autoComplete="email" required />
                      </label>
                      <label>
                        WhatsApp
                        <input type="tel" value={formatPhone(form.phone)} onChange={(e) => update("phone", onlyDigits(e.target.value))} placeholder="(00) 00000-0000" autoComplete="tel" required />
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
                        <select value={form.goal} onChange={(e) => update("goal", e.target.value)} required>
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
                        <select value={form.incomeRange} onChange={(e) => update("incomeRange", e.target.value)} required>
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
                          <input value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="Ex.: Ribeirão Preto/SP" required />
                        </label>
                        <label>
                          Atendimento
                          <select value={form.servicePreference} onChange={(e) => update("servicePreference", e.target.value)} required>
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
                        <select value={form.challenge} onChange={(e) => update("challenge", e.target.value)} required>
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
                          <select value={form.previousPlanning} onChange={(e) => update("previousPlanning", e.target.value)} required>
                            <option value="">Selecione</option>
                            <option value="sim">Sim</option>
                            <option value="nao">Não</option>
                          </select>
                        </label>
                        <label>
                          Quando quer começar?
                          <select value={form.urgency} onChange={(e) => update("urgency", e.target.value)} required>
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
                        <textarea value={form.message} onChange={(e) => update("message", e.target.value)} rows={3} maxLength={1200} placeholder="Conte brevemente o que considera importante..." />
                      </label>
                      <label className={styles.consent}>
                        <input type="checkbox" checked={form.consent} onChange={(e) => update("consent", e.target.checked)} required />
                        <span>Concordo que a TRF use estes dados para entrar em contato sobre o diagnóstico financeiro.</span>
                      </label>
                    </div>
                  )}

                  <label className={styles.honeypot} aria-hidden="true">
                    Website
                    <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => update("website", e.target.value)} />
                  </label>

                  {status === "error" && <p className={styles.formError} role="alert">{errorMessage}</p>}

                  <div className={styles.formActions}>
                    {step > 1 && (
                      <button type="button" className={styles.backButton} onClick={() => { setStep((current) => current - 1); setStatus("idle"); }}>
                        Voltar
                      </button>
                    )}
                    {step < 3 ? (
                      <button type="button" className={styles.formSubmit} onClick={nextStep}>
                        Continuar <ArrowRight size={18} />
                      </button>
                    ) : (
                      <button type="submit" className={styles.formSubmit} disabled={status === "sending"}>
                        {status === "sending" ? <><RefreshCw size={18} className={styles.spin} /> Enviando</> : <>Solicitar diagnóstico <ArrowRight size={18} /></>}
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerGrid}>
            <div className={styles.brand}>
              <Image src="/logowhite.svg" alt="TRF" width={52} height={30} />
              <span>FINANCE</span>
            </div>
            <p>Planejamento financeiro 360º com total imparcialidade.</p>
            <p>© {new Date().getFullYear()} TRF Solutions.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
