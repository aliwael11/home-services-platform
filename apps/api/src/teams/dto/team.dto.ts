import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import { ServiceCategory } from '../../generated/prisma/enums';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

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
