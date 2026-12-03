import {
  Controller,
  HttpCode,
  Logger,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { Public } from '../auth/decorators/public.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CrmResendClient } from './crm-resend.client';
import { OptoutService } from './optout.service';

/**
 * Webhook do Resend: quando um contato se descadastra pelo link nativo do
 * Resend (broadcasts), replica o estado em Lead.marketingOptOutAt.
 */
@Controller('public/resend')
export class ResendWebhookController {
  private readonly logger = new Logger(ResendWebhookController.name);

  constructor(
    private readonly resend: CrmResendClient,
    private readonly prisma: PrismaService,
    private readonly optout: OptoutService,
  ) {}

  @Public()
  @Post('webhook')
  @HttpCode(200)
  async receber(
    @Req() req: RawBodyRequest<Request>,
  ): Promise<{ received: true }> {
    if (!req.rawBody) throw new UnauthorizedException('Corpo ausente');

    let evento;
    try {
      evento = this.resend.verificarWebhook(
        req.rawBody.toString('utf8'),
        req.headers,
      );
    } catch (err) {
      this.logger.warn(`Webhook rejeitado: ${(err as Error).message}`);
      throw new UnauthorizedException('Assinatura inválida');
    }

    if (evento.type === 'contact.updated' && evento.data.unsubscribed === true) {
      const leads = await this.prisma.lead.findMany({
        where: { email: { equals: evento.data.email, mode: 'insensitive' } },
        select: { id: true },
      });
      for (const lead of leads) {
        await this.optout.descadastrar(lead.id);
      }
    }
    return { received: true };
  }
}
