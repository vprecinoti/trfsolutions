import { Injectable, Logger } from '@nestjs/common';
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
  ) {}

  @Cron('*/10 * * * *')
  async rodar(): Promise<void> {
    const r = await this.executar();
    if (r.ok + r.ignorados + r.erros > 0) {
      this.logger.log(
        `Sync CRM: ${r.ok} ok, ${r.ignorados} ignorados, ${r.erros} erros`,
      );
    }
  }

  /** Sincroniza leads novos ou alterados desde o último sync (em série). */
  async executar(limite = 100): Promise<ResultadoSync> {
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
          OR: [
            { crmSyncedAt: null },
            { crmSyncedAt: { lt: this.prisma.lead.fields.updatedAt } },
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
