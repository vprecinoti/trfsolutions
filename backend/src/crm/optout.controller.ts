import { Body, Controller, Get, Header, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator';
import { OptoutService } from './optout.service';

function pagina(titulo: string, corpo: string): string {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${titulo}</title></head><body style="margin:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;"><div style="max-width:480px;margin:48px auto;padding:32px;background:#ffffff;border-radius:16px;text-align:center;color:#0f172a;"><h1 style="font-size:22px;margin:0 0 16px;">${titulo}</h1>${corpo}</div></body></html>`;
}

@Controller('public/marketing')
export class OptoutController {
  constructor(private readonly optout: OptoutService) {}

  /** Só mostra a confirmação: leitores de e-mail abrem links sozinhos. */
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Get('unsubscribe')
  @Header('Content-Type', 'text/html; charset=utf-8')
  confirmar(@Query('token') token: string): string {
    this.optout.lerToken(token);
    return pagina(
      'Cancelar inscrição',
      `<p style="color:#475569;">Você deixará de receber nossos e-mails de novidades e mensagens.</p><form method="POST" action="/public/marketing/unsubscribe?token=${encodeURIComponent(token)}"><button type="submit" style="margin-top:16px;padding:12px 24px;border:0;border-radius:10px;background:#2563eb;color:#ffffff;font-size:16px;cursor:pointer;">Confirmar cancelamento</button></form>`,
    );
  }

  /** Efetiva o descadastro (também é o alvo do List-Unsubscribe one-click). */
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('unsubscribe')
  @Header('Content-Type', 'text/html; charset=utf-8')
  async efetivar(
    @Query('token') tokenQuery?: string,
    @Body('token') tokenCorpo?: string,
  ): Promise<string> {
    const leadId = this.optout.lerToken((tokenQuery ?? tokenCorpo) as string);
    await this.optout.descadastrar(leadId);
    return pagina(
      'Inscrição cancelada',
      '<p style="color:#475569;">Pronto! Você não receberá mais nossos e-mails de marketing.</p>',
    );
  }
}
