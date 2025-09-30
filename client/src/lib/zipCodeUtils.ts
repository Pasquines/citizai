// Utility function to convert zip code to city and state
export async function zipCodeToCityState(zipCode: string): Promise<{ city: string; state: string } | null> {
  try {
    // Use the free Zippopotamus API for zip code lookup
    const response = await fetch(`https://api.zippopotam.us/us/${zipCode}`);
    
    if (!response.ok) {
      console.error('Zip code not found');
      return null;
    }
    
    const data = await response.json();
    
    if (data.places && data.places.length > 0) {
      return {
        city: data.places[0]['place name'],
        state: data.places[0]['state']
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching zip code data:', error);
    return null;
  }
}

// Format location string from city and state
export function formatLocation(city: string, state: string): string {
  return `${city}, ${state}`;
}

// Parse location string to get city and state
export function parseLocation(location: string): { city: string; state: string } | null {
  const parts = location.split(',').map(p => p.trim());
  if (parts.length >= 2) {
    return {
      city: parts[0],
      state: parts[1]
    };
  }
  return null;
}
