import React from 'react';

const TEXT = {
  en: ['Something went wrong', 'Reload the page. Your saved builds are safe.', 'Reload'],
  sl: [
    'Nekaj je šlo narobe',
    'Znova naloži stran. Tvoje shranjene sestave so varne.',
    'Naloži znova',
  ],
};

/** Shown instead of a blank screen when a page crashes or its code cannot be downloaded. */
export default class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('The page crashed:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const [title, text, action] = TEXT[document.documentElement.lang] || TEXT.en;
    return (
      <main className="page message-page" role="alert">
        <h1>{title}</h1>
        <p>{text}</p>
        <button type="button" className="btn primary" onClick={() => window.location.reload()}>
          {action}
        </button>
      </main>
    );
  }
}
