import { Component, StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'
import { I18nProvider } from './i18n'
import GatePage, { isUnlocked } from './components/common/GatePage.jsx'
import './styles/global.css?v=2'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('App render error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: '100vh', padding: 24, background: '#0a0e1a', color: '#fff' }}>
          <h1 style={{ fontSize: 24, marginBottom: 12 }}>App render error</h1>
          <pre style={{ whiteSpace: 'pre-wrap', color: '#fca5a5' }}>
            {this.state.error.message || String(this.state.error)}
          </pre>
        </div>
      );
    }

    return this.props.children;
  }
}
function Root() {
  const [unlocked, setUnlocked] = useState(isUnlocked);

  if (!unlocked) {
    return <GatePage onUnlock={() => setUnlocked(true)} />;
  }

  return (
    <BrowserRouter>
      <I18nProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </I18nProvider>
    </BrowserRouter>
  );
}

const rootElement = document.getElementById('root');
createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <Root />
    </ErrorBoundary>
  </StrictMode>,
);
