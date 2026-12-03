import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { EmailService } from '../email/email.service';
import { PrismaService } from '../prisma/prisma.service';
import { emailValido } from './crm-sync.service';
import { fazAniversarioEm, hojeEmSaoPaulo } from './datas';
import { OptoutService } from './optout.service';

export interface ResultadoAniversario {
  enviados: number;
  pulados: number;
  erros: number;
}

const TIPO = 'aniversario';

@Injectable()
export class AniversarioJob {
  private readonly logger = new Logger(AniversarioJob.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly optout: OptoutService,
    private readonly config: ConfigService,
  ) {}

  // 08h, com retentativas às 12h e 16h (idempotente por EmailEnvio).
  @Cron('0 8,12,16 * * *', { timeZone: 'America/Sao_Paulo' })
  async rodar(): Promise<void> {
    const r = await this.executar();
    this.logger.log(
      `Aniversários: ${r.enviados} enviados, ${r.pulados} pulados, ${r.erros} erros`,
    );
  }

  async executar(agora: Date = new Date()): Promise<ResultadoAniversario> {
    const resultado: ResultadoAniversario = { enviados: 0, pulados: 0, erros: 0 };
    const hoje = hojeEmSaoPaulo(agora);
    const destinoTeste = this.config.get<string>('ANIVERSARIO_TEST_RECIPIENT');

    // Todos os status recebem; só quem se descadastrou fica de fora.
    const candidatos = await this.prisma.lead.findMany({
      where: { dataNascimento: { not: null }, marketingOptOutAt: null },
      select: { id: true, nome: true, email: true, dataNascimento: true },
    });

    for (const lead of candidatos) {
      if (!lead.dataNascimento || !fazAniversarioEm(lead.dataNascimento, hoje)) {
        continue;
      }
      if (!emailValido(lead.email)) {
        resultado.pulados++;
        continue;
      }

      let envioId: string | null = null;
      if (!destinoTeste) {
        try {
          const envio = await this.prisma.emailEnvio.create({
            data: { leadId: lead.id, tipo: TIPO, ano: hoje.ano },
          });
          envioId = envio.id;
        } catch (err) {
          if ((err as { code?: string }).code === 'P2002') {
            resultado.pulados++; // já enviado neste ano
            continue;
          }
          this.logger.error(`Falha ao registrar envio (${lead.id})`, err);
          resultado.erros++;
          continue;
        }
      }

      const r = await this.email.enviarAniversario(
        destinoTeste || lead.email.trim(),
        lead.nome,
        this.optout.gerarLink(lead.id),
      );

      if (r.success) {
        resultado.enviados++;
        if (envioId) {
          await this.prisma.emailEnvio
            .update({ where: { id: envioId }, data: { resendId: r.id } })
            .catch((err) => this.logger.error('Falha ao gravar resendId', err));
        }
      } else {
        resultado.erros++;
        if (envioId) {
          // libera nova tentativa na próxima rodada do dia
          await this.prisma.emailEnvio
            .delete({ where: { id: envioId } })
            .catch((err) => this.logger.error('Falha ao liberar envio', err));
        }
      }
    }
    return resultado;
  }
}
