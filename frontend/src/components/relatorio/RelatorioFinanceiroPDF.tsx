import {
  Document,
  Image,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import trfHeaderMark from "./trf-header-mark.png";
import {
  faixaCores,
  faixaLabel,
  feedbackDiagnosticoGeral,
  feedbackPilar,
  pilaresMeta,
} from "@/lib/scoring";
import type { PilarId, ResultadoGeral } from "@/lib/scoring";

interface FluxoResumo {
  totalRendaLiquida: number;
  totalGastosFixos: number;
  totalGastosVariaveis: number;
  totalProtecao: number;
  totalInvestimentos: number;
  saldoFinal: number;
  capacidadePoupar: number;
  percFixo: number;
  percVariavel: number;
  percProtecao: number;
  percInvestimento: number;
}

export interface RelatorioFinanceiroPDFProps {
  resultado: ResultadoGeral;
  nomeCliente?: string;
  consultorNome?: string;
  dataEmissao?: string;
  patrimonioLiquido?: number;
  fluxo?: FluxoResumo;
}

const NAVY = "#060c22";
const NAVY_2 = "#0c1938";
const BLUE = "#0052e2";
const BLUE_LIGHT = "#3a8dff";
const CYAN = "#00d2ff";
const INK = "#0f172a";
const MUTED = "#526079";
const LINE = "#dce4ef";
const PAPER = "#f3f6fa";

const styles = StyleSheet.create({
  cover: {
    backgroundColor: NAVY,
    color: "#ffffff",
    paddingTop: 38,
    paddingHorizontal: 42,
    paddingBottom: 34,
    fontFamily: "Helvetica",
  },
  page: {
    backgroundColor: "#ffffff",
    color: INK,
    paddingTop: 74,
    paddingHorizontal: 42,
    paddingBottom: 52,
    fontFamily: "Helvetica",
    fontSize: 9,
  },
  pageSoft: {
    backgroundColor: PAPER,
    color: INK,
    paddingTop: 74,
    paddingHorizontal: 42,
    paddingBottom: 52,
    fontFamily: "Helvetica",
    fontSize: 9,
  },
  coverGridVertical: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 164,
    width: 1,
    backgroundColor: "#ffffff",
    opacity: 0.035,
  },
  coverGridVerticalTwo: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 122,
    width: 1,
    backgroundColor: "#ffffff",
    opacity: 0.035,
  },
  coverGridHorizontal: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 168,
    height: 1,
    backgroundColor: "#ffffff",
    opacity: 0.035,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoTextLight: {
    marginLeft: 8,
    color: "#ffffff",
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 2.5,
  },
  logoTextDark: {
    marginLeft: 7,
    color: NAVY,
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 2.2,
  },
  coverTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#26314d",
  },
  confidential: {
    color: "#8fa0bb",
    fontSize: 6.5,
    letterSpacing: 1.5,
  },
  eyebrow: {
    marginTop: 48,
    color: CYAN,
    fontFamily: "Courier-Bold",
    fontSize: 7.5,
    letterSpacing: 1.8,
  },
  coverTitle: {
    width: 420,
    marginTop: 14,
    fontSize: 37,
    lineHeight: 1.04,
    letterSpacing: -1.4,
    fontFamily: "Helvetica",
  },
  coverTitleAccent: {
    color: BLUE_LIGHT,
  },
  coverIntro: {
    marginTop: 22,
    width: 420,
    color: "#b5c1d5",
    fontSize: 11,
    lineHeight: 1.55,
  },
  scoreRow: {
    marginTop: 34,
    flexDirection: "row",
    alignItems: "center",
  },
  scoreCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: NAVY_2,
  },
  scoreNumber: {
    fontSize: 31,
    fontFamily: "Helvetica-Bold",
    lineHeight: 1,
  },
  scoreLabel: {
    marginTop: 5,
    color: "#8fa0bb",
    fontSize: 6.5,
    letterSpacing: 1,
  },
  scoreSummary: {
    flex: 1,
    marginLeft: 24,
  },
  scoreStatus: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    marginBottom: 7,
  },
  scoreFeedback: {
    color: "#b5c1d5",
    fontSize: 8.5,
    lineHeight: 1.55,
  },
  nextStepBox: {
    marginTop: 20,
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#254d8e",
    backgroundColor: "#0a1735",
  },
  nextStepLabel: {
    color: CYAN,
    fontFamily: "Courier-Bold",
    fontSize: 6.5,
    letterSpacing: 1.4,
    marginBottom: 6,
  },
  nextStepText: {
    color: "#e3ebf7",
    fontSize: 8.5,
    lineHeight: 1.5,
  },
  coverMeta: {
    marginTop: 28,
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#26314d",
    paddingTop: 15,
  },
  coverMetaItem: {
    flex: 1,
    paddingRight: 12,
  },
  metaLabel: {
    color: "#71819c",
    fontFamily: "Courier-Bold",
    fontSize: 5.8,
    letterSpacing: 1.1,
    marginBottom: 4,
  },
  metaValue: {
    color: "#ffffff",
    fontSize: 8.5,
  },
  header: {
    position: "absolute",
    top: 26,
    left: 42,
    right: 42,
    height: 29,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: LINE,
    paddingBottom: 10,
  },
  headerSection: {
    color: BLUE,
    fontFamily: "Courier-Bold",
    fontSize: 6.3,
    letterSpacing: 1.3,
  },
  headerBrand: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerBrandMark: {
    width: 36,
    height: 21,
    objectFit: "contain",
  },
  headerBrandText: {
    marginLeft: 7,
    color: NAVY,
    fontFamily: "Helvetica-Bold",
    fontSize: 6.8,
    letterSpacing: 2.2,
  },
  footer: {
    position: "absolute",
    left: 42,
    right: 42,
    bottom: 20,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: LINE,
    flexDirection: "row",
    justifyContent: "space-between",
    color: "#8290a4",
    fontSize: 6.5,
  },
  sectionEyebrow: {
    color: BLUE,
    fontFamily: "Courier-Bold",
    fontSize: 7,
    letterSpacing: 1.6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 25,
    lineHeight: 1.08,
    letterSpacing: -0.7,
    marginBottom: 9,
  },
  sectionLead: {
    maxWidth: 420,
    color: MUTED,
    fontSize: 9.5,
    lineHeight: 1.55,
    marginBottom: 22,
  },
  pillarsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -4,
  },
  pillarSummaryCard: {
    width: "31.8%",
    margin: 4,
    padding: 12,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: "#fbfcfe",
  },
  pillarIndex: {
    color: BLUE,
    fontFamily: "Courier-Bold",
    fontSize: 6,
    letterSpacing: 1,
  },
  pillarSummaryTitle: {
    minHeight: 25,
    marginTop: 7,
    color: INK,
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    lineHeight: 1.25,
  },
  pillarSummaryScore: {
    marginTop: 9,
    fontSize: 19,
    fontFamily: "Helvetica-Bold",
  },
  progressTrack: {
    marginTop: 8,
    width: "100%",
    height: 4,
    borderRadius: 2,
    backgroundColor: "#e8edf4",
    overflow: "hidden",
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  pillarCard: {
    marginBottom: 13,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: "#ffffff",
    overflow: "hidden",
  },
  pillarColorStrip: {
    height: 5,
  },
  pillarBody: {
    padding: 15,
  },
  pillarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  pillarHeadingWrap: {
    width: "78%",
  },
  pillarTitle: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
  },
  pillarSubtitle: {
    color: MUTED,
    fontSize: 7.5,
    lineHeight: 1.35,
    marginTop: 3,
  },
  pillarScore: {
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    textAlign: "right",
  },
  pillarStatus: {
    marginTop: 2,
    fontSize: 5.8,
    fontFamily: "Courier-Bold",
    letterSpacing: 1,
    textAlign: "right",
  },
  pillarFeedbackTitle: {
    marginTop: 12,
    color: INK,
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
  },
  pillarFeedback: {
    marginTop: 5,
    color: MUTED,
    fontSize: 8.3,
    lineHeight: 1.5,
  },
  pillarNext: {
    marginTop: 10,
    padding: 9,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: "#f7f9fc",
  },
  pillarNextLabel: {
    color: BLUE,
    fontFamily: "Courier-Bold",
    fontSize: 5.7,
    letterSpacing: 1,
    marginBottom: 4,
  },
  pillarNextText: {
    color: "#334155",
    fontSize: 7.7,
    lineHeight: 1.45,
  },
  distribution: {
    flexDirection: "row",
    height: 27,
    borderRadius: 6,
    overflow: "hidden",
    marginTop: 8,
    marginBottom: 18,
  },
  distributionItem: {
    alignItems: "center",
    justifyContent: "center",
  },
  distributionText: {
    color: "#ffffff",
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
  },
  financeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -4,
  },
  financeCard: {
    width: "31.8%",
    margin: 4,
    padding: 11,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: "#ffffff",
  },
  financeLabel: {
    color: "#71819c",
    fontFamily: "Courier-Bold",
    fontSize: 5.6,
    letterSpacing: 0.8,
    marginBottom: 5,
  },
  financeValue: {
    color: INK,
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
  },
  savingBox: {
    marginTop: 16,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 7,
    backgroundColor: NAVY,
  },
  savingLabel: {
    color: "#b5c1d5",
    fontSize: 8,
  },
  savingValue: {
    color: CYAN,
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
  },
  comparisonWrap: {
    marginTop: 23,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: LINE,
  },
  comparisonTitle: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    marginBottom: 4,
  },
  comparisonLead: {
    color: MUTED,
    fontSize: 7.5,
    marginBottom: 15,
  },
  comparisonRow: {
    marginBottom: 13,
  },
  comparisonTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  comparisonName: {
    color: "#334155",
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
  },
  comparisonValues: {
    color: MUTED,
    fontSize: 7,
  },
  comparisonBar: {
    position: "relative",
    height: 9,
    borderRadius: 5,
    backgroundColor: "#e8edf4",
    overflow: "hidden",
  },
  comparisonFill: {
    height: 9,
    borderRadius: 5,
  },
  comparisonIdeal: {
    position: "absolute",
    top: -1,
    width: 2,
    height: 11,
    backgroundColor: NAVY,
  },
  solutionHero: {
    marginBottom: 26,
    padding: 23,
    borderRadius: 10,
    backgroundColor: NAVY,
  },
  solutionEyebrow: {
    color: CYAN,
    fontFamily: "Courier-Bold",
    fontSize: 6.5,
    letterSpacing: 1.4,
    marginBottom: 11,
  },
  solutionTitle: {
    color: "#ffffff",
    fontSize: 23,
    lineHeight: 1.08,
    letterSpacing: -0.6,
    marginBottom: 11,
  },
  solutionLead: {
    color: "#b5c1d5",
    fontSize: 9,
    lineHeight: 1.55,
  },
  stagesRow: {
    flexDirection: "row",
    marginHorizontal: -5,
  },
  stageCard: {
    width: "50%",
    margin: 5,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: "#ffffff",
  },
  stageNumber: {
    color: BLUE,
    fontFamily: "Courier-Bold",
    fontSize: 6.5,
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  stageTitle: {
    color: INK,
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    marginBottom: 7,
  },
  stageText: {
    color: MUTED,
    fontSize: 8,
    lineHeight: 1.5,
  },
  benefitsTitle: {
    marginTop: 25,
    marginBottom: 12,
    color: INK,
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
  },
  benefitsRow: {
    flexDirection: "row",
    marginHorizontal: -4,
  },
  benefitCard: {
    width: "33.33%",
    margin: 4,
    padding: 13,
    borderRadius: 7,
    backgroundColor: "#eaf2ff",
    borderWidth: 1,
    borderColor: "#c9dbff",
  },
  benefitTitle: {
    color: BLUE,
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    lineHeight: 1.3,
    marginBottom: 5,
  },
  benefitText: {
    color: MUTED,
    fontSize: 7.2,
    lineHeight: 1.4,
  },
  closingBox: {
    marginTop: 27,
    padding: 18,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#9cbcff",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  closingTextWrap: {
    width: "72%",
  },
  closingKicker: {
    color: BLUE,
    fontFamily: "Courier-Bold",
    fontSize: 6,
    letterSpacing: 1,
    marginBottom: 5,
  },
  closingTitle: {
    color: INK,
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    lineHeight: 1.3,
  },
  closingMark: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BLUE,
    color: "#ffffff",
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
  },
});

const moedaBR = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number.isFinite(value) ? value : 0);

const textReplacements: Array<[RegExp, string]> = [
  [/\bVoce\b/g, "Você"], [/\bvoce\b/g, "você"],
  [/\bNao\b/g, "Não"], [/\bnao\b/g, "não"],
  [/\bEsta\b/g, "Está"], [/\besta\b/g, "está"],
  [/\bEstao\b/g, "Estão"], [/\bestao\b/g, "estão"],
  [/\bSituacao\b/g, "Situação"], [/\bsituacao\b/g, "situação"],
  [/\bFinancas\b/g, "Finanças"], [/\bfinancas\b/g, "finanças"],
  [/\bPatrimonio\b/g, "Patrimônio"], [/\bpatrimonio\b/g, "patrimônio"],
  [/\bLiquido\b/g, "Líquido"], [/\bliquido\b/g, "líquido"],
  [/\bDividas\b/g, "Dívidas"], [/\bdividas\b/g, "dívidas"],
  [/\bSaude\b/g, "Saúde"], [/\bsaude\b/g, "saúde"],
  [/\bProtecao\b/g, "Proteção"], [/\bprotecao\b/g, "proteção"],
  [/\bSeguranca\b/g, "Segurança"], [/\bseguranca\b/g, "segurança"],
  [/\bIntencao\b/g, "Intenção"], [/\bintencao\b/g, "intenção"],
  [/\bOrganizacao\b/g, "Organização"], [/\borganizacao\b/g, "organização"],
  [/\bEstrategia\b/g, "Estratégia"], [/\bestrategia\b/g, "estratégia"],
  [/\bEstrategias\b/g, "Estratégias"], [/\bestrategias\b/g, "estratégias"],
  [/\bTributarias\b/g, "Tributárias"], [/\btributarias\b/g, "tributárias"],
  [/\bAquisicao\b/g, "Aquisição"], [/\baquisicao\b/g, "aquisição"],
  [/\bAquisicoes\b/g, "Aquisições"], [/\baquisicoes\b/g, "aquisições"],
  [/\bInflacao\b/g, "Inflação"], [/\binflacao\b/g, "inflação"],
  [/\bBasico\b/g, "Básico"], [/\bbasico\b/g, "básico"],
  [/\bConstancia\b/g, "Constância"], [/\bconstancia\b/g, "constância"],
  [/\bEmergencia\b/g, "Emergência"], [/\bemergencia\b/g, "emergência"],
  [/\bAnalise\b/g, "Análise"], [/\banalise\b/g, "análise"],
  [/\bOtimizacao\b/g, "Otimização"], [/\botimizacao\b/g, "otimização"],
  [/\bIndependencia\b/g, "Independência"], [/\bindependencia\b/g, "independência"],
  [/\bEficiencia\b/g, "Eficiência"], [/\beficiencia\b/g, "eficiência"],
  [/\bCartoes\b/g, "Cartões"], [/\bcartoes\b/g, "cartões"],
  [/\bCredito\b/g, "Crédito"], [/\bcredito\b/g, "crédito"],
  [/\bBeneficios\b/g, "Benefícios"], [/\bbeneficios\b/g, "benefícios"],
  [/\bAcumulo\b/g, "Acúmulo"], [/\bacumulo\b/g, "acúmulo"],
  [/\bRestituicao\b/g, "Restituição"], [/\brestituicao\b/g, "restituição"],
  [/\bOrcamento\b/g, "Orçamento"], [/\borcamento\b/g, "orçamento"],
  [/\bAderencia\b/g, "Aderência"], [/\baderencia\b/g, "aderência"],
  [/\bDominio\b/g, "Domínio"], [/\bdominio\b/g, "domínio"],
  [/\bNumeros\b/g, "Números"], [/\bnumeros\b/g, "números"],
  [/\bPrevidencia\b/g, "Previdência"], [/\bprevidencia\b/g, "previdência"],
  [/\bPublica\b/g, "Pública"], [/\bpublica\b/g, "pública"],
  [/\bMes\b/g, "Mês"], [/\bmes\b/g, "mês"],
  [/\bPercepcao\b/g, "Percepção"], [/\bpercepcao\b/g, "percepção"],
  [/\bMatematica\b/g, "Matemática"], [/\bmatematica\b/g, "matemática"],
  [/\bProximo\b/g, "Próximo"], [/\bproximo\b/g, "próximo"],
  [/\bRapido\b/g, "Rápido"], [/\brapido\b/g, "rápido"],
  [/\bMedio\b/g, "Médio"], [/\bmedio\b/g, "médio"],
  [/\bConstrucao\b/g, "Construção"], [/\bconstrucao\b/g, "construção"],
  [/\bSaudavel\b/g, "Saudável"], [/\bsaudavel\b/g, "saudável"],
  [/\bParabens\b/g, "Parabéns"], [/\bparabens\b/g, "parabéns"],
  [/\bVeiculos\b/g, "Veículos"], [/\bveiculos\b/g, "veículos"],
  [/\bImoveis\b/g, "Imóveis"], [/\bimoveis\b/g, "imóveis"],
  [/\bDesperdicio\b/g, "Desperdício"], [/\bdesperdicio\b/g, "desperdício"],
  [/\bSolida\b/g, "Sólida"], [/\bsolida\b/g, "sólida"],
  [/\bEspecificos\b/g, "Específicos"], [/\bespecificos\b/g, "específicos"],
  [/\bSucessorio\b/g, "Sucessório"], [/\bsucessorio\b/g, "sucessório"],
  [/\bPadrao\b/g, "Padrão"], [/\bpadrao\b/g, "padrão"],
  [/\bPratico\b/g, "Prático"], [/\bpratico\b/g, "prático"],
  [/\bFacil\b/g, "Fácil"], [/\bfacil\b/g, "fácil"],
  [/\bProprio\b/g, "Próprio"], [/\bproprio\b/g, "próprio"],
  [/\bMedia\b/g, "Média"], [/\bmedia\b/g, "média"],
  [/\bDiarias\b/g, "Diárias"], [/\bdiarias\b/g, "diárias"],
  [/\bVariaveis\b/g, "Variáveis"], [/\bvariaveis\b/g, "variáveis"],
  [/\bAtras\b/g, "Atrás"], [/\batras\b/g, "atrás"],
];

const textoPDF = (text: string) =>
  textReplacements.reduce((current, [pattern, replacement]) => current.replace(pattern, replacement), text);

const headerMarkSource =
  typeof window === "undefined"
    ? `http://127.0.0.1:3010${trfHeaderMark.src}`
    : new URL(trfHeaderMark.src, window.location.origin).href;

function TrfFinanceLogo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  const fill = light ? "#ffffff" : NAVY;
  return (
    <View style={styles.logoRow}>
      <Svg width={compact ? 36 : 46} height={compact ? 21 : 27} viewBox="0 0 497.51 281.57">
        <Path d="M100.67,163.29l-1.88,117.62-68.76-.04c.27-71.82,58.09-178.11,136.99-180.25l.11,62.66h-66.47Z" fill={fill} />
        <Path d="M438.37,149.5l-.07,132.05-58.96.02-.18-131.74-44.34-.42.23-49.59,44.24-.44c.81-55.08,52.76-98.4,118.24-99.38l-.17,49.58-58.63.34-.35,49.29,44.12.66.41,49.51-44.52.11Z" fill={fill} />
        <Path d="M319.62,99.58l.22,49.38-79.04.74-.3,131.59-57.38.06.08-181.69,56.94-.14,1.13,39.41c8.09-22.59,27.08-37.59,53.47-38.5l24.9-.85Z" fill={fill} />
        <Path d="M0,100.76h82.84v32.86c0,16.36-13.28,29.64-29.64,29.64H0v-62.49h0Z" fill={fill} />
      </Svg>
      <Text style={light ? styles.logoTextLight : styles.logoTextDark}>FINANCE</Text>
    </View>
  );
}

function PageHeader({ section }: { section: string }) {
  return (
    <View style={styles.header} fixed>
      <View style={styles.headerBrand}>
        <Image src={headerMarkSource} style={styles.headerBrandMark} />
        <Text style={styles.headerBrandText}>FINANCE</Text>
      </View>
      <Text style={styles.headerSection}>{section}</Text>
    </View>
  );
}

function PageFooter({ nomeCliente }: { nomeCliente?: string }) {
  return (
    <View style={styles.footer} fixed>
      <Text>Diagnóstico financeiro confidencial{nomeCliente ? ` - ${nomeCliente}` : ""}</Text>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  );
}

function PillarProgress({ value, color }: { value: number; color: string }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }]} />
    </View>
  );
}

function PillarDetail({ pillar }: { pillar: ResultadoGeral["pilares"][number] }) {
  const color = faixaCores[pillar.faixa].hex;
  const meta = pilaresMeta[pillar.id];
  const feedback = feedbackPilar(pillar.id, pillar.faixa);

  return (
    <View style={styles.pillarCard} wrap={false}>
      <View style={[styles.pillarColorStrip, { backgroundColor: color }]} />
      <View style={styles.pillarBody}>
        <View style={styles.pillarHeader}>
          <View style={styles.pillarHeadingWrap}>
            <Text style={styles.pillarTitle}>{textoPDF(meta.titulo)}</Text>
            <Text style={styles.pillarSubtitle}>{textoPDF(meta.subtitulo)}</Text>
          </View>
          <View>
            <Text style={[styles.pillarScore, { color }]}>{pillar.nota}%</Text>
            <Text style={[styles.pillarStatus, { color }]}>{textoPDF(faixaLabel[pillar.faixa]).toUpperCase()}</Text>
          </View>
        </View>
        <PillarProgress value={pillar.nota} color={color} />
        <Text style={styles.pillarFeedbackTitle}>{textoPDF(feedback.titulo)}</Text>
        <Text style={styles.pillarFeedback}>{textoPDF(feedback.feedback)}</Text>
        {feedback.proximoPasso && (
          <View style={[styles.pillarNext, { borderColor: color }]}>
            <Text style={styles.pillarNextLabel}>PRÓXIMO PASSO</Text>
            <Text style={styles.pillarNextText}>{textoPDF(feedback.proximoPasso)}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

export function RelatorioFinanceiroPDF({
  resultado,
  nomeCliente,
  consultorNome,
  dataEmissao,
  patrimonioLiquido,
  fluxo,
}: RelatorioFinanceiroPDFProps) {
  const geralColor = faixaCores[resultado.faixa].hex;
  const geral = feedbackDiagnosticoGeral(resultado.faixa);
  const clientName = nomeCliente?.trim() || "Cliente";
  const pillarOrder: PilarId[] = ["patrimonial", "protecao", "aposentadoria", "otimizacao", "fluxo"];

  return (
    <Document
      title={`Diagnóstico Financeiro - ${clientName}`}
      author="TRF Finance"
      subject="Planejamento Financeiro 360º"
      creator="TRF Finance"
    >
      <Page size="A4" style={styles.cover}>
        <View style={styles.coverGridVertical} />
        <View style={styles.coverGridVerticalTwo} />
        <View style={styles.coverGridHorizontal} />
        <View style={styles.coverTop}>
          <TrfFinanceLogo light />
          <Text style={styles.confidential}>DOCUMENTO CONFIDENCIAL</Text>
        </View>

        <Text style={styles.eyebrow}>PLANEJAMENTO FINANCEIRO 360º</Text>
        <Text style={styles.coverTitle}>
          Seu patrimônio precisa de <Text style={styles.coverTitleAccent}>direção</Text>, não de improviso.
        </Text>
        <Text style={styles.coverIntro}>
          Diagnóstico financeiro personalizado de {clientName}, com uma leitura clara do cenário atual e das prioridades para decisões mais seguras.
        </Text>

        <View style={styles.scoreRow}>
          <View style={[styles.scoreCircle, { borderColor: geralColor }]}>
            <Text style={[styles.scoreNumber, { color: geralColor }]}>{Math.round(resultado.media)}%</Text>
            <Text style={styles.scoreLabel}>SAÚDE FINANCEIRA</Text>
          </View>
          <View style={styles.scoreSummary}>
            <Text style={[styles.scoreStatus, { color: geralColor }]}>{textoPDF(geral.titulo)}</Text>
            <Text style={styles.scoreFeedback}>{textoPDF(geral.feedback)}</Text>
          </View>
        </View>

        {geral.proximoPasso && (
          <View style={styles.nextStepBox}>
            <Text style={styles.nextStepLabel}>DIREÇÃO RECOMENDADA</Text>
            <Text style={styles.nextStepText}>{textoPDF(geral.proximoPasso)}</Text>
          </View>
        )}

        <View style={styles.coverMeta}>
          <View style={styles.coverMetaItem}>
            <Text style={styles.metaLabel}>CLIENTE</Text>
            <Text style={styles.metaValue}>{clientName}</Text>
          </View>
          <View style={styles.coverMetaItem}>
            <Text style={styles.metaLabel}>EMISSÃO</Text>
            <Text style={styles.metaValue}>{dataEmissao || new Date().toLocaleDateString("pt-BR")}</Text>
          </View>
          {patrimonioLiquido !== undefined && (
            <View style={styles.coverMetaItem}>
              <Text style={styles.metaLabel}>PATRIMÔNIO LÍQUIDO</Text>
              <Text style={styles.metaValue}>{moedaBR(patrimonioLiquido)}</Text>
            </View>
          )}
          {consultorNome && (
            <View style={styles.coverMetaItem}>
              <Text style={styles.metaLabel}>PLANEJADOR</Text>
              <Text style={styles.metaValue}>{consultorNome}</Text>
            </View>
          )}
        </View>
      </Page>

      <Page size="A4" style={styles.page}>
        <PageHeader section="VISÃO GERAL" />
        <PageFooter nomeCliente={clientName} />

        <Text style={styles.sectionEyebrow}>01 / LEITURA CONSOLIDADA</Text>
        <Text style={styles.sectionTitle}>Os cinco pilares do seu cenário financeiro.</Text>
        <Text style={styles.sectionLead}>
          Cada pilar representa uma área essencial da sua vida financeira. A nota mostra o ponto de partida e orienta a ordem das próximas decisões.
        </Text>

        <View style={styles.pillarsGrid}>
          {resultado.pilares.map((pillar, index) => {
            const color = faixaCores[pillar.faixa].hex;
            const meta = pilaresMeta[pillar.id];
            return (
              <View key={pillar.id} style={styles.pillarSummaryCard} wrap={false}>
                <Text style={styles.pillarIndex}>{String(index + 1).padStart(2, "0")} / {faixaLabel[pillar.faixa].toUpperCase()}</Text>
                <Text style={styles.pillarSummaryTitle}>{textoPDF(meta.titulo)}</Text>
                <Text style={[styles.pillarSummaryScore, { color }]}>{pillar.nota}%</Text>
                <PillarProgress value={pillar.nota} color={color} />
              </View>
            );
          })}
        </View>

        <View style={[styles.nextStepBox, { marginTop: 24, backgroundColor: "#f7f9fc", borderColor: "#c9dbff" }]}>
          <Text style={[styles.nextStepLabel, { color: BLUE }]}>COMO LER ESTE DOCUMENTO</Text>
          <Text style={[styles.nextStepText, { color: MUTED }]}>
            As notas não são um julgamento. Elas organizam prioridades, destacam riscos e ajudam a transformar informação em um plano possível e mensurável.
          </Text>
        </View>
      </Page>

      <Page size="A4" style={styles.pageSoft}>
        <PageHeader section="ANÁLISE DETALHADA" />
        <PageFooter nomeCliente={clientName} />

        <Text style={styles.sectionEyebrow}>02 / DIAGNÓSTICO POR PILAR</Text>
        <Text style={styles.sectionTitle}>Onde você está e qual direção seguir.</Text>
        <Text style={styles.sectionLead}>
          A análise abaixo traduz as respostas do diagnóstico em pontos fortes, vulnerabilidades e próximos passos práticos.
        </Text>

        {pillarOrder.slice(0, 3).map((pillarId) => {
          const pillar = resultado.pilares.find((item) => item.id === pillarId);
          if (!pillar) return null;
          return <PillarDetail key={pillar.id} pillar={pillar} />;
        })}
      </Page>

      <Page size="A4" style={styles.pageSoft}>
        <PageHeader section="ANÁLISE DETALHADA" />
        <PageFooter nomeCliente={clientName} />

        <Text style={styles.sectionEyebrow}>02 / DIAGNÓSTICO POR PILAR - CONTINUAÇÃO</Text>
        <Text style={styles.sectionTitle}>Prioridades que pedem atenção.</Text>
        <Text style={styles.sectionLead}>
          Estes pilares completam a leitura do cenário atual e ajudam a direcionar as ações com maior impacto.
        </Text>

        {pillarOrder.slice(3).map((pillarId) => {
          const pillar = resultado.pilares.find((item) => item.id === pillarId);
          if (!pillar) return null;
          return <PillarDetail key={pillar.id} pillar={pillar} />;
        })}
      </Page>

      {fluxo && (
        <Page size="A4" style={styles.pageSoft}>
          <PageHeader section="FLUXO DE CAIXA" />
          <PageFooter nomeCliente={clientName} />

          <Text style={styles.sectionEyebrow}>03 / ORÇAMENTO ATUAL</Text>
          <Text style={styles.sectionTitle}>Clareza sobre para onde o dinheiro está indo.</Text>
          <Text style={styles.sectionLead}>
            A distribuição atual é comparada com a referência 50 / 25 / 10 / 15 para revelar excessos, lacunas de proteção e espaço para investimento.
          </Text>

          <Text style={styles.metaLabel}>DISTRIBUIÇÃO ATUAL</Text>
          <View style={styles.distribution}>
            {[
              { value: fluxo.percFixo, color: "#f97316" },
              { value: fluxo.percVariavel, color: "#d6a700" },
              { value: fluxo.percProtecao, color: "#7c3aed" },
              { value: fluxo.percInvestimento, color: BLUE },
            ].map((item, index) => (
              <View key={index} style={[styles.distributionItem, { width: `${Math.max(0, item.value)}%`, backgroundColor: item.color }]}>
                {item.value > 6 && <Text style={styles.distributionText}>{item.value}%</Text>}
              </View>
            ))}
          </View>

          <View style={styles.financeGrid}>
            {[
              { label: "RENDA LÍQUIDA", value: fluxo.totalRendaLiquida, color: BLUE },
              { label: "GASTOS FIXOS", value: -fluxo.totalGastosFixos, color: "#c65f17" },
              { label: "GASTOS VARIÁVEIS", value: -fluxo.totalGastosVariaveis, color: "#9b7900" },
              { label: "PROTEÇÃO", value: -fluxo.totalProtecao, color: "#6d3dc2" },
              { label: "INVESTIMENTOS", value: -fluxo.totalInvestimentos, color: BLUE_LIGHT },
              { label: "SALDO FINAL", value: fluxo.saldoFinal, color: fluxo.saldoFinal >= 0 ? "#059669" : "#dc2626" },
            ].map((item) => (
              <View key={item.label} style={styles.financeCard} wrap={false}>
                <Text style={styles.financeLabel}>{item.label}</Text>
                <Text style={[styles.financeValue, { color: item.color }]}>{moedaBR(item.value)}</Text>
              </View>
            ))}
          </View>

          <View style={styles.savingBox}>
            <Text style={styles.savingLabel}>Capacidade de poupar informada</Text>
            <Text style={styles.savingValue}>{moedaBR(fluxo.capacidadePoupar)}</Text>
          </View>

          <View style={styles.comparisonWrap}>
            <Text style={styles.comparisonTitle}>Atual versus ideal</Text>
            <Text style={styles.comparisonLead}>A marca escura representa o percentual recomendado para cada categoria.</Text>
            {[
              { label: "Gastos fixos", atual: fluxo.percFixo, ideal: 50, color: "#f97316" },
              { label: "Gastos variáveis", atual: fluxo.percVariavel, ideal: 25, color: "#d6a700" },
              { label: "Proteção", atual: fluxo.percProtecao, ideal: 10, color: "#7c3aed" },
              { label: "Investimento", atual: fluxo.percInvestimento, ideal: 15, color: BLUE },
            ].map((category) => (
              <View key={category.label} style={styles.comparisonRow} wrap={false}>
                <View style={styles.comparisonTop}>
                  <Text style={styles.comparisonName}>{category.label}</Text>
                  <Text style={styles.comparisonValues}>Atual {category.atual}%  |  Ideal {category.ideal}%</Text>
                </View>
                <View style={styles.comparisonBar}>
                  <View style={[styles.comparisonFill, { width: `${Math.max(0, Math.min(100, category.atual))}%`, backgroundColor: category.color }]} />
                  <View style={[styles.comparisonIdeal, { left: `${category.ideal}%` }]} />
                </View>
              </View>
            ))}
          </View>
        </Page>
      )}

      <Page size="A4" style={styles.pageSoft}>
        <PageHeader section="PRÓXIMOS PASSOS" />
        <PageFooter nomeCliente={clientName} />

        <View style={styles.solutionHero}>
          <Text style={styles.solutionEyebrow}>04 / DIREÇÃO TRF FINANCE</Text>
          <Text style={styles.solutionTitle}>Um plano construído para você.</Text>
          <Text style={styles.solutionLead}>
            Planejamento financeiro é direção aplicada à realidade. A TRF transforma o diagnóstico em decisões organizadas, acompanha a execução e recalcula a rota sempre que a vida mudar.
          </Text>
        </View>

        <View style={styles.stagesRow}>
          <View style={styles.stageCard} wrap={false}>
            <Text style={styles.stageNumber}>ETAPA 01</Text>
            <Text style={styles.stageTitle}>O Projeto</Text>
            <Text style={styles.stageText}>
              Planejamento estratégico do zero, montado em 6 reuniões ao longo de 2 meses. Funciona como o Waze da sua vida financeira: calcula rotas e direciona pelo caminho mais seguro.
            </Text>
          </View>
          <View style={styles.stageCard} wrap={false}>
            <Text style={styles.stageNumber}>ETAPA 02</Text>
            <Text style={styles.stageTitle}>Acompanhamento contínuo</Text>
            <Text style={styles.stageText}>
              Suporte para garantir que o plano seja executado, acompanhar avanços, tirar dúvidas e ajustar as decisões sempre que for necessário.
            </Text>
          </View>
        </View>

        <Text style={styles.benefitsTitle}>O que faz parte da jornada</Text>
        <View style={styles.benefitsRow}>
          {[
            { title: "Reuniões ilimitadas", text: "Dúvidas tratadas sem preocupação com limite de encontros." },
            { title: "Suporte via WhatsApp", text: "Acesso direto sempre que precisar de orientação." },
            { title: "6 reuniões estratégicas", text: "Orçamento, proteção, investimentos, aquisições, aposentadoria e milhas." },
          ].map((benefit) => (
            <View key={benefit.title} style={styles.benefitCard} wrap={false}>
              <Text style={styles.benefitTitle}>{benefit.title}</Text>
              <Text style={styles.benefitText}>{benefit.text}</Text>
            </View>
          ))}
        </View>

        <View style={styles.closingBox}>
          <View style={styles.closingTextWrap}>
            <Text style={styles.closingKicker}>INFORMAÇÃO CLARA ANTES DE QUALQUER DECISÃO</Text>
            <Text style={styles.closingTitle}>Agora você sabe onde está. O próximo passo é construir a rota até onde quer chegar.</Text>
          </View>
          <View style={styles.closingMark}>
            <Text>360º</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
