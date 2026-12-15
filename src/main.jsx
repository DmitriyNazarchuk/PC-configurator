import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import BuilderApp from './BuilderApp.jsx';
import LandingPage from './LandingPage.jsx';
import { useBackgroundScene } from './hooks/useBackgroundScene.js';
import { store } from './store/builderStore.js';
import './style.css';
import './theme.css';

const isBuilder =
  window.location.pathname.startsWith('/builder') ||
  new URLSearchParams(window.location.hash.slice(1)).has('build');

function App() {
  useBackgroundScene();
  const Page = isBuilder ? BuilderApp : LandingPage;
  return <Page />;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>,
);
