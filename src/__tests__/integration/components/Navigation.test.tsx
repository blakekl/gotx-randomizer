import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import Navigation from '../../../Navigation';

const renderWithRouter = (
  component: React.ReactElement,
  initialEntries = ['/'],
) => {
  return render(
    <MemoryRouter initialEntries={initialEntries}>{component}</MemoryRouter>,
  );
};

describe('Navigation Component Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Retro Handhelds branding', () => {
    it('uses the approved white SVG and preserves the community link', () => {
      renderWithRouter(<Navigation />);

      const logo = screen.getByRole('img', { name: /retro handhelds logo/i });
      expect(logo).toHaveAttribute(
        'src',
        'https://retrohandhelds.gg/wp-content/uploads/2023/08/rh_logo_white.svg',
      );
      expect(logo.closest('a')).toHaveAttribute(
        'href',
        'https://retrohandhelds.gg',
      );
      expect(logo).toHaveClass('rh-logo');
      expect(logo).toHaveAttribute('height', '28');
    });
  });

  describe('navigation links', () => {
    it('navigates through the native Themes link in the existing link order', async () => {
      const user = userEvent.setup();
      renderWithRouter(
        <>
          <Navigation />
          <Routes>
            <Route path="/games" element={<h1>Games route</h1>} />
            <Route path="/themes" element={<h1>Themes route</h1>} />
          </Routes>
        </>,
        ['/games'],
      );

      expect(
        screen.getByRole('heading', { name: 'Games route' }),
      ).toBeInTheDocument();
      const themes = screen.getByRole('link', { name: 'Themes' });
      expect(themes).toHaveAttribute('href', '/themes');
      expect(themes).toHaveClass('navbar-item');
      expect(
        Array.from(themes.parentElement!.querySelectorAll('a')).map(
          (link) => link.textContent?.trim(),
        ),
      ).toEqual(['Home', 'Randomizer', 'Stats', 'Games', 'Themes', 'Users']);

      await user.click(themes);

      expect(
        screen.getByRole('heading', { name: 'Themes route' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: 'Games route' }),
      ).not.toBeInTheDocument();
    });

    it('allows Themes navigation after opening the burger menu', async () => {
      const user = userEvent.setup();
      const { container } = renderWithRouter(
        <>
          <Navigation />
          <Routes>
            <Route path="/games" element={<h1>Games route</h1>} />
            <Route path="/themes" element={<h1>Themes route</h1>} />
          </Routes>
        </>,
        ['/games'],
      );
      const burger = screen.getByRole('button', { name: 'menu' });
      const menu = container.querySelector('.navbar-menu');
      expect(menu).not.toHaveClass('is-active');

      await user.click(burger);

      expect(burger).toHaveClass('is-active');
      expect(menu).toHaveClass('is-active');
      const themes = screen.getByRole('link', { name: 'Themes' });
      expect(themes).toHaveAttribute('href', '/themes');

      await user.click(themes);

      expect(
        screen.getByRole('heading', { name: 'Themes route' }),
      ).toBeInTheDocument();
    });

    it('should render all navigation links', () => {
      renderWithRouter(<Navigation />);

      expect(screen.getByRole('link', { name: /home/i })).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: /randomizer/i }),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /games/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /users/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /stats/i })).toBeInTheDocument();
    });

    it('should have correct href attributes', () => {
      renderWithRouter(<Navigation />);

      expect(screen.getByRole('link', { name: /home/i })).toHaveAttribute(
        'href',
        '/',
      );
      expect(screen.getByRole('link', { name: /randomizer/i })).toHaveAttribute(
        'href',
        '/randomizer',
      );
      expect(screen.getByRole('link', { name: /games/i })).toHaveAttribute(
        'href',
        '/games',
      );
      expect(screen.getByRole('link', { name: /users/i })).toHaveAttribute(
        'href',
        '/users',
      );
      expect(screen.getByRole('link', { name: /stats/i })).toHaveAttribute(
        'href',
        '/stats',
      );
    });
  });

  describe('active link highlighting', () => {
    it('should not implement active link highlighting (feature not implemented)', () => {
      renderWithRouter(<Navigation />, ['/']);

      const randomizerLink = screen.getByRole('link', { name: /randomizer/i });
      // The Navigation component doesn't implement active link highlighting
      expect(randomizerLink).not.toHaveClass('is-active');
      expect(randomizerLink).toHaveClass('navbar-item');
    });

    it('should have consistent styling for all links', () => {
      renderWithRouter(<Navigation />, ['/games']);

      const gamesLink = screen.getByRole('link', { name: /games/i });
      const randomizerLink = screen.getByRole('link', { name: /randomizer/i });

      // All links should have the same navbar-item class
      expect(gamesLink).toHaveClass('navbar-item');
      expect(randomizerLink).toHaveClass('navbar-item');

      // No active state implemented
      expect(gamesLink).not.toHaveClass('is-active');
      expect(randomizerLink).not.toHaveClass('is-active');
    });
  });

  describe('accessibility', () => {
    it('should have proper navigation role', () => {
      renderWithRouter(<Navigation />);

      const nav = screen.getByRole('navigation');
      expect(nav).toBeInTheDocument();
    });

    it('should be keyboard navigable', () => {
      renderWithRouter(<Navigation />);

      const randomizerLink = screen.getByRole('link', { name: /randomizer/i });

      randomizerLink.focus();
      expect(randomizerLink).toHaveFocus();
    });
  });

  describe('error handling', () => {
    it('should handle invalid routes gracefully', () => {
      renderWithRouter(<Navigation />, ['/invalid-route']);

      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });
  });
});
