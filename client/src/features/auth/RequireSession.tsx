import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/PageState';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchSession } from './authSlice';

export function RequireSession() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const { user, sessionStatus, sessionError } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (sessionStatus === 'idle') void dispatch(fetchSession());
  }, [dispatch, sessionStatus]);

  if (sessionStatus === 'idle' || sessionStatus === 'loading') {
    return <LoadingState label="Checking your session…" />;
  }
  if (sessionStatus === 'failed') {
    return (
      <ErrorState
        message={sessionError?.message ?? 'We could not check your session.'}
        onRetry={() => void dispatch(fetchSession())}
      />
    );
  }
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/staff/login?next=${next}`} replace />;
  }
  return <Outlet />;
}
