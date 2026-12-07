import Calculator from '../../features/calculator/Calculator';
import { Effects } from '../../features/effects';
import { History } from '../../features/history/History';
import { ShareDialogHost } from '../../features/share/ShareDialogHost';
import { Toast } from '../../features/toast/Toast';
import { Footer } from './Footer';
import { Header } from './Header';
import './App.css';

/**
 * Renders the page: the canvases of the particles, then the header, the calculator, the history
 * where the layout puts it and the footer, in the layout of the width and height of the screen
 * (design system README, « Largeurs d'écran »), the Share dialog while a calculation is shared, and
 * the toast of the page. Must be rendered inside a react-redux `<Provider>`.
 */
const App = () => (
  <div className="app">
    <Effects />
    <Header />
    <Calculator />
    <History />
    <Footer />
    <ShareDialogHost />
    <Toast />
  </div>
);

export default App;
