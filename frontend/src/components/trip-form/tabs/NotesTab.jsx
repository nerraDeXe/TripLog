import React from 'react';

export const NotesTab = ({ notes, setNotes, isEditMode }) => {
  return (
    <textarea
      value={notes}
      onChange={e => setNotes(e.target.value)}
      placeholder="Write your travel notes, ideas, things to remember..."
      disabled={!isEditMode}
      style={{
        width: '100%',
        minHeight: '300px',
        padding: '16px',
        border: `1px solid var(--panel-border)`,
        borderRadius: '12px',
        resize: 'vertical',
        fontSize: '0.9rem',
        lineHeight: '1.6',
        background: 'var(--panel-bg)',
        color: 'var(--text-color)'
      }}
    />
  );
};
