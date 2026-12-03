import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { CrmResendClient } from './crm-resend.client';
import { CrmSyncService } from './crm-sync.service';

export interface ResultadoSync {
  ok: number;
  ignorados: number;
  erros: number;
}

@Injectable()
export class CrmSyncJob {
  private readonly logger = new Logger(CrmSyncJob.name);
  private rodando = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly sync: CrmSyncService,
    private readonly client: CrmResendClient,
    private readonly config: ConfigService,
  ) {}

  @Cron('*/10 * * * *')
  async rodar(): Promise<void> {
    // Só roda onde CRM_JOBS_ENABLED=true (produção): evita que um dev local
    // apontando para o banco real sincronize/dispare nada.
    if (this.config.get<string>('CRM_JOBS_ENABLED') !== 'true') return;
    const r = await this.executar();
    if (r.ok + r.ignorados + r.erros > 0) {
      this.logger.log(
        `Sync CRM: ${r.ok} ok, ${r.ignorados} ignorados, ${r.erros} erros`,
      );
    }
  }

  /** Sincroniza leads novos ou alterados desde o último sync (em série). */
  async executar(
    limite = 100,
    agora: Date = new Date(),
  ): Promise<ResultadoSync> {
    const resultado: ResultadoSync = { ok: 0, ignorados: 0, erros: 0 };

    if (!this.client.configurado) {
      this.logger.warn('RESEND_FULL_API_KEY ausente: sync do CRM desativado');
      return resultado;
    }
    if (this.rodando) return resultado;

    this.rodando = true;
    try {
      const pendentes = await this.prisma.lead.findMany({
        where: {
          AND: [
            {
              OR: [
                { crmSyncedAt: null },
                { crmSyncedAt: { lt: this.prisma.lead.fields.updatedAt } },
              ],
            },
            // quem falhou na última hora espera (não trava a fila nem gasta taxa)
            {
              OR: [
                { crmSyncErroAt: null },
                { crmSyncErroAt: { lt: new Date(agora.getTime() - 3_600_000) } },
              ],
            },
          ],
        },
        orderBy: { updatedAt: 'asc' },
        take: limite,
      });

      for (const lead of pendentes) {
        const r = await this.sync.sincronizarLead(lead);
        if (r === 'ok') resultado.ok++;
        else if (r === 'ignorado') resultado.ignorados++;
        else resultado.erros++;
      }
    } finally {
      this.rodando = false;
    }
    return resultado;
  }
}
