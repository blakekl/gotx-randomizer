import { observer } from 'mobx-react-lite';
import { Statistic } from '../../api/operations';
import { useStatisticsData } from './useStatisticsTab';
import Chart from './Chart';

const ApiChart = observer(({ data, title, name }: { data: Statistic; title: string; name: string }) => {
  const rows = useStatisticsData()[data] ?? [];
  return <section aria-label={title}>
    {rows.length === 0 && <p>No data for {title}.</p>}
    <Chart data={rows} title={title} name={name} />
  </section>;
});
export default ApiChart;
