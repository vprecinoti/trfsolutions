import { BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { OptoutController } from './optout.controller';
import { OptoutService } from './optout.service';

function setup(leadExistente: Record<string, unknown> | null = null) {
  const prismaMock = {
    lead: {
      findUnique: jest.fn().mockResolvedValue(
        leadExistente ?? {
          id: 'lead-1',
          email: 'maria@example.com',
          marketingOptOutAt: null,
        },
      ),
      update: jest.fn().mockResolvedValue({}),
    },
  };
  const configMock = {
    get: jest.fn((chave: string) =>
      ({
        JWT_SECRET: 'segredo-de-teste',
        BACKEND_PUBLIC_URL: 'https://api.trf.com',
      })[chave],
    ),
  };
  const resendMock = {
    marcarDescadastrado: jest.fn().mockResolvedValue(undefined),
  };
  const service = new OptoutService(
    prismaMock as never,
    configMock as never,
    new JwtService(),
    resendMock as never,
  );
  return { service, prismaMock, resendMock };
}

function tokenDoLink(link: string): string {
  return new URL(link).searchParams.get('token') as string;
}

describe('OptoutService', () => {
  it('gerarLink devolve URL pública com token que volta ao leadId', () => {
    const { service } = setup();

    const link = service.gerarLink('lead-1');

    expect(link.startsWith('https://api.trf.com/public/marketing/unsubscribe?token=')).toBe(true);
    expect(service.lerToken(tokenDoLink(link))).toBe('lead-1');
  });

  it('rejeita token de outro propósito e token adulterado', () => {
    const { service } = setup();
    const outro = new JwtService().sign(
      { sub: 'lead-1', purpose: 'outro' },
      { secret: 'segredo-de-teste' },
    );
    const adulterado = tokenDoLink(service.gerarLink('lead-1')) + 'x';

    expect(() => service.lerToken(outro)).toThrow(BadRequestException);
    expect(() => service.lerToken(adulterado)).toThrow(BadRequestException);
    expect(() => service.lerToken('lixo')).toThrow(BadRequestException);
  });

  it('descadastrar grava marketingOptOutAt e avisa o Resend', async () => {
    const { service, prismaMock, resendMock } = setup();

    await service.descadastrar('lead-1');

    expect(prismaMock.lead.update).toHaveBeenCalledWith({
      where: { id: 'lead-1' },
      data: { marketingOptOutAt: expect.any(Date) },
    });
    expect(resendMock.marcarDescadastrado).toHaveBeenCalledWith('maria@example.com');
  });

  it('descadastrar de novo não sobrescreve a data original', async () => {
    const { service, prismaMock } = setup({
      id: 'lead-1',
      email: 'maria@example.com',
      marketingOptOutAt: new Date('2026-01-01T00:00:00Z'),
    });

    await service.descadastrar('lead-1');

    expect(prismaMock.lead.update).not.toHaveBeenCalled();
  });

  it('falha do Resend não impede o descadastro local', async () => {
    const { service, prismaMock, resendMock } = setup();
    resendMock.marcarDescadastrado.mockRejectedValue(new Error('429'));

    await expect(service.descadastrar('lead-1')).resolves.toBeUndefined();
    expect(prismaMock.lead.update).toHaveBeenCalled();
  });
});

describe('OptoutController', () => {
  function setupController() {
    const service = {
      lerToken: jest.fn().mockReturnValue('lead-1'),
      descadastrar: jest.fn().mockResolvedValue(undefined),
    };
    return { controller: new OptoutController(service as never), service };
  }

  it('GET mostra a confirmação e NÃO descadastra', () => {
    const { controller, service } = setupController();

    const html = controller.confirmar('tok123');

    expect(html).toContain('<form');
    expect(html).toContain('method="POST"');
    expect(html).toContain('tok123');
    expect(service.descadastrar).not.toHaveBeenCalled();
  });

  it('GET com token inválido lança BadRequestException', () => {
    const { controller, service } = setupController();
    service.lerToken.mockImplementation(() => {
      throw new BadRequestException('Token inválido');
    });

    expect(() => controller.confirmar('ruim')).toThrow(BadRequestException);
  });

  it('POST descadastra o lead do token (query ou corpo)', async () => {
    const { controller, service } = setupController();

    const html = await controller.efetivar('tok-query', undefined);
    await controller.efetivar(undefined, 'tok-corpo');

    expect(service.lerToken).toHaveBeenNthCalledWith(1, 'tok-query');
    expect(service.lerToken).toHaveBeenNthCalledWith(2, 'tok-corpo');
    expect(service.descadastrar).toHaveBeenCalledWith('lead-1');
    expect(html).toContain('Inscrição cancelada');
  });
});
