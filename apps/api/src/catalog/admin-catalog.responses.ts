import {
  ServiceResponse,
  ServiceWithOptions,
  toServiceResponse,
} from './catalog.responses';

/** OpenAPI `AdminService`: the public shape plus what only the dashboard needs. */
export interface AdminServiceResponse extends ServiceResponse {
  isVisible: boolean;
  sortOrder: number;
  orderCount: number;
}

export function toAdminServiceResponse(
  s: ServiceWithOptions,
  orderCount: number,
): AdminServiceResponse {
  return {
    ...toServiceResponse(s),
    isVisible: s.isVisible,
    sortOrder: s.sortOrder,
    orderCount,
  };
}
