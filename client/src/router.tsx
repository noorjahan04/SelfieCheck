import { Navigate, createBrowserRouter, type RouteObject } from 'react-router-dom';
import { NotFoundPage } from './components/NotFoundPage';
import { StaffLayout } from './components/StaffLayout';
import { RequirePermission } from './features/auth/RequirePermission';
import { RequireSession } from './features/auth/RequireSession';
import {
  ApprovalQueuePage,
  CustomerFlowPage,
  DashboardPage,
  LoginPage,
  NewLinkPage,
  ReviewQueuePage,
  SubmissionDetailPage,
} from './lazyPages';

export const routes: RouteObject[] = [
  { path: '/', element: <Navigate to="/staff" replace /> },
  { path: '/s/:token', element: <CustomerFlowPage /> },
  { path: '/staff/login', element: <LoginPage /> },
  {
    path: '/staff',
    element: <RequireSession />,
    children: [
      {
        element: <StaffLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          {
            path: 'review',
            element: (
              <RequirePermission permission="queue:review">
                <ReviewQueuePage />
              </RequirePermission>
            ),
          },
          {
            path: 'approval',
            element: (
              <RequirePermission permission="queue:approval">
                <ApprovalQueuePage />
              </RequirePermission>
            ),
          },
          {
            path: 'submissions/:id',
            element: (
              <RequirePermission permission="submission:view">
                <SubmissionDetailPage />
              </RequirePermission>
            ),
          },
          {
            path: 'links/new',
            element: (
              <RequirePermission permission="link:create">
                <NewLinkPage />
              </RequirePermission>
            ),
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

export const router = createBrowserRouter(routes);
