import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

/** Statuses an admin sets through this route. CONFIRMED comes only from assigning a team (US-14). */
export const ADMIN_TARGET_STATUSES = [
  'ON_THE_WAY',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
] as const;
export type AdminTargetStatus = (typeof ADMIN_TARGET_STATUSES)[number];

/** POST /admin/orders/{id}/status (US-15). */
export class ChangeStatusDto {
  @IsIn(ADMIN_TARGET_STATUSES)
  status!: AdminTargetStatus;

  /** Required to cancel (BR-05); blank means none. */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsString()
  @MaxLength(500)
  reason?: string;

  /** The order's `version` from the last read (D8). */
  @IsInt()
  @Min(0)
  version!: number;
}
