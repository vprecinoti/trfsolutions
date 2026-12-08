const api = {
  contactProperties: { list: jest.fn(), create: jest.fn() },
  segments: { list: jest.fn(), create: jest.fn() },
  contacts: {
    update: jest.fn(),
    create: jest.fn(),
    segments: { list: jest.fn(), add: jest.fn(), remove: jest.fn() },
  },
};

jest.mock('resend', () => ({
  Resend: jest.fn().mockImplementation(() => api),
}));

import { CrmResendClient } from './crm-resend.client';

const ok = (data: unknown) => Promise.resolve({ data, error: null });

function criar() {
  const config = { get: () => 're_full_teste' };
  const client = new CrmResendClient(config as never);
  // sem espera real entre chamadas nos testes
  (client as unknown as { ultimaChamada: number }).ultimaChamada = -1e12;
  jest.spyOn(global, 'setTimeout').mockImplementation(((fn: () => void) => {
    fn();
    return 0 as never;
  }) as never);
  return client;
}

beforeEach(() => {
  jest.clearAllMocks();
  api.contactProperties.list.mockReturnValue(
    ok({
      data: PROPS('status', 'cidade', 'estado', 'origem', 'data_nascimento'),
    }),
  );
  api.segments.list.mockReturnValue(
    ok({
      data: [
        { id: 's1', name: 'crm_negociacao' },
        { id: 's2', name: 'crm_ativos' },
        { id: 's3', name: 'crm_inativos' },
        { id: 'manual', name: 'lista_manual_do_dono' },
      ],
    }),
  );
});

function PROPS(...keys: string[]) {
  return keys.map((key) => ({ key }));
}

const contato = {
  email: 'maria@example.com',
  nome: 'Maria da Silva',
  unsubscribed: false,
  properties: { status: 'ATIVO', cidade: '' },
};

describe('CrmResendClient.upsertContato', () => {
  it('atualiza o contato existente e manda "" como null', async () => {
    api.contacts.update.mockReturnValue(ok({ id: 'c1' }));

    const id = await criar().upsertContato(contato);

    expect(id).toBe('c1');
    expect(api.contacts.update).toHaveBeenCalledWith({
      email: 'maria@example.com',
      firstName: 'Maria',
      lastName: 'da Silva',
      properties: { status: 'ATIVO', cidade: null },
    });
    expect(api.contacts.create).not.toHaveBeenCalled();
  });

  it('update NUNCA manda unsubscribed:false (não reinscreve quem saiu pelo link do Resend)', async () => {
    api.contacts.update.mockReturnValue(ok({ id: 'c1' }));

    await criar().upsertContato({ ...contato, unsubscribed: false });

    expect(api.contacts.update.mock.calls[0][0]).not.toHaveProperty(
      'unsubscribed',
    );
  });

  it('update manda unsubscribed:true quando há opt-out', async () => {
    api.contacts.update.mockReturnValue(ok({ id: 'c1' }));

    await criar().upsertContato({ ...contato, unsubscribed: true });

    expect(api.contacts.update.mock.calls[0][0].unsubscribed).toBe(true);
  });

  it('create manda unsubscribed explícito', async () => {
    api.contacts.update.mockReturnValue(
      Promise.resolve({
        data: null,
        error: { message: 'nf', statusCode: 404 },
      }),
    );
    api.contacts.create.mockReturnValue(ok({ id: 'c3' }));

    await criar().upsertContato({ ...contato, unsubscribed: false });

    expect(api.contacts.create.mock.calls[0][0].unsubscribed).toBe(false);
  });

  it('cria o contato quando o Resend responde 404', async () => {
    api.contacts.update.mockReturnValue(
      Promise.resolve({
        data: null,
        error: { message: 'not found', statusCode: 404 },
      }),
    );
    api.contacts.create.mockReturnValue(ok({ id: 'c2' }));

    expect(await criar().upsertContato(contato)).toBe('c2');
  });

  it('propaga outros erros (ex.: 429) para o chamador', async () => {
    api.contacts.update.mockReturnValue(
      Promise.resolve({
        data: null,
        error: { message: 'rate limit', statusCode: 429 },
      }),
    );

    await expect(criar().upsertContato(contato)).rejects.toThrow('rate limit');
    expect(api.contacts.create).not.toHaveBeenCalled();
  });

  it('cria as propriedades que faltam na conta', async () => {
    api.contactProperties.list.mockReturnValue(ok({ data: PROPS('status') }));
    api.contactProperties.create.mockReturnValue(ok({ id: 'p' }));
    api.contacts.update.mockReturnValue(ok({ id: 'c1' }));

    await criar().upsertContato(contato);

    const criadas = api.contactProperties.create.mock.calls.map(
      (c) => c[0].key,
    );
    expect(criadas).toEqual(['cidade', 'estado', 'origem', 'data_nascimento']);
  });
});

describe('CrmResendClient.definirSegmento', () => {
  it('remove dos outros segmentos crm_* e adiciona ao alvo', async () => {
    api.contacts.segments.list.mockReturnValue(
      ok({ data: [{ id: 's1' }, { id: 'outro-segmento-manual' }] }),
    );
    api.contacts.segments.remove.mockReturnValue(ok({}));
    api.contacts.segments.add.mockReturnValue(ok({}));

    await criar().definirSegmento('c1', 'crm_ativos');

    expect(api.contacts.segments.remove).toHaveBeenCalledTimes(1);
    expect(api.contacts.segments.remove).toHaveBeenCalledWith({
      contactId: 'c1',
      segmentId: 's1',
    });
    expect(api.contacts.segments.add).toHaveBeenCalledWith({
      contactId: 'c1',
      segmentId: 's2',
    });
  });

  it('nunca tira o contato de segmentos que não são crm_*', async () => {
    api.contacts.segments.list.mockReturnValue(
      ok({ data: [{ id: 'manual' }, { id: 's1' }] }),
    );
    api.contacts.segments.remove.mockReturnValue(ok({}));
    api.contacts.segments.add.mockReturnValue(ok({}));

    await criar().definirSegmento('c1', 'crm_ativos');

    expect(api.contacts.segments.remove).toHaveBeenCalledTimes(1);
    expect(api.contacts.segments.remove).toHaveBeenCalledWith({
      contactId: 'c1',
      segmentId: 's1',
    });
  });

  it('não faz nada quando o contato já está só no segmento certo', async () => {
    api.contacts.segments.list.mockReturnValue(ok({ data: [{ id: 's2' }] }));

    await criar().definirSegmento('c1', 'crm_ativos');

    expect(api.contacts.segments.add).not.toHaveBeenCalled();
    expect(api.contacts.segments.remove).not.toHaveBeenCalled();
  });
});

describe('segmentos do CRM (plano do Resend permite 3)', () => {
  it('cria só os 3 segmentos que faltam', async () => {
    api.segments.list.mockReturnValue(ok({ data: [] }));
    api.segments.create.mockImplementation(({ name }: { name: string }) =>
      ok({ id: `id-${name}` }),
    );
    api.contacts.segments.list.mockReturnValue(ok({ data: [] }));
    api.contacts.segments.add.mockReturnValue(ok({}));

    await criar().definirSegmento('c1', 'crm_ativos');

    const nomes = api.segments.create.mock.calls.map(
      (c: [{ name: string }]) => c[0].name,
    );
    expect(nomes.sort()).toEqual([
      'crm_ativos',
      'crm_inativos',
      'crm_negociacao',
    ]);
  });
});
