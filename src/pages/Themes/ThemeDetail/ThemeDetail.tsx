import { observer } from 'mobx-react-lite';
import { useParams, Navigate } from 'react-router-dom';
import { loadThemeDetail } from '../../../api/operations';
import { useFeature } from '../../../api/useFeature';
import { LoadFeedback } from '../../../api/LoadFeedback';
import { NominationType } from '../../../models/game';
import { ThemeHeader } from './ThemeHeader/ThemeHeader';
import { GotmThemeDetail } from './GotmThemeDetail/GotmThemeDetail';
import { RetrobitsThemeDetail } from './RetrobitsThemeDetail/RetrobitsThemeDetail';
import { RpgThemeDetail } from './RpgThemeDetail/RpgThemeDetail';
import { GotyThemeDetail } from './GotyThemeDetail/GotyThemeDetail';
import { GotwotypThemeDetail } from './GotwotypThemeDetail/GotwotypThemeDetail';

const ThemeDetail = observer(() => {
  const { themeId } = useParams<{ themeId: string }>();
  const themeIdNum = Number(themeId);
  const feature = useFeature(loadThemeDetail, themeIdNum);
  if (!themeId || !/^\d+$/.test(themeId) || !Number.isInteger(themeIdNum) || themeIdNum < 1 || themeIdNum > 2147483647) {
    return <Navigate to="/404" replace />;
  }
  if (feature.status !== 'success' && feature.status !== 'empty') {
    return <LoadFeedback feature={feature} label="theme details" />;
  }
  if (!feature.data) {
    return <Navigate to="/404" replace />;
  }
  const { theme, nominations } = feature.data;
  const renderThemeContent = () => {
    switch (theme.nomination_type) {
      case NominationType.GOTM:
        return <GotmThemeDetail nominations={nominations} />;
      case NominationType.RETROBIT:
        return <RetrobitsThemeDetail nominations={nominations} />;
      case NominationType.RPG:
        return <RpgThemeDetail nominations={nominations} />;
      case NominationType.GOTY:
        return <GotyThemeDetail nominations={nominations} />;
      case NominationType.GOTWOTY:
        return <GotwotypThemeDetail nominations={nominations} />;
      default:
        return <GotmThemeDetail nominations={nominations} />;
    }
  };

  return (
    <div className="container">
      <ThemeHeader theme={theme} />
      {renderThemeContent()}
    </div>
  );
});

export default ThemeDetail;
