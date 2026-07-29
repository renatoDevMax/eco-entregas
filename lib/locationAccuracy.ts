/** Coordenadas com margem de erro de 100 m ou mais são descartadas. */
export const MAX_LOCATION_ACCURACY_METERS = 100;

export function isLocationAccurate(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value < MAX_LOCATION_ACCURACY_METERS
  );
}
