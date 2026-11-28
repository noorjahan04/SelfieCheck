import { hasPermission, type Permission } from '@selfiecheck/shared';
import { useAppSelector } from '../../store/hooks';

export function usePermission(permission: Permission): boolean {
  return useAppSelector((state) => hasPermission(state.auth.user?.roles ?? [], permission));
}
