import { preencherNascimentos } from './backfill-nascimento';

function formulario(leadId: string, dataNascimento?: string) {
  return {
    leadId,
    respostas: dataNascimento ? { aposentadoria: { dataNascimento } } : {},
  };
}

function criarPrisma(formularios: ReturnType<typeof formulario>[]) {
  return {
    formulario: { findMany: jest.fn().mockResolvedValue(formularios) },
    lead: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
  };
}

describe('preencherNascimentos', () => {
  it('só busca formulários de leads que ainda não têm data', async () => {
    const prisma = criarPrisma([]);

    await preencherNascimentos(prisma, { aplicar: false });

    expect(prisma.formulario.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { leadId: { not: null }, lead: { dataNascimento: null } },
      }),
    );
  });

  it('simulação não grava nada e conta o que seria atualizado', async () => {
    const prisma = criarPrisma([
      formulario('l1', '04/12/1985'),
      formulario('l2'),
      formulario('l3', '30/02/1990'),
    ]);

    const r = await preencherNascimentos(prisma, { aplicar: false });

    expect(prisma.lead.updateMany).not.toHaveBeenCalled();
    expect(r).toEqual({
      candidatos: 3,
      comData: 1,
      semData: 2,
      atualizados: 0,
    });
  });

  it('aplicando, grava a data civil só onde ainda está vazia', async () => {
    const prisma = criarPrisma([
      formulario('l1', '04/12/1985'),
      formulario('l2'),
    ]);

    const r = await preencherNascimentos(prisma, { aplicar: true });

    expect(prisma.lead.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.lead.updateMany).toHaveBeenCalledWith({
      where: { id: 'l1', dataNascimento: null },
      data: { dataNascimento: new Date(Date.UTC(1985, 11, 4)) },
    });
    expect(r).toEqual({
      candidatos: 2,
      comData: 1,
      semData: 1,
      atualizados: 1,
    });
  });

  it('não conta como atualizado quando o lead já ganhou data no meio do caminho', async () => {
    const prisma = criarPrisma([formulario('l1', '04/12/1985')]);
    prisma.lead.updateMany.mockResolvedValue({ count: 0 });

    const r = await preencherNascimentos(prisma, { aplicar: true });

    expect(r.atualizados).toBe(0);
  });
});
