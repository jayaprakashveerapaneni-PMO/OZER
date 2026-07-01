import { GeoPoint, ServiceArea } from "@ozer/shared-types";
import { distanceKm } from "@ozer/dispatch-core";

/**
 * FR-36: serviceable area directory. Production version is admin-managed
 * (Jira: OZER-14); this seed exists for local dev/testing and mirrors a
 * couple of the Bangalore neighborhoods listed on Snabbit's site.
 */
export const SERVICE_AREAS: ServiceArea[] = [
  {
    city: "Bangalore",
    areaName: "Koramangala",
    enabled: true,
    center: { lat: 12.9352, lng: 77.6146 },
    radiusKm: 5,
  },
  {
    city: "Bangalore",
    areaName: "Indiranagar",
    enabled: true,
    center: { lat: 12.9784, lng: 77.6408 },
    radiusKm: 5,
  },
  {
    city: "Bangalore",
    areaName: "Whitefield",
    enabled: false, // not yet launched
    center: { lat: 12.9698, lng: 77.75 },
    radiusKm: 6,
  },
];

export interface AreaCheckResult {
  serviceable: boolean;
  area?: ServiceArea;
}

/** FR-36: only allow booking where the address resolves to an enabled area. */
export function checkServiceableArea(pickup: GeoPoint): AreaCheckResult {
  for (const area of SERVICE_AREAS) {
    if (area.enabled && distanceKm(pickup, area.center) <= area.radiusKm) {
      return { serviceable: true, area };
    }
  }
  return { serviceable: false };
}
