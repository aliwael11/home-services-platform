import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { PageQuery } from '../../common/pagination/page.query';
import { OrderStatus, ServiceCategory } from '../../generated/prisma/enums';

export const ADMIN_ORDER_SORTS = [
  'createdAt',
  '-createdAt',
  'scheduledDate',
  '-scheduledDate',
] as const;
export type AdminOrderSort = (typeof ADMIN_ORDER_SORTS)[number];

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const blankToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value;

/** GET /admin/orders (US-13). Every filter is optional and they combine with AND. */
export class AdminOrdersQuery extends PageQuery {
  @IsOptional()
  @IsIn(Object.values(OrderStatus))
  status?: OrderStatus;

  @IsOptional()
  @IsIn(Object.values(ServiceCategory))
  category?: ServiceCategory;

  @IsOptional()
  @IsUUID()
  cityId?: string;

  /** Orders assigned to this team (US-14). */
  @IsOptional()
  @IsUUID()
  teamId?: string;

  /** Service date range, inclusive, `YYYY-MM-DD`. */
  @IsOptional()
  @Matches(DATE, { message: 'dateFrom must be YYYY-MM-DD' })
  dateFrom?: string;

  @IsOptional()
  @Matches(DATE, { message: 'dateTo must be YYYY-MM-DD' })
  dateTo?: string;

  /** Order number (TM-1041) or customer phone. */
  @IsOptional()
  @Transform(blankToUndefined)
  @IsString()
  @MaxLength(50)
  q?: string;

  @IsOptional()
  @IsIn(ADMIN_ORDER_SORTS)
  sort: AdminOrderSort = '-createdAt';
}
