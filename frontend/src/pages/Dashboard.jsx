import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, CalendarDays, Navigation, LogOut, Sun, Compass, Trash2, Edit2, Plus, Search, Star, Clock, Map, ChevronRight } from 'lucide-react';
import TripForm from '../components/TripForm';
import { useSettings } from '../contexts/SettingsContext';
import { motion, AnimatePresence } from 'framer-motion';

const ImageCarousel = ({ locations, style }) => {
  const photos = locations?.filter(loc => loc.photo).map(loc => loc.photo) || [];
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (photos.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex(prev => (prev + 1) % photos.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [photos.length]);

  if (photos.length === 0) return (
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
      {photos.map((photo, i) => (
        <img 
          key={i}
          src={photo} 
          alt={`Location ${i}`} 
          style={{ 
            width: '100%', 
            height: '100%', 
            objectFit: 'cover', 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            opacity: i === currentIndex ? 1 : 0, 
            transition: 'opacity 1s ease-in-out',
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
      {photos.length > 1 && (
        <div style={{
          position: 'absolute',
          bottom: '10px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: '6px',
          zIndex: 2
        }}>
          {photos.map((_, i) => (
            <div
              key={i}
              style={{
                width: i === currentIndex ? '20px' : '6px',
                height: '6px',
                borderRadius: '3px',
                background: i === currentIndex ? 'white' : 'rgba(255,255,255,0.5)',
                transition: 'all 0.3s ease'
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

const EmptyState = ({ type, onCreateTrip }) => {
  const configs = {
    trips: {
      icon: <MapPin size={48} />,
      title: 'No trips planned yet',
      subtitle: 'Start creating your next adventure',
      action: 'Create Your First Trip',
      iconColor: 'var(--primary-color)'
    },
    records: {
      icon: <Navigation size={48} />,
      title: 'No travel records',
      subtitle: 'Your past adventures will appear here',
      action: null,
      iconColor: 'var(--primary-color)'
    }
  };

  const config = configs[type];
  if (!config) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 20px',
        textAlign: 'center'
      }}
    >
      <div style={{
        width: '80px',
        height: '80px',
        borderRadius: '50%',
        background: 'var(--primary-color-light, rgba(99, 102, 241, 0.1))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: '20px',
        color: config.iconColor
      }}>
        {config.icon}
      </div>
      <h3 style={{ margin: '0 0 8px 0', fontSize: '1.2rem', color: 'var(--text-color)' }}>
        {config.title}
      </h3>
      <p style={{ margin: '0 0 20px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        {config.subtitle}
      </p>
      {config.action && (
        <button className="btn" onClick={onCreateTrip} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={18} />
          {config.action}
        </button>
      )}
    </motion.div>
  );
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { unitSystem } = useSettings();
  const [userLocation, setUserLocation] = useState(null);
  const [weather, setWeather] = useState(null);
  const [places, setPlaces] = useState(null);
  const [errorWeather, setErrorWeather] = useState(null);
  const [errorPlaces, setErrorPlaces] = useState(null);
  const [selectedNearbyPlace, setSelectedNearbyPlace] = useState(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(true);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState(true);
  const [placeFilter, setPlaceFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [trips, setTrips] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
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

  const fetchTrips = async (token) => {
    setIsLoadingTrips(true);
    try {
      const res = await fetch('http://localhost:5000/api/trips', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setTrips(data);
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
      .then(data => { if (data.error) throw new Error(data.error); setWeather(data); })
      .catch(err => setErrorWeather(err.message || 'Failed'))
      .finally(() => setIsLoadingWeather(false));

    setIsLoadingPlaces(true);
    fetch(`http://localhost:5000/api/places?lat=${lat}&lon=${lon}`)
      .then(res => { if (!res.ok) throw new Error('Network error'); return res.json(); })
      .then(data => { if (data.error) throw new Error(data.error); setPlaces(data); })
      .catch(err => setErrorPlaces(err.message || 'Failed'))
      .finally(() => setIsLoadingPlaces(false));
  }, [userLocation]);

  const handleSaveTrip = async (tripData) => {
    const token = localStorage.getItem('token');
    try {
      const method = editingTrip ? 'PUT' : 'POST';
      const url = editingTrip ? `http://localhost:5000/api/trips/${editingTrip._id}` : 'http://localhost:5000/api/trips';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(tripData)
      });
      
      if (res.ok) {
        setShowForm(false);
        setEditingTrip(null);
        fetchTrips(token);
      } else {
        alert("Failed to save trip");
      }
    } catch (err) {
      console.error(err);
      alert("Error saving trip");
    }
  };

  const handleDeleteTrip = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this trip?")) return;
    
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:5000/api/trips/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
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
    const desc = weather.description.toLowerCase();
    if (desc.includes('rain') || desc.includes('drizzle')) return 'linear-gradient(135deg, #4f7cac 0%, #2c3e50 100%)';
    if (desc.includes('cloud')) return 'linear-gradient(135deg, #bdc3c7 0%, #2c3e50 100%)';
    if (desc.includes('clear') || desc.includes('sun')) return 'linear-gradient(135deg, var(--primary-color), #f5576c 100%)';
    if (desc.includes('night')) return 'linear-gradient(135deg, #2c3e50 0%, #3498db 100%)';
    return 'linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6))';
  };

  const filterPlacesByCategory = (places, filter) => {
    if (!places || filter === 'all') return places;
    
    const categoryMap = {
      'food': ['restaurant', 'cafe', 'food'],
      'attractions': ['museum', 'landmark', 'attraction'],
      'nature': ['park', 'beach', 'mountain'],
      'shopping': ['mall', 'market', 'shop']
    };
    
    const keywords = categoryMap[filter] || [];
    return places.filter(place => 
      keywords.some(keyword => 
        place.category?.toLowerCase().includes(keyword)
      )
    );
  };

  const upcomingTrips = trips.filter(t => t.status === 'Upcoming');
  const travelRecords = trips.filter(t => t.status !== 'Upcoming');
  const filteredPlaces = filterPlacesByCategory(places, placeFilter);

  const placeCategories = ['all', 'food', 'attractions', 'nature', 'shopping'];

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
        .glass-nav {
          backdrop-filter: blur(20px);
          background: var(--glass-bg, rgba(255, 255, 255, 0.8));
          border-bottom: 1px solid var(--panel-border);
        }
        @media (max-width: 1024px) {
          .sidebar {
            display: none;
          }
        }
      `}</style>

      {/* Glass Navigation Bar */}
      <header className="glass-nav" style={{ 
        padding: '12px 24px', 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            background: 'var(--primary-gradient, linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6)))',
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
            background: 'var(--primary-gradient, linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6)))',
            WebkitBackgroundClip: 'text', 
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            TripLog
          </h2>
        </div>
        
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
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
                fontSize: '0.9rem',
                width: '200px',
                outline: 'none'
              }}
            />
          </div>
          <button 
            className={showForm ? "btn-outline" : "btn"} 
            onClick={() => { setShowForm(false); setEditingTrip(null); }}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px' }}
          >
            <CalendarDays size={16} />
            <span>Dashboard</span>
          </button>
          <button 
            className={!showForm ? "btn-outline" : "btn"} 
            onClick={() => { setShowForm(true); setEditingTrip(null); }}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px' }}
          >
            <Plus size={16} />
            <span>New Trip</span>
          </button>
          <button 
            className="btn-outline" 
            onClick={() => { localStorage.removeItem('token'); navigate('/'); }} 
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              padding: '8px 16px',
              borderColor: 'var(--danger-color, #ef4444)', 
              color: 'var(--danger-color, #ef4444)' 
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: showForm ? '1fr' : '2fr 1fr', 
        gap: '24px', 
        flex: 1, 
        overflow: 'hidden', 
        padding: '24px'
      }}>
        
        {showForm ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', overflow: 'hidden' }}>
            <TripForm 
              trip={editingTrip} 
              onSave={handleSaveTrip} 
              onCancel={() => { setShowForm(false); setEditingTrip(null); }} 
              initialLocation={userLocation}
              explorePlaces={places}
              selectedNearbyPlace={selectedNearbyPlace}
              setSelectedNearbyPlace={setSelectedNearbyPlace}
            />
          </div>
        ) : (
          /* DASHBOARD VIEW */
          <main className="scrollbar-hide" style={{ display: 'flex', flexDirection: 'column', gap: '24px', overflowY: 'auto', paddingRight: '8px' }}>
            {/* Hero Section - Upcoming Trips */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="panel" 
              style={{ padding: '24px', borderRadius: '16px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'var(--primary-gradient, linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6)))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <CalendarDays color="white" size={18} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-color)' }}>Upcoming Adventures</h3>
                    <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      {upcomingTrips.length} trip{upcomingTrips.length !== 1 ? 's' : ''} planned
                    </p>
                  </div>
                </div>
              </div>
              
              {isLoadingTrips ? (
                <div style={{ display: 'flex', gap: '16px', overflowX: 'auto' }}>
                  {[1, 2, 3].map(i => (
                    <div key={i} style={{ minWidth: '280px' }}>
                      <SkeletonLoader type="card" />
                    </div>
                  ))}
                </div>
              ) : upcomingTrips.length === 0 ? (
                <EmptyState type="trips" onCreateTrip={() => setShowForm(true)} />
              ) : (
                <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '8px' }} className="scrollbar-hide">
                  {upcomingTrips
                    .filter(trip => trip.name?.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((trip, index) => (
                      <motion.div
                        key={trip._id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        onClick={() => { setEditingTrip(trip); setShowForm(true); }}
                        style={{ 
                          minWidth: '300px', 
                          flex: 1,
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
                            background: 'var(--glass-bg, rgba(255,255,255,0.9))', 
                            backdropFilter: 'blur(10px)',
                            border: 'none', 
                            color: 'var(--danger-color, #ef4444)', 
                            cursor: 'pointer', 
                            borderRadius: '50%', 
                            width: '32px',
                            height: '32px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: 'var(--card-shadow, 0 2px 8px rgba(0,0,0,0.1))'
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
                          background: 'linear-gradient(to top, rgba(0,0,0,0.8), rgba(0,0,0,0))'
                        }}>
                          <h4 style={{ color: 'white', margin: '0 0 4px 0', fontSize: '1.3rem', fontWeight: '600' }}>
                            {trip.name}
                          </h4>
                          <p style={{ color: 'rgba(255,255,255,0.9)', margin: '0 0 8px 0', fontSize: '0.9rem' }}>
                            {trip.locations && trip.locations.length > 0 ? trip.locations[0].name.split(',')[0] : 'No location'}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <span style={{ 
                              padding: '4px 10px', 
                              background: 'var(--primary-color)', 
                              borderRadius: '20px', 
                              color: 'white',
                              fontSize: '0.8rem',
                              fontWeight: '600',
                              backdropFilter: 'blur(10px)'
                            }}>
                              {trip.startDate ? `${calculateDaysAway(trip.startDate)} days to go` : 'Date not set'}
                            </span>
                            <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.85rem' }}>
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
              style={{ padding: '24px', borderRadius: '16px', flex: 1 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'var(--primary-gradient, linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6)))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Navigation color="white" size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-color)' }}>Travel Records</h3>
                  <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    {travelRecords.length} trip{travelRecords.length !== 1 ? 's' : ''} completed or in draft
                  </p>
                </div>
              </div>
              
              {isLoadingTrips ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {[1, 2, 3].map(i => (
                    <SkeletonLoader key={i} type="card" />
                  ))}
                </div>
              ) : travelRecords.length === 0 ? (
                <EmptyState type="records" />
              ) : (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {travelRecords
                    .filter(record => record.name?.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((record, index) => (
                      <motion.li
                        key={record._id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        onClick={() => { setEditingTrip(record); setShowForm(true); }}
                        style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center', 
                          padding: '16px', 
                          backgroundColor: 'var(--card-bg)', 
                          borderRadius: '12px', 
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          border: '1px solid var(--panel-border)'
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
                        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flex: 1 }}>
                          <ImageCarousel locations={record.locations} style={{ width: '80px', height: '80px', borderRadius: '10px', flexShrink: 0 }} />
                          <div style={{ flex: 1 }}>
                            <h4 style={{ fontSize: '1.05rem', margin: '0 0 4px 0', color: 'var(--text-color)', fontWeight: '600' }}>
                              {record.name}
                            </h4>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '0 0 8px 0' }}>
                              {record.locations && record.locations.length > 0 
                                ? record.locations.map(l => l.name.split(',')[0]).join(' → ') 
                                : 'No locations'}
                            </p>
                            {record.startDate && (
                              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Clock size={12} />
                                {new Date(record.startDate).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ 
                            padding: '6px 14px', 
                            backgroundColor: record.status === 'Completed' ? 'var(--success-bg, #dcfce7)' : 'var(--warning-bg, #fef3c7)', 
                            color: record.status === 'Completed' ? 'var(--success-color, #166534)' : 'var(--warning-color, #92400e)', 
                            borderRadius: '20px', 
                            fontSize: '0.8rem', 
                            fontWeight: '600',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            {record.status === 'Completed' ? <Star size={12} /> : <Edit2 size={12} />}
                            {record.status}
                          </span>
                          <motion.button 
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            style={{ 
                              background: 'var(--danger-bg, rgba(239,68,68,0.1))', 
                              border: 'none', 
                              color: 'var(--danger-color, #ef4444)', 
                              cursor: 'pointer',
                              borderRadius: '50%',
                              width: '32px',
                              height: '32px',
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
          </main>
        )}

        {/* Sidebar (Weather & Places) */}
        {!showForm && (
          <aside className="sidebar" style={{ display: 'flex', flexDirection: 'column', gap: '24px', overflow: 'hidden' }}>
            {/* Weather Widget */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="panel" 
              style={{ 
                padding: '24px', 
                borderRadius: '16px',
                background: getWeatherBackground(weather),
                color: 'white',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: 'var(--card-shadow, 0 4px 20px rgba(0,0,0,0.08))'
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
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sun size={20} />
                    <span style={{ fontWeight: '600', fontSize: '0.95rem' }}>Weather</span>
                  </div>
                  {weather && (
                    <span style={{ fontSize: '0.8rem', opacity: 0.9 }}>{weather.location?.split(',')[0]}</span>
                  )}
                </div>
                
                {isLoadingWeather ? (
                  <SkeletonLoader type="weather" />
                ) : errorWeather ? (
                  <p style={{ color: 'rgba(255,255,255,0.9)' }}>{errorWeather}</p>
                ) : weather ? (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
                      <img 
                        src={`http://openweathermap.org/img/wn/${weather.icon}@2x.png`} 
                        alt={weather.description}
                        style={{ width: '80px', height: '80px', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))' }}
                      />
                      <div>
                        <h1 style={{ fontSize: '3rem', margin: 0, lineHeight: 1, fontWeight: '700' }}>
                          {weather.temperature}°
                        </h1>
                        <p style={{ margin: '4px 0 0 0', textTransform: 'capitalize', opacity: 0.95, fontSize: '1rem' }}>
                          {weather.description}
                        </p>
                      </div>
                    </div>
                    
                    <div style={{ 
                      display: 'grid', 
                      gridTemplateColumns: '1fr 1fr', 
                      gap: '8px',
                      background: 'rgba(255,255,255,0.15)',
                      backdropFilter: 'blur(10px)',
                      borderRadius: '12px',
                      padding: '12px'
                    }}>
                      <div>
                        <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.8 }}>Feels like</p>
                        <p style={{ margin: '2px 0 0 0', fontWeight: '600' }}>{weather.feelsLike || weather.temperature}°C</p>
                      </div>
                      <div>
                        <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.8 }}>Humidity</p>
                        <p style={{ margin: '2px 0 0 0', fontWeight: '600' }}>{weather.humidity || '--'}%</p>
                      </div>
                      <div>
                        <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.8 }}>Wind</p>
                        <p style={{ margin: '2px 0 0 0', fontWeight: '600' }}>{weather.windSpeed || '--'} km/h</p>
                      </div>
                      <div>
                        <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.8 }}>Visibility</p>
                        <p style={{ margin: '2px 0 0 0', fontWeight: '600' }}>{weather.visibility || '--'} km</p>
                      </div>
                    </div>
                  </div>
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
                padding: '24px', 
                borderRadius: '16px',
                flex: 1, 
                display: 'flex', 
                flexDirection: 'column', 
                overflow: 'hidden',
                boxShadow: 'var(--card-shadow, 0 4px 20px rgba(0,0,0,0.08))'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MapPin color="var(--primary-color)" size={20} />
                  <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-color)' }}>Explore Nearby</h3>
                </div>
              </div>

              {/* Category Filters */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', overflowX: 'auto' }} className="scrollbar-hide">
                {placeCategories.map(category => (
                  <motion.button
                    key={category}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setPlaceFilter(category)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '20px',
                      border: '1px solid var(--panel-border)',
                      background: placeFilter === category ? 'var(--primary-color)' : 'var(--card-bg)',
                      color: placeFilter === category ? 'white' : 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: '600',
                      textTransform: 'capitalize',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {category}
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
                <p style={{ color: 'var(--danger-color, #ef4444)' }}>{errorPlaces}</p>
              ) : filteredPlaces && filteredPlaces.length > 0 ? (
                <div style={{ flex: 1, overflowY: 'auto', paddingRight: '4px' }} className="scrollbar-hide">
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {filteredPlaces.map((place, idx) => (
                      <motion.li
                        key={place.fsq_id || idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        style={{ 
                          padding: '12px', 
                          background: selectedNearbyPlace?.fsq_id === place.fsq_id ? 'var(--selected-bg, #e2e8f0)' : 'var(--card-bg)', 
                          borderRadius: '12px', 
                          cursor: 'pointer', 
                          display: 'flex', 
                          gap: '12px', 
                          alignItems: 'center',
                          border: '1px solid var(--panel-border)',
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
                          if (!showForm) setShowForm(true);
                        }}
                      >
                        {place.photo ? (
                          <img src={place.photo} alt={place.name} style={{ width: '56px', height: '56px', borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }} />
                        ) : (
                          <div style={{ 
                            width: '56px', 
                            height: '56px', 
                            borderRadius: '10px', 
                            background: 'var(--primary-gradient, linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6)))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            flexShrink: 0
                          }}>
                            <MapPin size={24} />
                          </div>
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <h4 style={{ margin: '0 0 4px 0', fontSize: '0.9rem', color: 'var(--text-color)', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {place.name}
                          </h4>
                          <p style={{ margin: '0 0 4px 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {place.category}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '0.75rem', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                              <Map size={12} />
                              {place.distance}m
                            </span>
                            {place.rating && (
                              <span style={{ fontSize: '0.75rem', color: 'var(--rating-color, #f59e0b)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                                <Star size={12} />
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
                          <ChevronRight size={16} />
                        </motion.button>
                      </motion.li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>
                  No places found in this category
                </p>
              )}
            </motion.div>
          </aside>
        )}
      </div>

      {/* Floating Action Button for Mobile */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setShowForm(true)}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          width: '56px',
          height: '56px',
          borderRadius: '16px',
          background: 'var(--primary-gradient, linear-gradient(135deg, var(--primary-color), var(--secondary-color, #8b5cf6)))',
          border: 'none',
          color: 'white',
          cursor: 'pointer',
          boxShadow: 'var(--fab-shadow, 0 8px 24px rgba(0,0,0,0.2))',
          display: showForm ? 'none' : 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50
        }}
      >
        <Plus size={24} />
      </motion.button>
    </div>
  );
};

export default Dashboard;