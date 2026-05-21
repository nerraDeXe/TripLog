import React from 'react';
import { Navigation, GripVertical, Hotel, Eye, Calendar, Car } from 'lucide-react';
import { getPlaceSummary, getRouteLegColor, getLocalDateString, formatLocalDateReadable } from '../../utils/tripHelpers';

export const TimelineView = ({
  locations, setLocations,
  isEditMode,
  handleDragStart, handleDragOver, handleDrop,
  hoveredMarker, setHoveredMarker,
  weatherData,
  handleHotelSearchForDestination, activeHotelSearchIndex,
  isDarkMode,
  startDate, endDate,
  travelTimes, distanceData, formatDistance,
  renderHotelSearchDrawer
}) => {
  return (
    <div style={{ marginBottom: '24px', position: 'relative' }}>
      <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '16px', color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Navigation size={18} /> Smart Timeline
        {isEditMode && (
          <span style={{ fontSize: '0.7rem', fontWeight: 'normal', color: '#64748b', marginLeft: 'auto' }}>
            Drag to reorder
          </span>
        )}
      </h3>
      <div style={{ position: 'relative', paddingLeft: '30px' }}>
        <div style={{
          position: 'absolute',
          left: '15px',
          top: '20px',
          bottom: '20px',
          width: '2px',
          background: 'var(--primary-color)',
          opacity: 0.3
        }} />
        
        {locations.map((loc, idx) => {
          const hasSameDateSiblings = (l) => {
            const lDateStr = getLocalDateString(l.date);
            if (!lDateStr) return false;
            return locations.filter(item => getLocalDateString(item.date) === lDateStr).length > 1;
          };
          const isDraggable = isEditMode && (!getLocalDateString(loc.date) || hasSameDateSiblings(loc));

          return (
            <div 
              key={idx} 
              draggable={isDraggable ? true : undefined}
              onDragStart={(e) => {
                if (isDraggable) {
                  handleDragStart(e, idx);
                } else {
                  e.preventDefault();
                }
              }}
              onDragOver={isEditMode ? (e) => handleDragOver(e, idx) : (e) => e.preventDefault()}
              onDrop={(e) => isEditMode && handleDrop(e, idx)}
              style={{ 
                marginBottom: idx < locations.length - 1 ? '24px' : '0', 
                position: 'relative',
                cursor: isDraggable ? 'grab' : 'default'
              }}
            >
            <div style={{
              position: 'absolute',
              left: '-22px',
              top: '8px',
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              background: 'var(--primary-color)',
              border: `2px solid var(--panel-bg)`,
              zIndex: 1
            }} />
            
            <div style={{
              background: 'var(--panel-bg)',
              borderRadius: '12px',
              padding: '16px',
              border: `1px solid var(--panel-border)`,
              transition: 'transform 0.2s',
              ...(hoveredMarker === idx ? { transform: 'scale(1.02)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' } : {})
            }}
            onMouseEnter={() => setHoveredMarker(idx)}
            onMouseLeave={() => setHoveredMarker(null)}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    minWidth: '32px',
                    minHeight: '32px',
                    flexShrink: 0,
                    aspectRatio: '1',
                    background: weatherData[loc.name]?.gradient || 'var(--primary-color)',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 'bold'
                  }}>
                    {idx + 1}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{getPlaceSummary(loc)}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{loc.name}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  {isEditMode && handleHotelSearchForDestination && (
                    <button
                      type="button"
                      onClick={() => handleHotelSearchForDestination(loc, idx)}
                      title="Find Hotels near this destination"
                      style={{
                        background: activeHotelSearchIndex === idx ? 'var(--primary-color)' : (isDarkMode ? '#334155' : '#e2e8f0'),
                        color: activeHotelSearchIndex === idx ? 'white' : 'var(--text-color)',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '4px 8px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        transition: 'all 0.2s'
                      }}
                    >
                      <Hotel size={14} />
                      <span>Hotels</span>
                    </button>
                  )}
                  {isDraggable && <GripVertical size={16} style={{ color: '#64748b', cursor: 'grab', pointerEvents: 'none' }} />}
                </div>
              </div>
              
              {weatherData[loc.name] && (
                <div className="weather-widget" style={{
                  marginTop: '12px',
                  padding: '8px 12px',
                  background: weatherData[loc.name].gradient,
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {React.createElement(weatherData[loc.name].icon, { size: 16, 'aria-label': weatherData[loc.name].condition })}
                    <span>
                      {weatherData[loc.name].isForecast
                        ? weatherData[loc.name].temp
                        : `${Math.round(weatherData[loc.name].temp)}°C`
                      }
                    </span>
                    <span style={{ fontSize: '0.75rem', opacity: 0.9 }}>{weatherData[loc.name].condition}</span>
                    {loc.date && (
                      <span style={{ fontSize: '0.7rem', opacity: 0.85, padding: '2px 6px', borderRadius: '999px', background: 'rgba(255,255,255,0.15)' }}>
                        Weather for visit date
                      </span>
                    )}
                    {weatherData[loc.name].visibility && weatherData[loc.name].visibility !== 'N/A' && (
                      <span style={{ fontSize: '0.7rem', opacity: 0.8, display: 'flex', alignItems: 'center', gap: '2px' }}>
                        <Eye size={10} /> {weatherData[loc.name].visibility}km
                      </span>
                    )}
                  </div>
                  {weatherData[loc.name].warning && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', background: 'rgba(0,0,0,0.2)', padding: '4px 8px', borderRadius: '20px' }}>
                      {React.createElement(weatherData[loc.name].warning.icon, { size: 12 })}
                      <span>{weatherData[loc.name].warning.message}</span>
                    </div>
                  )}
                </div>
              )}
              
              <div style={{
                marginTop: '12px',
                paddingTop: '12px',
                borderTop: `1px dashed var(--panel-border)`,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <Calendar size={14} style={{ color: '#64748b' }} />
                {isEditMode ? (
                  <input
                    type="date"
                    min={startDate}
                    max={endDate}
                    value={getLocalDateString(loc.date)}
                    onChange={(e) => {
                      const newLocs = [...locations];
                      newLocs[idx] = { ...newLocs[idx], date: e.target.value };
                      
                      // Separate dated and undated
                      const dated = [];
                      const undated = [];
                      newLocs.forEach((loc, index) => {
                        if (loc.date) {
                          dated.push({ loc, index });
                        } else {
                          undated.push({ loc, index });
                        }
                      });

                      // Sort dated items chronologically
                      dated.sort((a, b) => {
                        const timeA = new Date(a.loc.date).getTime() || 0;
                        const timeB = new Date(b.loc.date).getTime() || 0;
                        if (timeA !== timeB) {
                          return timeA - timeB;
                        }
                        return a.index - b.index; // stable sort
                      });

                      // Combine them back
                      const sortedLocs = [...dated.map(d => d.loc), ...undated.map(u => u.loc)];

                      // Check if order has changed between newLocs and sortedLocs
                      let hasOrderChanged = false;
                      for (let i = 0; i < newLocs.length; i++) {
                        if (
                          sortedLocs[i].name !== newLocs[i].name ||
                          sortedLocs[i].lat !== newLocs[i].lat ||
                          sortedLocs[i].lon !== newLocs[i].lon
                        ) {
                          hasOrderChanged = true;
                          break;
                        }
                      }

                      if (hasOrderChanged) {
                        const confirmReorder = window.confirm(
                          "This date change will alter the chronological order of your destinations. Would you like to automatically reorder the timeline? (Canceling will discard the date change)"
                        );
                        if (confirmReorder) {
                          setLocations(sortedLocs);
                        } else {
                          // Keep current locations (discard the date change)
                          setLocations([...locations]);
                        }
                      } else {
                        setLocations(newLocs);
                      }
                    }}
                    style={{
                      padding: '4px 8px',
                      fontSize: '0.75rem',
                      borderRadius: '6px',
                      border: `1px solid var(--panel-border)`,
                      background: 'var(--input-bg, var(--panel-bg))',
                      color: 'var(--text-color)',
                      width: '135px'
                    }}
                  />
                ) : (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-color)', fontWeight: 500 }}>
                    {loc.date ? formatLocalDateReadable(loc.date) : 'No date set'}
                  </span>
                )}
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Date of visit</span>
              </div>
              
              {idx < locations.length - 1 && travelTimes[`${idx}-${idx+1}`] && (
                <div style={{
                  marginTop: '12px',
                  paddingTop: '12px',
                  borderTop: `1px dashed var(--panel-border)`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.75rem',
                  color: getRouteLegColor(idx),
                  fontWeight: 500
                }}>
                  <Car size={14} />
                  <span>{travelTimes[`${idx}-${idx+1}`].duration} • {formatDistance(travelTimes[`${idx}-${idx+1}`].km)}</span>
                  <span>→ {getPlaceSummary(locations[idx + 1])}</span>
                </div>
              )}
              {renderHotelSearchDrawer && renderHotelSearchDrawer(loc, idx)}
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
};
