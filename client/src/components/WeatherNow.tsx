import { useQuery } from "@tanstack/react-query"
import { Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Sun, Thermometer, Wind, type LucideIcon } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"

type WeatherNowData = {
  temperature: number
  unit: string
  shortForecast: string
  isDaytime: boolean
  precipitationChance: number | null
  forecastUrl: string
}

/** Picks an icon from the NWS forecast words. */
export function weatherIcon(shortForecast: string, isDaytime: boolean): LucideIcon {
  const text = shortForecast.toLowerCase()
  if (/thunder|t-storm|tropical storm|hurricane/.test(text)) return CloudLightning
  if (/rain|shower|drizzle/.test(text)) return CloudRain
  if (/snow|sleet|flurr|ice/.test(text)) return CloudSnow
  if (/fog|haze|smoke|mist|dust/.test(text)) return CloudFog
  if (/wind|breezy|blustery/.test(text)) return Wind
  if (/partly|mostly sunny|mostly clear/.test(text)) return isDaytime ? CloudSun : CloudMoon
  if (/cloud|overcast/.test(text)) return Cloud
  if (/sunny|clear|fair/.test(text)) return isDaytime ? Sun : Moon
  return Thermometer
}

/** Temperature and sky for the reader's saved place, from the NWS hourly forecast. */
export default function WeatherNow({ language }: { language?: string | null }) {
  const ui = useInterfaceCopy(language)
  const { data } = useQuery<{ weather: WeatherNowData | null }>({
    queryKey: ["/api/weather/now"],
    staleTime: 10 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
  })
  const weather = data?.weather
  if (!weather) return null

  const Icon = weatherIcon(weather.shortForecast, weather.isDaytime)
  const rain = weather.precipitationChance != null && weather.precipitationChance > 0
    ? ui(`${weather.precipitationChance}% chance of rain`, `${weather.precipitationChance}% de probabilidad de lluvia`)
    : null
  const details = [weather.shortForecast, rain].filter(Boolean).join(" · ")

  return (
    <a
      href={weather.forecastUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex shrink-0 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      title={`${details} · ${ui("National Weather Service forecast", "Pronóstico del Servicio Nacional de Meteorología")}`}
      data-testid="weather-now"
    >
      <span aria-hidden="true" className="mr-1">·</span>
      <Icon className="h-4 w-4" aria-hidden="true" />
      <span>{weather.temperature}°{weather.unit}</span>
      <span className="sr-only">
        <span lang="en">{weather.shortForecast}</span>{rain ? `, ${rain}` : ""}. {ui("National Weather Service forecast, opens in a new tab", "Pronóstico del Servicio Nacional de Meteorología, se abre en una pestaña nueva")}
      </span>
    </a>
  )
}
