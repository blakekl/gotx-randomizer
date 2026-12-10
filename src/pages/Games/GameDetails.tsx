import { useParams } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { loadGame } from '../../api/operations';
import { useFeature } from '../../api/useFeature';
import { LoadFeedback } from '../../api/LoadFeedback';
import GameDisplay from '../Randomizer/GameDisplay/GameDisplay';

const GameDetails = observer(() => {
  const { gameId } = useParams();
  const feature = useFeature(loadGame, Number(gameId));
  return <><LoadFeedback feature={feature} label="game" />
    {feature.status === 'empty' && <div role="status">Game not found.</div>}
    {feature.data && <GameDisplay key={feature.data.id} game={feature.data} />}
  </>;
});
export default GameDetails;
