import type { Coordinates, ModeId, PlanState, WeatherInfo } from '../types';
import { withTimeout } from './net';

export function effectiveWeather(state: PlanState): WeatherInfo {
  if (state.weatherMode === 'clear') return { cond: 'clear', label: 'Clear & calm (simulated)', temp: 19, windKmh: 8, precip: 0, source: 'Simulated' };
  if (state.weatherMode === 'rain') return { cond: 'rain', label: 'Rain (simulated)', temp: 13, windKmh: 18, precip: 4.2, source: 'Simulated' };
  if (state.weatherMode === 'wind') return { cond: 'wind', label: 'High wind (simulated)', temp: 16, windKmh: 46, precip: 0, source: 'Simulated' };
  if (state.liveWeather) return state.liveWeather;
  return {
    cond: 'clear',
    label: 'Clear — modelled fallback',
    temp: 18,
    windKmh: 10,
    precip: 0,
    source: `Modelled fallback — live weather ${state.liveWeatherStatus}`,
  };
}

export function weatherSpeedFactor(state: PlanState, modeKey: ModeId): number {
  const weather = effectiveWeather(state);
  let factor = 1;
  if (weather.cond === 'rain') factor = modeKey === 'walk' ? 0.82 : 0.88;
  if (weather.cond === 'wind') factor = modeKey === 'walk' ? 0.94 : modeKey === 'ebike' ? 0.9 : 0.82;
  if (weather.cond === 'storm') factor = 0.75;
  if ((weather.windKmh ?? 0) >= 35 && weather.cond !== 'wind') factor *= 0.9;
  return factor;
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m: number;
    weather_code: number;
    wind_speed_10m: number;
    precipitation?: number;
  };
}

/**
 * WMO weather code (Open-Meteo `weather_code`) → planner condition.
 * Thunderstorms (95–99) are checked first: they used to fall into the
 * `>= 85` snow branch, so 'storm' was unreachable.
 */
export function weatherCondition(code: number, windKmh: number): WeatherInfo['cond'] {
  if (code >= 95) return 'storm';
  if ((code >= 51 && code <= 67) || (code >= 71 && code <= 77) || (code >= 80 && code <= 86)) return 'rain';
  if (windKmh >= 35) return 'wind';
  return 'clear';
}

export async function loadLiveWeather(start: Coordinates, signal?: AbortSignal): Promise<WeatherInfo> {
  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${start.lat}&longitude=${start.lng}&current=temperature_2m,weather_code,wind_speed_10m,precipitation&timezone=auto`,
    { signal: withTimeout(signal) },
  );
  if (!response.ok) throw new Error(`weather ${response.status}`);
  const json = (await response.json()) as OpenMeteoResponse;
  if (!json.current) throw new Error('no current');
  const cond = weatherCondition(json.current.weather_code, json.current.wind_speed_10m);
  const labelMap: Record<WeatherInfo['cond'], string> = {
    clear: 'Clear / partly cloudy',
    rain: 'Rain / showers',
    wind: 'High wind',
    storm: 'Thunderstorm',
  };
  return {
    cond,
    label: `${labelMap[cond] || 'Live weather'} — live`,
    temp: json.current.temperature_2m,
    windKmh: json.current.wind_speed_10m,
    precip: json.current.precipitation || 0,
    source: 'Live · Open-Meteo',
  };
}
