import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { parseDataCivil } from '../crm/datas';

interface CreateLeadData {
  nome: string;
  email: string;
  telefone?: string;
  empresa?: string;
  cpf?: string;
  rg?: string;
  genero?: string;
  estadoCivil?: string;
  profissao?: string;
  conjuge?: string;
  endereco?: string;
  bairro?: string;
  cep?: string;
  cidade?: string;
  estado?: string;
  valorContrato?: number;
  formaPagamento?: string;
  statusContrato?: string;
  dataNascimento?: string | null;
}

interface UpdateLeadData {
  feedback?: string;
  nome?: string;
  email?: string;
  telefone?: string;
  empresa?: string;
  cpf?: string;
  rg?: string;
  genero?: string;
  estadoCivil?: string;
  profissao?: string;
  conjuge?: string;
  endereco?: string;
  bairro?: string;
  cep?: string;
  cidade?: string;
  estado?: string;
  status?:
    | 'NOVO'
    | 'FORMULARIO_PREENCHIDO'
    | 'PROPOSTA_ENVIADA'
    | 'PROPOSTA_ACEITA'
    | 'PAGAMENTO_PENDENTE'
    | 'ATIVO'
    | 'INATIVO'
    | 'CANCELADO';
  valorContrato?: number;
  formaPagamento?: string;
  statusContrato?: string;
  dataNascimento?: string | null;
}

function converterDataNascimento(
  valor: string | null | undefined,
): Date | null | undefined {
  try {
    return parseDataCivil(valor);
  } catch {
    throw new BadRequestException('Data de nascimento inválida');
  }
}

@Injectable()
export class LeadsService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
  ) {}

  // Criar novo lead
  async create(
    userId: string,
    userName: string,
    userEmail: string,
    data: CreateLeadData,
  ) {
    const { dataNascimento, ...resto } = data;
    const lead = await this.prisma.lead.create({
      data: {
        ...resto,
        ...(dataNascimento !== undefined
          ? { dataNascimento: converterDataNascimento(dataNascimento) }
          : {}),
        userId,
        status: 'NOVO',
      },
    });

    // Enviar email de boas-vindas (async, não bloqueia)
    if (lead.email) {
      this.emailService
        .enviarBoasVindas(lead.email, lead.nome, undefined, userName, userEmail)
        .catch((err) => {
          console.error('Falha ao enviar email de boas-vindas:', err);
        });
    }

    return lead;
  }

  // Buscar todos os leads (Admin vê todos, usuário vê apenas os seus)
  async findAll(userId: string, userRole: string) {
    const isAdmin = userRole === 'ADMIN';

    return this.prisma.lead.findMany({
      where: isAdmin ? {} : { userId },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        formulario: {
          select: {
            id: true,
            status: true,
            progresso: true,
            updatedAt: true,
            completedAt: true,
            createdAt: true,
          },
        },
        // Incluir dados do usuário responsável (para Admin ver quem é o dono)
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async findPage(
    userId: string,
    userRole: string,
    options: {
      page: number;
      pageSize: number;
      search?: string;
      status?: string;
    },
  ) {
    const page = Math.max(1, options.page);
    const pageSize = Math.min(100, Math.max(1, options.pageSize));
    const search = options.search?.trim();
    const where: any = {
      ...(userRole === 'ADMIN' ? {} : { userId }),
      ...(options.status && options.status !== 'TODOS'
        ? { status: options.status }
        : {}),
      ...(search
        ? {
            OR: [
              { nome: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { telefone: { contains: search } },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.lead.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          nome: true,
          email: true,
          telefone: true,
          empresa: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          user: { select: { id: true, name: true, email: true } },
        },
      }),
      this.prisma.lead.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOptions(userId: string, userRole: string) {
    return this.prisma.lead.findMany({
      where: userRole === 'ADMIN' ? {} : { userId },
      orderBy: { nome: 'asc' },
      select: { id: true, nome: true, email: true },
    });
  }

  // Buscar lead por ID (Admin pode ver qualquer lead)
  async findOne(id: string, userId: string, userRole: string) {
    const isAdmin = userRole === 'ADMIN';

    const lead = await this.prisma.lead.findFirst({
      where: isAdmin ? { id } : { id, userId },
      include: {
        formulario: {
          select: {
            id: true,
            status: true,
            progresso: true,
            updatedAt: true,
            completedAt: true,
            createdAt: true,
          },
        },
        responses: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!lead) {
      throw new NotFoundException('Lead não encontrado');
    }

    return lead;
  }

  // Atualizar status do lead (Admin pode atualizar qualquer lead)
  async updateStatus(
    id: string,
    userId: string,
    userRole: string,
    status: string,
  ) {
    const isAdmin = userRole === 'ADMIN';

    // Verificar se o lead existe e se o usuário tem permissão
    const lead = await this.prisma.lead.findFirst({
      where: isAdmin ? { id } : { id, userId },
    });

    if (!lead) {
      throw new NotFoundException('Lead não encontrado');
    }

    return this.prisma.lead.update({
      where: { id },
      data: {
        status: status as any,
      },
    });
  }

  // Atualizar lead (Admin pode atualizar qualquer lead)
  async update(
    id: string,
    userId: string,
    userRole: string,
    data: UpdateLeadData,
  ) {
    const isAdmin = userRole === 'ADMIN';

    // Verificar se o lead existe e se o usuário tem permissão
    const lead = await this.prisma.lead.findFirst({
      where: isAdmin ? { id } : { id, userId },
    });

    if (!lead) {
      throw new NotFoundException('Lead não encontrado');
    }

    const { dataNascimento, ...resto } = data;
    const nascimento = converterDataNascimento(dataNascimento);

    return this.prisma.lead.update({
      where: { id },
      data: {
        ...resto,
        ...(nascimento !== undefined ? { dataNascimento: nascimento } : {}),
        ...(data.feedback !== undefined
          ? { feedbackUpdatedAt: new Date() }
          : {}),
      },
    });
  }

  // Deletar lead (Admin pode deletar qualquer lead)
  async remove(id: string, userId: string, userRole: string) {
    const isAdmin = userRole === 'ADMIN';

    // Verificar se o lead existe e se o usuário tem permissão
    const lead = await this.prisma.lead.findFirst({
      where: isAdmin ? { id } : { id, userId },
    });

    if (!lead) {
      throw new NotFoundException('Lead não encontrado');
    }

    return this.prisma.lead.delete({
      where: { id },
    });
  }
}
