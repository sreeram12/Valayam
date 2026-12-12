import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './components/App';
import ErrorBoundary from './components/ErrorBoundary';
import { initNativeShell } from './native/shell';
import { PlanProvider } from './state/PlanContext';
import { initUsage } from './state/usage';
import './styles/global.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Missing #root element');

initNativeShell();
initUsage();

function AppCrashed() {
  return (
    <main style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1>Something went wrong</h1>
      <p>Valayam hit an unexpected error. Reloading the page usually fixes it.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Reload
      </button>
    </main>
  );
}

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary fallback={<AppCrashed />}>
      <PlanProvider>
        <App />
      </PlanProvider>
    </ErrorBoundary>
  </StrictMode>,
);
