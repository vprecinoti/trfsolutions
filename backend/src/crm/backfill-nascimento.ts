import { dataNascimentoDoFormulario } from './datas';

export interface ResultadoBackfillNascimento {
  candidatos: number;
  comData: number;
  semData: number;
  atualizados: number;
}

/** O mínimo do Prisma que a rotina usa (facilita o teste). */
export interface PrismaNascimento {
  formulario: {
    findMany(args: {
      where: { leadId: { not: null }; lead: { dataNascimento: null } };
      select: { leadId: true; respostas: true };
    }): Promise<Array<{ leadId: string | null; respostas: unknown }>>;
  };
  lead: {
    updateMany(args: {
      where: { id: string; dataNascimento: null };
      data: { dataNascimento: Date };
    }): Promise<{ count: number }>;
  };
}

/**
 * Carga única: copia `aposentadoria.dataNascimento` dos formulários já
 * finalizados para o lead que ainda não tem data. Nunca sobrescreve uma data
 * existente. Com `aplicar: false` só conta (simulação).
 */
export async function preencherNascimentos(
  prisma: PrismaNascimento,
  opts: { aplicar: boolean },
): Promise<ResultadoBackfillNascimento> {
  const formularios = await prisma.formulario.findMany({
    where: { leadId: { not: null }, lead: { dataNascimento: null } },
    select: { leadId: true, respostas: true },
  });

  const resultado: ResultadoBackfillNascimento = {
    candidatos: formularios.length,
    comData: 0,
    semData: 0,
    atualizados: 0,
  };

  for (const f of formularios) {
    const data = dataNascimentoDoFormulario(f.respostas);
    if (!data || !f.leadId) {
      resultado.semData++;
      continue;
    }
    resultado.comData++;
    if (!opts.aplicar) continue;

    const r = await prisma.lead.updateMany({
      where: { id: f.leadId, dataNascimento: null },
      data: { dataNascimento: data },
    });
    resultado.atualizados += r.count;
  }

  return resultado;
}
