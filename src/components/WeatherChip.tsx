import { displayTemp } from '../engine/units';
import { usePlan } from '../state/PlanContext';
import styles from './WeatherChip.module.css';

/** "53° · Clear / partly cloudy": the weather line shown on Plan. */
export function useWeatherText(): string {
  const { route, state } = usePlan();
  const weather = route.weather;
  const label = weather.label.replace(' — modelled fallback', '').replace(' — live', '');
  return `${weather.temp != null ? `${displayTemp(weather.temp, state.tempUnit)}° · ` : ''}${label}`;
}

export default function WeatherChip() {
  const text = useWeatherText();
  return (
    <div className={`weather-chip ${styles.modRoot}`} id="weatherChip">
      {text}
    </div>
  );
}
