import { createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

export interface ApiError {
  status: number | null;
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
  details?: unknown;
}

export const http = axios.create({ baseURL: '/api', withCredentials: true, timeout: 20000 });

const NETWORK_ERROR: ApiError = {
  status: null,
  code: 'NETWORK',
  message: "We couldn't reach the server. Check your connection and try again.",
};

const UNEXPECTED_ERROR: ApiError = {
  status: null,
  code: 'UNEXPECTED',
  message: 'Something went wrong. Please try again.',
};

interface ErrorBody {
  error?: { code?: string; message?: string; details?: unknown };
}

function fieldErrorsFrom(details: unknown): Record<string, string> | undefined {
  if (typeof details !== 'object' || details === null || !('fieldErrors' in details)) {
    return undefined;
  }
  return details.fieldErrors as Record<string, string>;
}

export function toApiError(error: unknown): ApiError {
  if (!axios.isAxiosError<ErrorBody>(error)) return UNEXPECTED_ERROR;
  if (!error.response) return NETWORK_ERROR;
  const body = error.response.data?.error;
  return {
    status: error.response.status,
    code: body?.code ?? 'UNEXPECTED',
    message: body?.message ?? UNEXPECTED_ERROR.message,
    details: body?.details,
    fieldErrors: fieldErrorsFrom(body?.details),
  };
}

export function apiThunk<Returned, Arg = void>(
  type: string,
  request: (arg: Arg) => Promise<Returned>,
) {
  return createAsyncThunk<Returned, Arg, { rejectValue: ApiError }>(
    type,
    async (arg, { rejectWithValue }) => {
      try {
        return await request(arg);
      } catch (error) {
        return rejectWithValue(toApiError(error));
      }
    },
  );
}
