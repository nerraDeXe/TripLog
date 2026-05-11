import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Search, Plus, Trash2, Hotel, Save, X, Compass, ExternalLink, Info, Calendar, CheckCircle, Navigation, Heart, ArrowLeft, ArrowRight, Maximize2, Minimize2, Car, CloudRain, Sun, Cloud, Loader, Download, Moon, Coffee, Utensils, Camera, LocateFixed } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const RecenterMap = ({ location }) => {
  const map = useMap();
  useEffect(() => {
    if (location && location.length === 2 && location[0] && location[1]) {
      map.flyTo([location[0], location[1]], 13, { duration: 1.5 });
    }
  }, [location, map]);
  return null;
};

// Custom marker icons
const createCustomIcon = (color, number = null) => {
  if (typeof L === 'undefined' || !L.divIcon) return null;
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      background: ${color};
      width: ${number ? '32px' : '40px'};
      height: ${number ? '32px' : '40px'};
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      font-size: ${number ? '14px' : '20px'};
      border: 3px solid white;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3);
      transition: transform 0.2s;
    ">${number ? number : '📍'}</div>`,
    iconSize: [number ? 32 : 40, number ? 32 : 40],
    iconAnchor: [number ? 16 : 20, number ? 32 : 40],
    popupAnchor: [0, -20]
  });
};

// Validate location helper
const isValidLocation = (loc) => {
  return loc && 
         typeof loc.lat === 'number' && 
         typeof loc.lon === 'number' && 
         !isNaN(loc.lat) && 
         !isNaN(loc.lon) &&
         loc.lat >= -90 && 
         loc.lat <= 90 && 
         loc.lon >= -180 && 
         loc.lon <= 180;
};

const TripForm = ({ trip, onSave, onCancel, initialLocation, explorePlaces, selectedNearbyPlace, setSelectedNearbyPlace }) => {
  const { formatDistance } = useSettings();
  
  // Load saved data from localStorage
  const loadSavedData = () => {
    try {
      const savedTrip = localStorage.getItem('currentTrip');
      if (savedTrip && !trip) {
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
    return [3.1390, 101.6869]; // Default to Kuala Lumpur
  };
  
  const [name, setName] = useState(savedData?.name || trip?.name || '');
  const [locations, setLocations] = useState(() => {
    const locs = savedData?.locations || trip?.locations || [];
    return locs.filter(isValidLocation);
  });
  const [startDate, setStartDate] = useState(savedData?.startDate || (trip?.startDate ? new Date(trip.startDate).toISOString().split('T')[0] : ''));
  const [endDate, setEndDate] = useState(savedData?.endDate || (trip?.endDate ? new Date(trip.endDate).toISOString().split('T')[0] : ''));
  const [accommodations, setAccommodations] = useState(() => {
    const acc = savedData?.accommodations || trip?.accommodations || [];
    return acc.filter(isValidLocation);
  });
  const [notes, setNotes] = useState(savedData?.notes || trip?.notes || '');
  const [checklist, setChecklist] = useState(savedData?.checklist || trip?.checklist || []);
  const [itinerary, setItinerary] = useState(savedData?.itinerary || trip?.itinerary || []);
  const [status, setStatus] = useState(savedData?.status || trip?.status || 'Upcoming');
  const [activeTab, setActiveTab] = useState('locations');
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notification, setNotification] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved ? JSON.parse(saved) : false;
  });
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

  // Autosave state
  const [draftId, setDraftId] = useState(trip?._id || null);
  const [isSaving, setIsSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const autosaveTimerRef = useRef(null);
  const saveLockRef = useRef(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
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
  const [favorites, setFavorites] = useState(savedData?.favorites || trip?.favorites || []);
  const [showPackingTemplates, setShowPackingTemplates] = useState(false);
  const [packingTemplates, setPackingTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [distanceData, setDistanceData] = useState({});
  const [calculatingDistance, setCalculatingDistance] = useState(null);
  const [routeGeometries, setRouteGeometries] = useState({});
  const [showRouteOnMap, setShowRouteOnMap] = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Helper functions that were missing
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
    showNotification(`✓ Added ${template?.items?.length || 0} items from template`);
  };

  // Save to localStorage
  useEffect(() => {
    const saveToLocalStorage = () => {
      const tripData = {
        name,
        locations: locations.filter(isValidLocation),
        startDate,
        endDate,
        accommodations: accommodations.filter(isValidLocation),
        notes,
        checklist,
        itinerary,
        status,
        favorites
      };
      localStorage.setItem('currentTrip', JSON.stringify(tripData));
    };
    saveToLocalStorage();
  }, [name, locations, startDate, endDate, accommodations, notes, checklist, itinerary, status, favorites]);

  useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(isDarkMode));
  }, [isDarkMode]);

  // Check if map is ready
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

  // Fetch weather for locations
  useEffect(() => {
    const fetchWeather = async () => {
      const validLocations = locations.filter(isValidLocation);
      if (validLocations.length === 0) return;
      setWeatherLoading(true);
      const weatherResults = {};
      
      for (const loc of validLocations) {
        try {
          const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min`);
          const data = await res.json();
          
          const getWeatherIcon = (code) => {
            if (code === 0) return { icon: Sun, label: 'Clear sky', color: '#fbbf24' };
            if (code <= 3) return { icon: Cloud, label: 'Partly cloudy', color: '#94a3b8' };
            if (code >= 51 && code <= 67) return { icon: CloudRain, label: 'Rainy', color: '#60a5fa' };
            return { icon: Cloud, label: 'Cloudy', color: '#94a3b8' };
          };
          
          const weather = getWeatherIcon(data.current?.weather_code || 0);
          weatherResults[loc.name] = {
            temp: data.current?.temperature_2m,
            condition: weather.label,
            icon: weather.icon,
            color: weather.color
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

  // Calculate travel times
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
          times[`${i}-${i+1}`] = {
            duration: data.distance?.estimatedDrivingTime || 'N/A',
            km: data.distance?.km
          };
        } catch (err) {
          console.error('Travel time error:', err);
        }
      }
      
      setTravelTimes(times);
    };
    
    calculateTravelTimes();
  }, [locations]);

  // Fetch restaurants and attractions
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

  const addLocationFromMarker = (place) => {
    if (!place || !place.lat || !place.lon) {
      showNotification('Invalid location data', 'error');
      return;
    }
    
    const exists = locations.some(loc => 
      Math.abs(loc.lat - place.lat) < 0.0001 && Math.abs(loc.lon - place.lon) < 0.0001
    );
    
    if (exists) {
      showNotification(`⚠️ "${place.name?.split(',')[0] || place.name}" is already in your destinations`, 'warning');
      return;
    }
    
    const newLoc = { 
      name: place.name || place.display_name, 
      lat: place.lat, 
      lon: place.lon 
    };
    setLocations([...locations, newLoc]);
    setMapCenter([newLoc.lat, newLoc.lon]);
    showNotification(`✓ Added "${newLoc.name.split(',')[0]}" to destinations`);
  };

  const exportToPDF = async () => {
    setIsExporting(true);
    try {
      const element = document.getElementById('trip-content');
      if (!element) throw new Error('Content element not found');
      const canvas = await html2canvas(element, { scale: 2 });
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
      showNotification('✓ PDF exported successfully!');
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
      const placeName = place.name?.split(',')[0] || place.name;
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
    if (validLocations.length === 0) return;
    const lastLoc = validLocations[validLocations.length - 1];
    if (!lastLoc.lat || !lastLoc.lon) return;
    setExploreLoading(true);
    fetch(`http://localhost:5000/api/places?lat=${lastLoc.lat}&lon=${lastLoc.lon}&radius=${exploreRange}&offset=${offset}`)
      .then(res => res.json())
      .then(data => {
        if (!data.error && Array.isArray(data)) {
          let filteredData = data;
          if (exploreCategory !== 'all') {
            filteredData = data.filter(p => p.category?.toLowerCase().includes(exploreCategory.toLowerCase()));
          }
          filteredData = filteredData.filter(p => p.lat && p.lon);
          if (append) {
            setLocalExplorePlaces(prev => [...prev, ...filteredData]);
          } else {
            setLocalExplorePlaces(filteredData);
          }
          setShowExplorePlaces(true);
          setExploreHasMore(data.length >= 10);
        }
      })
      .catch(err => console.error("Dynamic Explore Error", err))
      .finally(() => setExploreLoading(false));
  };

  useEffect(() => {
    setExploreOffset(0);
    fetchExplorePlaces(0, false);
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
        estimatedDrivingTime: distObj.estimatedDrivingTime,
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
    showNotification(`✓ Added "${newLoc.name.split(',')[0]}" to destinations`);
  };

  const removeLocation = (index) => {
    const newLocs = [...locations];
    const removed = newLocs.splice(index, 1);
    setLocations(newLocs);
    showNotification(`🗑️ Removed "${removed[0].name.split(',')[0]}" from destinations`, 'info');
  };

  const addLocationToFavorites = (loc) => {
    if (!draftId) {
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
      showNotification(`❤️ Added "${loc.name.split(',')[0]}" to favorites`);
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
    showNotification(`🏨 Added "${hotel.name}" to accommodations`);
  };

  const removeHotel = (index) => {
    const newAcc = [...accommodations];
    const removed = newAcc.splice(index, 1);
    setAccommodations(newAcc);
    showNotification(`🗑️ Removed "${removed[0].name}" from accommodations`, 'info');
  };

  const handleSave = () => {
    if (!name || !startDate || !endDate) {
      showNotification("Please fill in the Trip Name, Start Date, and End Date before saving.", 'warning');
      return;
    }
    const tripData = {
      name, locations: locations.filter(isValidLocation), startDate, endDate, accommodations: accommodations.filter(isValidLocation), notes, checklist, itinerary, status, favorites
    };
    onSave(tripData);
    showNotification(`✓ Trip "${name}" saved successfully!`);
  };

  const getChecklistProgress = () => {
    if (checklist.length === 0) return 0;
    const completed = checklist.filter(item => item.checked).length;
    return (completed / checklist.length) * 100;
  };

  const getMapUrl = () => {
    if (mapType === 'satellite') {
      return "https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}";
    } else if (mapType === 'terrain') {
      return "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png";
    } else if (isDarkMode) {
      return "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
    } else {
      return "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
    }
  };

  const tabs = [
    { id: 'locations', label: '📍 Places', icon: MapPin },
    { id: 'itinerary', label: '📅 Itinerary', icon: Calendar },
    { id: 'packing', label: '🎒 Packing', icon: CheckCircle },
    { id: 'hotels', label: '🏨 Hotels', icon: Hotel },
    { id: 'notes', label: '📝 Notes', icon: Info },
  ];

  // Loading state
  if (!mapReady) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        background: isDarkMode ? '#0f172a' : '#047857'
      }}>
        <div style={{ textAlign: 'center', color: 'white' }}>
          <div style={{ width: '48px', height: '48px', border: '3px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
          <p>Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      display: 'flex', 
      height: '100vh', 
      overflow: 'hidden',
      background: isDarkMode ? '#0f172a' : '#047857'
    }}>
      {/* Sidebar */}
      <div style={{
        width: sidebarCollapsed ? '60px' : '480px',
        backgroundColor: isDarkMode ? '#1e293b' : 'white',
        color: isDarkMode ? '#e2e8f0' : '#1e293b',
        boxShadow: '0 0 40px rgba(0,0,0,0.1)',
        transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        zIndex: 10
      }}>
        {/* Sidebar Toggle Button */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          style={{
            position: 'absolute',
            right: '-12px',
            top: '50%',
            transform: 'translateY(-50%)',
            width: '24px',
            height: '48px',
            backgroundColor: isDarkMode ? '#334155' : 'white',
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
          <>
            {/* Header */}
            <div style={{
              padding: '24px',
              borderBottom: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
              background: isDarkMode ? '#0f172a' : '#047857',
              color: 'white'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600 }}>
                  {trip ? '✏️ Edit Trip' : '✨ Create New Trip'}
                </h2>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button 
                    onClick={() => setIsDarkMode(!isDarkMode)}
                    style={{
                      background: 'rgba(255,255,255,0.2)',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '8px',
                      color: 'white',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                    title="Toggle Dark Mode"
                  >
                    {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
                  </button>
                  <button 
                    onClick={exportToPDF}
                    disabled={isExporting}
                    style={{
                      background: 'rgba(255,255,255,0.2)',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      color: 'white',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.9rem'
                    }}
                  >
                    {isExporting ? <Loader size={16} className="spin" /> : <Download size={16} />}
                    PDF
                  </button>
                  <button 
                    onClick={onCancel}
                    style={{
                      background: 'rgba(255,255,255,0.2)',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      color: 'white',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.9rem'
                    }}
                  >
                    <X size={16} /> Cancel
                  </button>
                  <button 
                    onClick={handleSave}
                    style={{
                      background: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '8px 16px',
                      color: '#10B981',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: 600,
                      fontSize: '0.9rem'
                    }}
                  >
                    <Save size={16} /> Save
                  </button>
                </div>
              </div>
              
              {/* Autosave indicator */}
              <div style={{ fontSize: '0.75rem', opacity: 0.8, display: 'flex', alignItems: 'center', gap: '8px' }}>
                {isSaving ? (
                  <>
                    <div style={{ width: '12px', height: '12px', border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                    Saving...
                  </>
                ) : dirty ? (
                  <>Unsaved changes</>
                ) : lastSaved ? (
                  <>✓ Saved {new Date(lastSaved).toLocaleTimeString()}</>
                ) : null}
              </div>
            </div>

            {/* Timeline View Toggle */}
            <div style={{ 
              padding: '12px 16px', 
              borderBottom: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
              display: 'flex',
              gap: '8px',
              background: isDarkMode ? '#1e293b' : 'white'
            }}>
              <button
                onClick={() => setShowTimelineView(true)}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: '8px',
                  border: 'none',
                  background: showTimelineView ? '#10B981' : 'transparent',
                  color: showTimelineView ? 'white' : (isDarkMode ? '#94a3b8' : '#64748b'),
                  cursor: 'pointer',
                  fontWeight: 500,
                  fontSize: '0.85rem'
                }}
              >
                📍 Timeline View
              </button>
              <button
                onClick={() => setShowTimelineView(false)}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: '8px',
                  border: 'none',
                  background: !showTimelineView ? '#10B981' : 'transparent',
                  color: !showTimelineView ? 'white' : (isDarkMode ? '#94a3b8' : '#64748b'),
                  cursor: 'pointer',
                  fontWeight: 500,
                  fontSize: '0.85rem'
                }}
              >
                📋 List View
              </button>
            </div>

            {/* Tabs */}
            <div style={{ 
              display: 'flex', 
              borderBottom: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`, 
              padding: '0 16px', 
              gap: '4px', 
              overflowX: 'auto',
              background: isDarkMode ? '#1e293b' : 'white'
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
                      color: activeTab === tab.id ? '#10B981' : (isDarkMode ? '#94a3b8' : '#64748b'),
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
            <div id="trip-content" style={{ flex: 1, overflowY: 'auto', padding: '20px', background: isDarkMode ? '#0f172a' : '#f8fafc' }}>
              {/* Basic Info Section */}
              <div style={{ 
                marginBottom: '24px', 
                background: isDarkMode ? '#1e293b' : 'white', 
                borderRadius: '12px', 
                padding: '16px',
                border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`
              }}>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Trip Name"
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                    borderRadius: '8px',
                    fontSize: '1rem',
                    fontWeight: 500,
                    marginBottom: '12px',
                    background: isDarkMode ? '#0f172a' : 'white',
                    color: isDarkMode ? '#e2e8f0' : '#1e293b'
                  }}
                />
                <div style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '0.75rem', color: isDarkMode ? '#94a3b8' : '#64748b', marginBottom: '4px', display: 'block' }}>Start Date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={e => setStartDate(e.target.value)}
                      style={{ 
                        width: '100%', 
                        padding: '8px', 
                        border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`, 
                        borderRadius: '6px',
                        background: isDarkMode ? '#0f172a' : 'white',
                        color: isDarkMode ? '#e2e8f0' : '#1e293b'
                      }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '0.75rem', color: isDarkMode ? '#94a3b8' : '#64748b', marginBottom: '4px', display: 'block' }}>End Date</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={e => setEndDate(e.target.value)}
                      min={startDate}
                      disabled={!startDate}
                      style={{ 
                        width: '100%', 
                        padding: '8px', 
                        border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`, 
                        borderRadius: '6px',
                        background: isDarkMode ? '#0f172a' : 'white',
                        color: isDarkMode ? '#e2e8f0' : '#1e293b'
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
                    border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`, 
                    borderRadius: '6px',
                    background: isDarkMode ? '#0f172a' : 'white',
                    color: isDarkMode ? '#e2e8f0' : '#1e293b'
                  }}
                >
                  <option value="Upcoming">🚀 Upcoming</option>
                  <option value="Completed">✅ Completed</option>
                  <option value="Draft">📝 Draft</option>
                </select>
              </div>

              {/* Timeline View */}
              {showTimelineView && locations.length > 0 && (
                <div style={{ marginBottom: '24px', position: 'relative' }}>
                  <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '16px', color: isDarkMode ? '#e2e8f0' : '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Navigation size={18} /> Smart Timeline
                  </h3>
                  <div style={{ position: 'relative', paddingLeft: '30px' }}>
                    <div style={{
                      position: 'absolute',
                      left: '15px',
                      top: '20px',
                      bottom: '20px',
                      width: '2px',
                      background: '#10B981',
                      opacity: 0.3
                    }} />
                    
                    {locations.map((loc, idx) => (
                      <div key={idx} style={{ marginBottom: idx < locations.length - 1 ? '24px' : '0', position: 'relative' }}>
                        <div style={{
                          position: 'absolute',
                          left: '-22px',
                          top: '8px',
                          width: '12px',
                          height: '12px',
                          borderRadius: '50%',
                          background: '#10B981',
                          border: `2px solid ${isDarkMode ? '#1e293b' : 'white'}`,
                          zIndex: 1
                        }} />
                        
                        <div style={{
                          background: isDarkMode ? '#1e293b' : 'white',
                          borderRadius: '12px',
                          padding: '16px',
                          border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div style={{
                                width: '32px',
                                height: '32px',
                                background: '#10B981',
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
                                <div style={{ fontWeight: 600 }}>{loc.name?.split(',')[0] || loc.name}</div>
                                <div style={{ fontSize: '0.7rem', color: isDarkMode ? '#94a3b8' : '#64748b' }}>{loc.name}</div>
                              </div>
                            </div>
                            
                            {weatherData[loc.name] && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 8px', background: isDarkMode ? '#0f172a' : '#f1f5f9', borderRadius: '8px' }}>
                                {React.createElement(weatherData[loc.name].icon, { size: 14, color: weatherData[loc.name].color })}
                                <span style={{ fontSize: '0.75rem' }}>{weatherData[loc.name].temp}°C</span>
                              </div>
                            )}
                          </div>
                          
                          {idx < locations.length - 1 && travelTimes[`${idx}-${idx+1}`] && (
                            <div style={{
                              marginTop: '12px',
                              paddingTop: '12px',
                              borderTop: `1px dashed ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              fontSize: '0.75rem',
                              color: '#10B981'
                            }}>
                              <Car size={14} />
                              <span>🚗 {travelTimes[`${idx}-${idx+1}`].duration} • {formatDistance(travelTimes[`${idx}-${idx+1}`].km)}</span>
                              <span>→ {locations[idx + 1].name?.split(',')[0]}</span>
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
                      <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                      <input
                        style={{ 
                          paddingLeft: '36px',
                          width: '100%',
                          padding: '12px',
                          border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                          borderRadius: '8px',
                          background: isDarkMode ? '#1e293b' : 'white',
                          color: isDarkMode ? '#e2e8f0' : '#1e293b'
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
                    {searchResults.length > 0 && (
                      <div style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        background: isDarkMode ? '#1e293b' : 'white',
                        border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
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
                              borderBottom: `1px solid ${isDarkMode ? '#334155' : '#f1f5f9'}`,
                              cursor: 'pointer',
                              transition: 'background 0.15s',
                              color: isDarkMode ? '#e2e8f0' : '#1e293b'
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = isDarkMode ? '#334155' : '#D1FAE5'}
                            onMouseLeave={e => e.currentTarget.style.background = isDarkMode ? '#1e293b' : 'white'}
                          >
                            <div style={{ fontWeight: 500 }}>{result.display_name.split(',')[0]}</div>
                            <div style={{ fontSize: '0.75rem', color: isDarkMode ? '#94a3b8' : '#64748b' }}>{result.display_name}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quick category filters */}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {[
                      { icon: Coffee, label: 'Cafes', category: 'cafe' },
                      { icon: Utensils, label: 'Restaurants', category: 'restaurant' },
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
                          border: `1px solid ${exploreCategory === filter.category ? '#10B981' : (isDarkMode ? '#334155' : '#e2e8f0')}`,
                          background: exploreCategory === filter.category ? '#10B981' : 'transparent',
                          color: exploreCategory === filter.category ? 'white' : (isDarkMode ? '#94a3b8' : '#64748b'),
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

                  {/* Locations List */}
                  <div>
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '12px', color: isDarkMode ? '#e2e8f0' : '#1e293b' }}>
                      📍 Destinations ({locations.length})
                    </h3>
                    {locations.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '40px', color: isDarkMode ? '#64748b' : '#94a3b8' }}>
                        <MapPin size={48} strokeWidth={1} />
                        <p style={{ marginTop: '12px' }}>No destinations added yet.<br />Search above or click on map pins to add places.</p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {locations.map((loc, idx) => (
                          <div
                            key={idx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '12px',
                              background: isDarkMode ? '#1e293b' : '#f8fafc',
                              borderRadius: '8px',
                              border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                              <div style={{
                                width: '28px',
                                height: '28px',
                                background: '#10B981',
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
                                <div style={{ fontWeight: 500, fontSize: '0.9rem', color: isDarkMode ? '#e2e8f0' : '#1e293b' }}>{loc.name?.split(',')[0] || loc.name}</div>
                                <div style={{ fontSize: '0.7rem', color: isDarkMode ? '#94a3b8' : '#64748b' }}>{loc.name}</div>
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                onClick={() => openDetailModal(loc)}
                                style={{ background: 'none', border: 'none', color: '#10B981', cursor: 'pointer', padding: '4px' }}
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

                  {/* Distance Card */}
                  {locations.length > 1 && (
                    <div style={{
                      background: isDarkMode ? '#1e293b' : '#047857',
                      borderRadius: '12px',
                      padding: '16px',
                      color: 'white'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                        <Navigation size={20} />
                        <h3 style={{ margin: 0, fontSize: '0.9rem' }}>Route Distance</h3>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                        {locations.map((loc, i) => i < locations.length - 1 && (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
                            <span>{loc.name?.split(',')[0]}</span>
                            <span>→</span>
                            <span>{locations[i + 1].name?.split(',')[0]}</span>
                            <span style={{ marginLeft: 'auto', fontWeight: 600 }}>
                              {distanceData[`${i}-${i+1}`] ? formatDistance(distanceData[`${i}-${i+1}`].km) : '--'}
                            </span>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={async () => {
                          for (let i = 0; i < locations.length - 1; i++) {
                            setCalculatingDistance(`${i}-${i+1}`);
                            const dist = await calculateDistance(locations[i], locations[i + 1], i);
                            if (dist) setDistanceData(prev => ({ ...prev, [`${i}-${i+1}`]: dist }));
                          }
                          setCalculatingDistance(null);
                        }}
                        style={{
                          width: '100%',
                          padding: '10px',
                          background: 'rgba(255,255,255,0.2)',
                          border: 'none',
                          borderRadius: '8px',
                          color: 'white',
                          cursor: 'pointer',
                          fontWeight: 600,
                          fontSize: '0.85rem'
                        }}
                        disabled={calculatingDistance}
                      >
                        {calculatingDistance ? 'Calculating...' : 'Calculate Distances'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Itinerary Tab */}
              {activeTab === 'itinerary' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {itinerary.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '60px 20px', color: isDarkMode ? '#64748b' : '#94a3b8' }}>
                      <Calendar size={48} strokeWidth={1} />
                      <p style={{ marginTop: '12px' }}>Set start and end dates to create your itinerary.</p>
                    </div>
                  ) : (
                    itinerary.map((day, idx) => (
                      <details key={idx} open={idx === 0} style={{
                        background: isDarkMode ? '#1e293b' : '#f8fafc',
                        borderRadius: '12px',
                        border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                        overflow: 'hidden'
                      }}>
                        <summary style={{
                          padding: '16px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          background: isDarkMode ? '#0f172a' : 'white',
                          borderBottom: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                          color: isDarkMode ? '#e2e8f0' : '#1e293b'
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
                              border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                              borderRadius: '8px',
                              marginBottom: '16px',
                              minHeight: '80px',
                              resize: 'vertical',
                              background: isDarkMode ? '#0f172a' : 'white',
                              color: isDarkMode ? '#e2e8f0' : '#1e293b'
                            }}
                          />
                          
                          <div style={{ marginBottom: '12px' }}>
                            <div style={{ fontWeight: 500, marginBottom: '8px', fontSize: '0.85rem', color: isDarkMode ? '#e2e8f0' : '#1e293b' }}>Places to visit:</div>
                            {day.places?.map((place, pIdx) => (
                              <div key={pIdx} style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '8px',
                                background: isDarkMode ? '#0f172a' : 'white',
                                borderRadius: '6px',
                                marginBottom: '6px',
                                border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`
                              }}>
                                <span style={{ fontSize: '0.85rem', color: isDarkMode ? '#e2e8f0' : '#1e293b' }}>{place.name?.split(',')[0] || place.name}</span>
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
                                border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                                borderRadius: '8px',
                                fontSize: '0.85rem',
                                background: isDarkMode ? '#0f172a' : 'white',
                                color: isDarkMode ? '#e2e8f0' : '#1e293b'
                              }}
                            />
                            {itinSearchResults[idx]?.length > 0 && (
                              <div style={{
                                position: 'absolute',
                                top: '100%',
                                left: 0,
                                right: 0,
                                background: isDarkMode ? '#1e293b' : 'white',
                                border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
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
                                    style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: `1px solid ${isDarkMode ? '#334155' : '#f1f5f9'}` }}
                                  >
                                    <div style={{ fontSize: '0.85rem', fontWeight: 500, color: isDarkMode ? '#e2e8f0' : '#1e293b' }}>{result.display_name.split(',')[0]}</div>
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
                      color: '#047857'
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
                            background: isDarkMode ? '#1e293b' : 'white',
                            border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                            borderRadius: '8px',
                            textAlign: 'left',
                            cursor: 'pointer',
                            color: isDarkMode ? '#e2e8f0' : '#1e293b'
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
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.8rem', color: isDarkMode ? '#e2e8f0' : '#1e293b' }}>
                        <span>Packing Progress</span>
                        <span style={{ color: '#047857', fontWeight: 600 }}>{Math.round(getChecklistProgress())}%</span>
                      </div>
                      <div style={{ background: '#e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
                        <div style={{
                          width: `${getChecklistProgress()}%`,
                          height: '6px',
                          background: '#10B981',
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
                          style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#10B981' }}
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
                            border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                            borderRadius: '6px',
                            fontSize: '0.85rem',
                            background: isDarkMode ? '#0f172a' : 'white',
                            color: isDarkMode ? '#e2e8f0' : '#1e293b'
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
                      color: '#047857'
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
                      background: '#10B981',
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
                          borderBottom: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}>
                          <div>
                            <div style={{ fontWeight: 500, color: isDarkMode ? '#e2e8f0' : '#1e293b' }}>{hotel.name}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{hotel.address}</div>
                          </div>
                          <button
                            onClick={() => addHotel(hotel)}
                            style={{
                              padding: '6px 12px',
                              background: '#10B981',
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
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '12px', color: isDarkMode ? '#e2e8f0' : '#1e293b' }}>🏨 Your Accommodations</h3>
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
                            <div style={{ fontSize: '0.75rem', color: '#047857' }}>{hotel.address}</div>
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
                    border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                    borderRadius: '12px',
                    resize: 'vertical',
                    fontSize: '0.9rem',
                    lineHeight: '1.6',
                    background: isDarkMode ? '#1e293b' : 'white',
                    color: isDarkMode ? '#e2e8f0' : '#1e293b'
                  }}
                />
              )}
            </div>
          </>
        ) : (
          /* Collapsed Sidebar */
          <div style={{ padding: '20px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', background: isDarkMode ? '#1e293b' : 'white', height: '100%' }}>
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
                    background: activeTab === tab.id ? '#10B981' : 'transparent',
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
              onClick={() => setIsDarkMode(!isDarkMode)}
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
              onClick={handleSave}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: '#10B981',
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

      {/* Map Area */}
      <div style={{
        flex: 1,
        position: 'relative',
        margin: isMapFullscreen ? 0 : '12px 12px 12px 0',
        borderRadius: isMapFullscreen ? 0 : '16px',
        overflow: 'hidden',
        transition: 'all 0.3s'
      }}>
        <MapContainer
          center={mapCenter}
          zoom={13}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
          key={`map-${mapCenter[0]}-${mapCenter[1]}`}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url={getMapUrl()}
          />
          <RecenterMap location={mapCenter} />
          
          {/* Route Polylines */}
          {showRouteOnMap && Object.entries(routeGeometries).map(([key, geometry]) => (
            geometry && geometry.length > 0 && (
              <Polyline 
                key={key} 
                positions={geometry} 
                pathOptions={{ color: '#10B981', weight: 4, opacity: 0.8 }}
              />
            )
          ))}
          
          {/* Base Locations - only valid ones */}
          {locations.filter(isValidLocation).map((loc, i) => {
            const icon = createCustomIcon('#10B981', (i + 1).toString());
            if (!icon) return null;
            return (
              <Marker 
                key={`loc-${i}`} 
                position={[loc.lat, loc.lon]}
                icon={icon}
              >
                <Popup>
                  <div style={{ padding: '8px' }}>
                    <strong>{loc.name?.split(',')[0] || loc.name}</strong>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>{loc.name}</div>
                    {weatherData[loc.name] && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '8px', fontSize: '0.7rem' }}>
                        {React.createElement(weatherData[loc.name].icon, { size: 12, color: weatherData[loc.name].color })}
                        <span>{weatherData[loc.name].temp}°C • {weatherData[loc.name].condition}</span>
                      </div>
                    )}
                    <button
                      onClick={() => openDetailModal(loc)}
                      style={{
                        marginTop: '8px',
                        padding: '4px 8px',
                        background: '#10B981',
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
              </Marker>
            );
          })}
          
          {/* Hotels */}
          {accommodations.filter(isValidLocation).map((acc, i) => {
            const icon = createCustomIcon('#ef4444');
            if (!icon) return null;
            return (
              <Marker 
                key={`hotel-${i}`} 
                position={[acc.lat, acc.lon]}
                icon={icon}
                eventHandlers={{
                  click: () => addLocationFromMarker(acc)
                }}
              >
                <Popup>
                  <strong>{acc.name}</strong><br/>
                  Hotel
                  <button
                    onClick={() => addLocationFromMarker(acc)}
                    style={{
                      marginTop: '8px',
                      padding: '4px 8px',
                      background: '#10B981',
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
              </Marker>
            );
          })}
          
          {/* Restaurants */}
          {restaurants.filter(r => r.lat && r.lon).map((restaurant, i) => {
            const icon = createCustomIcon('#f97316');
            if (!icon) return null;
            return (
              <Marker 
                key={`restaurant-${i}`} 
                position={[restaurant.lat, restaurant.lon]}
                icon={icon}
                eventHandlers={{
                  click: () => addLocationFromMarker(restaurant)
                }}
              >
                <Popup>
                  <strong>{restaurant.name}</strong><br/>
                  🍽️ Restaurant
                  <button
                    onClick={() => addLocationFromMarker(restaurant)}
                    style={{
                      marginTop: '8px',
                      padding: '4px 8px',
                      background: '#10B981',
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
              </Marker>
            );
          })}
          
          {/* Attractions */}
          {attractions.filter(a => a.lat && a.lon).map((attraction, i) => {
            const icon = createCustomIcon('#8b5cf6');
            if (!icon) return null;
            return (
              <Marker 
                key={`attraction-${i}`} 
                position={[attraction.lat, attraction.lon]}
                icon={icon}
                eventHandlers={{
                  click: () => addLocationFromMarker(attraction)
                }}
              >
                <Popup>
                  <strong>{attraction.name}</strong><br/>
                  🏛️ Attraction
                  <button
                    onClick={() => addLocationFromMarker(attraction)}
                    style={{
                      marginTop: '8px',
                      padding: '4px 8px',
                      background: '#10B981',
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
              </Marker>
            );
          })}
          
          {/* Explore Nearby */}
          {showExplorePlaces && localExplorePlaces.filter(p => p.lat && p.lon).map((place, i) => {
            const icon = createCustomIcon('#f59e0b');
            if (!icon) return null;
            return (
              <Marker 
                key={`explore-${i}`} 
                position={[place.lat, place.lon]}
                icon={icon}
                eventHandlers={{
                  click: () => addLocationFromMarker(place)
                }}
              >
                <Popup>
                  <strong>{place.name}</strong><br/>
                  {place.category}
                  <button
                    onClick={() => addLocationFromMarker(place)}
                    style={{
                      marginTop: '8px',
                      padding: '4px 8px',
                      background: '#10B981',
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
              </Marker>
            );
          })}
        </MapContainer>

        {/* Map Type Controls */}
        <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 1000, display: 'flex', gap: '8px', background: isDarkMode ? '#1e293b' : 'white', padding: '8px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <button
            onClick={() => setMapType('default')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: 'none',
              background: mapType === 'default' ? '#10B981' : 'transparent',
              color: mapType === 'default' ? 'white' : (isDarkMode ? '#94a3b8' : '#64748b'),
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
              background: mapType === 'satellite' ? '#10B981' : 'transparent',
              color: mapType === 'satellite' ? 'white' : (isDarkMode ? '#94a3b8' : '#64748b'),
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
              background: mapType === 'terrain' ? '#10B981' : 'transparent',
              color: mapType === 'terrain' ? 'white' : (isDarkMode ? '#94a3b8' : '#64748b'),
              cursor: 'pointer',
              fontSize: '0.7rem'
            }}
          >
            Terrain
          </button>
        </div>

        {/* Explore Nearby Panel */}
        {showExplorePlaces && localExplorePlaces.length > 0 && locations.length > 0 && (
          <div style={{
            position: 'absolute',
            bottom: '20px',
            right: '20px',
            width: '360px',
            maxHeight: '400px',
            background: isDarkMode ? '#1e293b' : 'white',
            borderRadius: '16px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
            overflow: 'hidden',
            zIndex: 1000,
            border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`
          }}>
            <div style={{
              padding: '16px',
              background: '#047857',
              color: 'white',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Compass size={20} />
                <h3 style={{ margin: 0, fontSize: '1rem' }}>Explore Nearby</h3>
                <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>Click any pin to add</span>
              </div>
              <button
                onClick={() => setShowExplorePlaces(false)}
                style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            
            {/* Category Filter */}
            <div style={{ padding: '12px', borderBottom: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`, display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {['all', 'restaurant', 'cafe', 'museum', 'park', 'hotel'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setExploreCategory(cat)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '20px',
                    border: '1px solid #10B981',
                    background: exploreCategory === cat ? '#D1FAE5' : 'transparent',
                    color: exploreCategory === cat ? '#047857' : (isDarkMode ? '#94a3b8' : '#64748b'),
                    cursor: 'pointer',
                    fontSize: '0.7rem',
                    fontWeight: exploreCategory === cat ? 600 : 400
                  }}
                >
                  {cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                </button>
              ))}
            </div>

            {/* Places List */}
            <div style={{ maxHeight: '280px', overflowY: 'auto', padding: '12px' }}>
              {localExplorePlaces.map((place, idx) => (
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
                      <div style={{ width: '48px', height: '48px', borderRadius: '8px', background: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <MapPin size={24} color="#10B981" />
                      </div>
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem', color: isDarkMode ? '#e2e8f0' : '#1e293b' }}>{place.name}</div>
                      <div style={{ fontSize: '0.7rem', color: isDarkMode ? '#94a3b8' : '#64748b' }}>{place.category} • {place.distance}m</div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addLocationFromMarker(place);
                      }}
                      style={{
                        padding: '6px 10px',
                        background: '#10B981',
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
              ))}
            </div>

            {exploreHasMore && (
              <button
                onClick={() => {
                  const newOffset = exploreOffset + 10;
                  setExploreOffset(newOffset);
                  fetchExplorePlaces(newOffset, true);
                }}
                disabled={exploreLoading}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: '#D1FAE5',
                  border: 'none',
                  borderTop: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                  cursor: 'pointer',
                  color: '#047857',
                  fontWeight: 500
                }}
              >
                {exploreLoading ? 'Loading...' : 'Load More'}
              </button>
            )}
          </div>
        )}

        {/* Map Controls */}
        <div style={{ position: 'absolute', bottom: '20px', left: '20px', zIndex: 1000, display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setIsMapFullscreen(!isMapFullscreen)}
            style={{
              background: isDarkMode ? '#1e293b' : 'white',
              border: 'none',
              borderRadius: '10px',
              padding: '10px',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#047857'
            }}
          >
            {isMapFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
          
          {/* Recenter Button */}
          <button
            onClick={() => {
              const validLocs = locations.filter(isValidLocation);
              if (validLocs.length > 0) {
                setMapCenter([validLocs[0].lat, validLocs[0].lon]);
              } else {
                setMapCenter(getValidInitialLocation());
              }
              showNotification('🗺️ Map recentered!', 'info');
            }}
            style={{
              background: isDarkMode ? '#1e293b' : 'white',
              border: 'none',
              borderRadius: '10px',
              padding: '10px',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#047857'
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
                    showNotification('📍 Showing your current location', 'info');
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
              background: isDarkMode ? '#1e293b' : 'white',
              border: 'none',
              borderRadius: '10px',
              padding: '10px',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#047857'
            }}
            title="Show my location"
          >
            <Navigation size={18} />
          </button>
          
          {locations.length > 1 && !showRouteOnMap && (
            <button
              onClick={() => setShowRouteOnMap(true)}
              style={{
                background: '#10B981',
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
              <Navigation size={18} /> Show Route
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
            background: notification.type === 'success' ? '#10B981' : notification.type === 'warning' ? '#f59e0b' : notification.type === 'error' ? '#ef4444' : '#047857',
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
            {notification.type === 'success' && '✓'}
            {notification.type === 'warning' && '⚠️'}
            {notification.type === 'error' && '✗'}
            {notification.type === 'info' && 'ℹ️'}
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
            background: isDarkMode ? '#1e293b' : 'white',
            borderRadius: '24px',
            maxWidth: '500px',
            width: '100%',
            maxHeight: '80vh',
            overflowY: 'auto',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            animation: 'slideUp 0.3s ease'
          }} onClick={e => e.stopPropagation()}>
            {detailModal.loading ? (
              <div style={{ padding: '60px', textAlign: 'center', color: isDarkMode ? '#e2e8f0' : '#1e293b' }}>
                <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: '#10B981', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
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
                  <h2 style={{ margin: '0 0 12px 0', fontSize: '1.5rem', color: '#047857' }}>
                    {detailModal.title || detailModal.name?.split(',')[0]}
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
                        background: '#10B981',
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
      `}</style>
    </div>
  );
};

export default TripForm;