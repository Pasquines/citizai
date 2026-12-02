// ZIP lookups live in shared/ so the server can fix locations saved as bare ZIPs.
export { territoryForZip, zipCodeToCityState, formatLocation, resolveLocationInput, isZipOnly, type TerritoryCode } from "@shared/zip-location"

export function parseLocation(location: string): { city: string; state: string } | null {
  const parts = location.split(',').map(p => p.trim())
  if (parts.length >= 2) {
    return {
      city: parts[0],
      state: parts[1]
    }
  }
  return null
}
