import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Search, Plus, Trash2, Hotel, Save, X } from 'lucide-react';

const RecenterMap = ({ location }) => {
  const map = useMap();
  useEffect(() => {
    if (location) {
      map.flyTo(location, 13);
    }
  }, [location, map]);
  return null;
};

const TripForm = ({ trip, onSave, onCancel, initialLocation }) => {
  const [name, setName] = useState(trip?.name || '');
  const [locations, setLocations] = useState(trip?.locations || []);
  const [startDate, setStartDate] = useState(trip?.startDate ? new Date(trip.startDate).toISOString().split('T')[0] : '');
  const [endDate, setEndDate] = useState(trip?.endDate ? new Date(trip.endDate).toISOString().split('T')[0] : '');
  const [accommodations, setAccommodations] = useState(trip?.accommodations || []);
  const [notes, setNotes] = useState(trip?.notes || '');
  const [itinerary, setItinerary] = useState(trip?.itinerary || []);
  const [status, setStatus] = useState(trip?.status || 'Upcoming');
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [mapCenter, setMapCenter] = useState(initialLocation || [51.505, -0.09]);
  
  // Hotels state
  const [hotelResults, setHotelResults] = useState([]);
  const [searchingHotels, setSearchingHotels] = useState(false);

  // Calculate itinerary days when dates change
  useEffect(() => {
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = Math.abs(end - start);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      
      if (diffDays > 0) {
        const newItinerary = [];
        for (let i = 1; i <= diffDays; i++) {
          const date = new Date(start);
          date.setDate(start.getDate() + i - 1);
          
          const existingDay = itinerary.find(day => day.day === i);
          newItinerary.push({
            day: i,
            date: date,
            description: existingDay ? existingDay.description : ''
          });
        }
        setItinerary(newItinerary);
      }
    }
  }, [startDate, endDate]);

  const handleLocationSearch = async () => {
    if (!searchQuery) return;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchQuery)}&format=json&limit=5`);
      const data = await res.json();
      setSearchResults(data);
    } catch (err) {
      console.error("OSM Search Error", err);
    }
  };

  const addLocation = (loc) => {
    const newLoc = { name: loc.display_name, lat: parseFloat(loc.lat), lon: parseFloat(loc.lon) };
    setLocations([...locations, newLoc]);
    setMapCenter([newLoc.lat, newLoc.lon]);
    setSearchResults([]);
    setSearchQuery('');
  };

  const removeLocation = (index) => {
    const newLocs = [...locations];
    newLocs.splice(index, 1);
    setLocations(newLocs);
  };

  const handleHotelSearch = async () => {
    if (locations.length === 0) return alert("Please add at least one location first to find hotels nearby.");
    setSearchingHotels(true);
    const primaryLoc = locations[0]; // search near first location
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
    setAccommodations([...accommodations, { name: hotel.name, address: hotel.address, fsq_id: hotel.fsq_id }]);
    setHotelResults([]);
  };

  const removeHotel = (index) => {
    const newAcc = [...accommodations];
    newAcc.splice(index, 1);
    setAccommodations(newAcc);
  };

  const handleSave = () => {
    const tripData = {
      name, locations, startDate, endDate, accommodations, notes, itinerary, status
    };
    onSave(tripData);
  };

  return (
    <div style={{ display: 'flex', gap: '20px', height: '100%', overflow: 'hidden' }}>
      {/* Form Area */}
      <div className="panel" style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>{trip ? 'Edit Trip' : 'Create New Trip'}</h2>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn-outline" onClick={onCancel}><X size={18} /> Cancel</button>
            <button className="btn" onClick={handleSave}><Save size={18} /> Save</button>
          </div>
        </div>

        {/* Basic Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontWeight: 'bold' }}>Trip Name</label>
          <input className="input-field" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Summer in Paris" />
        </div>

        <div style={{ display: 'flex', gap: '20px' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <label style={{ fontWeight: 'bold' }}>Start Date</label>
            <input type="date" className="input-field" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <label style={{ fontWeight: 'bold' }}>End Date</label>
            <input type="date" className="input-field" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontWeight: 'bold' }}>Status</label>
          <select className="input-field" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="Upcoming">Upcoming</option>
            <option value="Completed">Completed</option>
            <option value="Draft">Draft</option>
          </select>
        </div>

        {/* Locations */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontWeight: 'bold' }}>Locations to Visit</label>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input className="input-field" style={{ flex: 1 }} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search city or place..." onKeyDown={e => e.key === 'Enter' && handleLocationSearch()} />
            <button className="btn" onClick={handleLocationSearch}><Search size={18} /></button>
          </div>
          {searchResults.length > 0 && (
            <div style={{ border: '1px solid var(--panel-border)', borderRadius: '8px', overflow: 'hidden' }}>
              {searchResults.map((res, i) => (
                <div key={i} style={{ padding: '10px', borderBottom: '1px solid var(--panel-border)', cursor: 'pointer', backgroundColor: 'var(--bg-color)' }} onClick={() => addLocation(res)}>
                  {res.display_name}
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {locations.map((loc, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', backgroundColor: '#f8fafc', borderRadius: '8px', alignItems: 'center' }}>
                <span style={{ fontSize: '0.9rem' }}>{loc.name}</span>
                <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }} onClick={() => removeLocation(i)}><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        </div>

        {/* Accommodations */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label style={{ fontWeight: 'bold' }}>Accommodations</label>
            <button className="btn-outline" onClick={handleHotelSearch} disabled={searchingHotels}>
              <Hotel size={16} /> {searchingHotels ? 'Searching...' : 'Find Nearby Hotels'}
            </button>
          </div>
          {hotelResults.length > 0 && (
            <div style={{ border: '1px solid var(--panel-border)', borderRadius: '8px', overflow: 'hidden' }}>
              {hotelResults.map((res, i) => (
                <div key={i} style={{ padding: '10px', borderBottom: '1px solid var(--panel-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--bg-color)' }}>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>{res.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{res.address}</div>
                  </div>
                  <button className="btn" onClick={() => addLocation({ display_name: res.name, lat: res.lat, lon: res.lon }) /* Foursquare doesn't give lat lon directly in places route currently without mod, let's just add to accommodation */}>
                    <Plus size={16} onClick={(e) => { e.stopPropagation(); addHotel(res); }} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {accommodations.map((acc, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', backgroundColor: '#f8fafc', borderRadius: '8px', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{acc.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{acc.address}</div>
                </div>
                <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }} onClick={() => removeHotel(i)}><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        </div>

        {/* Itinerary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontWeight: 'bold' }}>Itinerary</label>
          {itinerary.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Set Start and End dates to generate itinerary.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              {itinerary.map((day, i) => (
                <div key={i} style={{ padding: '15px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid var(--panel-border)' }}>
                  <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>Day {day.day} - {new Date(day.date).toLocaleDateString()}</div>
                  <textarea 
                    className="input-field" 
                    style={{ width: '100%', minHeight: '80px', resize: 'vertical' }}
                    placeholder="Plan for the day..."
                    value={day.description}
                    onChange={(e) => {
                      const newItinerary = [...itinerary];
                      newItinerary[i].description = e.target.value;
                      setItinerary(newItinerary);
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontWeight: 'bold' }}>Notes</label>
          <textarea 
            className="input-field" 
            style={{ width: '100%', minHeight: '100px', resize: 'vertical' }}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Any other notes..."
          />
        </div>

      </div>

      {/* Map Area */}
      <div className="panel" style={{ flex: 1, padding: '20px', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <MapPin color="var(--primary-color)" />
          <h3 style={{ margin: 0 }}>Map Preview</h3>
        </div>
        <div style={{ flex: 1, borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--panel-border)' }}>
          <MapContainer center={mapCenter} zoom={13} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; OpenStreetMap'
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            />
            <RecenterMap location={mapCenter} />
            {locations.map((loc, i) => (
              <Marker key={i} position={[loc.lat, loc.lon]}>
                <Popup>{loc.name}</Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>
    </div>
  );
};

export default TripForm;
