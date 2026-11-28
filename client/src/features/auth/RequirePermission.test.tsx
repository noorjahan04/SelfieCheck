import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Role } from '@selfiecheck/shared';
import { setupStore } from '../../store';
import { RequirePermission } from './RequirePermission';

function renderAs(roles: Role[] | null) {
  const store = setupStore({
    auth: {
      user: roles ? { id: 'u1', name: 'Test User', email: 'test@selfiecheck.test', roles } : null,
      sessionStatus: 'succeeded',
      sessionError: null,
      loginStatus: 'idle',
      loginError: null,
    },
  });
  return render(
    <Provider store={store}>
      <MemoryRouter>
        <RequirePermission permission="queue:approval">
          <p>Approval queue</p>
        </RequirePermission>
      </MemoryRouter>
    </Provider>,
  );
}

describe('RequirePermission (screen guard)', () => {
  it('shows the page to an approver', () => {
    renderAs(['APPROVER']);
    expect(screen.getByText('Approval queue')).toBeInTheDocument();
  });

  it('shows a clear "no access" page to a reviewer', () => {
    renderAs(['REVIEWER']);
    expect(screen.queryByText('Approval queue')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'You do not have access' })).toBeInTheDocument();
  });

  it('shows "no access" when nobody is signed in', () => {
    renderAs(null);
    expect(screen.queryByText('Approval queue')).not.toBeInTheDocument();
    expect(screen.getByText('You do not have access')).toBeInTheDocument();
  });
});
