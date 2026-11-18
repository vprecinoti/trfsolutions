// ============================================
// Dossiê de Coleta de Dados
// ============================================
// Transforma o formulário salvo (Formulario.respostas) em um documento
// estruturado. É uma função pura: não acessa rede, navegador nem React,
// para que o mesmo cálculo sirva à tela do formulário, à página do cliente
// e aos testes. A renderização (Word) fica em gerarDossieDocx.ts.

import { calcularResumoGastos } from "../orcamento";

// ---------- Tipos do documento ----------

export interface Trecho {
  texto: string;
  negrito?: boolean;
}

export type Bloco =
  | { tipo: "subtitulo"; texto: string }
  | { tipo: "paragrafo"; trechos: Trecho[] }
  | { tipo: "lista"; itens: Trecho[][]; numerada?: boolean }
  | { tipo: "tabela"; cabecalho: string[]; linhas: string[][]; linhasDestaque?: number[] };

export interface Secao {
  titulo: string;
  blocos: Bloco[];
}

export interface Alerta {
  titulo: string;
  texto: string;
  itens?: string[];
}

export interface Dossie {
  titulo: string;
  clienteNome: string;
  consultorNome?: string;
  dataEmissao: string;
  secoes: Secao[];
  /** Seção "Pontos de Atenção", gerada por regras sobre os dados. */
  alertas: Alerta[];
  /** Linhas do campo "Notas" do formulário. */
  anotacoes: string[];
}

export interface EntradaDossie {
  clienteNome?: string;
  consultorNome?: string;
  objetivosSelecionados?: unknown;
  /** Conteúdo de Formulario.respostas (o objeto completo salvo pelo auto-save). */
  respostas?: unknown;
  /** Data de referência para idade e emissão. Padrão: agora. */
  dataReferencia?: Date;
}

// ---------- Rótulos (espelham as opções do formulário) ----------

const OBJETIVOS: Record<string, string> = {
  imovel: "Aquisição de Imóvel",
  veiculo: "Aquisição de Automóvel",
  viagens: "Viagens e Experiências",
  aposentadoria: "Aposentadoria",
  familia: "Segurança Financeira Familiar",
  organizacao: "Organização Financeira",
  dividas: "Quitação de Dívidas",
  outro: "Outro",
};

const REGIMES: Record<string, string> = {
  autonomo: "Autônomo",
  clt: "CLT",
  pj: "PJ",
  liberal: "Profissional Liberal",
  servidor: "Servidor Público",
  empresario: "Empresário",
};

const RENTABILIDADE: Record<string, string> = {
  ate_6: "até 6% a.a.",
  entre_6_13: "6% a 13% a.a.",
  mais_13: "acima de 13% a.a.",
  nao_se_aplica: "não se aplica",
};

const ESTRATEGIA_VEICULO: Record<string, string> = {
  sem_interesse: "não tem interesse em comprar/trocar veículo",
  estrategia_inteligente: "pretende comprar veículo com estratégia (à vista, consórcio ou investindo até o valor)",
  planejamento_inicial: "pretende trocar de veículo, mas ainda sem estratégia definida",
  financiamento_tradicional: "pretende comprar/trocar veículo via financiamento bancário",
};

const ESTRATEGIA_IMOVEL: Record<string, string> = {
  sem_interesse: "não tem interesse em comprar imóveis",
  estrategia_avancada: "pretende comprar imóvel à vista ou via consórcio estruturado",
  financiamento_imobiliario: "pretende comprar imóvel via financiamento de longo prazo",
  sem_estrategia: "quer comprar imóvel, mas não tem estratégia",
};

const PERGUNTAS_PROTECAO: Array<{ chave: string; titulo: string; opcoes: Record<string, string> }> = [
  { chave: "reservaEmergencia", titulo: "Reserva de emergência", opcoes: { nao: "Não possui", ate_6_meses: "Até 6 meses", mais_6_meses: "Mais de 6 meses" } },
  { chave: "planoSaude", titulo: "Plano de saúde", opcoes: { nao: "Não possui", sim: "Possui" } },
  { chave: "protecaoRenda", titulo: "Proteção de renda / incapacidade temporária", opcoes: { nao: "Nenhuma", reserva: "Reserva guardada", seguro_renda: "Seguro / DIT / Previdência" } },
  { chave: "protecaoDependentes", titulo: "Proteção de dependentes", opcoes: { nao: "Não protegidos", parcialmente: "Parcialmente", sim: "Protegidos", nao_se_aplica: "Sem dependentes financeiros" } },
  { chave: "seguroAuto", titulo: "Seguro automotivo", opcoes: { nao: "Não possui", alguns: "Parcial", todos: "Todos segurados", nao_se_aplica: "Sem veículos" } },
  { chave: "seguroResidencial", titulo: "Seguro residencial", opcoes: { nao: "Não possui", sim: "Possui" } },
  { chave: "responsabilidadeCivil", titulo: "Responsabilidade civil", opcoes: { nao: "Não possui", sim: "Possui", nao_se_aplica: "Não se aplica" } },
  { chave: "sucessao", titulo: "Sucessão / Holding", opcoes: { nao_conheco: "Não conhece", apenas_conheco: "Conhece, sem estrutura montada", tenho_estrategia: "Estratégia montada" } },
];

const PERGUNTAS_APOSENTADORIA: Array<{ chave: string; titulo: string; opcoes: Record<string, string> }> = [
  { chave: "clarezaAlvo", titulo: "Clareza do capital total necessário", opcoes: { nao_faco_ideia: "Não faz ideia", estimativa: "Tem uma estimativa", valor_exato: "Sabe o valor exato" } },
  { chave: "aporteMensal", titulo: "Aporte mensal alvo", opcoes: { nao_sei: "Não sabe", sei_mas_nao_consigo: "Sabe, mas não consegue poupar tudo", sei_e_aporto: "Sabe e já aporta" } },
  { chave: "estrategia", titulo: "Estratégia de investimentos", opcoes: { sem_estrategia: "Sem estratégia", simples: "Estratégia simples", diversificada: "Estratégia diversificada" } },
  { chave: "evolucaoAtual", titulo: "Evolução atual da meta", opcoes: { ate_5: "0% a 5%", entre_6_25: "6% a 25%", entre_26_50: "26% a 50%", mais_50: "Mais de 50%" } },
];

const IMPOSTO_RENDA: Record<string, string> = {
  otimizado: "Imposto otimizado (utiliza deduções e benefícios fiscais para obter restituição ou pagar o mínimo)",
  basico: "Declara o básico, sem estratégias para reduzir imposto",
  prejuizo_malha: "Paga muito imposto no ajuste anual ou tem problemas com malha fina",
  isento: "Não declara / isento",
};

const CARTAO: Record<string, string> = {
  consciente: "Gasto consciente com isenção de anuidade",
  anuidade_sem_saber: "Paga anuidade sem conhecer os benefícios",
  perigo: "Usa o cartão como extensão do salário (parcela ou paga o mínimo)",
};

const MILHAS: Record<string, string> = {
  mestre: "Domina milhas e acompanha os pontos",
  acumulo_por_tabela: "Acumula por tabela, sem usar",
  nao_conheco: "Não conhece milhas",
};

const CONTROLE: Record<string, string> = {
  app_planilha_pro: "Aplicativo ou planilha profissional",
  planilha_basica: "Planilha básica de contas a pagar",
  caderno: "Anotações em papel / bloco de notas",
  vou_na_raca: "Não controla os gastos",
};

const APLICACOES: Array<{ chave: string; nome: string }> = [
  { chave: "rendaFixa", nome: "Renda Fixa" },
  { chave: "fundosInvestimento", nome: "Fundos de Investimento" },
  { chave: "previdenciaPrivada", nome: "Previdência Privada" },
  { chave: "acoes", nome: "Ações" },
  { chave: "coe", nome: "COE" },
  { chave: "criptomoedas", nome: "Criptomoedas" },
  { chave: "outro", nome: "Outro (não especificado)" },
];

// Metas de distribuição da renda líquida usadas no relatório.
export const METAS = { fixo: 50, variavel: 25, protecao: 10, investimento: 15 } as const;
// Taxa real (acima da inflação) usada nas projeções de aposentadoria.
export const TAXA_REAL_APOSENTADORIA = 0.045;
// Por quantos anos a renda de aposentadoria precisa durar no cenário de consumo do capital.
const ANOS_CONSUMO_APOSENTADORIA = 25;

// ---------- Helpers ----------

type Registro = Record<string, unknown>;

const obj = (v: unknown): Registro => (v && typeof v === "object" && !Array.isArray(v) ? (v as Registro) : {});
const lista = (v: unknown): Registro[] => (Array.isArray(v) ? v.filter((i) => i && typeof i === "object") as Registro[] : []);
const txt = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");

/** Campos monetários do formulário são strings em centavos, com ou sem máscara. */
export const reais = (v: unknown): number => {
  const digitos = txt(v).replace(/\D/g, "");
  return digitos ? Number(digitos) / 100 : 0;
};

const formatadorMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const moeda = (valor: number): string => formatadorMoeda.format(Math.round(valor * 100) / 100).replace(/ /g, " ");

const pct = (parte: number, total: number, casas = 0): string =>
  total > 0 ? `${(parte / total * 100).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}%` : "0%";
const pctNum = (parte: number, total: number) => (total > 0 ? parte / total * 100 : 0);

const milhoes = (valor: number): string => {
  if (valor >= 1_000_000) {
    return `R$ ${(valor / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} milhões`;
  }
  return moeda(valor);
};

/** Aceita "DD/MM/AAAA" ou "DDMMAAAA". */
export function parseDataBR(valor: unknown): Date | null {
  const d = txt(valor).replace(/\D/g, "");
  if (d.length !== 8) return null;
  const dia = Number(d.slice(0, 2));
  const mes = Number(d.slice(2, 4));
  const ano = Number(d.slice(4, 8));
  const data = new Date(ano, mes - 1, dia);
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) return null;
  return data;
}

export function idadeEm(nascimento: Date, referencia: Date): number {
  let idade = referencia.getFullYear() - nascimento.getFullYear();
  const aindaNaoFezAniversario =
    referencia.getMonth() < nascimento.getMonth() ||
    (referencia.getMonth() === nascimento.getMonth() && referencia.getDate() < nascimento.getDate());
  if (aindaNaoFezAniversario) idade--;
  return idade;
}

const dataBR = (d: Date) =>
  `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;

const juntar = (itens: string[]): string => {
  const validos = itens.filter(Boolean);
  if (validos.length <= 1) return validos.join("");
  return `${validos.slice(0, -1).join(", ")} e ${validos[validos.length - 1]}`;
};

const plural = (n: number, singular: string, pluralTxt: string) => `${n} ${n === 1 ? singular : pluralTxt}`;

const p = (...trechos: Array<string | Trecho>): Bloco => ({
  tipo: "paragrafo",
  trechos: trechos.map((t) => (typeof t === "string" ? { texto: t } : t)),
});
const rotulo = (r: string, valor: string): Bloco => p({ texto: `${r}: `, negrito: true }, valor);
const b = (texto: string): Trecho => ({ texto, negrito: true });

/** Valor que o formulário trata como "Sim". */
const ehSim = (v: unknown) => txt(v).toLowerCase() === "sim";

/** Pagamento mensal para atingir `alvo` partindo de `inicial`, com taxa anual real. */
export function aporteMensalNecessario(alvo: number, inicial: number, meses: number, taxaAnual: number): number {
  if (meses <= 0) return Math.max(0, alvo - inicial);
  const i = Math.pow(1 + taxaAnual, 1 / 12) - 1;
  const fator = Math.pow(1 + i, meses);
  const faltante = alvo - inicial * fator;
  if (faltante <= 0) return 0;
  return faltante * i / (fator - 1);
}

// ---------- Leitura do formulário ----------

interface GastoNormalizado {
  categoria: string;
  valor: string;
  subcategorias: Array<{ id: string; nome: string; valor: string }>;
}
interface ResumoGastos {
  categorias: Array<{ gasto: GastoNormalizado; detalhado: boolean; total: number }>;
  total: number;
}

interface Calculos {
  rendaBruta: number;
  rendaLiquida: number;
  fontesRenda: Array<{ nome: string; bruto: number; liquido: number }>;
  fixos: ResumoGastos;
  variaveis: ResumoGastos;
  protecaoMensal: number;
  seguros: { vida: number; residencial: number; automotivo: number; responsabilidadeCivil: number };
  investimentosMensais: number;
  totalSaidas: number;
  saldo: number;
  percepcao: number;
  imoveis: Registro[];
  automoveis: Registro[];
  dividas: Registro[];
  outrosBens: Registro[];
  aplicacoes: Array<{ nome: string; valor: number }>;
  totalImoveis: number;
  totalAutomoveis: number;
  totalAplicacoes: number;
  totalOutros: number;
  totalAtivos: number;
  totalPassivos: number;
  patrimonioLiquido: number;
}

function calcular(r: Registro): Calculos {
  const rendas = lista(r.rendas);
  const fontesRenda = rendas
    .map((rd) => ({ nome: txt(rd.categoria) || "Renda", bruto: reais(rd.valorBruto), liquido: reais(rd.valorLiquido) }))
    .filter((f) => f.bruto > 0 || f.liquido > 0);
  const rendaBruta = fontesRenda.reduce((s, f) => s + f.bruto, 0);
  const rendaLiquida = fontesRenda.reduce((s, f) => s + f.liquido, 0);

  const normalizarGastos = (v: unknown): GastoNormalizado[] =>
    lista(v).map((g) => ({
      categoria: txt(g.categoria),
      valor: txt(g.valor),
      subcategorias: lista(g.subcategorias).map((s) => ({ id: txt(s.id), nome: txt(s.nome), valor: txt(s.valor) })),
    }));
  const fixos = calcularResumoGastos(normalizarGastos(r.gastosFixos));
  const variaveis = calcularResumoGastos(normalizarGastos(r.gastosVariaveis));

  const pd = obj(r.protecaoDetalhada);
  const seguros = {
    vida: reais(pd.seguroVida),
    residencial: reais(pd.seguroResidencial),
    automotivo: reais(pd.seguroAutomotivo),
    responsabilidadeCivil: reais(pd.responsabilidadeCivil),
  };
  const protecaoMensal = seguros.vida + seguros.residencial + seguros.automotivo + seguros.responsabilidadeCivil;
  const investimentosMensais = reais(r.investimentosMensais);
  const totalSaidas = fixos.total + variaveis.total + protecaoMensal + investimentosMensais;

  const imoveis = lista(r.imoveis);
  const automoveis = lista(r.automoveis);
  const dividas = lista(r.dividas);
  const outrosBens = lista(r.outrosBens);
  const af = obj(r.aplicacoesFinanceiras);
  const aplicacoes = APLICACOES.map((a) => ({ nome: a.nome, valor: reais(af[a.chave]) })).filter((a) => a.valor > 0);

  const totalImoveis = imoveis.reduce((s, i) => s + reais(i.valor), 0);
  const totalAutomoveis = automoveis.reduce((s, i) => s + reais(i.valor), 0);
  const totalAplicacoes = aplicacoes.reduce((s, a) => s + a.valor, 0);
  const totalOutros = outrosBens.reduce((s, i) => s + reais(i.valor), 0);
  const totalAtivos = totalImoveis + totalAutomoveis + totalAplicacoes + totalOutros;
  const totalPassivos = dividas.reduce((s, d) => s + reais(d.saldoDevedor), 0);

  return {
    rendaBruta,
    rendaLiquida,
    fontesRenda,
    fixos,
    variaveis,
    protecaoMensal,
    seguros,
    investimentosMensais,
    totalSaidas,
    saldo: rendaLiquida - totalSaidas,
    percepcao: reais(obj(r.pilarOtimizacao).percepcaoSobraMensal),
    imoveis,
    automoveis,
    dividas,
    outrosBens,
    aplicacoes,
    totalImoveis,
    totalAutomoveis,
    totalAplicacoes,
    totalOutros,
    totalAtivos,
    totalPassivos,
    patrimonioLiquido: totalAtivos - totalPassivos,
  };
}

/** Total de uma categoria de gasto pelo nome (sem acento/caixa). */
const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
function totalCategoria(resumo: ResumoGastos, nome: string): number {
  const alvo = normalizar(nome);
  return resumo.categorias
    .filter((c) => normalizar(c.gasto.categoria) === alvo)
    .reduce((s, c) => s + c.total, 0);
}
function totalSubcategoria(resumo: ResumoGastos, nome: string): number {
  const alvo = normalizar(nome);
  return resumo.categorias.reduce(
    (s, c) => s + c.gasto.subcategorias.filter((sub) => normalizar(sub.nome) === alvo).reduce((a, sub) => a + reais(sub.valor), 0),
    0,
  );
}

// ---------- Montagem ----------

export function montarDossie(entrada: EntradaDossie): Dossie {
  const ref = entrada.dataReferencia ?? new Date();
  const r = obj(entrada.respostas);
  const c = calcular(r);

  const objetivosIds = Array.isArray(entrada.objetivosSelecionados)
    ? (entrada.objetivosSelecionados as unknown[]).map(txt).filter(Boolean)
    : [];
  const respostasObjetivos = obj(r.objetivos);
  const objetivoOutroTexto = txt(obj(respostasObjetivos.outro)[0]);
  const nomeObjetivo = (id: string) => (id === "outro" && objetivoOutroTexto ? objetivoOutroTexto : OBJETIVOS[id] || id);
  const objetivosNomes = objetivosIds.map(nomeObjetivo);

  const situacao = obj(r.situacaoProfissional);
  const regimeId = txt(situacao.regime);
  const profissao = txt(situacao.profissao);
  const empresario = regimeId === "empresario" || regimeId === "pj";

  const infoFamiliar = obj(r.infoFamiliar);
  const estadoCivil = txt(infoFamiliar.estadoCivil);
  const casado = /casad|uni[aã]o/i.test(estadoCivil);
  const conjuge = obj(r.conjuge);
  const filhos = lista(r.filhos);
  const pets = lista(r.pets);
  const moradia = txt(obj(r.patrimonio).moradiaAtual);

  const apos = obj(r.aposentadoria);
  const nascimento = parseDataBR(apos.dataNascimento);
  const idade = nascimento ? idadeEm(nascimento, ref) : null;
  const idadeAlvo = Number(txt(apos.idadeDesejadaAposentadoria)) || null;
  const rendaAposentadoria = reais(apos.rendaDesejadaAposentadoria);
  const jaAposentado = ehSim(apos.jaAposentado);
  const horizonte = idade !== null && idadeAlvo ? idadeAlvo - idade : null;

  const otim = obj(r.pilarOtimizacao);
  const limiteTotal = reais(otim.limiteTotalCartoes);
  const limiteDisponivel = reais(otim.limiteDisponivelCartoes);
  const limiteUsado = Math.max(0, limiteTotal - limiteDisponivel);
  const gastoMedioCartao = reais(otim.gastoMedioCartao);
  const parceladoFatura = reais(otim.valorParceladoFaturaAtual);

  const protecao = obj(r.protecaoFinanceira);
  const pilarPat = obj(r.pilarPatrimonial);

  const mesesLiquidez = c.totalSaidas > 0 ? c.totalAplicacoes / c.totalSaidas : null;
  const gap = c.percepcao > 0 ? c.percepcao - c.saldo : null;

  const secoes: Secao[] = [];

  // ===== 1. Resumo Executivo =====
  {
    const linhas: string[][] = [];
    if (objetivosNomes.length) {
      const seguintes = objetivosNomes.slice(1, 3).map((n, i) => `${n} (${i + 2}º)`);
      linhas.push(["Prioridade #1", objetivosNomes[0], seguintes.length ? `Seguida de ${juntar(seguintes)}` : "Objetivo único declarado"]);
    }
    linhas.push([
      "Patrimônio Líquido",
      moeda(c.patrimonioLiquido),
      `Ativos: ${moeda(c.totalAtivos)} | Passivos: ${moeda(c.totalPassivos)}`,
    ]);
    const obsLiquidez: string[] = [];
    if (c.totalAtivos > 0) obsLiquidez.push(`${pct(c.totalAplicacoes, c.totalAtivos, 1)} dos ativos totais`);
    if (mesesLiquidez !== null) obsLiquidez.push(`cobre ${mesesLiquidez.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} meses de custo de vida`);
    const liquidezBaixa = (mesesLiquidez !== null && mesesLiquidez < 6) || pctNum(c.totalAplicacoes, c.totalAtivos) < 10;
    linhas.push([
      "Liquidez Atual",
      moeda(c.totalAplicacoes),
      `${obsLiquidez.join("; ") || "Sem aplicações financeiras declaradas"}${liquidezBaixa && c.totalAtivos > 0 ? " (baixa liquidez)" : ""}`,
    ]);
    linhas.push([
      "Renda Mensal Líquida",
      moeda(c.rendaLiquida),
      c.fontesRenda.length === 0
        ? "Nenhuma renda declarada"
        : c.fontesRenda.length === 1
          ? `${c.fontesRenda[0].nome} — fonte única declarada`
          : `${c.fontesRenda.length} fontes: ${juntar(c.fontesRenda.map((f) => f.nome))}`,
    ]);
    linhas.push([
      "Fluxo de Caixa Real",
      `${moeda(c.saldo)} / mês`,
      `Saídas totais de ${moeda(c.totalSaidas)} (${moeda(c.saldo * 12)}/ano)`,
    ]);
    if (gap !== null) {
      linhas.push([
        "Gap de Percepção",
        `${moeda(gap)} / mês`,
        gap > 0
          ? `Cliente acha que poupa ${moeda(c.percepcao)}/mês, mas ${c.saldo < 0 ? "fecha no negativo" : `sobram ${moeda(c.saldo)}`}`
          : `Percepção alinhada: cliente estima ${moeda(c.percepcao)}/mês e o fluxo mostra ${moeda(c.saldo)}`,
      ]);
    }
    if (rendaAposentadoria > 0 || idadeAlvo) {
      linhas.push([
        "Meta Aposentadoria",
        `${rendaAposentadoria > 0 ? `${moeda(rendaAposentadoria)} / mês` : "Renda não informada"}${idadeAlvo ? ` aos ${idadeAlvo} anos` : ""}`,
        horizonte !== null ? `Horizonte de ${horizonte} anos (idade atual: ${idade} anos)` : "Idade atual não informada",
      ]);
    }
    secoes.push({
      titulo: "Resumo Executivo (Consulta Rápida)",
      blocos: [{ tipo: "tabela", cabecalho: ["Indicador", "Valor / Status Atual", "Observação Estratégica"], linhas }],
    });
  }

  // ===== 2. Objetivos e Perfil =====
  {
    const blocos: Bloco[] = [];
    if (objetivosNomes.length) {
      blocos.push(p(b("Ordem de Prioridade dos Objetivos:")));
      blocos.push({ tipo: "lista", numerada: true, itens: objetivosNomes.map((n) => [{ texto: n }]) });
    } else {
      blocos.push(rotulo("Objetivos", "não selecionados no formulário"));
    }
    if (nascimento) blocos.push(rotulo("Data de Nascimento / Idade", `${dataBR(nascimento)} (${idade} anos)`));
    const ocupacao = [profissao, REGIMES[regimeId]].filter(Boolean).join(" / ");
    if (ocupacao) blocos.push(rotulo("Ocupação e Regime", ocupacao));
    if (estadoCivil) {
      const detalhesConjuge = [
        txt(conjuge.nome),
        txt(conjuge.profissao),
        txt(conjuge.tipoPartilha) ? `regime: ${txt(conjuge.tipoPartilha)}` : "",
      ].filter(Boolean);
      blocos.push(rotulo("Estado Civil", `${estadoCivil}${detalhesConjuge.length ? ` — ${detalhesConjuge.join(" • ")}` : ""}`));
    }
    const gastoFilhos = totalCategoria(c.fixos, "Filhos");
    if (filhos.length) {
      const desc = filhos.map((f) => {
        const nasc = parseDataBR(f.dataNascimento);
        const nome = txt(f.nome) || "Filho(a)";
        return nasc ? `${nome} (${idadeEm(nasc, ref)} anos)` : nome;
      });
      blocos.push(rotulo("Filhos / Dependentes", `${plural(filhos.length, "filho(a)", "filhos")}: ${juntar(desc)}`));
    } else {
      blocos.push(
        rotulo(
          "Filhos / Dependentes",
          gastoFilhos > 0
            ? `nenhum filho cadastrado (ponto de atenção: o fluxo de caixa tem ${moeda(gastoFilhos)} na categoria "Filhos")`
            : "nenhum cadastrado",
        ),
      );
    }
    if (pets.length) {
      blocos.push(
        rotulo(
          "Pets",
          pets.map((pt) => `${txt(pt.nome) || "Pet"}${[txt(pt.tipo), txt(pt.raca)].filter(Boolean).length ? ` (${[txt(pt.tipo), txt(pt.raca)].filter(Boolean).join(" • ")})` : ""}`).join("; "),
        ),
      );
    }
    if (moradia) blocos.push(rotulo("Situação de Moradia", moradia));
    secoes.push({ titulo: "Objetivos e Perfil Pessoal / Profissional", blocos });
  }

  // ===== 3. Patrimônio e Dívidas =====
  {
    const linhas: string[][] = [];
    for (const i of c.imoveis) {
      const local = [txt(i.cidade), txt(i.estado)].filter(Boolean).join(" / ");
      linhas.push(["Imóvel", txt(i.nome) || "Imóvel", [txt(i.categoria), local].filter(Boolean).join(" • ") || "—", moeda(reais(i.valor))]);
    }
    for (const a of c.automoveis) {
      const modelo = [txt(a.marca), txt(a.modelo)].filter(Boolean).join(" ");
      linhas.push(["Automóvel", txt(a.nome) || "Automóvel", `${modelo || "—"}${txt(a.ano) ? ` (${txt(a.ano)})` : ""}`, moeda(reais(a.valor))]);
    }
    const rent = RENTABILIDADE[txt(pilarPat.rentabilidade12m)];
    for (const ap of c.aplicacoes) {
      linhas.push(["Aplicação", ap.nome, rent ? `Rentabilidade declarada: ${rent}` : "—", moeda(ap.valor)]);
    }
    for (const o of c.outrosBens) {
      linhas.push(["Outro bem", txt(o.nome) || "Bem", txt(o.tipo) || "—", moeda(reais(o.valor))]);
    }
    const destaque: number[] = [];
    destaque.push(linhas.length);
    linhas.push(["TOTAL ATIVOS", "—", "—", moeda(c.totalAtivos)]);
    for (const d of c.dividas) {
      linhas.push([
        "Passivo",
        txt(d.nome) || txt(d.tipo) || "Dívida",
        [txt(d.instituicao), txt(d.garantia) ? `garantia: ${txt(d.garantia)}` : ""].filter(Boolean).join(" • ") || txt(d.tipo) || "—",
        moeda(-reais(d.saldoDevedor)),
      ]);
    }
    destaque.push(linhas.length);
    linhas.push(["PATRIMÔNIO LÍQUIDO", "—", "—", moeda(c.patrimonioLiquido)]);

    const blocos: Bloco[] = [
      { tipo: "tabela", cabecalho: ["Tipo", "Item / Descrição", "Detalhes", "Valor (R$)"], linhas, linhasDestaque: destaque },
    ];
    const intencoes = [ESTRATEGIA_IMOVEL[txt(pilarPat.estrategiaImovel)], ESTRATEGIA_VEICULO[txt(pilarPat.estrategiaVeiculo)]].filter(Boolean);
    if (txt(pilarPat.estrategiaImovel) === "sem_interesse" && txt(pilarPat.estrategiaVeiculo) === "sem_interesse") {
      blocos.push(rotulo("Intenção de Aquisição", "Não possui interesse em comprar imóveis ou comprar/trocar veículos no momento."));
    } else if (intencoes.length) {
      const frase = juntar(intencoes);
      blocos.push(rotulo("Intenção de Aquisição", `${frase.charAt(0).toUpperCase()}${frase.slice(1)}.`));
    }
    secoes.push({ titulo: "Patrimônio e Dívidas (Balanço Patrimonial)", blocos });
  }

  // ===== 4. Proteção =====
  {
    const blocos: Bloco[] = [];
    const zerados = [
      c.seguros.vida === 0 && "Vida",
      c.seguros.residencial === 0 && "Residencial",
      c.seguros.automotivo === 0 && "Automotivo",
      c.seguros.responsabilidadeCivil === 0 && "Responsabilidade Civil",
    ].filter(Boolean) as string[];
    blocos.push(
      rotulo(
        "Desembolso Mensal com Seguros",
        `${moeda(c.protecaoMensal)}${zerados.length ? ` (${juntar(zerados)} ${zerados.length === 1 ? "zerado" : "zerados"} no fluxo)` : ""}`,
      ),
    );
    const respondidas = PERGUNTAS_PROTECAO.filter((q) => q.opcoes[txt(protecao[q.chave])]);
    const pendentes = PERGUNTAS_PROTECAO.filter((q) => !q.opcoes[txt(protecao[q.chave])]);
    if (respondidas.length) {
      blocos.push(p(b("Diagnóstico de Proteção:")));
      blocos.push({ tipo: "lista", itens: respondidas.map((q) => [b(`${q.titulo}: `), { texto: q.opcoes[txt(protecao[q.chave])] }]) });
    }
    if (pendentes.length) {
      blocos.push(rotulo("Pendências de Diagnóstico", `não foram respondidas no formulário: ${juntar(pendentes.map((q) => q.titulo))}.`));
    }
    secoes.push({ titulo: "Proteção Financeira e Gestão de Riscos", blocos });
  }

  // ===== 5. Aposentadoria =====
  {
    const blocos: Bloco[] = [];
    blocos.push(
      rotulo(
        "Status Atual",
        apos.jaAposentado ? `${jaAposentado ? "Aposentado" : "Não aposentado"}${idade !== null ? ` (${idade} anos)` : ""}` : "não informado",
      ),
    );
    if (idadeAlvo) blocos.push(rotulo("Idade Alvo", `${idadeAlvo} anos${horizonte !== null ? ` (horizonte de acumulação de ${horizonte} anos)` : ""}`));
    if (rendaAposentadoria > 0) blocos.push(rotulo("Renda Passiva Desejada", `${moeda(rendaAposentadoria)} / mês`));
    const respondidas = PERGUNTAS_APOSENTADORIA.filter((q) => q.opcoes[txt(apos[q.chave])]);
    const pendentes = PERGUNTAS_APOSENTADORIA.filter((q) => !q.opcoes[txt(apos[q.chave])]);
    if (respondidas.length) {
      blocos.push({ tipo: "lista", itens: respondidas.map((q) => [b(`${q.titulo}: `), { texto: q.opcoes[txt(apos[q.chave])] }]) });
    }
    if (pendentes.length) {
      blocos.push(rotulo("Pendências de Diagnóstico", `${juntar(pendentes.map((q) => q.titulo.charAt(0).toLowerCase() + q.titulo.slice(1)))} ainda não marcados.`));
    }
    secoes.push({ titulo: "Planejamento de Aposentadoria", blocos });
  }

  // ===== 6. Otimização e Cartões =====
  {
    const blocos: Bloco[] = [];
    const ir = IMPOSTO_RENDA[txt(otim.impostoRenda)];
    const cartao = CARTAO[txt(otim.cartaoCredito)];
    const milhas = MILHAS[txt(otim.milhas)];
    const controle = CONTROLE[txt(otim.controleGastos)];
    if (ir) blocos.push(rotulo("Gestão de Imposto de Renda", `${ir}.`));
    if (cartao) blocos.push(rotulo("Uso do Cartão e Anuidade", `${cartao}.`));
    if (milhas) blocos.push(rotulo("Milhas e Benefícios", `${milhas}.`));
    if (controle) blocos.push(rotulo("Controle de Gastos", `${controle}.`));
    if (limiteTotal > 0 || gastoMedioCartao > 0) {
      blocos.push(p(b("Raio-X Consolidado dos Cartões:")));
      const itens: Trecho[][] = [];
      if (limiteTotal > 0) {
        itens.push([b("Limite total: "), { texto: moeda(limiteTotal) }]);
        itens.push([
          b("Limite utilizado / disponível: "),
          { texto: `${moeda(limiteUsado)} comprometidos (${pct(limiteUsado, limiteTotal, 1)}) | ${moeda(limiteDisponivel)} disponíveis` },
        ]);
      }
      if (gastoMedioCartao > 0) itens.push([b("Gasto médio mensal: "), { texto: moeda(gastoMedioCartao) }]);
      itens.push([b("Parcelamentos na fatura atual: "), { texto: moeda(parceladoFatura) }]);
      blocos.push({ tipo: "lista", itens });
    }
    if (c.percepcao > 0) blocos.push(rotulo("Capacidade de Poupança Percebida", `${moeda(c.percepcao)} / mês.`));
    const faltando = [
      !ir && "gestão de imposto de renda",
      !cartao && "uso do cartão",
      !milhas && "aproveitamento de milhas/benefícios",
      !controle && "método de controle de gastos",
    ].filter(Boolean) as string[];
    if (faltando.length) blocos.push(rotulo("Campos não preenchidos", `${juntar(faltando)}.`));
    secoes.push({ titulo: "Otimização Financeira e Cartões de Crédito", blocos });
  }

  // ===== 7. Fluxo de Caixa =====
  {
    const blocos: Bloco[] = [];
    blocos.push({ tipo: "subtitulo", texto: "Receitas" });
    if (c.fontesRenda.length) {
      blocos.push({
        tipo: "lista",
        itens: c.fontesRenda.map((f) => [
          b(`${f.nome}: `),
          { texto: f.bruto === f.liquido ? `${moeda(f.liquido)} (Bruto e Líquido)` : `Bruto ${moeda(f.bruto)} | Líquido ${moeda(f.liquido)}` },
        ]),
      });
    } else {
      blocos.push(p("Nenhuma renda declarada."));
    }

    const listarGastos = (resumo: ResumoGastos) =>
      resumo.categorias
        .filter((cat) => cat.total > 0)
        .sort((a, b2) => b2.total - a.total)
        .map((cat) => {
          const subs = cat.detalhado
            ? cat.gasto.subcategorias.filter((s) => reais(s.valor) > 0).map((s) => `${s.nome} (${moeda(reais(s.valor))})`)
            : [];
          return [b(`${cat.gasto.categoria} (${moeda(cat.total)})`), { texto: subs.length ? `: ${subs.join(", ")}` : "" }];
        });

    const percFixo = pctNum(c.fixos.total, c.rendaLiquida);
    const percVar = pctNum(c.variaveis.total, c.rendaLiquida);
    blocos.push({
      tipo: "subtitulo",
      texto: `Gastos Fixos — Total: ${moeda(c.fixos.total)} (${pct(c.fixos.total, c.rendaLiquida)} da renda${percFixo > METAS.fixo ? " ⚠️" : ""} | Meta ideal: até ${METAS.fixo}%)`,
    });
    const fixosItens = listarGastos(c.fixos);
    blocos.push(fixosItens.length ? { tipo: "lista", itens: fixosItens } : p("Nenhum gasto fixo informado."));
    blocos.push({
      tipo: "subtitulo",
      texto: `Gastos Variáveis — Total: ${moeda(c.variaveis.total)} (${pct(c.variaveis.total, c.rendaLiquida)} da renda${percVar > METAS.variavel ? " ⚠️" : ""} | Meta ideal: até ${METAS.variavel}%)`,
    });
    const varItens = listarGastos(c.variaveis);
    blocos.push(varItens.length ? { tipo: "lista", itens: varItens } : p("Nenhum gasto variável informado."));

    blocos.push({ tipo: "subtitulo", texto: "Proteção e Investimentos" });
    blocos.push({
      tipo: "lista",
      itens: [
        [b("Proteção (Seguros): "), { texto: `${moeda(c.protecaoMensal)} (${pct(c.protecaoMensal, c.rendaLiquida)} | Meta ideal: ${METAS.protecao}%)` }],
        [b("Investimentos Mensais Atuais: "), { texto: `${moeda(c.investimentosMensais)} (${pct(c.investimentosMensais, c.rendaLiquida)} | Meta ideal: ${METAS.investimento}%)` }],
      ],
    });

    blocos.push({ tipo: "subtitulo", texto: "Fechamento do Fluxo" });
    const fechamento: Trecho[][] = [
      [b("Total de Saídas: "), { texto: `${moeda(c.totalSaidas)} / mês` }],
      [b("Saldo Final Mensal: "), { texto: `${moeda(c.saldo)} (${moeda(c.saldo * 12)} / ano)` }],
    ];
    if (gap !== null) {
      fechamento.push([
        b(`Diferença vs. Expectativa de Poupança (${moeda(c.percepcao)}/mês): `),
        { texto: `${moeda(gap)} / mês (${moeda(gap * 12)} / ano)` },
      ]);
    }
    blocos.push({ tipo: "lista", itens: fechamento });
    secoes.push({ titulo: "Fluxo de Caixa Real (Auditoria Mensal)", blocos });
  }

  // ===== 8. Pontos de atenção (regras) =====
  const alertas: Alerta[] = [];
  const topVariaveis = c.variaveis.categorias
    .filter((cat) => cat.total > 0)
    .sort((a, b2) => b2.total - a.total)
    .slice(0, 2)
    .map((cat) => `${cat.gasto.categoria} (${moeda(cat.total)})`);
  const percVar = pctNum(c.variaveis.total, c.rendaLiquida);
  const percFixo = pctNum(c.fixos.total, c.rendaLiquida);

  // 8.1 Gap de percepção / saldo negativo
  if (gap !== null && gap > c.percepcao * 0.1 && gap > 100) {
    const foco =
      percVar > METAS.variavel && topVariaveis.length
        ? ` O foco imediato deve ser auditar os Gastos Variáveis (${pct(c.variaveis.total, c.rendaLiquida)} da renda), especialmente ${juntar(topVariaveis)}.`
        : percFixo > METAS.fixo
          ? ` O foco imediato deve ser revisar os Gastos Fixos (${pct(c.fixos.total, c.rendaLiquida)} da renda).`
          : "";
    alertas.push({
      titulo: `Choque de Realidade no Fluxo de Caixa (Gap de ${moeda(gap)}/mês)`,
      texto: `O cliente acredita que consegue poupar ${moeda(c.percepcao)}/mês, mas na prática ${c.saldo < 0 ? `tem déficit de ${moeda(-c.saldo)}/mês` : `sobram apenas ${moeda(c.saldo)}/mês`}.${foco}`,
    });
  } else if (c.saldo < 0) {
    alertas.push({
      titulo: `Fluxo de Caixa Negativo (${moeda(c.saldo)}/mês)`,
      texto: `As saídas (${moeda(c.totalSaidas)}) superam a renda líquida (${moeda(c.rendaLiquida)}).${topVariaveis.length ? ` Maiores gastos variáveis: ${juntar(topVariaveis)}.` : ""}`,
    });
  } else if (percVar > METAS.variavel && topVariaveis.length) {
    alertas.push({
      titulo: `Gastos Variáveis Acima da Meta (${pct(c.variaveis.total, c.rendaLiquida)} da renda)`,
      texto: `A meta é até ${METAS.variavel}%. Maiores categorias: ${juntar(topVariaveis)}.`,
    });
  }

  // 8.2 Despesas que deveriam existir e estão zeradas
  {
    const ocultas: string[] = [];
    const dividaFluxo = totalCategoria(c.fixos, "Dívidas");
    if (c.totalPassivos > 0 && dividaFluxo === 0) {
      const desc = c.dividas
        .map((d) => `${txt(d.nome) || txt(d.tipo) || "dívida"} (${milhoes(reais(d.saldoDevedor))}${txt(d.instituicao) ? ` na ${txt(d.instituicao)}` : ""})`);
      ocultas.push(`${c.dividas.length === 1 ? "parcela do" : "parcelas de"} ${juntar(desc)}`);
    }
    if (moradia && totalCategoria(c.fixos, "Contas residenciais") === 0) {
      ocultas.push("contas residenciais (água, luz, internet, gás, condomínio)");
    }
    if (moradia === "Imóvel Alugado" && totalSubcategoria(c.fixos, "Aluguel") === 0 && totalCategoria(c.fixos, "Habitação") === 0) {
      ocultas.push("aluguel da moradia");
    }
    if (c.imoveis.length && totalSubcategoria(c.fixos, "IPTU") === 0) ocultas.push("IPTU dos imóveis");
    if (c.automoveis.length) {
      const veic: string[] = [];
      if (totalCategoria(c.variaveis, "Automóvel") === 0) veic.push("combustível/manutenção");
      if (totalSubcategoria(c.fixos, "IPVA") === 0) veic.push("IPVA");
      if (c.seguros.automotivo === 0) veic.push("seguro");
      if (veic.length) ocultas.push(`${juntar(veic)} ${c.automoveis.length === 1 ? "do veículo" : `dos ${c.automoveis.length} veículos`}`);
    }

    const naoResidenciais = c.imoveis.filter((i) => !ehSim(i.reside));
    const rendaAluguel = c.fontesRenda.filter((f) => normalizar(f.nome).includes("aluguel")).reduce((s, f) => s + f.liquido, 0);
    const itens: string[] = [];
    if (ocultas.length) {
      itens.push(
        `Custos essenciais zerados no fluxo pessoal: ${juntar(ocultas)}.${empresario ? " Verificar se são pagos diretamente pela empresa (confusão patrimonial)." : " Confirmar se de fato não existem ou se foram esquecidos."}`,
      );
    }
    if (naoResidenciais.length && rendaAluguel === 0) {
      const alugados = naoResidenciais.filter((i) => ehSim(i.alugando));
      const total = naoResidenciais.reduce((s, i) => s + reais(i.valor), 0);
      itens.push(
        alugados.length
          ? `${plural(alugados.length, "imóvel está marcado", "imóveis estão marcados")} como alugado, mas não há renda de aluguel no fluxo.`
          : `Levantar se ${naoResidenciais.length === 1 ? "o imóvel onde o cliente não reside" : `os ${naoResidenciais.length} imóveis onde o cliente não reside`} (${moeda(total)}) ${naoResidenciais.length === 1 ? "gera" : "geram"} renda de aluguel não declarada no fluxo.`,
      );
    }
    if (itens.length) {
      alertas.push({
        titulo: empresario ? "Cruzamento PF x PJ e Despesas Ocultas" : "Despesas Ocultas no Fluxo",
        texto: itens.join(" "),
      });
    }
  }

  // 8.3 Cartão
  if (limiteTotal > 0) {
    const usoPct = pctNum(limiteUsado, limiteTotal);
    const incoerente = gastoMedioCartao > 0 && limiteUsado > gastoMedioCartao * 1.5 && parceladoFatura === 0;
    if (incoerente || usoPct >= 50) {
      alertas.push({
        titulo: incoerente ? "Inconsistência de Cartão vs. Fluxo" : `Limite de Cartão Comprometido (${pct(limiteUsado, limiteTotal, 1)})`,
        texto: incoerente
          ? `O gasto médio mensal no cartão é de ${moeda(gastoMedioCartao)}, mas o limite comprometido atual está em ${moeda(limiteUsado)} (${pct(limiteUsado, limiteTotal, 1)} dos ${moeda(limiteTotal)}) sem parcelamentos declarados na fatura atual. Verificar se há faturas acumuladas${empresario ? " ou despesas da PJ no cartão PF" : ""}.`
          : `${moeda(limiteUsado)} dos ${moeda(limiteTotal)} de limite estão comprometidos${parceladoFatura > 0 ? `, com ${moeda(parceladoFatura)} parcelados na fatura atual` : ""}.`,
      });
    }
  }

  // 8.4 Proteção familiar
  {
    const temDependentes = filhos.length > 0 || totalCategoria(c.fixos, "Filhos") > 0 || casado;
    const acoes: string[] = [];
    if (mesesLiquidez !== null && mesesLiquidez < 6) {
      acoes.push(`Reserva de emergência${empresario ? " separada da empresa" : ""} (hoje cobre ${mesesLiquidez.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} meses; meta mínima de 6)`);
    }
    if (c.seguros.vida === 0 && temDependentes) {
      acoes.push(`Seguro de vida e invalidez (proteção de renda${empresario ? " do sócio" : ""})`);
    }
    const semSeguro = [
      ...c.imoveis.filter((i) => !ehSim(i.segurado)).map(() => "imóvel"),
      ...c.automoveis.filter((a) => !ehSim(a.segurado)).map(() => "veículo"),
    ];
    if (semSeguro.length && c.seguros.residencial + c.seguros.automotivo === 0) {
      acoes.push("Seguro patrimonial (imóveis e veículos sem seguro declarado)");
    }
    if (c.imoveis.length && txt(protecao.sucessao) !== "tenho_estrategia") {
      acoes.push(`Levantamento ${casado ? "do regime de casamento / " : ""}planejamento sucessório dos ${plural(c.imoveis.length, "imóvel", "imóveis")}`);
    }
    if (acoes.length && (temDependentes || c.protecaoMensal === 0)) {
      const posFamilia = objetivosIds.indexOf("familia");
      const perfil = [
        empresario ? "empresário" : "",
        casado ? "casado" : "",
        filhos.length ? `com ${plural(filhos.length, "filho", "filhos")}` : temDependentes ? "com dependentes" : "",
      ].filter(Boolean).join(" ");
      alertas.push({
        titulo: `Blindagem Familiar e Sucessória${posFamilia >= 0 ? ` (Prioridade #${posFamilia + 1})` : ""}`,
        texto: `${perfil ? `Perfil ${perfil}, com` : "Com"} ${moeda(c.protecaoMensal)} em seguros e ${moeda(c.totalAplicacoes)} de liquidez. É importante estruturar:`,
        itens: acoes,
      });
    }
  }

  // 8.5 Aposentadoria
  if (rendaAposentadoria > 0 && horizonte !== null && horizonte > 0 && !jaAposentado) {
    const rendaAnual = rendaAposentadoria * 12;
    const capitalPerpetuo = rendaAnual / TAXA_REAL_APOSENTADORIA;
    const capitalConsumo =
      rendaAnual * (1 - Math.pow(1 + TAXA_REAL_APOSENTADORIA, -ANOS_CONSUMO_APOSENTADORIA)) / TAXA_REAL_APOSENTADORIA;
    const aporte = aporteMensalNecessario(capitalConsumo, c.totalAplicacoes, horizonte * 12, TAXA_REAL_APOSENTADORIA);
    const viavel = c.investimentosMensais >= aporte;
    alertas.push({
      titulo: `Plano de Aposentadoria (Meta ${moeda(rendaAposentadoria)}/mês aos ${idadeAlvo} anos)`,
      texto:
        `Para gerar ${moeda(rendaAposentadoria)}/mês reais em ${horizonte} anos é preciso acumular entre ${milhoes(capitalConsumo)} ` +
        `(consumindo o capital em ${ANOS_CONSUMO_APOSENTADORIA} anos) e ${milhoes(capitalPerpetuo)} (vivendo só dos rendimentos), ` +
        `considerando juros reais de ${(TAXA_REAL_APOSENTADORIA * 100).toLocaleString("pt-BR")}% a.a. ` +
        `Partindo de ${moeda(c.totalAplicacoes)} aplicados, só o cenário mínimo exige aportar cerca de ${moeda(aporte)}/mês. ` +
        (viavel
          ? `O aporte atual (${moeda(c.investimentosMensais)}/mês) é compatível com a meta.`
          : `Com o aporte atual de ${moeda(c.investimentosMensais)}/mês, a meta é inviável sem reestruturação do fluxo de caixa${c.percepcao > 0 ? ` (liberação dos ${moeda(c.percepcao)}/mês pretendidos)` : ""}${c.imoveis.some((i) => !ehSim(i.reside)) ? " e possível monetização dos imóveis em que o cliente não reside" : ""}.`),
    });
  }

  // 8.6 Endividamento alto
  if (c.totalAtivos > 0 && c.totalPassivos / c.totalAtivos >= 0.5) {
    alertas.push({
      titulo: `Endividamento Elevado (${pct(c.totalPassivos, c.totalAtivos)} dos ativos)`,
      texto: `As dívidas somam ${moeda(c.totalPassivos)} frente a ${moeda(c.totalAtivos)} em ativos. Avaliar portabilidade, amortização e custo efetivo de cada contrato.`,
    });
  }

  return {
    titulo: "Dossiê de Coleta de Dados – Consultoria Financeira",
    clienteNome: txt(entrada.clienteNome) || "Cliente",
    consultorNome: txt(entrada.consultorNome) || undefined,
    dataEmissao: dataBR(ref),
    secoes,
    alertas,
    anotacoes: txt(r.notas).split(/\n+/).map((l) => l.trim()).filter(Boolean),
  };
}
