import { UnauthorizedException } from '@nestjs/common';
import { ResendWebhookController } from './resend-webhook.controller';

function setup(opts: { evento?: unknown; verificaFalha?: boolean; leads?: { id: string }[] } = {}) {
  const clientMock = {
    verificarWebhook: jest.fn().mockImplementation(() => {
      if (opts.verificaFalha) throw new Error('assinatura inválida');
      return opts.evento;
    }),
  };
  const prismaMock = {
    lead: { findMany: jest.fn().mockResolvedValue(opts.leads ?? []) },
  };
  const optoutMock = { descadastrar: jest.fn().mockResolvedValue(undefined) };
  const controller = new ResendWebhookController(
    clientMock as never,
    prismaMock as never,
    optoutMock as never,
  );
  const req = {
    rawBody: Buffer.from('{"x":1}'),
    headers: { 'svix-id': 'id', 'svix-timestamp': 't', 'svix-signature': 'sig' },
  };
  return { controller, prismaMock, optoutMock, req };
}

const descadastro = (email: string, unsubscribed = true) => ({
  type: 'contact.updated',
  data: { email, unsubscribed },
});

describe('ResendWebhookController', () => {
  it('assinatura inválida -> UnauthorizedException', async () => {
    const { controller, req } = setup({ verificaFalha: true });

    await expect(controller.receber(req as never)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('sem rawBody -> UnauthorizedException', async () => {
    const { controller } = setup();

    await expect(
      controller.receber({ headers: {} } as never),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('descadastro de contato com lead -> descadastra o lead (e-mail sem diferenciar maiúsculas)', async () => {
    const { controller, prismaMock, optoutMock, req } = setup({
      evento: descadastro('Maria@X.com'),
      leads: [{ id: 'lead-1' }],
    });

    const r = await controller.receber(req as never);

    expect(r).toEqual({ received: true });
    expect(prismaMock.lead.findMany).toHaveBeenCalledWith({
      where: { email: { equals: 'Maria@X.com', mode: 'insensitive' } },
      select: { id: true },
    });
    expect(optoutMock.descadastrar).toHaveBeenCalledWith('lead-1');
  });

  it('mesmo e-mail em vários leads -> descadastra todos', async () => {
    const { controller, optoutMock, req } = setup({
      evento: descadastro('a@x.com'),
      leads: [{ id: 'l1' }, { id: 'l2' }],
    });

    await controller.receber(req as never);

    expect(optoutMock.descadastrar).toHaveBeenCalledTimes(2);
  });

  it('sem lead correspondente ou evento irrelevante -> 200 sem ação', async () => {
    const a = setup({ evento: descadastro('a@x.com'), leads: [] });
    const b = setup({ evento: descadastro('a@x.com', false), leads: [{ id: 'l1' }] });
    const c = setup({ evento: { type: 'email.sent', data: {} }, leads: [{ id: 'l1' }] });

    for (const s of [a, b, c]) {
      expect(await s.controller.receber(s.req as never)).toEqual({ received: true });
      expect(s.optoutMock.descadastrar).not.toHaveBeenCalled();
    }
  });
});
