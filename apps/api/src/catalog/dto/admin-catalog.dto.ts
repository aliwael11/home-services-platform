import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ServiceCategory } from '../../generated/prisma/enums';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** Highest option price: 100,000 SAR, the same cap as an order's final price. */
export const MAX_PRICE_HALALAS = 10_000_000;
const MAX_SORT = 10_000;

/** A short name or label in both languages (DB columns are 100 characters). */
export class NameDto {
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  ar!: string;

  @Transform(trim)
  @IsString()
  @Length(2, 100)
  en!: string;
}

export class DescriptionDto {
  @Transform(trim)
  @IsString()
  @Length(1, 1000)
  ar!: string;

  @Transform(trim)
  @IsString()
  @Length(1, 1000)
  en!: string;
}

/** OpenAPI `ServiceOptionInput` for a new option: the price must be given, `null` = after inspection (BR-07). */
export class CreateOptionDto {
  @ValidateNested()
  @Type(() => NameDto)
  label!: NameDto;

  @ValidateIf((o: CreateOptionDto) => o.priceAmount !== null)
  @IsInt()
  @Min(0)
  @Max(MAX_PRICE_HALALAS)
  priceAmount!: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_SORT)
  sortOrder?: number;
}

/** PATCH an option: any field, at least one. A new price only affects new orders (BR-03). */
export class UpdateOptionDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => NameDto)
  label?: NameDto;

  @ValidateIf(
    (o: UpdateOptionDto) =>
      o.priceAmount !== null && o.priceAmount !== undefined,
  )
  @IsInt()
  @Min(0)
  @Max(MAX_PRICE_HALALAS)
  priceAmount?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_SORT)
  sortOrder?: number;
}

/** OpenAPI `ServiceInput` fields, every one optional (PATCH /admin/services/{id}). */
export class UpdateServiceDto {
  @IsOptional()
  @IsIn(Object.values(ServiceCategory))
  category?: ServiceCategory;

  /** Lower-case words joined by dashes; used in links (DB column is 60 characters). */
  @IsOptional()
  @Transform(trim)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  @MaxLength(60)
  slug?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => NameDto)
  name?: NameDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => DescriptionDto)
  description?: DescriptionDto;

  /** A Material Symbols name such as `water_drop`; `null` removes it. */
  @ValidateIf((o: UpdateServiceDto) => o.icon !== null && o.icon !== undefined)
  @Matches(/^[a-z0-9_]+$/)
  @MaxLength(40)
  icon?: string | null;

  /** US-18: hidden services vanish from the customer app at once (BR-06). */
  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_SORT)
  sortOrder?: number;
}

/** POST /admin/services: category, slug, names, descriptions and at least one option. */
export class CreateServiceDto {
  @IsIn(Object.values(ServiceCategory))
  category!: ServiceCategory;

  @Transform(trim)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  @MaxLength(60)
  slug!: string;

  @ValidateNested()
  @Type(() => NameDto)
  name!: NameDto;

  @ValidateNested()
  @Type(() => DescriptionDto)
  description!: DescriptionDto;

  @ValidateIf((o: CreateServiceDto) => o.icon !== null && o.icon !== undefined)
  @Matches(/^[a-z0-9_]+$/)
  @MaxLength(40)
  icon?: string | null;

  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_SORT)
  sortOrder?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateOptionDto)
  options!: CreateOptionDto[];
}
