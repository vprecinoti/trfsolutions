import { Injectable, Logger } from '@nestjs/common';
import type { Lead, LeadStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CrmResendClient } from './crm-resend.client';
import { formatarDataCivil } from './datas';

export type SegmentoCrm =
  | 'crm_novos'
  | 'crm_negociacao'
  | 'crm_ativos'
  | 'crm_inativos'
  | 'crm_cancelados';

const SEGMENTO_POR_STATUS: Record<LeadStatus, SegmentoCrm> = {
  NOVO: 'crm_novos',
  FORMULARIO_PREENCHIDO: 'crm_negociacao',
  PROPOSTA_ENVIADA: 'crm_negociacao',
  PROPOSTA_ACEITA: 'crm_negociacao',
  PAGAMENTO_PENDENTE: 'crm_negociacao',
  ATIVO: 'crm_ativos',
  INATIVO: 'crm_inativos',
  CANCELADO: 'crm_cancelados',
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

  async sincronizarLead(lead: Lead): Promise<'ok' | 'ignorado' | 'erro'> {
    if (!emailValido(lead.email)) {
      // Marca como processado: sem e-mail válido não há o que sincronizar, e
      // sem isso o lead voltaria à fila a cada rodada. Editar o lead (updatedAt
      // maior) o recoloca na fila.
      await this.prisma.lead
        .update({
          where: { id: lead.id },
          data: { crmSyncedAt: new Date(), updatedAt: lead.updatedAt },
        })
        .catch((err) =>
          this.logger.error(`Falha ao marcar lead ${lead.id} como ignorado`, err),
        );
      return 'ignorado';
    }

    try {
      const contatoId = await this.resend.upsertContato({
        email: lead.email.trim(),
        nome: lead.nome,
        unsubscribed: lead.marketingOptOutAt != null,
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
      await this.resend.definirSegmento(contatoId, segmentoDoStatus(lead.status));

      // updatedAt explícito: a gravação do próprio sync não pode parecer edição.
      await this.prisma.lead.update({
        where: { id: lead.id },
        data: {
          crmContactId: contatoId,
          crmSyncedAt: new Date(),
          updatedAt: lead.updatedAt,
        },
      });
      return 'ok';
    } catch (err) {
      this.logger.error(`Falha ao sincronizar lead ${lead.id} com o Resend`, err);
      return 'erro';
    }
  }
}
