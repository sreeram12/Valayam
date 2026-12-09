import { displayTemp } from '../engine/units';
import { usePlan } from '../state/PlanContext';
import styles from './WeatherChip.module.css';

void styles;

export default function WeatherChip() {
  const { route, state } = usePlan();
  const weather = route.weather;
  const label = weather.label.replace(' — modelled fallback', '').replace(' — live', '');
  return (
    <div className={`weather-chip ${styles.modRoot}`} id="weatherChip">
      {weather.temp != null ? `${displayTemp(weather.temp, state.tempUnit)}° · ` : ''}
      {label}
    </div>
  );
}
