import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, CircleMarker, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Search, Plus, Trash2, Hotel, Save, X, Compass, ExternalLink, Star, Clock, Phone, DollarSign, Info } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';

const RecenterMap = ({ location }) => {
  const map = useMap();
  useEffect(() => {
    if (location) {
      map.flyTo(location, 13);
    }
  }, [location, map]);
  return null;
};

const TripForm = ({ trip, onSave, onCancel, initialLocation, explorePlaces, selectedNearbyPlace, setSelectedNearbyPlace }) => {
  const { formatDistance } = useSettings();
  const [name, setName] = useState(trip?.name || '');
  const [locations, setLocations] = useState(trip?.locations || []);
  const [startDate, setStartDate] = useState(trip?.startDate ? new Date(trip.startDate).toISOString().split('T')[0] : '');
  const [endDate, setEndDate] = useState(trip?.endDate ? new Date(trip.endDate).toISOString().split('T')[0] : '');
  const [accommodations, setAccommodations] = useState(trip?.accommodations || []);
  const [notes, setNotes] = useState(trip?.notes || '');
  const [checklist, setChecklist] = useState(trip?.checklist || []);
  const [itinerary, setItinerary] = useState(trip?.itinerary || []);
  const [status, setStatus] = useState(trip?.status || 'Upcoming');

  // Autosave state
  const [draftId, setDraftId] = useState(trip?._id || trip?._id || null);
  const [isSaving, setIsSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const autosaveTimerRef = useRef(null);
  const saveLockRef = useRef(false);

  // Mark form dirty when key fields change
  useEffect(() => {
    setDirty(true);
  }, [name, locations, startDate, endDate, accommodations, notes, checklist, itinerary, status]);

  // Autosave (debounced) - save 30s after last change
  useEffect(() => {
    if (!dirty) return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      (async () => {
        if (saveLockRef.current) return;
        saveLockRef.current = true;
        setIsSaving(true);
        const token = localStorage.getItem('token');
        if (!token) { setIsSaving(false); saveLockRef.current = false; return; }
        const tripData = { name, locations, startDate, endDate, accommodations, notes, checklist, itinerary, status };
        try {
          if (!draftId) {
            const res = await fetch('http://localhost:5000/api/trips', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ ...tripData, status: 'Draft' })
            });
            if (res.ok) {
              const data = await res.json();
              setDraftId(data._id || data.id || data._id);
            }
          } else {
            await fetch(`http://localhost:5000/api/trips/${draftId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify(tripData)
            });
          }
          setDirty(false);
        } catch (err) {
          console.error('Autosave error', err);
        } finally {
          setIsSaving(false);
          saveLockRef.current = false;
        }
      })();
    }, 30000);

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [dirty]);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [mapCenter, setMapCenter] = useState(initialLocation || [51.505, -0.09]);
  const searchTimerRef = useRef(null);
  const itinTimerRefs = useRef({});
  
  // Explore state
  const [localExplorePlaces, setLocalExplorePlaces] = useState(explorePlaces || []);
  const [showExplorePlaces, setShowExplorePlaces] = useState(true);
  const [exploreRange, setExploreRange] = useState('5000');
  const [exploreOffset, setExploreOffset] = useState(0);
  const [exploreLoading, setExploreLoading] = useState(false);
  const [exploreHasMore, setExploreHasMore] = useState(true);

  // Itinerary place search state
  const [itinSearchQuery, setItinSearchQuery] = useState({});
  const [itinSearchResults, setItinSearchResults] = useState({});
  const [itinSearchLoading, setItinSearchLoading] = useState({});
  
  // Hotels state
  const [hotelResults, setHotelResults] = useState([]);
  const [searchingHotels, setSearchingHotels] = useState(false);

  // Detail modal state
  const [detailModal, setDetailModal] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Favorites state
  const [favorites, setFavorites] = useState(trip?.favorites || []);
  const [showPackingTemplates, setShowPackingTemplates] = useState(false);
  const [packingTemplates, setPackingTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [distanceData, setDistanceData] = useState({});
  const [calculatingDistance, setCalculatingDistance] = useState(null);
  const [routeGeometries, setRouteGeometries] = useState({}); // Store polyline geometries
  const [routeSummary, setRouteSummary] = useState(null);

  const openDetailModal = async (place) => {
    setDetailLoading(true);
    setDetailModal({ name: place.name, loading: true });
    try {
      // Strictly use Wikipedia for all place details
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

  useEffect(() => {
    if (selectedNearbyPlace && selectedNearbyPlace.lat && selectedNearbyPlace.lon) {
      setMapCenter([selectedNearbyPlace.lat, selectedNearbyPlace.lon]);
    }
  }, [selectedNearbyPlace]);

  // Fetch explore places when locations or range change
  const fetchExplorePlaces = (offset = 0, append = false) => {
    if (locations.length === 0) return;
    const lastLoc = locations[locations.length - 1];
    if (!lastLoc.lat || !lastLoc.lon) return;
    setExploreLoading(true);
    fetch(`http://localhost:5000/api/places?lat=${lastLoc.lat}&lon=${lastLoc.lon}&radius=${exploreRange}&offset=${offset}`)
      .then(res => res.json())
      .then(data => {
        if (!data.error) {
          if (append) {
            setLocalExplorePlaces(prev => [...prev, ...data]);
          } else {
            setLocalExplorePlaces(data);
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
  }, [locations, exploreRange]);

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
            description: existingDay ? existingDay.description : '',
            places: existingDay ? existingDay.places || [] : []
          });
        }
        setItinerary(newItinerary);
      }
    }
  }, [startDate, endDate]);

  // Load packing templates on mount
  useEffect(() => {
    fetch('http://localhost:5000/api/packing-templates')
      .then(res => res.json())
      .then(data => setPackingTemplates(data))
      .catch(err => console.error('Failed to load packing templates', err));
  }, []);

  // Calculate distance between consecutive locations
  const calculateDistance = async (fromLoc, toLoc, index) => {
    try {
      const res = await fetch(`http://localhost:5000/api/trips/distance/calculate?fromLat=${fromLoc.lat}&fromLon=${fromLoc.lon}&toLat=${toLoc.lat}&toLon=${toLoc.lon}`);
      if (!res.ok) {
        console.error('Distance API error:', res.status, res.statusText);
        return null;
      }
      const data = await res.json();
      
      // data is { distance: { km, miles, meters, estimatedDrivingTime, geometry } }
      const distObj = data.distance;
      
      // Store route geometry for polyline rendering
      if (distObj?.geometry && Array.isArray(distObj.geometry) && distObj.geometry.length > 0) {
        setRouteGeometries(prev => ({
          ...prev,
          [`route-${index}-${index+1}`]: distObj.geometry
        }));
      }
      
      // Return the distance object with all fields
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

  // Debounced auto-search for Locations to Visit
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
  };

  // Itinerary place search (also Nominatim)
  const handleItinPlaceSearch = async (dayIdx, query) => {
    const q = query || itinSearchQuery[dayIdx];
    if (!q || q.length < 2) { setItinSearchResults(prev => ({ ...prev, [dayIdx]: [] })); return; }
    setItinSearchLoading(prev => ({ ...prev, [dayIdx]: true }));
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=5&addressdetails=1`);
      const data = await res.json();
      setItinSearchResults(prev => ({ ...prev, [dayIdx]: data }));
    } catch (err) {
      console.error("Itin Search Error", err);
    } finally {
      setItinSearchLoading(prev => ({ ...prev, [dayIdx]: false }));
    }
  };

  // Helper: update itin search query with debounce
  const updateItinSearch = (dayIdx, value) => {
    setItinSearchQuery(prev => ({ ...prev, [dayIdx]: value }));
    if (itinTimerRefs.current[dayIdx]) clearTimeout(itinTimerRefs.current[dayIdx]);
    if (!value || value.length < 2) { setItinSearchResults(prev => ({ ...prev, [dayIdx]: [] })); return; }
    itinTimerRefs.current[dayIdx] = setTimeout(() => handleItinPlaceSearch(dayIdx, value), 400);
  };

  const addItinPlace = (dayIdx, loc) => {
    const newItin = [...itinerary];
    if (!newItin[dayIdx].places) newItin[dayIdx].places = [];
    newItin[dayIdx].places.push({ name: loc.display_name, lat: parseFloat(loc.lat), lon: parseFloat(loc.lon) });
    setItinerary(newItin);
    setItinSearchResults(prev => ({ ...prev, [dayIdx]: [] }));
    setItinSearchQuery(prev => ({ ...prev, [dayIdx]: '' }));
  };

  const removeLocation = (index) => {
    const newLocs = [...locations];
    newLocs.splice(index, 1);
    setLocations(newLocs);
  };

  const addLocationToFavorites = (loc) => {
    if (!draftId) return alert('Please create a trip first before saving favorites');
    const favorite = { 
      placeId: `${loc.lat}-${loc.lon}`, 
      name: loc.name, 
      lat: loc.lat, 
      lon: loc.lon,
      category: 'saved_location'
    };
    if (!favorites.find(f => f.placeId === favorite.placeId)) {
      setFavorites([...favorites, favorite]);
    }
  };

  const removeFavorite = (placeId) => {
    setFavorites(favorites.filter(f => f.placeId !== placeId));
  };

  const applyPackingTemplate = async (templateId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/packing-templates/${templateId}`);
      const data = await res.json();
      const newChecklist = data.categories.flatMap(cat => 
        cat.items.map(item => ({ name: item, checked: false, category: cat.category }))
      );
      setChecklist(newChecklist);
      setSelectedTemplate(templateId);
      setShowPackingTemplates(false);
    } catch (err) {
      console.error('Failed to load template items', err);
    }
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
    setAccommodations([...accommodations, { name: hotel.name, address: hotel.address, fsq_id: hotel.fsq_id, lat: hotel.lat, lon: hotel.lon }]);
    setHotelResults([]);
  };

  const removeHotel = (index) => {
    const newAcc = [...accommodations];
    newAcc.splice(index, 1);
    setAccommodations(newAcc);
  };

  const handleSave = () => {
    if (!name || !startDate || !endDate) {
      alert("Please fill in the Trip Name, Start Date, and End Date before saving.");
      return;
    }
    const tripData = {
      name, locations, startDate, endDate, accommodations, notes, checklist, itinerary, status, favorites
    };
    onSave(tripData);
  };

  return (
    <div style={{ display: 'flex', gap: '20px', height: '100%', overflow: 'hidden' }}>
      {/* Form Area */}
      <div className="panel" style={{ width: '420px', flexShrink: 0, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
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
            <input type="date" className="input-field" value={endDate} onChange={e => setEndDate(e.target.value)} min={startDate} disabled={!startDate} />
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
          <div style={{ position: 'relative' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input className="input-field" style={{ flex: 1 }} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search city or place..." onKeyDown={e => e.key === 'Enter' && handleLocationSearch()} />
              {searchLoading && <span style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Loading...</span>}
            </div>
            {(searchResults.length > 0 || searchLoading) && (
              <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 999, border: '1px solid var(--panel-border)', borderRadius: '0 0 12px 12px', overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.15)', maxHeight: '280px', overflowY: 'auto', backgroundColor: 'white' }}>
                {searchLoading && searchResults.length === 0 && (
                  <div style={{ padding: '14px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Searching...</div>
                )}
                {searchResults.map((res, i) => (
                  <div key={i} style={{ padding: '12px 14px', borderBottom: '1px solid #f1f5f9', cursor: 'pointer', display: 'flex', flexDirection: 'column', transition: 'background 0.15s' }} onMouseDown={() => addLocation(res)} onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'} onMouseLeave={e => e.currentTarget.style.backgroundColor = 'white'}>
                    <span style={{ fontWeight: '600', fontSize: '0.95rem' }}>{res.display_name?.split(',')[0]}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>{res.display_name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {locations.map((loc, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', backgroundColor: '#f8fafc', borderRadius: '8px', alignItems: 'center' }}>
                <span style={{ fontSize: '0.9rem', cursor: 'pointer', flex: 1 }} onClick={() => openDetailModal(loc)}>{loc.name}</span>
                <div style={{ display: 'flex', gap: '5px' }}>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary-color)' }} onClick={() => openDetailModal(loc)}><Info size={16} /></button>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }} onClick={() => removeLocation(i)}><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Distance Calculator */}
        {locations.length > 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px', backgroundColor: '#f0f9ff', borderRadius: '8px', borderLeft: '4px solid var(--primary-color)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--primary-color)' }}>
              <Compass size={16} /> Route Distance
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {locations.map((loc, i) => i < locations.length - 1 ? (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <span>{loc.name.split(',')[0]}</span>
                  <span style={{ color: '#cbd5e1' }}>→</span>
                  <span>{locations[i + 1].name.split(',')[0]}</span>
                  <span style={{ marginLeft: 'auto', fontWeight: '600', color: 'var(--primary-color)' }}>
                    {distanceData[`${i}-${i+1}`] ? formatDistance(distanceData[`${i}-${i+1}`].km) : '--'}
                  </span>
                </div>
              ) : null)}
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button 
                className="btn-outline" 
                style={{ fontSize: '0.85rem', padding: '6px 10px' }}
                onClick={async () => {
                  for (let i = 0; i < locations.length - 1; i++) {
                    setCalculatingDistance(`${i}-${i+1}`);
                    const dist = await calculateDistance(locations[i], locations[i + 1], i);
                    if (dist) setDistanceData(prev => ({ ...prev, [`${i}-${i+1}`]: dist }));
                  }
                  setCalculatingDistance(null);
                }}
                disabled={calculatingDistance}
              >
                {calculatingDistance ? 'Calculating...' : 'Calculate All Distances'}
              </button>

              <button
                className="btn"
                style={{ fontSize: '0.85rem', padding: '6px 10px' }}
                onClick={async () => {
                  // Show full routed path on map. Prefer backend if draftId exists
                  if (locations.length < 2) return alert('Add at least two locations to build a route');

                  if (draftId) {
                    const token = localStorage.getItem('token');
                    try {
                      const res = await fetch(`http://localhost:5000/api/trips/${draftId}/route`, { headers: { Authorization: `Bearer ${token}` } });
                      const data = await res.json();
                      if (data.segments) {
                        const geoms = {};
                        data.segments.forEach((seg, idx) => { geoms[`route-${idx}-${idx+1}`] = seg.geometry; });
                        setRouteGeometries(geoms);
                        setRouteSummary(data.totals);
                      }
                    } catch (err) {
                      console.error('Failed to fetch full route', err);
                      alert('Unable to load routed path from server');
                    }
                  } else {
                    // No draftId yet – compute locally by aggregating per-leg OSRM calls
                    let geoms = {};
                    let totalMeters = 0;
                    let totalSeconds = 0;
                    for (let i = 0; i < locations.length - 1; i++) {
                      const dist = await calculateDistance(locations[i], locations[i + 1], i);
                      if (dist) {
                        totalMeters += parseFloat(dist.meters || dist.distanceMeters || 0);
                        totalSeconds += parseFloat(dist.durationSeconds || 0);
                        geoms[`route-${i}-${i+1}`] = dist.geometry || dist;
                        setDistanceData(prev => ({ ...prev, [`${i}-${i+1}`]: dist }));
                      }
                    }
                    setRouteGeometries(geoms);
                    const km = (totalMeters / 1000).toFixed(2);
                    const hours = Math.floor(totalSeconds / 3600);
                    const minutes = Math.round((totalSeconds % 3600) / 60);
                    setRouteSummary({ meters: totalMeters, km, human: `${hours}h ${minutes}m` });
                  }
                }}
              >
                Show Route on Map
              </button>

              {routeSummary && (
                <div style={{ marginLeft: 'auto', fontSize: '0.9rem', fontWeight: '600', color: 'var(--primary-color)' }}>
                  Total: {formatDistance(routeSummary.km)} • {routeSummary.human}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Favorites */}
        {favorites.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold', fontSize: '0.9rem' }}>
              <Star size={16} style={{ color: '#fbbf24' }} /> Saved Favorites ({favorites.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {favorites.map((fav, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px', backgroundColor: '#fef3c7', borderRadius: '6px', fontSize: '0.85rem' }}>
                  <span>{fav.name}</span>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#d97706' }} onClick={() => removeFavorite(fav.placeId)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Packing List Templates */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button 
            className="btn-outline"
            style={{ fontSize: '0.9rem' }}
            onClick={() => setShowPackingTemplates(!showPackingTemplates)}
          >
            Select Packing Template
          </button>
          {showPackingTemplates && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {packingTemplates.map((tmpl, i) => (
                <button
                  key={i}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: `2px solid ${selectedTemplate === tmpl.id ? 'var(--primary-color)' : '#cbd5e1'}`,
                    backgroundColor: selectedTemplate === tmpl.id ? '#f0f9ff' : 'white',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    fontWeight: selectedTemplate === tmpl.id ? '600' : '400',
                    color: selectedTemplate === tmpl.id ? 'var(--primary-color)' : 'var(--text-color)'
                  }}
                  onClick={() => applyPackingTemplate(tmpl.id)}
                >
                  {tmpl.name} ({tmpl.itemCount})
                </button>
              ))}
            </div>
          )}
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
                <details key={i} open={i === 0} style={{ padding: '15px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid var(--panel-border)' }}>
                  <summary style={{ fontWeight: 'bold', cursor: 'pointer', outline: 'none' }}>Day {day.day} - {new Date(day.date).toLocaleDateString()}</summary>
                  <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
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
                    <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Places to Visit:</div>
                    {day.places && day.places.map((place, pIdx) => {
                      const absoluteNum = itinerary.slice(0, i).reduce((sum, d) => sum + (d.places?.length || 0), 0) + pIdx + 1;
                      return (
                        <div key={pIdx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'white', padding: '8px', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <span style={{ backgroundColor: 'var(--primary-color)', color: 'white', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem' }}>{absoluteNum}</span>
                            <span>{place.name}</span>
                          </div>
                          <div style={{ display: 'flex', gap: '5px' }}>
                            <button disabled={pIdx === 0} onClick={() => {
                              const newItin = [...itinerary];
                              [newItin[i].places[pIdx - 1], newItin[i].places[pIdx]] = [newItin[i].places[pIdx], newItin[i].places[pIdx - 1]];
                              setItinerary(newItin);
                            }} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 5px' }}>↑</button>
                            <button disabled={pIdx === (day.places.length - 1)} onClick={() => {
                              const newItin = [...itinerary];
                              [newItin[i].places[pIdx], newItin[i].places[pIdx + 1]] = [newItin[i].places[pIdx + 1], newItin[i].places[pIdx]];
                              setItinerary(newItin);
                            }} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 5px' }}>↓</button>
                            <button onClick={() => {
                              const newItin = [...itinerary];
                              newItin[i].places.splice(pIdx, 1);
                              setItinerary(newItin);
                            }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '0 5px' }}><X size={14}/></button>
                          </div>
                        </div>
                      );
                    })}
                    {/* Free-text place search */}
                    <div style={{ position: 'relative' }}>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <input className="input-field" style={{ flex: 1, padding: '8px' }} placeholder="Search any place..." value={itinSearchQuery[i] || ''} onChange={e => updateItinSearch(i, e.target.value)} onKeyDown={e => e.key === 'Enter' && handleItinPlaceSearch(i)} />
                        {itinSearchLoading[i] && <span style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Loading...</span>}
                      </div>
                      {(itinSearchResults[i]?.length > 0 || itinSearchLoading[i]) && (
                        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 999, border: '1px solid var(--panel-border)', borderRadius: '0 0 8px 8px', overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.15)', maxHeight: '180px', overflowY: 'auto', backgroundColor: 'white' }}>
                          {itinSearchLoading[i] && (!itinSearchResults[i] || itinSearchResults[i].length === 0) && (
                            <div style={{ padding: '10px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Searching...</div>
                          )}
                          {itinSearchResults[i]?.map((r, rIdx) => (
                            <div key={rIdx} style={{ padding: '8px 10px', borderBottom: '1px solid #f1f5f9', cursor: 'pointer', fontSize: '0.85rem', transition: 'background 0.15s' }} onMouseDown={() => addItinPlace(i, r)} onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'} onMouseLeave={e => e.currentTarget.style.backgroundColor = 'white'}>
                              <div style={{ fontWeight: '600' }}>{r.display_name?.split(',')[0]}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.display_name}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {/* Quick-add from existing lists */}
                    <select className="input-field" style={{ padding: '8px', width: '100%' }} onChange={e => {
                      if (!e.target.value) return;
                      const val = e.target.value;
                      const placeToAdd = localExplorePlaces.find(p => p.fsq_id === val) || accommodations.find(a => a.fsq_id === val) || locations.find(l => l.name === val);
                      if (placeToAdd) {
                        const newItin = [...itinerary];
                        if (!newItin[i].places) newItin[i].places = [];
                        newItin[i].places.push({ name: placeToAdd.name, lat: placeToAdd.lat, lon: placeToAdd.lon, fsq_id: placeToAdd.fsq_id || val });
                        setItinerary(newItin);
                      }
                      e.target.value = "";
                    }}>
                      <option value="">+ Quick-add from lists...</option>
                      {localExplorePlaces.length > 0 && <optgroup label="Explore Nearby">
                        {localExplorePlaces.map(p => <option key={p.fsq_id} value={p.fsq_id}>{p.name}</option>)}
                      </optgroup>}
                      {locations.length > 0 && <optgroup label="Base Locations">
                        {locations.map(l => <option key={l.name} value={l.name}>{l.name}</option>)}
                      </optgroup>}
                      {accommodations.length > 0 && <optgroup label="Hotels">
                        {accommodations.map(a => <option key={a.fsq_id} value={a.fsq_id}>{a.name}</option>)}
                      </optgroup>}
                    </select>
                  </div>
                </details>
              ))}
            </div>
          )}
        </div>

        {/* Checklist */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontWeight: 'bold' }}>Tasks & Packing List</label>
          {checklist.map((item, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input type="checkbox" checked={item.completed} onChange={() => {
                const newCheck = [...checklist];
                newCheck[i].completed = !newCheck[i].completed;
                setChecklist(newCheck);
              }} />
              <input className="input-field" style={{ flex: 1, padding: '8px' }} value={item.text} onChange={e => {
                const newCheck = [...checklist];
                newCheck[i].text = e.target.value;
                setChecklist(newCheck);
              }} placeholder="Item..." />
              <button style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }} onClick={() => {
                const newCheck = [...checklist];
                newCheck.splice(i, 1);
                setChecklist(newCheck);
              }}><Trash2 size={16} /></button>
            </div>
          ))}
          <button className="btn-outline" onClick={() => setChecklist([...checklist, { text: '', completed: false }])}>
            <Plus size={16} /> Add Checklist Item
          </button>
        </div>

        {/* Notes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ fontWeight: 'bold' }}>General Notes</label>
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
      <div className="panel" style={{ flex: 1, padding: 0, position: 'relative', overflow: 'hidden', display: 'flex' }}>
        <MapContainer center={mapCenter} zoom={13} scrollWheelZoom={true} style={{ height: '100%', width: '100%', borderRadius: '12px', zIndex: 1 }}>
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          />
          <RecenterMap location={mapCenter} />
          {/* Route Polylines */}
          {Object.entries(routeGeometries).map(([key, geometry]) => (
            <Polyline 
              key={key} 
              positions={geometry} 
              pathOptions={{ color: '#3b82f6', weight: 3, opacity: 0.7, dashArray: '5, 5' }}
            />
          ))}
          {/* Base Locations */}
          {locations.map((loc, i) => (
            <Marker key={`loc-${i}`} position={[loc.lat, loc.lon]}>
              <Popup>{loc.name}</Popup>
            </Marker>
          ))}
          {/* Hotels */}
          {accommodations.filter(a => a.lat && a.lon).map((acc, i) => (
            <CircleMarker 
              key={`hotel-${i}`} 
              center={[acc.lat, acc.lon]} 
              pathOptions={{ color: '#ef4444', fillColor: '#f87171', fillOpacity: 0.8 }} 
              radius={10}
            >
              <Popup><strong>{acc.name}</strong><br/>Hotel</Popup>
            </CircleMarker>
          ))}
          {/* Itinerary Places (Numbered) */}
          {itinerary.flatMap(day => day.places || []).filter(p => p.lat && p.lon).map((place, i) => {
            const numIcon = L.divIcon({
              className: 'custom-div-icon',
              html: `<div style="background-color: var(--primary-color); color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">${i + 1}</div>`,
              iconSize: [24, 24],
              iconAnchor: [12, 12]
            });
            return (
              <Marker key={`itin-${i}`} position={[place.lat, place.lon]} icon={numIcon}>
                <Popup><strong>{place.name}</strong><br/>Stop #{i + 1}</Popup>
              </Marker>
            );
          })}
          {/* Explore Nearby */}
          {localExplorePlaces && localExplorePlaces.map((place, i) => {
            if (!place.lat || !place.lon) return null;
            return (
              <CircleMarker 
                key={`explore-${i}`} 
                center={[place.lat, place.lon]} 
                pathOptions={{ color: '#f59e0b', fillColor: '#fcd34d', fillOpacity: 0.8 }} 
                radius={8}
              >
                <Popup>
                  <strong>{place.name}</strong><br/>
                  {place.category}
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>

        {/* Explore Nearby Floating Panel */}
        {!showExplorePlaces && localExplorePlaces && localExplorePlaces.length > 0 && (
          <button 
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              zIndex: 1000,
              backgroundColor: 'white',
              color: 'var(--primary-color)',
              border: '1px solid var(--panel-border)',
              borderRadius: '12px',
              padding: '10px 15px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
              fontWeight: 'bold',
              transition: 'all 0.2s'
            }}
            onClick={() => setShowExplorePlaces(true)}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <Compass size={18} />
            Explore Nearby
          </button>
        )}
        {showExplorePlaces && localExplorePlaces && localExplorePlaces.length > 0 && (
          <div style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            width: '320px',
            maxHeight: 'calc(100% - 40px)',
            backgroundColor: 'rgba(255, 255, 255, 0.85)',
            backdropFilter: 'blur(10px)',
            borderRadius: '16px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            padding: '20px',
            overflowY: 'auto',
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            gap: '15px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <MapPin color="var(--primary-color)" />
                <h3 style={{ margin: 0 }}>Explore Nearby</h3>
              </div>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }} onClick={() => setShowExplorePlaces(false)}>
                <X size={20} />
              </button>
            </div>
            {/* Range Selector */}
            <div style={{ display: 'flex', gap: '5px' }}>
              {[{ label: '< 1 km', value: '1000' }, { label: '1–5 km', value: '5000' }, { label: '5–10 km', value: '10000' }].map(opt => (
                <button key={opt.value} onClick={() => setExploreRange(opt.value)} style={{ flex: 1, padding: '6px 0', borderRadius: '8px', border: '1px solid var(--panel-border)', background: exploreRange === opt.value ? 'var(--primary-color)' : 'transparent', color: exploreRange === opt.value ? 'white' : 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold', transition: 'all 0.2s' }}>
                  {opt.label}
                </button>
              ))}
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {localExplorePlaces.map((place, idx) => (
                <li 
                  key={place.fsq_id || idx} 
                  style={{ 
                    padding: '12px', 
                    background: selectedNearbyPlace?.fsq_id === place.fsq_id ? 'rgba(241, 245, 249, 0.9)' : 'rgba(255, 255, 255, 0.6)', 
                    borderRadius: '12px', 
                    borderLeft: `4px solid ${selectedNearbyPlace?.fsq_id === place.fsq_id ? '#f59e0b' : 'var(--primary-color)'}`,
                    transition: 'all 0.2s', 
                    cursor: 'pointer', 
                    display: 'flex', 
                    gap: '10px', 
                    alignItems: 'center',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                  }} 
                  onMouseEnter={e => e.currentTarget.style.transform = 'translateX(-5px)'} 
                  onMouseLeave={e => e.currentTarget.style.transform = 'translateX(0)'}
                  onClick={() => openDetailModal(place)}
                >
                  {place.photo ? (
                    <img src={place.photo} alt={place.name} style={{ width: '50px', height: '50px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }} />
                  ) : (
                    <div style={{ width: '50px', height: '50px', borderRadius: '8px', backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <MapPin size={24} color="#94a3b8" />
                    </div>
                  )}
                  <div>
                    <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', color: 'var(--text-color)' }}>{place.name}</h4>
                    <p style={{ margin: '0 0 4px 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{place.category} • {place.distance}m</p>
                    {place.description && (
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-color)', fontStyle: 'italic', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        "{place.description}"
                      </p>
                    )}
                  </div>
                  <button
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: favorites.some(f => f.placeId === `${place.lat}-${place.lon}`) ? '#fbbf24' : '#cbd5e1',
                      padding: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      fontSize: '1.2rem'
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      addLocationToFavorites(place);
                    }}
                  >
                    ★
                  </button>
                </li>
              ))}
            </ul>
            {exploreHasMore && (
              <button className="btn-outline" style={{ width: '100%', padding: '10px', fontSize: '0.85rem' }} disabled={exploreLoading} onClick={() => {
                const newOffset = exploreOffset + 10;
                setExploreOffset(newOffset);
                fetchExplorePlaces(newOffset, true);
              }}>
                {exploreLoading ? 'Loading...' : 'Load More'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Detail Modal Overlay */}
      {detailModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }} onClick={() => setDetailModal(null)}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', maxWidth: '550px', width: '100%', maxHeight: '80vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }} onClick={e => e.stopPropagation()}>
            {detailModal.loading ? (
              <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '1.2rem', marginBottom: '10px' }}>Loading details...</div>
                <div style={{ fontSize: '0.9rem' }}>{detailModal.name}</div>
              </div>
            ) : (
              <div>
                {detailModal.image && (
                  <img src={detailModal.image} alt={detailModal.title} style={{ width: '100%', height: '220px', objectFit: 'cover', borderRadius: '16px 16px 0 0' }} />
                )}
                <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <h2 style={{ margin: 0, fontSize: '1.4rem' }}>{detailModal.title || detailModal.name?.split(',')[0]}</h2>
                  <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-color)', lineHeight: 1.6 }}>{detailModal.summary}</p>
                  {detailModal.name && <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}><MapPin size={16} /> {detailModal.name}</div>}
                  <div style={{ display: 'flex', gap: '10px' }}>
                    {detailModal.url && (
                      <a href={detailModal.url} target="_blank" rel="noreferrer" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '10px', borderRadius: '8px', border: '1px solid var(--primary-color)', color: 'var(--primary-color)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 'bold' }}>
                        <ExternalLink size={16} /> Wikipedia
                      </a>
                    )}
                    <button className="btn" style={{ flex: 1, padding: '10px' }} onClick={() => setDetailModal(null)}>Close</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TripForm;
