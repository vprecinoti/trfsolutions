import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { FormulariosModule } from './formularios/formularios.module';
import { LeadsModule } from './leads/leads.module';
import { AdminModule } from './admin/admin.module';
import { ZapsignModule } from './zapsign/zapsign.module';
import { ReunioesModule } from './reunioes/reunioes.module';
import { EmailModule } from './email/email.module';
import { ErrorLogsModule } from './error-logs/error-logs.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PublicLeadsModule } from './public-leads/public-leads.module';
import { CrmModule } from './crm/crm.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 300 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    FormulariosModule,
    LeadsModule,
    AdminModule,
    ZapsignModule,
    ReunioesModule,
    EmailModule,
    ErrorLogsModule,
    PublicLeadsModule,
    CrmModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Guard global de JWT - todas as rotas são protegidas por padrão
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // Guard global de roles
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
