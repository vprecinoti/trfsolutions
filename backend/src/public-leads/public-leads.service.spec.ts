import { ConfigService } from '@nestjs/config';
import { EmailService } from '../email/email.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePublicLeadDto } from './dto/create-public-lead.dto';
import { PublicLeadsService } from './public-leads.service';

const dto: CreatePublicLeadDto = {
  submissionId: '92d67d68-c095-4f18-b9ff-31d5efbf09f7',
  name: 'Maria Silva',
  email: 'maria@example.com',
  phone: '16999998888',
  goal: 'organizar',
  incomeRange: '10k-20k',
  city: 'Ribeirão Preto/SP',
  servicePreference: 'online',
  challenge: 'planejamento',
  previousPlanning: 'nao',
  urgency: 'semanas',
  message: 'Quero organizar os próximos passos.',
  consent: true,
  landingPage: 'https://app.trfsolutions.com.br/planejamento-financeiro',
  website: '',
};

describe('PublicLeadsService', () => {
  const owner = { id: 'owner-1', email: 'admin@thiagoplatform.com' };
  const savedLead = { id: 'lead-1', submissionId: dto.submissionId };

  function setup() {
    const prismaMock = {
      user: { findFirst: jest.fn().mockResolvedValue(owner) },
      lead: {
        upsert: jest.fn().mockResolvedValue(savedLead),
      },
    };
    const emailMock = {
      enviarNovoLeadPlanejamento: jest
        .fn()
        .mockResolvedValue({ success: true, id: 'email-1' }),
    };
    const configMock = {
      get: jest.fn((key: string) =>
        key === 'LEAD_NOTIFICATION_TO' ? 'finance@trfsolutions.com.br' : undefined,
      ),
    };

    const service = new PublicLeadsService(
      prismaMock as unknown as PrismaService,
      emailMock as unknown as EmailService,
      configMock as unknown as ConfigService,
    );

    return { service, prismaMock, emailMock };
  }

  it('cadastra o lead e envia a notificação', async () => {
    const { service, prismaMock, emailMock } = setup();

    await expect(service.create(dto)).resolves.toEqual({
      success: true,
      submissionId: dto.submissionId,
    });

    expect(prismaMock.lead.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { submissionId: dto.submissionId },
        update: {},
        create: expect.objectContaining({
          nome: dto.name,
          email: dto.email,
          telefone: dto.phone,
          userId: owner.id,
          origemLead: 'landing-planejamento-financeiro',
        }),
      }),
    );
    expect(emailMock.enviarNovoLeadPlanejamento).toHaveBeenCalledWith(
      'finance@trfsolutions.com.br',
      dto,
      savedLead.id,
    );
  });

  it('usa upsert para não duplicar uma submissão reenviada', async () => {
    const { service, prismaMock, emailMock } = setup();

    await service.create(dto);

    expect(prismaMock.lead.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { submissionId: dto.submissionId },
        update: {},
      }),
    );
    expect(emailMock.enviarNovoLeadPlanejamento).toHaveBeenCalledTimes(1);
  });
});
