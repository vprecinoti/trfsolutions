import { FormulariosService } from './formularios.service';

function setup(formulario: Record<string, unknown>) {
  const tx = {
    lead: {
      create: jest.fn().mockImplementation(({ data }) => ({ id: 'lead-1', email: 'a@b.com', nome: 'Maria', ...data })),
      update: jest.fn().mockImplementation(({ data }) => ({ id: 'lead-1', email: 'a@b.com', nome: 'Maria', ...data })),
    },
    formulario: { update: jest.fn().mockResolvedValue({ id: 'f1', stepAtual: 0, version: 1, lead: {} }) },
    formularioSnapshot: { create: jest.fn().mockResolvedValue({}) },
  };
  const prismaMock = {
    withTransientRetry: (fn: () => unknown) => fn(),
    $transaction: (cb: (t: typeof tx) => unknown) => cb(tx),
    user: { findUnique: jest.fn().mockResolvedValue({ name: 'Consultor' }) },
  };
  const emailMock = {
    enviarFormularioPreenchido: jest.fn().mockResolvedValue({ success: true }),
  };
  const service = new FormulariosService(prismaMock as never, emailMock as never);
  jest.spyOn(service, 'findOne').mockResolvedValue({
    id: 'f1',
    status: 'RASCUNHO',
    clienteNome: 'Maria',
    clienteEmail: 'a@b.com',
    clienteTelefone: null,
    leadId: null,
    lead: null,
    objetivosSelecionados: [],
    respostas: {},
    ...formulario,
  } as never);
  return { service, tx };
}

const respostasCom = (data: string) => ({ aposentadoria: { dataNascimento: data } });

describe('FormulariosService.complete - data de nascimento', () => {
  it('lead novo recebe a data de nascimento do formulário', async () => {
    const { service, tx } = setup({ respostas: respostasCom('17/05/1990') });

    await service.complete('f1', 'user-1');

    expect(tx.lead.create.mock.calls[0][0].data.dataNascimento).toEqual(
      new Date('1990-05-17T00:00:00.000Z'),
    );
  });

  it('lead existente SEM data recebe a do formulário', async () => {
    const { service, tx } = setup({
      leadId: 'lead-1',
      lead: { id: 'lead-1', dataNascimento: null },
      respostas: respostasCom('17/05/1990'),
    });

    await service.complete('f1', 'user-1');

    expect(tx.lead.update.mock.calls[0][0].data.dataNascimento).toEqual(
      new Date('1990-05-17T00:00:00.000Z'),
    );
  });

  it('lead que já tem data (editada pelo consultor) NÃO é sobrescrito', async () => {
    const { service, tx } = setup({
      leadId: 'lead-1',
      lead: { id: 'lead-1', dataNascimento: new Date('1985-01-01T00:00:00.000Z') },
      respostas: respostasCom('17/05/1990'),
    });

    await service.complete('f1', 'user-1');

    expect(tx.lead.update.mock.calls[0][0].data.dataNascimento).toBeUndefined();
  });

  it('data inválida ou ausente não impede de finalizar nem grava data', async () => {
    const { service, tx } = setup({ respostas: respostasCom('30/02/1990') });

    await expect(service.complete('f1', 'user-1')).resolves.toBeDefined();

    expect(tx.lead.create.mock.calls[0][0].data.dataNascimento).toBeUndefined();
  });
});
