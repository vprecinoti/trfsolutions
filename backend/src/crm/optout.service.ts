import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { CrmResendClient } from './crm-resend.client';

const PROPOSITO = 'marketing-unsub';

@Injectable()
export class OptoutService {
  private readonly logger = new Logger(OptoutService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
    private readonly resend: CrmResendClient,
  ) {}

  private get segredo(): string {
    return this.config.get<string>('JWT_SECRET') ?? '';
  }

  gerarLink(leadId: string): string {
    const token = this.jwt.sign(
      { sub: leadId, purpose: PROPOSITO },
      { secret: this.segredo },
    );
    const base =
      this.config.get<string>('BACKEND_PUBLIC_URL') ?? 'http://localhost:3001';
    return `${base}/public/marketing/unsubscribe?token=${encodeURIComponent(token)}`;
  }

  lerToken(token: string): string {
    try {
      const payload = this.jwt.verify<{ sub?: string; purpose?: string }>(
        token,
        { secret: this.segredo },
      );
      if (payload.purpose !== PROPOSITO || !payload.sub) {
        throw new Error('propósito inválido');
      }
      return payload.sub;
    } catch {
      throw new BadRequestException('Link de cancelamento inválido');
    }
  }

  async descadastrar(leadId: string): Promise<void> {
    const lead = await this.prisma.lead.findUnique({
      where: { id: leadId },
      select: { id: true, email: true },
    });
    if (!lead) return;

    // O opt-out vale para a pessoa: todos os leads com o mesmo e-mail.
    const { count } = await this.prisma.lead.updateMany({
      where: {
        email: { equals: lead.email, mode: 'insensitive' },
        marketingOptOutAt: null,
      },
      data: { marketingOptOutAt: new Date() },
    });

    // Só replica no Resend quando o estado mudou (evita eco com o webhook).
    // Se a chamada falhar, o sync replica depois (o opt-out recoloca o lead na fila).
    if (count > 0) {
      try {
        await this.resend.marcarDescadastrado(lead.email);
      } catch (err) {
        this.logger.error(
          `Falha ao replicar descadastro no Resend (${leadId})`,
          err,
        );
      }
    }
  }
}
