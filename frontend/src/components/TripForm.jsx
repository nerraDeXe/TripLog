import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  MapPin, Search, Plus, Trash2, Hotel, Save, X, Compass, ExternalLink, 
  Info, Calendar, CheckCircle, Navigation, Heart, ArrowLeft, ArrowRight, 
  Car, CloudRain, Sun, Cloud, Loader, Download, 
  Moon, Coffee, Utensils, Camera, LocateFixed, GripVertical, Users, 
  Share2, AlertTriangle, Umbrella, Clock, UtensilsCrossed, Coffee as CoffeeIcon,
  Building, TreePine, Landmark, Mountain, Eye, Thermometer, Droplets,
  Star, Map as MapIcon, RefreshCw, Film, Music, ShoppingBag, 
  Bike, Bus, Train, Plane, Ship, Wifi, Battery, Briefcase, 
  Sparkles, Award, Gift, Bell, Settings, Home, Globe, Lock,
  Mail, Phone, Printer, Save as SaveIcon, Trash, Edit, PlusCircle,
  MinusCircle, AlertCircle, HelpCircle, ChevronDown, ChevronUp,
  ChevronLeft, ChevronRight, Menu, MoreHorizontal, MoreVertical,
  Copy, Link, LogOut, User, Shield, Database, Cloud as CloudIcon,
  Wind, Sunrise, Sunset, Moon as MoonIcon, List
} from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

// Helper: Calculate driving time with realistic city speeds (25-30 km/h)
const calculateRealisticTravelTime = (distanceKm) => {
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
const convertVisibilityToKm = (visibilityMeters) => {
  if (!visibilityMeters || visibilityMeters <= 0) return 'N/A';
  return (visibilityMeters / 1000).toFixed(1);
};

// Helper: Get weather gradient based on condition
const getWeatherGradient = (condition) => {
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
const getWeatherWarning = (condition, temp) => {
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
const getCategoryIcon = (category) => {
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
const getPlaceSummary = (place) => {
  if (!place) return 'Unknown location';
  if (typeof place === 'string') return place.split(',')[0];
  const name = place.name || place.display_name || '';
  return name.split(',')[0];
};

const locationPhotoKey = (loc) =>
  `${Number(loc.lat).toFixed(5)}|${Number(loc.lon).toFixed(5)}|${String(loc.name || '').slice(0, 160)}`;

async function fetchVenuePhotoForPin(loc) {
  const namePart = (loc.name || '').split(',')[0].trim();
  const q = new URLSearchParams({ lat: String(loc.lat), lon: String(loc.lon), name: namePart });
  const res = await fetch(`http://localhost:5000/api/places/venue-photo?${q}`);
  if (!res.ok) return null;
  return res.json();
}

// Custom Marker with Tooltip component
const CustomMarkerWithTooltip = ({ position, icon, children, tooltipContent, onClick, onAddToDestinations, onSaveToFavorites, isFavorite }) => {
  const [showTooltip, setShowTooltip] = useState(false);
  
  return (
    <Marker 
      position={position}
      icon={icon}
      eventHandlers={{
        mouseover: () => setShowTooltip(true),
        mouseout: () => setShowTooltip(false),
        click: onClick
      }}
    >
      {showTooltip && (
        <Tooltip 
          permanent={false} 
          direction="top" 
          offset={[0, -20]}
          opacity={0.95}
          className="custom-tooltip"
        >
          <div style={{ 
            padding: '8px 12px', 
            minWidth: '200px',
            maxWidth: '280px',
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
            border: '1px solid #e2e8f0',
            fontSize: '0.8rem'
          }}>
            {tooltipContent}
            <div style={{ 
              display: 'flex', 
              gap: '8px', 
              marginTop: '10px',
              borderTop: '1px solid #e2e8f0',
              paddingTop: '8px'
            }}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToDestinations();
                }}
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  backgroundColor: 'var(--primary-color)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '0.7rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px'
                }}
              >
                <PlusCircle size={12} /> Add
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSaveToFavorites();
                }}
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  backgroundColor: isFavorite ? '#fbbf24' : '#f1f5f9',
                  color: isFavorite ? 'white' : '#64748b',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '0.7rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px'
                }}
              >
                <Heart size={12} fill={isFavorite ? 'white' : 'none'} /> {isFavorite ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>
        </Tooltip>
      )}
      {children}
    </Marker>
  );
};

const RecenterMap = ({ location }) => {
  const map = useMap();
  useEffect(() => {
    if (location && location.length === 2 && location[0] && location[1]) {
      map.flyTo([location[0], location[1]], 13, { duration: 1.5 });
    }
  }, [location, map]);
  return null;
};

// Create custom marker icons with category-specific colors
const createCustomIcon = (color, number = null, category = null) => {
  if (typeof L === 'undefined' || !L.divIcon) return null;
  
  let iconChar = '';
  let bgColor = color;
  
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
      bgColor = '#ef4444';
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
      border: 3px solid white;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3);
      transition: transform 0.2s, box-shadow 0.2s;
      cursor: pointer;
    " class="marker-pin">${iconContent}</div>`,
    iconSize: [number ? 32 : 36, number ? 32 : 36],
    iconAnchor: [number ? 16 : 18, number ? 32 : 36],
    popupAnchor: [0, -18]
  });
};

// Validate location helper (accept numeric strings from API/DB)
const isValidLocation = (loc) => {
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

async function ensureLocationPhotosLoaded(locs) {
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

const TripForm = ({ trip, onSave, onCancel, initialLocation, explorePlaces, selectedNearbyPlace, setSelectedNearbyPlace }) => {
  const { formatDistance, isDarkMode, toggleDarkMode } = useSettings();

  const headerSecondaryBtn = {
    background: isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--bg-color)',
    border: '1px solid var(--panel-border)',
    borderRadius: '8px',
    padding: '8px 12px',
    color: 'var(--text-color)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '0.9rem',
  };
  
  // FIXED: Only load saved data if there's no trip prop (new trip) AND we're not editing
  // Also don't load saved data if this is a new trip - start fresh!
  const loadSavedData = () => {
    // DON'T load saved data for new trips - this was causing the default trips to appear
    if (!trip) {
      return null;
    }
    try {
      const savedTrip = localStorage.getItem('currentTrip');
      if (savedTrip && trip && trip._id === JSON.parse(savedTrip)?._id) {
        const parsed = JSON.parse(savedTrip);
        if (parsed.locations) {
          parsed.locations = parsed.locations.filter(isValidLocation);
        }
        return parsed;
      }
    } catch (err) {
      console.error('Error loading saved trip:', err);
    }
    return null;
  };
  
  const savedData = loadSavedData();
  
  // Get valid initial location
  const getValidInitialLocation = () => {
    if (savedData?.locations?.length > 0 && isValidLocation(savedData.locations[0])) {
      return [savedData.locations[0].lat, savedData.locations[0].lon];
    }
    if (trip?.locations?.length > 0 && isValidLocation(trip.locations[0])) {
      return [trip.locations[0].lat, trip.locations[0].lon];
    }
    if (initialLocation && initialLocation.length === 2 && initialLocation[0] && initialLocation[1]) {
      return initialLocation;
    }
    return [3.1390, 101.6869];
  };
  
  // FIXED: Initialize with empty values for new trip (not savedData)
  const [name, setName] = useState(() => {
    if (trip?.name) return trip.name;
    if (savedData?.name) return savedData.name;
    return '';
  });
  
  const [locations, setLocations] = useState(() => {
    if (trip?.locations?.length > 0) return trip.locations.filter(isValidLocation);
    if (savedData?.locations?.length > 0) return savedData.locations.filter(isValidLocation);
    return [];
  });
  
  const [startDate, setStartDate] = useState(() => {
    if (trip?.startDate) return new Date(trip.startDate).toISOString().split('T')[0];
    if (savedData?.startDate) return savedData.startDate;
    return '';
  });
  
  const [endDate, setEndDate] = useState(() => {
    if (trip?.endDate) return new Date(trip.endDate).toISOString().split('T')[0];
    if (savedData?.endDate) return savedData.endDate;
    return '';
  });
  
  const [accommodations, setAccommodations] = useState(() => {
    if (trip?.accommodations?.length > 0) return trip.accommodations.filter(isValidLocation);
    if (savedData?.accommodations?.length > 0) return savedData.accommodations.filter(isValidLocation);
    return [];
  });
  
  const [notes, setNotes] = useState(() => {
    if (trip?.notes) return trip.notes;
    if (savedData?.notes) return savedData.notes;
    return '';
  });
  
  const [checklist, setChecklist] = useState(() => {
    if (trip?.checklist?.length > 0) return trip.checklist;
    if (savedData?.checklist?.length > 0) return savedData.checklist;
    return [];
  });
  
  const [itinerary, setItinerary] = useState(() => {
    if (trip?.itinerary?.length > 0) return trip.itinerary;
    if (savedData?.itinerary?.length > 0) return savedData.itinerary;
    return [];
  });
  
  const [status, setStatus] = useState(() => {
    if (trip?.status) return trip.status;
    if (savedData?.status) return savedData.status;
    return 'Upcoming';
  });
  
  const [activeTab, setActiveTab] = useState('locations');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notification, setNotification] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [weatherData, setWeatherData] = useState({});
  const [travelTimes, setTravelTimes] = useState({});
  const [searchAlongRoute, setSearchAlongRoute] = useState(false);
  const [routeBufferPlaces, setRouteBufferPlaces] = useState([]);
  const [showTimelineView, setShowTimelineView] = useState(true);
  const [restaurants, setRestaurants] = useState([]);
  const [attractions, setAttractions] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [mapType, setMapType] = useState('default');
  const [mapReady, setMapReady] = useState(false);
  const [draggedItemIndex, setDraggedItemIndex] = useState(null);
  const [hoveredMarker, setHoveredMarker] = useState(null);
  const [totalDistance, setTotalDistance] = useState(0);
  const [shareableLink, setShareableLink] = useState(null);
  const [stayDurations, setStayDurations] = useState({});

  // Autosave state
  const [draftId, setDraftId] = useState(trip?._id || null);
  const [isSaving, setIsSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const autosaveTimerRef = useRef(null);
  const saveLockRef = useRef(false);
  const locationPhotoEnrichKeysRef = useRef(new Set());

  // Search state
  const [searchQuery, setSearchQuery] = useState(selectedNearbyPlace?.name || '');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [mapCenter, setMapCenter] = useState(getValidInitialLocation);
  const searchTimerRef = useRef(null);
  const itinTimerRefs = useRef({});
  
  // Explore state
  const [localExplorePlaces, setLocalExplorePlaces] = useState(explorePlaces || []);
  const [showExplorePlaces, setShowExplorePlaces] = useState(true);
  const [exploreRange, setExploreRange] = useState('5000');
  const [exploreOffset, setExploreOffset] = useState(0);
  const [exploreLoading, setExploreLoading] = useState(false);
  const [exploreHasMore, setExploreHasMore] = useState(true);
  const [exploreCategory, setExploreCategory] = useState('all');
  const [exploreNotice, setExploreNotice] = useState(null);

  // Itinerary place search state
  const [itinSearchQuery, setItinSearchQuery] = useState({});
  const [itinSearchResults, setItinSearchResults] = useState({});
  const [itinSearchLoading, setItinSearchLoading] = useState({});
  
  // Hotels state
  const [hotelResults, setHotelResults] = useState([]);
  const [searchingHotels, setSearchingHotels] = useState(false);
  const [hotelLoading, setHotelLoading] = useState(false);

  // Detail modal state
  const [detailModal, setDetailModal] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Favorites state
  const [favorites, setFavorites] = useState(() => {
    if (trip?.favorites?.length > 0) return trip.favorites;
    if (savedData?.favorites?.length > 0) return savedData.favorites;
    return [];
  });
  const [showPackingTemplates, setShowPackingTemplates] = useState(false);
  const [packingTemplates, setPackingTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [distanceData, setDistanceData] = useState({});
  const [calculatingDistance, setCalculatingDistance] = useState(null);
  const [routeGeometries, setRouteGeometries] = useState({});
  const [showRouteOnMap, setShowRouteOnMap] = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Add selected nearby place to locations if provided
  useEffect(() => {
    if (selectedNearbyPlace && selectedNearbyPlace.lat && selectedNearbyPlace.lon) {
      const exists = locations.some(loc => 
        Math.abs(loc.lat - selectedNearbyPlace.lat) < 0.0001 && 
        Math.abs(loc.lon - selectedNearbyPlace.lon) < 0.0001
      );
      if (!exists) {
        const newLoc = {
          name: selectedNearbyPlace.name,
          lat: selectedNearbyPlace.lat,
          lon: selectedNearbyPlace.lon,
          ...(selectedNearbyPlace.photo ? { photo: selectedNearbyPlace.photo } : {}),
          ...(selectedNearbyPlace.fsq_id ? { fsq_id: selectedNearbyPlace.fsq_id } : {}),
        };
        setLocations([...locations, newLoc]);
        setMapCenter([newLoc.lat, newLoc.lon]);
        showNotification(`Added "${getPlaceSummary(newLoc)}" to destinations`);
      }
      // Clear the selected place so it doesn't get added again
      if (setSelectedNearbyPlace) {
        setSelectedNearbyPlace(null);
      }
    }
  }, [selectedNearbyPlace]);

  const calculateTotalDistance = () => {
    if (status !== 'Completed') return 0;
    let total = 0;
    for (let i = 0; i < locations.length - 1; i++) {
      const dist = distanceData[`${i}-${i+1}`];
      if (dist && dist.km) {
        total += dist.km;
      }
    }
    return total;
  };

  const handleDragStart = (e, index) => {
    setDraggedItemIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, dropIndex) => {
    e.preventDefault();
    const dragIndex = draggedItemIndex;
    if (dragIndex === null || dragIndex === dropIndex) return;
    
    const newLocations = [...locations];
    const [draggedItem] = newLocations.splice(dragIndex, 1);
    newLocations.splice(dropIndex, 0, draggedItem);
    setLocations(newLocations);
    setDraggedItemIndex(null);
    setDirty(true);
    
    if (showRouteOnMap) {
      setTimeout(() => {
        recalculateAllDistances();
      }, 100);
    }
    
    showNotification('Destinations reordered!', 'success');
  };

  const recalculateAllDistances = async () => {
    const validLocs = locations.filter(isValidLocation);
    if (validLocs.length < 2) return;
    
    for (let i = 0; i < validLocs.length - 1; i++) {
      setCalculatingDistance(`${i}-${i+1}`);
      const dist = await calculateDistance(validLocs[i], validLocs[i + 1], i);
      if (dist) {
        setDistanceData(prev => ({ ...prev, [`${i}-${i+1}`]: dist }));
        if (dist.geometry) {
          setRouteGeometries(prev => ({ ...prev, [`route-${i}-${i+1}`]: dist.geometry }));
        }
      }
    }
    setCalculatingDistance(null);
    showNotification('Routes updated!', 'success');
  };

  const generateShareableLink = () => {
    const tripData = {
      name,
      locations: locations.filter(isValidLocation),
      startDate,
      endDate,
      accommodations: accommodations.filter(isValidLocation),
      notes,
      status
    };
    const encoded = btoa(JSON.stringify(tripData));
    const link = `${window.location.origin}/shared-trip/${encoded}`;
    setShareableLink(link);
    navigator.clipboard.writeText(link);
    showNotification('Shareable link copied to clipboard!', 'success');
  };

  // FIXED: Only autosave if we're editing an existing trip OR if we have a name
  useEffect(() => {
    const saveToLocalStorage = () => {
      // Don't autosave empty new trips
      if (!trip && !name && locations.length === 0) {
        return;
      }
      const tripData = {
        _id: trip?._id,
        name,
        locations: locations.filter(isValidLocation),
        startDate,
        endDate,
        accommodations: accommodations.filter(isValidLocation),
        notes,
        checklist,
        itinerary,
        status,
        favorites,
        stayDurations
      };
      localStorage.setItem('currentTrip', JSON.stringify(tripData));
      setLastSaved(new Date());
      setDirty(false);
    };
    
    const timer = setTimeout(() => {
      if (dirty && (trip || name || locations.length > 0)) {
        saveToLocalStorage();
      }
    }, 2000);
    
    return () => clearTimeout(timer);
  }, [name, locations, startDate, endDate, accommodations, notes, checklist, itinerary, status, favorites, stayDurations, dirty, trip]);

  useEffect(() => {
    setDirty(true);
  }, [name, locations, startDate, endDate, accommodations, notes, checklist, itinerary, status, favorites, stayDurations]);

  useEffect(() => {
    const checkLeaflet = () => {
      if (typeof L !== 'undefined' && window.L && L.divIcon) {
        setMapReady(true);
      } else {
        setTimeout(checkLeaflet, 100);
      }
    };
    checkLeaflet();
  }, []);

  useEffect(() => {
    const total = calculateTotalDistance();
    setTotalDistance(total);
  }, [distanceData, status, locations]);

  useEffect(() => {
    const fetchWeather = async () => {
      const validLocations = locations.filter(isValidLocation);
      if (validLocations.length === 0) return;
      setWeatherLoading(true);
      const weatherResults = {};
      
      for (const loc of validLocations) {
        try {
          const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,weather_code,precipitation,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min`);
          const data = await res.json();
          
          const getWeatherIcon = (code) => {
            if (code === 0) return { icon: Sun, label: 'Clear sky', color: '#fbbf24' };
            if (code <= 3) return { icon: Cloud, label: 'Partly cloudy', color: '#94a3b8' };
            if (code >= 51 && code <= 67) return { icon: CloudRain, label: 'Rainy', color: '#60a5fa' };
            if (code >= 95) return { icon: CloudRain, label: 'Thunderstorm', color: '#ef4444' };
            return { icon: Cloud, label: 'Cloudy', color: '#94a3b8' };
          };
          
          const weather = getWeatherIcon(data.current?.weather_code || 0);
          const visibilityKm = convertVisibilityToKm(data.current?.visibility);
          
          weatherResults[loc.name] = {
            temp: data.current?.temperature_2m,
            condition: weather.label,
            icon: weather.icon,
            color: weather.color,
            precipitation: data.current?.precipitation,
            visibility: visibilityKm,
            gradient: getWeatherGradient(weather.label),
            warning: getWeatherWarning(weather.label, data.current?.temperature_2m)
          };
        } catch (err) {
          console.error('Weather fetch error:', err);
        }
      }
      
      setWeatherData(weatherResults);
      setWeatherLoading(false);
    };
    
    fetchWeather();
  }, [locations]);

  useEffect(() => {
    const calculateTravelTimes = async () => {
      const validLocations = locations.filter(isValidLocation);
      if (validLocations.length < 2) return;
      const times = {};
      
      for (let i = 0; i < validLocations.length - 1; i++) {
        const from = validLocations[i];
        const to = validLocations[i + 1];
        try {
          const res = await fetch(`http://localhost:5000/api/trips/distance/calculate?fromLat=${from.lat}&fromLon=${from.lon}&toLat=${to.lat}&toLon=${to.lon}`);
          const data = await res.json();
          const distanceKm = data.distance?.km || 0;
          const realisticTime = calculateRealisticTravelTime(distanceKm);
          
          times[`${i}-${i+1}`] = {
            duration: realisticTime,
            km: distanceKm,
            rawDuration: data.distance?.estimatedDrivingTime || 'N/A'
          };
        } catch (err) {
          console.error('Travel time error:', err);
        }
      }
      
      setTravelTimes(times);
    };
    
    calculateTravelTimes();
  }, [locations]);

  useEffect(() => {
    const fetchAdditionalPlaces = async () => {
      const validLocations = locations.filter(isValidLocation);
      if (validLocations.length === 0) return;
      
      const allRestaurants = [];
      const allAttractions = [];
      
      for (const loc of validLocations.slice(0, 3)) {
        try {
          const restaurantsRes = await fetch(`http://localhost:5000/api/places?lat=${loc.lat}&lon=${loc.lon}&query=restaurant&radius=1000`);
          const restaurantsData = await restaurantsRes.json();
          if (restaurantsData && !restaurantsData.error && Array.isArray(restaurantsData)) {
            const validRestaurants = restaurantsData.filter(p => p.lat && p.lon).slice(0, 3);
            allRestaurants.push(...validRestaurants);
          }
          
          const attractionsRes = await fetch(`http://localhost:5000/api/places?lat=${loc.lat}&lon=${loc.lon}&query=attraction&radius=1000`);
          const attractionsData = await attractionsRes.json();
          if (attractionsData && !attractionsData.error && Array.isArray(attractionsData)) {
            const validAttractions = attractionsData.filter(p => p.lat && p.lon).slice(0, 3);
            allAttractions.push(...validAttractions);
          }
        } catch (err) {
          console.error('Fetch additional places error:', err);
        }
      }
      
      setRestaurants(allRestaurants.slice(0, 8));
      setAttractions(allAttractions.slice(0, 8));
    };
    
    fetchAdditionalPlaces();
  }, [locations]);

  const fetchAlongRoute = async () => {
    if (locations.length < 2 || !routeGeometries) return;
    setHotelLoading(true);
    try {
      const allPlaces = [];
      const routePoints = Object.values(routeGeometries).flat();
      
      for (const point of routePoints.slice(0, 10)) {
        const res = await fetch(`http://localhost:5000/api/places?lat=${point[0]}&lon=${point[1]}&radius=500`);
        const data = await res.json();
        if (data && !data.error && Array.isArray(data)) {
          allPlaces.push(...data.slice(0, 3));
        }
      }
      
      const uniquePlaces = Array.from(new Map(allPlaces.map(p => [p.name, p])).values());
      setRouteBufferPlaces(uniquePlaces.slice(0, 15));
    } catch (err) {
      console.error('Route search error:', err);
    } finally {
      setHotelLoading(false);
    }
  };
  
  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  useEffect(() => {
    locations.forEach((loc) => {
      if (!isValidLocation(loc) || loc.photo) return;
      const key = locationPhotoKey(loc);
      if (locationPhotoEnrichKeysRef.current.has(key)) return;
      locationPhotoEnrichKeysRef.current.add(key);
      fetchVenuePhotoForPin(loc)
        .then((data) => {
          if (!data?.photo) return;
          setLocations((prev) =>
            prev.map((l) =>
              locationPhotoKey(l) === key && !l.photo
                ? { ...l, photo: data.photo, ...(data.fsq_id ? { fsq_id: data.fsq_id } : {}) }
                : l
            )
          );
        })
        .catch(() => {
          locationPhotoEnrichKeysRef.current.delete(key);
        });
    });
  }, [locations]);

  const addLocationFromMarker = (place) => {
    if (!place || !place.lat || !place.lon) {
      showNotification('Invalid location data', 'error');
      return;
    }
    
    const exists = locations.some(loc => 
      Math.abs(loc.lat - place.lat) < 0.0001 && Math.abs(loc.lon - place.lon) < 0.0001
    );
    
    if (exists) {
      showNotification(`"${getPlaceSummary(place)}" is already in your destinations`, 'warning');
      return;
    }
    
    const newLoc = { 
      name: place.name || place.display_name, 
      lat: place.lat, 
      lon: place.lon 
    };
    setLocations([...locations, newLoc]);
    setMapCenter([newLoc.lat, newLoc.lon]);
    showNotification(`Added "${getPlaceSummary(newLoc)}" to destinations`);
  };

  const exportToPDF = async () => {
    setIsExporting(true);
    try {
      const element = document.getElementById('trip-content');
      if (!element) throw new Error('Content element not found');
      const canvas = await html2canvas(element, { scale: 2, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`${name || 'trip'}-itinerary.pdf`);
      showNotification('PDF exported successfully!');
    } catch (err) {
      console.error('PDF export error:', err);
      showNotification('Failed to export PDF', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const openDetailModal = async (place) => {
    setDetailLoading(true);
    setDetailModal({ name: place.name, loading: true });
    try {
      const placeName = getPlaceSummary(place);
      const res = await fetch(`http://localhost:5000/api/places/wiki?q=${encodeURIComponent(placeName)}`);
      const data = await res.json();
      setDetailModal({ ...data, name: place.name, source: 'wiki', loading: false, lat: place.lat, lon: place.lon });
    } catch (err) {
      console.error('Detail fetch error:', err);
      setDetailModal({ name: place.name, summary: 'Could not load details.', source: 'error', loading: false });
    } finally {
      setDetailLoading(false);
    }
  };

  const fetchExplorePlaces = (offset = 0, append = false) => {
    const validLocations = locations.filter(isValidLocation);
    if (validLocations.length === 0) {
      setExploreLoading(false);
      return;
    }
    const lastLoc = validLocations[validLocations.length - 1];
    if (!lastLoc.lat || !lastLoc.lon) {
      setExploreLoading(false);
      return;
    }
    setExploreLoading(true);
    if (!append) {
      setExploreNotice(null);
    }
    fetch(`http://localhost:5000/api/places?lat=${lastLoc.lat}&lon=${lastLoc.lon}&radius=${exploreRange}&offset=${offset}`)
      .then(async (res) => {
        let data;
        try {
          data = await res.json();
        } catch {
          data = null;
        }
        if (!res.ok) {
          const msg =
            (data && typeof data.error === 'string' && data.error) ||
            `Could not load nearby places (${res.status}).`;
          if (!append) {
            setLocalExplorePlaces([]);
          }
          setExploreNotice(msg);
          setShowExplorePlaces(true);
          setExploreHasMore(false);
          return;
        }
        if (!Array.isArray(data)) {
          if (!append) {
            setLocalExplorePlaces([]);
          }
          setExploreNotice('Could not load nearby places.');
          setShowExplorePlaces(true);
          setExploreHasMore(false);
          return;
        }
        let filteredData = data;
        if (exploreCategory !== 'all') {
          filteredData = data.filter(p => p.category?.toLowerCase().includes(exploreCategory.toLowerCase()));
        }
        filteredData = filteredData.filter(p => p.lat && p.lon);
        filteredData = filteredData.map(p => ({
          ...p,
          markerCategory: p.category?.toLowerCase().includes('restaurant') ? 'restaurant' :
                          p.category?.toLowerCase().includes('cafe') ? 'cafe' :
                          p.category?.toLowerCase().includes('museum') ? 'museum' :
                          p.category?.toLowerCase().includes('park') ? 'park' :
                          p.category?.toLowerCase().includes('hotel') ? 'hotel' : 'attraction'
        }));
        if (append) {
          setLocalExplorePlaces(prev => [...prev, ...filteredData]);
          if (filteredData.length > 0) {
            setExploreNotice(null);
          }
        } else {
          setLocalExplorePlaces(filteredData);
          if (filteredData.length === 0) {
            setExploreNotice(
              data.length === 0
                ? 'No nearby places were found for this location.'
                : 'No places match this category. Try "All" or another category.'
            );
          } else {
            setExploreNotice(null);
          }
        }
        setShowExplorePlaces(true);
        setExploreHasMore(data.length >= 10);
      })
      .catch((err) => {
        console.error('Dynamic Explore Error', err);
        if (!append) {
          setLocalExplorePlaces([]);
        }
        setExploreNotice('Could not load nearby places. Check your connection and try again.');
        setShowExplorePlaces(true);
        setExploreHasMore(false);
      })
      .finally(() => setExploreLoading(false));
  };

  useEffect(() => {
    if (locations.length > 0) {
      setExploreOffset(0);
      setExploreLoading(true);
      fetchExplorePlaces(0, false);
    }
  }, [locations, exploreRange, exploreCategory]);

  useEffect(() => {
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = Math.abs(end - start);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      
      if (diffDays > 0 && diffDays !== itinerary.length) {
        const newItinerary = [];
        for (let i = 1; i <= diffDays; i++) {
          const date = new Date(start);
          date.setDate(start.getDate() + i - 1);
          
          const existingDay = itinerary.find(day => day.day === i);
          newItinerary.push({
            day: i,
            date: date,
            description: existingDay ? existingDay.description : '',
            places: existingDay ? existingDay.places || [] : []
          });
        }
        setItinerary(newItinerary);
      }
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetch('http://localhost:5000/api/packing-templates')
      .then(res => res.json())
      .then(data => setPackingTemplates(data))
      .catch(err => console.error('Failed to load packing templates', err));
  }, []);

  const calculateDistance = async (fromLoc, toLoc, index) => {
    try {
      const res = await fetch(`http://localhost:5000/api/trips/distance/calculate?fromLat=${fromLoc.lat}&fromLon=${fromLoc.lon}&toLat=${toLoc.lat}&toLon=${toLoc.lon}`);
      if (!res.ok) {
        console.error('Distance API error:', res.status, res.statusText);
        return null;
      }
      const data = await res.json();
      
      const distObj = data.distance;
      
      if (distObj?.geometry && Array.isArray(distObj.geometry) && distObj.geometry.length > 0) {
        setRouteGeometries(prev => ({
          ...prev,
          [`route-${index}-${index+1}`]: distObj.geometry
        }));
      }
      
      return {
        km: distObj.km,
        miles: distObj.miles,
        meters: distObj.meters,
        distanceMeters: distObj.meters,
        estimatedDrivingTime: calculateRealisticTravelTime(distObj.km),
        durationSeconds: distObj.durationSeconds,
        geometry: distObj.geometry
      };
    } catch (err) {
      console.error('Distance calculation error:', err);
      return null;
    }
  };

  const handleLocationSearch = async (query) => {
    const q = query || searchQuery;
    if (!q || q.length < 2) { setSearchResults([]); return; }
    setSearchLoading(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=8&addressdetails=1`);
      const data = await res.json();
      setSearchResults(data);
    } catch (err) {
      console.error("OSM Search Error", err);
    } finally {
      setSearchLoading(false);
    }
  };

  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!searchQuery || searchQuery.length < 2) { setSearchResults([]); return; }
    searchTimerRef.current = setTimeout(() => handleLocationSearch(searchQuery), 400);
    return () => clearTimeout(searchTimerRef.current);
  }, [searchQuery]);

  const addLocation = (loc) => {
    const newLoc = { name: loc.display_name, lat: parseFloat(loc.lat), lon: parseFloat(loc.lon) };
    setLocations([...locations, newLoc]);
    setMapCenter([newLoc.lat, newLoc.lon]);
    setSearchResults([]);
    setSearchQuery('');
    showNotification(`Added "${getPlaceSummary(newLoc)}" to destinations`);
  };

  const removeLocation = (index) => {
    const newLocs = [...locations];
    const removed = newLocs.splice(index, 1);
    setLocations(newLocs);
    showNotification(`Removed "${getPlaceSummary(removed[0])}" from destinations`, 'info');
  };

  const addLocationToFavorites = (loc) => {
    if (!draftId && !name) {
      showNotification('Please save your trip first before saving favorites', 'warning');
      return;
    }
    const favorite = { 
      placeId: `${loc.lat}-${loc.lon}`, 
      name: loc.name, 
      lat: loc.lat, 
      lon: loc.lon,
      category: 'saved_location'
    };
    if (!favorites.find(f => f.placeId === favorite.placeId)) {
      setFavorites([...favorites, favorite]);
      showNotification(`Added "${getPlaceSummary(loc)}" to favorites`);
    }
  };

  const handleHotelSearch = async () => {
    const validLocations = locations.filter(isValidLocation);
    if (validLocations.length === 0) return showNotification("Please add at least one location first to find hotels nearby.", 'warning');
    setSearchingHotels(true);
    const primaryLoc = validLocations[0];
    try {
      const res = await fetch(`http://localhost:5000/api/places?lat=${primaryLoc.lat}&lon=${primaryLoc.lon}&query=hotel`);
      const data = await res.json();
      setHotelResults(data);
    } catch (err) {
      console.error("Hotel Search Error", err);
    } finally {
      setSearchingHotels(false);
    }
  };

  const addHotel = (hotel) => {
    if (!hotel.lat || !hotel.lon) return;
    setAccommodations([...accommodations, { name: hotel.name, address: hotel.address, fsq_id: hotel.fsq_id, lat: hotel.lat, lon: hotel.lon }]);
    setHotelResults([]);
    showNotification(`Added "${hotel.name}" to accommodations`);
  };

  const removeHotel = (index) => {
    const newAcc = [...accommodations];
    const removed = newAcc.splice(index, 1);
    setAccommodations(newAcc);
    showNotification(`Removed "${removed[0].name}" from accommodations`, 'info');
  };

  const handleSave = async () => {
    if (!name || !startDate || !endDate) {
      showNotification("Please fill in the Trip Name, Start Date, and End Date before saving.", 'warning');
      return;
    }
    const validLocs = locations.filter(isValidLocation);
    setIsSaving(true);
    try {
      const withPhotos = await ensureLocationPhotosLoaded(validLocs);
      setLocations(withPhotos);
      const tripData = {
        name,
        locations: withPhotos,
        startDate,
        endDate,
        accommodations: accommodations.filter(isValidLocation),
        notes,
        checklist,
        itinerary,
        status,
        favorites,
        stayDurations,
      };
      await onSave(tripData);
      localStorage.removeItem('currentTrip');
      setLastSaved(new Date());
      setDirty(false);
      showNotification(`Trip "${name}" saved successfully!`);
    } catch (err) {
      console.error(err);
      showNotification(err.message || 'Failed to save trip', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const getChecklistProgress = () => {
    if (checklist.length === 0) return 0;
    const completed = checklist.filter(item => item.checked).length;
    return (completed / checklist.length) * 100;
  };

  const getMapUrl = () => {
    if (mapType === 'satellite') {
      // Esri World Imagery — works with Leaflet ({y}/{x} order per ArcGIS tile scheme)
      return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    }
    if (mapType === 'terrain') {
      // Official OpenTopoMap endpoint (no {s}. subdomain — those hosts often fail)
      return 'https://tile.opentopomap.org/{z}/{x}/{y}.png';
    }
    if (isDarkMode) {
      return 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
    }
    return 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
  };

  const getMapAttribution = () => {
    if (mapType === 'satellite') {
      return 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community';
    }
    if (mapType === 'terrain') {
      return 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)';
    }
    return '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';
  };

  const getMarkerColorByCategory = (category) => {
    switch(category) {
      case 'restaurant': return '#3b82f6';
      case 'cafe': return '#8b5cf6';
      case 'museum': return '#a855f7';
      case 'park': return '#22c55e';
      case 'hotel': return '#ef4444';
      default: return '#f59e0b';
    }
  };

  const tabs = [
    { id: 'locations', label: 'Places', icon: MapPin },
    { id: 'itinerary', label: 'Itinerary', icon: Calendar },
    { id: 'packing', label: 'Packing', icon: CheckCircle },
    { id: 'hotels', label: 'Hotels', icon: Hotel },
    { id: 'notes', label: 'Notes', icon: Info },
  ];

  // Build tooltip content for a place
  const buildTooltipContent = (place, category, weather, stayDuration, isFav) => {
    const CategoryIcon = getCategoryIcon(category);
    const placeName = getPlaceSummary(place);
    const fullAddress = place.name || place.display_name || '';
    
    return (
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            background: getMarkerColorByCategory(category),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white'
          }}>
            <CategoryIcon size={16} />
          </div>
          <div>
            <div style={{ fontWeight: 'bold', fontSize: '0.85rem', color: '#1e293b' }}>{placeName}</div>
            <div style={{ fontSize: '0.65rem', color: '#64748b' }}>{category || 'Location'}</div>
          </div>
        </div>
        
        {fullAddress && fullAddress !== placeName && (
          <div style={{ fontSize: '0.7rem', color: '#475569', marginBottom: '8px', wordBreak: 'break-word' }}>
            {fullAddress}
          </div>
        )}
        
        {weather && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '4px 8px',
            background: weather.gradient || '#f1f5f9',
            borderRadius: '8px',
            marginBottom: '8px',
            color: weather.gradient ? 'white' : '#1e293b'
          }}>
            {React.createElement(weather.icon, { size: 14 })}
            <span style={{ fontSize: '0.7rem' }}>{weather.temp}°C • {weather.condition}</span>
            {weather.visibility && weather.visibility !== 'N/A' && (
              <span style={{ fontSize: '0.65rem', display: 'flex', alignItems: 'center', gap: '2px' }}>
                <Eye size={10} /> {weather.visibility}km
              </span>
            )}
          </div>
        )}
        
        {stayDuration && (
          <div style={{ fontSize: '0.7rem', color: 'var(--primary-color)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} /> Stay: {stayDuration}
          </div>
        )}
      </div>
    );
  };

  if (!mapReady) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        background: 'var(--bg-color)'
      }}>
        <div style={{ textAlign: 'center', color: 'white' }}>
          <div style={{ width: '48px', height: '48px', border: '3px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
          <p>Loading map...</p>
        </div>
      </div>
    );
  }

  const updateItinSearch = (idx, query) => {
    setItinSearchQuery({ ...itinSearchQuery, [idx]: query });
    if (itinTimerRefs.current[idx]) clearTimeout(itinTimerRefs.current[idx]);
    
    itinTimerRefs.current[idx] = setTimeout(async () => {
      if (!query || query.length < 2) {
        setItinSearchResults({ ...itinSearchResults, [idx]: [] });
        return;
      }
      setItinSearchLoading({ ...itinSearchLoading, [idx]: true });
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5`);
        const data = await res.json();
        setItinSearchResults({ ...itinSearchResults, [idx]: data });
      } catch (err) {
        console.error("Itinerary search error:", err);
      } finally {
        setItinSearchLoading({ ...itinSearchLoading, [idx]: false });
      }
    }, 400);
  };

  const addItinPlace = (idx, place) => {
    const newItin = [...itinerary];
    if (!newItin[idx].places) newItin[idx].places = [];
    newItin[idx].places.push({
      name: place.display_name,
      lat: parseFloat(place.lat),
      lon: parseFloat(place.lon)
    });
    setItinerary(newItin);
    setItinSearchQuery({ ...itinSearchQuery, [idx]: '' });
    setItinSearchResults({ ...itinSearchResults, [idx]: [] });
  };

  const applyPackingTemplate = (templateId) => {
    const template = packingTemplates.find(t => t.id === templateId);
    if (template && template.items) {
      const newItems = template.items.map(item => ({ name: item, checked: false }));
      setChecklist([...checklist, ...newItems]);
    }
    setShowPackingTemplates(false);
    showNotification(`Added ${template?.items?.length || 0} items from template`);
  };

  return (
    <div style={{ 
      display: 'flex', 
      height: '100vh', 
      overflow: 'hidden',
      background: 'var(--bg-color)',
      gap: '16px',
      boxSizing: 'border-box',
      alignItems: 'stretch',
    }}>
      {/* Sidebar — match dashboard widget (.panel) treatment */}
      <div
        className="panel"
        style={{
        width: sidebarCollapsed ? '60px' : '480px',
        backgroundColor: 'var(--panel-bg)',
        color: 'var(--text-color)',
        transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        zIndex: 10,
        borderRadius: '16px',
        overflow: 'hidden',
        height: '100%',
        minHeight: 0,
      }}
      >
        {/* Sidebar Toggle Button */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          title={sidebarCollapsed ? 'Expand trip panel' : 'Collapse trip panel'}
          style={{
            position: 'absolute',
            right: '6px',
            bottom: '20px',
            top: 'auto',
            transform: 'none',
            width: '24px',
            height: '48px',
            backgroundColor: 'var(--panel-bg)',
            border: 'none',
            borderRadius: '12px 0 0 12px',
            boxShadow: '-2px 0 8px rgba(0,0,0,0.1)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 20,
            transition: 'all 0.2s',
            color: isDarkMode ? '#e2e8f0' : '#047857'
          }}
        >
          {sidebarCollapsed ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
        </button>

        {!sidebarCollapsed ? (
          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Header */}
            <div style={{
              padding: '24px',
              borderBottom: `1px solid var(--panel-border)`,
              background: 'var(--card-bg)',
              color: 'var(--text-color)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-color)' }}>
                  {trip ? 'Edit Trip' : 'Create New Trip'}
                </h2>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button 
                    type="button"
                    onClick={toggleDarkMode}
                    style={{
                      ...headerSecondaryBtn,
                      padding: '8px',
                    }}
                    title="Toggle Dark Mode"
                  >
                    {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
                  </button>
                  <button 
                    type="button"
                    onClick={generateShareableLink}
                    style={headerSecondaryBtn}
                    title="Share Trip"
                  >
                    <Share2 size={16} /> Share
                  </button>
                  <button 
                    type="button"
                    onClick={exportToPDF}
                    disabled={isExporting}
                    style={{
                      ...headerSecondaryBtn,
                      opacity: isExporting ? 0.7 : 1,
                      cursor: isExporting ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {isExporting ? <Loader size={16} className="spin" /> : <Download size={16} />}
                    PDF
                  </button>
                  <button 
                    type="button"
                    onClick={onCancel}
                    style={headerSecondaryBtn}
                  >
                    <X size={16} /> Cancel
                  </button>
                  <button 
                    type="button"
                    onClick={handleSave}
                    style={{
                      background: 'var(--primary-color)',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '8px 16px',
                      color: 'white',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                    }}
                  >
                    <Save size={16} /> Save
                  </button>
                </div>
              </div>
              
              {/* Autosave indicator */}
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                {isSaving ? (
                  <>
                    <div style={{ width: '12px', height: '12px', border: '2px solid var(--primary-color)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                    Saving...
                  </>
                ) : dirty ? (
                  <>Unsaved changes (auto-saving...)</>
                ) : lastSaved ? (
                  <>Saved {new Date(lastSaved).toLocaleTimeString()}</>
                ) : null}
              </div>
            </div>

            {/* Timeline View Toggle */}
            <div style={{ 
              padding: '12px 16px', 
              borderBottom: `1px solid ${'var(--panel-border)'}`,
              display: 'flex',
              gap: '8px',
              background: 'var(--panel-bg)'
            }}>
              <button
                onClick={() => setShowTimelineView(true)}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: '8px',
                  border: 'none',
                  background: showTimelineView ? 'var(--primary-color)' : 'transparent',
                  color: showTimelineView ? 'white' : ('var(--text-muted)'),
                  cursor: 'pointer',
                  fontWeight: 500,
                  fontSize: '0.85rem'
                }}
              >
                <MapIcon size={14} style={{ display: 'inline', marginRight: '6px' }} /> Timeline View
              </button>
              <button
                onClick={() => setShowTimelineView(false)}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: '8px',
                  border: 'none',
                  background: !showTimelineView ? 'var(--primary-color)' : 'transparent',
                  color: !showTimelineView ? 'white' : ('var(--text-muted)'),
                  cursor: 'pointer',
                  fontWeight: 500,
                  fontSize: '0.85rem'
                }}
              >
                <List size={14} style={{ display: 'inline', marginRight: '6px' }} /> List View
              </button>
            </div>

            {/* Total Distance Statistic for Completed Trips */}
            {status === 'Completed' && totalDistance > 0 && (
              <div style={{
                margin: '12px 16px',
                padding: '12px',
                background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                borderRadius: '12px',
                color: 'white'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Car size={20} />
                  <span style={{ fontWeight: 600 }}>Total Trip Distance</span>
                  <span style={{ marginLeft: 'auto', fontSize: '1.1rem', fontWeight: 'bold' }}>
                    {formatDistance(totalDistance)}
                  </span>
                </div>
                <div style={{ fontSize: '0.7rem', opacity: 0.8, marginTop: '4px' }}>
                  Across {locations.length} destinations
                </div>
              </div>
            )}

            {/* Tabs */}
            <div style={{ 
              display: 'flex', 
              borderBottom: `1px solid ${'var(--panel-border)'}`, 
              padding: '0 16px', 
              gap: '4px', 
              overflowX: 'auto',
              background: 'var(--panel-bg)'
            }}>
              {tabs.map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      padding: '12px 16px',
                      background: 'none',
                      border: 'none',
                      borderBottom: activeTab === tab.id ? '2px solid #10B981' : '2px solid transparent',
                      color: activeTab === tab.id ? 'var(--primary-color)' : ('var(--text-muted)'),
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.9rem',
                      fontWeight: activeTab === tab.id ? 600 : 400
                    }}
                  >
                    <Icon size={18} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Content Area */}
            <div id="trip-content" style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', padding: '20px', background: isDarkMode ? '#0f172a' : '#f8fafc' }}>
              {/* Basic Info Section */}
              <div style={{ 
                marginBottom: '24px', 
                background: 'var(--panel-bg)', 
                borderRadius: '12px', 
                padding: '16px',
                border: `1px solid ${'var(--panel-border)'}`
              }}>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Trip Name"
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: `1px solid ${'var(--panel-border)'}`,
                    borderRadius: '8px',
                    fontSize: '1rem',
                    fontWeight: 500,
                    marginBottom: '12px',
                    background: 'var(--input-bg, var(--panel-bg))',
                    color: 'var(--text-color)'
                  }}
                />
                <div style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Start Date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={e => setStartDate(e.target.value)}
                      style={{ 
                        width: '100%', 
                        padding: '8px', 
                        border: `1px solid ${'var(--panel-border)'}`, 
                        borderRadius: '6px',
                        background: 'var(--input-bg, var(--panel-bg))',
                        color: 'var(--text-color)'
                      }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>End Date</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={e => setEndDate(e.target.value)}
                      min={startDate}
                      disabled={!startDate}
                      style={{ 
                        width: '100%', 
                        padding: '8px', 
                        border: `1px solid ${'var(--panel-border)'}`, 
                        borderRadius: '6px',
                        background: 'var(--input-bg, var(--panel-bg))',
                        color: 'var(--text-color)'
                      }}
                    />
                  </div>
                </div>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value)}
                  style={{ 
                    width: '100%', 
                    marginTop: '12px', 
                    padding: '8px', 
                    border: `1px solid ${'var(--panel-border)'}`, 
                    borderRadius: '6px',
                    background: 'var(--input-bg, var(--panel-bg))',
                    color: 'var(--text-color)'
                  }}
                >
                  <option value="Upcoming">Upcoming</option>
                  <option value="Completed">Completed</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>

              {/* Timeline View with drag-and-drop */}
              {showTimelineView && locations.length > 0 && (
                <div style={{ marginBottom: '24px', position: 'relative' }}>
                  <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '16px', color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Navigation size={18} /> Smart Timeline
                    <span style={{ fontSize: '0.7rem', fontWeight: 'normal', color: '#64748b', marginLeft: 'auto' }}>
                      Drag to reorder
                    </span>
                  </h3>
                  <div style={{ position: 'relative', paddingLeft: '30px' }}>
                    <div style={{
                      position: 'absolute',
                      left: '15px',
                      top: '20px',
                      bottom: '20px',
                      width: '2px',
                      background: 'var(--primary-color)',
                      opacity: 0.3
                    }} />
                    
                    {locations.map((loc, idx) => (
                      <div 
                        key={idx} 
                        draggable
                        onDragStart={(e) => handleDragStart(e, idx)}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, idx)}
                        style={{ 
                          marginBottom: idx < locations.length - 1 ? '24px' : '0', 
                          position: 'relative',
                          cursor: 'grab'
                        }}
                      >
                        <div style={{
                          position: 'absolute',
                          left: '-22px',
                          top: '8px',
                          width: '12px',
                          height: '12px',
                          borderRadius: '50%',
                          background: 'var(--primary-color)',
                          border: `2px solid ${'var(--panel-bg)'}`,
                          zIndex: 1
                        }} />
                        
                        <div style={{
                          background: 'var(--panel-bg)',
                          borderRadius: '12px',
                          padding: '16px',
                          border: `1px solid ${'var(--panel-border)'}`,
                          transition: 'transform 0.2s',
                          ...(hoveredMarker === idx ? { transform: 'scale(1.02)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' } : {})
                        }}
                        onMouseEnter={() => setHoveredMarker(idx)}
                        onMouseLeave={() => setHoveredMarker(null)}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div style={{
                                width: '32px',
                                height: '32px',
                                background: weatherData[loc.name]?.gradient || 'var(--primary-color)',
                                borderRadius: '8px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'white',
                                fontWeight: 'bold'
                              }}>
                                {idx + 1}
                              </div>
                              <div>
                                <div style={{ fontWeight: 600 }}>{getPlaceSummary(loc)}</div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{loc.name}</div>
                              </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <GripVertical size={16} style={{ color: '#64748b', cursor: 'grab' }} />
                            </div>
                          </div>
                          
                          {/* Weather widget with dynamic gradient */}
                          {weatherData[loc.name] && (
                            <div style={{
                              marginTop: '12px',
                              padding: '8px 12px',
                              background: weatherData[loc.name].gradient,
                              borderRadius: '8px',
                              color: 'white',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: '8px'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                {React.createElement(weatherData[loc.name].icon, { size: 16 })}
                                <span>{weatherData[loc.name].temp}°C</span>
                                <span style={{ fontSize: '0.75rem', opacity: 0.9 }}>{weatherData[loc.name].condition}</span>
                                {weatherData[loc.name].visibility && weatherData[loc.name].visibility !== 'N/A' && (
                                  <span style={{ fontSize: '0.7rem', opacity: 0.8, display: 'flex', alignItems: 'center', gap: '2px' }}>
                                    <Eye size={10} /> {weatherData[loc.name].visibility}km
                                  </span>
                                )}
                              </div>
                              {weatherData[loc.name].warning && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', background: 'rgba(0,0,0,0.2)', padding: '4px 8px', borderRadius: '20px' }}>
                                  {React.createElement(weatherData[loc.name].warning.icon, { size: 12 })}
                                  <span>{weatherData[loc.name].warning.message}</span>
                                </div>
                              )}
                            </div>
                          )}
                          
                          {/* Stay Duration Input */}
                          <div style={{
                            marginTop: '12px',
                            paddingTop: '12px',
                            borderTop: `1px dashed ${'var(--panel-border)'}`,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}>
                            <Clock size={14} style={{ color: '#64748b' }} />
                            <input
                              type="text"
                              placeholder="Stay duration (e.g., 2 hours)"
                              value={stayDurations[idx] || ''}
                              onChange={(e) => {
                                const newDurations = { ...stayDurations };
                                newDurations[idx] = e.target.value;
                                setStayDurations(newDurations);
                              }}
                              style={{
                                padding: '4px 8px',
                                fontSize: '0.7rem',
                                borderRadius: '6px',
                                border: `1px solid ${'var(--panel-border)'}`,
                                background: 'var(--input-bg, var(--panel-bg))',
                                color: 'var(--text-color)',
                                width: '100px'
                              }}
                            />
                            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>at {getPlaceSummary(loc)}</span>
                          </div>
                          
                          {idx < locations.length - 1 && travelTimes[`${idx}-${idx+1}`] && (
                            <div style={{
                              marginTop: '12px',
                              paddingTop: '12px',
                              borderTop: `1px dashed ${'var(--panel-border)'}`,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              fontSize: '0.75rem',
                              color: 'var(--primary-color)'
                            }}>
                              <Car size={14} />
                              <span>{travelTimes[`${idx}-${idx+1}`].duration} • {formatDistance(travelTimes[`${idx}-${idx+1}`].km)}</span>
                              <span>→ {getPlaceSummary(locations[idx + 1])}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Locations Tab */}
              {activeTab === 'locations' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* Search */}
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'relative' }}>
                      <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none', zIndex: 1 }} />
                      <input
                        style={{ 
                          width: '100%',
                          boxSizing: 'border-box',
                          padding: '12px',
                          paddingLeft: '40px',
                          paddingRight: searchLoading ? '40px' : '12px',
                          border: `1px solid ${'var(--panel-border)'}`,
                          borderRadius: '8px',
                          background: 'var(--panel-bg)',
                          color: 'var(--text-color)'
                        }}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="Search for cities, landmarks, or addresses..."
                      />
                      {searchLoading && (
                        <div style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)' }}>
                          <div style={{ width: '16px', height: '16px', border: '2px solid #10B981', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                        </div>
                      )}
                    </div>
                    <p style={{ margin: '6px 0 0', fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.35 }}>
                      Search uses OpenStreetMap (Nominatim). Trip card photos come from Foursquare and are fetched when you save.
                    </p>
                    {searchResults.length > 0 && (
                      <div style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        background: 'var(--panel-bg)',
                        border: `1px solid ${'var(--panel-border)'}`,
                        borderRadius: '8px',
                        marginTop: '4px',
                        maxHeight: '300px',
                        overflowY: 'auto',
                        zIndex: 100,
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                      }}>
                        {searchResults.map((result, idx) => (
                          <div
                            key={idx}
                            onClick={() => addLocation(result)}
                            style={{
                              padding: '12px',
                              borderBottom: `1px solid ${'var(--panel-border)'}`,
                              cursor: 'pointer',
                              transition: 'background 0.15s',
                              color: 'var(--text-color)'
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = isDarkMode ? '#334155' : '#D1FAE5'}
                            onMouseLeave={e => e.currentTarget.style.background = 'var(--panel-bg)'}
                          >
                            <div style={{ fontWeight: 500 }}>{result.display_name.split(',')[0]}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{result.display_name}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quick category filters */}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {[
                      { icon: CoffeeIcon, label: 'Cafes', category: 'cafe' },
                      { icon: UtensilsCrossed, label: 'Restaurants', category: 'restaurant' },
                      { icon: Camera, label: 'Attractions', category: 'attraction' },
                      { icon: Hotel, label: 'Hotels', category: 'hotel' }
                    ].map(filter => (
                      <button
                        key={filter.label}
                        onClick={() => {
                          setExploreCategory(filter.category);
                          setActiveTab('locations');
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '20px',
                          border: `1px solid ${exploreCategory === filter.category ? 'var(--primary-color)' : ('var(--panel-border)')}`,
                          background: exploreCategory === filter.category ? 'var(--primary-color)' : 'transparent',
                          color: exploreCategory === filter.category ? 'white' : ('var(--text-muted)'),
                          cursor: 'pointer',
                          fontSize: '0.75rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <filter.icon size={12} />
                        {filter.label}
                      </button>
                    ))}
                  </div>

                  {/* Locations List with drag handles */}
                  <div>
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '12px', color: 'var(--text-color)' }}>
                      <MapPin size={14} style={{ display: 'inline', marginRight: '6px' }} /> Destinations ({locations.length})
                    </h3>
                    {locations.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                        <MapPin size={48} strokeWidth={1} />
                        <p style={{ marginTop: '12px' }}>No destinations added yet.<br />Search above or click on map pins to add places.</p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {locations.map((loc, idx) => (
                          <div
                            key={idx}
                            draggable
                            onDragStart={(e) => handleDragStart(e, idx)}
                            onDragOver={handleDragOver}
                            onDrop={(e) => handleDrop(e, idx)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '12px',
                              background: 'var(--panel-bg)',
                              borderRadius: '8px',
                              border: `1px solid ${'var(--panel-border)'}`,
                              cursor: 'grab'
                            }}
                            onMouseEnter={() => setHoveredMarker(idx)}
                            onMouseLeave={() => setHoveredMarker(null)}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                              <GripVertical size={16} style={{ color: '#64748b' }} />
                              <div style={{
                                width: '28px',
                                height: '28px',
                                background: weatherData[loc.name]?.gradient || 'var(--primary-color)',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'white',
                                fontWeight: 600,
                                fontSize: '0.8rem'
                              }}>
                                {idx + 1}
                              </div>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 500, fontSize: '0.9rem', color: 'var(--text-color)' }}>{getPlaceSummary(loc)}</div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{loc.name}</div>
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                onClick={() => openDetailModal(loc)}
                                style={{ background: 'none', border: 'none', color: 'var(--primary-color)', cursor: 'pointer', padding: '4px' }}
                              >
                                <Info size={16} />
                              </button>
                              <button
                                onClick={() => addLocationToFavorites(loc)}
                                style={{ background: 'none', border: 'none', color: favorites.some(f => f.name === loc.name) ? '#fbbf24' : '#94a3b8', cursor: 'pointer', padding: '4px' }}
                              >
                                <Heart size={16} fill={favorites.some(f => f.name === loc.name) ? '#fbbf24' : 'none'} />
                              </button>
                              <button
                                onClick={() => removeLocation(idx)}
                                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Distance Card with realistic times */}
                  {locations.length > 1 && (
                    <div style={{
                      background: 'var(--panel-bg)',
                      borderRadius: '12px',
                      padding: '16px',
                      border: `1px solid ${'var(--panel-border)'}`,
                      color: 'var(--text-color)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                        <Navigation size={20} color="var(--primary-color)" />
                        <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-color)' }}>Route Distance & Travel Times</h3>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                        {locations.map((loc, i) => i < locations.length - 1 && (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', flexWrap: 'wrap', color: 'var(--text-color)' }}>
                            <span>{getPlaceSummary(loc)}</span>
                            <span style={{ color: 'var(--text-muted)' }}>→</span>
                            <span>{getPlaceSummary(locations[i + 1])}</span>
                            <span style={{ marginLeft: 'auto', fontWeight: 600, color: 'var(--primary-color)' }}>
                              {distanceData[`${i}-${i+1}`] ? formatDistance(distanceData[`${i}-${i+1}`].km) : '--'}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                              {distanceData[`${i}-${i+1}`]?.estimatedDrivingTime || '--'}
                            </span>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={recalculateAllDistances}
                        style={{
                          width: '100%',
                          padding: '10px',
                          background: 'var(--bg-color)',
                          border: `1px solid ${'var(--panel-border)'}`,
                          borderRadius: '8px',
                          color: 'var(--text-color)',
                          cursor: calculatingDistance ? 'not-allowed' : 'pointer',
                          fontWeight: 600,
                          fontSize: '0.85rem',
                          opacity: calculatingDistance ? 0.65 : 1,
                        }}
                        disabled={calculatingDistance}
                      >
                        {calculatingDistance ? 'Calculating...' : 'Calculate Distances & Routes'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Itinerary Tab */}
              {activeTab === 'itinerary' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {itinerary.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
                      <Calendar size={48} strokeWidth={1} />
                      <p style={{ marginTop: '12px' }}>Set start and end dates to create your itinerary.</p>
                    </div>
                  ) : (
                    itinerary.map((day, idx) => (
                      <details key={idx} open={idx === 0} style={{
                        background: 'var(--panel-bg)',
                        borderRadius: '12px',
                        border: `1px solid ${'var(--panel-border)'}`,
                        overflow: 'hidden'
                      }}>
                        <summary style={{
                          padding: '16px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          background: 'var(--input-bg, var(--panel-bg))',
                          borderBottom: `1px solid ${'var(--panel-border)'}`,
                          color: 'var(--text-color)'
                        }}>
                          Day {day.day} - {new Date(day.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                        </summary>
                        <div style={{ padding: '16px' }}>
                          <textarea
                            placeholder="Write your plan for the day..."
                            value={day.description}
                            onChange={(e) => {
                              const newItin = [...itinerary];
                              newItin[idx].description = e.target.value;
                              setItinerary(newItin);
                            }}
                            style={{
                              width: '100%',
                              padding: '12px',
                              border: `1px solid ${'var(--panel-border)'}`,
                              borderRadius: '8px',
                              marginBottom: '16px',
                              minHeight: '80px',
                              resize: 'vertical',
                              background: 'var(--input-bg, var(--panel-bg))',
                              color: 'var(--text-color)'
                            }}
                          />
                          
                          <div style={{ marginBottom: '12px' }}>
                            <div style={{ fontWeight: 500, marginBottom: '8px', fontSize: '0.85rem', color: 'var(--text-color)' }}>Places to visit:</div>
                            {day.places?.map((place, pIdx) => (
                              <div key={pIdx} style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '8px',
                                background: 'var(--input-bg, var(--panel-bg))',
                                borderRadius: '6px',
                                marginBottom: '6px',
                                border: `1px solid ${'var(--panel-border)'}`
                              }}>
                                <span style={{ fontSize: '0.85rem', color: 'var(--text-color)' }}>{getPlaceSummary(place)}</span>
                                <button
                                  onClick={() => {
                                    const newItin = [...itinerary];
                                    newItin[idx].places.splice(pIdx, 1);
                                    setItinerary(newItin);
                                  }}
                                  style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ))}
                          </div>

                          <div style={{ position: 'relative' }}>
                            <input
                              placeholder="Add a place to visit..."
                              value={itinSearchQuery[idx] || ''}
                              onChange={e => updateItinSearch(idx, e.target.value)}
                              style={{
                                width: '100%',
                                padding: '10px',
                                border: `1px solid ${'var(--panel-border)'}`,
                                borderRadius: '8px',
                                fontSize: '0.85rem',
                                background: 'var(--input-bg, var(--panel-bg))',
                                color: 'var(--text-color)'
                              }}
                            />
                            {itinSearchResults[idx]?.length > 0 && (
                              <div style={{
                                position: 'absolute',
                                top: '100%',
                                left: 0,
                                right: 0,
                                background: 'var(--panel-bg)',
                                border: `1px solid ${'var(--panel-border)'}`,
                                borderRadius: '8px',
                                marginTop: '4px',
                                maxHeight: '200px',
                                overflowY: 'auto',
                                zIndex: 10
                              }}>
                                {itinSearchResults[idx].map((result, rIdx) => (
                                  <div
                                    key={rIdx}
                                    onClick={() => addItinPlace(idx, result)}
                                    style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: `1px solid ${'var(--panel-border)'}` }}
                                  >
                                    <div style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-color)' }}>{result.display_name.split(',')[0]}</div>
                                    <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{result.display_name}</div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </details>
                    ))
                  )}
                </div>
              )}

              {/* Packing Tab */}
              {activeTab === 'packing' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <button
                    onClick={() => setShowPackingTemplates(!showPackingTemplates)}
                    style={{
                      padding: '12px',
                      background: '#D1FAE5',
                      border: '1px solid #10B981',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      fontSize: '0.9rem',
                      color: 'var(--primary-color)'
                    }}
                  >
                    <Plus size={18} /> Use Template
                  </button>

                  {showPackingTemplates && (
                    <div style={{ display: 'grid', gap: '8px' }}>
                      {packingTemplates.map(template => (
                        <button
                          key={template.id}
                          onClick={() => applyPackingTemplate(template.id)}
                          style={{
                            padding: '12px',
                            background: 'var(--panel-bg)',
                            border: `1px solid ${'var(--panel-border)'}`,
                            borderRadius: '8px',
                            textAlign: 'left',
                            cursor: 'pointer',
                            color: 'var(--text-color)'
                          }}
                        >
                          <div style={{ fontWeight: 600 }}>{template.name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{template.itemCount} items</div>
                        </button>
                      ))}
                    </div>
                  )}

                  {checklist.length > 0 && (
                    <div style={{ marginBottom: '20px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.8rem', color: 'var(--text-color)' }}>
                        <span>Packing Progress</span>
                        <span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>{Math.round(getChecklistProgress())}%</span>
                      </div>
                      <div style={{ background: '#e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
                        <div style={{
                          width: `${getChecklistProgress()}%`,
                          height: '6px',
                          background: 'var(--primary-color)',
                          transition: 'width 0.3s'
                        }} />
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {checklist.map((item, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => {
                            const newCheck = [...checklist];
                            newCheck[idx].checked = !newCheck[idx].checked;
                            setChecklist(newCheck);
                          }}
                          style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--primary-color)' }}
                        />
                        <input
                          type="text"
                          value={item.name}
                          onChange={e => {
                            const newCheck = [...checklist];
                            newCheck[idx].name = e.target.value;
                            setChecklist(newCheck);
                          }}
                          style={{
                            flex: 1,
                            padding: '8px',
                            border: `1px solid ${'var(--panel-border)'}`,
                            borderRadius: '6px',
                            fontSize: '0.85rem',
                            background: 'var(--input-bg, var(--panel-bg))',
                            color: 'var(--text-color)'
                          }}
                          placeholder="Item..."
                        />
                        <button
                          onClick={() => {
                            const newCheck = [...checklist];
                            newCheck.splice(idx, 1);
                            setChecklist(newCheck);
                          }}
                          style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => setChecklist([...checklist, { name: '', checked: false }])}
                    style={{
                      padding: '10px',
                      background: '#D1FAE5',
                      border: '1px dashed #10B981',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      color: 'var(--primary-color)'
                    }}
                  >
                    <Plus size={16} /> Add Item
                  </button>
                </div>
              )}

              {/* Hotels Tab */}
              {activeTab === 'hotels' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <button
                    onClick={handleHotelSearch}
                    disabled={searchingHotels || locations.length === 0}
                    style={{
                      padding: '12px',
                      background: 'var(--primary-color)',
                      border: 'none',
                      borderRadius: '8px',
                      color: 'white',
                      cursor: locations.length === 0 ? 'not-allowed' : 'pointer',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    <Hotel size={18} />
                    {searchingHotels ? 'Searching...' : 'Find Nearby Hotels'}
                  </button>

                  {hotelResults.length > 0 && (
                    <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                      {hotelResults.map((hotel, idx) => (
                        <div key={idx} style={{
                          padding: '12px',
                          borderBottom: `1px solid ${'var(--panel-border)'}`,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}>
                          <div>
                            <div style={{ fontWeight: 500, color: 'var(--text-color)' }}>{hotel.name}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{hotel.address}</div>
                          </div>
                          <button
                            onClick={() => addHotel(hotel)}
                            style={{
                              padding: '6px 12px',
                              background: 'var(--primary-color)',
                              border: 'none',
                              borderRadius: '6px',
                              color: 'white',
                              cursor: 'pointer',
                              fontSize: '0.75rem'
                            }}
                          >
                            Add
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div>
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '12px', color: 'var(--text-color)' }}><Hotel size={14} style={{ display: 'inline', marginRight: '6px' }} /> Your Accommodations</h3>
                    {accommodations.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                        <Hotel size={48} strokeWidth={1} />
                        <p style={{ marginTop: '12px' }}>No accommodations added yet.</p>
                      </div>
                    ) : (
                      accommodations.map((hotel, idx) => (
                        <div key={idx} style={{
                          padding: '12px',
                          background: '#D1FAE5',
                          borderRadius: '8px',
                          marginBottom: '8px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}>
                          <div>
                            <div style={{ fontWeight: 500 }}>{hotel.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--primary-color)' }}>{hotel.address}</div>
                          </div>
                          <button
                            onClick={() => removeHotel(idx)}
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Notes Tab */}
              {activeTab === 'notes' && (
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Write your travel notes, ideas, things to remember..."
                  style={{
                    width: '100%',
                    minHeight: '300px',
                    padding: '16px',
                    border: `1px solid ${'var(--panel-border)'}`,
                    borderRadius: '12px',
                    resize: 'vertical',
                    fontSize: '0.9rem',
                    lineHeight: '1.6',
                    background: 'var(--panel-bg)',
                    color: 'var(--text-color)'
                  }}
                />
              )}
            </div>
          </div>
        ) : (
          /* Collapsed Sidebar */
          <div style={{ padding: '20px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', background: 'var(--panel-bg)', height: '100%' }}>
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSidebarCollapsed(false);
                    setActiveTab(tab.id);
                  }}
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: activeTab === tab.id ? 'var(--primary-color)' : 'transparent',
                    border: 'none',
                    color: activeTab === tab.id ? 'white' : (isDarkMode ? '#64748b' : '#64748b'),
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s'
                  }}
                  title={tab.label}
                >
                  <Icon size={20} />
                </button>
              );
            })}
            <button
              type="button"
              onClick={toggleDarkMode}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'transparent',
                border: 'none',
                color: isDarkMode ? '#fbbf24' : '#64748b',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Toggle Dark Mode"
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button
              onClick={generateShareableLink}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'transparent',
                border: 'none',
                color: 'var(--primary-color)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Share Trip"
            >
              <Share2 size={20} />
            </button>
            <button
              onClick={handleSave}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'var(--primary-color)',
                border: 'none',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: '20px'
              }}
              title="Save"
            >
              <Save size={20} />
            </button>
          </div>
        )}
      </div>

      {/* Map Area — same height as trip panel; rounded corners via .panel */}
      <div
        className="panel"
        style={{
        flex: 1,
        minHeight: 0,
        height: '100%',
        alignSelf: 'stretch',
        position: 'relative',
        borderRadius: '16px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
      >
        <MapContainer
          center={mapCenter}
          zoom={13}
          scrollWheelZoom={true}
          style={{ flex: 1, minHeight: 0, height: '100%', width: '100%' }}
          key={`map-${mapCenter[0]}-${mapCenter[1]}`}
        >
          <TileLayer
            key={`${mapType}-${isDarkMode}`}
            attribution={getMapAttribution()}
            url={getMapUrl()}
            {...(mapType === 'terrain' ? { maxNativeZoom: 17 } : {})}
          />
          <RecenterMap location={mapCenter} />
          
          {/* Route Polylines with directional arrows (simulated via dashes) */}
          {showRouteOnMap && Object.entries(routeGeometries).map(([key, geometry]) => (
            geometry && geometry.length > 0 && (
              <React.Fragment key={key}>
                <Polyline 
                  positions={geometry} 
                  pathOptions={{ color: 'var(--primary-color)', weight: 4, opacity: 0.8, lineCap: 'round', lineJoin: 'round' }}
                />
                <Polyline 
                  positions={geometry} 
                  pathOptions={{ color: 'var(--primary-color)', weight: 8, opacity: 0.3, dashArray: '10, 15' }}
                />
              </React.Fragment>
            )
          ))}
          
          {/* Base Locations - with hover animation and tooltips */}
          {locations.filter(isValidLocation).map((loc, i) => {
            const icon = createCustomIcon('var(--primary-color)', (i + 1).toString());
            if (!icon) return null;
            const isFavorite = favorites.some(f => f.name === loc.name);
            const weather = weatherData[loc.name];
            const stayDuration = stayDurations[i];
            const tooltipContent = buildTooltipContent(loc, 'destination', weather, stayDuration, isFavorite);
            
            return (
              <CustomMarkerWithTooltip
                key={`loc-${i}`}
                position={[loc.lat, loc.lon]}
                icon={icon}
                tooltipContent={tooltipContent}
                onClick={() => openDetailModal(loc)}
                onAddToDestinations={() => {
                  const exists = locations.some(l => 
                    Math.abs(l.lat - loc.lat) < 0.0001 && Math.abs(l.lon - loc.lon) < 0.0001
                  );
                  if (!exists) {
                    setLocations([...locations, loc]);
                    showNotification(`Added "${getPlaceSummary(loc)}" to destinations`);
                  } else {
                    showNotification(`"${getPlaceSummary(loc)}" is already in your destinations`, 'warning');
                  }
                }}
                onSaveToFavorites={() => {
                  if (!favorites.find(f => f.name === loc.name)) {
                    setFavorites([...favorites, {
                      placeId: `${loc.lat}-${loc.lon}`,
                      name: loc.name,
                      lat: loc.lat,
                      lon: loc.lon,
                      category: 'saved_location'
                    }]);
                    showNotification(`Added "${getPlaceSummary(loc)}" to favorites`);
                  } else {
                    showNotification(`"${getPlaceSummary(loc)}" is already in favorites`, 'info');
                  }
                }}
                isFavorite={isFavorite}
              >
                <Popup>
                  <div style={{ padding: '8px' }}>
                    <strong>{getPlaceSummary(loc)}</strong>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>{loc.name}</div>
                    {weather && (
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '4px', 
                        marginTop: '8px', 
                        fontSize: '0.7rem',
                        background: weather.gradient,
                        padding: '4px 8px',
                        borderRadius: '6px',
                        color: 'white',
                        flexWrap: 'wrap'
                      }}>
                        {React.createElement(weather.icon, { size: 12 })}
                        <span>{weather.temp}°C • {weather.condition}</span>
                        {weather.visibility && weather.visibility !== 'N/A' && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                            <Eye size={10} /> {weather.visibility}km
                          </span>
                        )}
                      </div>
                    )}
                    {stayDuration && (
                      <div style={{ fontSize: '0.7rem', color: 'var(--primary-color)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} /> Stay: {stayDuration}
                      </div>
                    )}
                    <button
                      onClick={() => openDetailModal(loc)}
                      style={{
                        marginTop: '8px',
                        padding: '4px 8px',
                        background: 'var(--primary-color)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '0.7rem',
                        width: '100%'
                      }}
                    >
                      View Details
                    </button>
                  </div>
                </Popup>
              </CustomMarkerWithTooltip>
            );
          })}
          
          {/* Hotels with tooltips */}
          {accommodations.filter(isValidLocation).map((acc, i) => {
            const icon = createCustomIcon('#ef4444', null, 'hotel');
            if (!icon) return null;
            const isFavorite = favorites.some(f => f.name === acc.name);
            const tooltipContent = buildTooltipContent(acc, 'hotel', null, null, isFavorite);
            
            return (
              <CustomMarkerWithTooltip
                key={`hotel-${i}`}
                position={[acc.lat, acc.lon]}
                icon={icon}
                tooltipContent={tooltipContent}
                onClick={() => openDetailModal(acc)}
                onAddToDestinations={() => addLocationFromMarker(acc)}
                onSaveToFavorites={() => {
                  if (!favorites.find(f => f.name === acc.name)) {
                    setFavorites([...favorites, {
                      placeId: `${acc.lat}-${acc.lon}`,
                      name: acc.name,
                      lat: acc.lat,
                      lon: acc.lon,
                      category: 'hotel'
                    }]);
                    showNotification(`Added "${getPlaceSummary(acc)}" to favorites`);
                  }
                }}
                isFavorite={isFavorite}
              >
                <Popup>
                  <strong>{acc.name}</strong><br/>
                  <Hotel size={12} style={{ display: 'inline', marginRight: '4px' }} /> Hotel
                  <button
                    onClick={() => addLocationFromMarker(acc)}
                    style={{
                      marginTop: '8px',
                      padding: '4px 8px',
                      background: 'var(--primary-color)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.7rem',
                      display: 'block',
                      width: '100%'
                    }}
                  >
                    Add to Destinations
                  </button>
                </Popup>
              </CustomMarkerWithTooltip>
            );
          })}
          
          {/* Restaurants with tooltips - color coded */}
          {restaurants.filter(r => r.lat && r.lon).map((restaurant, i) => {
            const icon = createCustomIcon('#3b82f6', null, 'restaurant');
            if (!icon) return null;
            const isFavorite = favorites.some(f => f.name === restaurant.name);
            const tooltipContent = buildTooltipContent(restaurant, 'restaurant', null, null, isFavorite);
            
            return (
              <CustomMarkerWithTooltip
                key={`restaurant-${i}`}
                position={[restaurant.lat, restaurant.lon]}
                icon={icon}
                tooltipContent={tooltipContent}
                onClick={() => openDetailModal(restaurant)}
                onAddToDestinations={() => addLocationFromMarker(restaurant)}
                onSaveToFavorites={() => {
                  if (!favorites.find(f => f.name === restaurant.name)) {
                    setFavorites([...favorites, {
                      placeId: `${restaurant.lat}-${restaurant.lon}`,
                      name: restaurant.name,
                      lat: restaurant.lat,
                      lon: restaurant.lon,
                      category: 'restaurant'
                    }]);
                    showNotification(`Added "${getPlaceSummary(restaurant)}" to favorites`);
                  }
                }}
                isFavorite={isFavorite}
              >
                <Popup>
                  <strong>{restaurant.name}</strong><br/>
                  <UtensilsCrossed size={12} style={{ display: 'inline', marginRight: '4px' }} /> Restaurant
                  <button
                    onClick={() => addLocationFromMarker(restaurant)}
                    style={{
                      marginTop: '8px',
                      padding: '4px 8px',
                      background: 'var(--primary-color)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.7rem',
                      display: 'block',
                      width: '100%'
                    }}
                  >
                    Add to Destinations
                  </button>
                </Popup>
              </CustomMarkerWithTooltip>
            );
          })}
          
          {/* Attractions with tooltips - color coded */}
          {attractions.filter(a => a.lat && a.lon).map((attraction, i) => {
            const icon = createCustomIcon('#a855f7', null, 'museum');
            if (!icon) return null;
            const isFavorite = favorites.some(f => f.name === attraction.name);
            const tooltipContent = buildTooltipContent(attraction, 'attraction', null, null, isFavorite);
            
            return (
              <CustomMarkerWithTooltip
                key={`attraction-${i}`}
                position={[attraction.lat, attraction.lon]}
                icon={icon}
                tooltipContent={tooltipContent}
                onClick={() => openDetailModal(attraction)}
                onAddToDestinations={() => addLocationFromMarker(attraction)}
                onSaveToFavorites={() => {
                  if (!favorites.find(f => f.name === attraction.name)) {
                    setFavorites([...favorites, {
                      placeId: `${attraction.lat}-${attraction.lon}`,
                      name: attraction.name,
                      lat: attraction.lat,
                      lon: attraction.lon,
                      category: 'attraction'
                    }]);
                    showNotification(`Added "${getPlaceSummary(attraction)}" to favorites`);
                  }
                }}
                isFavorite={isFavorite}
              >
                <Popup>
                  <strong>{attraction.name}</strong><br/>
                  <Landmark size={12} style={{ display: 'inline', marginRight: '4px' }} /> Attraction
                  <button
                    onClick={() => addLocationFromMarker(attraction)}
                    style={{
                      marginTop: '8px',
                      padding: '4px 8px',
                      background: 'var(--primary-color)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.7rem',
                      display: 'block',
                      width: '100%'
                    }}
                  >
                    Add to Destinations
                  </button>
                </Popup>
              </CustomMarkerWithTooltip>
            );
          })}
          
          {/* Explore Nearby - color coded by category with tooltips */}
          {showExplorePlaces && localExplorePlaces.filter(p => p.lat && p.lon).map((place, i) => {
            const icon = createCustomIcon(getMarkerColorByCategory(place.markerCategory), null, place.markerCategory);
            if (!icon) return null;
            const isFavorite = favorites.some(f => f.name === place.name);
            const tooltipContent = buildTooltipContent(place, place.markerCategory || place.category, null, null, isFavorite);
            
            return (
              <CustomMarkerWithTooltip
                key={`explore-${i}`}
                position={[place.lat, place.lon]}
                icon={icon}
                tooltipContent={tooltipContent}
                onClick={() => openDetailModal(place)}
                onAddToDestinations={() => addLocationFromMarker(place)}
                onSaveToFavorites={() => {
                  if (!favorites.find(f => f.name === place.name)) {
                    setFavorites([...favorites, {
                      placeId: `${place.lat}-${place.lon}`,
                      name: place.name,
                      lat: place.lat,
                      lon: place.lon,
                      category: place.markerCategory || place.category || 'place'
                    }]);
                    showNotification(`Added "${getPlaceSummary(place)}" to favorites`);
                  }
                }}
                isFavorite={isFavorite}
              >
                <Popup>
                  <strong>{place.name}</strong><br/>
                  {place.markerCategory === 'restaurant' && <UtensilsCrossed size={12} style={{ display: 'inline', marginRight: '4px' }} />}
                  {place.markerCategory === 'cafe' && <CoffeeIcon size={12} style={{ display: 'inline', marginRight: '4px' }} />}
                  {place.markerCategory === 'museum' && <Landmark size={12} style={{ display: 'inline', marginRight: '4px' }} />}
                  {place.markerCategory === 'park' && <TreePine size={12} style={{ display: 'inline', marginRight: '4px' }} />}
                  {place.markerCategory === 'hotel' && <Hotel size={12} style={{ display: 'inline', marginRight: '4px' }} />}
                  {!place.markerCategory && <MapPin size={12} style={{ display: 'inline', marginRight: '4px' }} />}
                  {place.category || 'Place'}
                  <button
                    onClick={() => addLocationFromMarker(place)}
                    style={{
                      marginTop: '8px',
                      padding: '4px 8px',
                      background: 'var(--primary-color)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.7rem',
                      display: 'block',
                      width: '100%'
                    }}
                  >
                    Add to Destinations
                  </button>
                </Popup>
              </CustomMarkerWithTooltip>
            );
          })}
        </MapContainer>

        {/* Map Type Controls */}
        <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 1000, display: 'flex', gap: '8px', background: 'var(--panel-bg)', padding: '8px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <button
            onClick={() => setMapType('default')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: 'none',
              background: mapType === 'default' ? 'var(--primary-color)' : 'transparent',
              color: mapType === 'default' ? 'white' : ('var(--text-muted)'),
              cursor: 'pointer',
              fontSize: '0.7rem'
            }}
          >
            Default
          </button>
          <button
            onClick={() => setMapType('satellite')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: 'none',
              background: mapType === 'satellite' ? 'var(--primary-color)' : 'transparent',
              color: mapType === 'satellite' ? 'white' : ('var(--text-muted)'),
              cursor: 'pointer',
              fontSize: '0.7rem'
            }}
          >
            Satellite
          </button>
          <button
            onClick={() => setMapType('terrain')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: 'none',
              background: mapType === 'terrain' ? 'var(--primary-color)' : 'transparent',
              color: mapType === 'terrain' ? 'white' : ('var(--text-muted)'),
              cursor: 'pointer',
              fontSize: '0.7rem'
            }}
          >
            Terrain
          </button>
        </div>

        {/* Explore Nearby Panel */}
        {showExplorePlaces && locations.length > 0 && (
          <div style={{
            position: 'absolute',
            bottom: '20px',
            right: '20px',
            width: '360px',
            maxHeight: '400px',
            background: 'var(--panel-bg)',
            borderRadius: '16px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
            overflow: 'hidden',
            zIndex: 1000,
            border: `1px solid ${'var(--panel-border)'}`
          }}>
            <div style={{
              padding: '16px',
              background: isDarkMode
                ? 'linear-gradient(135deg, #0f172a 0%, #134e4a 50%, #115e59 100%)'
                : 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 50%, #a7f3d0 100%)',
              color: isDarkMode ? '#ecfdf5' : '#064e3b',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0 }}>
                <Compass size={20} style={{ flexShrink: 0 }} />
                <h3 style={{ margin: 0, fontSize: '1rem', color: 'inherit' }}>Explore Nearby</h3>
                <span style={{ fontSize: '0.7rem', opacity: 0.85, color: 'inherit' }}>Click any pin to add</span>
              </div>
              <button
                type="button"
                onClick={() => setShowExplorePlaces(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'inherit',
                  cursor: 'pointer',
                  opacity: 0.9,
                  flexShrink: 0
                }}
                title="Close panel"
              >
                <X size={20} />
              </button>
            </div>
            
            {/* Category Filter */}
            <div style={{ padding: '12px', borderBottom: `1px solid ${'var(--panel-border)'}`, display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {['all', 'restaurant', 'cafe', 'museum', 'park', 'hotel'].map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setExploreCategory(cat)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '20px',
                    border: `1px solid ${isDarkMode ? 'var(--primary-color)' : '#10B981'}`,
                    background: exploreCategory === cat
                      ? (isDarkMode ? 'rgba(16, 185, 129, 0.28)' : '#D1FAE5')
                      : 'transparent',
                    color: exploreCategory === cat
                      ? (isDarkMode ? '#a7f3d0' : '#047857')
                      : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: '0.7rem',
                    fontWeight: exploreCategory === cat ? 600 : 400,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  {cat === 'all' && <MapPin size={10} />}
                  {cat === 'restaurant' && <UtensilsCrossed size={10} />}
                  {cat === 'cafe' && <CoffeeIcon size={10} />}
                  {cat === 'museum' && <Landmark size={10} />}
                  {cat === 'park' && <TreePine size={10} />}
                  {cat === 'hotel' && <Hotel size={10} />}
                  {cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                </button>
              ))}
            </div>

            {/* Places List */}
            <div style={{ maxHeight: '280px', overflowY: 'auto', padding: '12px' }}>
              {exploreLoading && localExplorePlaces.length === 0 && (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  padding: '32px 16px',
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem'
                }}>
                  <Loader size={28} className="spin" style={{ color: 'var(--primary-color)' }} />
                  Finding nearby places…
                </div>
              )}
              {!exploreLoading && localExplorePlaces.length === 0 && exploreNotice && (
                <div style={{
                  padding: '20px 12px',
                  textAlign: 'center',
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem',
                  lineHeight: 1.5
                }}>
                  {exploreNotice}
                </div>
              )}
              {localExplorePlaces.map((place, idx) => {
                const CategoryIcon = getCategoryIcon(place.category);
                return (
                  <div
                    key={idx}
                    style={{
                      padding: '12px',
                      marginBottom: '8px',
                      background: isDarkMode ? '#0f172a' : '#f8fafc',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      border: `1px solid ${isDarkMode ? '#334155' : 'transparent'}`
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = isDarkMode ? '#334155' : '#D1FAE5'}
                    onMouseLeave={e => e.currentTarget.style.background = isDarkMode ? '#0f172a' : '#f8fafc'}
                  >
                    <div 
                      onClick={() => {
                        setMapCenter([place.lat, place.lon]);
                        setSelectedNearbyPlace(place);
                      }}
                      style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
                    >
                      {place.photo ? (
                        <img src={place.photo} alt={place.name} style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ 
                          width: '48px', 
                          height: '48px', 
                          borderRadius: '8px', 
                          background: getMarkerColorByCategory(place.markerCategory),
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          color: 'white',
                          fontSize: '20px'
                        }}>
                          <CategoryIcon size={20} />
                        </div>
                      )}
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-color)' }}>{place.name}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <CategoryIcon size={10} /> {place.category} • {place.distance}m
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          addLocationFromMarker(place);
                        }}
                        style={{
                          padding: '6px 10px',
                          background: 'var(--primary-color)',
                          border: 'none',
                          borderRadius: '6px',
                          color: 'white',
                          cursor: 'pointer',
                          fontSize: '0.7rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <Plus size={12} /> Add
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {exploreHasMore && localExplorePlaces.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const newOffset = exploreOffset + 10;
                  setExploreOffset(newOffset);
                  fetchExplorePlaces(newOffset, true);
                }}
                disabled={exploreLoading}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: isDarkMode ? 'rgba(16, 185, 129, 0.15)' : '#D1FAE5',
                  border: 'none',
                  borderTop: `1px solid ${'var(--panel-border)'}`,
                  cursor: exploreLoading ? 'wait' : 'pointer',
                  color: 'var(--primary-color)',
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {exploreLoading ? <Loader size={16} className="spin" /> : <Plus size={16} />}
                {exploreLoading ? 'Loading...' : 'Load More'}
              </button>
            )}
          </div>
        )}

        {/* Reopen Explore Nearby when panel was closed */}
        {!showExplorePlaces && locations.length > 0 && (
          <button
            type="button"
            onClick={() => setShowExplorePlaces(true)}
            style={{
              position: 'absolute',
              bottom: '20px',
              right: '20px',
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 16px',
              borderRadius: '999px',
              border: '1px solid var(--panel-border)',
              background: 'var(--panel-bg)',
              color: 'var(--text-color)',
              boxShadow: 'var(--panel-shadow, 0 4px 16px rgba(0,0,0,0.12))',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: 600
            }}
            title="Show Explore Nearby"
          >
            <Compass size={18} style={{ color: 'var(--primary-color)' }} />
            Explore Nearby
          </button>
        )}

        {/* Map Controls */}
        <div style={{ position: 'absolute', bottom: '20px', left: '20px', zIndex: 1000, display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {/* Recenter Button */}
          <button
            onClick={() => {
              const validLocs = locations.filter(isValidLocation);
              if (validLocs.length > 0) {
                setMapCenter([validLocs[0].lat, validLocs[0].lon]);
              } else {
                setMapCenter(getValidInitialLocation());
              }
              showNotification('Map recentered!', 'info');
            }}
            style={{
              background: 'var(--panel-bg)',
              border: 'none',
              borderRadius: '10px',
              padding: '10px',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary-color)'
            }}
            title="Recenter map"
          >
            <LocateFixed size={18} />
          </button>
          
          {/* Show my location button */}
          <button
            onClick={() => {
              if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                  (position) => {
                    const userPos = { lat: position.coords.latitude, lon: position.coords.longitude };
                    setMapCenter([userPos.lat, userPos.lon]);
                    setUserLocation(userPos);
                    showNotification('Showing your current location', 'info');
                  },
                  (error) => {
                    console.error('Geolocation error:', error);
                    showNotification('Could not get your location. Please enable location services.', 'error');
                  }
                );
              } else {
                showNotification('Geolocation is not supported by your browser.', 'error');
              }
            }}
            style={{
              background: 'var(--panel-bg)',
              border: 'none',
              borderRadius: '10px',
              padding: '10px',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary-color)'
            }}
            title="Show my location"
          >
            <Navigation size={18} />
          </button>
          
          {locations.length > 1 && !showRouteOnMap && (
            <button
              onClick={() => {
                setShowRouteOnMap(true);
                recalculateAllDistances();
              }}
              style={{
                background: 'var(--primary-color)',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 16px',
                cursor: 'pointer',
                color: 'white',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
              }}
            >
              <MapIcon size={18} /> Show Route
            </button>
          )}
          
          {showRouteOnMap && (
            <button
              onClick={() => setShowRouteOnMap(false)}
              style={{
                background: '#ef4444',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 16px',
                cursor: 'pointer',
                color: 'white',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
              }}
            >
              <X size={18} /> Hide Route
            </button>
          )}
        </div>
      </div>

      {/* Notification */}
      {notification && (
        <div style={{
          position: 'fixed',
          bottom: '30px',
          right: '30px',
          zIndex: 10000,
          animation: 'slideUp 0.3s ease'
        }}>
          <div style={{
            background: notification.type === 'success' ? 'var(--primary-color)' : notification.type === 'warning' ? '#f59e0b' : notification.type === 'error' ? '#ef4444' : '#047857',
            color: 'white',
            padding: '12px 20px',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            fontSize: '0.9rem',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            {notification.type === 'success' && <CheckCircle size={16} />}
            {notification.type === 'warning' && <AlertTriangle size={16} />}
            {notification.type === 'error' && <AlertCircle size={16} />}
            {notification.type === 'info' && <Info size={16} />}
            {notification.message}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }} onClick={() => setDetailModal(null)}>
          <div style={{
            background: 'var(--panel-bg)',
            borderRadius: '24px',
            maxWidth: '500px',
            width: '100%',
            maxHeight: '80vh',
            overflowY: 'auto',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            animation: 'slideUp 0.3s ease'
          }} onClick={e => e.stopPropagation()}>
            {detailModal.loading ? (
              <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-color)' }}>
                <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: 'var(--primary-color)', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
                <p>Loading details...</p>
              </div>
            ) : (
              <>
                {detailModal.image && (
                  <img
                    src={detailModal.image}
                    alt={detailModal.title}
                    style={{ width: '100%', height: '200px', objectFit: 'cover' }}
                  />
                )}
                <div style={{ padding: '24px' }}>
                  <h2 style={{ margin: '0 0 12px 0', fontSize: '1.5rem', color: 'var(--primary-color)' }}>
                    {detailModal.title || getPlaceSummary(detailModal)}
                  </h2>
                  <p style={{ margin: '0 0 16px 0', lineHeight: '1.6', color: isDarkMode ? '#cbd5e1' : '#475569' }}>
                    {detailModal.summary}
                  </p>
                  {detailModal.url && (
                    <a
                      href={detailModal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '10px 20px',
                        background: 'var(--primary-color)',
                        color: 'white',
                        textDecoration: 'none',
                        borderRadius: '10px',
                        fontSize: '0.9rem'
                      }}
                    >
                      <ExternalLink size={16} /> Read more on Wikipedia
                    </a>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Shareable Link Modal */}
      {shareableLink && (
        <div style={{
          position: 'fixed',
          bottom: '100px',
          right: '30px',
          zIndex: 10000,
          background: 'var(--panel-bg)',
          borderRadius: '12px',
          padding: '16px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          maxWidth: '300px',
          animation: 'slideUp 0.3s ease'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <strong style={{ color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Link size={14} /> Shareable Link Copied!
            </strong>
            <button onClick={() => setShareableLink(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
              <X size={16} />
            </button>
          </div>
          <p style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '8px' }}>
            Share this link with friends to let them view your trip plan:
          </p>
          <code style={{
            display: 'block',
            fontSize: '0.7rem',
            background: isDarkMode ? '#0f172a' : '#f1f5f9',
            padding: '8px',
            borderRadius: '6px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            color: 'var(--text-color)'
          }}>
            {shareableLink}
          </code>
        </div>
      )}

      <style jsx>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
        .marker-pin {
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .marker-pin:hover {
          transform: scale(1.1);
          box-shadow: 0 4px 15px rgba(0,0,0,0.4);
        }
        .custom-tooltip {
          z-index: 1000;
        }
        .custom-tooltip .leaflet-tooltip-content {
          margin: 0;
          padding: 0;
        }
      `}</style>
    </div>
  );
};

export default TripForm;