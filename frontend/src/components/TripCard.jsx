import React, { useState, useEffect } from 'react';
import { MapPin, CalendarDays, Trash2, Edit2, Cloud, CloudRain, Sun, Wind, Clock } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';

const TripCard = ({ trip, onEdit, onDelete, userLocation }) => {
  const { formatDistance } = useSettings();
  const [weather, setWeather] = useState(null);
  const [daysAway, setDaysAway] = useState(0);
  const [tripStatus, setTripStatus] = useState('upcoming');

  useEffect(() => {
    // Calculate days away
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startDate = new Date(trip.startDate);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(trip.endDate);
    endDate.setHours(0, 0, 0, 0);
    
    const diffDays = Math.ceil((startDate - today) / (1000 * 60 * 60 * 24));
    setDaysAway(diffDays);

    // Determine trip status
    if (diffDays <= 0 && endDate >= today) {
      setTripStatus('ongoing');
    } else if (diffDays > 0) {
      setTripStatus('upcoming');
    } else {
      setTripStatus('completed');
    }
  }, [trip]);

  useEffect(() => {
    // Fetch weather for trip destination
    if (trip.locations && trip.locations.length > 0) {
      const firstLoc = trip.locations[0];
      fetch(`http://localhost:5000/api/weather?lat=${firstLoc.lat}&lon=${firstLoc.lon}`)
        .then(res => res.json())
        .then(data => setWeather(data))
        .catch(err => console.error('Weather fetch failed:', err));
    }
  }, [trip]);

  // Determine color scheme based on trip type
  const getColorScheme = () => {
    const name = trip.name?.toLowerCase() || '';
    if (name.includes('hike') || name.includes('mountain') || name.includes('trek')) {
      return { accent: '#22c55e', label: 'Hiking', bg: '#dcfce7' };
    }
    if (name.includes('beach') || name.includes('ocean') || name.includes('sea')) {
      return { accent: '#0ea5e9', label: 'Beach', bg: '#e0f2fe' };
    }
    if (name.includes('city') || name.includes('urban') || name.includes('metro')) {
      return { accent: '#f97316', label: 'City', bg: '#ffedd5' };
    }
    if (name.includes('snow') || name.includes('ski') || name.includes('winter')) {
      return { accent: '#06b6d4', label: 'Winter', bg: '#cffafe' };
    }
    return { accent: 'var(--primary-color)', label: 'Trip', bg: '#f0f9ff' };
  };

  const colorScheme = getColorScheme();

  // Get weather icon
  const getWeatherIcon = () => {
    if (!weather?.current) return <Sun size={16} />;
    const condition = weather.current.condition?.toLowerCase() || '';
    if (condition.includes('rain')) return <CloudRain size={16} />;
    if (condition.includes('cloud')) return <Cloud size={16} />;
    return <Sun size={16} />;
  };

  // Calculate progress for ongoing trips
  const getProgress = () => {
    if (tripStatus !== 'ongoing') return null;
    const startDate = new Date(trip.startDate);
    const endDate = new Date(trip.endDate);
    const today = new Date();
    const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    const daysCompleted = Math.ceil((today - startDate) / (1000 * 60 * 60 * 24));
    const percentage = Math.min((daysCompleted / totalDays) * 100, 100);
    return percentage;
  };

  const getStatusBadge = () => {
    switch (tripStatus) {
      case 'ongoing':
        return <div style={{ display: 'inline-block', padding: '4px 10px', backgroundColor: '#22c55e', color: 'white', borderRadius: '16px', fontSize: '0.75rem', fontWeight: '600' }}>🔴 Ongoing</div>;
      case 'completed':
        return <div style={{ display: 'inline-block', padding: '4px 10px', backgroundColor: '#8b5cf6', color: 'white', borderRadius: '16px', fontSize: '0.75rem', fontWeight: '600' }}>✓ Completed</div>;
      default:
        return <div style={{ display: 'inline-block', padding: '4px 10px', backgroundColor: 'var(--primary-color)', color: 'white', borderRadius: '16px', fontSize: '0.75rem', fontWeight: '600' }}>📅 Upcoming</div>;
    }
  };

  const progress = getProgress();

  return (
    <div 
      style={{
        padding: '16px',
        backgroundColor: 'white',
        borderRadius: '12px',
        border: `2px solid ${colorScheme.accent}`,
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        cursor: 'pointer',
        transition: 'all 0.2s',
        position: 'relative'
      }}
      onMouseEnter={e => {
        e.currentTarget.style.boxShadow = `0 8px 16px rgba(0,0,0,0.12)`;
        e.currentTarget.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
      onClick={() => onEdit(trip)}
    >
      {/* Header with Status Badge and Type Label */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: '700', color: colorScheme.accent, backgroundColor: colorScheme.bg, padding: '4px 8px', borderRadius: '6px' }}>
            {colorScheme.label}
          </span>
          {getStatusBadge()}
        </div>
        {weather?.current && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            {getWeatherIcon()}
            <span>{weather.current.temp}°</span>
          </div>
        )}
      </div>

      {/* Trip Name */}
      <h3 style={{ margin: '0 0 8px 0', fontSize: '1.1rem', fontWeight: '600', color: 'var(--text-color)' }}>
        {trip.name}
      </h3>

      {/* Dates */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
        <CalendarDays size={16} />
        <span>
          {new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}
        </span>
        <span style={{ marginLeft: 'auto', fontWeight: '600', color: colorScheme.accent }}>
          {tripStatus === 'ongoing' ? '🔴 In Progress' : daysAway > 0 ? `📅 In ${daysAway} days` : '✓ Done'}
        </span>
      </div>

      {/* Locations */}
      {trip.locations && trip.locations.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '0.85rem', color: 'var(--text-color)' }}>
          <MapPin size={16} />
          <span>{trip.locations.map(l => l.name.split(',')[0]).join(' → ')}</span>
        </div>
      )}

      {/* Progress Bar for Ongoing Trips */}
      {progress !== null && (
        <div style={{ marginBottom: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '4px', color: 'var(--text-muted)' }}>
            <span>Trip Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div style={{ width: '100%', height: '6px', backgroundColor: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ width: `${progress}%`, height: '100%', backgroundColor: colorScheme.accent, transition: 'width 0.3s' }} />
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
        <button
          className="btn-outline"
          style={{ flex: 1, fontSize: '0.85rem', padding: '6px' }}
          onClick={(e) => { e.stopPropagation(); onEdit(trip); }}
        >
          <Edit2 size={14} /> Edit
        </button>
        <button
          style={{
            flex: 1,
            fontSize: '0.85rem',
            padding: '6px',
            border: 'none',
            borderRadius: '6px',
            backgroundColor: '#fee2e2',
            color: '#dc2626',
            cursor: 'pointer',
            fontWeight: '500'
          }}
          onClick={(e) => { e.stopPropagation(); onDelete(trip._id, e); }}
        >
          <Trash2 size={14} /> Delete
        </button>
      </div>
    </div>
  );
};

export default TripCard;
