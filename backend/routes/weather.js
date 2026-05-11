const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const apiKey = process.env.OPENWEATHERMAP_API_KEY;
    const lat = req.query.lat || '51.505';
    const lon = req.query.lon || '-0.09';

    if (!apiKey || apiKey === 'your_openweathermap_api_key_here') {
      return res.status(500).json({ error: 'OpenWeatherMap API key is missing or invalid' });
    }

    const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`);
    if (!response.ok) {
      throw new Error(`Weather API returned ${response.status}`);
    }
    const data = await response.json();
    
    res.json({
  temperature: Math.round(data.main.temp),
  description: data.weather[0].description,
  icon: data.weather[0].icon,
  location: data.name,
  // New fields for your UI:
  feelsLike: Math.round(data.main.feels_like),
  humidity: data.main.humidity,
  windSpeed: data.wind.speed,
  visibility: data.visibility / 1000 // Convert meters to kilometers
});
  } catch (error) {
    console.error('Weather API Error:', error);
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
});

module.exports = router;
