import classNames from 'classnames';
import { Link } from 'react-router-dom';
import { NominationType, getThemeTypeDisplay } from '../../../models/game';
import { ApiThemeSummary } from '../../../api/operations';
import { displayDate } from '../../../api/dates';

interface ThemeDetailModalProps {
  theme: ApiThemeSummary | null;
  onClose: () => void;
}

const ThemeDetailModal = ({ theme, onClose }: ThemeDetailModalProps) => {
  return (
    <div className={classNames('modal', { 'is-active': theme })}>
      <div className="modal-background" onClick={onClose}></div>
      <div className="modal-content">
        {theme && (
          <div className="box">
            <h3 className="title is-4">{theme.title || 'Upcoming Theme'}</h3>
            <div className="content">
              <p>
                <strong>Type:</strong>{' '}
                {getThemeTypeDisplay(theme.nomination_type as NominationType)}
              </p>
              <p>
                <strong>Date:</strong>{' '}
                {theme.creation_date
                  ? displayDate(theme.creation_date)
                  : 'TBD'}
              </p>
              {theme.description && (
                <p>
                  <strong>Description:</strong> {theme.description}
                </p>
              )}
              <p>
                <strong>Nominations:</strong>{' '}
                {String(theme.nominationCount || 0)}
              </p>
            </div>
            <div className="field is-grouped is-grouped-centered mt-4">
              <div className="control">
                <Link
                  to={`/themes/${theme.id}`}
                  className="button is-primary"
                  onClick={onClose}
                >
                  <span className="icon">
                    <i className="fas fa-eye"></i>
                  </span>
                  <span>View Full Details</span>
                </Link>
              </div>
              <div className="control">
                <button className="button" onClick={onClose}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <button
        className="modal-close is-large"
        aria-label="close"
        onClick={onClose}
      ></button>
    </div>
  );
};

export default ThemeDetailModal;
