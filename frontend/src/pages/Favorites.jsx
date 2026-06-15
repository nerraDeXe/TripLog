import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Heart, ArrowLeft, Trash2, MapPin, AlertCircle, 
  Search, MapPinOff, Star, Clock, Filter, X, 
  Calendar, ChevronDown, TrendingUp, Coffee, Utensils, 
  Landmark, TreePine, Hotel, Compass, Sparkles,
  Map as MapIcon, ExternalLink, Grid, List, 
  Layers, Award, Navigation, Wind
} from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const API_BASE = 'http://localhost:5000';

// Enhanced category configurations
const categoryConfig = {
  restaurant: { 
    icon: Utensils, 
    label: 'RESTAURANT',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.1)',
    gradient: 'linear-gradient(135deg, #f59e0b, #ea580c)'
  },
  cafe: { 
    icon: Coffee, 
    label: 'CAFE',
    color: '#8b5cf6',
    bg: 'rgba(139, 92, 246, 0.1)',
    gradient: 'linear-gradient(135deg, #8b5cf6, #6d28d9)'
  },
  museum: { 
    icon: Landmark, 
    label: 'MUSEUM',
    color: '#ec4899',
    bg: 'rgba(236, 72, 153, 0.1)',
    gradient: 'linear-gradient(135deg, #ec4899, #be185d)'
  },
  park: { 
    icon: TreePine, 
    label: 'PARK',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.1)',
    gradient: 'linear-gradient(135deg, #10b981, #047857)'
  },
  hotel: { 
    icon: Hotel, 
    label: 'HOTEL',
    color: '#3b82f6',
    bg: 'rgba(59, 130, 246, 0.1)',
    gradient: 'linear-gradient(135deg, #3b82f6, #1e40af)'
  },
  attraction: { 
    icon: Compass, 
    label: 'ATTRACTION',
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.1)',
    gradient: 'linear-gradient(135deg, #ef4444, #b91c1c)'
  },
  default: { 
    icon: Star, 
    label: 'PLACE',
    color: '#6b7280',
    bg: 'rgba(107, 114, 128, 0.1)',
    gradient: 'linear-gradient(135deg, #6b7280, #374151)'
  }
};

const sortOptions = [
  { value: 'recent', label: 'Most Recent', icon: Clock },
  { value: 'oldest', label: 'Oldest First', icon: Calendar },
  { value: 'name', label: 'Name (A-Z)', icon: Star },
  { value: 'trip', label: 'Trip Name', icon: MapPin },
  { value: 'category', label: 'Category', icon: Layers }
];

const Favorites = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useSettings();
  useDocumentTitle('All Favorites');

  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [hoveredCardId, setHoveredCardId] = useState(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    fetchAllFavorites();
  }, []);

  useEffect(() => {
    // Keyboard shortcut: Ctrl/Cmd + K to focus search
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const fetchAllFavorites = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/trips/user/favorites`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setFavorites(data);
        setError('');
      } else {
        setError('Failed to fetch favorites');
      }
    } catch (err) {
      console.error(err);
      setError('Error loading favorites');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFavorite = async (tripId, placeId) => {
    try {
      setDeletingId(placeId);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/trips/${tripId}/favorites/${placeId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setFavorites(prev => prev.filter(fav => fav.placeId !== placeId));
        setShowDeleteConfirm(null);
      } else {
        setError('Failed to remove favorite');
      }
    } catch (err) {
      console.error(err);
      setError('Error removing favorite');
    } finally {
      setDeletingId(null);
    }
  };

  const categories = useMemo(() => {
    const cats = new Set(favorites.map(f => f.category).filter(Boolean));
    return ['all', ...cats];
  }, [favorites]);

  const filteredFavorites = useMemo(() => {
    return favorites
      .filter(fav => {
        const matchesSearch = fav.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                             fav.tripName.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = selectedCategory === 'all' || fav.category === selectedCategory;
        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'recent':
            return new Date(b.addedAt) - new Date(a.addedAt);
          case 'oldest':
            return new Date(a.addedAt) - new Date(b.addedAt);
          case 'name':
            return a.name.localeCompare(b.name);
          case 'trip':
            return a.tripName.localeCompare(b.tripName);
          case 'category':
            return (a.category || '').localeCompare(b.category || '');
          default:
            return 0;
        }
      });
  }, [favorites, searchQuery, selectedCategory, sortBy]);

  const getCategoryConfig = (category) => categoryConfig[category] || categoryConfig.default;
  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSortBy('recent');
  };
  const hasActiveFilters = searchQuery || selectedCategory !== 'all';

  // Statistics
  const categoryStats = useMemo(() => {
    const stats = {};
    favorites.forEach(fav => {
      const cat = fav.category || 'default';
      stats[cat] = (stats[cat] || 0) + 1;
    });
    return stats;
  }, [favorites]);

  const styles = {
    container: {
      minHeight: '100vh',
      backgroundColor: 'var(--bg-color)',
      color: 'var(--text-color)',
      transition: 'all 0.3s ease',
    },
    header: {
      backgroundColor: 'var(--glass-bg)',
      backdropFilter: 'blur(12px)',
      borderBottom: `1px solid var(--panel-border)`,
      position: 'sticky',
      top: 0,
      zIndex: 40,
    },
    headerContent: {
      maxWidth: '1400px',
      margin: '0 auto',
      padding: '20px 32px',
    },
    headerTop: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: '24px',
    },
    backButton: {
      padding: '10px',
      cursor: 'pointer',
      borderRadius: '12px',
      border: 'none',
      background: 'transparent',
      color: 'var(--text-color)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transition: 'all 0.2s',
    },
    title: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      fontSize: 'clamp(24px, 5vw, 36px)',
      fontWeight: '800',
      background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color))',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text',
    },
    searchSection: {
      marginBottom: '20px',
    },
    searchWrapper: {
      display: 'flex',
      gap: '12px',
      marginBottom: '16px',
      position: 'relative',
    },
    searchBar: {
      flex: 1,
      padding: '14px 20px',
      paddingLeft: '48px',
      backgroundColor: 'var(--input-bg)',
      border: `2px solid var(--input-border)`,
      borderRadius: '14px',
      color: 'var(--text-color)',
      fontSize: '15px',
      transition: 'all 0.2s',
      outline: 'none',
    },
    searchIcon: {
      position: 'absolute',
      left: '16px',
      top: '50%',
      transform: 'translateY(-50%)',
      color: 'var(--text-muted)',
    },
    shortcutBadge: {
      position: 'absolute',
      right: '16px',
      top: '50%',
      transform: 'translateY(-50%)',
      fontSize: '12px',
      padding: '4px 8px',
      backgroundColor: 'var(--panel-border)',
      borderRadius: '6px',
      color: 'var(--text-muted)',
      fontFamily: 'monospace',
    },
    filterButton: {
      padding: '0 24px',
      backgroundColor: 'var(--primary-color)',
      border: 'none',
      borderRadius: '14px',
      color: 'white',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      fontWeight: '600',
      transition: 'all 0.2s',
    },
    viewToggle: {
      display: 'flex',
      gap: '4px',
      padding: '4px',
      backgroundColor: 'var(--panel-border)',
      borderRadius: '12px',
    },
    viewButton: (active) => ({
      padding: '8px',
      borderRadius: '8px',
      border: 'none',
      background: active ? 'var(--primary-color)' : 'transparent',
      color: active ? 'white' : 'var(--text-color)',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      transition: 'all 0.2s',
    }),
    filtersPanel: {
      backgroundColor: 'var(--panel-bg)',
      border: `1px solid var(--panel-border)`,
      borderRadius: '16px',
      padding: '24px',
      marginBottom: '20px',
    },
    filtersContent: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '24px',
      alignItems: 'flex-end',
    },
    categoryGroup: {
      flex: 2,
      minWidth: '240px',
    },
    label: {
      fontSize: '13px',
      fontWeight: '600',
      marginBottom: '10px',
      display: 'block',
      color: 'var(--text-muted)',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
    },
    categoryButtons: {
      display: 'flex',
      gap: '10px',
      flexWrap: 'wrap',
    },
    categoryButton: (isSelected, catColor) => ({
      padding: '8px 18px',
      borderRadius: '12px',
      fontSize: '13px',
      fontWeight: '600',
      border: `2px solid ${isSelected ? catColor : 'var(--input-border)'}`,
      cursor: 'pointer',
      backgroundColor: isSelected ? `${catColor}20` : 'transparent',
      color: isSelected ? catColor : 'var(--text-color)',
      transition: 'all 0.2s',
    }),
    sortGroup: {
      minWidth: '200px',
    },
    select: {
      width: '100%',
      padding: '10px 14px',
      backgroundColor: 'var(--input-bg)',
      border: `2px solid var(--input-border)`,
      borderRadius: '12px',
      color: 'var(--text-color)',
      cursor: 'pointer',
      fontSize: '14px',
    },
    clearButton: {
      padding: '8px 16px',
      backgroundColor: 'transparent',
      border: 'none',
      color: '#ef4444',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '600',
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
    },
    statsBar: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: '16px',
      padding: '12px 0',
      flexWrap: 'wrap',
      gap: '12px',
    },
    stats: {
      fontSize: '14px',
      color: 'var(--text-muted)',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    },
    categoryStats: {
      display: 'flex',
      gap: '16px',
      flexWrap: 'wrap',
    },
    statBadge: (color) => ({
      padding: '4px 10px',
      borderRadius: '20px',
      fontSize: '12px',
      fontWeight: '600',
      backgroundColor: `${color}20`,
      color: color,
    }),
    main: {
      maxWidth: '1400px',
      margin: '0 auto',
      padding: '40px 32px',
    },
    errorMessage: {
      backgroundColor: 'var(--alert-error-bg)',
      border: `1px solid var(--alert-error-border)`,
      borderRadius: '12px',
      padding: '16px 20px',
      marginBottom: '24px',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      color: 'var(--alert-error-fg)',
    },
    loadingContainer: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '400px',
      flexDirection: 'column',
      gap: '16px',
    },
    spinner: {
      width: '48px',
      height: '48px',
      border: `3px solid var(--input-border)`,
      borderTopColor: 'var(--primary-color)',
      borderRadius: '50%',
      animation: 'spin 1s linear infinite',
    },
    emptyState: {
      backgroundColor: 'var(--card-bg)',
      border: `2px dashed var(--panel-border)`,
      borderRadius: '24px',
      padding: '80px 40px',
      textAlign: 'center',
    },
    emptyTitle: {
      fontSize: '24px',
      fontWeight: '700',
      marginBottom: '12px',
    },
    emptyText: {
      color: 'var(--text-muted)',
      marginBottom: '28px',
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
      gap: '24px',
    },
    listView: {
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
    },
    card: {
      backgroundColor: 'var(--card-bg)',
      border: `1px solid var(--panel-border)`,
      borderRadius: '20px',
      overflow: 'hidden',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      position: 'relative',
      cursor: 'pointer',
    },
    cardGradient: (gradient) => ({
      height: '4px',
      background: gradient,
    }),
    cardHeader: {
      padding: '16px 20px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    categoryBadge: (color, bg) => ({
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '6px 14px',
      backgroundColor: bg,
      borderRadius: '12px',
      fontSize: '11px',
      fontWeight: '700',
      color: color,
      letterSpacing: '0.5px',
    }),
    date: {
      fontSize: '12px',
      color: 'var(--text-muted)',
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
    },
    cardBody: {
      padding: '20px',
    },
    placeName: {
      fontSize: '18px',
      fontWeight: '700',
      marginBottom: '12px',
      display: 'flex',
      alignItems: 'flex-start',
      gap: '10px',
      lineHeight: '1.4',
    },
    tripInfo: {
      backgroundColor: 'var(--input-bg)',
      padding: '12px 16px',
      borderRadius: '12px',
      marginBottom: '16px',
      fontSize: '14px',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      fontWeight: '500',
    },
    coordinates: {
      fontSize: '11px',
      color: 'var(--text-muted)',
      fontFamily: 'monospace',
      marginBottom: '20px',
      padding: '10px',
      backgroundColor: 'var(--input-bg)',
      borderRadius: '10px',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    },
    buttonGroup: {
      display: 'flex',
      gap: '12px',
    },
    mapButton: {
      flex: 1,
      padding: '12px',
      backgroundColor: 'rgba(34, 197, 94, 0.1)',
      color: 'var(--primary-color)',
      border: 'none',
      borderRadius: '12px',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '600',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      transition: 'all 0.2s',
    },
    removeButton: {
      flex: 1,
      padding: '12px',
      backgroundColor: 'rgba(239, 68, 68, 0.1)',
      color: '#ef4444',
      border: 'none',
      borderRadius: '12px',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '600',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      transition: 'all 0.2s',
    },
    confirmDialog: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    },
    confirmContent: {
      backgroundColor: 'var(--card-bg)',
      borderRadius: '20px',
      padding: '28px',
      maxWidth: '400px',
      width: '90%',
      textAlign: 'center',
    },
    listCard: {
      backgroundColor: 'var(--card-bg)',
      border: `1px solid var(--panel-border)`,
      borderRadius: '16px',
      padding: '16px 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '16px',
    },
  };

  // Add keyframes to document
  React.useEffect(() => {
    const styleSheet = document.createElement('style');
    styleSheet.textContent = `
      @keyframes slideDown {
        from {
          opacity: 0;
          transform: translateY(-10px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
    `;
    document.head.appendChild(styleSheet);
    return () => {
      if (styleSheet.parentNode) {
        styleSheet.parentNode.removeChild(styleSheet);
      }
    };
  }, []);

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingContainer}>
          <div style={styles.spinner} />
          <div style={styles.stats}>Loading your treasures...</div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {showDeleteConfirm && (
        <div style={styles.confirmDialog} onClick={() => setShowDeleteConfirm(null)}>
          <div style={styles.confirmContent} onClick={e => e.stopPropagation()}>
            <AlertCircle size={48} style={{ margin: '0 auto 16px', color: '#ef4444' }} />
            <h3 style={{ marginBottom: '8px', fontSize: '20px' }}>Remove Favorite?</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
              Are you sure you want to remove this place from your favorites?
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowDeleteConfirm(null)}
                style={{ ...styles.mapButton, backgroundColor: 'var(--input-bg)', color: 'var(--text-color)' }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleRemoveFavorite(showDeleteConfirm.tripId, showDeleteConfirm.placeId)}
                style={{ ...styles.removeButton, backgroundColor: '#ef4444', color: 'white' }}
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={styles.header}>
        <div style={styles.headerContent}>
          <div style={styles.headerTop}>
            <button
              onClick={() => navigate('/dashboard')}
              style={styles.backButton}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--input-bg)'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <ArrowLeft size={24} />
            </button>
            <div style={styles.title}>
              <Heart size={32} fill="var(--primary-color)" stroke="var(--primary-color)" />
              Favorites
            </div>
            <div style={styles.viewToggle}>
              <button
                onClick={() => setViewMode('grid')}
                style={styles.viewButton(viewMode === 'grid')}
              >
                <Grid size={18} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                style={styles.viewButton(viewMode === 'list')}
              >
                <List size={18} />
              </button>
            </div>
          </div>

          <div style={styles.searchSection}>
            <div style={styles.searchWrapper}>
              <Search size={18} style={styles.searchIcon} />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search places or trips... (Ctrl+K)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={styles.searchBar}
                onFocus={e => e.currentTarget.style.borderColor = 'var(--primary-color)'}
                onBlur={e => e.currentTarget.style.borderColor = 'var(--input-border)'}
              />
              <span style={styles.shortcutBadge}>⌘K</span>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowFilters(!showFilters)}
                style={styles.filterButton}
                onMouseEnter={e => e.currentTarget.style.opacity = '0.9'}
                onMouseLeave={e => e.currentTarget.style.opacity = '1'}
              >
                <Filter size={18} />
                {showFilters ? 'Hide Filters' : 'Show Filters'}
                <ChevronDown size={16} style={{ transform: showFilters ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
              </button>
            </div>

            {showFilters && (
              <div style={styles.filtersPanel}>
                <div style={styles.filtersContent}>
                  <div style={styles.categoryGroup}>
                    <label style={styles.label}>
                      <Layers size={14} style={{ display: 'inline', marginRight: '6px' }} />
                      Category
                    </label>
                    <div style={styles.categoryButtons}>
                      {categories.map(cat => {
                        const catConfig = getCategoryConfig(cat);
                        return (
                          <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            style={styles.categoryButton(selectedCategory === cat, catConfig.color)}
                          >
                            {cat === 'all' ? '✨ All Places' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                            {cat !== 'all' && categoryStats[cat] && (
                              <span style={{ marginLeft: '6px', opacity: 0.7 }}>({categoryStats[cat]})</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={styles.sortGroup}>
                    <label style={styles.label}>Sort by</label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      style={styles.select}
                    >
                      {sortOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  {hasActiveFilters && (
                    <button onClick={clearFilters} style={styles.clearButton}>
                      <X size={14} />
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}

            <div style={styles.statsBar}>
              <div style={styles.stats}>
                <Sparkles size={16} />
                <span>{filteredFavorites.length} favorite{filteredFavorites.length !== 1 ? 's' : ''}</span>
              </div>
              <div style={styles.categoryStats}>
                {Object.entries(categoryStats).slice(0, 3).map(([cat, count]) => {
                  const catConfig = getCategoryConfig(cat);
                  return (
                    <span key={cat} style={styles.statBadge(catConfig.color)}>
                      {catConfig.label}: {count}
                    </span>
                  );
                })}
                {Object.keys(categoryStats).length > 3 && (
                  <span style={styles.statBadge('#6b7280')}>
                    +{Object.keys(categoryStats).length - 3} more
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={styles.main}>
        {error && (
          <div style={styles.errorMessage}>
            <AlertCircle size={20} />
            <span>{error}</span>
            <button onClick={() => setError('')} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer' }}>
              <X size={16} />
            </button>
          </div>
        )}

        {filteredFavorites.length === 0 && !error && (
          <div style={styles.emptyState}>
            <MapPinOff size={64} style={{ margin: '0 auto 20px', color: 'var(--text-muted)', opacity: 0.5 }} />
            <h2 style={styles.emptyTitle}>No favorites yet</h2>
            <p style={styles.emptyText}>
              Start exploring and save places you love. Your favorite spots will appear here.
            </p>
            <button
              onClick={() => navigate('/dashboard')}
              style={{ ...styles.filterButton, padding: '12px 28px' }}
            >
              Start Exploring
            </button>
          </div>
        )}

        {filteredFavorites.length > 0 && (
          <div style={viewMode === 'grid' ? styles.grid : styles.listView}>
            {filteredFavorites.map((favorite, index) => {
              const catConfig = getCategoryConfig(favorite.category);
              const IconComponent = catConfig.icon;
              const cardId = `${favorite.tripId}-${favorite.placeId}`;
              const isHovered = hoveredCardId === cardId;

              if (viewMode === 'grid') {
                return (
                  <div
                    key={cardId}
                    style={{
                      ...styles.card,
                      transform: isHovered ? 'translateY(-4px)' : 'none',
                      boxShadow: isHovered ? '0 20px 40px -12px rgba(0, 0, 0, 0.2)' : 'none',
                    }}
                    onMouseEnter={() => setHoveredCardId(cardId)}
                    onMouseLeave={() => setHoveredCardId(null)}
                  >
                    <div style={styles.cardGradient(catConfig.gradient)} />
                    <div style={styles.cardHeader}>
                      <div style={styles.categoryBadge(catConfig.color, catConfig.bg)}>
                        <IconComponent size={14} />
                        <span>{catConfig.label}</span>
                      </div>
                      <div style={styles.date}>
                        <Calendar size={12} />
                        {new Date(favorite.addedAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                    </div>

                    <div style={styles.cardBody}>
                      <div style={styles.placeName}>
                        <MapPin size={18} color={catConfig.color} />
                        <span>{favorite.name.length > 50 ? favorite.name.substring(0, 50) + '...' : favorite.name}</span>
                      </div>

                      <div style={styles.tripInfo}>
                        <Navigation size={14} color={catConfig.color} />
                        <span>{favorite.tripName}</span>
                      </div>

                      <div style={styles.coordinates}>
                        <Wind size={12} />
                        {favorite.lat?.toFixed(5)}°, {favorite.lon?.toFixed(5)}°
                      </div>

                      <div style={styles.buttonGroup}>
                        <button
                          onClick={() => window.open(`https://maps.google.com/?q=${favorite.lat},${favorite.lon}`, '_blank')}
                          style={styles.mapButton}
                          onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.2)'}
                          onMouseLeave={e => e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'}
                        >
                          <MapIcon size={14} />
                          Map
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm({ tripId: favorite.tripId, placeId: favorite.placeId })}
                          style={styles.removeButton}
                          onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)'}
                          onMouseLeave={e => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'}
                          disabled={deletingId === favorite.placeId}
                        >
                          {deletingId === favorite.placeId ? (
                            <div style={{ width: '14px', height: '14px', border: '2px solid #ef4444', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                          ) : (
                            <>
                              <Trash2 size={14} />
                              Remove
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              } else {
                return (
                  <div
                    key={cardId}
                    style={styles.listCard}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                      <div style={styles.categoryBadge(catConfig.color, catConfig.bg)}>
                        <IconComponent size={14} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: '600', marginBottom: '4px' }}>{favorite.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{favorite.tripName}</div>
                      </div>
                      <div style={styles.coordinates} className="list-coords">
                        {favorite.lat?.toFixed(4)}°, {favorite.lon?.toFixed(4)}°
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => window.open(`https://maps.google.com/?q=${favorite.lat},${favorite.lon}`, '_blank')}
                        style={{ ...styles.mapButton, padding: '8px 16px' }}
                      >
                        <ExternalLink size={14} />
                      </button>
                      <button
                        onClick={() => setShowDeleteConfirm({ tripId: favorite.tripId, placeId: favorite.placeId })}
                        style={{ ...styles.removeButton, padding: '8px 16px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              }
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Favorites;