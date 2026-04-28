import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Map, MapPin, CalendarDays, Navigation, LogOut, Sun, Compass } from 'lucide-react';

const upcomingTrips = [
  { id: 1, destination: 'Paris, France', date: '2026-05-15', daysAway: 18 },
  { id: 2, destination: 'Kyoto, Japan', date: '2026-08-10', daysAway: 105 }
];

const travelRecords = [
  { id: 101, destination: 'London, UK', duration: '5 days', status: 'Completed', rating: 4.5 },
  { id: 102, destination: 'New York, USA', duration: '7 days', status: 'Completed', rating: 5.0 },
  { id: 103, destination: 'Bali, Indonesia', duration: '14 days', status: 'Draft', rating: null }
];

// Component to recenter map when location changes
const RecenterMap = ({ location }) => {
  const map = useMap();
  useEffect(() => {
    if (location) {
      map.flyTo(location, 13);
    }
  }, [location, map]);
  return null;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [userLocation, setUserLocation] = useState([51.505, -0.09]);
  const [weather, setWeather] = useState(null);
  const [places, setPlaces] = useState(null);
  const [errorWeather, setErrorWeather] = useState(null);
  const [errorPlaces, setErrorPlaces] = useState(null);
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) navigate('/');
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.warn('Geolocation failed or denied:', error.message);
        }
      );
    }
  }, [navigate]);

  useEffect(() => {
    if (!userLocation) return;
    const [lat, lon] = userLocation;
    
    fetch(`http://localhost:5000/api/weather?lat=${lat}&lon=${lon}`)
      .then(res => { if (!res.ok) throw new Error('Network error'); return res.json(); })
      .then(data => { if (data.error) throw new Error(data.error); setWeather(data); })
      .catch(err => setErrorWeather(err.message || 'Failed'));

    fetch(`http://localhost:5000/api/places?lat=${lat}&lon=${lon}`)
      .then(res => { if (!res.ok) throw new Error('Network error'); return res.json(); })
      .then(data => { if (data.error) throw new Error(data.error); setPlaces(data); })
      .catch(err => setErrorPlaces(err.message || 'Failed'));
  }, [userLocation]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: 'var(--bg-color)' }}>
      {/* Top Navigation */}
      <header className="panel" style={{ margin: '20px', padding: '15px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Compass size={28} color="var(--primary-color)" />
          <h2 style={{ margin: 0, fontSize: '1.5rem' }}>TripLog</h2>
        </div>
        
        <div style={{ display: 'flex', gap: '15px' }}>
          <button className={showMap ? "btn-outline" : "btn"} onClick={() => setShowMap(false)}>
            <CalendarDays size={18} /> Dashboard
          </button>
          <button className={!showMap ? "btn-outline" : "btn"} onClick={() => setShowMap(true)}>
            <Map size={18} /> Create New Trip
          </button>
          <button className="btn-outline" onClick={() => { localStorage.removeItem('token'); navigate('/'); }} style={{ borderColor: '#ef4444', color: '#ef4444' }}>
            <LogOut size={18} /> Logout
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div style={{ display: 'flex', gap: '20px', flex: 1, overflow: 'hidden', padding: '0 20px 20px 20px' }}>
        
        {showMap ? (
          /* MAP VIEW */
          <main className="panel" style={{ flex: 2, padding: '20px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <MapPin color="var(--primary-color)" />
              <h3 style={{ margin: 0 }}>Select Destination</h3>
            </div>
            <div style={{ flex: 1, borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--panel-border)' }}>
              <MapContainer center={userLocation} zoom={13} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                  url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                />
                <RecenterMap location={userLocation} />
                <Marker position={userLocation}>
                  <Popup>You are here!</Popup>
                </Marker>
              </MapContainer>
            </div>
          </main>
        ) : (
          /* DASHBOARD VIEW */
          <main style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: '20px', overflowY: 'auto', paddingRight: '5px' }}>
            {/* Upcoming Trips Summary */}
            <div className="panel" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                <CalendarDays color="var(--primary-color)" />
                <h3 style={{ margin: 0 }}>Upcoming Trips</h3>
              </div>
              <div style={{ display: 'flex', gap: '15px' }}>
                {upcomingTrips.map(trip => (
                  <div key={trip.id} style={{ flex: 1, padding: '15px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--panel-border)' }}>
                    <h4 style={{ fontSize: '1.2rem', marginBottom: '5px', color: 'var(--text-color)' }}>{trip.destination}</h4>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '10px' }}>{new Date(trip.date).toLocaleDateString()}</p>
                    <span style={{ display: 'inline-block', padding: '4px 10px', backgroundColor: 'var(--bg-color)', color: 'var(--primary-color)', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                      In {trip.daysAway} days
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Travel Records */}
            <div className="panel" style={{ padding: '20px', flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                <Navigation color="var(--primary-color)" />
                <h3 style={{ margin: 0 }}>Travel Records</h3>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {travelRecords.map(record => (
                  <li key={record.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--panel-border)' }}>
                    <div>
                      <h4 style={{ fontSize: '1.1rem', marginBottom: '4px', color: 'var(--text-color)' }}>{record.destination}</h4>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>{record.duration}</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                      {record.rating && <span style={{ fontWeight: '600', color: '#eab308' }}>★ {record.rating}</span>}
                      <span style={{ padding: '4px 10px', backgroundColor: record.status === 'Completed' ? '#dcfce7' : '#f1f5f9', color: record.status === 'Completed' ? '#166534' : '#64748b', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                        {record.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </main>
        )}

        {/* Sidebar (Weather & Places) */}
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
                    <li key={place.fsq_id || idx} style={{ padding: '12px', background: '#f8fafc', borderRadius: '12px', borderLeft: '4px solid var(--primary-color)', transition: 'transform 0.2s', cursor: 'pointer' }} onMouseEnter={e => e.currentTarget.style.transform = 'translateX(5px)'} onMouseLeave={e => e.currentTarget.style.transform = 'translateX(0)'}>
                      <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', color: 'var(--text-color)' }}>{place.name}</h4>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{place.category} • {place.distance}m away</p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)' }}>Loading places...</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default Dashboard;
