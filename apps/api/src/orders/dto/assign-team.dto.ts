import { IsInt, IsUUID, Min } from 'class-validator';

/** POST /admin/orders/{id}/assign (US-14). */
export class AssignTeamDto {
  @IsUUID()
  teamId!: string;

  /** The order's `version` from the last read (D8). */
  @IsInt()
  @Min(0)
  version!: number;
}
