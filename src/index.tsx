import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import './styles/tokens.css';
import './styles/fonts.css';
import './styles/base.css';
import './styles/controls.css';
import './styles/dialogs.css';
import App from './app';

import { loadEnglish } from './app/loadEnglish';
import { speak } from './app/speak';
import { store } from './app/store';
import { getLocalStorage } from './features/history/utils/storage';
import { readChosenLanguage } from './features/language/storage';
import { choosePageLanguage } from './features/language/utils';
import { loadAndRegisterServiceWorker } from './features/offline/loadAndRegisterServiceWorker';

/** Id of the element of `index.html` the app renders into. */
const ROOT_ELEMENT_ID = 'root';

const rootElement = document.getElementById(ROOT_ELEMENT_ID);

if (!rootElement) {
  throw new Error(
    `index.html has no element with the id "${ROOT_ELEMENT_ID}" to render the app into.`
  );
}

const root = ReactDOM.createRoot(rootElement);

/** Renders the app, in the language set by then. */
const render = () => {
  root.render(
    <React.StrictMode>
      <Provider store={store}>
        <App />
      </Provider>
    </React.StrictMode>
  );
};

const pageLanguage = choosePageLanguage({
  hostname: window.location.hostname,
  browserLanguage: navigator.language,
  chosenLanguage: readChosenLanguage(getLocalStorage())
});

// The script holds the French texts: a page in French renders at once, and one in English waits for
// its texts, so that it never shows French first. Without them, it renders in French.
if (pageLanguage === 'en') {
  void loadEnglish().then(translations => {
    if (translations) {
      speak({ language: 'en', translations, dispatch: store.dispatch });
    }

    render();
  });
} else {
  render();
}

// The service worker caches the app for offline use once the page has loaded, so that its
// downloads never slow the first render, and its registration is loaded then, out of the main
// script. Only the build writes it: the dev server has none.
if (import.meta.env.PROD) {
  window.addEventListener(
    'load',
    () =>
      void loadAndRegisterServiceWorker({
        navigator,
        trustedTypes: window.trustedTypes
      }),
    { once: true }
  );
}
