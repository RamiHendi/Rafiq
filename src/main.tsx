import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { applyDocumentLanguage, resolveStoredLanguage } from './i18n/types';
import { initTauriDesktopBridge } from './utils/tauriDesktopBridge';

initTauriDesktopBridge();
applyDocumentLanguage(resolveStoredLanguage());

createRoot(document.getElementById('root')!).render(<App />);
