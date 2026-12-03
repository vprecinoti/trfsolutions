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
  private readonly testeEnviados = new Set<string>();
  intervaloEnvioMs = 600; // Resend: ~2 req/s

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly optout: OptoutService,
    private readonly config: ConfigService,
  ) {}

  // 08:05, com retentativas às 12:05 e 16:05 (idempotente por EmailEnvio).
  // :05 evita coincidir com o sync de 10 em 10 minutos (limite de taxa do Resend).
  @Cron('5 8,12,16 * * *', { timeZone: 'America/Sao_Paulo' })
  async rodar(): Promise<void> {
    const r = await this.executar();
    this.logger.log(
      `Aniversários: ${r.enviados} enviados, ${r.pulados} pulados, ${r.erros} erros`,
    );
  }

  private pausar(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async executar(agora: Date = new Date()): Promise<ResultadoAniversario> {
    const resultado: ResultadoAniversario = { enviados: 0, pulados: 0, erros: 0 };

    // Falha "fechada": só roda onde CRM_JOBS_ENABLED=true e com a URL pública
    // do backend definida (o link de descadastro não pode apontar p/ localhost).
    if (this.config.get<string>('CRM_JOBS_ENABLED') !== 'true') return resultado;
    if (!this.config.get<string>('BACKEND_PUBLIC_URL')) {
      this.logger.warn('BACKEND_PUBLIC_URL ausente: aniversários não enviados');
      return resultado;
    }

    const hoje = hojeEmSaoPaulo(agora);
    const destinoTeste = this.config.get<string>('ANIVERSARIO_TEST_RECIPIENT');

    // Todos os status recebem; só quem se descadastrou fica de fora.
    const candidatos = await this.prisma.lead.findMany({
      where: { dataNascimento: { not: null }, marketingOptOutAt: null },
      select: { id: true, nome: true, email: true, dataNascimento: true },
    });

    // O opt-out vale para a pessoa: e-mail descadastrado em qualquer lead não recebe.
    const descadastrados = new Set(
      (
        await this.prisma.lead.findMany({
          where: { marketingOptOutAt: { not: null } },
          select: { email: true },
        })
      ).map((l) => l.email.trim().toLowerCase()),
    );
    const jaTratados = new Set<string>(); // um e-mail por pessoa por rodada

    for (const lead of candidatos) {
      if (!lead.dataNascimento || !fazAniversarioEm(lead.dataNascimento, hoje)) {
        continue;
      }
      if (!emailValido(lead.email)) {
        resultado.pulados++;
        continue;
      }
      const chaveEmail = lead.email.trim().toLowerCase();
      if (descadastrados.has(chaveEmail) || jaTratados.has(chaveEmail)) {
        resultado.pulados++;
        continue;
      }
      jaTratados.add(chaveEmail);

      // Modo de teste: um e-mail por aniversariante por dia (as rodadas de
      // 12h/16h não repetem para o dono).
      const chaveTeste = `${lead.id}:${hoje.ano}`;
      if (destinoTeste && this.testeEnviados.has(chaveTeste)) continue;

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

      // No teste o link não pode descadastrar o cliente real, e o assunto avisa.
      const r = destinoTeste
        ? await this.email.enviarAniversario(
            destinoTeste,
            lead.nome,
            this.optout.gerarLink('teste-sem-efeito'),
            undefined,
            '[TESTE] ',
          )
        : await this.email.enviarAniversario(
            lead.email.trim(),
            lead.nome,
            this.optout.gerarLink(lead.id),
          );

      if (r.success) {
        if (destinoTeste) this.testeEnviados.add(chaveTeste);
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
      await this.pausar(this.intervaloEnvioMs);
    }
    return resultado;
  }
}
