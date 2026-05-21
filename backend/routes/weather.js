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

router.get('/forecast', async (req, res) => {
  try {
    const apiKey = process.env.OPENWEATHERMAP_API_KEY;
    const lat = req.query.lat || '51.505';
    const lon = req.query.lon || '-0.09';

    if (!apiKey || apiKey === 'your_openweathermap_api_key_here') {
      return res.status(500).json({ error: 'OpenWeatherMap API key is missing or invalid' });
    }

    const response = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`);
    if (!response.ok) {
      throw new Error(`Forecast API returned ${response.status}`);
    }
    const data = await response.json();
    
    // Group by day
    const dailyData = {};
    data.list.forEach(item => {
      const date = item.dt_txt.split(' ')[0];
      if (!dailyData[date]) {
        dailyData[date] = {
          date,
          temps: [],
          descriptions: [],
          icons: []
        };
      }
      dailyData[date].temps.push(item.main.temp);
      dailyData[date].descriptions.push(item.weather[0].description);
      dailyData[date].icons.push(item.weather[0].icon);
    });

    const forecast = Object.values(dailyData).map(day => {
      // Find mode of icons and descriptions, and avg temp (or max/min)
      return {
        date: day.date,
        temp: Math.round(day.temps.reduce((a, b) => a + b, 0) / day.temps.length),
        description: day.descriptions[Math.floor(day.descriptions.length / 2)],
        icon: day.icons[Math.floor(day.icons.length / 2)].replace('n', 'd') // Prefer day icons
      };
    }).slice(0, 5); // next 5 days

    res.json({ forecast, location: data.city.name });
  } catch (error) {
    console.error('Forecast API Error:', error);
    res.status(500).json({ error: 'Failed to fetch forecast data' });
  }
});

module.exports = router;
