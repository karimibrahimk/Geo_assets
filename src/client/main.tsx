import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Font and icons bundled from our origin (ADR-0020): only the weights the design uses.
import '@fontsource/tajawal/400.css';
import '@fontsource/tajawal/500.css';
import '@fontsource/tajawal/700.css';
import '@fontsource/tajawal/800.css';
import 'bootstrap-icons/font/bootstrap-icons.min.css';
import './styles/app.css';
import { App } from './App.tsx';
import { applyLang, readLang } from './i18n/i18n.tsx';
import { applyTheme, readTheme } from './shell/theme.tsx';

// Language and appearance before the first paint, so the page never flashes the wrong direction or colours.
applyLang(readLang(localStorage));
applyTheme(readTheme(localStorage, window.matchMedia('(prefers-color-scheme: dark)').matches));

const root = document.getElementById('app');
if (!root) throw new Error('#app missing');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
