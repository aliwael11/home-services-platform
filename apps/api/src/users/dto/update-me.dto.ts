import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { Locale } from '../../generated/prisma/enums';

export class UpdateMeDto {
  /** Surrounding spaces are removed before validation. */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(2, 100)
  fullName?: string;

  @IsOptional()
  @IsIn(Object.values(Locale))
  preferredLocale?: Locale;
}
