import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  Headers,
} from '@nestjs/common';
import { ZapsignService } from './zapsign.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { CurrentUserData } from '../auth/decorators/current-user.decorator';

@Controller('zapsign')
export class ZapsignController {
  constructor(private readonly zapsignService: ZapsignService) {}

  /**
   * POST /zapsign/send - Envia documento para assinatura
   * Requer autenticação
   */
  @Post('send')
  @UseGuards(JwtAuthGuard)
  async sendDocument(
    @CurrentUser() user: CurrentUserData,
    @Body()
    dto: {
      leadId: string;
      signerName: string;
      signerEmail: string;
      signerPhone?: string;
      pdfBase64: string;
      documentName?: string;
    },
  ) {
    const result = await this.zapsignService.createDocument(
      dto,
      user.id,
      user.role,
    );

    return {
      success: true,
      message: 'Documento enviado para assinatura com sucesso',
      data: {
        documentId: result.open_id,
        status: result.status,
        signerEmail: result.signers[0]?.email,
        signUrl: result.signers[0]?.sign_url,
      },
    };
  }

  /**
   * GET /zapsign/status/:token - Busca status do documento
   * Requer autenticação
   */
  @Get('status/:token')
  @UseGuards(JwtAuthGuard)
  async getStatus(
    @CurrentUser() user: CurrentUserData,
    @Param('token') token: string,
  ) {
    const result = await this.zapsignService.getAuthorizedDocumentStatus(
      token,
      user.id,
      user.role,
    );

    return {
      success: true,
      data: result,
    };
  }

  /**
   * POST /zapsign/webhook - Recebe webhooks do ZapSign
   * Público (ZapSign precisa acessar sem autenticação)
   */
  @Post('webhook')
  @Public()
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Headers('authorization') authorization: string | undefined,
    @Body() payload: unknown,
  ) {
    this.zapsignService.assertWebhookAuthorization(authorization);
    await this.zapsignService.handleWebhook(payload);

    return { received: true };
  }
}
