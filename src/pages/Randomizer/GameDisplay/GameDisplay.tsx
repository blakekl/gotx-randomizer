import { observer } from 'mobx-react-lite';
import { useStores } from '../../../stores/useStores';
import { useEffect, useMemo, useRef, useState } from 'react';
import NominationList from './NominationList';
import { Game } from '../../../models/game';
import { ApiGame, loadGameNominations } from '../../../api/operations';
import { useFeature } from '../../../api/useFeature';
import { LoadFeedback } from '../../../api/LoadFeedback';
import { NominationType } from '../../../models/game';

interface GameDisplayProps {
  game: Game | Omit<ApiGame, 'igdbId'>;
}

const ApiNominations = observer(({ id }: { id: number }) => {
  const feature = useFeature(loadGameNominations, id);
  return <><LoadFeedback feature={feature} label="nominations" />
    {feature.status === 'empty' && <p>No nominations found.</p>}
    <NominationList showTitle={false} nominations={(feature.data ?? []).map((row) => ({
      game_id: row.gameId ?? id, game_title: row.title ?? '', user_name: row.userName ?? '',
      date: row.date ?? '', game_description: row.gameDescription ?? '', theme_title: row.themeTitle ?? '',
      theme_description: row.themeDescription ?? '', nomination_type: row.nominationType as NominationType, winner: row.winner,
    }))} />
  </>;
});

const GameDisplay = observer(({ game: input }: GameDisplayProps) => {
  const { settingsStore, dbStore } = useStores();
  const api = 'title' in input;
  const game = useMemo(() => 'title' in input ? {
    id: input.id, title_usa: input.titleUsa, title_world: input.titleWorld,
    title_eu: input.titleEu, title_jap: input.titleJp, title_other: input.titleOther,
    year: input.year, system: input.systems?.join(', '), developer: input.developer,
    img_url: input.imgUrl ?? '', time_to_beat: input.timeToBeat, screenscraper_id: input.screenscraperId,
  } : input, [input]);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgElement = useRef<HTMLImageElement>(null);
  const [mainTitle, setMainTitle] = useState<JSX.Element | null>(null);
  const [subtitles, setSubtitles] = useState(new Array<JSX.Element>());

  useEffect(() => {
    setImgLoaded(false);
  }, [game]);

  useEffect(() => {
    const onImageLoaded = () =>
      setImgLoaded(imgElement.current?.complete || false);
    const element = imgElement.current;
    if (element) {
      imgElement.current?.addEventListener('load', onImageLoaded);
      return () => {
        element.removeEventListener('load', onImageLoaded);
      };
    }
  }, [imgElement, setImgLoaded]);

  useEffect(() => {
    setImgLoaded(false);
  }, [
    settingsStore.includeGotmRunnerUp,
    settingsStore.includeGotmWinners,
    settingsStore.includeRetrobits,
    settingsStore.includeRpgRunnerUp,
    settingsStore.includeRpgWinners,
    setImgLoaded,
  ]);

  useEffect(() => {
    const titles = {
      usa: game.title_usa,
      world: game.title_world,
      eu: game.title_eu,
      jap: game.title_jap,
      other: game.title_other,
    };
    const flaggedTitles: JSX.Element[] = [];
    titles.usa &&
      flaggedTitles.push(
        <>
          <span className="fi fi-us" title="USA title"></span>{' '}
          <span>{titles.usa}</span>
        </>,
      );
    titles.world &&
      flaggedTitles.push(
        <>
          <span className="fi fi-un" title="World title"></span>{' '}
          <span>{titles.world}</span>
        </>,
      );
    titles.eu &&
      flaggedTitles.push(
        <>
          <span className="fi fi-eu" title="European title"></span>{' '}
          <span>{titles.eu}</span>
        </>,
      );
    titles.jap &&
      flaggedTitles.push(
        <>
          <span className="fi fi-jp" title="Japanese title"></span>{' '}
          <span>{titles.jap}</span>
        </>,
      );
    titles.other &&
      flaggedTitles.push(
        <>
          <span className="fi fi-other" title="Other title"></span>{' '}
          <span>{titles.other}</span>
        </>,
      );

    setMainTitle(flaggedTitles[0] || ('title' in input ? <>{input.title}</> : null));
    setSubtitles(flaggedTitles.slice(1));
  }, [game, input]);

  return (
    <div data-gameid={game.id} data-testid="game-display">
      <div
        className="loader"
        style={{ display: imgLoaded ? 'none' : 'block' }}
      ></div>
      <img
        ref={imgElement}
        src={game.img_url}
        style={{
          display: !!game?.img_url && imgLoaded ? 'block' : 'none',
          margin: 'auto',
        }}
      />
      <section className="section">
        <h1 className="title is-1 has-text-centered mb-6">{mainTitle}</h1>
        {subtitles.length > 0 && (
          <h2 className="subtitle is-2 has-text-centered">
            {subtitles.map((x, index) => (
              <div key={index}>{x}</div>
            ))}
          </h2>
        )}
        <div className="level">
          <div className="level-item has-text-centered">
            <div>
              <p className="subtitle is-hidden-mobile" title="release year">
                <span className="fa-solid fa-calendar" />
              </p>
              <p className="subtitle">
                <span className="is-hidden-tablet" title="release year">
                  <span className="fa-solid fa-calendar" />
                </span>
                <span>{game.year}</span>
              </p>
            </div>
          </div>
          <div className="level-item has-text-centered">
            <div>
              <p className="subtitle is-hidden-mobile" title="developer">
                <span className="fa-solid fa-gamepad" />
              </p>
              <p className="subtitle">
                <span className="is-hidden-tablet" title="developer">
                  <span className="fa-solid fa-gamepad" />
                </span>
                <span>{game.system}</span>
              </p>
            </div>
          </div>
          <div className="level-item has-text-centered">
            <div>
              <p className="subtitle is-hidden-mobile" title="publisher">
                <span className="fa-solid fa-building" />
              </p>
              <p className="subtitle">
                <span className="is-hidden-tablet" title="publisher">
                  <span className="fa-solid fa-building" />
                </span>
                <span>{game.developer}</span>
              </p>
            </div>
          </div>
          <div className="level-item has-text-centered">
            <div>
              <p className="subtitle is-hidden-mobile" title="time to beat">
                <span className="fa-solid fa-clock" />
              </p>
              <p className="subtitle">
                <span className="is-hidden-tablet" title="time to beat">
                  <span className="fa-solid fa-clock" />
                </span>
                <span>
                  {game.time_to_beat || 0 > 0
                    ? `${game.time_to_beat} hours`
                    : 'No data'}
                </span>
              </p>
            </div>
          </div>
          {game.screenscraper_id && (
            <div className="level-item has-text-centered">
              <div>
                <p
                  className="subtitle is-hidden-mobile"
                  title="screenscraper id"
                >
                  <span className="fa-solid fa-hashtag" />
                </p>
                <p className="subtitle" title="screenscraper id">
                  <span className="is-hidden-tablet">
                    <span className="fa-solid fa-hashtag" />
                  </span>
                  <span>{game.screenscraper_id}</span>
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
      {api ? <ApiNominations key={game.id} id={game.id} /> : <NominationList
        showTitle={false}
        nominations={dbStore.getNominationsByGame(game.id)}
      ></NominationList>}
    </div>
  );
});

export default GameDisplay;
