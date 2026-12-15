import { Transform } from 'class-transformer';
import { Equals, IsBoolean, IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export const PASSWORD_MIN_LENGTH = 10;

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class RegisterDto {
  @Transform(trim)
  @IsString()
  @MinLength(2, { message: 'Informe seu nome.' })
  @MaxLength(100, { message: 'Nome muito longo.' })
  name: string;

  @Transform(trim)
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  @MaxLength(254)
  email: string;

  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH, { message: `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.` })
  @MaxLength(200)
  password: string;

  @IsBoolean()
  @Equals(true, { message: 'É preciso aceitar os termos de uso e a política de privacidade.' })
  acceptTerms: boolean;
}

export class LoginDto {
  @Transform(trim)
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email: string;

  @IsString()
  @MinLength(1, { message: 'Informe a senha.' })
  @MaxLength(200)
  password: string;
}

export class EmailDto {
  @Transform(trim)
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email: string;
}

export class TokenDto {
  @IsString()
  @MinLength(20)
  @MaxLength(100)
  token: string;
}

export class ResetPasswordDto extends TokenDto {
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH, { message: `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.` })
  @MaxLength(200)
  password: string;
}

export class UpdateProfileDto {
  @Transform(trim)
  @IsString()
  @MinLength(2, { message: 'Informe seu nome.' })
  @MaxLength(100, { message: 'Nome muito longo.' })
  name: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1, { message: 'Informe a senha atual.' })
  @MaxLength(200)
  currentPassword: string;

  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH, { message: `A nova senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.` })
  @MaxLength(200)
  newPassword: string;
}

export class DeleteAccountDto {
  @IsString()
  @MinLength(1, { message: 'Confirme com sua senha.' })
  @MaxLength(200)
  password: string;
}

export interface MeResponseDto {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface MessageResponseDto {
  message: string;
}
