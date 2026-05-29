import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMap, Polyline, Tooltip } from 'react-leaflet';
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
import { generateTripItineraryPdf } from '../utils/tripItineraryPdf';

import { 
  getPlaceSummary, getRouteLegColor, locationPhotoKey, fetchVenuePhotoForPin, 
  createCustomIcon, isValidLocation, ensureLocationPhotosLoaded,
  getCategoryIcon, calculateRealisticTravelTime, getLocalDateString,
  calculateBearing, createArrowIcon
} from '../utils/tripHelpers';
import { CustomMarkerWithTooltip } from './trip-form/CustomMarkerWithTooltip';
import { RecenterMap, FitRouteBounds, FitExploreBounds } from './trip-form/MapHelpers';
import { useWeather } from '../hooks/useWeather';
import { useTravelTimes } from '../hooks/useTravelTimes';
import { useExplorePlaces } from '../hooks/useExplorePlaces';
import { BasicInfoSection } from './trip-form/BasicInfoSection';
import { TimelineView } from './trip-form/TimelineView';
import { LocationsTab } from './trip-form/tabs/LocationsTab';
import { ItineraryTab } from './trip-form/tabs/ItineraryTab';
import { PackingTab } from './trip-form/tabs/PackingTab';
import { NotesTab } from './trip-form/tabs/NotesTab';



const TripForm = ({ trip, onSave, onCancel, onDirtyChange, initialLocation, explorePlaces, selectedNearbyPlace, setSelectedNearbyPlace, readOnly = false }) => {
  const navigate = useNavigate();
  const { formatDistance, isDarkMode, toggleDarkMode } = useSettings();
  
  const [isEditMode, setIsEditMode] = useState(!readOnly);

  useEffect(() => {
    setIsEditMode(!readOnly);
  }, [readOnly, trip]);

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
  
  // Get valid initial location
  const getValidInitialLocation = () => {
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
    return '';
  });
  
  const [locations, setLocations] = useState(() => {
    if (trip?.locations?.length > 0) return trip.locations.filter(isValidLocation);
    return [];
  });
  
  const [startDate, setStartDate] = useState(() => {
    if (trip?.startDate) return new Date(trip.startDate).toISOString().split('T')[0];
    return '';
  });
  
  const [endDate, setEndDate] = useState(() => {
    if (trip?.endDate) return new Date(trip.endDate).toISOString().split('T')[0];
    return '';
  });
  
  const [accommodations, setAccommodations] = useState(() => {
    if (trip?.accommodations?.length > 0) return trip.accommodations.filter(isValidLocation);
    return [];
  });
  
  const [notes, setNotes] = useState(() => {
    if (trip?.notes) return trip.notes;
    return '';
  });
  
  const [checklist, setChecklist] = useState(() => {
    if (trip?.checklist?.length > 0) return trip.checklist;
    return [];
  });
  
  const [itinerary, setItinerary] = useState(() => {
    if (trip?.itinerary?.length > 0) return trip.itinerary;
    return [];
  });
  
  const [status, setStatus] = useState(() => {
    if (trip?.status) return trip.status;
    return 'Upcoming';
  });
  
  const [activeTab, setActiveTab] = useState('locations');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notification, setNotification] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const { weatherData, weatherLoading } = useWeather(locations);
  const { travelTimes } = useTravelTimes(locations);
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
  const [stayDurations, setStayDurations] = useState(trip?.stayDurations || {});

  const resetFormState = () => {
    setName(trip?.name || '');
    setLocations(trip?.locations?.filter(isValidLocation) || []);
    setStartDate(trip?.startDate ? new Date(trip.startDate).toISOString().split('T')[0] : '');
    setEndDate(trip?.endDate ? new Date(trip.endDate).toISOString().split('T')[0] : '');
    setAccommodations(trip?.accommodations?.filter(isValidLocation) || []);
    setNotes(trip?.notes || '');
    setChecklist(trip?.checklist || []);
    setItinerary(trip?.itinerary || []);
    setStatus(trip?.status || 'Upcoming');
    setFavorites(trip?.favorites || []);
    setStayDurations(trip?.stayDurations || {});
    setDirty(false);
  };

  const handleCancel = () => {
    if (trip) { // We are editing an existing trip
      resetFormState();
      setIsEditMode(false);
    } else { // We are creating a new trip, go back to dashboard
      onCancel();
    }
  };

  const handleStartDateChange = (newVal) => {
    const hasDates = locations.some(loc => loc.date);
    if (hasDates) {
      const confirmReset = window.confirm("Changing the trip dates will reset the visit dates for all destinations. Do you want to proceed?");
      if (!confirmReset) return;
      // Reset dates
      const resetLocs = locations.map(loc => {
        const { date, ...rest } = loc;
        return rest;
      });
      setLocations(resetLocs);
    }
    setStartDate(newVal);
    if (endDate && endDate < newVal) {
      setEndDate('');
    }
  };

  const handleEndDateChange = (newVal) => {
    const hasDates = locations.some(loc => loc.date);
    if (hasDates) {
      const confirmReset = window.confirm("Changing the trip dates will reset the visit dates for all destinations. Do you want to proceed?");
      if (!confirmReset) return;
      // Reset dates
      const resetLocs = locations.map(loc => {
        const { date, ...rest } = loc;
        return rest;
      });
      setLocations(resetLocs);
    }
    setEndDate(newVal);
  };

  // Save state
  const [draftId, setDraftId] = useState(trip?._id || null);
  const [isSaving, setIsSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [showUnsavedLeaveModal, setShowUnsavedLeaveModal] = useState(false);
  const pendingLeaveActionRef = useRef(null);
  const initialMountRef = useRef(true);
  const locationPhotoEnrichKeysRef = useRef(new Set());

  // Search state
  const [searchQuery, setSearchQuery] = useState(selectedNearbyPlace?.name || '');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [mapCenter, setMapCenter] = useState(getValidInitialLocation);
  const searchTimerRef = useRef(null);
  const itinTimerRefs = useRef({});
  
  // Explore state
  const [selectedExploreIndex, setSelectedExploreIndex] = useState(() => {
    return locations.length > 0 ? locations.length - 1 : -1;
  });

  const exploreCenter = useMemo(() => {
    if (selectedExploreIndex >= 0 && locations[selectedExploreIndex]) {
      return {
        lat: locations[selectedExploreIndex].lat,
        lon: locations[selectedExploreIndex].lon
      };
    }
    return null;
  }, [selectedExploreIndex, locations]);

  const prevLocationsLength = useRef(locations.length);
  useEffect(() => {
    if (locations.length > prevLocationsLength.current) {
      setSelectedExploreIndex(locations.length - 1);
    } else if (locations.length === 0) {
      setSelectedExploreIndex(-1);
    } else if (selectedExploreIndex >= locations.length) {
      setSelectedExploreIndex(locations.length - 1);
    }
    prevLocationsLength.current = locations.length;
  }, [locations.length, selectedExploreIndex]);

  const {
    localExplorePlaces, setLocalExplorePlaces,
    showExplorePlaces, setShowExplorePlaces,
    exploreRange, setExploreRange,
    exploreOffset, setExploreOffset,
    exploreLoading, setExploreLoading,
    exploreHasMore, setExploreHasMore,
    exploreCategory, setExploreCategory,
    exploreNotice, setExploreNotice,
    fetchExplorePlaces
  } = useExplorePlaces(locations, explorePlaces, userLocation || initialLocation, exploreCenter);

  // Itinerary place search state
  const [itinSearchQuery, setItinSearchQuery] = useState({});
  const [itinSearchResults, setItinSearchResults] = useState({});
  const [itinSearchLoading, setItinSearchLoading] = useState({});
  
  // Hotels state
  const [hotelResults, setHotelResults] = useState([]);
  const [searchingHotels, setSearchingHotels] = useState(false);
  const [hotelLoading, setHotelLoading] = useState(false);
  const [activeHotelSearchIndex, setActiveHotelSearchIndex] = useState(null);

  // Detail modal state
  const [detailModal, setDetailModal] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Favorites state
  const [favorites, setFavorites] = useState(() => {
    if (trip?.favorites?.length > 0) return trip.favorites;
    return [];
  });
  const [showPackingTemplates, setShowPackingTemplates] = useState(false);
  const [packingTemplates, setPackingTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [distanceData, setDistanceData] = useState({});
  const [calculatingDistance, setCalculatingDistance] = useState(null);
  const [routeGeometries, setRouteGeometries] = useState({});
  const [showRouteOnMap, setShowRouteOnMap] = useState(false);

  // Add selected nearby place to locations if provided
  const today = new Date().toISOString().split('T')[0];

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

  const handleDragOver = (e, dropIndex) => {
    if (draggedItemIndex === null) return;
    const dragItem = locations[draggedItemIndex];
    const dropItem = locations[dropIndex];
    if (!dragItem || !dropItem) return;

    const dateA = getLocalDateString(dragItem.date);
    const dateB = getLocalDateString(dropItem.date);
    const isSameDay = (dateA && dateB && dateA === dateB);
    const isBothUndated = (!dateA && !dateB);

    if (isSameDay || isBothUndated) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    }
  };

  const handleDrop = (e, dropIndex) => {
    e.preventDefault();
    const dragIndex = draggedItemIndex;
    if (dragIndex === null || dragIndex === dropIndex) return;

    const dragItem = locations[dragIndex];
    const dropItem = locations[dropIndex];
    if (!dragItem || !dropItem) return;

    const dateA = getLocalDateString(dragItem.date);
    const dateB = getLocalDateString(dropItem.date);
    const isSameDay = (dateA && dateB && dateA === dateB);
    const isBothUndated = (!dateA && !dateB);

    if (isSameDay || isBothUndated) {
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
    }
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

  useEffect(() => {
    if (initialMountRef.current) {
      initialMountRef.current = false;
      return;
    }
    if (isEditMode) {
      setDirty(true);
    }
  }, [name, locations, startDate, endDate, accommodations, notes, checklist, itinerary, status, favorites, stayDurations, isEditMode]);

  useEffect(() => {
    if (typeof onDirtyChange === 'function') {
      onDirtyChange(dirty);
    }
  }, [dirty, onDirtyChange]);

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
  
  function showNotification(message, type = 'success') {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  }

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

  const showEditModeNotification = () => {
    showNotification('Switch to Edit Mode to make changes.', 'warning');
  };

  const addLocationFromMarker = (place) => {
    if (!isEditMode) {
      showEditModeNotification();
      return;
    }
    if (!startDate || !endDate) {
      showNotification('Please select Start Date and End Date first.', 'warning');
      return;
    }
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

  const hasDestinations = locations.filter(isValidLocation).length > 0;

  const exportToPDF = async () => {
    if (!hasDestinations) {
      showNotification('Add at least one destination before exporting to PDF.', 'warning');
      return;
    }
    setIsExporting(true);
    try {
      await generateTripItineraryPdf({
        tripName: name,
        startDate,
        endDate,
        status,
        destinations: locations.filter(isValidLocation),
        travelTimes,
        formatDistance,
        totalDistance: status === 'Completed' ? totalDistance : 0,
      });
      showNotification('Trip itinerary PDF downloaded!');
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
    if (!startDate || !endDate) {
      showNotification('Please select Start Date and End Date first.', 'warning');
      return;
    }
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

  const handleHotelSearchForDestination = async (loc, idx) => {
    if (activeHotelSearchIndex === idx) {
      setActiveHotelSearchIndex(null);
      setHotelResults([]);
      return;
    }
    setActiveHotelSearchIndex(idx);
    setSearchingHotels(true);
    setHotelResults([]);
    try {
      const res = await fetch(`http://localhost:5000/api/places?lat=${loc.lat}&lon=${loc.lon}&query=hotel`);
      const data = await res.json();
      setHotelResults(data);
    } catch (err) {
      console.error("Hotel Search Error", err);
      showNotification("Failed to search hotels for this destination", "error");
    } finally {
      setSearchingHotels(false);
    }
  };

  const addHotel = (hotel, destinationName) => {
    if (!hotel.lat || !hotel.lon) return;
    const alreadyAdded = accommodations.some(acc =>
      (acc.fsq_id && hotel.fsq_id && acc.fsq_id === hotel.fsq_id) ||
      (Math.abs(acc.lat - hotel.lat) < 0.0001 && Math.abs(acc.lon - hotel.lon) < 0.0001)
    );
    if (alreadyAdded) {
      showNotification(`"${hotel.name}" is already in accommodations`, 'info');
      return;
    }
    setAccommodations([
      ...accommodations,
      {
        name: hotel.name,
        address: hotel.address,
        fsq_id: hotel.fsq_id,
        lat: hotel.lat,
        lon: hotel.lon,
        destination: destinationName
      }
    ]);
    showNotification(`Added "${hotel.name}" to accommodations`);
  };

  const removeHotel = (index) => {
    const newAcc = [...accommodations];
    const removed = newAcc.splice(index, 1);
    setAccommodations(newAcc);
    showNotification(`Removed "${removed[0].name}" from accommodations`, 'info');
  };

  const handleLeaveAttempt = (action) => {
    if (!dirty) {
      action();
      return;
    }
    pendingLeaveActionRef.current = action;
    setShowUnsavedLeaveModal(true);
  };

  const confirmLeave = () => {
    setShowUnsavedLeaveModal(false);
    if (pendingLeaveActionRef.current) {
      pendingLeaveActionRef.current();
      pendingLeaveActionRef.current = null;
    }
  };

  const cancelLeave = () => {
    pendingLeaveActionRef.current = null;
    setShowUnsavedLeaveModal(false);
  };

  const renderHotelSearchDrawer = (loc, idx) => {
    if (!isEditMode || activeHotelSearchIndex !== idx) return null;
    return (
      <div style={{
        marginTop: '12px',
        padding: '16px',
        background: isDarkMode ? '#0f172a' : '#f8fafc',
        borderRadius: '8px',
        border: `1px solid var(--primary-color)`,
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        color: 'var(--text-color)',
        boxSizing: 'border-box'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h4 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Hotel size={16} style={{ color: 'var(--primary-color)' }} />
            Hotels near {getPlaceSummary(loc)}
          </h4>
          <button 
            type="button"
            onClick={() => { setActiveHotelSearchIndex(null); setHotelResults([]); }}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
          >
            <X size={16} />
          </button>
        </div>

        {searchingHotels ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 0', gap: '12px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <div style={{ width: '18px', height: '18px', border: '2px solid var(--primary-color)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            <span>Searching premium accommodations...</span>
          </div>
        ) : hotelResults.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '16px 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            No hotels found nearby.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto', paddingRight: '4px' }}>
            {hotelResults.map((hotel, hIdx) => {
              const isAdded = accommodations.some(acc =>
                (acc.fsq_id && hotel.fsq_id && acc.fsq_id === hotel.fsq_id) ||
                (Math.abs(acc.lat - hotel.lat) < 0.0001 && Math.abs(acc.lon - hotel.lon) < 0.0001)
              );
              return (
                <div key={hIdx} style={{
                  padding: '10px 12px',
                  background: 'var(--panel-bg)',
                  border: `1px solid var(--panel-border)`,
                  borderRadius: '6px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  transition: 'border-color 0.2s'
                }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-color)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{hotel.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{hotel.address}</div>
                  </div>
                  {isEditMode && (
                    <button
                      type="button"
                      onClick={() => isAdded ? null : addHotel(hotel, getPlaceSummary(loc))}
                      disabled={isAdded}
                      style={{
                        padding: '6px 12px',
                        background: isAdded ? '#10B981' : 'var(--primary-color)',
                        border: 'none',
                        borderRadius: '6px',
                        color: 'white',
                        cursor: isAdded ? 'default' : 'pointer',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        flexShrink: 0
                      }}
                    >
                      {isAdded ? <>✓ Added</> : <>+ Add</>}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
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
      const savedTrip = await onSave(tripData);
      setLastSaved(new Date());
      setDirty(false);
      if (trip) {
        setIsEditMode(false);
      }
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
          <div className={weather.gradient ? 'weather-widget' : ''} style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '4px 8px',
            background: weather.gradient || '#f1f5f9',
            borderRadius: '8px',
            marginBottom: '8px',
            color: weather.gradient ? undefined : '#1e293b'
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

  const getDateString = (date) => {
    if (!date) return '';
    return typeof date === 'string'
      ? date.substring(0, 10)
      : new Date(date).toISOString().substring(0, 10);
  };

  const getItineraryPlacesForDay = (day) => {
    const dayDate = getDateString(day.date);
    const locationsForDay = locations
      .filter(loc => loc.date && getDateString(loc.date) === dayDate)
      .map(loc => ({
        name: getPlaceSummary(loc),
        lat: loc.lat,
        lon: loc.lon
      }));

    return locationsForDay.length > 0 ? locationsForDay : (day.places || []);
  };

  const applyPackingTemplate = async (templateId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/packing-templates/${templateId}`);
      if (!res.ok) throw new Error('Failed to fetch template');
      const data = await res.json();
      
      if (data && data.categories) {
        const newItems = [];
        data.categories.forEach(cat => {
          cat.items.forEach(item => {
            newItems.push({ name: item, checked: false });
          });
        });
        setChecklist(prev => [...prev, ...newItems]);
      }
      setShowPackingTemplates(false);
    } catch (err) {
      console.error('Failed to load packing template', err);
      setShowPackingTemplates(false);
    }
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
              <div style={{ marginBottom: '16px' }}>
                <h2 style={{ margin: '0 0 16px 0', fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-color)' }}>
                  {trip ? (name || 'Edit Trip') : 'Create New Trip'}
                </h2>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button 
                    type="button"
                    onClick={generateShareableLink}
                    style={headerSecondaryBtn}
                    title="Share Trip"
                  >
                    <Share2 size={16} /> Share
                  </button>
                  {trip && trip._id && (
                    <button 
                      type="button"
                      onClick={() => navigate(`/favorites`)}
                      style={headerSecondaryBtn}
                      title="View All Favorites"
                    >
                      <Heart size={16} /> Favorites
                    </button>
                  )}
                  <button 
                    type="button"
                    onClick={exportToPDF}
                    disabled={isExporting || !hasDestinations}
                    title={hasDestinations ? 'Download trip itinerary PDF' : 'Add at least one destination to download PDF'}
                    style={{
                      ...headerSecondaryBtn,
                      opacity: isExporting || !hasDestinations ? 0.5 : 1,
                      cursor: isExporting || !hasDestinations ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {isExporting ? <Loader size={16} className="spin" /> : <Download size={16} />}
                    PDF
                  </button>
                  {isEditMode ? (
                    <>
                      <button 
                        type="button"
                        onClick={() => handleLeaveAttempt(handleCancel)}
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
                    </>
                  ) : (
                    <>
                      <button 
                        type="button"
                        onClick={() => handleLeaveAttempt(onCancel)}
                        style={{
                          ...headerSecondaryBtn,
                          background: 'var(--primary-color)',
                          color: 'white',
                          border: 'none'
                        }}
                      >
                        <CheckCircle size={16} /> Close
                      </button>
                      <button 
                        type="button"
                        onClick={() => setIsEditMode(true)}
                        style={headerSecondaryBtn}
                      >
                        <Edit size={16} /> Edit
                      </button>
                    </>
                  )}
                </div>
              </div>
              
              {/* Save status indicator */}
              <div style={{ fontSize: '0.75rem', color: dirty ? '#f97316' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                {isSaving ? (
                  <>
                    <div style={{ width: '12px', height: '12px', border: '2px solid var(--primary-color)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                    Saving...
                  </>
                ) : dirty ? (
                  <>Unsaved changes.</>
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
                onClick={() => setShowTimelineView(!showTimelineView)}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: '8px',
                  border: 'none',
                  background: showTimelineView ? 'var(--primary-color)' : 'transparent',
                  color: showTimelineView ? 'white' : ('var(--text-muted)'),
                  cursor: 'pointer',
                  fontWeight: 500,
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {showTimelineView
                  ? <><MapIcon size={14} style={{ marginRight: '6px' }} /> Toggle Timeline View</>
                  : <><List size={14} style={{ marginRight: '6px' }} /> Toggle Timeline View</>
                }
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
            <div id="trip-content" style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', padding: '20px', background: isDarkMode ? '#0f172a' : '#f8fafc', position: 'relative' }}>
              {!isEditMode && (
                <div
                  onClick={(e) => {
                    // Allow clicks on links, the edit button itself, and tab switches
                    const tag = e.target.tagName;
                    if (tag === 'A' || tag === 'BUTTON') return;
                    showEditModeNotification();
                  }}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    zIndex: 5,
                    cursor: 'not-allowed',
                  }}
                />
              )}
              <BasicInfoSection
                name={name} setName={setName}
                isEditMode={isEditMode}
                startDate={startDate} handleStartDateChange={handleStartDateChange} today={today}
                endDate={endDate} handleEndDateChange={handleEndDateChange}
                status={status} setStatus={setStatus}
              />

              {showTimelineView && locations.length > 0 && (
                <TimelineView
                  locations={locations} setLocations={setLocations}
                  isEditMode={isEditMode}
                  handleDragStart={handleDragStart} handleDragOver={handleDragOver} handleDrop={handleDrop}
                  hoveredMarker={hoveredMarker} setHoveredMarker={setHoveredMarker}
                  weatherData={weatherData}
                  handleHotelSearchForDestination={typeof handleHotelSearchForDestination !== 'undefined' ? handleHotelSearchForDestination : undefined}
                  activeHotelSearchIndex={activeHotelSearchIndex}
                  isDarkMode={isDarkMode}
                  startDate={startDate} endDate={endDate}
                  travelTimes={travelTimes} distanceData={distanceData} formatDistance={formatDistance}
                  renderHotelSearchDrawer={typeof renderHotelSearchDrawer !== 'undefined' ? renderHotelSearchDrawer : undefined}
                />
              )}

              {activeTab === 'locations' && (
                <LocationsTab
                  locations={locations} setLocations={setLocations}
                  isEditMode={isEditMode}
                  startDate={startDate} endDate={endDate} isDarkMode={isDarkMode}
                  searchQuery={searchQuery} setSearchQuery={setSearchQuery} searchLoading={searchLoading}
                  searchResults={searchResults} addLocation={typeof addLocation !== 'undefined' ? addLocation : undefined}
                  exploreCategory={exploreCategory} setExploreCategory={setExploreCategory} setActiveTab={setActiveTab}
                  handleDragStart={handleDragStart} handleDragOver={handleDragOver} handleDrop={handleDrop}
                  hoveredMarker={hoveredMarker} setHoveredMarker={setHoveredMarker}
                  weatherData={weatherData} handleHotelSearchForDestination={typeof handleHotelSearchForDestination !== 'undefined' ? handleHotelSearchForDestination : undefined}
                  activeHotelSearchIndex={activeHotelSearchIndex}
                  openDetailModal={openDetailModal} addLocationToFavorites={typeof addLocationToFavorites !== 'undefined' ? addLocationToFavorites : undefined}
                  favorites={favorites} removeLocation={typeof removeLocation !== 'undefined' ? removeLocation : undefined}
                  renderHotelSearchDrawer={typeof renderHotelSearchDrawer !== 'undefined' ? renderHotelSearchDrawer : undefined}
                  distanceData={distanceData} travelTimes={travelTimes} formatDistance={formatDistance}
                  recalculateAllDistances={recalculateAllDistances} calculatingDistance={calculatingDistance}
                  accommodations={accommodations} removeHotel={typeof removeHotel !== 'undefined' ? removeHotel : undefined}
                />
              )}

              {activeTab === 'itinerary' && (
                <ItineraryTab
                  itinerary={itinerary} setItinerary={setItinerary}
                  isEditMode={isEditMode} isDarkMode={isDarkMode}
                  getItineraryPlacesForDay={getItineraryPlacesForDay}
                />
              )}

              {activeTab === 'packing' && (
                <PackingTab
                  checklist={checklist} setChecklist={setChecklist}
                  isEditMode={isEditMode}
                  showPackingTemplates={showPackingTemplates} setShowPackingTemplates={setShowPackingTemplates}
                  packingTemplates={packingTemplates} applyPackingTemplate={applyPackingTemplate}
                  getChecklistProgress={typeof getChecklistProgress !== 'undefined' ? getChecklistProgress : () => 0}
                />
              )}

              {activeTab === 'notes' && (
                <NotesTab
                  notes={notes} setNotes={setNotes} isEditMode={isEditMode}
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
          <FitRouteBounds showRoute={showRouteOnMap} routeGeometries={routeGeometries} locations={locations} />
          <FitExploreBounds showExplore={showExplorePlaces} explorePlaces={localExplorePlaces} exploreCenter={exploreCenter} />
          
          {/* Route Polylines with directional arrows */}
          {showRouteOnMap && Object.entries(routeGeometries).map(([key, geometry]) => {
            const legIndex = parseInt(key.split('-')[1], 10) || 0;
            const routeColor = getRouteLegColor(legIndex);
            return geometry && geometry.length > 0 && (
              <React.Fragment key={key}>
                <Polyline 
                  positions={geometry} 
                  pathOptions={{ color: routeColor, weight: 4, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }}
                />
                <Polyline 
                  positions={geometry} 
                  pathOptions={{ color: routeColor, weight: 8, opacity: 0.35, dashArray: '10, 15' }}
                />
                {/* Render rotated arrow indicators along the route segments */}
                {(() => {
                  const arrows = [];
                  const step = Math.max(15, Math.floor(geometry.length / 5)); // Dynamic spacing based on road nodes count
                  for (let i = 0; i < geometry.length - 1; i += step) {
                    const p1 = geometry[i];
                    const p2 = geometry[i + 1];
                    if (p1 && p2 && p1.length === 2 && p2.length === 2) {
                      const midLat = (p1[0] + p2[0]) / 2;
                      const midLon = (p1[1] + p2[1]) / 2;
                      const angle = calculateBearing(p1[0], p1[1], p2[0], p2[1]);
                      const arrowIcon = createArrowIcon(routeColor, angle);
                      if (arrowIcon) {
                        arrows.push(
                          <Marker
                            key={`arrow-${key}-${i}`}
                            position={[midLat, midLon]}
                            icon={arrowIcon}
                            interactive={false}
                          />
                        );
                      }
                    }
                  }
                  return arrows;
                })()}
              </React.Fragment>
            );
          })}
          
          {/* Base Locations - with hover animation and tooltips */}
          {locations.filter(isValidLocation).map((loc, i) => {
            // If in explore mode and this is not the selected destination, render a subtle translucent marker with the destination number
            if (showExplorePlaces && selectedExploreIndex >= 0 && locations[selectedExploreIndex] && locations[selectedExploreIndex] !== loc) {
              const inactiveIcon = createCustomIcon(isDarkMode ? '#475569' : '#94a3b8', (i + 1).toString());
              if (!inactiveIcon) return null;
              return (
                <Marker
                  key={`loc-inactive-${i}`}
                  position={[loc.lat, loc.lon]}
                  icon={inactiveIcon}
                  opacity={0.45}
                  eventHandlers={{
                    click: () => {
                      setSelectedExploreIndex(i);
                      setMapCenter([loc.lat, loc.lon]);
                    }
                  }}
                />
              );
            }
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
                onAddToDestinations={isEditMode ? () => {
                  const exists = locations.some(l => 
                    Math.abs(l.lat - loc.lat) < 0.0001 && Math.abs(l.lon - loc.lon) < 0.0001
                  );
                  if (!exists) {
                    setLocations([...locations, loc]);
                    showNotification(`Added "${getPlaceSummary(loc)}" to destinations`);
                  } else {
                    showNotification(`"${getPlaceSummary(loc)}" is already in your destinations`, 'warning');
                  }
                } : () => showEditModeNotification()}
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
              />
            );
          })}
          
          {/* Hotels with tooltips */}
          {accommodations.filter(isValidLocation).map((acc, i) => {
            const icon = createCustomIcon('#ef4444', null, 'hotel', true);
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
                onAddToDestinations={isEditMode ? () => addLocationFromMarker(acc) : () => showEditModeNotification()}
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
              />
            );
          })}
          
          {/* Restaurants with tooltips - color coded */}
          {showExplorePlaces && restaurants.filter(r => r.lat && r.lon).map((restaurant, i) => {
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
                onAddToDestinations={isEditMode ? () => addLocationFromMarker(restaurant) : () => showEditModeNotification()}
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
              />
            );
          })}
          
          {/* Attractions with tooltips - color coded */}
          {showExplorePlaces && attractions.filter(a => a.lat && a.lon).map((attraction, i) => {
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
                onAddToDestinations={isEditMode ? () => addLocationFromMarker(attraction) : () => showEditModeNotification()}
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
              />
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
                onAddToDestinations={isEditMode ? () => addLocationFromMarker(place) : () => showEditModeNotification()}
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
              />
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
        {showExplorePlaces && (locations.length > 0 || userLocation || initialLocation) && (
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

            {/* Location Selector Dropdown */}
            <div style={{
              padding: '12px 16px',
              borderBottom: `1px solid var(--panel-border)`,
              background: isDarkMode ? 'rgba(30, 41, 59, 0.4)' : 'rgba(241, 245, 249, 0.6)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MapPin size={14} style={{ color: 'var(--primary-color)' }} />
                <label style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  Exploring Around:
                </label>
              </div>
              <select
                value={selectedExploreIndex}
                onChange={(e) => {
                  const idx = parseInt(e.target.value, 10);
                  setSelectedExploreIndex(idx);
                  
                  // Center the map on the selected location
                  if (idx >= 0 && locations[idx]) {
                    setMapCenter([locations[idx].lat, locations[idx].lon]);
                  } else {
                    const fallback = userLocation || initialLocation;
                    if (fallback) {
                      setMapCenter([fallback.lat || fallback[0], fallback.lon || fallback[1]]);
                    }
                  }
                }}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: `1px solid ${isDarkMode ? '#334155' : '#cbd5e1'}`,
                  background: isDarkMode ? '#1e293b' : 'white',
                  color: 'var(--text-color)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                  transition: 'all 0.2s ease',
                  fontFamily: 'inherit'
                }}
              >
                {/* Fallback Option */}
                <option value={-1}>
                  {userLocation ? 'My Current Location' : 'Starting Location'}
                </option>
                {/* Locations Options */}
                {locations.filter(isValidLocation).map((loc, i) => (
                  <option key={i} value={i}>
                    {i + 1}. {loc.name || `Destination ${i + 1}`}
                  </option>
                ))}
              </select>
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
        {!showExplorePlaces && (locations.length > 0 || userLocation || initialLocation) && (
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

      {/* Unsaved changes confirmation modal */}
      {showUnsavedLeaveModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
        }}>
          <div style={{
            background: 'var(--card-bg)',
            borderRadius: '16px',
            padding: '24px',
            maxWidth: '420px',
            width: '90%',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            border: '1px solid var(--panel-border)',
          }}>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                margin: '0 auto 16px',
                borderRadius: '50%',
                background: 'rgba(245, 158, 11, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <AlertCircle size={24} color="#f59e0b" />
              </div>
              <h3 style={{ margin: '0 0 8px', color: 'var(--text-color)' }}>Unsaved Changes</h3>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                You have unsaved progress. If you leave now, your changes will be lost.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={cancelLeave}
                style={{
                  padding: '10px 20px',
                  borderRadius: '10px',
                  border: '1px solid var(--panel-border)',
                  background: 'var(--card-bg)',
                  color: 'var(--text-color)',
                  cursor: 'pointer',
                  fontWeight: '500',
                  flex: 1,
                }}
              >
                Stay
              </button>
              <button
                onClick={confirmLeave}
                style={{
                  padding: '10px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#f59e0b',
                  color: 'white',
                  cursor: 'pointer',
                  fontWeight: '500',
                  flex: 1,
                }}
              >
                Leave
              </button>
            </div>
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
          pointer-events: auto;
        }
        .custom-tooltip .leaflet-tooltip-content {
          margin: 0;
          padding: 0;
          pointer-events: auto;
        }
      `}</style>
    </div>
  );
};

export default TripForm;