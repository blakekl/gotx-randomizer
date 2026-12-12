import { useState } from 'react';
import { ApiThemeSummary, loadThemes } from '../../api/operations';
import { useFeature } from '../../api/useFeature';
import { LoadFeedback } from '../../api/LoadFeedback';
import Pagination from '../../components/Pagination';
import { observer } from 'mobx-react-lite';
import { useThemeFiltering } from './hooks/useThemeFiltering';
import ThemeFilterControls from './ThemeFilterControls/ThemeFilterControls';
import ThemeTable from './ThemeTable/ThemeTable';
import ThemeDetailModal from './ThemeDetailModal/ThemeDetailModal';

const ThemeBrowser = observer(() => {
  const feature = useFeature(loadThemes, undefined);
  const [indexRange, setIndexRange] = useState([0, 0]);
  const [selectedTheme, setSelectedTheme] = useState<ApiThemeSummary | null>(
    null,
  );
  const [hovered, setHovered] = useState(0);

  // Get themes with status (excluding upcoming themes for privacy)
  const allThemes = feature.data ?? [];

  // Use shared filtering logic
  const {
    titleFilter,
    setTitleFilter,
    typeFilter,
    setTypeFilter,
    filteredThemes,
  } = useThemeFiltering(allThemes);

  const handleRowClicked = (theme: ApiThemeSummary) => {
    setSelectedTheme(theme);
  };

  const handleThemeHover = (themeId: number) => {
    setHovered(themeId);
  };

  const handleThemeLeave = () => {
    setHovered(0);
  };

  const handleCloseModal = () => {
    setSelectedTheme(null);
  };

  return (
    <div className="mt-6">
      <h2 className="title is-3">Theme History</h2>
      <LoadFeedback feature={feature} label="theme history" />
      {feature.status === 'empty' && <p>No themes found.</p>}

      <ThemeFilterControls
        typeFilter={typeFilter}
        onTypeFilterChange={setTypeFilter}
        titleFilter={titleFilter}
        onTitleFilterChange={setTitleFilter}
      />

      <ThemeTable
        themes={filteredThemes}
        indexRange={indexRange}
        selectedTheme={selectedTheme}
        hoveredTheme={hovered}
        onThemeClick={handleRowClicked}
        onThemeHover={handleThemeHover}
        onThemeLeave={handleThemeLeave}
      />

      <Pagination count={filteredThemes.length} onPageChange={setIndexRange} />

      <ThemeDetailModal theme={selectedTheme} onClose={handleCloseModal} />
    </div>
  );
});

export default ThemeBrowser;
