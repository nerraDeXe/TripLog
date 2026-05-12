const express = require('express');
const router = express.Router();

const FSQ_VERSION = '20231010';

function photoUrlFromFsqItem(photo) {
  if (!photo?.prefix || !photo?.suffix) return null;
  return `${photo.prefix}original${photo.suffix}`;
}

function photoFromVenue(venue) {
  if (!venue?.photos?.groups?.length) return null;
  for (const g of venue.photos.groups) {
    if (g.items?.length) return photoUrlFromFsqItem(g.items[0]);
  }
  return null;
}

/** Best-effort: photo for a map pin. Prefer venues/explore + venuePhotos=1 (includes item.photo).
 *  Avoid venues/{id}/photos — it often returns 402 credits_exhausted on free / low-quota accounts. */
async function resolveVenuePhoto(lat, lon, name, clientId, clientSecret) {
  const auth = `client_id=${encodeURIComponent(clientId)}&client_secret=${encodeURIComponent(clientSecret)}&v=${FSQ_VERSION}`;
  const queryName = (name || '').split(',')[0].trim().slice(0, 100);

  const exploreUrl =
    `https://api.foursquare.com/v2/venues/explore?ll=${lat},${lon}&radius=1200&limit=20&venuePhotos=1&${auth}` +
    (queryName ? `&query=${encodeURIComponent(queryName)}` : '');

  const exploreRes = await fetch(exploreUrl, { headers: { accept: 'application/json' } });
  if (!exploreRes.ok) return { photo: null, fsq_id: null };
  const exData = await exploreRes.json();
  if (exData.meta?.code && exData.meta.code !== 200) {
    return { photo: null, fsq_id: null };
  }

  const items = exData.response?.groups?.[0]?.items || [];
  if (!items.length) {
    return resolveVenuePhotoSearchOnly(lat, lon, queryName, auth);
  }

  const scoreItem = (it) => {
    const venue = it.venue;
    if (!venue) return -999;
    const n = (venue.name || '').toLowerCase();
    const q = queryName.toLowerCase();
    let score = 0;
    if (it.photo || photoFromVenue(venue)) score += 10;
    if (queryName) {
      if (q && n.includes(q.slice(0, Math.min(24, q.length)))) score += 6;
      if (q && q.includes(n.slice(0, Math.min(16, n.length || 0)))) score += 4;
    }
    if (venue.location?.distance != null) score += Math.max(0, 4 - venue.location.distance / 400);
    return score;
  };

  let best = items[0];
  let bestScore = scoreItem(best);
  for (const it of items) {
    const s = scoreItem(it);
    if (s > bestScore) {
      bestScore = s;
      best = it;
    }
  }

  const venue = best?.venue;
  if (!venue) return { photo: null, fsq_id: null };

  let photoUrl = null;
  if (best.photo) {
    photoUrl = `${best.photo.prefix}original${best.photo.suffix}`;
  } else {
    photoUrl = photoFromVenue(venue);
  }

  if (photoUrl) {
    return { photo: photoUrl, fsq_id: venue.id || null };
  }

  return resolveVenuePhotoSearchOnly(lat, lon, queryName, auth);
}

/** Fallback: venues/search (usually no photos; no /photos call to avoid credit errors). */
async function resolveVenuePhotoSearchOnly(lat, lon, queryName, auth) {
  let searchUrl = `https://api.foursquare.com/v2/venues/search?ll=${lat},${lon}&radius=800&limit=10&${auth}`;
  if (queryName) searchUrl += `&query=${encodeURIComponent(queryName)}`;

  const searchRes = await fetch(searchUrl, { headers: { accept: 'application/json' } });
  if (!searchRes.ok) return { photo: null, fsq_id: null };
  const data = await searchRes.json();
  if (data.meta?.code && data.meta.code !== 200) {
    return { photo: null, fsq_id: null };
  }
  const venues = data.response?.venues || [];
  if (!venues.length) return { photo: null, fsq_id: null };

  let venue = venues[0];
  if (queryName) {
    const q = queryName.toLowerCase();
    let best = venue;
    let bestScore = -1;
    for (const v of venues) {
      const n = (v.name || '').toLowerCase();
      let score = 0;
      if (q && n.includes(q.slice(0, Math.min(24, q.length)))) score += 4;
      if (q && q.includes(n.slice(0, Math.min(16, n.length || 0)))) score += 2;
      if (v.location?.distance != null) score += Math.max(0, 5 - v.location.distance / 200);
      if (score > bestScore) {
        bestScore = score;
        best = v;
      }
    }
    venue = best;
  }

  const photoUrl = photoFromVenue(venue);
  return { photo: photoUrl, fsq_id: venue.id || null };
}

// @route GET /api/places/venue-photo
// @desc  Resolve a representative Foursquare photo for lat/lon (optional place name for disambiguation)
router.get('/venue-photo', async (req, res) => {
  try {
    const clientId = process.env.FOURSQUARE_CLIENT_ID;
    const clientSecret = process.env.FOURSQUARE_CLIENT_SECRET;
    const lat = parseFloat(String(req.query.lat).trim());
    const lon = parseFloat(String(req.query.lon).trim());
    const name = req.query.name || '';

    if (!clientId || !clientSecret) {
      return res.status(503).json({ error: 'Foursquare is not configured', photo: null, fsq_id: null });
    }
    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      return res.status(400).json({ error: 'Valid lat and lon are required', photo: null, fsq_id: null });
    }

    const result = await resolveVenuePhoto(lat, lon, name, clientId, clientSecret);
    res.json(result);
  } catch (error) {
    console.error('venue-photo error:', error.message);
    res.status(500).json({ error: error.message, photo: null, fsq_id: null });
  }
});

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
    const version = FSQ_VERSION;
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
    res.status(500).json({ error: error.message || 'Places request failed' });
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
