const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const source = fs.readFileSync(
  path.join(__dirname, "../src/app/dashboard/formulario/novo/page.tsx"), "utf8",
);

// Exercita as funções reais da página com renders e rede controlados, sem
// copiar a implementação nem precisar de um servidor/banco de dados.
function extractSaveFunctions(source) {
  const file = ts.createSourceFile("page.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const component = file.statements.find((node) =>
    ts.isFunctionDeclaration(node) && node.name?.text === "FormularioNovoContent");
  assert.ok(component?.body, "Componente do formulário não encontrado");
  const names = new Set(["persistLocally", "persistLocallyRef", "autoSave"]);
  const selected = component.body.statements.filter((statement) => {
    if (ts.isVariableStatement(statement)) {
      return statement.declarationList.declarations.some((declaration) =>
        ts.isIdentifier(declaration.name) && names.has(declaration.name.text));
    }
    if (!ts.isExpressionStatement(statement)
      || !ts.isCallExpression(statement.expression)
      || statement.expression.expression.getText(file) !== "useEffect") return false;
    let updatesPersistenceRef = false;
    function visit(node) {
      if (ts.isIdentifier(node) && node.text === "persistLocallyRef") updatesPersistenceRef = true;
      ts.forEachChild(node, visit);
    }
    visit(statement.expression.arguments[0]);
    return updatesPersistenceRef;
  });
  return ts.transpileModule(
    `function render(buildPayload) {
      ${selected.map((node) => node.getText(file)).join("\n")}
      return { persistLocally, autoSave };
    }`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } },
  ).outputText;
}

function createHarness() {
  let hookIndex = 0;
  let effects = [];
  let sequence = 0;
  let releaseFirst;
  const hooks = [];
  const requests = [];
  const timers = [];
  const syncedBackups = [];
  const localBackups = [];
  const refs = Object.fromEntries(Object.entries({
    latestLocalRef: null, dirtyRef: false, saveInFlightRef: false,
    saveQueuedRef: false, serverVersionRef: 0, serverUpdatedAtRef: 0,
    recoveryApprovedRef: false,
  }).map(([key, current]) => [key, { current }]));
  const equalDependencies = (previous, next) => previous && next
    && previous.length === next.length
    && previous.every((value, index) => Object.is(value, next[index]));
  const noop = () => {};
  const context = vm.createContext({
    ...refs,
    formularioId: "test-form", clienteIdFromUrl: null,
    crypto: { randomUUID: () => `save-${++sequence}` },
    navigator: { onLine: true },
    window: {
      setTimeout(callback) { timers.push(callback); return timers.length; },
      location: { href: "https://example.test/form" },
    },
    useCallback(callback, dependencies) {
      const index = hookIndex++;
      if (!hooks[index] || !equalDependencies(hooks[index].dependencies, dependencies)) {
        hooks[index] = { value: callback, dependencies };
      }
      return hooks[index].value;
    },
    useRef(value) {
      const index = hookIndex++;
      hooks[index] ||= { value: { current: value } };
      return hooks[index].value;
    },
    useEffect(callback, dependencies) {
      const index = hookIndex++;
      if (!hooks[index] || !equalDependencies(hooks[index].dependencies, dependencies)) {
        hooks[index] = { dependencies };
        effects.push(callback);
      }
    },
    savePendingBackup: noop, setLocalSavedAt: noop, setSaving: noop,
    setSaveError: noop, setLastSaved: noop, setPendingBackup: noop,
    saveDurableDraft: async () => null,
    markDurableDraftSynced: async () => {},
    getDurableDraft: async () => null,
    logFrontendError: async () => {},
    saveLocalBackup(_id, payload) { localBackups.push(payload.label); },
    markBackupSynced() { syncedBackups.push(refs.latestLocalRef.current.payload.label); },
    async updateFormulario(_id, payload) {
      requests.push(JSON.parse(JSON.stringify(payload)));
      const version = requests.length;
      if (version === 1) await new Promise((resolve) => { releaseFirst = resolve; });
      return { version, updatedAt: "2026-10-29T12:00:00Z" };
    },
  });
  vm.runInContext(extractSaveFunctions(source), context);
  return {
    refs, requests, timers, syncedBackups, localBackups,
    render(label) {
      hookIndex = 0;
      effects = [];
      const functions = context.render(() => ({ label }));
      effects.forEach((callback) => callback());
      return functions;
    },
    releaseFirst() { releaseFirst(); },
  };
}

test("edição durante envio lento é preservada, sincronizada e não reenviada sem mudanças", async () => {
  const harness = createHarness();
  const initial = harness.render("A");
  const firstSave = initial.autoSave();
  for (let attempt = 0; attempt < 20 && !harness.requests.length; attempt++) await Promise.resolve();
  assert.equal(harness.requests.length, 1);

  const latest = harness.render("B");
  await latest.persistLocally();
  await latest.autoSave();
  harness.releaseFirst();
  await firstSave;
  assert.deepEqual(harness.syncedBackups, [], "Resposta de A não pode marcar backup B como sincronizado");

  for (let attempt = 0; attempt < 10 && harness.timers.length; attempt++) {
    await harness.timers.shift()();
  }
  assert.equal(harness.timers.length, 0);
  assert.deepEqual(harness.requests.map((request) => request.label), ["A", "B"]);
  assert.deepEqual(harness.localBackups, ["A", "B"]);
  assert.deepEqual(harness.syncedBackups, ["B"]);
  assert.equal(harness.refs.latestLocalRef.current.payload.label, "B");
  assert.equal(harness.refs.dirtyRef.current, false);
  await latest.autoSave();
  assert.equal(harness.requests.length, 2, "Não reenviar sem nova alteração");
});
