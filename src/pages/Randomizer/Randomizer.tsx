import { observer } from 'mobx-react-lite';
import classNames from 'classnames';
import { useMemo, useState } from 'react';
import Settings from './Settings/Settings';
import GameDisplay from './GameDisplay/GameDisplay';
import { useStores } from '../../stores/useStores';
import { useGamePool } from '../Games/useGamePool';
import { LoadFeedback } from '../../api/LoadFeedback';

const Randomizer = observer(() => {
  const { settingsStore } = useStores();
  const { feature, games } = useGamePool();
  const [selection, setSelection] = useState({ signature: '', index: 0 });
  const signature = games.map((game) => game.id).join(',');
  // Shuffle once per eligible pool, then cycle without immediate repeats.
  const shuffled = useMemo(() => (feature.data ?? []).map((value) => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort).map(({ value }) => value), [feature.data]);
  const eligible = new Set(games.map((game) => game.id));
  const pool = shuffled.filter((game) => eligible.has(game.id));
  const ready = feature.status === 'success' || feature.status === 'empty';
  const index = selection.signature === signature ? selection.index % (pool.length || 1) : 0;
  const current = ready ? pool[index] : undefined;
  return <>
    <h1 className="title is-1 has-text-centered">Randomizer</h1>
    <Settings />
    <LoadFeedback feature={feature} label="games" />
    <div className="mt-4 buttons has-addons is-centered">
      {(!ready || pool.length > 0) && <button className="button is-primary rollBtn" disabled={!ready || pool.length < 2}
        onClick={() => setSelection({ signature, index: (index + 1) % pool.length })}>Reroll</button>}
      {current && <button className={classNames('button', settingsStore.hiddenGames.includes(current.id) ? 'is-success' : 'is-danger')}
        onClick={() => settingsStore.toggleHiddenGame(current.id)}>
        {settingsStore.hiddenGames.includes(current.id) ? 'Unhide Game' : 'Hide Game'}
      </button>}
    </div>
    {ready && !current && <div className="notification mt-6 has-text-centered">There are no games left in the pool. They have either all been hidden, or you have removed all game types in settings. Please check settings and try again.</div>}
    {current && <GameDisplay key={current.id} game={current} />}
  </>;
});
export default Randomizer;
