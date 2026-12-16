import { useTranslation } from 'react-i18next';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { WEEKLY_TREND_DATA } from '../../mocks/dashboardData';

export function WeeklyTrendChart() {
  const { i18n } = useTranslation();
  const hi = i18n.language === 'hi';
  const days = WEEKLY_TREND_DATA.map(d => ({
    day: hi ? d.dayHi : d.day, healthy: d.healthy,
    diseased: d.rust + d.lateBlight + d.appleScab + d.earlyBlight,
  }));
  return <section className="cd-board-panel"><h2>{hi ? 'सात दिनों के स्कैन' : 'Scan Trend (Last 7 Days)'}</h2>
    <div style={{ height: 172 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={days} margin={{ left:-25, right:4, top:10, bottom:0 }}>
          <CartesianGrid vertical={false} opacity={0.22}/><XAxis dataKey="day" fontSize={11} tickLine={false}/><YAxis fontSize={11} tickLine={false} axisLine={false}/>
          <Tooltip contentStyle={{background:'var(--cd-surface)',borderColor:'var(--cd-line)',borderRadius:8}}/><Legend iconType="circle" wrapperStyle={{fontSize:11}}/>
          <Bar dataKey="healthy" name={hi ? 'स्वस्थ' : 'Healthy'} fill="#52815C" maxBarSize={12} radius={[2,2,0,0]}/>
          <Bar dataKey="diseased" name={hi ? 'रोग के संकेत' : 'Disease indicators'} fill="#D87749" maxBarSize={12} radius={[2,2,0,0]}/>
        </BarChart>
      </ResponsiveContainer>
    </div></section>;
}
