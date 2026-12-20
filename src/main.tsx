import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Tier 1 In-App Google Maps Quota / Auth Monitoring (Case A Demo Key Guardrail)
(window as any).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: 'auth_failure' }));
};

const origConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  const joined = args.map((a) => String(a ?? '')).join(' ');
  if (
    joined.includes('OverQuotaMapError') ||
    joined.includes('QuotaExceededError') ||
    joined.includes('BillingNotEnabledMapError')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: 'quota_error' }));
  }
  origConsoleError(...args);
};

createRoot(document.getElementById('root')!).render(<App />);
