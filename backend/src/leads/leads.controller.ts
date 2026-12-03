import {
  Controller,
  Get,
  Post,
  Param,
  Delete,
  Put,
  Body,
  UseGuards,
  Query,
} from '@nestjs/common';
import { LeadsService } from './leads.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { CurrentUserData } from '../auth/decorators/current-user.decorator';

interface CreateLeadDto {
  nome: string;
  email: string;
  telefone?: string;
  empresa?: string;
  cpf?: string;
  genero?: string;
  conjuge?: string;
  dataNascimento?: string | null;
}

interface UpdateLeadDto {
  feedback?: string;
  nome?: string;
  email?: string;
  telefone?: string;
  empresa?: string;
  cpf?: string;
  genero?: string;
  conjuge?: string;
  dataNascimento?: string | null;
}

@Controller('leads')
@UseGuards(JwtAuthGuard)
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  // GET /leads - Listar todos os leads (Admin vê todos, usuário vê apenas os seus)
  @Get()
  findAll(
    @CurrentUser() user: CurrentUserData,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    if (page || pageSize || search || status) {
      return this.leadsService.findPage(user.id, user.role, {
        page: Number(page) || 1,
        pageSize: Number(pageSize) || 20,
        search,
        status,
      });
    }
    return this.leadsService.findAll(user.id, user.role);
  }

  @Get('options')
  findOptions(@CurrentUser() user: CurrentUserData) {
    return this.leadsService.findOptions(user.id, user.role);
  }

  // POST /leads - Criar novo lead
  @Post()
  create(
    @CurrentUser() user: CurrentUserData,
    @Body() createLeadDto: CreateLeadDto,
  ) {
    return this.leadsService.create(
      user.id,
      user.name,
      user.email,
      createLeadDto,
    );
  }

  // GET /leads/:id - Buscar lead por ID
  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.leadsService.findOne(id, user.id, user.role);
  }

  // PUT /leads/:id/status - Atualizar status do lead
  @Put(':id/status')
  updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
    @Body('status') status: string,
  ) {
    return this.leadsService.updateStatus(id, user.id, user.role, status);
  }

  // PUT /leads/:id - Atualizar lead
  @Put(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
    @Body() updateLeadDto: UpdateLeadDto,
  ) {
    return this.leadsService.update(id, user.id, user.role, updateLeadDto);
  }

  // DELETE /leads/:id - Deletar lead
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.leadsService.remove(id, user.id, user.role);
  }
}
