import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, CalendarDays, Navigation, LogOut, Sun, Compass, Trash2, Edit2, Gauge } from 'lucide-react';
import TripForm from '../components/TripForm';
import TripCard from '../components/TripCard';
import { useSettings } from '../contexts/SettingsContext';

const ImageCarousel = ({ locations, style }) => {
  const photos = locations?.filter(loc => loc.photo).map(loc => loc.photo) || [];
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (photos.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex(prev => (prev + 1) % photos.length);
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [photos.length]);

  if (photos.length === 0) return null;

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
            transition: 'opacity 1s ease-in-out' 
          }} 
        />
      ))}
    </div>
  );
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { unitSystem, updateUnitSystem } = useSettings();
  const [userLocation, setUserLocation] = useState(null);
  const [weather, setWeather] = useState(null);
  const [places, setPlaces] = useState(null);
  const [errorWeather, setErrorWeather] = useState(null);
  const [errorPlaces, setErrorPlaces] = useState(null);
  const [selectedNearbyPlace, setSelectedNearbyPlace] = useState(null);
  
  // Trip State
  const [trips, setTrips] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/');
      return;
    }
    
    // Get user location with better error handling
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          setUserLocation([lat, lon]);
          console.log('Geolocation:', { lat, lon });
        },
        (error) => {
          console.warn('Geolocation failed:', error.message);
          // Fallback to IP-based geolocation or use a default
          setUserLocation([51.505, -0.09]); // London default
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      setUserLocation([51.505, -0.09]);
    }

    fetchTrips(token);
  }, [navigate]);

  const fetchTrips = async (token) => {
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
    }
  };

  useEffect(() => {
    if (!userLocation) return;
    const [lat, lon] = userLocation;
    
    // Fetch weather for user's current location
    fetch(`http://localhost:5000/api/weather?lat=${lat}&lon=${lon}`)
      .then(res => { if (!res.ok) throw new Error('Network error'); return res.json(); })
      .then(data => { setWeather(data); setErrorWeather(null); })
      .catch(err => { setErrorWeather(err.message); console.error('Weather:', err); });

    // Fetch nearby places for user's current location (same as weather)
    fetch(`http://localhost:5000/api/places?lat=${lat}&lon=${lon}&radius=5000`)
      .then(res => { if (!res.ok) throw new Error('Network error'); return res.json(); })
      .then(data => { setPlaces(data.slice(0, 8)); setErrorPlaces(null); })
      .catch(err => { setErrorPlaces(err.message); console.error('Places:', err); });
  }, [userLocation]);
      .then(data => { if (data.error) throw new Error(data.error); setWeather(data); })
      .catch(err => setErrorWeather(err.message || 'Failed'));

    fetch(`http://localhost:5000/api/places?lat=${lat}&lon=${lon}`)
      .then(res => { if (!res.ok) throw new Error('Network error'); return res.json(); })
      .then(data => { if (data.error) throw new Error(data.error); setPlaces(data); })
      .catch(err => setErrorPlaces(err.message || 'Failed'));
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

  const upcomingTrips = trips.filter(t => t.status === 'Upcoming');
  const travelRecords = trips.filter(t => t.status !== 'Upcoming');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: 'var(--bg-color)' }}>
      {/* Top Navigation */}
      <header className="panel" style={{ margin: '20px', padding: '15px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Compass size={28} color="var(--primary-color)" />
          <h2 style={{ margin: 0, fontSize: '1.5rem' }}>TripLog</h2>
        </div>
        
        <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
          <button className={showForm ? "btn-outline" : "btn"} onClick={() => { setShowForm(false); setEditingTrip(null); }}>
            <CalendarDays size={18} /> Dashboard
          </button>
          <button className={!showForm ? "btn-outline" : "btn"} onClick={() => { setShowForm(true); setEditingTrip(null); }}>
            <MapPin size={18} /> Create New Trip
          </button>
          
          {/* Unit Toggle */}
          <div style={{ display: 'flex', border: '1px solid var(--panel-border)', borderRadius: '6px', overflow: 'hidden', marginLeft: '10px' }}>
            <button
              onClick={() => updateUnitSystem('metric')}
              style={{
                padding: '8px 12px',
                border: 'none',
                backgroundColor: unitSystem === 'metric' ? 'var(--primary-color)' : 'white',
                color: unitSystem === 'metric' ? 'white' : 'var(--text-color)',
                cursor: 'pointer',
                fontWeight: unitSystem === 'metric' ? '600' : '400',
                fontSize: '0.85rem'
              }}
            >
              km
            </button>
            <button
              onClick={() => updateUnitSystem('imperial')}
              style={{
                padding: '8px 12px',
                border: 'none',
                backgroundColor: unitSystem === 'imperial' ? 'var(--primary-color)' : 'white',
                color: unitSystem === 'imperial' ? 'white' : 'var(--text-color)',
                cursor: 'pointer',
                fontWeight: unitSystem === 'imperial' ? '600' : '400',
                fontSize: '0.85rem'
              }}
            >
              mi
            </button>
          </div>
          
          <button className="btn-outline" onClick={() => { localStorage.removeItem('token'); navigate('/'); }} style={{ borderColor: '#ef4444', color: '#ef4444' }}>
            <LogOut size={18} /> Logout
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div style={{ display: 'flex', gap: '20px', flex: 1, overflow: 'hidden', padding: '0 20px 20px 20px' }}>
        
        {showForm ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px', overflow: 'hidden' }}>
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
          <main style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: '20px', overflowY: 'auto', paddingRight: '5px' }}>
            {/* Upcoming Trips Summary */}
            <div className="panel" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                <CalendarDays color="var(--primary-color)" />
                <h3 style={{ margin: 0 }}>Upcoming Trips</h3>
              </div>
              {upcomingTrips.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No upcoming trips. Time to plan one!</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '15px' }}>
                  {upcomingTrips.map(trip => (
                    <TripCard 
                      key={trip._id} 
                      trip={trip} 
                      onEdit={(t) => { setEditingTrip(t); setShowForm(true); }}
                      onDelete={handleDeleteTrip}
                      userLocation={userLocation}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Travel Records */}
            <div className="panel" style={{ padding: '20px', flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                <Navigation color="var(--primary-color)" />
                <h3 style={{ margin: 0 }}>Travel Records & Drafts</h3>
              </div>
              {travelRecords.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No records yet.</p>
              ) : (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {travelRecords.map(record => (
                    <li 
                      key={record._id} 
                      onClick={() => { setEditingTrip(record); setShowForm(true); }}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--panel-border)', cursor: 'pointer' }}
                    >
                      <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                        <ImageCarousel locations={record.locations} style={{ width: '80px', height: '80px', borderRadius: '8px', flexShrink: 0 }} />
                        <div>
                          <h4 style={{ fontSize: '1.1rem', marginBottom: '4px', color: 'var(--text-color)' }}>{record.name}</h4>
                          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
                            {record.locations && record.locations.length > 0 ? record.locations.map(l => l.name.split(',')[0]).join(' - ') : 'No locations'}
                          </p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <span style={{ padding: '4px 10px', backgroundColor: record.status === 'Completed' ? '#dcfce7' : '#f1f5f9', color: record.status === 'Completed' ? '#166534' : '#64748b', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                          {record.status}
                        </span>
                        <button style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }} onClick={(e) => handleDeleteTrip(record._id, e)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </main>
        )}

        {/* Sidebar (Weather & Places) */}
        {!showForm && (
          <aside style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px', overflow: 'hidden' }}>
          <div className="panel" style={{ padding: '20px', flex: '0 0 auto', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <Sun color="var(--primary-color)" />
              <h3 style={{ margin: 0 }}>Local Weather</h3>
            </div>
            {errorWeather ? (
              <p style={{ color: '#ef4444' }}>{errorWeather}</p>
            ) : weather ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <img src={`http://openweathermap.org/img/wn/${weather.icon}@2x.png`} alt={weather.description} style={{ width: '60px', height: '60px', background: '#f8fafc', borderRadius: '50%' }} />
                <div>
                  <h2 style={{ fontSize: '2rem', margin: 0, lineHeight: 1.2 }}>{weather.temperature}°C</h2>
                  <p style={{ margin: 0, textTransform: 'capitalize', color: 'var(--text-muted)' }}>{weather.description}</p>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{weather.location}</p>
                </div>
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)' }}>Loading weather...</p>
            )}
          </div>

          <div className="panel" style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <MapPin color="var(--primary-color)" />
              <h3 style={{ margin: 0 }}>Explore Nearby</h3>
            </div>
            {errorPlaces ? (
              <p style={{ color: '#ef4444' }}>{errorPlaces}</p>
            ) : places ? (
              <div style={{ flex: 1, overflowY: 'auto', paddingRight: '5px' }}>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {places.map((place, idx) => (
                    <li 
                      key={place.fsq_id || idx} 
                      style={{ padding: '12px', background: selectedNearbyPlace?.fsq_id === place.fsq_id ? '#e2e8f0' : '#f8fafc', borderRadius: '12px', borderLeft: '4px solid var(--primary-color)', transition: 'transform 0.2s', cursor: 'pointer', display: 'flex', gap: '10px', alignItems: 'center' }} 
                      onMouseEnter={e => e.currentTarget.style.transform = 'translateX(5px)'} 
                      onMouseLeave={e => e.currentTarget.style.transform = 'translateX(0)'}
                      onClick={() => {
                        setSelectedNearbyPlace(place);
                        if (!showForm) setShowForm(true);
                      }}
                    >
                      {place.photo && (
                        <img src={place.photo} alt={place.name} style={{ width: '50px', height: '50px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }} />
                      )}
                      <div>
                        <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', color: 'var(--text-color)' }}>{place.name}</h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{place.category} • {place.distance}m away</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)' }}>Loading places...</p>
            )}
          </div>
          </aside>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
