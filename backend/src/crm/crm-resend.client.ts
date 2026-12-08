import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend, type WebhookEventPayload } from 'resend';

// O plano do Resend da TRF permite 3 segmentos. O status exato de cada
// contato continua na propriedade `status`.
export const SEGMENTOS_CRM = [
  'crm_negociacao',
  'crm_ativos',
  'crm_inativos',
] as const;

export const PROPRIEDADES_CRM = [
  'status',
  'cidade',
  'estado',
  'origem',
  'data_nascimento',
] as const;

export interface ContatoCrm {
  email: string;
  nome: string;
  unsubscribed: boolean;
  properties: Record<string, string>;
}

// O Resend limita a 2 requisições por segundo: espaçar as chamadas.
const INTERVALO_MS = 550;

type RespostaResend<T> = {
  data: T | null;
  error: { message: string; name?: string; statusCode?: number | null } | null;
};

/**
 * Acesso à API de contatos/segmentos do Resend (chave de acesso total da conta
 * da TRF, variável RESEND_FULL_API_KEY — separada da chave só de envio).
 */
@Injectable()
export class CrmResendClient {
  private readonly logger = new Logger(CrmResendClient.name);
  private resend: Resend | null = null;
  private ultimaChamada = 0;
  private segmentoIds: Map<string, string> | null = null;
  private propriedadesGarantidas = false;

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

  private async chamar<T>(fn: () => Promise<RespostaResend<T>>): Promise<T> {
    const espera = this.ultimaChamada + INTERVALO_MS - Date.now();
    if (espera > 0) await new Promise((r) => setTimeout(r, espera));
    this.ultimaChamada = Date.now();

    const { data, error } = await fn();
    if (error) {
      const e = new Error(`Resend: ${error.message}`) as Error & {
        statusCode?: number | null;
        nome?: string;
      };
      e.statusCode = error.statusCode;
      e.nome = error.name;
      throw e;
    }
    return data as T;
  }

  private async garantirPropriedades(): Promise<void> {
    if (this.propriedadesGarantidas) return;
    const existentes = await this.chamar(() =>
      this.api.contactProperties.list(),
    );
    const chaves = new Set(
      ((existentes as { data?: { key: string }[] }).data ?? []).map(
        (p) => p.key,
      ),
    );
    for (const key of PROPRIEDADES_CRM) {
      if (!chaves.has(key)) {
        await this.chamar(() =>
          this.api.contactProperties.create({ key, type: 'string' }),
        );
      }
    }
    this.propriedadesGarantidas = true;
  }

  private async mapaSegmentos(): Promise<Map<string, string>> {
    if (this.segmentoIds) return this.segmentoIds;
    const lista = await this.chamar(() => this.api.segments.list());
    const mapa = new Map<string, string>(
      ((lista as { data?: { id: string; name: string }[] }).data ?? []).map(
        (s) => [s.name, s.id],
      ),
    );
    for (const nome of SEGMENTOS_CRM) {
      if (!mapa.has(nome)) {
        const criado = await this.chamar(() =>
          this.api.segments.create({ name: nome }),
        );
        mapa.set(nome, (criado as { id: string }).id);
      }
    }
    this.segmentoIds = mapa;
    return mapa;
  }

  /** Cria ou atualiza o contato e devolve o id dele no Resend. */
  async upsertContato(c: ContatoCrm): Promise<string> {
    await this.garantirPropriedades();

    const [primeiro, ...resto] = c.nome.trim().split(/\s+/);
    const properties = Object.fromEntries(
      Object.entries(c.properties).map(([k, v]) => [k, v === '' ? null : v]),
    );
    const base = {
      firstName: primeiro || undefined,
      lastName: resto.join(' ') || undefined,
      properties,
    };

    try {
      const r = await this.chamar(() =>
        // Nunca manda unsubscribed:false no update: não reinscreve quem saiu
        // pelo link nativo do Resend (o opt-out só sobe, não desce).
        this.api.contacts.update({
          email: c.email,
          ...base,
          ...(c.unsubscribed ? { unsubscribed: true } : {}),
        }),
      );
      return (r as { id: string }).id;
    } catch (err) {
      const status = (err as { statusCode?: number | null }).statusCode;
      if (status !== 404) throw err;
    }

    const criado = await this.chamar(() =>
      this.api.contacts.create({
        email: c.email,
        ...base,
        unsubscribed: c.unsubscribed,
      }),
    );
    return (criado as { id: string }).id;
  }

  /** Deixa o contato apenas no segmento `nomeSegmento` entre os segmentos crm_*. */
  async definirSegmento(
    contatoId: string,
    nomeSegmento: string,
  ): Promise<void> {
    const ids = await this.mapaSegmentos();
    const alvo = ids.get(nomeSegmento);
    if (!alvo) throw new Error(`Segmento desconhecido: ${nomeSegmento}`);

    const atuais = await this.chamar(() =>
      this.api.contacts.segments.list({ contactId: contatoId }),
    );
    const idsAtuais = new Set(
      ((atuais as { data?: { id: string }[] }).data ?? []).map((s) => s.id),
    );
    // Só os segmentos crm_*: listas manuais do dono nunca são mexidas.
    const idsCrm = new Set(
      SEGMENTOS_CRM.map((nome) => ids.get(nome)).filter(
        (id): id is string => !!id,
      ),
    );

    for (const id of idsAtuais) {
      if (id !== alvo && idsCrm.has(id)) {
        await this.chamar(() =>
          this.api.contacts.segments.remove({
            contactId: contatoId,
            segmentId: id,
          }),
        );
      }
    }
    if (!idsAtuais.has(alvo)) {
      await this.chamar(() =>
        this.api.contacts.segments.add({
          contactId: contatoId,
          segmentId: alvo,
        }),
      );
    }
  }

  /** Valida a assinatura Svix do webhook e devolve o evento; lança se inválida. */
  verificarWebhook(
    payload: string,
    headers: Record<string, string | string[] | undefined>,
  ): WebhookEventPayload {
    const segredo = this.config.get<string>('RESEND_WEBHOOK_SECRET');
    if (!segredo) throw new Error('RESEND_WEBHOOK_SECRET não configurado');

    const valor = (nome: string): string => {
      const v = headers[nome];
      return typeof v === 'string' ? v : '';
    };
    const h = {
      id: valor('svix-id'),
      timestamp: valor('svix-timestamp'),
      signature: valor('svix-signature'),
    };
    return this.api.webhooks.verify({
      payload,
      headers: h,
      webhookSecret: segredo,
    });
  }

  async marcarDescadastrado(email: string): Promise<void> {
    if (!this.configurado) {
      this.logger.warn(
        'RESEND_FULL_API_KEY ausente: descadastro não replicado',
      );
      return;
    }
    await this.chamar(() =>
      this.api.contacts.update({ email, unsubscribed: true }),
    );
  }
}
