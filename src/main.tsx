import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/rubik';
import '@fontsource-variable/lexend';
import '@fontsource-variable/jetbrains-mono';
import './styles/app.css';
import { App } from './App';
import { askedLang } from './lib/lang';
import { keepCopy } from './lib/offline';
import { settings } from './lib/store';

// A link with ?lang=zh (or ?lang=en) opens the site in that language and remembers it.
const asked = askedLang();
if (asked) settings.set({ lang: asked });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

keepCopy();
