import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { store } from './store/builderStore.js';
import './styles/base.css';

const ROUTES = [
  [/^\/$/, () => import('./pages/LandingPage.jsx')],
  [/^\/builder(\/|$)/, () => import('./pages/BuilderPage.jsx')],
  [/^\/builds\/?$/, () => import('./pages/BuildsPage.jsx')],
  [/^\/build\//, () => import('./pages/BuildDetailPage.jsx')],
  [/^\/my-builds\/?$/, () => import('./pages/MyBuildsPage.jsx')],
  [/^\/components\/?$/, () => import('./pages/ComponentsPage.jsx')],
  [/^\/peripherals\/?$/, () => import('./pages/PeripheralsPage.jsx')],
  [/^\/peripheral\//, () => import('./pages/PeripheralPage.jsx')],
  [/^\/guides\/?$/, () => import('./pages/GuidesPage.jsx')],
  [/^\/guides\//, () => import('./pages/GuidePage.jsx')],
];

function pickPage({ pathname, hash }) {
  // Old shared links point at the home page: /#build=BL-…
  const shared = new URLSearchParams(hash.slice(1)).has('build');
  const path = shared ? '/builder' : pathname;
  const route = ROUTES.find(([pattern]) => pattern.test(path));
  return route ? route[1] : () => import('./pages/NotFoundPage.jsx');
}

const Page = React.lazy(pickPage(window.location));

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <Provider store={store}>
        <React.Suspense fallback={null}>
          <Page />
        </React.Suspense>
      </Provider>
    </ErrorBoundary>
  </React.StrictMode>,
);
