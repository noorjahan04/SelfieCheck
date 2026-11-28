import { lazyPage } from './lib/lazyPage';

export const LoginPage = lazyPage(() =>
  import('./features/auth/LoginPage').then((module) => module.LoginPage),
);
export const CustomerFlowPage = lazyPage(() =>
  import('./features/customer/CustomerFlowPage').then((module) => module.CustomerFlowPage),
);
export const DashboardPage = lazyPage(() =>
  import('./features/dashboard/DashboardPage').then((module) => module.DashboardPage),
);
export const ReviewQueuePage = lazyPage(() =>
  import('./features/queue/QueuePage').then((module) => module.ReviewQueuePage),
);
export const ApprovalQueuePage = lazyPage(() =>
  import('./features/queue/QueuePage').then((module) => module.ApprovalQueuePage),
);
export const SubmissionDetailPage = lazyPage(() =>
  import('./features/submission/SubmissionDetailPage').then(
    (module) => module.SubmissionDetailPage,
  ),
);
export const NewLinkPage = lazyPage(() =>
  import('./features/links/NewLinkPage').then((module) => module.NewLinkPage),
);
