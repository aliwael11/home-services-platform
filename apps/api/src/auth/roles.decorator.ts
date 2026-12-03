import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '../generated/prisma/enums';

export const ROLES_KEY = 'roles';

/** Restricts a route or controller to these roles (NFR-SEC-04). */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
