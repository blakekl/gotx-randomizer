import { observer } from 'mobx-react-lite';
import { loadStatistic, Statistic } from '../../api/operations';
import { useFeature } from '../../api/useFeature';
import { LoadFeedback } from '../../api/LoadFeedback';
import Chart from './Chart';

const ApiChart = observer(({ data, title, name }: { data: Statistic; title: string; name: string }) => {
  const feature = useFeature(loadStatistic, data);
  return <section aria-label={title}>
    <LoadFeedback feature={feature} label={title} />
    {feature.status === 'empty' && <p>No data for {title}.</p>}
    <Chart data={feature.data ?? []} title={title} name={name} />
  </section>;
});
export default ApiChart;
