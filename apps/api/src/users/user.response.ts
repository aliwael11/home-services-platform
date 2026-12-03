import type { User } from '../generated/prisma/client';

/** Public shape of a user (OpenAPI `User`). Never includes hashes or lock counters. */
export interface UserResponse {
  id: string;
  role: User['role'];
  phone: string | null;
  email: string | null;
  fullName: string | null;
  preferredLocale: User['preferredLocale'];
  createdAt: string;
}

export function toUserResponse(user: User): UserResponse {
  return {
    id: user.id,
    role: user.role,
    phone: user.phone,
    email: user.email,
    fullName: user.fullName,
    preferredLocale: user.preferredLocale,
    createdAt: user.createdAt.toISOString(),
  };
}
