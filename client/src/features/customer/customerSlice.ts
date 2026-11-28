import { createSlice } from '@reduxjs/toolkit';
import type { QualityIssue } from '@selfiecheck/shared';
import { customerApi } from '../../api/customerApi';
import { apiThunk, type ApiError } from '../../api/http';
import type { RequestStatus } from '../../store/requestStatus';

export type LinkProblem = 'USED' | 'EXPIRED' | 'UNKNOWN';

export interface CustomerState {
  link: {
    status: RequestStatus;
    firstName: string | null;
    problem: LinkProblem | null;
    error: ApiError | null;
  };
  submission: {
    status: RequestStatus;
    reference: string | null;
    serverIssues: QualityIssue[];
    error: ApiError | null;
  };
}

const initialSubmission: CustomerState['submission'] = {
  status: 'idle',
  reference: null,
  serverIssues: [],
  error: null,
};

const initialState: CustomerState = {
  link: { status: 'idle', firstName: null, problem: null, error: null },
  submission: initialSubmission,
};

export const checkLink = apiThunk('customer/checkLink', customerApi.openLink);
export const submitSelfie = apiThunk('customer/submitSelfie', customerApi.submitSelfie);

const PROBLEM_BY_CODE: Record<string, LinkProblem> = {
  LINK_USED: 'USED',
  LINK_EXPIRED: 'EXPIRED',
  LINK_UNKNOWN: 'UNKNOWN',
};

export function linkProblemFrom(error: ApiError | undefined): LinkProblem | null {
  return error ? (PROBLEM_BY_CODE[error.code] ?? null) : null;
}

function qualityIssuesFrom(error: ApiError): QualityIssue[] {
  const details = error.details as { issues?: QualityIssue[] } | undefined;
  return error.code === 'PHOTO_QUALITY' ? (details?.issues ?? []) : [];
}

const customerSlice = createSlice({
  name: 'customer',
  initialState,
  reducers: {
    resetSubmission: (state) => {
      state.submission = initialSubmission;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(checkLink.pending, (state) => {
        state.link = { ...initialState.link, status: 'loading' };
      })
      .addCase(checkLink.fulfilled, (state, action) => {
        state.link.status = 'succeeded';
        state.link.firstName = action.payload.firstName;
      })
      .addCase(checkLink.rejected, (state, action) => {
        state.link.status = 'failed';
        state.link.problem = linkProblemFrom(action.payload);
        state.link.error = action.payload ?? null;
      })
      .addCase(submitSelfie.pending, (state) => {
        state.submission = { ...initialSubmission, status: 'loading' };
      })
      .addCase(submitSelfie.fulfilled, (state, action) => {
        state.submission.status = 'succeeded';
        state.submission.reference = action.payload.reference;
      })
      .addCase(submitSelfie.rejected, (state, action) => {
        const error = action.payload;
        state.submission.status = 'failed';
        state.link.problem = linkProblemFrom(error) ?? state.link.problem;
        state.submission.serverIssues = error ? qualityIssuesFrom(error) : [];
        state.submission.error = error ?? null;
      });
  },
});

export const { resetSubmission } = customerSlice.actions;
export const customerReducer = customerSlice.reducer;
