import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import BuilderApp from './BuilderApp.jsx';
import LandingPage from './LandingPage.jsx';
import { useBackgroundScene } from './hooks/useBackgroundScene.js';
import { store } from './store/builderStore.js';
import './style.css';
import './theme.css';

const BuildsPage = React.lazy(() => import('./BuildsPage.jsx'));
const BuildDetailPage = React.lazy(() => import('./BuildDetailPage.jsx'));
const MyBuildsPage = React.lazy(() => import('./MyBuildsPage.jsx'));
const ComponentsPage = React.lazy(() => import('./ComponentsPage.jsx'));
const PeripheralsPage = React.lazy(() => import('./PeripheralsPage.jsx'));
const PeripheralPage = React.lazy(() => import('./PeripheralPage.jsx'));
const GuidesPage = React.lazy(() => import('./GuidesPage.jsx'));
const GuidePage = React.lazy(() => import('./GuidePage.jsx'));

function pickPage() {
  const { pathname, hash } = window.location;
  if (pathname.startsWith('/builder') || new URLSearchParams(hash.slice(1)).has('build')) {
    return BuilderApp;
  }
  if (/^\/builds\/?$/.test(pathname)) return BuildsPage;
  if (pathname.startsWith('/build/')) return BuildDetailPage;
  if (/^\/my-builds\/?$/.test(pathname)) return MyBuildsPage;
  if (/^\/components\/?$/.test(pathname)) return ComponentsPage;
  if (/^\/peripherals\/?$/.test(pathname)) return PeripheralsPage;
  if (pathname.startsWith('/peripheral/')) return PeripheralPage;
  if (/^\/guides\/?$/.test(pathname)) return GuidesPage;
  if (pathname.startsWith('/guides/')) return GuidePage;
  return LandingPage;
}

const Page = pickPage();

function App() {
  useBackgroundScene();
  return (
    <React.Suspense fallback={null}>
      <Page />
    </React.Suspense>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>,
);
