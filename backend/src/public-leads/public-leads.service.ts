import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '../email/email.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePublicLeadDto } from './dto/create-public-lead.dto';

@Injectable()
export class PublicLeadsService {
  private readonly logger = new Logger(PublicLeadsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
  ) {}

  async create(dto: CreatePublicLeadDto) {
    const owner = await this.resolveOwner();

    const lead = await this.prisma.lead.upsert({
      where: { submissionId: dto.submissionId },
      update: {},
      create: {
          userId: owner.id,
          nome: dto.name,
          email: dto.email,
          telefone: dto.phone,
          cidade: dto.city,
          status: 'NOVO',
          origemLead: 'landing-planejamento-financeiro',
          consentAcceptedAt: new Date(),
          submissionId: dto.submissionId,
          capturaLead: {
            goal: dto.goal,
            incomeRange: dto.incomeRange,
            servicePreference: dto.servicePreference,
            challenge: dto.challenge,
            previousPlanning: dto.previousPlanning,
            urgency: dto.urgency,
            message: dto.message || null,
            landingPage: dto.landingPage || null,
            referrer: dto.referrer || null,
            utm: dto.utm ? { ...dto.utm } : null,
          },
      },
    });

    const recipient =
      this.configService.get<string>('LEAD_NOTIFICATION_TO')?.trim() ||
      'contato@trfsolutions.com.br';

    const emailResult = await this.emailService.enviarNovoLeadPlanejamento(
      recipient,
      dto,
      lead.id,
    );

    if (!emailResult.success) {
      this.logger.error(
        `Lead ${lead.id} salvo, mas a notificação por e-mail falhou`,
      );
      throw new ServiceUnavailableException({
        message:
          'Seus dados foram salvos, mas a notificação não foi concluída. Tente novamente.',
        submissionId: dto.submissionId,
      });
    }

    return {
      success: true,
      submissionId: dto.submissionId,
    };
  }

  private async resolveOwner() {
    const configuredEmail = this.configService
      .get<string>('PUBLIC_LEAD_OWNER_EMAIL')
      ?.trim()
      .toLowerCase();

    if (configuredEmail) {
      const configuredOwner = await this.prisma.user.findFirst({
        where: { email: configuredEmail, active: true },
        select: { id: true, email: true },
      });

      if (configuredOwner) return configuredOwner;

      this.logger.warn(
        `PUBLIC_LEAD_OWNER_EMAIL não corresponde a um usuário ativo: ${configuredEmail}`,
      );
    }

    const admin = await this.prisma.user.findFirst({
      where: { role: 'ADMIN', active: true },
      orderBy: { createdAt: 'asc' },
      select: { id: true, email: true },
    });

    if (!admin) {
      throw new ServiceUnavailableException(
        'Não há responsável ativo configurado para receber o lead.',
      );
    }

    return admin;
  }
}
