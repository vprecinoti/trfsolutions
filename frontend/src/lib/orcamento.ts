export interface SubcategoriaGasto {
  id: string;
  nome: string;
  valor: string;
}

interface GastoOrcamento {
  valor: string;
  subcategorias: SubcategoriaGasto[];
}

// Os campos monetários do formulário são strings em centavos, com ou sem máscara.
const centavos = (valor: string) => Number(valor.replace(/\D/g, "")) || 0;

export const temDetalhamentoGasto = (gasto: GastoOrcamento) =>
  gasto.subcategorias.some((sub) => /\d/.test(sub.valor));

export function calcularResumoGastos<T extends GastoOrcamento>(gastos: readonly T[]) {
  let totalCentavos = 0;
  const categorias = gastos.map((gasto) => {
    const detalhado = temDetalhamentoGasto(gasto);
    // O valor antigo da categoria é apenas um fallback, nunca um gasto adicional.
    // Zero informado em um item também é detalhamento: não restaura um valor antigo.
    const total = detalhado
      ? gasto.subcategorias.reduce((soma, sub) => soma + centavos(sub.valor), 0)
      : centavos(gasto.valor);
    totalCentavos += total;
    return { gasto, detalhado, total: total / 100 };
  });
  return { categorias, total: totalCentavos / 100 };
}

export function atualizarSubcategoriasGasto<T extends GastoOrcamento>(
  gasto: T,
  subcategorias: SubcategoriaGasto[],
): T {
  // Uma edição explícita do detalhamento substitui o total manual. Isso impede
  // que limpar/remover o último item faça um valor antigo reaparecer na soma.
  const substituiTotal = temDetalhamentoGasto(gasto) || temDetalhamentoGasto({ subcategorias, valor: "" });
  return { ...gasto, valor: substituiTotal ? "" : gasto.valor, subcategorias };
}
