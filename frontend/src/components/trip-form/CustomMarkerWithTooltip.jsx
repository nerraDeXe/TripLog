import React, { useEffect, useRef } from 'react';
import { Marker, Tooltip } from 'react-leaflet';
import { PlusCircle, Heart } from 'lucide-react';

export const CustomMarkerWithTooltip = ({ position, icon, tooltipContent, onClick, onAddToDestinations, onSaveToFavorites, isFavorite, isNewTrip }) => {
  const markerRef = useRef(null);
  const hideTimeoutRef = useRef(null);

  const clearHideTimeout = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
  };

  const showTooltip = () => {
    clearHideTimeout();
    markerRef.current?.openTooltip();
  };

  const scheduleHideTooltip = () => {
    clearHideTimeout();
    hideTimeoutRef.current = setTimeout(() => {
      markerRef.current?.closeTooltip();
    }, 120);
  };

  useEffect(() => () => clearHideTimeout(), []);

  return (
    <Marker
      ref={markerRef}
      position={position}
      icon={icon}
      eventHandlers={{
        mouseover: showTooltip,
        mouseout: scheduleHideTooltip,
        click: onClick,
      }}
    >
      <Tooltip
        permanent={false}
        interactive
        direction="top"
        offset={[0, -20]}
        opacity={0.95}
        className="custom-tooltip"
      >
        <div
          onMouseEnter={showTooltip}
          onMouseLeave={scheduleHideTooltip}
          style={{
            padding: '8px 12px',
            minWidth: '200px',
            maxWidth: '280px',
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
            border: '1px solid #e2e8f0',
            fontSize: '0.8rem',
          }}
        >
            {tooltipContent}
            <div style={{ 
              display: 'flex', 
              gap: '8px', 
              marginTop: '10px',
              borderTop: '1px solid #e2e8f0',
              paddingTop: '8px'
            }}>
              {onAddToDestinations && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddToDestinations();
                  }}
                  style={{
                    flex: 1,
                    padding: '4px 8px',
                    backgroundColor: 'var(--primary-color)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.7rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px'
                  }}
                >
                  <PlusCircle size={12} /> Add to Destinations
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isNewTrip) onSaveToFavorites();
                }}
                disabled={isNewTrip}
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  backgroundColor: isNewTrip ? '#e2e8f0' : (isFavorite ? '#fbbf24' : '#f1f5f9'),
                  color: isNewTrip ? '#94a3b8' : (isFavorite ? 'white' : '#64748b'),
                  border: 'none',
                  borderRadius: '6px',
                  cursor: isNewTrip ? 'not-allowed' : 'pointer',
                  fontSize: '0.7rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px'
                }}
                title={isNewTrip ? "Please save the trip first" : "Save to Favorites"}
              >
                <Heart size={12} fill={!isNewTrip && isFavorite ? 'white' : 'none'} /> {isFavorite ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>
        </Tooltip>
    </Marker>
  );
};
