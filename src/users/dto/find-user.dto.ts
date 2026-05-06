import { IsBoolean, IsEmail, IsOptional, IsString, Min } from 'class-validator';

export class FindUsersDto {
  @IsString()
  @IsOptional()
  firstName: string;

  @IsString()
  @IsOptional()
  lastName: string;

  @IsEmail()
  @IsOptional()
  email: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @Min(1)
  page: number = 1;

  @Min(1)
  limit?: number = 10;

  @IsString()
  sort?: string = 'id';

  @IsString()
  order?: 'DESC' | 'ASC' = 'ASC';
}
