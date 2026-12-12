import { useState } from 'react';
import {
  UserListItem,
  NominationType,
  nominationTypeToPoints,
} from '../../../models/game';
import { loadMemberNominations, loadMemberCompletions } from '../../../api/operations';
import { useFeature } from '../../../api/useFeature';
import { LoadFeedback } from '../../../api/LoadFeedback';
import { observer } from 'mobx-react-lite';
import NominationList from '../../Randomizer/GameDisplay/NominationList';
import classNames from 'classnames';

interface UserDisplayProps {
  user: Pick<UserListItem, 'id' | 'name'>;
}

enum Tabs {
  NOMINATIONS,
  COMPLETIONS,
}

const UserDisplay = observer(({ user }: UserDisplayProps) => {
  const nominationFeature = useFeature(loadMemberNominations, user.id);
  const completionFeature = useFeature(loadMemberCompletions, user.id);
  const nominations = nominationFeature.data ?? [];
  const completions = (completionFeature.data ?? []).map((row) => ({
    ...row, points: nominationTypeToPoints(row.themeId ?? 0, row.nominationType as NominationType, row.rpgAchievements),
  }));
  const [activeTab, setActiveTab] = useState<Tabs>(Tabs.NOMINATIONS);

  return (
    <>
      <h2 className="title is-2 has-text-centered">{user.name}</h2>
      <div className="tabs">
        <ul>
          <li
            className={classNames({
              'is-active': activeTab === Tabs.NOMINATIONS,
            })}
          >
            <a onClick={() => setActiveTab(Tabs.NOMINATIONS)}>
              Nominations<span className="tag">{nominations.length}</span>
            </a>
          </li>
          <li
            className={classNames({
              'is-active': activeTab === Tabs.COMPLETIONS,
            })}
          >
            <a onClick={() => setActiveTab(Tabs.COMPLETIONS)}>
              Completions <span className="tag">{completions.length}</span>
            </a>
          </li>
        </ul>
      </div>
      {activeTab === Tabs.NOMINATIONS && (
        <>
        <LoadFeedback feature={nominationFeature} label="member nominations" />
        {nominationFeature.status === 'empty' && <p>No nominations found.</p>}
        <NominationList
          showTitle={true}
          nominations={nominations.map((row) => ({
            game_id: row.gameId ?? 0, game_title: row.title ?? '', user_name: row.userName ?? '', date: row.date ?? '',
            game_description: row.gameDescription ?? '', theme_title: row.themeTitle ?? '', theme_description: row.themeDescription ?? '',
            nomination_type: row.nominationType as NominationType, winner: row.winner,
          }))}
        ></NominationList>
        </>
      )}
      {activeTab === Tabs.COMPLETIONS && (
        <>
          <LoadFeedback feature={completionFeature} label="member completions" />
          {completionFeature.status === 'empty' && <p>No completions found.</p>}
          <p>
            disclaimer: * points may not be accurate. This is just calculated
            from the completions table, which is not guaranteed to be good. But
            you can help correct the data by letting us now anything that is
            wrong.
          </p>
          <table className="table is-fullwidth is-striped is-narrow mt-5">
            <thead>
              <tr className="title is-3 is-primary">
                <th className="">Earned Points</th>
                <th className="has-text-centered"></th>
                <th className="has-text-right">
                  {completionFeature.status === 'success' ? completions.reduce((sum, row) => sum + row.points, 0) : completionFeature.status === 'empty' ? 0 : '—'}
                </th>
              </tr>
              <tr className="title is-3 is-primary">
                <th className="">Name</th>
                <th className="has-text-centered">type</th>
                <th className="has-text-right">Points</th>
              </tr>
            </thead>
            <tbody>
              {completions.map((x) => (
                  <tr key={x.id}>
                    <td>
                      {x.title}
                    </td>
                    <td className="has-text-centered">{x.nominationType}</td>
                    <td className="has-text-right is-size-4">
                      {x.points === 0.5 ? '½' : `${x.points}`}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
});
export default UserDisplay;
