import { createSlice } from '@reduxjs/toolkit';
import { apiThunk, type ApiError } from '../../api/http';
import { staffApi } from '../../api/staffApi';
import type { DashboardSummary } from '../../api/types';
import type { RequestStatus } from '../../store/requestStatus';

export interface DashboardState {
  summary: DashboardSummary | null;
  status: RequestStatus;
  error: ApiError | null;
}

const initialState: DashboardState = { summary: null, status: 'idle', error: null };

export const fetchSummary = apiThunk('dashboard/fetchSummary', staffApi.getSummary);

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSummary.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchSummary.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.summary = action.payload;
      })
      .addCase(fetchSummary.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? null;
      });
  },
});

export const dashboardReducer = dashboardSlice.reducer;
