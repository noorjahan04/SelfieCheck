import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from './App';
import { router } from './router';
import { setupStore } from './store';

const root = document.getElementById('root');
if (!root) throw new Error('Root element missing');

createRoot(root).render(
  <StrictMode>
    <AppProviders store={setupStore()}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
