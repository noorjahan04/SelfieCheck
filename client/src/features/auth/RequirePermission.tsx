import type { Permission } from '@selfiecheck/shared';
import type { ReactNode } from 'react';
import { NotAllowed } from '../../components/NotAllowed';
import { usePermission } from './usePermission';

export function RequirePermission({
  permission,
  children,
}: {
  permission: Permission;
  children: ReactNode;
}) {
  return usePermission(permission) ? children : <NotAllowed />;
}
