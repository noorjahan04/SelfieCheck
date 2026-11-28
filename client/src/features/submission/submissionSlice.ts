import { createSlice, isAnyOf } from '@reduxjs/toolkit';
import { apiThunk, type ApiError } from '../../api/http';
import { staffApi } from '../../api/staffApi';
import type { AuditEntry, SubmissionDetail } from '../../api/types';
import type { RequestStatus } from '../../store/requestStatus';

export interface SubmissionState {
  detail: {
    id: string | null;
    data: SubmissionDetail | null;
    status: RequestStatus;
    error: ApiError | null;
  };
  history: { data: AuditEntry[]; status: RequestStatus; error: ApiError | null };
  action: { status: RequestStatus; error: ApiError | null };
}

const initialState: SubmissionState = {
  detail: { id: null, data: null, status: 'idle', error: null },
  history: { data: [], status: 'idle', error: null },
  action: { status: 'idle', error: null },
};

export const fetchSubmission = apiThunk('submission/fetch', staffApi.getSubmission);
export const fetchHistory = apiThunk('submission/fetchHistory', staffApi.getHistory);
export const recordDecision = apiThunk('submission/recordDecision', staffApi.recordDecision);
export const respondToDecision = apiThunk(
  'submission/respondToDecision',
  staffApi.respondToDecision,
);

const submissionSlice = createSlice({
  name: 'submission',
  initialState,
  reducers: {
    clearActionError: (state) => {
      state.action.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSubmission.pending, (state, { meta }) => {
        if (state.detail.id !== meta.arg) {
          state.detail.data = null;
          state.history = initialState.history;
          state.action = initialState.action;
        }
        state.detail.id = meta.arg;
        state.detail.status = 'loading';
        state.detail.error = null;
      })
      .addCase(fetchSubmission.fulfilled, (state, { payload }) => {
        state.detail.status = 'succeeded';
        state.detail.data = payload;
      })
      .addCase(fetchSubmission.rejected, (state, { payload }) => {
        state.detail.status = 'failed';
        state.detail.error = payload ?? null;
      })
      .addCase(fetchHistory.pending, (state) => {
        state.history.status = 'loading';
        state.history.error = null;
      })
      .addCase(fetchHistory.fulfilled, (state, { payload }) => {
        state.history.status = 'succeeded';
        state.history.data = payload;
      })
      .addCase(fetchHistory.rejected, (state, { payload }) => {
        state.history.status = 'failed';
        state.history.error = payload ?? null;
      })
      .addMatcher(isAnyOf(recordDecision.pending, respondToDecision.pending), (state) => {
        state.action = { status: 'loading', error: null };
      })
      .addMatcher(
        isAnyOf(recordDecision.fulfilled, respondToDecision.fulfilled),
        (state, { payload }) => {
          state.action.status = 'succeeded';
          state.detail.data = payload;
        },
      )
      .addMatcher(
        isAnyOf(recordDecision.rejected, respondToDecision.rejected),
        (state, { payload }) => {
          state.action = { status: 'failed', error: payload ?? null };
        },
      );
  },
});

export const { clearActionError } = submissionSlice.actions;
export const submissionReducer = submissionSlice.reducer;
