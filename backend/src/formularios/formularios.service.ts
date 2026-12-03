import {
  ConflictException,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { dataNascimentoDoFormulario } from '../crm/datas';
import { CreateFormularioDto } from './dto/create-formulario.dto';
import {
  UpdateFormularioDto,
  FormularioStatus,
} from './dto/update-formulario.dto';

@Injectable()
export class FormulariosService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
  ) {}

  // Criar novo formulário (rascunho)
  async create(userId: string, userRole: string, dto: CreateFormularioDto) {
    if (dto.leadId) {
      const lead = await this.prisma.lead.findFirst({
        where:
          userRole === 'ADMIN'
            ? { id: dto.leadId }
            : { id: dto.leadId, userId },
        include: { formulario: { include: { lead: true } } },
      });

      if (!lead) {
        throw new NotFoundException('Cliente não encontrado');
      }

      // Repetir o clique em "Criar Formulário" sempre retoma o mesmo registro.
      if (lead.formulario) {
        return lead.formulario;
      }
    }

    const initialData = {
      objetivosSelecionados: dto.objetivosSelecionados || [],
      respostas: dto.respostas || {},
      stepAtual: dto.stepAtual || 0,
      progresso: dto.progresso || 0,
      clienteNome: dto.clienteNome,
      clienteEmail: dto.clienteEmail,
      clienteTelefone: dto.clienteTelefone,
    };
    const contentHash = this.hashPayload(initialData);

    try {
      return await this.prisma.formulario.create({
        data: {
          userId,
          leadId: dto.leadId,
          ...initialData,
          contentHash,
          lastSavedAt: new Date(),
          status: 'RASCUNHO',
        },
        include: { lead: true },
      });
    } catch (error) {
      // A restrição unique de leadId fecha a pequena janela de dois cliques simultâneos.
      if (dto.leadId) {
        const existing = await this.prisma.formulario.findUnique({
          where: { leadId: dto.leadId },
          include: { lead: true },
        });
        if (existing) return existing;
      }
      throw error;
    }
  }

  // Listar formulários do usuário
  async findAllByUser(userId: string, status?: FormularioStatus) {
    return this.prisma.formulario.findMany({
      where: {
        userId,
        ...(status && { status }),
      },
      orderBy: {
        updatedAt: 'desc',
      },
      include: {
        lead: {
          select: {
            id: true,
            nome: true,
          },
        },
      },
    });
  }

  // Buscar formulário por ID
  async findOne(id: string, userId: string, userRole?: string) {
    const formulario = await this.prisma.formulario.findUnique({
      where: { id },
      include: {
        lead: true,
      },
    });

    if (!formulario) {
      throw new NotFoundException('Formulário não encontrado');
    }

    if (formulario.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException(
        'Você não tem permissão para acessar este formulário',
      );
    }

    return formulario;
  }

  // Atualizar formulário (auto-save)
  async update(
    id: string,
    userId: string,
    userRole: string,
    dto: UpdateFormularioDto,
    meta?: { source?: string; userAgent?: string; ipAddress?: string },
  ) {
    const existing = await this.findOne(id, userId, userRole);
    const { expectedVersion, clientSaveId, ...formData } = dto;
    // O DTO de auto-save não aceita leadId. O vínculo com cliente é decidido
    // exclusivamente no servidor.
    const shouldTryAutoLink =
      !existing.leadId &&
      typeof (formData.clienteEmail || existing.clienteEmail) === 'string' &&
      Boolean((formData.clienteEmail || existing.clienteEmail)?.trim());

    if (clientSaveId && existing.lastClientSaveId === clientSaveId) {
      return shouldTryAutoLink ? this.tryAutoLinkByEmail(existing) : existing;
    }

    const canonicalPayload = this.snapshotPayload({ ...existing, ...formData });
    const contentHash = this.hashPayload(canonicalPayload);

    // Duas abas podem chegar com a mesma versão. Conteúdo igual é seguro e idempotente;
    // conteúdo diferente exige que a interface ofereça recuperação ao usuário.
    if (expectedVersion !== undefined && expectedVersion !== existing.version) {
      if (contentHash === existing.contentHash) return existing;
      throw new ConflictException({
        message: 'Este formulário foi alterado em outra aba ou dispositivo.',
        code: 'FORMULARIO_VERSION_CONFLICT',
        currentVersion: existing.version,
        updatedAt: existing.updatedAt,
      });
    }

    if (
      contentHash === existing.contentHash &&
      dto.status !== FormularioStatus.COMPLETO
    ) {
      return shouldTryAutoLink ? this.tryAutoLinkByEmail(existing) : existing;
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedRows = await tx.formulario.updateMany({
        where: {
          id,
          ...(expectedVersion !== undefined
            ? { version: expectedVersion }
            : {}),
        },
        data: {
          ...formData,
          ...(dto.status === FormularioStatus.COMPLETO
            ? { completedAt: new Date() }
            : {}),
          version: { increment: 1 },
          lastClientSaveId: clientSaveId,
          contentHash,
          lastSavedAt: new Date(),
        },
      });

      if (updatedRows.count !== 1) {
        const current = await tx.formulario.findUnique({ where: { id } });
        throw new ConflictException({
          message: 'Este formulário foi alterado em outra aba ou dispositivo.',
          code: 'FORMULARIO_VERSION_CONFLICT',
          currentVersion: current?.version,
          updatedAt: current?.updatedAt,
        });
      }

      const updated = await tx.formulario.findUniqueOrThrow({
        where: { id },
        include: { lead: true },
      });

      const source = meta?.source || 'auto-save';
      const lastSnapshot = await tx.formularioSnapshot.findFirst({
        where: { formularioId: id },
        orderBy: { createdAt: 'desc' },
      });
      const isCheckpoint = [
        'manual',
        'step',
        'recovery',
        'beacon',
        'complete',
      ].includes(source);
      const checkpointExpired =
        !lastSnapshot ||
        Date.now() - lastSnapshot.createdAt.getTime() >= 5 * 60 * 1000;

      if (isCheckpoint || checkpointExpired) {
        await tx.formularioSnapshot.create({
          data: {
            formularioId: updated.id,
            userId: updated.userId,
            payload: this.snapshotPayload(updated) as any,
            stepAtual: updated.stepAtual,
            progresso: updated.progresso,
            source,
            version: updated.version,
            contentHash,
            clienteNome: updated.clienteNome,
            clienteEmail: updated.clienteEmail,
            userAgent: meta?.userAgent,
            ipAddress: meta?.ipAddress,
          },
        });

        const expired = await tx.formularioSnapshot.findMany({
          where: { formularioId: id },
          orderBy: { createdAt: 'desc' },
          select: { id: true },
          skip: 120,
        });
        if (expired.length) {
          await tx.formularioSnapshot.deleteMany({
            where: { id: { in: expired.map((snapshot) => snapshot.id) } },
          });
        }
      }

      return updated;
    });

    return shouldTryAutoLink ? this.tryAutoLinkByEmail(updated) : updated;
  }

  /**
   * Formulários iniciados pela página geral não recebem leadId na criação.
   * Quando o e-mail digitado corresponde a exatamente um cliente do mesmo
   * responsável, vinculamos os registros sem depender de nome/acentuação.
   * Uma falha ou ambiguidade aqui nunca pode impedir o salvamento do formulário.
   */
  private async tryAutoLinkByEmail(formulario: {
    id: string;
    userId: string;
    leadId: string | null;
    clienteEmail: string | null;
  }) {
    const email = formulario.clienteEmail?.trim();
    if (!email || formulario.leadId) return formulario;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const candidates = await tx.lead.findMany({
          where: {
            userId: formulario.userId,
            email: { equals: email, mode: 'insensitive' },
          },
          take: 2,
          select: {
            id: true,
            formulario: { select: { id: true } },
          },
        });

        if (candidates.length !== 1) {
          if (candidates.length > 1) {
            console.warn(
              JSON.stringify({
                level: 'warn',
                message: 'Vinculo automatico ignorado por email duplicado',
                formularioId: formulario.id,
                candidateCount: candidates.length,
              }),
            );
          }
          return formulario;
        }

        const candidate = candidates[0];
        if (candidate.formulario && candidate.formulario.id !== formulario.id) {
          return formulario;
        }

        const linked = await tx.formulario.update({
          where: { id: formulario.id },
          data: { leadId: candidate.id },
          include: { lead: true },
        });

        console.log(
          JSON.stringify({
            level: 'info',
            message: 'Formulario associado automaticamente ao cliente',
            formularioId: formulario.id,
            leadId: candidate.id,
            match: 'email',
          }),
        );
        return linked;
      });
    } catch (error) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          message: 'Falha nao bloqueante ao associar formulario ao cliente',
          formularioId: formulario.id,
          prismaCode:
            typeof error === 'object' && error !== null && 'code' in error
              ? String((error as { code?: unknown }).code || '')
              : undefined,
        }),
      );
      return formulario;
    }
  }

  private snapshotPayload(formulario: any) {
    return {
      objetivosSelecionados: formulario.objetivosSelecionados,
      respostas: formulario.respostas,
      clienteNome: formulario.clienteNome,
      clienteEmail: formulario.clienteEmail,
      clienteTelefone: formulario.clienteTelefone,
      stepAtual: formulario.stepAtual || 0,
      progresso: formulario.progresso || 0,
      status: formulario.status || 'RASCUNHO',
    };
  }

  private hashPayload(payload: unknown) {
    const normalize = (value: any): any => {
      if (Array.isArray(value)) return value.map(normalize);
      if (value && typeof value === 'object') {
        return Object.keys(value)
          .sort()
          .reduce(
            (result, key) => {
              if (value[key] !== undefined) result[key] = normalize(value[key]);
              return result;
            },
            {} as Record<string, unknown>,
          );
      }
      return value;
    };
    return createHash('sha256')
      .update(JSON.stringify(normalize(payload)))
      .digest('hex');
  }

  /**
   * Lista snapshots de um formulário (apenas o dono pode ver)
   */
  async getSnapshots(formularioId: string, userId: string) {
    // Verificar permissão
    await this.findOne(formularioId, userId);

    return this.prisma.formularioSnapshot.findMany({
      where: { formularioId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        createdAt: true,
        stepAtual: true,
        progresso: true,
        source: true,
        clienteNome: true,
        clienteEmail: true,
      },
    });
  }

  /**
   * Recupera um snapshot específico (apenas o dono pode ver o payload completo)
   */
  async getSnapshot(snapshotId: string, userId: string) {
    const snapshot = await this.prisma.formularioSnapshot.findUnique({
      where: { id: snapshotId },
    });

    if (!snapshot) {
      throw new NotFoundException('Snapshot não encontrado');
    }

    if (snapshot.userId !== userId) {
      throw new ForbiddenException('Sem permissão para acessar este snapshot');
    }

    return snapshot;
  }

  /**
   * Restaura um formulário a partir de um snapshot
   */
  async restoreSnapshot(snapshotId: string, userId: string) {
    const snapshot = await this.getSnapshot(snapshotId, userId);
    const payload = snapshot.payload as any;
    const contentHash = this.hashPayload(payload);

    return this.prisma.$transaction(async (tx) => {
      const restored = await tx.formulario.update({
        where: { id: snapshot.formularioId },
        data: {
          objetivosSelecionados: payload.objetivosSelecionados,
          respostas: payload.respostas,
          clienteNome: payload.clienteNome,
          clienteEmail: payload.clienteEmail,
          clienteTelefone: payload.clienteTelefone,
          stepAtual: payload.stepAtual || 0,
          progresso: payload.progresso || 0,
          status: payload.status || 'RASCUNHO',
          version: { increment: 1 },
          contentHash,
          lastSavedAt: new Date(),
        },
      });
      await tx.formularioSnapshot.create({
        data: {
          formularioId: restored.id,
          userId,
          payload: this.snapshotPayload(restored) as any,
          stepAtual: restored.stepAtual,
          progresso: restored.progresso,
          source: 'restore',
          version: restored.version,
          contentHash,
          clienteNome: restored.clienteNome,
          clienteEmail: restored.clienteEmail,
        },
      });
      return restored;
    });
  }

  // Excluir formulário
  async remove(id: string, userId: string) {
    // Verificar se existe e pertence ao usuário
    await this.findOne(id, userId);

    return this.prisma.formulario.delete({
      where: { id },
    });
  }

  // Completar formulário e criar/atualizar lead
  async complete(
    id: string,
    userId: string,
    dadosContrato?: {
      cpf?: string;
      rg?: string;
      endereco?: string;
      bairro?: string;
      cep?: string;
      cidade?: string;
      estado?: string;
      estadoCivil?: string;
      profissao?: string;
      valorContrato?: number;
      formaPagamento?: string;
      scoreFinal?: number;
      pilarPontuacoes?: Record<string, unknown>;
    },
  ) {
    return this.prisma.withTransientRetry(
      () => this.completeOnce(id, userId, dadosContrato),
      'formularios.complete',
    );
  }

  private async completeOnce(
    id: string,
    userId: string,
    dadosContrato?: {
      cpf?: string;
      rg?: string;
      endereco?: string;
      bairro?: string;
      cep?: string;
      cidade?: string;
      estado?: string;
      estadoCivil?: string;
      profissao?: string;
      valorContrato?: number;
      formaPagamento?: string;
      scoreFinal?: number;
      pilarPontuacoes?: Record<string, unknown>;
    },
  ) {
    const formulario = await this.findOne(id, userId);

    if (!formulario.clienteNome || !formulario.clienteEmail) {
      throw new ForbiddenException(
        'Preencha os dados do cliente para finalizar',
      );
    }

    // Score arredondado em 2 casas (compativel com Float? do Prisma)
    const scoreFinalNormalizado =
      typeof dadosContrato?.scoreFinal === 'number'
        ? Math.round(dadosContrato.scoreFinal * 100) / 100
        : undefined;
    const completedAt = new Date();
    const result = await this.prisma.$transaction(async (tx) => {
      const leadData = {
        nome: formulario.clienteNome!,
        email: formulario.clienteEmail!,
        telefone: formulario.clienteTelefone,
        // Data de nascimento do formulário (base do e-mail de aniversário): só
        // preenche quando o lead ainda não tem, para não sobrescrever correção
        // feita na edição do cliente.
        dataNascimento: formulario.lead?.dataNascimento
          ? undefined
          : (dataNascimentoDoFormulario(formulario.respostas) ?? undefined),
        cpf: dadosContrato?.cpf,
        rg: dadosContrato?.rg,
        endereco: dadosContrato?.endereco,
        bairro: dadosContrato?.bairro,
        cep: dadosContrato?.cep,
        cidade: dadosContrato?.cidade,
        estado: dadosContrato?.estado,
        estadoCivil: dadosContrato?.estadoCivil,
        profissao: dadosContrato?.profissao,
        valorContrato: dadosContrato?.valorContrato,
        formaPagamento: dadosContrato?.formaPagamento,
        statusContrato: dadosContrato ? 'enviado' : 'pendente',
        contratoEnviadoEm: dadosContrato ? completedAt : undefined,
        status: dadosContrato
          ? ('PROPOSTA_ENVIADA' as const)
          : ('FORMULARIO_PREENCHIDO' as const),
        scoreFinal: scoreFinalNormalizado,
        pilarPontuacoes: dadosContrato?.pilarPontuacoes
          ? (dadosContrato.pilarPontuacoes as any)
          : undefined,
        resultadoJson: {
          ...((formulario.lead?.resultadoJson as Record<string, unknown>) ||
            {}),
          objetivos: formulario.objetivosSelecionados,
          respostas: formulario.respostas,
        },
      };

      const lead = formulario.leadId
        ? await tx.lead.update({
            where: { id: formulario.leadId },
            data: leadData,
          })
        : await tx.lead.create({ data: { userId, ...leadData } });

      const completedState = {
        ...formulario,
        status: 'COMPLETO',
        progresso: 100,
      };
      const contentHash = this.hashPayload(
        this.snapshotPayload(completedState),
      );
      const formularioAtualizado = await tx.formulario.update({
        where: { id },
        data: {
          status: 'COMPLETO',
          completedAt,
          leadId: lead.id,
          progresso: 100,
          version: { increment: 1 },
          contentHash,
          lastSavedAt: completedAt,
        },
        include: { lead: true },
      });

      await tx.formularioSnapshot.create({
        data: {
          formularioId: id,
          userId,
          payload: this.snapshotPayload(formularioAtualizado) as any,
          stepAtual: formularioAtualizado.stepAtual,
          progresso: 100,
          source: 'complete',
          version: formularioAtualizado.version,
          contentHash,
          clienteNome: formularioAtualizado.clienteNome,
          clienteEmail: formularioAtualizado.clienteEmail,
        },
      });

      return { lead, formularioAtualizado };
    });
    const { lead, formularioAtualizado } = result;

    // Enviar email de formulário preenchido
    if (lead.email) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true },
      });
      this.emailService
        .enviarFormularioPreenchido(
          lead.email,
          lead.nome,
          user?.name || 'TRF Solutions',
        )
        .catch((err) => {
          console.error('Falha ao enviar email de formulário preenchido:', err);
        });
    }

    return formularioAtualizado;
  }

  // Estatísticas
  async getStats(userId: string) {
    const [total, rascunhos, completos, abandonados] = await Promise.all([
      this.prisma.formulario.count({ where: { userId } }),
      this.prisma.formulario.count({ where: { userId, status: 'RASCUNHO' } }),
      this.prisma.formulario.count({ where: { userId, status: 'COMPLETO' } }),
      this.prisma.formulario.count({ where: { userId, status: 'ABANDONADO' } }),
    ]);

    return {
      total,
      rascunhos,
      completos,
      abandonados,
    };
  }
}
