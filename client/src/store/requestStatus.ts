import type { UnknownAction } from '@reduxjs/toolkit';
import type { ApiError } from '../api/http';

export type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export function isUnauthorizedRejection(action: UnknownAction): boolean {
  const payload = (action as { payload?: Partial<ApiError> }).payload;
  return action.type.endsWith('/rejected') && payload?.status === 401;
}
