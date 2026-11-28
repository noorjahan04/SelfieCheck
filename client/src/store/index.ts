import { combineReducers, configureStore, type UnknownAction } from '@reduxjs/toolkit';
import { authReducer, logout } from '../features/auth/authSlice';
import { customerReducer } from '../features/customer/customerSlice';
import { dashboardReducer } from '../features/dashboard/dashboardSlice';
import { linksReducer } from '../features/links/linksSlice';
import { queuesReducer } from '../features/queue/queueSlice';
import { submissionReducer } from '../features/submission/submissionSlice';

const appReducer = combineReducers({
  auth: authReducer,
  customer: customerReducer,
  dashboard: dashboardReducer,
  queues: queuesReducer,
  submission: submissionReducer,
  links: linksReducer,
});

export type RootState = ReturnType<typeof appReducer>;

function rootReducer(state: Partial<RootState> | undefined, action: UnknownAction): RootState {
  return appReducer(logout.fulfilled.match(action) ? undefined : state, action);
}

export function setupStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) =>
      getDefault({ serializableCheck: { ignoredActionPaths: ['meta.arg.photo'] } }),
  });
}

export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];
