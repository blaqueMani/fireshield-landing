import { ApproachVector } from '@fireshield/alert-types';
import { bearingDeg, destinationPoint, haversineDistanceM } from './haversine';

export interface WindData {
  directionDeg: number; // direction wind is BLOWING FROM (meteorological convention)
  speedKmh: number;
  gustKmh?: number;
}

/**
 * Calculates the recommended approach vector for a drone approaching a target property.
 *
 * Key rule: approach FROM the downwind side so the drone is not flying into the fire
 * and can retreat quickly if conditions change.
 *
 * Wind direction convention: 0° = wind from North, 90° = wind from East.
 * The "downwind" side of a property is the side facing the direction the wind is going TO.
 */
export function calculateApproachVector(
  fireLat: number,
  fireLng: number,
  propertyLat: number,
  propertyLng: number,
  wind: WindData,
  standoffM = 200, // approach staging point distance from property
): ApproachVector {
  // Wind FROM direction → wind blows TOWARD the opposite bearing
  const windTowardDeg = (wind.directionDeg + 180) % 360;

  // Approach from the downwind side — stage on the side opposite the fire
  // but also accounting for wind: prefer the side where wind pushes drone away from fire
  const fireBearing = bearingDeg(propertyLat, propertyLng, fireLat, fireLng);

  // Weighted approach bearing: primarily downwind (safe retreat), slightly away from fire
  const approachBearing = (windTowardDeg * 0.7 + fireBearing * 0.3 + 180) % 360;

  const entryPoint = destinationPoint(propertyLat, propertyLng, approachBearing, standoffM);
  const distanceToProperty = haversineDistanceM(fireLat, fireLng, propertyLat, propertyLng);

  // Altitude: 30m for transit, descend to 15m for spray — return 30m as approach altitude
  const altitudeM = 30;

  // Rough estimate: average drone speed 40 km/h transit
  const distanceM = haversineDistanceM(entryPoint.lat, entryPoint.lng, propertyLat, propertyLng);
  const estimatedFlightSec = Math.round((distanceM / 1000 / 40) * 3600);

  return {
    bearing: (approachBearing + 180) % 360, // drone travels TOWARD property
    altitudeM,
    entryPoint,
    distanceM,
    estimatedFlightSec,
  };
}
