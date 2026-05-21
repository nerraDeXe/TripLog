import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

export const RecenterMap = ({ location }) => {
  const map = useMap();
  useEffect(() => {
    if (location && location.length === 2 && location[0] && location[1]) {
      map.flyTo([location[0], location[1]], 13, { duration: 1.5 });
    }
  }, [location, map]);
  return null;
};

export const FitRouteBounds = ({ showRoute, routeGeometries, locations }) => {
  const map = useMap();
  useEffect(() => {
    const leafletObj = typeof L !== 'undefined' ? L : (typeof window !== 'undefined' ? window.L : null);
    if (!leafletObj) return;

    if (showRoute) {
      const allPoints = [];
      Object.values(routeGeometries).forEach((geometry) => {
        if (geometry && Array.isArray(geometry)) {
          geometry.forEach((point) => {
            if (point && point.length === 2) {
              allPoints.push(point);
            }
          });
        }
      });

      if (allPoints.length === 0 && locations && locations.length > 0) {
        locations.forEach((loc) => {
          if (loc && loc.lat && loc.lon) {
            allPoints.push([loc.lat, loc.lon]);
          }
        });
      }

      if (allPoints.length > 0) {
        const bounds = leafletObj.latLngBounds(allPoints);
        map.flyToBounds(bounds, { padding: [50, 50], duration: 1.5 });
      }
    } else {
      const allPoints = [];
      locations.forEach((loc) => {
        if (loc && loc.lat && loc.lon) {
          allPoints.push([loc.lat, loc.lon]);
        }
      });

      if (allPoints.length > 0) {
        const bounds = leafletObj.latLngBounds(allPoints);
        map.flyToBounds(bounds, { padding: [50, 50], duration: 1.5 });
      }
    }
  }, [showRoute, routeGeometries, locations, map]);
  return null;
};

export const FitExploreBounds = ({ showExplore, explorePlaces, exploreCenter }) => {
  const map = useMap();
  useEffect(() => {
    const leafletObj = typeof L !== 'undefined' ? L : (typeof window !== 'undefined' ? window.L : null);
    if (!leafletObj) return;

    if (showExplore && explorePlaces && explorePlaces.length > 0) {
      const allPoints = [];
      if (exploreCenter && exploreCenter.lat != null && exploreCenter.lon != null) {
        allPoints.push([exploreCenter.lat, exploreCenter.lon]);
      }
      explorePlaces.forEach((place) => {
        if (place && place.lat && place.lon) {
          allPoints.push([place.lat, place.lon]);
        }
      });

      if (allPoints.length > 0) {
        const bounds = leafletObj.latLngBounds(allPoints);
        map.flyToBounds(bounds, { padding: [50, 50], duration: 1.5 });
      }
    }
  }, [showExplore, explorePlaces, exploreCenter, map]);
  return null;
};
