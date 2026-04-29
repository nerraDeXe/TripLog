const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const apiKey = process.env.FOURSQUARE_API_KEY;
    const lat = req.query.lat || '51.505';
    const lon = req.query.lon || '-0.09';
    const query = req.query.query ? `&query=${req.query.query}` : '';

    if (!apiKey) {
      return res.status(500).json({ error: 'Foursquare API key is missing' });
    }

    const response = await fetch(`https://api.foursquare.com/v3/places/search?ll=${lat},${lon}&limit=5${query}`, {
      headers: {
        'Authorization': apiKey,
        'accept': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Foursquare API returned ${response.status}`);
    }
    
    const data = await response.json();
    
    const places = data.results.map(place => ({
      fsq_id: place.fsq_id,
      name: place.name,
      address: place.location?.address || 'Address not available',
      distance: place.distance,
      category: place.categories?.[0]?.name || 'Uncategorized'
    }));

    res.json(places);
  } catch (error) {
    console.error('Places API Error:', error);
    res.status(500).json({ error: 'Failed to fetch places data' });
  }
});

module.exports = router;
