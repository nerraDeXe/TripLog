import React from 'react';

export const BasicInfoSection = ({
  name, setName,
  isEditMode,
  startDate, handleStartDateChange, today,
  endDate, handleEndDateChange,
  status, setStatus
}) => {
  return (
    <div style={{ 
      marginBottom: '24px', 
      background: 'var(--panel-bg)', 
      borderRadius: '12px', 
      padding: '16px',
      border: `1px solid var(--panel-border)`
    }}>
      <input
        type="text"
        value={name}
        onChange={e => setName(e.target.value)}
        placeholder="Trip Name"
        disabled={!isEditMode}
        style={{
          width: '100%',
          padding: '12px',
          border: `1px solid var(--panel-border)`,
          borderRadius: '8px',
          fontSize: '1rem',
          fontWeight: 500,
          marginBottom: '12px',
          background: 'var(--input-bg, var(--panel-bg))',
          color: 'var(--text-color)'
        }}
      />
      <div style={{ display: 'flex', gap: '12px' }}>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Start Date</label>
          <input
            type="date"
            value={startDate}
            min={today}
            onChange={e => handleStartDateChange(e.target.value)}
            disabled={!isEditMode}
            style={{ 
              width: '100%', 
              padding: '8px', 
              border: `1px solid var(--panel-border)`, 
              borderRadius: '6px',
              background: 'var(--input-bg, var(--panel-bg))',
              color: 'var(--text-color)'
            }}
          />
        </div>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={e => handleEndDateChange(e.target.value)}
            min={startDate}
            disabled={!isEditMode || !startDate}
            style={{ 
              width: '100%', 
              padding: '8px', 
              border: `1px solid var(--panel-border)`, 
              borderRadius: '6px',
              background: 'var(--input-bg, var(--panel-bg))',
              color: 'var(--text-color)'
            }}
          />
        </div>
      </div>
      <select
        value={status}
        onChange={e => setStatus(e.target.value)}
        disabled={!isEditMode}
        style={{ 
          width: '100%', 
          marginTop: '12px', 
          padding: '8px', 
          border: `1px solid var(--panel-border)`, 
          borderRadius: '6px',
          background: 'var(--input-bg, var(--panel-bg))',
          color: 'var(--text-color)'
        }}
      >
        <option value="Upcoming">Upcoming</option>
        <option value="Completed">Completed</option>
        <option value="Draft">Draft</option>
      </select>
    </div>
  );
};
