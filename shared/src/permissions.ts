import type { Role } from './types';

export const PERMISSIONS = [
  'queue:review',
  'queue:approval',
  'submission:view',
  'submission:decide',
  'submission:confirm',
  'submission:history',
  'link:create',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  REVIEWER: [
    'queue:review',
    'submission:view',
    'submission:decide',
    'submission:history',
    'link:create',
  ],
  APPROVER: [
    'queue:approval',
    'submission:view',
    'submission:confirm',
    'submission:history',
    'link:create',
  ],
};

export function hasPermission(roles: readonly Role[], permission: Permission): boolean {
  return roles.some((role) => ROLE_PERMISSIONS[role].includes(permission));
}
