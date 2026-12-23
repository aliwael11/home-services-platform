import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
} from 'class-validator';
import { SAUDI_MOBILE_PATTERN, toE164 } from '../../common/phone';
import { ServiceCategory } from '../../generated/prisma/enums';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const PHONE_MESSAGE =
  'phone must be a Saudi mobile number (05XXXXXXXX or +9665XXXXXXXX)';

/** Empty → null, a valid number → E.164. Anything else is left for @Matches to refuse. */
const toPhone = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const phone = value.trim();
  if (phone === '') return null;
  return SAUDI_MOBILE_PATTERN.test(phone) ? toE164(phone) : phone;
};

/** Query strings are text: `?active=true` → true. Anything else is left for @IsBoolean to refuse. */
const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;

/** OpenAPI `TeamInput` with name, category and city required (POST /admin/teams). */
export class CreateTeamDto {
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  name!: string;

  @IsIn(Object.values(ServiceCategory))
  category!: ServiceCategory;

  @IsUUID()
  cityId!: string;

  /** Work number customers can call (US-29). `null` or empty: none. Stored as E.164. */
  @IsOptional()
  @Transform(toPhone)
  @Matches(SAUDI_MOBILE_PATTERN, { message: PHONE_MESSAGE })
  phone?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

/** OpenAPI `TeamInput`, every field optional, at least one (PATCH /admin/teams/{id}). */
export class UpdateTeamDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  name?: string;

  @IsOptional()
  @IsIn(Object.values(ServiceCategory))
  category?: ServiceCategory;

  @IsOptional()
  @IsUUID()
  cityId?: string;

  /** Work number customers can call (US-29). `null` or empty: none. Stored as E.164. */
  @IsOptional()
  @Transform(toPhone)
  @Matches(SAUDI_MOBILE_PATTERN, { message: PHONE_MESSAGE })
  phone?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

/** GET /admin/teams filters; they combine with AND. */
export class TeamsQuery {
  @IsOptional()
  @IsIn(Object.values(ServiceCategory))
  category?: ServiceCategory;

  @IsOptional()
  @IsUUID()
  cityId?: string;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  active?: boolean;
}
