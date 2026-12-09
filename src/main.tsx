import { createRoot } from 'react-dom/client';
import App from './components/App';
import { PlanProvider } from './state/PlanContext';
import './styles/global.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Missing #root element');

createRoot(rootElement).render(
  <PlanProvider>
    <App />
  </PlanProvider>,
);
