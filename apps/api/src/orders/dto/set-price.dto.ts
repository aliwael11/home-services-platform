import { IsInt, Max, Min } from 'class-validator';

/** Highest final price accepted: 100,000 SAR, far above any home service. */
export const MAX_PRICE_HALALAS = 10_000_000;

/** PATCH /admin/orders/{id}/price (US-15, BR-07). */
export class SetPriceDto {
  /** Halalas, VAT included (BR-08). */
  @IsInt()
  @Min(0)
  @Max(MAX_PRICE_HALALAS)
  amount!: number;

  /** The order's `version` from the last read (D8). */
  @IsInt()
  @Min(0)
  version!: number;
}
