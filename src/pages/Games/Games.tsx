import { useState } from 'react';
import { useStores } from '../../stores/useStores';
import { ApiGame } from '../../api/operations';
import { LoadFeedback } from '../../api/LoadFeedback';
import { useGamePool } from './useGamePool';
import Pagination from '../../components/Pagination';
import classNames from 'classnames';
import GameDisplay from '../Randomizer/GameDisplay/GameDisplay';
import Settings from '../Randomizer/Settings/Settings';
import { observer } from 'mobx-react-lite';

const Games = observer(() => {
  const { settingsStore } = useStores();
  const { feature, games } = useGamePool();
  const [indexRange, setIndexRange] = useState([0, 0]);
  const [titleFilter, setTitleFilter] = useState('');
  const [selectedGame, setSelectedGame] = useState<ApiGame | null>(null);
  const [hovered, setHovered] = useState(0);

  const gameList = games.filter((game) =>
    [game.title, game.titleEu, game.titleJp, game.titleOther, game.titleUsa, game.titleWorld]
      .some((title) => title?.toLocaleLowerCase().includes(titleFilter.trim().toLocaleLowerCase())));


  return (
    <>
      <h1 className="title is-1 has-text-centered">Games</h1>
      <Settings />
      <LoadFeedback feature={feature} label="games" />
      {(feature.status === 'success' || feature.status === 'empty') && gameList.length === 0 && <div role="status" className="notification">No games match these settings.</div>}
      <div className="field mt-4">
        <p className="control has-icons-left">
          <input
            className="input"
            type="text"
            placeholder="game title"
            value={titleFilter}
            onChange={(e) =>
              setTitleFilter(e.currentTarget.value.toLocaleLowerCase())
            }
          />
          <span className="icon is-small is-left">
            <i className="fas fa-search" />
          </span>
        </p>
      </div>
      <table className="table is-hoverable is-striped is-fullwidth is-narrow">
        <thead>
          <tr className="title is-3 is-primary">
            <th className="">Title</th>
            <th className="has-text-right">ID</th>
            <th className="has-text-right">Hide</th>
          </tr>
        </thead>
        <tbody>
          {gameList.slice(indexRange[0], indexRange[1]).map((x) => (
            <tr
              key={x.id}
              // onClick={() => setSelectedGame(x)}
              onClick={() => setSelectedGame(x)}
              className={classNames({
                'is-selected':
                  (selectedGame && x.id === selectedGame.id) ||
                  hovered === x.id,
              })}
              onMouseEnter={() => setHovered(x.id)}
              onMouseLeave={() => setHovered(0)}
            >
              <td>
                <span role="button" tabIndex={0} onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault(); setSelectedGame(x);
                  }
                }}>
                {[
                  x.title,
                  x.titleOther,
                  x.titleJp,
                  x.titleEu,
                  x.titleUsa,
                  x.titleWorld,
                ]
                  .filter((x) => x && x?.length > 0)
                  .pop()}
                </span>
              </td>
              <td className="has-text-right">
                <button
                  title="copy screenscraper id "
                  disabled={x.screenscraperId === null}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (x.screenscraperId !== null) void navigator.clipboard.writeText(x.screenscraperId);
                  }}
                  className="button is-secondary has-tooltip-active"
                >
                  <span className="icon is-small">
                    <i className="fa-solid fa-copy"></i>
                  </span>
                  <span>Copy</span>
                </button>
              </td>
              <td className="has-text-right">
                <button
                  title="Hides game in randomizer"
                  onClick={(event) => { event.stopPropagation(); settingsStore.toggleHiddenGame(x.id); }}
                  className={classNames({
                    button: true,
                    'is-small': true,
                    'is-danger':
                      !settingsStore.hiddenGames.includes(x.id) || false,
                    'is-success':
                      settingsStore.hiddenGames.includes(x.id) || true,
                  })}
                  // onClick={(e) => {e.preventDefault(); settingsStore.toggleHiddenGame(x.id);}}
                >
                  {settingsStore.hiddenGames.includes(x.id) ? 'Unhide' : 'Hide'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination
        count={gameList.length}
        onPageChange={setIndexRange}
      ></Pagination>

      <div
        className={classNames({
          modal: true,
          'is-active': selectedGame !== null,
        })}
      >
        <div
          className="modal-background"
          onClick={() => setSelectedGame(null)}
        ></div>
        <div className="modal-content">
          {selectedGame && <GameDisplay game={selectedGame}></GameDisplay>}
        </div>
        <button
          className="modal-close is-large"
          aria-label="close"
          onClick={() => setSelectedGame(null)}
        ></button>
      </div>
    </>
  );
});

export default Games;
