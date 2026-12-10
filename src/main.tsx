import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './index.css';
import Navigation from './Navigation.tsx';
import Randomizer from './pages/Randomizer/Randomizer.tsx';
import Footer from './Footer.tsx';
import Statistics from './pages/Statistics/Statistics.tsx';
import NotFound from './pages/NotFound/NotFound.tsx';
import Games from './pages/Games/Games.tsx';
import Users from './pages/Users/Users.tsx';
import GameDetails from './pages/Games/GameDetails.tsx';
import Home from './pages/Home/Home.tsx';
import Themes from './pages/Themes/Themes.tsx';
import ThemeDetail from './pages/Themes/ThemeDetail/ThemeDetail.tsx';
import { LegacyBoundary } from './LegacyBoundary';

const rootElement = document.getElementById('root');
if (rootElement !== null) {
  ReactDOM.createRoot(rootElement).render(
    <StrictMode>
      <Router>
        <Navigation />
        <main className="section">
          <div className="container">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/randomizer" element={<Randomizer />} />
              <Route path="/stats" element={<LegacyBoundary><Statistics /></LegacyBoundary>} />
              <Route path="/games" element={<Games />} />
              <Route path="/games/:gameId" element={<GameDetails />} />
              <Route path="/themes" element={<LegacyBoundary><Themes /></LegacyBoundary>} />
              <Route path="/themes/:themeId" element={<LegacyBoundary><ThemeDetail /></LegacyBoundary>} />
              <Route path="/users" element={<LegacyBoundary><Users /></LegacyBoundary>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </main>
      </Router>
      <Footer />
    </StrictMode>,
  );
}
