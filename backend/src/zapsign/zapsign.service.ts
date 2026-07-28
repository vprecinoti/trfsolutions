import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import axios from 'axios';
import { timingSafeEqual } from 'crypto';

interface ZapSignSigner {
  name: string;
  email: string;
  phone_country?: string;
  phone_number?: string;
  auth_mode?:
    | 'assinaturaTela'
    | 'tokenEmail'
    | 'tokenSms'
    | 'assinaturaTelaSelfie';
  send_automatic_email?: boolean;
  send_automatic_whatsapp?: boolean;
}

interface CreateDocumentDto {
  leadId: string;
  signerName: string;
  signerEmail: string;
  signerPhone?: string;
  pdfBase64: string;
  documentName?: string;
}

interface ZapSignDocumentResponse {
  open_id: string;
  token: string;
  status: string;
  name: string;
  signers: Array<{
    token: string;
    status: string;
    name: string;
    email: string;
    sign_url: string;
  }>;
}

export interface ZapSignDocumentStatus {
  status: string;
  external_id?: string;
  [key: string]: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

@Injectable()
export class ZapsignService {
  private readonly logger = new Logger(ZapsignService.name);
  private readonly apiUrl: string;
  private readonly apiToken: string;

  constructor(private prisma: PrismaService) {
    this.apiUrl =
      process.env.ZAPSIGN_API_URL || 'https://api.zapsign.com.br/api/v1';
    this.apiToken = process.env.ZAPSIGN_API_TOKEN || '';

    if (!this.apiToken) {
      this.logger.warn('ZAPSIGN_API_TOKEN não configurado!');
    }
  }

  private getHeaders() {
    return {
      Authorization: `Bearer ${this.apiToken}`,
      'Content-Type': 'application/json',
    };
  }

  private getErrorDetails(error: unknown): unknown {
    if (axios.isAxiosError(error)) {
      return error.response?.data ?? error.message;
    }
    return error instanceof Error ? error.message : 'Erro desconhecido';
  }

  private getApiErrorMessage(error: unknown): string | undefined {
    if (!axios.isAxiosError(error) || !isRecord(error.response?.data)) {
      return undefined;
    }
    const message = error.response.data.message;
    return typeof message === 'string' ? message : undefined;
  }

  /**
   * Cria um documento no ZapSign e envia para assinatura
   */
  async createDocument(
    dto: CreateDocumentDto,
    userId: string,
    userRole: string,
  ): Promise<ZapSignDocumentResponse> {
    if (!this.apiToken) {
      throw new BadRequestException('ZapSign API Token não configurado');
    }

    const lead = await this.prisma.lead.findFirst({
      where:
        userRole === 'ADMIN' ? { id: dto.leadId } : { id: dto.leadId, userId },
    });
    if (!lead) throw new NotFoundException('Cliente não encontrado');

    try {
      // Preparar dados do signatário
      const signer: ZapSignSigner = {
        name: dto.signerName,
        email: dto.signerEmail,
        auth_mode: 'assinaturaTela', // Assinatura simples na tela
        send_automatic_email: true, // ZapSign envia o email automaticamente
      };

      // Se tiver telefone, adicionar para WhatsApp
      if (dto.signerPhone) {
        const phoneClean = dto.signerPhone.replace(/\D/g, '');
        signer.phone_country = '55';
        signer.phone_number = phoneClean;
        signer.send_automatic_whatsapp = true;
      }

      // Criar documento no ZapSign
      const payload = {
        name: dto.documentName || `Contrato - ${dto.signerName}`,
        base64_pdf: dto.pdfBase64,
        signers: [signer],
        lang: 'pt-br',
        disable_signer_emails: false,
        brand_logo: '', // Pode adicionar logo da empresa depois
        external_id: dto.leadId, // ID do lead para referência
        sandbox: process.env.NODE_ENV !== 'production', // Modo sandbox para desenvolvimento
      };

      this.logger.log(`Enviando documento para ZapSign: ${payload.name}`);

      const response = await axios.post<ZapSignDocumentResponse>(
        `${this.apiUrl}/docs/`,
        payload,
        { headers: this.getHeaders(), timeout: 120_000 },
      );

      this.logger.log(`Documento criado no ZapSign: ${response.data.open_id}`);

      // Atualizar o lead com as informações do ZapSign
      await this.prisma.lead.update({
        where: { id: dto.leadId },
        data: {
          statusContrato: 'enviado',
          contratoEnviadoEm: new Date(),
          status: 'PROPOSTA_ENVIADA',
          // Salvar referências do ZapSign no resultadoJson
          resultadoJson: {
            ...(((
              await this.prisma.lead.findUnique({ where: { id: dto.leadId } })
            )?.resultadoJson as object) || {}),
            zapsign: {
              documentId: response.data.open_id,
              documentToken: response.data.token,
              signerToken: response.data.signers[0]?.token,
              signUrl: response.data.signers[0]?.sign_url,
              createdAt: new Date().toISOString(),
            },
          },
        },
      });

      return response.data;
    } catch (error: unknown) {
      this.logger.error(
        'Erro ao criar documento no ZapSign:',
        this.getErrorDetails(error),
      );

      if (axios.isAxiosError(error)) {
        throw new BadRequestException(
          this.getApiErrorMessage(error) ||
            'Erro ao enviar documento para ZapSign',
        );
      }
      throw error;
    }
  }

  /**
   * Busca status de um documento no ZapSign
   */
  async getDocumentStatus(
    documentToken: string,
  ): Promise<ZapSignDocumentStatus> {
    if (!this.apiToken) {
      throw new BadRequestException('ZapSign API Token não configurado');
    }

    try {
      const response = await axios.get<ZapSignDocumentStatus>(
        `${this.apiUrl}/docs/${documentToken}/`,
        { headers: this.getHeaders(), timeout: 30_000 },
      );

      return response.data;
    } catch (error: unknown) {
      this.logger.error(
        'Erro ao buscar documento no ZapSign:',
        this.getErrorDetails(error),
      );
      throw new BadRequestException('Erro ao buscar status do documento');
    }
  }

  async getAuthorizedDocumentStatus(
    documentToken: string,
    userId: string,
    userRole: string,
  ) {
    const lead = await this.findLeadByDocumentToken(
      documentToken,
      userId,
      userRole,
    );
    if (!lead) throw new NotFoundException('Documento não encontrado');
    return this.getDocumentStatus(documentToken);
  }

  private async findLeadByDocumentToken(
    documentToken: string,
    userId?: string,
    userRole?: string,
  ) {
    return this.prisma.lead.findFirst({
      where: {
        ...(userId && userRole !== 'ADMIN' ? { userId } : {}),
        resultadoJson: {
          path: ['zapsign', 'documentToken'],
          equals: documentToken,
        },
      },
    });
  }

  /** A ZapSign permite cadastrar um Authorization customizado no webhook. */
  assertWebhookAuthorization(authorization?: string) {
    const secret = process.env.ZAPSIGN_WEBHOOK_SECRET;
    if (!secret) {
      this.logger.error(
        'ZAPSIGN_WEBHOOK_SECRET não configurado; webhook recusado por segurança.',
      );
      throw new UnauthorizedException('Webhook não configurado');
    }
    const expected = Buffer.from(`Bearer ${secret}`);
    const received = Buffer.from(authorization || '');
    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      throw new UnauthorizedException('Webhook inválido');
    }
  }

  /**
   * Processa webhook do ZapSign quando documento é assinado
   */
  async handleWebhook(payload: unknown): Promise<void> {
    // A API atual envia os dados no nível raiz; versões antigas podiam usar `doc`.
    const root = isRecord(payload) ? payload : {};
    const doc = isRecord(root.doc) ? root.doc : root;
    const eventType =
      typeof root.event_type === 'string'
        ? root.event_type
        : typeof doc.event_type === 'string'
          ? doc.event_type
          : undefined;
    const documentStatus =
      typeof doc.status === 'string' ? doc.status : undefined;
    this.logger.log(
      `Webhook ZapSign recebido: ${eventType || 'evento desconhecido'}`,
    );

    // Verificar se é evento de documento assinado
    if (eventType !== 'doc_signed' && documentStatus !== 'signed') return;

    const documentToken = typeof doc.token === 'string' ? doc.token : undefined;
    if (!documentToken)
      throw new BadRequestException('Webhook sem token do documento');

    // Nunca confiamos apenas no corpo recebido: confirmamos diretamente na ZapSign.
    const verified = await this.getDocumentStatus(documentToken);
    if (verified?.status !== 'signed') {
      throw new BadRequestException(
        'Documento ainda não consta como assinado na ZapSign',
      );
    }

    const externalId = verified?.external_id;
    const lead = await this.findLeadByDocumentToken(documentToken);
    if (!externalId || !lead || lead.id !== externalId) {
      throw new BadRequestException(
        'Documento não corresponde a um cliente desta plataforma',
      );
    }
    if (lead.statusContrato === 'assinado') return;

    await this.prisma.lead.update({
      where: { id: lead.id },
      data: {
        statusContrato: 'assinado',
        contratoAssinadoEm: new Date(),
        status: 'PROPOSTA_ACEITA',
      },
    });

    this.logger.log(`Contrato do lead ${lead.id} confirmado como assinado`);
  }

  /**
   * Deleta um documento do ZapSign (se necessário cancelar)
   */
  async deleteDocument(documentToken: string): Promise<void> {
    if (!this.apiToken) {
      throw new BadRequestException('ZapSign API Token não configurado');
    }

    try {
      await axios.delete(`${this.apiUrl}/docs/${documentToken}/`, {
        headers: this.getHeaders(),
        timeout: 30_000,
      });

      this.logger.log(`Documento ${documentToken} deletado do ZapSign`);
    } catch (error: unknown) {
      this.logger.error(
        'Erro ao deletar documento no ZapSign:',
        this.getErrorDetails(error),
      );
      throw new BadRequestException('Erro ao cancelar documento');
    }
  }
}
