// Bounding box for Western Cape Province, South Africa
// Used to filter NASA FIRMS queries to relevant region
export const WESTERN_CAPE_BBOX = {
  minLat: -34.8,
  maxLat: -31.5,
  minLng: 17.8,
  maxLng: 23.0,
} as const;

// Cape Peninsula South — primary pilot zone
export const CAPE_PENINSULA_SOUTH_BBOX = {
  minLat: -34.25,
  maxLat: -33.9,
  minLng: 18.3,
  maxLng: 18.5,
} as const;

export function bboxToFirmsString(bbox: typeof WESTERN_CAPE_BBOX): string {
  return `${bbox.minLng},${bbox.minLat},${bbox.maxLng},${bbox.maxLat}`;
}

export function isWithinBbox(
  lat: number,
  lng: number,
  bbox: typeof WESTERN_CAPE_BBOX,
): boolean {
  return (
    lat >= bbox.minLat &&
    lat <= bbox.maxLat &&
    lng >= bbox.minLng &&
    lng <= bbox.maxLng
  );
}
