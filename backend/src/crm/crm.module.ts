import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../prisma/prisma.module';
import { CrmResendClient } from './crm-resend.client';
import { OptoutController } from './optout.controller';
import { OptoutService } from './optout.service';
import { CrmSyncService } from './crm-sync.service';

@Module({
  imports: [PrismaModule, JwtModule.register({})],
  controllers: [OptoutController],
  providers: [CrmResendClient, OptoutService, CrmSyncService],
  exports: [OptoutService, CrmResendClient, CrmSyncService],
})
export class CrmModule {}
