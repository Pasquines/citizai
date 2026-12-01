// ZIP code → "City, State". Zippopotam.us keeps the territories under their own
// country codes, so a territory ZIP sent to /us/ comes back 404.
const TERRITORIES = {
  pr: "Puerto Rico",
  vi: "US Virgin Islands",
  gu: "Guam",
  mp: "Northern Mariana Islands",
  as: "American Samoa",
} as const
export type TerritoryCode = keyof typeof TERRITORIES

/** Which territory a ZIP belongs to, from the USPS ranges. */
export function territoryForZip(zip: string): TerritoryCode | null {
  if (!/^\d{5}$/.test(zip)) return null
  const n = Number(zip)
  if ((n >= 600 && n <= 799) || (n >= 900 && n <= 999)) return "pr"
  if (n >= 800 && n <= 899) return "vi"
  if (n >= 96910 && n <= 96932) return "gu"
  if (n >= 96950 && n <= 96952) return "mp"
  if (n === 96799) return "as"
  return null
}

export async function zipCodeToCityState(zipCode: string): Promise<{ city: string; state: string } | null> {
  const zip = zipCode.trim()
  const territory = territoryForZip(zip)
  try {
    const response = await fetch(`https://api.zippopotam.us/${territory ?? "us"}/${zip}`)
    if (response.ok) {
      const data = await response.json()
      const place = data.places?.[0]
      // Territory records carry codes like "Pr" in the state field; use the real name.
      if (place) return { city: place["place name"], state: territory ? TERRITORIES[territory] : place.state }
    }
  } catch { /* fall through */ }
  // Lookup failed, but a territory ZIP still tells us where the reader is.
  return territory ? { city: "", state: TERRITORIES[territory] } : null
}

export function formatLocation(city: string, state: string): string {
  return city ? `${city}, ${state}` : state
}

/** Turns a typed ZIP into "City, State"; anything else is returned as typed. */
export async function resolveLocationInput(value: string): Promise<string> {
  const text = value.trim()
  if (!/^\d{5}$/.test(text)) return text
  const result = await zipCodeToCityState(text)
  return result ? formatLocation(result.city, result.state) : text
}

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
