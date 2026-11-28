import type { Role } from '@selfiecheck/shared';

export interface DemoAccount {
  email: string;
  name: string;
  password: string;
  roles: Role[];
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: 'reviewer@selfiecheck.test',
    name: 'Riya Reviewer',
    password: 'Reviewer123!',
    roles: ['REVIEWER'],
  },
  {
    email: 'reviewer2@selfiecheck.test',
    name: 'Rahul Reviewer',
    password: 'Reviewer123!',
    roles: ['REVIEWER'],
  },
  {
    email: 'approver@selfiecheck.test',
    name: 'Aman Approver',
    password: 'Approver123!',
    roles: ['APPROVER'],
  },
  {
    email: 'lead@selfiecheck.test',
    name: 'Lena Lead',
    password: 'Lead123!',
    roles: ['REVIEWER', 'APPROVER'],
  },
];

export const APPLICANTS = [
  ['Maria', 'Lopez'],
  ['James', 'Carter'],
  ['Aisha', 'Khan'],
  ['Wei', 'Chen'],
  ['Olivia', 'Brown'],
  ['Mohammed', 'Ali'],
  ['Sofia', 'Rossi'],
  ['Lucas', 'Silva'],
  ['Emma', 'Wilson'],
  ['Arjun', 'Mehta'],
  ['Chloe', 'Martin'],
  ['Daniel', 'Kim'],
  ['Fatima', 'Noor'],
  ['Noah', 'Johnson'],
  ['Priya', 'Sharma'],
  ['Ethan', 'Davis'],
  ['Hana', 'Sato'],
  ['Omar', 'Haddad'],
] as const;

export const FRESH_LINK_PEOPLE = [
  ['Sam', 'Taylor'],
  ['Nadia', 'Hassan'],
  ['Leo', 'Garcia'],
] as const;
