import { Injectable, Logger } from '@nestjs/common';
import type { Lead, LeadStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CrmResendClient } from './crm-resend.client';
import { formatarDataCivil } from './datas';

export type SegmentoCrm = 'crm_negociacao' | 'crm_ativos' | 'crm_inativos';

const SEGMENTO_POR_STATUS: Record<LeadStatus, SegmentoCrm> = {
  NOVO: 'crm_negociacao',
  FORMULARIO_PREENCHIDO: 'crm_negociacao',
  PROPOSTA_ENVIADA: 'crm_negociacao',
  PROPOSTA_ACEITA: 'crm_negociacao',
  PAGAMENTO_PENDENTE: 'crm_negociacao',
  ATIVO: 'crm_ativos',
  INATIVO: 'crm_inativos',
  CANCELADO: 'crm_inativos',
};

export function segmentoDoStatus(status: LeadStatus): SegmentoCrm {
  return SEGMENTO_POR_STATUS[status];
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailValido(email: string | null | undefined): boolean {
  return !!email && EMAIL_VALIDO.test(email.trim());
}

@Injectable()
export class CrmSyncService {
  private readonly logger = new Logger(CrmSyncService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly resend: CrmResendClient,
  ) {}

  /**
   * Grava o resultado do sync de forma otimista: só se o lead não foi editado
   * desde que foi lido (updatedAt igual). Se foi, continua pendente e entra na
   * próxima rodada. updatedAt explícito: a gravação do sync não conta como edição.
   */
  private async marcar(
    lead: Lead,
    data: Record<string, unknown>,
  ): Promise<void> {
    await this.prisma.lead
      .updateMany({
        where: { id: lead.id, updatedAt: lead.updatedAt },
        data: { ...data, updatedAt: lead.updatedAt },
      })
      .catch((err) =>
        this.logger.error(`Falha ao gravar estado do sync (${lead.id})`, err),
      );
  }

  async sincronizarLead(lead: Lead): Promise<'ok' | 'ignorado' | 'erro'> {
    if (!emailValido(lead.email)) {
      // Sem e-mail válido não há o que sincronizar; marca como processado para
      // não voltar à fila. Editar o lead o recoloca.
      await this.marcar(lead, { crmSyncedAt: new Date() });
      return 'ignorado';
    }

    try {
      const email = lead.email.trim();
      // Opt-out vale para a pessoa (e-mail), não só para este lead.
      const optOutNoEmail =
        lead.marketingOptOutAt != null ||
        (await this.prisma.lead.count({
          where: {
            email: { equals: email, mode: 'insensitive' },
            marketingOptOutAt: { not: null },
          },
        })) > 0;

      const contatoId = await this.resend.upsertContato({
        email,
        nome: lead.nome,
        unsubscribed: optOutNoEmail,
        properties: {
          status: lead.status,
          cidade: lead.cidade ?? '',
          estado: lead.estado ?? '',
          origem: lead.origemLead ?? '',
          data_nascimento: lead.dataNascimento
            ? formatarDataCivil(lead.dataNascimento)
            : '',
        },
      });
      await this.resend.definirSegmento(
        contatoId,
        segmentoDoStatus(lead.status),
      );

      await this.marcar(lead, {
        crmContactId: contatoId,
        crmSyncedAt: new Date(),
        crmSyncErroAt: null,
      });
      return 'ok';
    } catch (err) {
      this.logger.error(
        `Falha ao sincronizar lead ${lead.id} com o Resend`,
        err,
      );
      await this.marcar(lead, { crmSyncErroAt: new Date() });
      return 'erro';
    }
  }
}
