import React from 'react';
import { Search, Calendar, MapPin, GripVertical, Hotel, Info, Heart, Trash2, Navigation, Car, Coffee, UtensilsCrossed, Camera } from 'lucide-react';
import { getPlaceSummary, getRouteLegColor, getLocalDateString, formatLocalDateReadableShort } from '../../../utils/tripHelpers';

export const LocationsTab = ({
  locations, setLocations,
  isEditMode, draftId,
  startDate, endDate, isDarkMode,
  searchQuery, setSearchQuery, searchLoading, searchResults, addLocation,
  exploreCategory, setExploreCategory, setActiveTab,
  handleDragStart, handleDragOver, handleDrop,
  hoveredMarker, setHoveredMarker,
  weatherData, handleHotelSearchForDestination, activeHotelSearchIndex,
  openDetailModal, addLocationToFavorites, favorites, removeLocation,
  renderHotelSearchDrawer,
  distanceData, travelTimes, formatDistance,
  recalculateAllDistances, calculatingDistance,
  accommodations, removeHotel
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Search */}
      {isEditMode && (
        (!startDate || !endDate) ? (
          <div style={{
            padding: '24px',
            background: isDarkMode ? '#334155' : '#f8fafc',
            border: `1px dashed var(--panel-border)`,
            borderRadius: '8px',
            color: 'var(--text-muted)',
            fontSize: '0.85rem',
            textAlign: 'center',
            marginBottom: '16px'
          }}>
            <Calendar size={32} style={{ opacity: 0.5, marginBottom: '8px', display: 'block', marginLeft: 'auto', marginRight: 'auto' }} />
            <p style={{ margin: 0 }}>Please select Start Date and End Date in the basic info section to search and explore locations.</p>
          </div>
        ) : (
          <>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'relative' }}>
                <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none', zIndex: 1 }} />
                <input
                  style={{ 
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '12px',
                    paddingLeft: '40px',
                    paddingRight: searchLoading ? '40px' : '12px',
                    border: `1px solid var(--panel-border)`,
                    borderRadius: '8px',
                    background: 'var(--panel-bg)',
                    color: 'var(--text-color)'
                  }}
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search for cities, landmarks, or addresses..."
                />
                {searchLoading && (
                  <div style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)' }}>
                    <div style={{ width: '16px', height: '16px', border: '2px solid #10B981', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                  </div>
                )}
              </div>
              {searchResults.length > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: 'var(--panel-bg)',
                  border: `1px solid var(--panel-border)`,
                  borderRadius: '8px',
                  marginTop: '4px',
                  maxHeight: '300px',
                  overflowY: 'auto',
                  zIndex: 100,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}>
                  {searchResults.map((result, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px',
                        borderBottom: `1px solid var(--panel-border)`,
                        background: 'var(--panel-bg)',
                        color: 'var(--text-color)',
                        transition: 'background 0.15s'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = isDarkMode ? '#334155' : '#D1FAE5'}
                      onMouseLeave={e => e.currentTarget.style.background = 'var(--panel-bg)'}
                    >
                      <div 
                        onClick={() => addLocation(result)}
                        style={{ flex: 1, cursor: 'pointer', overflow: 'hidden' }}
                      >
                        <div style={{ fontWeight: 500 }}>{result.display_name.split(',')[0]}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{result.display_name}</div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (draftId && addLocationToFavorites) {
                            addLocationToFavorites({
                              lat: result.lat,
                              lon: result.lon,
                              name: result.display_name.split(',')[0],
                              display_name: result.display_name
                            }, 'saved_location');
                          }
                        }}
                        disabled={!draftId}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: !draftId ? 'var(--panel-border)' : (favorites.some(f => f.name === result.display_name.split(',')[0]) ? '#fbbf24' : '#94a3b8'),
                          cursor: !draftId ? 'not-allowed' : 'pointer',
                          padding: '8px',
                          opacity: !draftId ? 0.5 : 1
                        }}
                        title={!draftId ? "Please save the trip first" : "Save to Favorites"}
                      >
                        <Heart size={16} fill={draftId && favorites.some(f => f.name === result.display_name.split(',')[0]) ? '#fbbf24' : 'none'} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick category filters */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { icon: Coffee, label: 'Cafes', category: 'cafe' },
                { icon: UtensilsCrossed, label: 'Restaurants', category: 'restaurant' },
                { icon: Camera, label: 'Attractions', category: 'attraction' },
                { icon: Hotel, label: 'Hotels', category: 'hotel' }
              ].map(filter => (
                <button
                  key={filter.label}
                  onClick={() => {
                    setExploreCategory(filter.category);
                    setActiveTab('locations');
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '20px',
                    border: `1px solid ${exploreCategory === filter.category ? 'var(--primary-color)' : ('var(--panel-border)')}`,
                    background: exploreCategory === filter.category ? 'var(--primary-color)' : 'transparent',
                    color: exploreCategory === filter.category ? 'white' : ('var(--text-muted)'),
                    cursor: 'pointer',
                    fontSize: '0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <filter.icon size={12} />
                  {filter.label}
                </button>
              ))}
            </div>
          </>
        )
      )}

      {/* Locations List with drag handles */}
      <div>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '12px', color: 'var(--text-color)' }}>
          <MapPin size={14} style={{ display: 'inline', marginRight: '6px' }} /> Destinations ({locations.length})
        </h3>
        {locations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            <MapPin size={48} strokeWidth={1} />
            <p style={{ marginTop: '12px' }}>No destinations added yet.<br />Search above or click on map pins to add places.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {locations.map((loc, idx) => {
              const hasSameDateSiblings = (l) => {
                const lDateStr = getLocalDateString(l.date);
                if (!lDateStr) return false;
                return locations.filter(item => getLocalDateString(item.date) === lDateStr).length > 1;
              };
              const isDraggable = isEditMode && (!getLocalDateString(loc.date) || hasSameDateSiblings(loc));

              return (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column' }}>
                  <div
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
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px',
                      background: 'var(--panel-bg)',
                      borderRadius: '8px',
                      border: `1px solid var(--panel-border)`,
                      cursor: isDraggable ? 'grab' : 'default'
                    }}
                    onMouseEnter={() => setHoveredMarker(idx)}
                    onMouseLeave={() => setHoveredMarker(null)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                      {isDraggable && <GripVertical size={16} style={{ color: '#64748b', flexShrink: 0, cursor: 'grab', pointerEvents: 'none' }} />}
                      <div style={{
                        width: '28px',
                        height: '28px',
                        flexShrink: 0,
                        background: weatherData[loc.name]?.gradient || 'var(--primary-color)',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontWeight: 600,
                        fontSize: '0.8rem'
                      }}>
                        {idx + 1}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 500, fontSize: '0.9rem', color: 'var(--text-color)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {getPlaceSummary(loc)}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: loc.date ? '4px' : '0' }}>
                          {loc.name}
                        </div>
                        {loc.date && (
                          <div style={{ display: 'flex', marginTop: '4px' }}>
                            <span style={{
                              fontSize: '0.7rem',
                              padding: '2px 6px',
                              background: isDarkMode ? 'rgba(16, 185, 129, 0.2)' : '#D1FAE5',
                              color: isDarkMode ? '#34D399' : '#047857',
                              border: isDarkMode ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid #A7F3D0',
                              borderRadius: '4px',
                              fontWeight: 500,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              flexShrink: 0
                            }}>
                              <Calendar size={10} />
                              {formatLocalDateReadableShort(loc.date)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flexShrink: 0 }}>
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
                            transition: 'all 0.2s',
                            marginRight: '4px'
                          }}
                        >
                          <Hotel size={14} />
                          <span>Hotels</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openDetailModal(loc)}
                        style={{ background: 'none', border: 'none', color: 'var(--primary-color)', cursor: 'pointer', padding: '4px' }}
                      >
                        <Info size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => draftId && addLocationToFavorites(loc)}
                        disabled={!draftId}
                        style={{ 
                          background: 'none', 
                          border: 'none', 
                          color: !draftId ? 'var(--panel-border)' : (favorites.some(f => f.name === loc.name) ? '#fbbf24' : '#94a3b8'), 
                          cursor: !draftId ? 'not-allowed' : 'pointer', 
                          padding: '4px',
                          opacity: !draftId ? 0.5 : 1
                        }}
                        title={!draftId ? "Please save the trip first" : "Save to Favorites"}
                      >
                        <Heart size={16} fill={draftId && favorites.some(f => f.name === loc.name) ? '#fbbf24' : 'none'} />
                      </button>
                      {isEditMode && (
                        <button
                          type="button"
                          onClick={() => removeLocation(idx)}
                          style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                  {renderHotelSearchDrawer && renderHotelSearchDrawer(loc, idx)}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Distance Card with realistic times */}
      {locations.length > 1 && (
        <div style={{
          background: 'var(--panel-bg)',
          borderRadius: '12px',
          padding: '16px',
          border: `1px solid var(--panel-border)`,
          color: 'var(--text-color)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <Navigation size={20} color="var(--primary-color)" />
            <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-color)' }}>Route Distance & Travel Times</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
            {locations.map((loc, i) => i < locations.length - 1 && (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', flexWrap: 'wrap', color: 'var(--text-color)' }}>
                <div style={{ width: '12px', height: '12px', borderRadius: '3px', backgroundColor: getRouteLegColor(i), flexShrink: 0 }} title="Route leg color on map" />
                <span>{getPlaceSummary(loc)}</span>
                <span style={{ color: 'var(--text-muted)' }}>→</span>
                <span>{getPlaceSummary(locations[i + 1])}</span>
                <span style={{ marginLeft: 'auto', fontWeight: 600, color: getRouteLegColor(i) }}>
                  {distanceData[`${i}-${i+1}`] ? formatDistance(distanceData[`${i}-${i+1}`].km) : '--'}
                </span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  {distanceData[`${i}-${i+1}`]?.estimatedDrivingTime || '--'}
                </span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={recalculateAllDistances}
            style={{
              width: '100%',
              padding: '10px',
              background: 'var(--bg-color)',
              border: `1px solid var(--panel-border)`,
              borderRadius: '8px',
              color: 'var(--text-color)',
              cursor: calculatingDistance ? 'not-allowed' : 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
              opacity: calculatingDistance ? 0.65 : 1,
            }}
            disabled={calculatingDistance}
          >
            {calculatingDistance ? 'Calculating...' : 'Calculate Distances & Routes'}
          </button>
        </div>
      )}

      {/* Accommodations Section */}
      <div style={{ marginTop: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 600, margin: 0, color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Hotel size={16} style={{ color: 'var(--primary-color)' }} /> 
            Your Accommodations ({accommodations.length})
          </h3>
        </div>
        {accommodations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px', background: 'var(--panel-bg)', borderRadius: '8px', border: `1px dashed var(--panel-border)`, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <Hotel size={32} style={{ opacity: 0.5, marginBottom: '8px' }} />
            <p style={{ margin: 0 }}>No accommodations added yet.<br/>Click "Hotels" on any destination above to find stays.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {accommodations.map((hotel, idx) => (
              <div key={idx} style={{
                padding: '12px',
                background: isDarkMode ? '#1e293b' : '#f1f5f9',
                borderLeft: '4px solid var(--primary-color)',
                borderRadius: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                color: 'var(--text-color)'
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{hotel.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{hotel.address}</div>
                  {hotel.destination && (
                    <span style={{ display: 'inline-block', marginTop: '4px', fontSize: '0.7rem', padding: '2px 6px', background: 'var(--primary-color)', color: 'white', borderRadius: '4px', fontWeight: 500 }}>
                      {hotel.destination}
                    </span>
                  )}
                </div>
                {isEditMode && (
                  <button
                    type="button"
                    onClick={() => removeHotel(idx)}
                    title="Remove accommodation"
                    style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
