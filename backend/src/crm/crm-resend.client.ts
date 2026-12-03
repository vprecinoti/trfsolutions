import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

/**
 * Acesso à API de contatos/segmentos do Resend (chave de acesso total da conta
 * da TRF, variável RESEND_FULL_API_KEY — separada da chave só de envio).
 */
@Injectable()
export class CrmResendClient {
  private readonly logger = new Logger(CrmResendClient.name);
  private resend: Resend | null = null;

  constructor(private readonly config: ConfigService) {}

  get configurado(): boolean {
    return !!this.config.get<string>('RESEND_FULL_API_KEY');
  }

  protected get api(): Resend {
    if (!this.resend) {
      const chave = this.config.get<string>('RESEND_FULL_API_KEY');
      if (!chave) throw new Error('RESEND_FULL_API_KEY não configurada');
      this.resend = new Resend(chave);
    }
    return this.resend;
  }

  async marcarDescadastrado(email: string): Promise<void> {
    if (!this.configurado) {
      this.logger.warn('RESEND_FULL_API_KEY ausente: descadastro não replicado');
      return;
    }
    const { error } = await this.api.contacts.update({
      email,
      unsubscribed: true,
    });
    if (error) throw new Error(`Resend: ${error.message}`);
  }
}
