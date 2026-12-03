const sendMock = jest.fn();

jest.mock('resend', () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: { send: sendMock },
  })),
}));

import { EmailService } from './email.service';

function criarServico(env: Record<string, string> = {}) {
  const config = {
    get: (chave: string) =>
      ({
        RESEND_API_KEY: 're_teste',
        RESEND_FROM_EMAIL: 'TRF Solutions <contato@noreply.trfsolutions.com.br>',
        ...env,
      })[chave],
  };
  return new EmailService(config as never);
}

describe('EmailService.enviarAniversario', () => {
  beforeEach(() => sendMock.mockReset());

  it('envia com List-Unsubscribe e remetente de marketing', async () => {
    sendMock.mockResolvedValue({ data: { id: 'em-1' }, error: null });
    const service = criarServico({
      RESEND_MARKETING_FROM: 'TRF Solutions <novidades@trfsolutions.com.br>',
    });

    const r = await service.enviarAniversario(
      'a@b.com',
      'Maria Silva',
      'https://x/u?token=t',
    );

    expect(r).toEqual({ success: true, id: 'em-1' });
    const arg = sendMock.mock.calls[0][0];
    expect(arg.to).toBe('a@b.com');
    expect(arg.from).toBe('TRF Solutions <novidades@trfsolutions.com.br>');
    expect(arg.subject).toBe('Feliz aniversário, Maria! 🎉');
    expect(arg.headers['List-Unsubscribe']).toBe('<https://x/u?token=t>');
    expect(arg.headers['List-Unsubscribe-Post']).toBe(
      'List-Unsubscribe=One-Click',
    );
    expect(arg.html).toContain('background:#2563eb');
  });

  it('sem RESEND_MARKETING_FROM usa o remetente padrão', async () => {
    sendMock.mockResolvedValue({ data: { id: 'em-2' }, error: null });

    await criarServico().enviarAniversario('a@b.com', 'Maria', 'https://x/u');

    expect(sendMock.mock.calls[0][0].from).toBe(
      'TRF Solutions <contato@noreply.trfsolutions.com.br>',
    );
  });

  it('assuntoPrefixo é colocado antes do assunto (modo de teste)', async () => {
    sendMock.mockResolvedValue({ data: { id: 'em-3' }, error: null });

    await criarServico().enviarAniversario('a@b.com', 'Maria', 'https://x/u', undefined, '[TESTE] ');

    expect(sendMock.mock.calls[0][0].subject).toBe('[TESTE] Feliz aniversário, Maria! 🎉');
  });

  it('erro do Resend vira success:false sem lançar', async () => {
    sendMock.mockResolvedValue({ data: null, error: { message: 'boom' } });

    const r = await criarServico().enviarAniversario('a@b.com', 'M', 'https://x/u');

    expect(r.success).toBe(false);
  });

  it('exceção de rede vira success:false sem lançar', async () => {
    sendMock.mockRejectedValue(new Error('rede'));

    const r = await criarServico().enviarAniversario('a@b.com', 'M', 'https://x/u');

    expect(r.success).toBe(false);
  });
});
