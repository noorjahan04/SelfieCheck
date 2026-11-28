import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RiskLevel } from '@selfiecheck/shared';
import { toApiError, type ApiError } from '../../api/http';
import { staffApi } from '../../api/staffApi';
import type { Page, QueueName, SubmissionListItem } from '../../api/types';
import type { RequestStatus } from '../../store/requestStatus';

export const PAGE_SIZE_OPTIONS = [10, 25, 50];

export interface QueueFilters {
  search: string;
  risk: RiskLevel | '';
}

export interface QueueState {
  filters: QueueFilters;
  page: number;
  pageSize: number;
  data: Page<SubmissionListItem> | null;
  status: RequestStatus;
  error: ApiError | null;
  latestRequestId: string | null;
}

const emptyQueue: QueueState = {
  filters: { search: '', risk: '' },
  page: 1,
  pageSize: PAGE_SIZE_OPTIONS[0],
  data: null,
  status: 'idle',
  error: null,
  latestRequestId: null,
};

export type QueuesState = Record<QueueName, QueueState>;

const initialState: QueuesState = { review: emptyQueue, approval: emptyQueue };

export const fetchQueue = createAsyncThunk<
  Page<SubmissionListItem>,
  QueueName,
  { state: { queues: QueuesState }; rejectValue: ApiError }
>('queues/fetch', async (queue, { getState, rejectWithValue }) => {
  const { filters, page, pageSize } = getState().queues[queue];
  try {
    return await staffApi.listSubmissions({ queue, ...filters, page, pageSize });
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

type QueueAction<T> = PayloadAction<{ queue: QueueName } & T>;

const queueSlice = createSlice({
  name: 'queues',
  initialState,
  reducers: {
    setSearch: (state, { payload }: QueueAction<{ search: string }>) => {
      state[payload.queue].filters.search = payload.search;
      state[payload.queue].page = 1;
    },
    setRisk: (state, { payload }: QueueAction<{ risk: RiskLevel | '' }>) => {
      state[payload.queue].filters.risk = payload.risk;
      state[payload.queue].page = 1;
    },
    clearFilters: (state, { payload }: QueueAction<object>) => {
      state[payload.queue].filters = emptyQueue.filters;
      state[payload.queue].page = 1;
    },
    setPage: (state, { payload }: QueueAction<{ page: number }>) => {
      state[payload.queue].page = payload.page;
    },
    setPageSize: (state, { payload }: QueueAction<{ pageSize: number }>) => {
      state[payload.queue].pageSize = payload.pageSize;
      state[payload.queue].page = 1;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchQueue.pending, (state, { meta }) => {
        const queue = state[meta.arg];
        queue.status = 'loading';
        queue.error = null;
        queue.latestRequestId = meta.requestId;
      })
      .addCase(fetchQueue.fulfilled, (state, { meta, payload }) => {
        const queue = state[meta.arg];
        if (queue.latestRequestId !== meta.requestId) return;
        queue.status = 'succeeded';
        queue.data = payload;
      })
      .addCase(fetchQueue.rejected, (state, { meta, payload }) => {
        const queue = state[meta.arg];
        if (queue.latestRequestId !== meta.requestId) return;
        queue.status = 'failed';
        queue.error = payload ?? null;
      });
  },
});

export function hasActiveFilters(filters: QueueFilters): boolean {
  return filters.search.trim() !== '' || filters.risk !== '';
}

export const { setSearch, setRisk, clearFilters, setPage, setPageSize } = queueSlice.actions;
export const queuesReducer = queueSlice.reducer;
