import { createSlice } from '@reduxjs/toolkit';
import { apiThunk, type ApiError } from '../../api/http';
import { staffApi } from '../../api/staffApi';
import type { StaffUser } from '../../api/types';
import { isUnauthorizedRejection, type RequestStatus } from '../../store/requestStatus';

export interface AuthState {
  user: StaffUser | null;
  sessionStatus: RequestStatus;
  sessionError: ApiError | null;
  loginStatus: RequestStatus;
  loginError: ApiError | null;
}

const initialState: AuthState = {
  user: null,
  sessionStatus: 'idle',
  sessionError: null,
  loginStatus: 'idle',
  loginError: null,
};

export const fetchSession = apiThunk('auth/fetchSession', staffApi.me);
export const login = apiThunk('auth/login', staffApi.login);
export const logout = apiThunk('auth/logout', staffApi.logout);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSession.pending, (state) => {
        state.sessionStatus = 'loading';
        state.sessionError = null;
      })
      .addCase(fetchSession.fulfilled, (state, action) => {
        state.sessionStatus = 'succeeded';
        state.user = action.payload;
      })
      .addCase(fetchSession.rejected, (state, action) => {
        const signedOut = action.payload?.status === 401;
        state.sessionStatus = signedOut ? 'succeeded' : 'failed';
        state.sessionError = signedOut ? null : (action.payload ?? null);
        state.user = null;
      })
      .addCase(login.pending, (state) => {
        state.loginStatus = 'loading';
        state.loginError = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loginStatus = 'succeeded';
        state.sessionStatus = 'succeeded';
        state.user = action.payload;
      })
      .addCase(login.rejected, (state, action) => {
        state.loginStatus = 'failed';
        state.loginError = action.payload ?? null;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.sessionStatus = 'succeeded';
      })
      .addMatcher(isUnauthorizedRejection, (state) => {
        state.user = null;
      });
  },
});

export const authReducer = authSlice.reducer;
