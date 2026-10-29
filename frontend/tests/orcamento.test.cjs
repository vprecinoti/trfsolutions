const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");

// Executa o módulo usado pela tela sem adicionar um segundo compilador/runner.
const source = readFileSync(resolve(__dirname, "../src/lib/orcamento.ts"), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
const loaded = { exports: {} };
new Function("module", "exports", outputText)(loaded, loaded.exports);
const { calcularResumoGastos, atualizarSubcategoriasGasto } = loaded.exports;

const item = (id, valor) => ({ id, nome: id, valor });
const categoria = (valor, subcategorias = []) => ({
  id: "alimentacao", categoria: "Alimentação", valor, subcategorias, expandido: false,
});
const total = (gasto) => calcularResumoGastos([gasto]).total;

test("categoria é subtotal: 1.000 + itens 700 e 300 continua sendo 1.000", () => {
  const gasto = categoria("100000", [item("mercado", "70000"), item("restaurante", "30000")]);
  const resumo = calcularResumoGastos([gasto]);
  assert.equal(resumo.total, 1000);
  assert.equal(resumo.categorias[0].total, 1000);
  assert.equal(resumo.categorias[0].detalhado, true);
  assert.equal(gasto.valor, "100000", "ler dados legados não deve alterá-los");
});

test("valor antigo diferente não é acrescentado ao detalhamento", () => {
  assert.equal(total(categoria("999999", [item("mercado", "70000"), item("restaurante", "30000")])), 1000);
});

test("categoria sem itens preenchidos mantém o total manual", () => {
  for (const subs of [[], [item("mercado", "")]]) {
    const resumo = calcularResumoGastos([categoria("125050", subs)]);
    assert.equal(resumo.total, 1250.5);
    assert.equal(resumo.categorias[0].detalhado, false);
  }
});

test("soma em centavos e aceita valores com máscara", () => {
  const resumo = calcularResumoGastos([
    categoria("", [item("a", "10"), item("b", "20")]),
    categoria("R$ 1.234,56"),
    categoria("", [item("c", "R$ 20,14"), item("d", "")]),
  ]);
  assert.equal(resumo.total, 1255);
  assert.equal(resumo.categorias[0].total, 0.3);
});

test("zero explícito não restaura um total antigo", () => {
  const resumo = calcularResumoGastos([categoria("99900", [item("a", "0"), item("b", "")])]);
  assert.equal(resumo.total, 0);
  assert.equal(resumo.categorias[0].detalhado, true);
});

test("expandir/recolher e salvar/recarregar mantêm o mesmo total", () => {
  const gasto = categoria("100000", [item("a", "70000"), item("b", "30000")]);
  assert.equal(total(gasto), total({ ...gasto, expandido: true }));
  assert.equal(total(gasto), total(JSON.parse(JSON.stringify(gasto))));
});

test("editar itens substitui total manual e limpar não ressuscita valor antigo", () => {
  const original = categoria("50000", [item("a", "")]);
  const detalhado = atualizarSubcategoriasGasto(original, [item("a", "20000")]);
  assert.equal(total(detalhado), 200);
  assert.equal(detalhado.valor, "");
  const limpo = atualizarSubcategoriasGasto(detalhado, [item("a", "")]);
  assert.equal(total(limpo), 0);
  assert.equal(limpo.valor, "");
  assert.equal(total({ ...limpo, valor: "30000" }), 300);
  assert.equal(original.valor, "50000", "a edição deve manter o objeto anterior intacto");
});

test("remover último item de dados legados não ressuscita total antigo", () => {
  const legado = categoria("50000", [item("a", "20000")]);
  const removido = atualizarSubcategoriasGasto(legado, []);
  assert.equal(total(removido), 0);
  assert.equal(removido.valor, "");
});

test("adicionar/remover item vazio não perde total manual sem detalhamento", () => {
  const original = categoria("50000");
  const comItem = atualizarSubcategoriasGasto(original, [item("a", "")]);
  assert.equal(total(comItem), 500);
  assert.equal(total(atualizarSubcategoriasGasto(comItem, [])), 500);
});

test("resumo soma cada categoria uma vez e lista vazia retorna zero", () => {
  assert.equal(calcularResumoGastos([]).total, 0);
  const resumo = calcularResumoGastos([
    categoria("100000", [item("a", "70000"), item("b", "30000")]),
    categoria("15000"),
  ]);
  assert.equal(resumo.total, 1150);
  assert.equal(resumo.categorias.reduce((soma, linha) => soma + linha.total, 0), 1150);
});
