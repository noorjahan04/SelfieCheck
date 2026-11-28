export interface DemoLogin {
  label: string;
  hint: string;
  email: string;
  password: string;
}

export const DEMO_LOGINS: readonly DemoLogin[] = [
  {
    label: 'Reviewer',
    hint: 'Records the first decision',
    email: 'reviewer@selfiecheck.test',
    password: 'Reviewer123!',
  },
  {
    label: 'Approver',
    hint: 'Confirms or sends back',
    email: 'approver@selfiecheck.test',
    password: 'Approver123!',
  },
];