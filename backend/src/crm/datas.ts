export interface DiaCivil {
  ano: number;
  mes: number; // 1-12
  dia: number;
}

const PADRAO_DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Converte "YYYY-MM-DD" em Date (meia-noite UTC). `undefined` = campo ausente,
 * `null`/"" = limpar. Datas inexistentes lançam.
 */
export function parseDataCivil(
  valor: string | null | undefined,
): Date | null | undefined {
  if (valor === undefined) return undefined;
  if (valor === null || valor === '') return null;

  const m = PADRAO_DATA.exec(valor);
  if (!m) throw new Error('data inválida');

  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  if (
    data.getUTCFullYear() !== ano ||
    data.getUTCMonth() !== mes - 1 ||
    data.getUTCDate() !== dia
  ) {
    throw new Error('data inválida');
  }
  return data;
}

export function formatarDataCivil(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function hojeEmSaoPaulo(agora: Date = new Date()): DiaCivil {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(agora);
  const pegar = (tipo: string) =>
    Number(partes.find((p) => p.type === tipo)?.value);
  return { ano: pegar('year'), mes: pegar('month'), dia: pegar('day') };
}

function ehBissexto(ano: number): boolean {
  return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
}

/** Nascidos em 29/02 comemoram em 28/02 nos anos não bissextos. */
export function fazAniversarioEm(nascimento: Date, hoje: DiaCivil): boolean {
  const mes = nascimento.getUTCMonth() + 1;
  const dia = nascimento.getUTCDate();

  if (mes === 2 && dia === 29 && !ehBissexto(hoje.ano)) {
    return hoje.mes === 2 && hoje.dia === 28;
  }
  return hoje.mes === mes && hoje.dia === dia;
}

/**
 * Data de nascimento do cliente no formulário (Formulario.respostas):
 * `aposentadoria.dataNascimento` em "DD/MM/AAAA". Devolve data civil UTC ou
 * null se ausente, incompleta, inexistente ou fora de 1900-hoje.
 */
export function dataNascimentoDoFormulario(respostas: unknown): Date | null {
  if (!respostas || typeof respostas !== 'object') return null;
  const aposentadoria = (respostas as Record<string, unknown>).aposentadoria;
  if (!aposentadoria || typeof aposentadoria !== 'object') return null;
  const bruto = (aposentadoria as Record<string, unknown>).dataNascimento;
  if (typeof bruto !== 'string') return null;

  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(bruto.trim());
  if (!m) return null;

  try {
    const data = parseDataCivil(`${m[3]}-${m[2]}-${m[1]}`);
    if (!data) return null;
    const ano = data.getUTCFullYear();
    return ano >= 1900 && data.getTime() <= Date.now() ? data : null;
  } catch {
    return null;
  }
}
