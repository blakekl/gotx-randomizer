import classNames from 'classnames';
import Pagination from '../../components/Pagination';
import { ApiMember, loadMembers } from '../../api/operations';
import { useMemo, useState } from 'react';
import { useStores } from '../../stores/useStores';
import UserDisplay from './UserDisplay/UserDisplay';
import { useFeature } from '../../api/useFeature';
import { LoadFeedback } from '../../api/LoadFeedback';
import { observer } from 'mobx-react-lite';

const Users = observer(() => {
  const { settingsStore } = useStores();
  const feature = useFeature(loadMembers, undefined);
  const [indexRange, setIndexRange] = useState([0, 0]);
  const [usernameFilter, setUsernameFilter] = useState(
    settingsStore.myUserName ?? '',
  );
  const [selectedUser, setSelectedUser] = useState<ApiMember | null>(null);
  const [hovered, setHovered] = useState(0);

  const userList = useMemo(() => (feature.data ?? []).filter((user) =>
    user.name.toLocaleLowerCase().includes(usernameFilter.toLocaleLowerCase()),
  ), [feature.data, usernameFilter]);

  return (
    <>
      <h1 className="title is-1 has-text-centered">Users</h1>
      <LoadFeedback feature={feature} label="members" />
      {feature.status === 'empty' && <p>No members found.</p>}
      <div className="field">
        <p className="control has-icons-left">
          <input
            className="input"
            type="text"
            placeholder="user name"
            value={usernameFilter}
            onChange={(e) =>
              setUsernameFilter(e.currentTarget.value.toLocaleLowerCase())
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
            <th>Rank</th>
            <th>Name</th>
            <th className="has-text-centered">Earned Points</th>
            <th className="has-text-centered">Nominations</th>
            <th className="has-text-centered">Nomination Wins</th>
            <th className="has-text-right">Nomination Win Rate</th>
          </tr>
        </thead>
        <tbody>
          {userList.slice(indexRange[0], indexRange[1]).map((x) => (
            <tr
              key={x.id}
              onClick={() => setSelectedUser(x)}
              className={classNames({
                'is-selected':
                  (selectedUser && x.id === selectedUser.id) ||
                  hovered === x.id,
              })}
              onMouseEnter={() => setHovered(x.id)}
              onMouseLeave={() => setHovered(0)}
            >
              <td>{x.rank}</td>
              <td>{x.name}</td>
              <td className="has-text-centered">{x.earnedPoints}</td>
              <td className="has-text-centered">{x.nominations}</td>
              <td className="has-text-centered">{x.wins}</td>
              <td className="has-text-right">{Math.floor(x.successRate)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination
        count={userList.length}
        onPageChange={setIndexRange}
      ></Pagination>

      <div
        className={classNames({
          modal: true,
          'is-active': selectedUser !== null,
        })}
      >
        <div
          className="modal-background"
          onClick={() => setSelectedUser(null)}
        ></div>
        <div className="modal-content">
          {selectedUser && <UserDisplay user={selectedUser}></UserDisplay>}
        </div>
        <button
          className="modal-close is-large"
          aria-label="close"
          onClick={() => setSelectedUser(null)}
        ></button>
      </div>
    </>
  );
});

export default Users;
