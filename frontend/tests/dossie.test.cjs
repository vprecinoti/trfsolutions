const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve, dirname } = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");

// Carrega módulos TS com imports relativos, sem adicionar outro runner.
const cache = new Map();
function carregar(arquivo) {
  if (cache.has(arquivo)) return cache.get(arquivo).exports;
  const { outputText } = ts.transpileModule(readFileSync(arquivo, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const mod = { exports: {} };
  cache.set(arquivo, mod);
  const req = (spec) => (spec.startsWith(".") ? carregar(resolve(dirname(arquivo), `${spec}.ts`)) : require(spec));
  new Function("module", "exports", "require", outputText)(mod, mod.exports, req);
  return mod.exports;
}
const { montarDossie, aporteMensalNecessario, idadeEm, parseDataBR } = carregar(
  resolve(__dirname, "../src/lib/dossie/montarDossie.ts"),
);

const c = (reais) => String(Math.round(reais * 100)); // valor em centavos, como o formulário salva
const sub = (nome, valor) => ({ id: nome, nome, valor: valor ? c(valor) : "" });
const cat = (categoria, valor, subcategorias = []) => ({ id: categoria, categoria, valor: valor ? c(valor) : "", expandido: false, subcategorias });

// Mesmos números do Dossiê de exemplo feito à mão pelo consultor.
const respostasExemplo = {
  situacaoProfissional: { profissao: "Empreendedor(a)", regime: "empresario" },
  patrimonio: { moradiaAtual: "Imóvel próprio" },
  pilarPatrimonial: { rentabilidade12m: "entre_6_13", estrategiaVeiculo: "sem_interesse", estrategiaImovel: "sem_interesse" },
  imoveis: [
    { id: "1", nome: "Casa Própria", valor: c(1_000_000), categoria: "Casa", estado: "SP", cidade: "Ribeirão Preto", quitado: "Não", segurado: "Não", reside: "Sim", alugando: "Não" },
    { id: "2", nome: "Ap São Bernardo", valor: c(300_000), categoria: "Apartamento", estado: "SP", cidade: "São Bernardo", reside: "Não", alugando: "" },
    { id: "3", nome: "AP São Bernardo", valor: c(215_000), categoria: "Apartamento", estado: "SP", cidade: "São Bernardo", reside: "Não", alugando: "" },
  ],
  automoveis: [
    { id: "4", nome: "Carro Flavia", marca: "Hyundai", modelo: "Creta", ano: "2019", valor: c(100_000) },
    { id: "5", nome: "Carro Giba", marca: "Fiat", modelo: "Cronos", ano: "2019", valor: c(100_000) },
  ],
  aplicacoesFinanceiras: { bancosInveste: [], corretorasInveste: [], outro: c(96_000) },
  dividas: [{ id: "6", nome: "Financiamento Casa", tipo: "Financiamento Imobiliário", instituicao: "Caixa Econômica Federal", saldoDevedor: c(690_000) }],
  outrosBens: [],
  infoFamiliar: { estadoCivil: "Casado(a)" },
  conjuge: {},
  filhos: [],
  pets: [{ id: "7", nome: "Melita", tipo: "Cachorro", raca: "vira-lata" }],
  protecaoFinanceira: {},
  aposentadoria: { dataNascimento: "08/06/1979", jaAposentado: "Não", idadeDesejadaAposentadoria: "65", rendaDesejadaAposentadoria: c(25_000) },
  pilarOtimizacao: {
    impostoRenda: "otimizado", cartaoCredito: "consciente", percepcaoSobraMensal: c(5_000),
    limiteTotalCartoes: c(40_000), limiteDisponivelCartoes: c(14_439), gastoMedioCartao: c(9_500), valorParceladoFaturaAtual: "",
  },
  rendas: [{ id: "2", categoria: "Pró-labore", valorBruto: c(22_000), valorLiquido: c(22_000), subcategorias: [] }],
  gastosFixos: [
    cat("Filhos", 0, [sub("Terapia", 2000), sub("Inglês", 1272), sub("Atividade física", 900), sub("Dentista Filha", 400)]),
    cat("Pet", 290),
    cat("Serviços de terceiros", 0, [sub("Diarista", 1500)]),
    cat("Bem-estar", 200),
    cat("Saúde", 0, [sub("Dentista", 0), sub("Plano de saúde", 2000)]),
    cat("Dívidas", 0, [sub("Empréstimo"), sub("Financiamento")]),
    cat("Contas residenciais", 0, [sub("Água"), sub("Energia")]),
    cat("Impostos", 0, [sub("IPTU"), sub("IPVA")]),
    cat("Estética e Beleza", 0, [sub("Unha", 350), sub("Depilação", 150)]),
    cat("Educação", 0, [sub("Cursos", 600)]),
    cat("Taxas", 50),
  ],
  gastosVariaveis: [
    cat("Alimentação", 0, [sub("Supermercado", 4500), sub("Restaurantes", 1000), sub("Cantina escola", 600)]),
    cat("Automóvel", 0, [sub("Combustível")]),
    cat("Compras", 6000),
    cat("Extra meninas", 900),
    cat("Farmácia", 300),
  ],
  investimentosMensais: c(450),
  protecaoDetalhada: { seguroVida: "", seguroResidencial: "", seguroAutomotivo: "", responsabilidadeCivil: "" },
  notas: "Cliente comentou sobre abrir holding.\n\nRever contrato da Caixa.",
};

const dossieExemplo = () =>
  montarDossie({
    clienteNome: "Cliente Exemplo",
    objetivosSelecionados: ["familia", "organizacao", "aposentadoria"],
    respostas: respostasExemplo,
    dataReferencia: new Date(2026, 10, 18),
  });

const textoDe = (dossie) =>
  JSON.stringify(dossie)
    .replace(/\\u00a0/g, " ");

test("resumo executivo bate com o dossiê feito à mão", () => {
  const d = dossieExemplo();
  const resumo = d.secoes[0].blocos[0];
  const linha = (indicador) => resumo.linhas.find((l) => l[0] === indicador);
  assert.equal(linha("Prioridade #1")[1], "Segurança Financeira Familiar");
  assert.match(linha("Prioridade #1")[2], /Organização Financeira \(2º\) e Aposentadoria \(3º\)/);
  assert.equal(linha("Patrimônio Líquido")[1], "R$ 1.121.000,00");
  assert.equal(linha("Patrimônio Líquido")[2], "Ativos: R$ 1.811.000,00 | Passivos: R$ 690.000,00");
  assert.equal(linha("Liquidez Atual")[1], "R$ 96.000,00");
  assert.match(linha("Liquidez Atual")[2], /5,3% dos ativos totais.*baixa liquidez/);
  assert.equal(linha("Fluxo de Caixa Real")[1], "-R$ 1.462,00 / mês");
  assert.match(linha("Fluxo de Caixa Real")[2], /R\$ 23\.462,00 \(-R\$ 17\.544,00\/ano\)/);
  assert.equal(linha("Gap de Percepção")[1], "R$ 6.462,00 / mês");
  assert.equal(linha("Meta Aposentadoria")[2], "Horizonte de 18 anos (idade atual: 47 anos)");
});

test("fluxo de caixa: totais e percentuais por grupo", () => {
  const texto = textoDe(dossieExemplo());
  assert.match(texto, /Gastos Fixos — Total: R\$ 9\.712,00 \(44% da renda \| Meta ideal: até 50%\)/);
  assert.match(texto, /Gastos Variáveis — Total: R\$ 13\.300,00 \(60% da renda ⚠️/);
  assert.match(texto, /Filhos \(R\$ 4\.572,00\)/);
  assert.match(texto, /Terapia \(R\$ 2\.000,00\)/);
  assert.match(texto, /R\$ 22\.000,00 \(Bruto e Líquido\)/);
  assert.match(texto, /R\$ 6\.462,00 \/ mês \(R\$ 77\.544,00 \/ ano\)/);
});

test("patrimônio, cartões e pendências", () => {
  const d = dossieExemplo();
  const tabela = d.secoes[2].blocos[0];
  assert.deepEqual(tabela.linhas.find((l) => l[0] === "Passivo"), ["Passivo", "Financiamento Casa", "Caixa Econômica Federal", "-R$ 690.000,00"]);
  assert.deepEqual(tabela.linhas[tabela.linhas.length - 1], ["PATRIMÔNIO LÍQUIDO", "—", "—", "R$ 1.121.000,00"]);
  const texto = textoDe(d);
  assert.match(texto, /R\$ 25\.561,00 comprometidos \(63,9%\) \| R\$ 14\.439,00 disponíveis/);
  assert.match(texto, /Reserva de emergência, Plano de saúde.*Sucessão \/ Holding\./);
  assert.match(texto, /aproveitamento de milhas\/benefícios e método de controle de gastos/);
  assert.match(texto, /Melita \(Cachorro • vira-lata\)/);
  assert.match(texto, /nenhum filho cadastrado \(ponto de atenção: o fluxo de caixa tem R\$ 4\.572,00/);
  assert.match(texto, /Não possui interesse em comprar imóveis ou comprar\/trocar veículos no momento/);
  assert.deepEqual(d.anotacoes, ["Cliente comentou sobre abrir holding.", "Rever contrato da Caixa."]);
});

test("pontos de atenção gerados pelas regras", () => {
  const { alertas } = dossieExemplo();
  const titulos = alertas.map((a) => a.titulo);
  assert.ok(titulos.includes("Choque de Realidade no Fluxo de Caixa (Gap de R$ 6.462,00/mês)"));
  assert.ok(titulos.includes("Cruzamento PF x PJ e Despesas Ocultas"));
  assert.ok(titulos.includes("Inconsistência de Cartão vs. Fluxo"));
  assert.ok(titulos.includes("Blindagem Familiar e Sucessória (Prioridade #1)"));
  assert.ok(titulos.some((t) => t.startsWith("Plano de Aposentadoria (Meta R$ 25.000,00/mês aos 65 anos)")));

  const choque = alertas.find((a) => a.titulo.startsWith("Choque"));
  assert.match(choque.texto, /déficit de R\$ 1\.462,00\/mês/);
  assert.match(choque.texto, /Alimentação \(R\$ 6\.100,00\) e Compras \(R\$ 6\.000,00\)/);

  const pfpj = alertas.find((a) => a.titulo.startsWith("Cruzamento"));
  assert.match(pfpj.texto, /parcela do Financiamento Casa \(R\$ 690\.000,00 na Caixa Econômica Federal\)/);
  assert.match(pfpj.texto, /contas residenciais/);
  assert.match(pfpj.texto, /combustível\/manutenção, IPVA e seguro dos 2 veículos/);
  assert.match(pfpj.texto, /confusão patrimonial/);
  assert.match(pfpj.texto, /os 2 imóveis onde o cliente não reside \(R\$ 515\.000,00\) geram renda de aluguel/);

  const blindagem = alertas.find((a) => a.titulo.startsWith("Blindagem"));
  assert.equal(blindagem.itens.length, 4);
  assert.match(blindagem.itens[0], /separada da empresa \(hoje cobre 4,1 meses/);

  const apos = alertas.find((a) => a.titulo.startsWith("Plano de Aposentadoria"));
  assert.match(apos.texto, /entre R\$ 4,4 milhões .* e R\$ 6,7 milhões/);
  assert.match(apos.texto, /cenário mínimo exige aportar cerca de R\$ 12\.882,43\/mês/);
  assert.match(apos.texto, /inviável/);
});

test("formulário vazio ou legado não quebra", () => {
  for (const respostas of [undefined, null, {}, { rendas: "x", imoveis: [null], gastosFixos: [{}] }]) {
    const d = montarDossie({ respostas, objetivosSelecionados: null });
    assert.equal(d.secoes.length, 7);
    assert.ok(Array.isArray(d.alertas));
  }
});

test("cliente com fluxo saudável não recebe alertas de fluxo", () => {
  const d = montarDossie({
    respostas: {
      rendas: [{ categoria: "Salário", valorBruto: c(10_000), valorLiquido: c(8_000) }],
      gastosFixos: [cat("Habitação", 3000)],
      gastosVariaveis: [cat("Alimentação", 1500)],
      investimentosMensais: c(1500),
      aplicacoesFinanceiras: { rendaFixa: c(40_000) },
      pilarOtimizacao: { percepcaoSobraMensal: c(2000) },
    },
  });
  assert.deepEqual(d.alertas, []);

  const semReserva = montarDossie({ respostas: { rendas: [{ categoria: "Salário", valorLiquido: c(8_000) }], gastosFixos: [cat("Habitação", 3000)] } });
  assert.equal(semReserva.alertas.length, 1);
  assert.match(semReserva.alertas[0].texto, /^Com R\$ 0,00 em seguros/);
});

test("cálculos auxiliares", () => {
  assert.equal(idadeEm(parseDataBR("08/06/1979"), new Date(2026, 5, 7)), 46);
  assert.equal(idadeEm(parseDataBR("08061979"), new Date(2026, 5, 8)), 47);
  assert.equal(parseDataBR("31/02/2000"), null);
  // Sem juros, o aporte é só a divisão do que falta.
  assert.ok(Math.abs(aporteMensalNecessario(12_000, 0, 12, 0.0000001) - 1000) < 0.01);
  assert.equal(aporteMensalNecessario(100, 1_000, 12, 0.05), 0);
});
