import { 
  Umbrella, AlertTriangle, Sun, UtensilsCrossed, Coffee as CoffeeIcon, 
  Hotel, Landmark, TreePine, Building, ShoppingBag, Film, Music, 
  Mountain, MapPin 
} from 'lucide-react';

// Helper: Calculate driving time with realistic city speeds (25-30 km/h)
export const calculateRealisticTravelTime = (distanceKm) => {
  if (!distanceKm || distanceKm <= 0) return 'N/A';
  const avgSpeedKmh = 28;
  const hours = distanceKm / avgSpeedKmh;
  const totalMinutes = Math.round(hours * 60);
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} hr`;
  return `${hrs}h ${mins}m`;
};

// Helper: Convert meters to km for visibility
export const convertVisibilityToKm = (visibilityMeters) => {
  if (!visibilityMeters || visibilityMeters <= 0) return 'N/A';
  return (visibilityMeters / 1000).toFixed(1);
};

// Helper: Get weather gradient based on condition
export const getWeatherGradient = (condition) => {
  const lowerCondition = condition?.toLowerCase() || '';
  if (lowerCondition.includes('rain') || lowerCondition.includes('shower')) {
    return 'linear-gradient(135deg, #1e3a5f 0%, #0f2b4a 100%)';
  }
  if (lowerCondition.includes('clear') || lowerCondition.includes('sun')) {
    return 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)';
  }
  if (lowerCondition.includes('cloud')) {
    return 'linear-gradient(135deg, #64748b 0%, #475569 100%)';
  }
  if (lowerCondition.includes('snow')) {
    return 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)';
  }
  return 'linear-gradient(135deg, #059669 0%, #047857 100%)';
};

// Helper: Get weather warning message
export const getWeatherWarning = (condition, temp) => {
  const lowerCondition = condition?.toLowerCase() || '';
  if (lowerCondition.includes('rain') || lowerCondition.includes('shower')) {
    return { icon: Umbrella, message: 'Bring an umbrella!', severity: 'warning' };
  }
  if (lowerCondition.includes('thunderstorm')) {
    return { icon: AlertTriangle, message: 'Thunderstorms expected - stay safe!', severity: 'danger' };
  }
  if (temp > 35) {
    return { icon: Sun, message: 'Very hot! Stay hydrated.', severity: 'warning' };
  }
  if (temp < 10) {
    return { icon: AlertTriangle, message: 'Cold weather - pack warm clothes!', severity: 'info' };
  }
  return null;
};

// Helper: Get category icon component
export const getCategoryIcon = (category) => {
  const lowerCat = category?.toLowerCase() || '';
  if (lowerCat.includes('restaurant') || lowerCat.includes('food')) return UtensilsCrossed;
  if (lowerCat.includes('cafe') || lowerCat.includes('coffee')) return CoffeeIcon;
  if (lowerCat.includes('hotel') || lowerCat.includes('lodging')) return Hotel;
  if (lowerCat.includes('museum') || lowerCat.includes('gallery')) return Landmark;
  if (lowerCat.includes('park') || lowerCat.includes('garden')) return TreePine;
  if (lowerCat.includes('attraction') || lowerCat.includes('landmark')) return Building;
  if (lowerCat.includes('shopping')) return ShoppingBag;
  if (lowerCat.includes('movie') || lowerCat.includes('theater')) return Film;
  if (lowerCat.includes('music') || lowerCat.includes('concert')) return Music;
  if (lowerCat.includes('beach')) return Umbrella;
  if (lowerCat.includes('mountain')) return Mountain;
  return MapPin;
};

// Helper: Get place summary (short name)
export const getPlaceSummary = (place) => {
  if (!place) return 'Unknown location';
  if (typeof place === 'string') return place.split(',')[0];
  const name = place.name || place.display_name || '';
  return name.split(',')[0];
};

// Distinct palette of colors for multi-leg route differentiation
export const ROUTE_COLORS = [
  '#3b82f6', // Blue
  '#ec4899', // Pink
  '#8b5cf6', // Purple
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#06b6d4', // Cyan
  '#f97316', // Orange
  '#6366f1', // Indigo
];

export const getRouteLegColor = (index) => {
  return ROUTE_COLORS[index % ROUTE_COLORS.length];
};

export const locationPhotoKey = (loc) =>
  `${Number(loc.lat).toFixed(5)}|${Number(loc.lon).toFixed(5)}|${String(loc.name || '').slice(0, 160)}`;

export async function fetchVenuePhotoForPin(loc) {
  const namePart = (loc.name || '').split(',')[0].trim();
  const q = new URLSearchParams({ lat: String(loc.lat), lon: String(loc.lon), name: namePart });
  const res = await fetch(`http://localhost:5000/api/places/venue-photo?${q}`);
  if (!res.ok) return null;
  return res.json();
}

// Create custom marker icons with category-specific colors
export const createCustomIcon = (color, number = null, category = null, highlighted = false) => {
  if (typeof window === 'undefined' || !window.L || !window.L.divIcon) return null;
  const L = window.L;
  
  let iconChar = '';
  let bgColor = color;
  let borderColor = 'white';
  let boxShadow = '0 2px 10px rgba(0,0,0,0.3)';
  
  if (category) {
    const lowerCat = category.toLowerCase();
    if (lowerCat.includes('restaurant')) {
      iconChar = '🍽️';
      bgColor = '#3b82f6';
    } else if (lowerCat.includes('cafe')) {
      iconChar = '☕';
      bgColor = '#8b5cf6';
    } else if (lowerCat.includes('museum')) {
      iconChar = '🏛️';
      bgColor = '#a855f7';
    } else if (lowerCat.includes('park')) {
      iconChar = '🌳';
      bgColor = '#22c55e';
    } else if (lowerCat.includes('hotel')) {
      iconChar = '🏨';
      bgColor = highlighted ? '#10b981' : '#ef4444';
      if (highlighted) {
        borderColor = '#d1fae5';
        boxShadow = '0 0 0 8px rgba(16,185,129,0.18)';
      }
    } else if (lowerCat.includes('attraction')) {
      iconChar = '🎯';
      bgColor = '#f59e0b';
    } else {
      iconChar = '📍';
    }
  } else {
    iconChar = number ? number.toString() : '📍';
  }
  
  const iconContent = iconChar;
  
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      background: ${bgColor};
      width: ${number ? '32px' : '36px'};
      height: ${number ? '32px' : '36px'};
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      font-size: ${number ? '14px' : '16px'};
      border: 3px solid ${borderColor};
      box-shadow: ${boxShadow};
      transition: transform 0.2s, box-shadow 0.2s;
      cursor: pointer;
    " class="marker-pin">${iconContent}</div>`,
    iconSize: [number ? 32 : 36, number ? 32 : 36],
    iconAnchor: [number ? 16 : 18, number ? 32 : 36],
    popupAnchor: [0, -18]
  });
};

// Calculate initial bearing between two points
export const calculateBearing = (lat1, lon1, lat2, lon2) => {
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const lat1Rad = (lat1 * Math.PI) / 180;
  const lat2Rad = (lat2 * Math.PI) / 180;

  const y = Math.sin(dLon) * Math.cos(lat2Rad);
  const x =
    Math.cos(lat1Rad) * Math.sin(lat2Rad) -
    Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);

  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
};

// Create a rotated arrow marker icon along the polyline path
export const createArrowIcon = (color, angle) => {
  if (typeof window === 'undefined' || !window.L || !window.L.divIcon) return null;
  const L = window.L;
  return L.divIcon({
    className: 'route-arrow-marker',
    html: `<div style="
      transform: rotate(${angle - 90}deg);
      color: ${color};
      font-size: 14px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      text-shadow: 0 1px 2px rgba(0,0,0,0.5);
    ">➤</div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  });
};

// Validate location helper (accept numeric strings from API/DB)
export const isValidLocation = (loc) => {
  if (!loc) return false;
  const lat = Number(loc.lat);
  const lon = Number(loc.lon);
  return !Number.isNaN(lat) &&
    !Number.isNaN(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180;
};

export async function ensureLocationPhotosLoaded(locs) {
  const out = [];
  for (const loc of locs) {
    if (!isValidLocation(loc)) continue;
    if (loc.photo) {
      out.push(loc);
      continue;
    }
    try {
      const data = await fetchVenuePhotoForPin(loc);
      if (data?.photo) {
        out.push({ ...loc, photo: data.photo, ...(data.fsq_id ? { fsq_id: data.fsq_id } : {}) });
      } else {
        out.push(loc);
      }
    } catch {
      out.push(loc);
    }
  }
  return out;
}

// Helper: Get consistent local YYYY-MM-DD string from any date format
export const getLocalDateString = (dateVal) => {
  if (!dateVal) return '';
  if (dateVal instanceof Date) {
    const y = dateVal.getFullYear();
    const m = String(dateVal.getMonth() + 1).padStart(2, '0');
    const d = String(dateVal.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const str = String(dateVal);
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[1]}-${match[2]}-${match[3]}`;
  }
  try {
    const dObj = new Date(dateVal);
    if (!isNaN(dObj.getTime())) {
      const y = dObj.getFullYear();
      const m = String(dObj.getMonth() + 1).padStart(2, '0');
      const d = String(dObj.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  } catch (e) {}
  return '';
};

// Helper: Format any date consistently in local timezone to full readable string
export const formatLocalDateReadable = (dateVal) => {
  const dateStr = getLocalDateString(dateVal);
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  const localDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
  return localDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
};

// Helper: Format any date consistently in local timezone to short readable string
export const formatLocalDateReadableShort = (dateVal) => {
  const dateStr = getLocalDateString(dateVal);
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  const localDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
  return localDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
};
