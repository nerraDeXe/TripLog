const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const clientId = process.env.FOURSQUARE_CLIENT_ID;
    const clientSecret = process.env.FOURSQUARE_CLIENT_SECRET;
    const lat = req.query.lat || '51.505';
    const lon = req.query.lon || '-0.09';

    if (!clientId || !clientSecret) {
      throw new Error('Foursquare Client ID or Client Secret is missing in .env');
    }

    // Using Foursquare V2 API
    const version = '20231010';
    const query = req.query.query;
    
    // If we have a query but no lat/lon, we use intent=global for a global search
    // Otherwise we use 'll' for a nearby search
    let url;
    if (query && !req.query.lat) {
      url = `https://api.foursquare.com/v2/venues/search?intent=global&query=${encodeURIComponent(query)}&client_id=${clientId}&client_secret=${clientSecret}&v=${version}&limit=10`;
    } else {
      const radius = req.query.radius || '5000';
      const offset = req.query.offset || '0';
      url = `https://api.foursquare.com/v2/venues/explore?ll=${lat},${lon}&client_id=${clientId}&client_secret=${clientSecret}&v=${version}&limit=10&offset=${offset}&radius=${radius}&venuePhotos=1${query ? `&query=${encodeURIComponent(query)}` : ''}`;
    }

    const response = await fetch(url, {
      headers: {
        'accept': 'application/json'
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Foursquare API returned ${response.status}: ${errorText}`);
    }
    
    const data = await response.json();
    
    if (!data.response) {
      return res.json([]);
    }

    let items = [];
    if (data.response.venues) {
      // From venues/search
      items = data.response.venues.map(v => ({ venue: v }));
    } else if (data.response.groups && data.response.groups.length > 0) {
      // From venues/explore
      items = data.response.groups[0].items;
    }

    const places = items.map(item => {
      const venue = item.venue;
      let photoUrl = null;
      // Explore API provides item.photo, Search API usually doesn't in one go
      if (item.photo) {
        photoUrl = `${item.photo.prefix}original${item.photo.suffix}`;
      } else if (venue.photos && venue.photos.groups && venue.photos.groups.length > 0 && venue.photos.groups[0].items.length > 0) {
        const photo = venue.photos.groups[0].items[0];
        photoUrl = `${photo.prefix}original${photo.suffix}`;
      }
      
      return {
        fsq_id: venue.id,
        name: venue.name,
        address: venue.location?.address || venue.location?.formattedAddress?.[0] || 'Address not available',
        distance: venue.location?.distance,
        category: venue.categories?.[0]?.name || 'Uncategorized',
        lat: venue.location?.lat,
        lon: venue.location?.lng,
        photo: photoUrl,
        description: item.tips && item.tips.length > 0 ? item.tips[0].text : null
      };
    });

    res.json(places);
  } catch (error) {
    console.error('Places API Error:', error.message);
  }
});
// @route GET /api/places/wiki
// @desc  Get Wikipedia summary for a location name
router.get('/wiki', async (req, res) => {
  try {
    const query = req.query.q;
    if (!query) return res.json({ error: 'No query provided' });

    const searchUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`;
    const response = await fetch(searchUrl);
    
    if (!response.ok) {
      // Try a search fallback
      const searchFallback = await fetch(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=1&format=json`);
      const fallbackData = await searchFallback.json();
      if (fallbackData[1] && fallbackData[1].length > 0) {
        const title = fallbackData[1][0];
        const retryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
        const retryRes = await fetch(retryUrl);
        if (retryRes.ok) {
          const retryData = await retryRes.json();
          return res.json({
            title: retryData.title,
            summary: retryData.extract || 'No summary available.',
            image: retryData.thumbnail?.source || null,
            url: retryData.content_urls?.desktop?.page || null,
            source: 'wiki'
          });
        }
      }
      return res.json({ title: query, summary: 'No Wikipedia article found.', image: null, url: null, source: 'wiki' });
    }

    const data = await response.json();
    res.json({
      title: data.title,
      summary: data.extract || 'No summary available.',
      image: data.thumbnail?.source || null,
      url: data.content_urls?.desktop?.page || null,
      source: 'wiki'
    });
  } catch (error) {
    console.error('Wiki API Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
