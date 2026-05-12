import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { MapPin, CalendarDays, Trash2, Edit2, Cloud, CloudRain, Sun, Wind, Clock } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { format, differenceInDays, isWithinInterval } from 'date-fns';

const TripCard = ({ trip, onEdit, onDelete, userLocation }) => {
  const { formatDistance } = useSettings();
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [daysAway, setDaysAway] = useState(0);
  const [tripStatus, setTripStatus] = useState('upcoming');

  // Memoized color scheme calculation
  const colorScheme = useMemo(() => {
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
  }, [trip.name]);

  // Memoized progress calculation
  const progress = useMemo(() => {
    if (tripStatus !== 'ongoing') return null;
    const startDate = new Date(trip.startDate);
    const endDate = new Date(trip.endDate);
    const today = new Date();
    const totalDays = differenceInDays(endDate, startDate);
    const daysCompleted = differenceInDays(today, startDate);
    const percentage = Math.min(Math.max((daysCompleted / totalDays) * 100, 0), 100);
    return percentage;
  }, [trip.startDate, trip.endDate, tripStatus]);

  // Memoized weather icon
  const WeatherIcon = useMemo(() => {
    if (!weather?.current) return Sun;
    const condition = weather.current.condition?.toLowerCase() || '';
    if (condition.includes('rain')) return CloudRain;
    if (condition.includes('cloud')) return Cloud;
    return Sun;
  }, [weather]);

  // Calculate days away and status using date-fns
  useEffect(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startDate = new Date(trip.startDate);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(trip.endDate);
    endDate.setHours(0, 0, 0, 0);
    
    const diffDays = differenceInDays(startDate, today);
    setDaysAway(diffDays);

    // Determine trip status
    if (diffDays <= 0 && isWithinInterval(today, { start: startDate, end: endDate })) {
      setTripStatus('ongoing');
    } else if (diffDays > 0) {
      setTripStatus('upcoming');
    } else {
      setTripStatus('completed');
    }
  }, [trip.startDate, trip.endDate]);

  // Fetch weather with AbortController cleanup
  useEffect(() => {
    const abortController = new AbortController();
    
    const fetchWeather = async () => {
      if (!trip.locations || trip.locations.length === 0) return;
      
      const firstLoc = trip.locations[0];
      setWeatherLoading(true);
      
      try {
        const response = await fetch(
          `http://localhost:5000/api/weather?lat=${firstLoc.lat}&lon=${firstLoc.lon}`,
          { signal: abortController.signal }
        );
        
        if (!response.ok) throw new Error('Weather fetch failed');
        
        const data = await response.json();
        setWeather(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Weather fetch failed:', err);
        }
      } finally {
        if (!abortController.signal.aborted) {
          setWeatherLoading(false);
        }
      }
    };

    fetchWeather();

    return () => {
      abortController.abort();
    };
  }, [trip.locations]);

  // Memoized status badge
  const getStatusBadge = useCallback(() => {
    switch (tripStatus) {
      case 'ongoing':
        return (
          <div 
            style={{ 
              display: 'inline-block', 
              padding: '4px 10px', 
              backgroundColor: '#22c55e', 
              color: 'white', 
              borderRadius: '16px', 
              fontSize: '0.75rem', 
              fontWeight: '600' 
            }}
            role="status"
            aria-label="Trip is ongoing"
          >
            🔴 Ongoing
          </div>
        );
      case 'completed':
        return (
          <div 
            style={{ 
              display: 'inline-block', 
              padding: '4px 10px', 
              backgroundColor: '#8b5cf6', 
              color: 'white', 
              borderRadius: '16px', 
              fontSize: '0.75rem', 
              fontWeight: '600' 
            }}
            role="status"
            aria-label="Trip is completed"
          >
            ✓ Completed
          </div>
        );
      default:
        return (
          <div 
            style={{ 
              display: 'inline-block', 
              padding: '4px 10px', 
              backgroundColor: 'var(--primary-color)', 
              color: 'white', 
              borderRadius: '16px', 
              fontSize: '0.75rem', 
              fontWeight: '600' 
            }}
            role="status"
            aria-label={`Trip starts in ${daysAway} days`}
          >
            📅 Upcoming
          </div>
        );
    }
  }, [tripStatus, daysAway]);

  // Weather loading skeleton
  const WeatherSkeleton = () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      <div style={{ 
        width: '16px', 
        height: '16px', 
        backgroundColor: '#e2e8f0', 
        borderRadius: '50%',
        animation: 'pulse 1.5s ease-in-out infinite'
      }} />
      <div style={{ 
        width: '30px', 
        height: '12px', 
        backgroundColor: '#e2e8f0', 
        borderRadius: '4px',
        animation: 'pulse 1.5s ease-in-out infinite'
      }} />
    </div>
  );

  // Add pulse animation to document head
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  const handleCardClick = useCallback(() => {
    onEdit(trip);
  }, [onEdit, trip]);

  const handleEditClick = useCallback((e) => {
    e.stopPropagation();
    onEdit(trip);
  }, [onEdit, trip]);

  const handleDeleteClick = useCallback((e) => {
    e.stopPropagation();
    onDelete(trip._id, e);
  }, [onDelete, trip._id]);

  return (
    <div 
      style={{
        padding: '16px',
        backgroundColor: 'white',
        borderRadius: '12px',
        border: `2px solid ${colorScheme.accent}`,
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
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
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyPress={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          handleCardClick();
        }
      }}
      aria-label={`View trip details for ${trip.name}`}
    >
      {/* Header with Status Badge and Type Label */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span 
            style={{ 
              fontSize: '0.7rem', 
              fontWeight: '700', 
              color: colorScheme.accent, 
              backgroundColor: colorScheme.bg, 
              padding: '4px 8px', 
              borderRadius: '6px' 
            }}
            aria-label={`Trip type: ${colorScheme.label}`}
          >
            {colorScheme.label}
          </span>
          {getStatusBadge()}
        </div>
        
        {/* Weather with loading skeleton */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          {weatherLoading ? (
            <WeatherSkeleton />
          ) : weather?.current ? (
            <>
              <WeatherIcon size={16} aria-label={`Weather: ${weather.current.condition}`} />
              <span>{weather.current.temp}°</span>
            </>
          ) : null}
        </div>
      </div>

      {/* Trip Name */}
      <h3 
        style={{ 
          margin: '0 0 8px 0', 
          fontSize: '1.1rem', 
          fontWeight: '600', 
          color: 'var(--text-color)' 
        }}
      >
        {trip.name}
      </h3>

      {/* Dates */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
        <CalendarDays size={16} aria-hidden="true" />
        <span>
          {format(new Date(trip.startDate), 'MMM d, yyyy')} - {format(new Date(trip.endDate), 'MMM d, yyyy')}
        </span>
        <span style={{ marginLeft: 'auto', fontWeight: '600', color: colorScheme.accent }}>
          {tripStatus === 'ongoing' ? '🔴 In Progress' : daysAway > 0 ? `📅 In ${daysAway} days` : '✓ Done'}
        </span>
      </div>

      {/* Locations */}
      {trip.locations && trip.locations.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '0.85rem', color: 'var(--text-color)' }}>
          <MapPin size={16} aria-hidden="true" />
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
          <div 
            style={{ 
              width: '100%', 
              height: '6px', 
              backgroundColor: '#e2e8f0', 
              borderRadius: '3px', 
              overflow: 'hidden' 
            }}
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div 
              style={{ 
                width: `${progress}%`, 
                height: '100%', 
                backgroundColor: colorScheme.accent, 
                transition: 'width 0.3s' 
              }} 
            />
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
        <button
          className="btn-outline"
          style={{ 
            flex: 1, 
            fontSize: '0.85rem', 
            padding: '6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px'
          }}
          onClick={handleEditClick}
          aria-label={`Edit ${trip.name}`}
        >
          <Edit2 size={14} aria-hidden="true" /> Edit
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
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px'
          }}
          onClick={handleDeleteClick}
          aria-label={`Delete ${trip.name}`}
        >
          <Trash2 size={14} aria-hidden="true" /> Delete
        </button>
      </div>
    </div>
  );
};

export default TripCard;