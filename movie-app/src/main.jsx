import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'
import { I18nProvider } from './i18n'
import GatePage, { isUnlocked } from './components/common/GatePage.jsx'
import './styles/global.css?v=2'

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
    <Root />
  </StrictMode>,
);
