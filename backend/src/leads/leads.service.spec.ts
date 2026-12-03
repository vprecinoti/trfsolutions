import { BadRequestException } from '@nestjs/common';
import { LeadsService } from './leads.service';

describe('LeadsService - data de nascimento', () => {
  function setup() {
    const prismaMock = {
      lead: {
        create: jest.fn().mockImplementation(({ data }) => ({
          id: 'lead-1',
          ...data,
        })),
        findFirst: jest.fn().mockResolvedValue({ id: 'lead-1' }),
        update: jest.fn().mockImplementation(({ data }) => ({
          id: 'lead-1',
          ...data,
        })),
      },
    };
    const emailMock = {
      enviarBoasVindas: jest.fn().mockResolvedValue({ success: true }),
    };
    const service = new LeadsService(prismaMock as never, emailMock as never);
    return { service, prismaMock };
  }

  it('create grava dataNascimento como meia-noite UTC', async () => {
    const { service, prismaMock } = setup();

    await service.create('user-1', 'Consultor', 'c@trf.com', {
      nome: 'Maria',
      email: 'maria@example.com',
      dataNascimento: '1990-05-17',
    });

    expect(prismaMock.lead.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        dataNascimento: new Date('1990-05-17T00:00:00.000Z'),
      }),
    });
  });

  it('update com null limpa a data de nascimento', async () => {
    const { service, prismaMock } = setup();

    await service.update('lead-1', 'user-1', 'ADMIN', {
      dataNascimento: null,
    });

    expect(prismaMock.lead.update).toHaveBeenCalledWith({
      where: { id: 'lead-1' },
      data: expect.objectContaining({ dataNascimento: null }),
    });
  });

  it('update sem dataNascimento não altera o campo', async () => {
    const { service, prismaMock } = setup();

    await service.update('lead-1', 'user-1', 'ADMIN', { nome: 'Novo' });

    const { data } = prismaMock.lead.update.mock.calls[0][0];
    expect(data).not.toHaveProperty('dataNascimento');
  });

  it('update com data inexistente lança BadRequestException', async () => {
    const { service, prismaMock } = setup();

    await expect(
      service.update('lead-1', 'user-1', 'ADMIN', {
        dataNascimento: '1990-13-45',
      }),
    ).rejects.toThrow(BadRequestException);
    expect(prismaMock.lead.update).not.toHaveBeenCalled();
  });
});
