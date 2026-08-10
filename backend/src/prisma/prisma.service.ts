import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Carregar variáveis de ambiente
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly transientCodes = new Set([
    'P1001', // banco indisponivel
    'P1002', // conexao atingiu timeout
    'P1008', // operacao atingiu timeout
    'P1017', // servidor fechou uma conexao ociosa
    'P2024', // pool sem conexao disponivel
  ]);

  constructor() {
    super({
      datasources: {
        db: {
          url: process.env.DATABASE_URL,
        },
      },
    });
  }

  async onModuleInit() {
    await this.$connect();
    console.log('✅ Prisma conectado ao banco de dados');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /**
   * Reexecuta operacoes que falharam por uma interrupcao transitoria do Neon.
   * A funcao recebida deve ser idempotente ou protegida por transacao/constraints.
   */
  async withTransientRetry<T>(
    operation: () => Promise<T>,
    context: string,
    maxAttempts = 3,
  ): Promise<T> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code || '')
            : '';

        if (!this.transientCodes.has(code) || attempt === maxAttempts) {
          throw error;
        }

        console.warn(
          JSON.stringify({
            level: 'warn',
            message: 'Falha transitoria do banco; operacao sera repetida',
            context,
            prismaCode: code,
            attempt,
          }),
        );

        // A proxima consulta faz o Prisma/Neon substituir a conexao encerrada.
        await new Promise((resolve) =>
          setTimeout(resolve, 250 * Math.pow(2, attempt - 1)),
        );
      }
    }

    throw lastError;
  }
}
