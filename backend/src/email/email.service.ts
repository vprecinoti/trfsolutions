import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { boasVindasTemplate } from './templates/boas-vindas.template';
import { reuniaoAgendadaTemplate } from './templates/reuniao-agendada.template';
import { reuniaoRemarcadaTemplate } from './templates/reuniao-remarcada.template';
import { formularioPreenchidoTemplate } from './templates/formulario-preenchido.template';
import {
  novoLeadPlanejamentoTemplate,
  type NovoLeadPlanejamentoData,
} from './templates/novo-lead-planejamento.template';
import { aniversarioTemplate } from './templates/marketing/aniversario.template';
import type { TemaEmail } from './templates/marketing/layout';

@Injectable()
export class EmailService {
  private resend: Resend;
  private fromEmail: string;
  private marketingFrom: string;
  private readonly logger = new Logger(EmailService.name);

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    this.resend = new Resend(apiKey);
    this.fromEmail = this.configService.get<string>('RESEND_FROM_EMAIL') || 'TRF Solutions <noreply@trfsolutions.com.br>';
    this.marketingFrom =
      this.configService.get<string>('RESEND_MARKETING_FROM') || this.fromEmail;
    this.logger.log(`EmailService inicializado | from: ${this.fromEmail} | apiKey: ${apiKey ? 're_...' + apiKey.slice(-4) : 'NÃO CONFIGURADA'}`);
  }

  private async enviar(
    para: string,
    subject: string,
    html: string,
    cc?: string,
    replyTo?: string,
  ) {
    try {
      const { data, error } = await this.resend.emails.send({
        from: this.fromEmail,
        to: para,
        ...(cc && { cc }),
        ...(replyTo && { replyTo }),
        subject,
        html,
      });

      if (error) {
        this.logger.error(`Erro ao enviar email para ${para}: ${subject}`, error);
        return { success: false, error };
      }

      this.logger.log(`Email enviado para ${para}${cc ? ` (cc: ${cc})` : ''}: ${subject} (id: ${data?.id})`);
      return { success: true, id: data?.id };
    } catch (err) {
      this.logger.error(`Exceção ao enviar email para ${para}:`, err);
      return { success: false, error: err };
    }
  }

  /** E-mail de aniversário (marketing): remetente próprio e List-Unsubscribe one-click. */
  async enviarAniversario(
    para: string,
    nome: string,
    linkDescadastro: string,
    tema: TemaEmail = 'azul',
    assuntoPrefixo = '',
  ): Promise<{ success: boolean; id?: string; error?: unknown }> {
    const { subject: assunto, html } = aniversarioTemplate({
      nome,
      tema,
      linkDescadastro,
    });
    const subject = `${assuntoPrefixo}${assunto}`;

    try {
      const { data, error } = await this.resend.emails.send({
        from: this.marketingFrom,
        to: para,
        subject,
        html,
        headers: {
          'List-Unsubscribe': `<${linkDescadastro}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      });

      if (error) {
        this.logger.error(`Erro ao enviar aniversário para ${para}`, error);
        return { success: false, error };
      }

      this.logger.log(`Aniversário enviado para ${para} (id: ${data?.id})`);
      return { success: true, id: data?.id };
    } catch (err) {
      this.logger.error(`Exceção ao enviar aniversário para ${para}:`, err);
      return { success: false, error: err };
    }
  }

  private formatarData(date: Date): string {
    return date.toLocaleDateString('pt-BR', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    });
  }

  private formatarHora(date: Date): string {
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  // ============================================
  // EMAILS DISPONÍVEIS
  // ============================================

  /** Email de boas-vindas ao cadastrar novo cliente */
  async enviarBoasVindas(para: string, nomeCliente: string, dataReuniao?: Date, nomeConsultor?: string, emailConsultor?: string) {
    const html = boasVindasTemplate({
      nomeCliente,
      dataReuniao: dataReuniao ? this.formatarData(dataReuniao) : undefined,
      horaReuniao: dataReuniao ? this.formatarHora(dataReuniao) : undefined,
      nomeConsultor,
    });
    return this.enviar(para, `Bem-vindo(a) à TRF Solutions, ${nomeCliente}! 🎉`, html, emailConsultor);
  }

  /** Email de reunião agendada (nova reunião com cliente existente) */
  async enviarReuniaoAgendada(para: string, nomeCliente: string, dataHora: Date, nomeConsultor: string, emailConsultor?: string) {
    const html = reuniaoAgendadaTemplate({
      nomeCliente,
      dataFormatada: this.formatarData(dataHora),
      horaFormatada: this.formatarHora(dataHora),
      nomeConsultor,
    });
    return this.enviar(para, `${nomeCliente}, está agendada sua análise financeira 📅`, html, emailConsultor);
  }

  /** Email de reunião remarcada */
  async enviarReuniaoRemarcada(para: string, nomeCliente: string, titulo: string, dataAnterior: Date, novaData: Date) {
    const html = reuniaoRemarcadaTemplate({
      nomeCliente,
      tituloReuniao: titulo,
      dataAnterior: this.formatarData(dataAnterior),
      horaAnterior: this.formatarHora(dataAnterior),
      novaData: this.formatarData(novaData),
      novaHora: this.formatarHora(novaData),
    });
    return this.enviar(para, `Reunião remarcada: ${titulo} 🔄`, html);
  }

  /** Email de formulário preenchido */
  async enviarFormularioPreenchido(para: string, nomeCliente: string, nomeConsultor: string) {
    const html = formularioPreenchidoTemplate({ nomeCliente, nomeConsultor });
    return this.enviar(para, 'Formulário preenchido com sucesso! ✅', html);
  }

  /** Notificação interna de um novo lead capturado pela landing pública. */
  async enviarNovoLeadPlanejamento(
    para: string,
    data: Omit<NovoLeadPlanejamentoData, 'leadId'>,
    leadId: string,
  ) {
    const html = novoLeadPlanejamentoTemplate({ ...data, leadId });
    const safeName = data.name.replace(/[\r\n]+/g, ' ').trim();
    return this.enviar(
      para,
      `Novo lead — Planejamento Financeiro — ${safeName}`,
      html,
      undefined,
      data.email,
    );
  }
}
