import React from 'react';
import { Calendar } from 'lucide-react';

export const ItineraryTab = ({
  itinerary, setItinerary,
  isEditMode, isDarkMode,
  getItineraryPlacesForDay
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {itinerary.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
          <Calendar size={48} strokeWidth={1} />
          <p style={{ marginTop: '12px' }}>Set start and end dates to create your itinerary.</p>
        </div>
      ) : (
        itinerary.map((day, idx) => (
          <details key={idx} open={idx === 0} style={{
            background: 'var(--panel-bg)',
            borderRadius: '12px',
            border: `1px solid var(--panel-border)`,
            overflow: 'hidden'
          }}>
            <summary style={{
              padding: '16px',
              fontWeight: 600,
              cursor: 'pointer',
              background: 'var(--input-bg, var(--panel-bg))',
              borderBottom: `1px solid var(--panel-border)`,
              color: 'var(--text-color)'
            }}>
              Day {day.day} - {new Date(day.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
            </summary>
            <div style={{ padding: '16px' }}>
              <textarea
                placeholder="Write your plan for the day..."
                value={day.description}
                disabled={!isEditMode}
                onChange={(e) => {
                  const newItin = [...itinerary];
                  newItin[idx].description = e.target.value;
                  setItinerary(newItin);
                }}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: `1px solid var(--panel-border)`,
                  borderRadius: '8px',
                  marginBottom: '16px',
                  minHeight: '80px',
                  resize: 'vertical',
                  background: 'var(--input-bg, var(--panel-bg))',
                  color: 'var(--text-color)'
                }}
              />
              
              <div style={{ marginBottom: '12px' }}>
                <div style={{ fontWeight: 500, marginBottom: '8px', fontSize: '0.85rem', color: 'var(--text-color)' }}>Places to visit:</div>
                {getItineraryPlacesForDay(day).length > 0 ? (
                  getItineraryPlacesForDay(day).map((place, pIdx) => (
                    <div key={pIdx} style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px',
                      background: 'var(--input-bg, var(--panel-bg))',
                      borderRadius: '6px',
                      marginBottom: '6px',
                      border: `1px solid var(--panel-border)`
                    }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-color)' }}>{place.name}</span>
                    </div>
                  ))
                ) : (
                  <div style={{
                    padding: '10px',
                    background: isEditMode ? (isDarkMode ? '#0f172a' : '#f8fafc') : 'var(--input-bg, var(--panel-bg))',
                    borderRadius: '8px',
                    border: `1px dashed var(--panel-border)`,
                    color: 'var(--text-muted)',
                    fontSize: '0.85rem'
                  }}>
                    No destinations assigned for this day. Set or update visit dates in the Smart Timeline to populate this list.
                  </div>
                )}
              </div>
            </div>
          </details>
        ))
      )}
    </div>
  );
};
