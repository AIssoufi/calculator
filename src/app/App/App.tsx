import Calculator from '../../features/calculator/Calculator';
import { Footer } from './Footer';
import { Header } from './Header';
import './App.css';

/**
 * Renders the page: the header, the calculator and the footer, in the layout of the width and
 * height of the screen (design system README, « Largeurs d'écran »). Must be rendered inside a
 * react-redux `<Provider>`.
 */
const App = () => (
  <div className="app">
    <Header />
    <Calculator />
    <Footer />
  </div>
);

export default App;
