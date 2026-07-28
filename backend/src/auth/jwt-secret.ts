import { ConfigService } from '@nestjs/config';

export function getJwtSecret(configService: ConfigService): string {
  const secret = configService.get<string>('JWT_SECRET');
  const isProduction = configService.get<string>('NODE_ENV') === 'production';

  if (!secret && isProduction) {
    throw new Error('JWT_SECRET é obrigatório em produção');
  }

  return secret || 'development-only-jwt-secret';
}
