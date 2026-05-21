import { useState, useEffect } from 'react';
import { Sun, Cloud, CloudRain, AlertTriangle, Umbrella } from 'lucide-react';
import { isValidLocation, convertVisibilityToKm, getWeatherGradient, getWeatherWarning } from '../utils/tripHelpers';

export const useWeather = (locations) => {
  const [weatherData, setWeatherData] = useState({});
  const [weatherLoading, setWeatherLoading] = useState(false);

  useEffect(() => {
    const fetchWeather = async () => {
      const validLocations = locations.filter(isValidLocation);
      if (validLocations.length === 0) return;
      setWeatherLoading(true);
      const weatherResults = {};
      
      for (const loc of validLocations) {
        try {
          const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,weather_code,precipitation,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`);
          const data = await res.json();
          
          const getWeatherIcon = (code) => {
            if (code === 0) return { icon: Sun, label: 'Clear sky', color: '#fbbf24' };
            if (code <= 3) return { icon: Cloud, label: 'Partly cloudy', color: '#94a3b8' };
            if (code >= 51 && code <= 67) return { icon: CloudRain, label: 'Rainy', color: '#60a5fa' };
            if (code >= 71 && code <= 77) return { icon: Cloud, label: 'Snow', color: '#e0f2fe' };
            if (code >= 95) return { icon: CloudRain, label: 'Thunderstorm', color: '#ef4444' };
            return { icon: Cloud, label: 'Cloudy', color: '#94a3b8' };
          };
          
          let weatherInfo = null;

          if (loc.date && data.daily) {
            const forecastDate = new Date(loc.date).toISOString().split('T')[0];
            const dateIndex = data.daily.time.findIndex(d => d === forecastDate);

            if (dateIndex !== -1) {
              const weatherCode = data.daily.weather_code[dateIndex];
              const weather = getWeatherIcon(weatherCode);
              const tempMax = data.daily.temperature_2m_max[dateIndex];
              const tempMin = data.daily.temperature_2m_min[dateIndex];

              weatherInfo = {
                isForecast: true,
                temp: `${Math.round(tempMax)}°/${Math.round(tempMin)}°`,
                tempMax,
                tempMin,
                condition: weather.label,
                icon: weather.icon,
                color: weather.color,
                gradient: getWeatherGradient(weather.label),
                warning: getWeatherWarning(weather.label, tempMax)
              };
            }
          }

          if (!weatherInfo) { // Fallback to current weather
            const weather = getWeatherIcon(data.current?.weather_code || 0);
            const visibilityKm = convertVisibilityToKm(data.current?.visibility);
            weatherInfo = {
              isForecast: false,
              temp: data.current?.temperature_2m,
              condition: weather.label,
              icon: weather.icon,
              color: weather.color,
              precipitation: data.current?.precipitation,
              visibility: visibilityKm,
              gradient: getWeatherGradient(weather.label),
              warning: getWeatherWarning(weather.label, data.current?.temperature_2m)
            };
          }
          weatherResults[loc.name] = weatherInfo;
        } catch (err) {
          console.error('Weather fetch error:', err);
        }
      }
      
      setWeatherData(weatherResults);
      setWeatherLoading(false);
    };
    
    fetchWeather();
  }, [locations]);

  return { weatherData, weatherLoading };
};
