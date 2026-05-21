import { useState, useEffect } from 'react';
import { isValidLocation, calculateRealisticTravelTime } from '../utils/tripHelpers';

export const useTravelTimes = (locations) => {
  const [travelTimes, setTravelTimes] = useState({});

  useEffect(() => {
    const calculateTravelTimes = async () => {
      const validLocations = locations.filter(isValidLocation);
      if (validLocations.length < 2) return;
      const times = {};
      
      for (let i = 0; i < validLocations.length - 1; i++) {
        const from = validLocations[i];
        const to = validLocations[i + 1];
        try {
          const res = await fetch(`http://localhost:5000/api/trips/distance/calculate?fromLat=${from.lat}&fromLon=${from.lon}&toLat=${to.lat}&toLon=${to.lon}`);
          const data = await res.json();
          const distanceKm = data.distance?.km || 0;
          const realisticTime = calculateRealisticTravelTime(distanceKm);
          
          times[`${i}-${i+1}`] = {
            duration: realisticTime,
            km: distanceKm,
            rawDuration: data.distance?.estimatedDrivingTime || 'N/A'
          };
        } catch (err) {
          console.error('Travel time error:', err);
        }
      }
      
      setTravelTimes(times);
    };
    
    calculateTravelTimes();
  }, [locations]);

  return { travelTimes };
};
