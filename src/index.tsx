import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import './styles/tokens.css';
import './styles/fonts.css';
import './styles/base.css';
import './styles/controls.css';
import './styles/dialogs.css';
import App from './app';

import { store } from './app/store';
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
root.render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>
);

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
