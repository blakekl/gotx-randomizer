import { observer } from 'mobx-react-lite';
import CurrentThemeCard from './CurrentThemeCard/CurrentThemeCard';
import { loadCurrentWinners } from '../../api/operations';
import { useFeature } from '../../api/useFeature';
import { LoadFeedback } from '../../api/LoadFeedback';
import { NominationType } from '../../models/game';

const fetchWinners = (_key: void, signal: AbortSignal) => loadCurrentWinners(signal);

const CurrentThemes = observer(() => {
  const feature = useFeature(fetchWinners, undefined);
  const groups = new Map<number, NonNullable<typeof feature.data>>();
  for (const winner of feature.data ?? []) {
    const group = groups.get(winner.themeId) ?? [];
    group.push(winner);
    groups.set(winner.themeId, group);
  }
  const typeOrder = ['gotm', 'retro', 'rpg', 'goty', 'gotwoty'];
  const currentThemes = [...groups.values()].sort((a, b) => typeOrder.indexOf(a[0].nominationType) - typeOrder.indexOf(b[0].nominationType));

  if (feature.status !== 'success' && feature.status !== 'empty') {
    return <LoadFeedback feature={feature} label="current themes" />;
  }
  if (feature.status === 'empty') {
    return (
      <div className="notification is-info">
        <div className="content has-text-centered">
          <p className="title is-4">
            <span className="icon mr-2">
              <i className="fas fa-info-circle"></i>
            </span>
            No Active Themes
          </p>
          <p>No active themes at the moment. Check back soon for new themes!</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="title is-3">Current GotX Games</h2>
      <div className="columns is-multiline">
        {currentThemes.map((winners) => (
          <CurrentThemeCard key={winners[0].themeId} currentTheme={{
            nominationType: winners[0].nominationType as NominationType,
            theme: { id: winners[0].themeId, title: winners[0].themeTitle, creation_date: winners[0].creationDate, nominationCount: winners[0].nominationCount },
            winners,
          }} />
        ))}
      </div>
    </div>
  );
});

export default CurrentThemes;
