import axios from 'axios';

export interface WindData {
  directionDeg: number;
  speedKmh: number;
  gustKmh?: number;
  source: string;
  recordedAt: string;
}

// Open-Meteo is a free, no-auth weather API — perfect for MVP
// Lat/lng are the fire location; we get the nearest grid point
export async function fetchWindData(lat: number, lng: number): Promise<WindData> {
  try {
    const response = await axios.get('https://api.open-meteo.com/v1/forecast', {
      params: {
        latitude: lat,
        longitude: lng,
        current: 'wind_speed_10m,wind_direction_10m,wind_gusts_10m',
        wind_speed_unit: 'kmh',
        timezone: 'Africa/Johannesburg',
        forecast_days: 1,
      },
      timeout: 10_000,
    });

    const current = response.data?.current;
    if (!current) throw new Error('No current weather data');

    return {
      directionDeg: current.wind_direction_10m,
      speedKmh: current.wind_speed_10m,
      gustKmh: current.wind_gusts_10m,
      source: 'open-meteo',
      recordedAt: new Date().toISOString(),
    };
  } catch {
    // Fallback: Cape Town prevailing wind — SE in summer, NW in winter
    const month = new Date().getMonth();
    const fallbackDir = month >= 9 || month <= 3 ? 135 : 315; // SE summer, NW winter
    return {
      directionDeg: fallbackDir,
      speedKmh: 20,
      source: 'fallback-prevailing',
      recordedAt: new Date().toISOString(),
    };
  }
}
