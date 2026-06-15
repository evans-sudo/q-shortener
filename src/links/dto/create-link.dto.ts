import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUrl, IsOptional, IsDateString } from 'class-validator';

export class CreateLinkDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUrl()
  targetUrl: string;

  @ApiProperty()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
