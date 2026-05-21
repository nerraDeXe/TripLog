import { useState, useEffect } from 'react';
import { isValidLocation } from '../utils/tripHelpers';

const getCoordinates = (loc) => {
  if (!loc) return null;
  if (Array.isArray(loc) && loc.length === 2) {
    return { lat: loc[0], lon: loc[1] };
  }
  if (typeof loc === 'object' && loc.lat != null && loc.lon != null) {
    return { lat: loc.lat, lon: loc.lon };
  }
  return null;
};

export const useExplorePlaces = (locations, initialExplorePlaces = [], fallbackLocation = null, exploreCenter = null) => {
  const [localExplorePlaces, setLocalExplorePlaces] = useState(initialExplorePlaces);
  const [showExplorePlaces, setShowExplorePlaces] = useState(true);
  const [exploreRange, setExploreRange] = useState('5000');
  const [exploreOffset, setExploreOffset] = useState(0);
  const [exploreLoading, setExploreLoading] = useState(false);
  const [exploreHasMore, setExploreHasMore] = useState(true);
  const [exploreCategory, setExploreCategory] = useState('all');
  const [exploreNotice, setExploreNotice] = useState(null);

  const fetchExplorePlaces = (offset = 0, append = false) => {
    if (!exploreCenter || exploreCenter.lat == null || exploreCenter.lon == null) {
      setExploreLoading(false);
      return;
    }
    const lat = exploreCenter.lat;
    const lon = exploreCenter.lon;

    setExploreLoading(true);
    if (!append) {
      setExploreNotice(null);
    }
    fetch(`http://localhost:5000/api/places?lat=${lat}&lon=${lon}&radius=${exploreRange}&offset=${offset}`)
      .then(async (res) => {
        let data;
        try {
          data = await res.json();
        } catch {
          data = null;
        }
        if (!res.ok) {
          const msg =
            (data && typeof data.error === 'string' && data.error) ||
            `Could not load nearby places (${res.status}).`;
          if (!append) {
            setLocalExplorePlaces([]);
          }
          setExploreNotice(msg);
          setShowExplorePlaces(true);
          setExploreHasMore(false);
          return;
        }
        if (!Array.isArray(data)) {
          if (!append) {
            setLocalExplorePlaces([]);
          }
          setExploreNotice('Could not load nearby places.');
          setShowExplorePlaces(true);
          setExploreHasMore(false);
          return;
        }
        let filteredData = data;
        if (exploreCategory !== 'all') {
          filteredData = data.filter(p => p.category?.toLowerCase().includes(exploreCategory.toLowerCase()));
        }
        filteredData = filteredData.filter(p => p.lat && p.lon);
        filteredData = filteredData.map(p => ({
          ...p,
          markerCategory: p.category?.toLowerCase().includes('restaurant') ? 'restaurant' :
                          p.category?.toLowerCase().includes('cafe') ? 'cafe' :
                          p.category?.toLowerCase().includes('museum') ? 'museum' :
                          p.category?.toLowerCase().includes('park') ? 'park' :
                          p.category?.toLowerCase().includes('hotel') ? 'hotel' : 'attraction'
        }));
        if (append) {
          setLocalExplorePlaces(prev => [...prev, ...filteredData]);
          if (filteredData.length > 0) {
            setExploreNotice(null);
          }
        } else {
          setLocalExplorePlaces(filteredData);
          if (filteredData.length === 0) {
            setExploreNotice(
              data.length === 0
                ? 'No nearby places were found for this location.'
                : 'No places match this category. Try "All" or another category.'
            );
          } else {
            setExploreNotice(null);
          }
        }
        setShowExplorePlaces(true);
        setExploreHasMore(data.length >= 10);
      })
      .catch((err) => {
        console.error('Dynamic Explore Error', err);
        if (!append) {
          setLocalExplorePlaces([]);
        }
        setExploreNotice('Could not load nearby places. Check your connection and try again.');
        setShowExplorePlaces(true);
        setExploreHasMore(false);
      })
      .finally(() => setExploreLoading(false));
  };


  useEffect(() => {
    if (exploreCenter && exploreCenter.lat != null && exploreCenter.lon != null) {
      setExploreOffset(0);
      setExploreLoading(true);
      fetchExplorePlaces(0, false);
    } else {
      setLocalExplorePlaces([]);
      setExploreNotice('Select a destination from the dropdown to explore nearby places.');
    }
  }, [exploreRange, exploreCategory, exploreCenter?.lat, exploreCenter?.lon]);

  return {
    localExplorePlaces, setLocalExplorePlaces,
    showExplorePlaces, setShowExplorePlaces,
    exploreRange, setExploreRange,
    exploreOffset, setExploreOffset,
    exploreLoading, setExploreLoading,
    exploreHasMore, setExploreHasMore,
    exploreCategory, setExploreCategory,
    exploreNotice, setExploreNotice,
    fetchExplorePlaces
  };
};
