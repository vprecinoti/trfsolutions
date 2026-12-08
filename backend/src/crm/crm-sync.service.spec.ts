import { CrmSyncService, segmentoDoStatus } from './crm-sync.service';

describe('segmentoDoStatus', () => {
  it.each([
    ['NOVO', 'crm_negociacao'],
    ['FORMULARIO_PREENCHIDO', 'crm_negociacao'],
    ['PROPOSTA_ENVIADA', 'crm_negociacao'],
    ['PROPOSTA_ACEITA', 'crm_negociacao'],
    ['PAGAMENTO_PENDENTE', 'crm_negociacao'],
    ['ATIVO', 'crm_ativos'],
    ['INATIVO', 'crm_inativos'],
    ['CANCELADO', 'crm_inativos'],
  ])('%s -> %s', (status, esperado) => {
    expect(segmentoDoStatus(status as never)).toBe(esperado);
  });
});

function leadBase(sobrescrever: Record<string, unknown> = {}) {
  return {
    id: 'lead-1',
    nome: 'Maria Silva',
    email: 'maria@example.com',
    cidade: 'Ribeirão Preto',
    estado: 'SP',
    origemLead: 'landing',
    status: 'ATIVO',
    dataNascimento: new Date('1990-05-17T00:00:00.000Z'),
    marketingOptOutAt: null,
    updatedAt: new Date('2026-12-01T10:00:00.000Z'),
    ...sobrescrever,
  };
}

function setup(optOutPorEmail = 0) {
  const clientMock = {
    upsertContato: jest.fn().mockResolvedValue('contato-1'),
    definirSegmento: jest.fn().mockResolvedValue(undefined),
  };
  const prismaMock = {
    lead: {
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      count: jest.fn().mockResolvedValue(optOutPorEmail),
    },
  };
  const service = new CrmSyncService(prismaMock as never, clientMock as never);
  return { service, clientMock, prismaMock };
}

describe('CrmSyncService.sincronizarLead', () => {
  it('lead ignorado é marcado como processado (sem contato) para não voltar à fila', async () => {
    const { service, prismaMock, clientMock } = setup();
    const lead = leadBase({ email: 'sem-arroba' });

    expect(await service.sincronizarLead(lead as never)).toBe('ignorado');

    expect(clientMock.upsertContato).not.toHaveBeenCalled();
    expect(prismaMock.lead.updateMany).toHaveBeenCalledWith({
      where: { id: 'lead-1', updatedAt: lead.updatedAt },
      data: { crmSyncedAt: expect.any(Date), updatedAt: lead.updatedAt },
    });
  });

  it('e-mail vazio também é ignorado', async () => {
    const { service, clientMock } = setup();

    expect(await service.sincronizarLead(leadBase({ email: '' }) as never)).toBe('ignorado');
    expect(clientMock.upsertContato).not.toHaveBeenCalled();
  });

  it('mapeia propriedades e segmento; grava de forma otimista (só se updatedAt não mudou)', async () => {
    const { service, clientMock, prismaMock } = setup();
    const lead = leadBase();

    const r = await service.sincronizarLead(lead as never);

    expect(r).toBe('ok');
    expect(clientMock.upsertContato).toHaveBeenCalledWith({
      email: 'maria@example.com',
      nome: 'Maria Silva',
      unsubscribed: false,
      properties: {
        status: 'ATIVO',
        cidade: 'Ribeirão Preto',
        estado: 'SP',
        origem: 'landing',
        data_nascimento: '1990-05-17',
      },
    });
    expect(clientMock.definirSegmento).toHaveBeenCalledWith('contato-1', 'crm_ativos');
    expect(prismaMock.lead.updateMany).toHaveBeenCalledWith({
      where: { id: 'lead-1', updatedAt: lead.updatedAt },
      data: {
        crmContactId: 'contato-1',
        crmSyncedAt: expect.any(Date),
        crmSyncErroAt: null,
        updatedAt: lead.updatedAt,
      },
    });
  });

  it('edição concorrente (updateMany count 0) deixa o lead pendente sem erro', async () => {
    const { service, prismaMock } = setup();
    prismaMock.lead.updateMany.mockResolvedValue({ count: 0 });

    expect(await service.sincronizarLead(leadBase() as never)).toBe('ok');
  });

  it('lead descadastrado vai com unsubscribed:true', async () => {
    const { service, clientMock } = setup();

    await service.sincronizarLead(
      leadBase({ marketingOptOutAt: new Date('2026-06-01') }) as never,
    );

    expect(clientMock.upsertContato.mock.calls[0][0].unsubscribed).toBe(true);
  });

  it('outro lead com o mesmo e-mail descadastrado também vale (unsubscribed:true)', async () => {
    const { service, clientMock, prismaMock } = setup(1);

    await service.sincronizarLead(leadBase() as never);

    expect(prismaMock.lead.count).toHaveBeenCalledWith({
      where: {
        email: { equals: 'maria@example.com', mode: 'insensitive' },
        marketingOptOutAt: { not: null },
      },
    });
    expect(clientMock.upsertContato.mock.calls[0][0].unsubscribed).toBe(true);
  });

  it('campos vazios viram string vazia nas propriedades', async () => {
    const { service, clientMock } = setup();

    await service.sincronizarLead(
      leadBase({ cidade: null, estado: null, origemLead: null, dataNascimento: null }) as never,
    );

    expect(clientMock.upsertContato.mock.calls[0][0].properties).toEqual({
      status: 'ATIVO',
      cidade: '',
      estado: '',
      origem: '',
      data_nascimento: '',
    });
  });

  it('falha do Resend (ex.: 429) devolve "erro", registra a falha e não marca como sincronizado', async () => {
    const { service, clientMock, prismaMock } = setup();
    clientMock.upsertContato.mockRejectedValue(new Error('429 rate limit'));
    const lead = leadBase();

    const r = await service.sincronizarLead(lead as never);

    expect(r).toBe('erro');
    expect(prismaMock.lead.updateMany).toHaveBeenCalledWith({
      where: { id: 'lead-1', updatedAt: lead.updatedAt },
      data: { crmSyncErroAt: expect.any(Date), updatedAt: lead.updatedAt },
    });
  });
});
