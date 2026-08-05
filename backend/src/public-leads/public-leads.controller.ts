import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator';
import { CreatePublicLeadDto } from './dto/create-public-lead.dto';
import { PublicLeadsService } from './public-leads.service';

@Controller('public/leads')
export class PublicLeadsController {
  constructor(private readonly publicLeadsService: PublicLeadsService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000 } })
  @Post('financial-planning')
  create(@Body() dto: CreatePublicLeadDto) {
    return this.publicLeadsService.create(dto);
  }
}
