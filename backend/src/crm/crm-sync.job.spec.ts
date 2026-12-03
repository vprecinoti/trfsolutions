import { CrmSyncJob } from './crm-sync.job';

function lead(id: string) {
  return { id, email: `${id}@x.com`, updatedAt: new Date('2026-12-01') };
}

function setup(
  opts: { configurado?: boolean; env?: Record<string, string> } = {},
) {
  const prismaMock = {
    lead: {
      fields: { updatedAt: 'CAMPO_UPDATED_AT' },
      findMany: jest.fn().mockResolvedValue([lead('a'), lead('b'), lead('c')]),
    },
  };
  const syncMock = {
    sincronizarLead: jest
      .fn()
      .mockResolvedValueOnce('ok')
      .mockResolvedValueOnce('ignorado')
      .mockResolvedValueOnce('erro'),
  };
  const clientMock = { configurado: opts.configurado ?? true };
  const config = { get: (k: string) => (opts.env ?? {})[k] };
  const job = new CrmSyncJob(
    prismaMock as never,
    syncMock as never,
    clientMock as never,
    config as never,
  );
  return { job, prismaMock, syncMock };
}

describe('CrmSyncJob.executar', () => {
  it('processa todos mesmo com erro no meio e totaliza o resultado', async () => {
    const { job, syncMock } = setup();

    const r = await job.executar();

    expect(r).toEqual({ ok: 1, ignorados: 1, erros: 1 });
    expect(syncMock.sincronizarLead).toHaveBeenCalledTimes(3);
  });

  it('busca só pendentes e deixa de fora quem falhou na última hora', async () => {
    const { job, prismaMock } = setup();
    const agora = new Date('2026-12-03T12:00:00.000Z');

    await job.executar(50, agora);

    expect(prismaMock.lead.findMany).toHaveBeenCalledWith({
      where: {
        AND: [
          {
            OR: [
              { crmSyncedAt: null },
              { crmSyncedAt: { lt: 'CAMPO_UPDATED_AT' } },
            ],
          },
          {
            OR: [
              { crmSyncErroAt: null },
              { crmSyncErroAt: { lt: new Date('2026-12-03T11:00:00.000Z') } },
            ],
          },
        ],
      },
      orderBy: { updatedAt: 'asc' },
      take: 50,
    });
  });

  it('descarta execução sobreposta enquanto outra está rodando', async () => {
    const { job, syncMock } = setup();
    let liberar: (v: string) => void = () => undefined;
    syncMock.sincronizarLead.mockReset();
    syncMock.sincronizarLead.mockImplementation(
      () => new Promise<string>((r) => (liberar = r)),
    );

    const primeira = job.executar();
    const segunda = await job.executar();

    expect(segunda).toEqual({ ok: 0, ignorados: 0, erros: 0 });
    liberar('ok');
    await new Promise((r) => setImmediate(r));
    liberar('ok');
    await new Promise((r) => setImmediate(r));
    liberar('ok');
    await primeira;
  });

  it('sem RESEND_FULL_API_KEY não faz nada', async () => {
    const { job, prismaMock } = setup({ configurado: false });

    const r = await job.executar();

    expect(r).toEqual({ ok: 0, ignorados: 0, erros: 0 });
    expect(prismaMock.lead.findMany).not.toHaveBeenCalled();
  });
});

describe('CrmSyncJob.rodar (cron)', () => {
  it('não faz nada sem CRM_JOBS_ENABLED=true (ex.: dev local apontando para produção)', async () => {
    const { job, prismaMock } = setup();

    await job.rodar();

    expect(prismaMock.lead.findMany).not.toHaveBeenCalled();
  });

  it('com CRM_JOBS_ENABLED=true executa o sync', async () => {
    const { job, prismaMock } = setup({ env: { CRM_JOBS_ENABLED: 'true' } });

    await job.rodar();

    expect(prismaMock.lead.findMany).toHaveBeenCalled();
  });
});
