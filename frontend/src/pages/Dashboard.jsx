import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import {  
  MapPin, CalendarDays, Navigation, LogOut, Sun, Moon, Compass, Trash2, Edit2, 
  Plus, Search, Star, Clock, Map, ChevronRight, ChevronDown, ChevronUp, TrendingUp, Award, Wind, 
  Eye, Thermometer, Droplets, Coffee, Landmark, TreePine, ShoppingBag, Gauge, X,
  Utensils, Building2, Sunset, CloudRain, CloudSnow, Cloud, Sparkles,
  AlertCircle, RefreshCw, LayoutDashboard, PlusCircle, Route,
  Heart 
} from 'lucide-react';
import TripForm from '../components/TripForm';
import { useSettings } from '../contexts/SettingsContext';
import { motion, AnimatePresence } from 'framer-motion';

const API_BASE = 'http://localhost:5000';

/** Attach Foursquare venue photos to trip locations that don't have one yet (Nominatim pins, etc.). */
async function enrichTripsWithVenuePhotos(trips) {
  return Promise.all(
    trips.map(async (trip) => {
      if (!trip.locations?.length) return trip;
      const locations = [];
      for (const loc of trip.locations) {
        if (loc.photo) {
          locations.push(loc);
          continue;
        }
        const lat = loc.lat ?? loc.coordinates?.lat;
        const lon = loc.lon ?? loc.coordinates?.lon;
        if (lat == null || lon == null || Number.isNaN(Number(lat)) || Number.isNaN(Number(lon))) {
          locations.push(loc);
          continue;
        }
        try {
          const namePart = (loc.name || '').split(',')[0].trim();
          const q = new URLSearchParams({ lat: String(lat), lon: String(lon), name: namePart });
          const res = await fetch(`${API_BASE}/api/places/venue-photo?${q}`);
          const data = await res.json().catch(() => ({}));
          if (!data?.photo) {
            locations.push(loc);
            continue;
          }
          locations.push({ ...loc, photo: data.photo, ...(data.fsq_id ? { fsq_id: data.fsq_id } : {}) });
        } catch {
          locations.push(loc);
        }
      }
      return { ...trip, locations };
    })
  );
}

const CAROUSEL_ROTATE_MS = 10000;

const ImageCarousel = ({ locations, style }) => {
  const photoUrls = useMemo(
    () => (locations || []).map((loc) => loc.photo).filter(Boolean),
    [locations]
  );
  const photoFingerprint = useMemo(() => photoUrls.join('|'), [photoUrls]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setCurrentIndex(0);
  }, [photoFingerprint]);

  useEffect(() => {
    if (photoUrls.length <= 1) return undefined;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % photoUrls.length);
    }, CAROUSEL_ROTATE_MS);
    return () => clearInterval(interval);
  }, [photoUrls.length]);

  if (photoUrls.length === 0) return (
    <div style={{ 
      ...style, 
      background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6))',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      fontSize: '2rem'
    }}>
      <MapPin size={48} />
    </div>
  );

  return (
    <div style={{ position: 'relative', overflow: 'hidden', ...style }}>
      {photoUrls.map((photo, i) => (
        <img 
          key={`${photo}-${i}`}
          src={photo} 
          alt="" 
          style={{ 
            width: '100%', 
            height: '100%', 
            objectFit: 'cover', 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            opacity: i === currentIndex ? 1 : 0, 
            transition: 'opacity 1.35s ease-in-out',
            filter: 'brightness(0.85)'
          }} 
        />
      ))}
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: '50%',
        background: 'linear-gradient(to top, rgba(0,0,0,0.6), rgba(0,0,0,0))',
        pointerEvents: 'none'
      }} />
      {photoUrls.length > 1 && (
        <div style={{
          position: 'absolute',
          bottom: '10px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: '6px',
          zIndex: 2
        }}>
          {photoUrls.map((_, i) => (
            <div
              key={i}
              style={{
                width: i === currentIndex ? '20px' : '6px',
                height: '6px',
                borderRadius: '3px',
                background: i === currentIndex ? 'white' : 'rgba(255,255,255,0.5)',
                transition: 'all 0.45s ease'
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const SkeletonLoader = ({ type = 'card' }) => {
  const shimmerStyle = {
    background: 'linear-gradient(90deg, var(--skeleton-bg, #f0f0f0) 25%, var(--skeleton-shine, #e0e0e0) 50%, var(--skeleton-bg, #f0f0f0) 75%)',
    backgroundSize: '200% 100%',
    animation: 'shimmer 1.5s infinite'
  };

  if (type === 'weather') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
        <div className="skeleton-circle" style={{ width: '60px', height: '60px', ...shimmerStyle }} />
        <div>
          <div className="skeleton-line" style={{ width: '80px', height: '24px', marginBottom: '8px', ...shimmerStyle }} />
          <div className="skeleton-line" style={{ width: '120px', height: '16px', ...shimmerStyle }} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '15px' }}>
      <div className="skeleton-box" style={{ width: '100%', height: '140px', borderRadius: '12px', marginBottom: '15px', ...shimmerStyle }} />
      <div className="skeleton-line" style={{ width: '70%', height: '20px', marginBottom: '8px', ...shimmerStyle }} />
      <div className="skeleton-line" style={{ width: '50%', height: '16px', ...shimmerStyle }} />
    </div>
  );
};

const TravelStats = ({ trips }) => {
  // Calculate total distance properly
  const totalDistance = trips.reduce((sum, trip) => {
    let tripDistance = 0;
    if (trip.locations && trip.locations.length > 1) {
      for (let i = 0; i < trip.locations.length - 1; i++) {
        const loc1 = trip.locations[i];
        const loc2 = trip.locations[i + 1];
        if (loc1.coordinates && loc2.coordinates) {
          const R = 6371; // Earth's radius in km
          const lat1 = loc1.coordinates.lat * Math.PI / 180;
          const lat2 = loc2.coordinates.lat * Math.PI / 180;
          const deltaLat = (loc2.coordinates.lat - loc1.coordinates.lat) * Math.PI / 180;
          const deltaLon = (loc2.coordinates.lon - loc1.coordinates.lon) * Math.PI / 180;
          const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
                    Math.cos(lat1) * Math.cos(lat2) *
                    Math.sin(deltaLon/2) * Math.sin(deltaLon/2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
          tripDistance += R * c;
        }
      }
    }
    return sum + (trip.totalDistance || tripDistance);
  }, 0);
  
  const totalDays = trips.reduce((sum, trip) => {
    if (trip.startDate && trip.endDate) {
      const days = Math.ceil((new Date(trip.endDate) - new Date(trip.startDate)) / (1000 * 60 * 60 * 24));
      return sum + (days > 0 ? days : 1);
    }
    return sum;
  }, 0);
  
  const uniqueLocations = new Set(trips.flatMap(trip => 
    trip.locations?.map(loc => loc.name?.split(',')[0]) || []
  )).size;
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: '12px',
        marginBottom: '20px'
      }}
    >
      <div style={{ 
        padding: '16px', 
        background: 'var(--card-bg)', 
        borderRadius: '12px',
        border: '1px solid var(--panel-border)'
      }}>
        <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <TrendingUp size={12} /> Total Distance
        </p>
        <p style={{ margin: '4px 0 0', fontSize: '1.3rem', fontWeight: '700', color: 'var(--primary-color)' }}>
          {totalDistance > 0 ? `${Math.round(totalDistance)} km` : '--'}
        </p>
      </div>
      <div style={{ 
        padding: '16px', 
        background: 'var(--card-bg)', 
        borderRadius: '12px',
        border: '1px solid var(--panel-border)'
      }}>
        <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Award size={12} /> Places Visited
        </p>
        <p style={{ margin: '4px 0 0', fontSize: '1.3rem', fontWeight: '700', color: 'var(--primary-color)' }}>
          {uniqueLocations}
        </p>
      </div>
      <div style={{ 
        padding: '16px', 
        background: 'var(--card-bg)', 
        borderRadius: '12px',
        border: '1px solid var(--panel-border)'
      }}>
        <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <CalendarDays size={12} /> Total Days
        </p>
        <p style={{ margin: '4px 0 0', fontSize: '1.3rem', fontWeight: '700', color: 'var(--primary-color)' }}>
          {totalDays > 0 ? totalDays : '--'}
        </p>
      </div>
    </motion.div>
  );
};

const EmptyState = ({ type, onCreateTrip }) => {
  const illustrations = {
    trips: {
      icon: <Compass size={48} />,
      title: 'No trips planned yet',
      subtitle: 'Where would you like to go?',
      suggestion: 'Try: Weekend getaway • Business trip • Family vacation',
      action: 'Create Your First Trip'
    },
    records: {
      icon: <Navigation size={48} />,
      title: 'No travel records',
      subtitle: 'Your past adventures will appear here',
      suggestion: 'Complete a trip to see your journey history'
    }
  };
  
  const config = illustrations[type];
  if (!config) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      style={{
        textAlign: 'center',
        padding: '48px 24px',
        background: 'var(--card-bg)',
        borderRadius: '16px',
        border: '2px dashed var(--panel-border)'
      }}
    >
      <div style={{ 
        width: '80px',
        height: '80px',
        margin: '0 auto 16px',
        borderRadius: '50%',
        background: 'var(--primary-color-light, rgba(99, 102, 241, 0.1))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--primary-color)'
      }}>
        {config.icon}
      </div>
      <h3 style={{ margin: '0 0 8px', color: 'var(--text-color)', fontSize: '1.1rem' }}>
        {config.title}
      </h3>
      <p style={{ margin: '0 0 12px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        {config.subtitle}
      </p>
      <p style={{ 
        margin: '0 0 24px', 
        fontSize: '0.8rem', 
        color: 'var(--text-muted)',
        fontStyle: 'italic'
      }}>
        <Sparkles size={12} style={{ display: 'inline', marginRight: '4px' }} />
        {config.suggestion}
      </p>
      {config.action && (
        <button className="btn" onClick={onCreateTrip} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={18} />
          {config.action}
        </button>
      )}
    </motion.div>
  );
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { unitSystem, isDarkMode, toggleDarkMode } = useSettings();
  const [userLocation, setUserLocation] = useState(null);
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [places, setPlaces] = useState(null);
  const [errorWeather, setErrorWeather] = useState(null);
  const [errorPlaces, setErrorPlaces] = useState(null);
  const [selectedNearbyPlace, setSelectedNearbyPlace] = useState(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(true);
  const [selectedForecastDay, setSelectedForecastDay] = useState(null); // New state for selected forecast day
  const [isLoadingPlaces, setIsLoadingPlaces] = useState(true);
  const [placeFilter, setPlaceFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobile, setIsMobile] = useState(false);
  const [timeFilter, setTimeFilter] = useState('all');
  const [isTravelRecordsOpen, setIsTravelRecordsOpen] = useState(true);
  
  const [trips, setTrips] = useState([]);
  const [isTripDirty, setIsTripDirty] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(null);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [fetchedTrip, setFetchedTrip] = useState(null);

  const { id } = useParams();
  const location = useLocation();
  const showForm = location.pathname.startsWith('/trip');
  const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');

  const handleSessionExpired = () => {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    alert('Your session has expired. Please log in again.');
    navigate('/');
  };

  const editingTrip = useMemo(() => {
    if (id && id !== 'new') {
      const found = trips.find(t => t._id === id);
      if (found) return found;
      if (fetchedTrip && fetchedTrip._id === id) return fetchedTrip;
    }
    return null;
  }, [id, trips, fetchedTrip]);

  useEffect(() => {
    if (id && id !== 'new' && !isLoadingTrips) {
      const token = getToken();
      if (!token) {
        navigate('/');
        return;
      }
      const found = trips.find(t => t._id === id);
      if (!found && (!fetchedTrip || fetchedTrip._id !== id)) {
        fetch(`${API_BASE}/api/trips/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        .then(r => {
          if (r.ok) return r.json();
          throw new Error();
        })
        .then(t => setFetchedTrip(t))
        .catch(() => navigate('/dashboard'));
      }
    }
  }, [id, trips, isLoadingTrips, fetchedTrip, navigate]);

  const pageTitle = useMemo(() => {
    if (showForm) {
      return editingTrip ? 'Edit Trip' : 'New Trip';
    }
    return 'Dashboard';
  }, [showForm, editingTrip]);

  const openUnsavedLeaveModal = (path) => {
    setPendingNavigation(path);
    setShowUnsavedModal(true);
  };

  const closeUnsavedLeaveModal = () => {
    setPendingNavigation(null);
    setShowUnsavedModal(false);
  };

  const confirmUnsavedLeave = () => {
    setShowUnsavedModal(false);
    if (pendingNavigation) {
      const nextPath = pendingNavigation;
      setPendingNavigation(null);
      setIsTripDirty(false);
      navigate(nextPath);
    }
  };

  const navigateWithDirtyGuard = (path) => {
    if (showForm && isTripDirty && location.pathname !== path) {
      openUnsavedLeaveModal(path);
    } else {
      navigate(path);
    }
  };

  useDocumentTitle(pageTitle);

  // Modal state for logout confirmation
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Handle logout with confirmation
  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const confirmLogout = () => {
    setShowLogoutModal(true);
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  // Handle browser back button
  useEffect(() => {
    const handlePopState = (event) => {
      event.preventDefault();
      const confirmLeave = window.confirm(
        'Are you sure you want to leave? You will be logged out and redirected to the login page.'
      );
      if (confirmLeave) {
        localStorage.removeItem('token');
        navigate('/');
      } else {
        // Push the current state back to prevent navigation
        window.history.pushState(null, '', window.location.pathname);
      }
    };

    // Push a dummy state to catch the back button
    window.history.pushState(null, '', window.location.pathname);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [navigate]);

  // Check for mobile view
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      navigate('/');
      return;
    }
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          setUserLocation([lat, lon]);
        },
        (error) => {
          console.warn('Geolocation failed:', error.message);
          setUserLocation([51.505, -0.09]);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      setUserLocation([51.505, -0.09]);
    }

    fetchTrips(token);
  }, [navigate]);

  async function fetchTrips(token) {
    setIsLoadingTrips(true);
    try {
      const res = await fetch('http://localhost:5000/api/trips', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        // Calculate total distance for each trip
        const tripsWithDistance = data.map(trip => {
          let totalDistance = 0;
          if (trip.locations && trip.locations.length > 1) {
            for (let i = 0; i < trip.locations.length - 1; i++) {
              const loc1 = trip.locations[i];
              const loc2 = trip.locations[i + 1];
              if (loc1.coordinates && loc2.coordinates) {
                const R = 6371;
                const lat1 = loc1.coordinates.lat * Math.PI / 180;
                const lat2 = loc2.coordinates.lat * Math.PI / 180;
                const deltaLat = (loc2.coordinates.lat - loc1.coordinates.lat) * Math.PI / 180;
                const deltaLon = (loc2.coordinates.lon - loc1.coordinates.lon) * Math.PI / 180;
                const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
                          Math.cos(lat1) * Math.cos(lat2) *
                          Math.sin(deltaLon/2) * Math.sin(deltaLon/2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
                totalDistance += R * c;
              }
            }
          }
          return { ...trip, totalDistance };
        });
        setTrips(tripsWithDistance);
        enrichTripsWithVenuePhotos(tripsWithDistance)
          .then((enriched) => setTrips(enriched))
          .catch(() => {});
      }
    } catch (err) {
      console.error('Failed to fetch trips', err);
    } finally {
      setIsLoadingTrips(false);
    }
  };

  useEffect(() => {
    if (!userLocation) return;
    const [lat, lon] = userLocation;
    
    setIsLoadingWeather(true);
    fetch(`http://localhost:5000/api/weather?lat=${lat}&lon=${lon}`)
      .then(res => { if (!res.ok) throw new Error('Network error'); return res.json(); })
      .then(data => { 
        if (data.error) throw new Error(data.error);
        // Fix visibility calculation
        const processedData = {
          ...data,
          visibility: data.visibility ? (data.visibility / 1000).toFixed(1) : '--',
          temperature: data.temperature ? Math.round(data.temperature) : '--',
          feelsLike: data.feelsLike ? Math.round(data.feelsLike) : data.temperature ? Math.round(data.temperature) : '--'
        };
        setWeather(processedData);
      })
      .catch(err => setErrorWeather(err.message || 'Failed'))
      .finally(() => setIsLoadingWeather(false));

    fetch(`http://localhost:5000/api/weather/forecast?lat=${lat}&lon=${lon}`)
      .then(res => res.json())
      .then(data => {
        if (!data.error && data.forecast) {
          setForecast(data.forecast);
        }
      })
      .catch(err => console.error('Failed to fetch forecast:', err));

    setIsLoadingPlaces(true);
    fetch(`http://localhost:5000/api/places?lat=${lat}&lon=${lon}`)
      .then(res => { if (!res.ok) throw new Error('Network error'); return res.json(); })
      .then(data => { 
        if (data.error) throw new Error(data.error);
        // Add mock ratings and open status for demo
        const placesWithRatings = data.map(place => ({
          ...place,
          rating: place.rating || (Math.random() * 2 + 3).toFixed(1),
          isOpen: Math.random() > 0.3,
          priceLevel: ['$', '$$', '$$$'][Math.floor(Math.random() * 3)]
        }));
        setPlaces(placesWithRatings);
      })
      .catch(err => setErrorPlaces(err.message || 'Failed'))
      .finally(() => setIsLoadingPlaces(false));
  }, [userLocation]);

  const handleSaveTrip = async (tripData) => {
    const token = getToken();
    if (!token) {
      throw new Error('Authentication required. Please log in again.');
    }
    const isEdit = !!editingTrip;
    const method = isEdit ? 'PUT' : 'POST';
    const url = isEdit ? `http://localhost:5000/api/trips/${editingTrip._id}` : 'http://localhost:5000/api/trips';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(tripData)
    });

    if (!res.ok) {
      if (res.status === 401) {
        handleSessionExpired();
        throw new Error('Session expired. Please log in again.');
      }
      let msg = 'Failed to save trip';
      try {
        const j = await res.json();
        msg = j.message || j.error || msg;
      } catch {
        try {
          msg = (await res.text()) || msg;
        } catch { /* ignore */ }
      }
      throw new Error(msg);
    }

    const savedTrip = await res.json();
    fetchTrips(token);

    if (isEdit) {
      setTrips(prev => prev.map(t => t._id === savedTrip._id ? savedTrip : t));
      setFetchedTrip(savedTrip);
    } else {
      navigate('/dashboard');
    }

    return savedTrip;
  };

  const handleDeleteTrip = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this trip?")) return;
    
    const token = getToken();
    if (!token) {
      navigate('/');
      return;
    }
    try {
      const res = await fetch(`http://localhost:5000/api/trips/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      if (res.ok) {
        fetchTrips(token);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const calculateDaysAway = (dateString) => {
    const today = new Date();
    const target = new Date(dateString);
    const diffTime = target - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const getWeatherBackground = (weather) => {
    if (!weather) return 'linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6))';
    const desc = weather.description?.toLowerCase() || '';
    const condition = weather.condition?.toLowerCase() || '';
    
    if (desc.includes('rain') || desc.includes('drizzle') || condition.includes('rain')) 
      return 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)';
    if (desc.includes('cloud') || condition.includes('cloud')) 
      return 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    if (desc.includes('clear') || desc.includes('sun') || condition.includes('clear')) 
      return 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)';
    if (desc.includes('night') || desc.includes('evening')) 
      return 'linear-gradient(135deg, #2c3e50 0%, #3498db 100%)';
    if (desc.includes('snow') || condition.includes('snow')) 
      return 'linear-gradient(135deg, #a8c0ff 0%, #3f2b96 100%)';
    if (desc.includes('storm') || condition.includes('thunder')) 
      return 'linear-gradient(135deg, #283048 0%, #859398 100%)';
    return 'linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6))';
  };

  const getWeatherIcon = (weather) => {
    if (!weather) return <Sun size={24} />;
    const desc = weather.description?.toLowerCase() || '';
    if (desc.includes('rain')) return <CloudRain size={24} />;
    if (desc.includes('cloud')) return <Cloud size={24} />;
    if (desc.includes('snow')) return <CloudSnow size={24} />;
    if (desc.includes('clear')) return <Sun size={24} />;
    if (desc.includes('night')) return <Sunset size={24} />;
    return <Sun size={24} />;
  };

  const handleForecastDayClick = (day) => {
    setSelectedForecastDay(prev => prev === day ? null : day);
  };

  const filterPlacesByCategory = (places, filter) => {
    if (!places || filter === 'all') return places;
    
    const categoryMap = {
      'food': ['restaurant', 'cafe', 'bakery', 'bar', 'pub', 'coffee', 'food'],
      'attractions': ['museum', 'landmark', 'attraction', 'monument', 'historical', 'culture', 'theater'],
      'nature': ['park', 'beach', 'mountain', 'garden', 'forest', 'lake', 'nature', 'trail'],
      'shopping': ['mall', 'market', 'shop', 'store', 'boutique', 'outlet', 'plaza']
    };
    
    const keywords = categoryMap[filter] || [];
    return places.filter(place => {
      const categoryLower = (place.category || '').toLowerCase();
      const nameLower = (place.name || '').toLowerCase();
      return keywords.some(keyword => 
        categoryLower.includes(keyword) || nameLower.includes(keyword)
      );
    });
  };

  const getCategoryIcon = (category) => {
    const categoryLower = category?.toLowerCase() || '';
    if (categoryLower.includes('food') || categoryLower.includes('restaurant') || categoryLower.includes('cafe'))
      return <Utensils size={14} />;
    if (categoryLower.includes('museum') || categoryLower.includes('landmark'))
      return <Landmark size={14} />;
    if (categoryLower.includes('park') || categoryLower.includes('nature') || categoryLower.includes('beach'))
      return <TreePine size={14} />;
    if (categoryLower.includes('shop') || categoryLower.includes('mall') || categoryLower.includes('market'))
      return <ShoppingBag size={14} />;
    if (categoryLower.includes('coffee') || categoryLower.includes('cafe'))
      return <Coffee size={14} />;
    return <Building2 size={14} />;
  };

  const upcomingTrips = trips.filter(t => t.status === 'Upcoming');
  const travelRecords = trips;
  const filteredRecords = useMemo(() => {
    return travelRecords.filter(record => (record.name || '').toLowerCase().includes(searchQuery.toLowerCase()));
  }, [travelRecords, searchQuery]);
  const filteredPlaces = filterPlacesByCategory(places, placeFilter);

  const filteredStatsTrips = useMemo(() => {
    if (timeFilter === 'all') return trips;
    const now = new Date();
    return trips.filter(trip => {
      const dateToUse = trip.startDate ? new Date(trip.startDate) : (trip.createdAt ? new Date(trip.createdAt) : new Date());
      if (timeFilter === 'month') {
        return dateToUse.getMonth() === now.getMonth() && dateToUse.getFullYear() === now.getFullYear();
      }
      if (timeFilter === 'year') {
        return dateToUse.getFullYear() === now.getFullYear();
      }
      return true;
    });
  }, [trips, timeFilter]);

  const statsUpcoming = filteredStatsTrips.filter(t => t.status === 'Upcoming');
  const statsCompleted = filteredStatsTrips.filter(t => t.status === 'Completed');

  const placeCategories = [
    { id: 'all', label: 'All', icon: <MapPin size={14} /> },
    { id: 'food', label: 'Food', icon: <Utensils size={14} /> },
    { id: 'attractions', label: 'Attractions', icon: <Landmark size={14} /> },
    { id: 'nature', label: 'Nature', icon: <TreePine size={14} /> },
    { id: 'shopping', label: 'Shopping', icon: <ShoppingBag size={14} /> }
  ];

  // Modal Styles
  const modalOverlayStyle = {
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
  };

  const modalContentStyle = {
    background: 'var(--card-bg)',
    borderRadius: '16px',
    padding: '24px',
    maxWidth: '400px',
    width: '90%',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
    border: '1px solid var(--panel-border)',
  };

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100vh', 
      backgroundColor: 'var(--bg-color)',
      overflow: 'hidden'
    }}>
      <style>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .skeleton-circle {
          border-radius: 50%;
        }
        .skeleton-box {
          border-radius: 8px;
        }
        .skeleton-line {
          border-radius: 4px;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .forecast-scrollbar::-webkit-scrollbar {
          height: 6px;
        }
        .forecast-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 3px;
        }
        .forecast-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.45);
          border-radius: 3px;
        }
        .forecast-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.7);
        }
        .forecast-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(255, 255, 255, 0.45) rgba(255, 255, 255, 0.1);
        }
        .upcoming-scrollbar::-webkit-scrollbar {
          height: 6px;
        }
        .upcoming-scrollbar::-webkit-scrollbar-track {
          background: var(--scrollbar-track);
          border-radius: 3px;
        }
        .upcoming-scrollbar::-webkit-scrollbar-thumb {
          background: var(--scrollbar-thumb);
          border-radius: 3px;
        }
        .upcoming-scrollbar::-webkit-scrollbar-thumb:hover {
          background: var(--scrollbar-thumb-hover);
        }
        .upcoming-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
        }
        .records-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .records-scrollbar::-webkit-scrollbar-track {
          background: var(--scrollbar-track);
          border-radius: 3px;
        }
        .records-scrollbar::-webkit-scrollbar-thumb {
          background: var(--scrollbar-thumb);
          border-radius: 3px;
        }
        .records-scrollbar::-webkit-scrollbar-thumb:hover {
          background: var(--scrollbar-thumb-hover);
        }
        .records-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
        }
        .glass-nav {
          -webkit-backdrop-filter: blur(20px);
          backdrop-filter: blur(20px);
          background: var(--glass-bg);
          border-bottom: 1px solid var(--panel-border);
          box-shadow: var(--header-shadow);
        }
        @media (max-width: 768px) {
          .sidebar {
            order: -1;
          }
          .dashboard-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div style={modalOverlayStyle}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            style={modalContentStyle}
          >
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                margin: '0 auto 16px',
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <LogOut size={24} color="#ef4444" />
              </div>
              <h3 style={{ margin: '0 0 8px', color: 'var(--text-color)' }}>Confirm Logout</h3>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Are you sure you want to log out? You will need to login again to access your trips.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={cancelLogout}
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
                Cancel
              </button>
              <button
                onClick={handleLogout}
                style={{
                  padding: '10px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#ef4444',
                  color: 'white',
                  cursor: 'pointer',
                  fontWeight: '500',
                  flex: 1,
                }}
              >
                Logout
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Unsaved changes confirmation modal */}
      {showUnsavedModal && (
        <div style={modalOverlayStyle}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            style={modalContentStyle}
          >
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
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                You have unsaved changes. If you leave now, your edits will be lost.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={closeUnsavedLeaveModal}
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
                onClick={confirmUnsavedLeave}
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
          </motion.div>
        </div>
      )}

      {/* Glass Navigation Bar */}
      <header className="glass-nav" style={{ 
        padding: '12px 24px', 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Compass size={24} color="white" />
          </div>
          <h2 style={{ 
            margin: 0, 
            fontSize: '1.3rem', 
            fontWeight: '700', 
            background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6))',
            WebkitBackgroundClip: 'text', 
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            TripLog
          </h2>
        </div>
        
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search trips..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: '8px 12px 8px 36px',
                borderRadius: '12px',
                border: '1px solid var(--panel-border)',
                background: 'var(--input-bg, var(--bg-color))',
                color: 'var(--text-color)',
                fontSize: '0.85rem',
                width: isMobile ? '140px' : '200px',
                outline: 'none',
                transition: 'all 0.2s ease'
              }}
              onFocus={(e) => e.target.style.width = isMobile ? '180px' : '240px'}
              onBlur={(e) => e.target.style.width = isMobile ? '140px' : '200px'}
            />
          </div>
          
          <button 
            className={!showForm ? "btn" : "btn-outline"} 
            onClick={() => navigateWithDirtyGuard('/dashboard')}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              padding: '8px 14px',
              background: !showForm ? 'var(--primary-color)' : 'transparent',
              color: !showForm ? 'white' : 'var(--text-color)',
              borderColor: !showForm ? 'transparent' : 'var(--panel-border)'
            }}
          >
            <LayoutDashboard size={16} />
            {!isMobile && <span>Dashboard</span>}
          </button>
          
          <button 
            className={(showForm && id === 'new') ? "btn" : "btn-outline"} 
            onClick={() => navigateWithDirtyGuard('/trip/new')}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              padding: '8px 14px',
              background: (showForm && id === 'new') ? 'var(--primary-color)' : 'transparent',
              color: (showForm && id === 'new') ? 'white' : 'var(--text-color)',
              borderColor: (showForm && id === 'new') ? 'transparent' : 'var(--panel-border)'
            }}
          >
            <PlusCircle size={16} />
            {!isMobile && <span>New Trip</span>}
          </button>

          <button 
            className="btn-outline" 
            onClick={() => navigateWithDirtyGuard('/favorites')}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              padding: '8px 14px',
              background: 'transparent',
              color: 'var(--text-color)',
              borderColor: 'var(--panel-border)'
            }}
          >
            <Heart size={16} fill="currentColor" style={{ color: '#ef4444' }} />
            {!isMobile && <span>Favorites</span>}
          </button>
          
          <button 
            className="btn-outline"
            onClick={toggleDarkMode}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              gap: '6px', 
              padding: '8px 12px',
              borderColor: 'var(--panel-border)', 
              color: 'var(--text-color)' 
            }}
            title="Toggle Dark Mode"
          >
            {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            {!isMobile && <span>{isDarkMode ? 'Light' : 'Dark'}</span>}
          </button>

          <button 
            className="btn-outline" 
            onClick={confirmLogout}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              gap: '6px', 
              padding: '8px 12px',
              borderColor: 'var(--danger-color, #ef4444)', 
              color: 'var(--danger-color, #ef4444)' 
            }}
          >
            <LogOut size={16} />
            {!isMobile && <span>Logout</span>}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: showForm ? '1fr' : (isMobile ? '1fr' : '1fr 340px'), 
        gap: '24px', 
        flex: 1, 
        overflow: 'hidden', 
        padding: '24px'
      }} className="dashboard-grid">
      
        {showForm ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', overflow: 'hidden' }}>
            <TripForm 
              key={id || 'new'}
              trip={editingTrip} 
              onSave={handleSaveTrip} 
              onCancel={() => navigate('/dashboard')} 
              onDirtyChange={setIsTripDirty}
              initialLocation={userLocation}
              explorePlaces={places}
              selectedNearbyPlace={selectedNearbyPlace}
              setSelectedNearbyPlace={setSelectedNearbyPlace}
              readOnly={editingTrip !== null}
            />
          </div>
        ) : (
          /* DASHBOARD VIEW */
          <main className="scrollbar-hide" style={{ display: 'flex', flexDirection: 'column', gap: '24px', overflowY: 'auto', paddingRight: isMobile ? '0' : '8px' }}>
            {/* Dashboard Summary Widgets */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-color)' }}>Overview</h3>
                <select 
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--panel-border)',
                    background: 'var(--card-bg)',
                    color: 'var(--text-color)',
                    outline: 'none',
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  <option value="all">All Time</option>
                  <option value="month">This Month</option>
                  <option value="year">This Year</option>
                </select>
              </div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ 
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '24px',
              }}
            >
              <div className="panel" style={{
                padding: '16px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px'
              }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Compass size={24} />
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '500' }}>Total Trips</p>
                  <h3 style={{ margin: '4px 0 0', fontSize: '1.5rem', color: 'var(--text-color)', fontWeight: '700' }}>{filteredStatsTrips.length}</h3>
                </div>
              </div>
              
              <div className="panel" style={{
                padding: '16px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px'
              }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CalendarDays size={24} />
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '500' }}>Upcoming Trips</p>
                  <h3 style={{ margin: '4px 0 0', fontSize: '1.5rem', color: 'var(--text-color)', fontWeight: '700' }}>{statsUpcoming.length}</h3>
                </div>
              </div>
              
              <div className="panel" style={{
                padding: '16px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px'
              }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(34, 197, 94, 0.1)', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Award size={24} />
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '500' }}>Completed Trips</p>
                  <h3 style={{ margin: '4px 0 0', fontSize: '1.5rem', color: 'var(--text-color)', fontWeight: '700' }}>{statsCompleted.length}</h3>
                </div>
              </div>
            </motion.div>
            </div>

            {/* Hero Section - Upcoming Trips */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="panel" 
              style={{ padding: '16px', borderRadius: '16px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <CalendarDays color="white" size={20} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-color)' }}>Upcoming Adventures</h3>
                    <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      {upcomingTrips.length} trip{upcomingTrips.length !== 1 ? 's' : ''} planned
                    </p>
                  </div>
                </div>
                {upcomingTrips.length > 3 && (
                  <button 
                    onClick={() => {/* Implement view all modal */}}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary-color)',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontWeight: '500'
                    }}
                  >
                    View All {upcomingTrips.length}
                    <ChevronRight size={14} />
                  </button>
                )}
              </div>
              
              {isLoadingTrips ? (
                <div style={{ display: 'flex', gap: '16px', overflowX: 'auto' }}>
                  {[1, 2, 3].map(i => (
                    <div key={i} style={{ width: '300px', minWidth: '300px', flexShrink: 0 }}>
                      <SkeletonLoader type="card" />
                    </div>
                  ))}
                </div>
              ) : upcomingTrips.filter(trip => (trip.name || '').toLowerCase().includes(searchQuery.toLowerCase())).length === 0 ? (
                <EmptyState type="trips" onCreateTrip={() => navigate('/trip/new')} />
              ) : (
                <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '8px' }} className="upcoming-scrollbar">
                  {upcomingTrips
                    .filter(trip => (trip.name || '').toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((trip, index) => (
                      <motion.div
                        key={trip._id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        onClick={() => navigate(`/trip/${trip._id}`)}
                        style={{ 
                          width: '300px',
                          minWidth: '300px',
                          flexShrink: 0,
                          position: 'relative',
                          cursor: 'pointer',
                          borderRadius: '16px',
                          overflow: 'hidden',
                          boxShadow: 'var(--card-shadow, 0 4px 20px rgba(0,0,0,0.08))',
                          transition: 'all 0.3s ease',
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.transform = 'translateY(-4px)';
                          e.currentTarget.style.boxShadow = 'var(--card-shadow-hover, 0 8px 30px rgba(0,0,0,0.12))';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = 'var(--card-shadow, 0 4px 20px rgba(0,0,0,0.08))';
                        }}
                      >
                        <ImageCarousel locations={trip.locations} style={{ width: '100%', height: '200px' }} />
                        
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          style={{ 
                            position: 'absolute', 
                            top: '12px', 
                            right: '12px', 
                            background: 'rgba(255,255,255,0.95)', 
                            backdropFilter: 'blur(10px)',
                            border: 'none', 
                            color: 'var(--danger-color, #ef4444)', 
                            cursor: 'pointer', 
                            borderRadius: '50%', 
                            width: '34px',
                            height: '34px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                            zIndex: 10
                          }} 
                          onClick={(e) => handleDeleteTrip(trip._id, e)}
                        >
                          <Trash2 size={16} />
                        </motion.button>
                        
                        <div style={{ 
                          position: 'absolute', 
                          bottom: 0, 
                          left: 0, 
                          right: 0, 
                          padding: '20px',
                          background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 50%, rgba(0,0,0,0) 100%)'
                        }}>
                          <h4 style={{ 
                            color: 'white', 
                            margin: '0 0 4px 0', 
                            fontSize: '1.3rem', 
                            fontWeight: '600',
                            textShadow: '0 1px 2px rgba(0,0,0,0.3)'
                          }}>
                            {trip.name}
                          </h4>
                          <p style={{ color: 'rgba(255,255,255,0.95)', margin: '0 0 8px 0', fontSize: '0.9rem', textShadow: '0 1px 1px rgba(0,0,0,0.2)' }}>
                            {trip.locations && trip.locations.length > 0 ? trip.locations[0].name?.split(',')[0] : 'No location'}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                            <span style={{ 
                              padding: '5px 12px', 
                              background: 'rgba(99, 102, 241, 0.9)', 
                              borderRadius: '20px', 
                              color: 'white',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              backdropFilter: 'blur(4px)'
                            }}>
                              {trip.startDate ? `${calculateDaysAway(trip.startDate)} days to go` : 'Date not set'}
                            </span>
                            <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.85rem', textShadow: '0 1px 1px rgba(0,0,0,0.2)' }}>
                              {trip.startDate ? new Date(trip.startDate).toLocaleDateString() : ''}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                </div>
              )}
            </motion.div>

            {/* Travel Records */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="panel" 
              style={{ padding: '16px', borderRadius: '16px', flex: 1 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: isTravelRecordsOpen ? '24px' : '0', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => setIsTravelRecordsOpen(!isTravelRecordsOpen)}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Route color="white" size={20} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-color)' }}>Travel Records</h3>
                    <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      {travelRecords.length} trip{travelRecords.length !== 1 ? 's' : ''} in total
                    </p>
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsTravelRecordsOpen(!isTravelRecordsOpen)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '8px',
                    borderRadius: '50%',
                    transition: 'color 0.2s ease',
                  }}
                >
                  {isTravelRecordsOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </motion.button>
              </div>
              
              <AnimatePresence initial={false}>
                {isTravelRecordsOpen && (
                  <motion.div
                    key="travel-records-content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                    style={{ overflow: 'hidden' }}
                  >
                    {/* Stats Section - Fills empty space when few records */}
                    {travelRecords.length > 0 && travelRecords.length <= 2 && (
                      <div style={{ marginTop: '16px' }}>
                        <TravelStats trips={travelRecords} />
                      </div>
                    )}
                    
                    {isLoadingTrips ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
                        {[1, 2, 3].map(i => (
                          <SkeletonLoader key={i} type="card" />
                        ))}
                      </div>
                    ) : filteredRecords.length === 0 ? (
                      <div style={{ marginTop: '16px' }}>
                        <EmptyState type="records" />
                      </div>
                    ) : (
                      <ul 
                        className={filteredRecords.length > 4 ? "records-scrollbar" : ""}
                        style={{ 
                          listStyle: 'none', 
                          padding: 0, 
                          margin: '16px 0 0 0', 
                          display: 'flex', 
                          flexDirection: 'column', 
                          gap: '12px',
                          ...(filteredRecords.length > 4 ? {
                            maxHeight: '380px',
                            overflowY: 'auto',
                            paddingRight: '6px'
                          } : {})
                        }}
                      >
                        {filteredRecords.map((record, index) => (
                          <motion.li
                            key={record._id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            onClick={() => navigate(`/trip/${record._id}`)}
                            style={{ 
                              display: 'flex', 
                              justifyContent: 'space-between', 
                              alignItems: 'center', 
                              padding: '16px', 
                              backgroundColor: 'var(--card-bg)', 
                              borderRadius: '12px', 
                              cursor: 'pointer',
                              transition: 'all 0.2s ease',
                              border: '1px solid var(--panel-border)',
                              flexWrap: 'wrap',
                              gap: '12px'
                            }}
                            onMouseEnter={e => {
                              e.currentTarget.style.transform = 'translateX(4px)';
                              e.currentTarget.style.boxShadow = 'var(--card-shadow, 0 4px 12px rgba(0,0,0,0.08))';
                            }}
                            onMouseLeave={e => {
                              e.currentTarget.style.transform = 'translateX(0)';
                              e.currentTarget.style.boxShadow = 'none';
                            }}
                          >
                            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flex: 1, minWidth: '200px' }}>
                              <ImageCarousel locations={record.locations} style={{ width: '70px', height: '70px', borderRadius: '10px', flexShrink: 0 }} />
                              <div style={{ flex: 1 }}>
                                <h4 style={{ fontSize: '1rem', margin: '0 0 4px 0', color: 'var(--text-color)', fontWeight: '600' }}>
                                  {record.name}
                                </h4>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: '0 0 6px 0' }}>
                                  {record.locations && record.locations.length > 0 
                                    ? record.locations.map(l => l.name?.split(',')[0]).join(' → ') 
                                    : 'No locations'}
                                </p>
                                {record.startDate && (
                                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Clock size={12} />
                                    {new Date(record.startDate).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                              <span style={{ 
                                padding: '5px 12px', 
                                backgroundColor: record.status === 'Completed' ? 'rgba(34, 197, 94, 0.1)' : record.status === 'Upcoming' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(245, 158, 11, 0.1)', 
                                color: record.status === 'Completed' ? '#16a34a' : record.status === 'Upcoming' ? '#3b82f6' : '#d97706', 
                                borderRadius: '20px', 
                                fontSize: '0.75rem', 
                                fontWeight: '600',
                                display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}>
                                  {record.status === 'Completed' ? <Award size={12} /> : record.status === 'Upcoming' ? <CalendarDays size={12} /> : <Edit2 size={12} />}
                                  {record.status}
                                </span>
                                <motion.button 
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  style={{ 
                                    background: 'rgba(239,68,68,0.1)', 
                                    border: 'none', 
                                    color: '#ef4444', 
                                    cursor: 'pointer',
                                    borderRadius: '50%',
                                    width: '34px',
                                    height: '34px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                  }} 
                                  onClick={(e) => handleDeleteTrip(record._id, e)}
                                >
                                  <Trash2 size={16} />
                                </motion.button>
                              </div>
                            </motion.li>
                          ))}
                        </ul>
                      )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </main>
        )}

        {/* Sidebar (Weather & Places) */}
        {!showForm && !isMobile && (
          <aside className="sidebar" style={{ display: 'flex', flexDirection: 'column', gap: '16px', overflow: 'hidden' }}>
            {/* Weather Widget */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="panel weather-widget scrollbar-hide" 
              style={{ 
                padding: '20px', 
                borderRadius: '16px',
                background: getWeatherBackground(weather),
                position: 'relative',
                overflow: 'hidden',
                boxShadow: 'var(--card-shadow, 0 4px 20px rgba(0,0,0,0.08))',
                flexShrink: 0,
                maxHeight: '45%', // Limit weather widget height
                overflowY: 'auto' // Allow scrolling if content exceeds max-height
              }}
            >
              <div style={{
                position: 'absolute',
                top: '-20px',
                right: '-20px',
                width: '100px',
                height: '100px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.1)',
              }} />
              <div style={{
                position: 'absolute',
                bottom: '-30px',
                left: '-30px',
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.1)',
              }} />
              
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {getWeatherIcon(weather)}
                    <span style={{ fontWeight: '600', fontSize: '1rem' }}>Weather</span>
                  </div>
                  {weather && (
                    <span style={{ fontSize: '0.85rem', opacity: 0.9, fontWeight: '500' }}>{weather.location?.split(',')[0]}</span>
                  )}
                </div>
                
                {isLoadingWeather ? (
                  <SkeletonLoader type="weather" />
                ) : errorWeather ? (
                  <div style={{ textAlign: 'center' }}>
                    <AlertCircle size={32} style={{ marginBottom: '8px', opacity: 0.8 }} />
                    <p style={{ color: 'rgba(255,255,255,0.9)' }}>{errorWeather}</p>
                    <button 
                      onClick={() => window.location.reload()}
                      style={{
                        marginTop: '12px',
                        padding: '6px 12px',
                        background: 'rgba(255,255,255,0.2)',
                        border: 'none',
                        borderRadius: '8px',
                        color: 'white',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.8rem'
                      }}
                    >
                      <RefreshCw size={12} /> Retry
                    </button>
                  </div>
                ) : weather ? (
                  (() => {
                    const isSelected = !!selectedForecastDay;
                    const displayTemp = isSelected 
                      ? Math.round(selectedForecastDay.temperature || selectedForecastDay.temp?.day || selectedForecastDay.temp || selectedForecastDay.main?.temp || 0)
                      : weather.temperature;
                    const displayDesc = isSelected
                      ? (selectedForecastDay.description || selectedForecastDay.weather?.[0]?.description || 'Unknown')
                      : weather.description;
                    const displayIcon = isSelected
                      ? (selectedForecastDay.icon || selectedForecastDay.weather?.[0]?.icon || '01d')
                      : weather.icon;
                    
                    const stat1Label = isSelected ? 'Min/Max' : 'Feels like';
                    const minTemp = isSelected ? Math.round(selectedForecastDay.temp?.min || selectedForecastDay.main?.temp_min || selectedForecastDay.temp_min || selectedForecastDay.min || displayTemp || 0) : 0;
                    const maxTemp = isSelected ? Math.round(selectedForecastDay.temp?.max || selectedForecastDay.main?.temp_max || selectedForecastDay.temp_max || selectedForecastDay.max || displayTemp || 0) : 0;
                    const stat1Value = isSelected ? `${minTemp}° / ${maxTemp}°` : `${weather.feelsLike}°C`;
                    const stat1Icon = Thermometer;

                    const stat2Label = 'Humidity';
                    const stat2Value = `${isSelected ? (selectedForecastDay.humidity || selectedForecastDay.main?.humidity || '--') : (weather.humidity || '--')}%`;
                    const stat2Icon = Droplets;

                    const stat3Label = 'Wind';
                    const windSpeed = isSelected 
                      ? (selectedForecastDay.wind_speed || selectedForecastDay.wind?.speed)
                      : weather.windSpeed;
                    const stat3Value = windSpeed ? `${windSpeed} km/h` : '--';
                    const stat3Icon = Wind;

                    const stat4Label = isSelected ? 'Pressure' : 'Visibility';
                    const stat4Value = isSelected 
                      ? `${selectedForecastDay.pressure || selectedForecastDay.main?.pressure || '--'} hPa`
                      : `${weather.visibility} km`;
                    const stat4Icon = isSelected ? Gauge : Eye;

                    return (
                      <div>
                        {isSelected && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <h4 style={{ margin: 0, fontSize: '1rem', color: 'white' }}>
                              {new Date(selectedForecastDay.date || selectedForecastDay.dt * 1000).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                            </h4>
                            <button
                              onClick={() => setSelectedForecastDay(null)}
                              style={{ background: 'rgba(255,255,255,0.2)', borderRadius: '50%', padding: '4px', border: 'none', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                              <X size={16} />
                            </button>
                          </div>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '20px', flexWrap: 'wrap', color: 'white' }}>
                          <img 
                            src={`http://openweathermap.org/img/wn/${displayIcon}@2x.png`} 
                            alt={displayDesc}
                            style={{ width: '70px', height: '70px', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' }}
                          />
                          <div>
                            <h1 style={{ fontSize: '2.8rem', margin: 0, lineHeight: 1, fontWeight: '700' }}>
                              {displayTemp}°C
                            </h1>
                            <p style={{ margin: '6px 0 0 0', textTransform: 'capitalize', opacity: 0.95, fontSize: '1rem', fontWeight: '500' }}>
                              {displayDesc}
                            </p>
                          </div>
                        </div>
                        
                        <div style={{ 
                          display: 'grid', 
                          gridTemplateColumns: '1fr 1fr', 
                          gap: '12px',
                          background: 'rgba(255,255,255,0.15)',
                          backdropFilter: 'blur(10px)',
                          borderRadius: '14px',
                          padding: '14px',
                          color: 'white'
                        }}>
                          {[
                            { label: stat1Label, value: stat1Value, Icon: stat1Icon },
                            { label: stat2Label, value: stat2Value, Icon: stat2Icon },
                            { label: stat3Label, value: stat3Value, Icon: stat3Icon },
                            { label: stat4Label, value: stat4Value, Icon: stat4Icon }
                          ].map((stat, i) => (
                            <div key={i}>
                              <p style={{ margin: 0, fontSize: '0.7rem', opacity: 0.85, fontWeight: '500', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <stat.Icon size={12} /> {stat.label}
                              </p>
                              <p style={{ margin: '4px 0 0 0', fontWeight: '700', fontSize: '0.95rem' }}>
                                {stat.value}
                              </p>
                            </div>
                          ))}
                        </div>

                        {forecast && forecast.length > 0 && (
                          <div style={{ marginTop: '20px' }}>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '0.9rem', opacity: 0.9, color: 'white' }}>7-Day Forecast</h4>
                            <div style={{ 
                              display: 'flex', 
                              gap: '8px', 
                              overflowX: 'auto', 
                              paddingBottom: '8px' 
                            }} className="forecast-scrollbar">
                          {forecast.slice(0, 7).map((day, idx) => (
                            <div key={idx} style={{ 
                              background: 'rgba(255,255,255,0.15)', 
                              backdropFilter: 'blur(10px)',
                              cursor: 'pointer', // Make it clickable
                              border: selectedForecastDay === day ? '2px solid white' : 'none', // Highlight selected day
                              transition: 'all 0.2s ease',
                              borderRadius: '12px', 
                              padding: '10px',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              minWidth: '60px',
                              color: 'white'
                            }}
                            onClick={() => handleForecastDayClick(day)}>
                              <span style={{ fontSize: '0.75rem', fontWeight: '600' }}>
                                {new Date(day.date || day.dt * 1000 || Date.now() + (idx + 1) * 86400000).toLocaleDateString('en-US', { weekday: 'short' })}
                              </span>
                              <img 
                                src={`http://openweathermap.org/img/wn/${day.icon || day.weather?.[0]?.icon || '01d'}@2x.png`} 
                                alt="weather"
                                style={{ width: '36px', height: '36px', margin: '4px 0' }}
                                onError={(e) => e.target.style.display = 'none'}
                              />
                              <span style={{ fontSize: '0.85rem', fontWeight: '700' }}>
                                {Math.round(day.temperature || day.temp?.day || day.temp || day.main?.temp || 0)}°
                              </span>
                            </div>
                          ))}
                        </div>
                          </div>
                        )}
                      </div>
                    );
                  })()
                ) : null}
              </div>
            </motion.div>

            {/* Nearby Places */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="panel" 
              style={{ 
                padding: '20px', 
                borderRadius: '16px', 
                overflowY: 'auto', // Allow scrolling for nearby places
                flex: 1, 
                display: 'flex', 
                flexDirection: 'column', 
                overflow: 'hidden',
                boxShadow: 'var(--card-shadow, 0 4px 20px rgba(0,0,0,0.08))'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MapPin color="var(--primary-color)" size={22} />
                  <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-color)' }}>Explore Nearby</h3>
                </div>
              </div>

              {/* Category Filters */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', overflowX: 'auto' }} className="scrollbar-hide">
                {placeCategories.map(category => (
                  <motion.button
                    key={category.id}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setPlaceFilter(category.id)}
                    style={{
                      padding: '7px 16px',
                      borderRadius: '24px',
                      border: '1px solid var(--panel-border)',
                      background: placeFilter === category.id ? 'var(--primary-color)' : 'var(--card-bg)',
                      color: placeFilter === category.id ? 'white' : 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: '600',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    {category.icon}
                    <span>{category.label}</span>
                  </motion.button>
                ))}
              </div>
              
              {isLoadingPlaces ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {[1, 2, 3, 4].map(i => (
                    <SkeletonLoader key={i} type="card" />
                  ))}
                </div>
              ) : errorPlaces ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '40px',
                  color: 'var(--danger-color, #ef4444)'
                }}>
                  <AlertCircle size={32} style={{ marginBottom: '8px' }} />
                  <p>{errorPlaces}</p>
                  <button 
                    onClick={() => window.location.reload()}
                    style={{
                      marginTop: '12px',
                      padding: '8px 16px',
                      background: 'var(--primary-color)',
                      border: 'none',
                      borderRadius: '8px',
                      color: 'white',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <RefreshCw size={14} /> Retry
                  </button>
                </div>
              ) : filteredPlaces && filteredPlaces.length > 0 ? (
                <div style={{ flex: 1, overflowY: 'auto', paddingRight: '4px' }} className="scrollbar-hide">
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {filteredPlaces.slice(0, 10).map((place, idx) => (
                      <motion.li
                        key={place.fsq_id || idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        style={{ 
                          padding: '12px', 
                          background: selectedNearbyPlace?.fsq_id === place.fsq_id ? 'var(--selected-bg, rgba(99, 102, 241, 0.1))' : 'var(--card-bg)', 
                          borderRadius: '12px', 
                          cursor: 'pointer', 
                          display: 'flex', 
                          gap: '12px', 
                          alignItems: 'center',
                          border: `1px solid ${selectedNearbyPlace?.fsq_id === place.fsq_id ? 'var(--primary-color)' : 'var(--panel-border)'}`,
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.transform = 'translateX(4px)';
                          e.currentTarget.style.boxShadow = 'var(--card-shadow, 0 4px 12px rgba(0,0,0,0.05))';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.transform = 'translateX(0)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                        onClick={() => {
                          setSelectedNearbyPlace(place);
                          navigate('/trip/new');
                        }}
                      >
                        {place.photo ? (
                          <img 
                            src={place.photo} 
                            alt={place.name} 
                            style={{ 
                              width: '56px', 
                              height: '56px', 
                              borderRadius: '10px', 
                              objectFit: 'cover', 
                              flexShrink: 0 
                            }} 
                          />
                        ) : (
                          <div style={{ 
                            width: '56px', 
                            height: '56px', 
                            borderRadius: '10px', 
                            background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            flexShrink: 0
                          }}>
                            {getCategoryIcon(place.category)}
                          </div>
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <h4 style={{ 
                              margin: 0, 
                              fontSize: '0.9rem', 
                              color: 'var(--text-color)', 
                              fontWeight: '600', 
                              overflow: 'hidden', 
                              textOverflow: 'ellipsis', 
                              whiteSpace: 'nowrap',
                              flex: 1
                            }}>
                              {place.name}
                            </h4>
                            {place.isOpen !== undefined && (
                              <span style={{
                                fontSize: '0.65rem',
                                padding: '2px 6px',
                                borderRadius: '10px',
                                background: place.isOpen ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                                color: place.isOpen ? '#22c55e' : '#ef4444',
                                fontWeight: '600',
                                marginLeft: '8px',
                                whiteSpace: 'nowrap'
                              }}>
                                {place.isOpen ? 'Open' : 'Closed'}
                              </span>
                            )}
                          </div>
                          <p style={{ margin: '0 0 6px 0', fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            {getCategoryIcon(place.category)}
                            {place.category || 'Point of interest'}
                            {place.priceLevel && (
                              <span style={{ color: 'var(--text-muted)', marginLeft: '4px' }}>{place.priceLevel}</span>
                            )}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                            <span style={{ 
                              fontSize: '0.75rem', 
                              fontWeight: '700',
                              color: 'var(--primary-color)', 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '4px'
                            }}>
                              <Map size={12} />
                              {place.distance} m
                            </span>
                            {place.rating && (
                              <span style={{ 
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                color: '#f59e0b', 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: '4px'
                              }}>
                                <Star size={12} fill="#f59e0b" />
                                {place.rating}
                              </span>
                            )}
                          </div>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--primary-color)',
                            cursor: 'pointer',
                            padding: '4px'
                          }}
                        >
                          <ChevronRight size={18} />
                        </motion.button>
                      </motion.li>
                    ))}
                  </ul>
                  {filteredPlaces.length > 10 && (
                    <div style={{ textAlign: 'center', marginTop: '12px' }}>
                      <button style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--primary-color)',
                        fontSize: '0.8rem',
                        fontWeight: '500',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        + {filteredPlaces.length - 10} more places <ChevronRight size={12} />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '40px 20px',
                  color: 'var(--text-muted)'
                }}>
                  <AlertCircle size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
                  <p>No places found in {placeCategories.find(c => c.id === placeFilter)?.label.toLowerCase()} category</p>
                  <button 
                    onClick={() => setPlaceFilter('all')}
                    style={{
                      marginTop: '12px',
                      padding: '6px 12px',
                      background: 'var(--primary-color)',
                      border: 'none',
                      borderRadius: '8px',
                      color: 'white',
                      cursor: 'pointer',
                      fontSize: '0.8rem'
                    }}
                  >
                    Show all places
                  </button>
                </div>
              )}
            </motion.div>
          </aside>
        )}
      </div>

      {/* Floating Action Button for Mobile - Only show when on mobile and not in form view */}
      {isMobile && !showForm && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/trip/new')}
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            width: '56px',
            height: '56px',
            borderRadius: '28px',
            background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6))',
            border: 'none',
            color: 'white',
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(99, 102, 241, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50
          }}
        >
          <Plus size={24} />
        </motion.button>
      )}
    </div>
  );
};

export default Dashboard;