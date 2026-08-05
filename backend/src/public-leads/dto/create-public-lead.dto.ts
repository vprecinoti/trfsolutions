import { Transform, Type } from 'class-transformer';
import {
  Equals,
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class PublicLeadUtmDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(trim)
  source?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(trim)
  medium?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(trim)
  campaign?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(trim)
  content?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(trim)
  term?: string;
}

export class CreatePublicLeadDto {
  @IsUUID()
  submissionId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(trim)
  name: string;

  @IsEmail()
  @MaxLength(160)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email: string;

  @IsString()
  @Matches(/^\d{10,11}$/)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replace(/\D/g, '') : value,
  )
  phone: string;

  @IsIn([
    'organizar',
    'investir',
    'proteger',
    'aposentadoria',
    'patrimonio',
    'outro',
  ])
  goal: string;

  @IsIn(['ate-5k', '5k-10k', '10k-20k', '20k-40k', 'acima-40k'])
  incomeRange: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(trim)
  city: string;

  @IsIn(['online', 'presencial', 'ambos'])
  servicePreference: string;

  @IsIn([
    'controle',
    'dividas',
    'investimentos',
    'planejamento',
    'protecao',
    'outro',
  ])
  challenge: string;

  @IsIn(['sim', 'nao'])
  previousPlanning: string;

  @IsIn(['imediata', 'semanas', 'mes', 'pesquisando'])
  urgency: string;

  @IsOptional()
  @IsString()
  @MaxLength(1200)
  @Transform(trim)
  message?: string;

  @IsBoolean()
  @Equals(true)
  consent: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  @Transform(trim)
  landingPage?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(trim)
  referrer?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => PublicLeadUtmDto)
  utm?: PublicLeadUtmDto;

  // Honeypot: deve permanecer vazio para visitantes reais.
  @IsOptional()
  @IsString()
  @MaxLength(0)
  website?: string;
}
