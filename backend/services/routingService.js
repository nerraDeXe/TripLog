let fetch;
if (typeof global.fetch === 'undefined') {
  fetch = require('node-fetch');
} else {
  fetch = global.fetch;
}

// OSRM (Open Source Routing Machine) - free service
const OSRM_URL = 'http://router.project-osrm.org/route/v1/driving';

/**
 * Get route distance and geometry between two points using OSRM
 * @param {number} fromLat - Starting latitude
 * @param {number} fromLon - Starting longitude
 * @param {number} toLat - Ending latitude
 * @param {number} toLon - Ending longitude
 * @returns {Promise<{distance: number, duration: number, geometry: array}>}
 */
const getRouteDistance = async (fromLat, fromLon, toLat, toLon) => {
  try {
    const url = `${OSRM_URL}/${fromLon},${fromLat};${toLon},${toLat}?steps=false&geometries=geojson&overview=full`;
    console.log('OSRM Request:', url);
    
    const response = await fetch(url, { timeout: 10000 });
    const data = await response.json();
    
    console.log('OSRM Response code:', data.code);

    if (data.code !== 'Ok') {
      console.error('OSRM Error:', data.code, data.message);
      return null;
    }

    if (!data.routes || !data.routes[0]) {
      console.error('OSRM No routes found');
      return null;
    }

    const route = data.routes[0];
    
    const durationSeconds = route.duration;
    const hours = Math.floor(durationSeconds / 3600);
    const minutes = Math.round((durationSeconds % 3600) / 60);

    return {
      distanceMeters: route.distance,
      distanceKm: (route.distance / 1000).toFixed(2),
      distanceMiles: ((route.distance / 1000) * 0.621371).toFixed(2),
      durationSeconds,
      durationMinutes: Math.round(durationSeconds / 60),
      durationHuman: `${hours}h ${minutes}m`,
      geometry: route.geometry?.coordinates?.map(coord => [coord[1], coord[0]]) || [] // [lat, lon] for Leaflet
    };
  } catch (err) {
    console.error('Routing service error:', err.message);
    return null;
  }
};

/**
 * Get multi-leg route for trip with multiple locations
 * @param {array} locations - Array of {lat, lon, name} objects
 * @returns {Promise<array>} Array of route segments
 */
const getMultiLocationRoute = async (locations) => {
  if (locations.length < 2) return [];
  
  const routes = [];
  
  for (let i = 0; i < locations.length - 1; i++) {
    const from = locations[i];
    const to = locations[i + 1];
    
    const route = await getRouteDistance(from.lat, from.lon, to.lat, to.lon);
    if (route) {
      routes.push({
        from: from.name,
        to: to.name,
        ...route
      });
    }
  }
  
  return routes;
};

module.exports = {
  getRouteDistance,
  getMultiLocationRoute
};
