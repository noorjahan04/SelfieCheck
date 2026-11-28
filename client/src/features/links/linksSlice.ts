import { createSlice } from '@reduxjs/toolkit';
import { apiThunk, type ApiError } from '../../api/http';
import { staffApi } from '../../api/staffApi';
import type { CreatedLink } from '../../api/types';
import type { RequestStatus } from '../../store/requestStatus';

export interface LinksState {
  created: CreatedLink[];
  status: RequestStatus;
  error: ApiError | null;
}

const initialState: LinksState = { created: [], status: 'idle', error: null };

export const createLink = apiThunk('links/create', staffApi.createLink);

const linksSlice = createSlice({
  name: 'links',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(createLink.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(createLink.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        state.created.unshift(payload);
      })
      .addCase(createLink.rejected, (state, { payload }) => {
        state.status = 'failed';
        state.error = payload ?? null;
      });
  },
});

export const linksReducer = linksSlice.reducer;
