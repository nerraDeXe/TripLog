import React from 'react';
import { Plus, Trash2 } from 'lucide-react';

export const PackingTab = ({
  checklist, setChecklist,
  isEditMode,
  showPackingTemplates, setShowPackingTemplates,
  packingTemplates, applyPackingTemplate,
  getChecklistProgress
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {isEditMode && (
        <button
          onClick={() => setShowPackingTemplates(!showPackingTemplates)}
          style={{
            padding: '12px',
            background: '#D1FAE5',
            border: '1px solid #10B981',
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            fontSize: '0.9rem',
            color: 'var(--primary-color)'
          }}
        >
          <Plus size={18} /> Use Template
        </button>
      )}

      {isEditMode && showPackingTemplates && (
        <div style={{ display: 'grid', gap: '8px' }}>
          {packingTemplates.map(template => (
            <button
              key={template.id}
              onClick={() => applyPackingTemplate(template.id)}
              style={{
                padding: '12px',
                background: 'var(--panel-bg)',
                border: `1px solid var(--panel-border)`,
                borderRadius: '8px',
                textAlign: 'left',
                cursor: 'pointer',
                color: 'var(--text-color)'
              }}
            >
              <div style={{ fontWeight: 600 }}>{template.name}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{template.itemCount} items</div>
            </button>
          ))}
        </div>
      )}

      {checklist.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.8rem', color: 'var(--text-color)' }}>
            <span>Packing Progress</span>
            <span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>{Math.round(getChecklistProgress())}%</span>
          </div>
          <div style={{ background: '#e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
            <div style={{
              width: `${getChecklistProgress()}%`,
              height: '6px',
              background: 'var(--primary-color)',
              transition: 'width 0.3s'
            }} />
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {checklist.map((item, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <input
              type="checkbox"
              checked={item.checked}
              disabled={!isEditMode}
              onChange={() => {
                const newCheck = [...checklist];
                newCheck[idx].checked = !newCheck[idx].checked;
                setChecklist(newCheck);
              }}
              style={{ width: '18px', height: '18px', cursor: isEditMode ? 'pointer' : 'default', accentColor: 'var(--primary-color)' }}
            />
            <input
              type="text"
              value={item.name}
              disabled={!isEditMode}
              onChange={e => {
                const newCheck = [...checklist];
                newCheck[idx].name = e.target.value;
                setChecklist(newCheck);
              }}
              style={{
                flex: 1,
                padding: '8px',
                border: `1px solid var(--panel-border)`,
                borderRadius: '6px',
                fontSize: '0.85rem',
                background: 'var(--input-bg, var(--panel-bg))',
                color: 'var(--text-color)'
              }}
              placeholder="Item..."
            />
            {isEditMode && (
              <button
                onClick={() => {
                  const newCheck = [...checklist];
                  newCheck.splice(idx, 1);
                  setChecklist(newCheck);
                }}
                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
      </div>

      {isEditMode && (
        <button
          onClick={() => setChecklist([...checklist, { name: '', checked: false }])}
          style={{
            padding: '10px',
            background: '#D1FAE5',
            border: '1px dashed #10B981',
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            color: 'var(--primary-color)'
          }}
        >
          <Plus size={16} /> Add Item
        </button>
      )}
    </div>
  );
};
