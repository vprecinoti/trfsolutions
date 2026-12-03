import { AniversarioJob } from './aniversario.job';

function lead(sobrescrever: Record<string, unknown> = {}) {
  return {
    id: 'lead-1',
    nome: 'Maria Silva',
    email: 'maria@example.com',
    status: 'ATIVO',
    dataNascimento: new Date('1990-05-17T00:00:00.000Z'),
    ...sobrescrever,
  };
}

function setup(leads: unknown[], env: Record<string, string> = {}) {
  const prismaMock = {
    lead: { findMany: jest.fn().mockResolvedValue(leads) },
    emailEnvio: {
      create: jest.fn().mockResolvedValue({ id: 'envio-1' }),
      update: jest.fn().mockResolvedValue({}),
      delete: jest.fn().mockResolvedValue({}),
    },
  };
  const emailMock = {
    enviarAniversario: jest.fn().mockResolvedValue({ success: true, id: 'em-1' }),
  };
  const optoutMock = {
    gerarLink: jest.fn((id: string) => `https://api.trf.com/u?token=${id}`),
  };
  const config = { get: (k: string) => env[k] };
  const job = new AniversarioJob(
    prismaMock as never,
    emailMock as never,
    optoutMock as never,
    config as never,
  );
  return { job, prismaMock, emailMock };
}

// 08h em Brasília = 11h UTC
const em = (iso: string) => new Date(`${iso}T11:00:00.000Z`);

describe('AniversarioJob.executar', () => {
  it('envia no dia do aniversário e registra o envio do ano', async () => {
    const { job, prismaMock, emailMock } = setup([lead()]);

    const r = await job.executar(em('2026-05-17'));

    expect(r).toEqual({ enviados: 1, pulados: 0, erros: 0 });
    expect(prismaMock.emailEnvio.create).toHaveBeenCalledWith({
      data: { leadId: 'lead-1', tipo: 'aniversario', ano: 2026 },
    });
    expect(emailMock.enviarAniversario).toHaveBeenCalledWith(
      'maria@example.com',
      'Maria Silva',
      'https://api.trf.com/u?token=lead-1',
    );
    expect(prismaMock.emailEnvio.update).toHaveBeenCalledWith({
      where: { id: 'envio-1' },
      data: { resendId: 'em-1' },
    });
  });

  it('não envia em outro dia', async () => {
    const { job, emailMock } = setup([lead()]);

    const r = await job.executar(em('2026-05-18'));

    expect(r.enviados).toBe(0);
    expect(emailMock.enviarAniversario).not.toHaveBeenCalled();
  });

  it('segunda rodada no mesmo dia não duplica (violação de unicidade P2002)', async () => {
    const { job, prismaMock, emailMock } = setup([lead()]);
    prismaMock.emailEnvio.create.mockRejectedValue({ code: 'P2002' });

    const r = await job.executar(em('2026-05-17'));

    expect(r).toEqual({ enviados: 0, pulados: 1, erros: 0 });
    expect(emailMock.enviarAniversario).not.toHaveBeenCalled();
  });

  it('consulta exclui descadastrados e não filtra por status (CANCELADO recebe)', async () => {
    const { job, prismaMock } = setup([lead({ status: 'CANCELADO' })]);

    const r = await job.executar(em('2026-05-17'));

    const { where } = prismaMock.lead.findMany.mock.calls[0][0];
    expect(where.marketingOptOutAt).toBeNull();
    expect(where.dataNascimento).toEqual({ not: null });
    expect(where).not.toHaveProperty('status');
    expect(r.enviados).toBe(1);
  });

  it('nascido em 29/02 recebe em 28/02 de ano não bissexto e não em 01/03', async () => {
    const bissexto = lead({ dataNascimento: new Date('2000-02-29T00:00:00.000Z') });
    const a = setup([bissexto]);
    const b = setup([bissexto]);

    expect((await a.job.executar(em('2027-02-28'))).enviados).toBe(1);
    expect((await b.job.executar(em('2027-03-01'))).enviados).toBe(0);
  });

  it('falha de envio apaga o registro para tentar de novo e conta erro', async () => {
    const { job, prismaMock, emailMock } = setup([lead()]);
    emailMock.enviarAniversario.mockResolvedValue({ success: false });

    const r = await job.executar(em('2026-05-17'));

    expect(r).toEqual({ enviados: 0, pulados: 0, erros: 1 });
    expect(prismaMock.emailEnvio.delete).toHaveBeenCalledWith({
      where: { id: 'envio-1' },
    });
  });

  it('e-mail inválido é pulado sem derrubar a rodada', async () => {
    const { job, emailMock } = setup([
      lead({ id: 'x', email: 'sem-arroba' }),
      lead({ id: 'y', email: 'ok@example.com' }),
    ]);

    const r = await job.executar(em('2026-05-17'));

    expect(r).toEqual({ enviados: 1, pulados: 1, erros: 0 });
    expect(emailMock.enviarAniversario).toHaveBeenCalledTimes(1);
  });

  it('modo de teste manda tudo para o e-mail do dono e não registra envio', async () => {
    const { job, prismaMock, emailMock } = setup([lead()], {
      ANIVERSARIO_TEST_RECIPIENT: 'dono@trf.com',
    });

    const r = await job.executar(em('2026-05-17'));

    expect(r.enviados).toBe(1);
    expect(emailMock.enviarAniversario.mock.calls[0][0]).toBe('dono@trf.com');
    expect(prismaMock.emailEnvio.create).not.toHaveBeenCalled();
  });
});
