import React, { createContext, useState, useContext, useEffect } from 'react';

const SettingsContext = createContext();

export const SettingsProvider = ({ children }) => {
  const [unitSystem, setUnitSystem] = useState(() => {
    return localStorage.getItem('unitSystem') || 'metric'; // 'metric' or 'imperial'
  });

  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('darkMode') === 'true';
  });

  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
    localStorage.setItem('darkMode', isDarkMode);
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    setIsDarkMode(prev => !prev);
  };

  const updateUnitSystem = (system) => {
    setUnitSystem(system);
    localStorage.setItem('unitSystem', system);
  };

  const formatDistance = (km) => {
    if (unitSystem === 'imperial') {
      const miles = (parseFloat(km) * 0.621371).toFixed(2);
      return `${miles} mi`;
    }
    return `${km} km`;
  };

  const formatDuration = (hours, minutes) => {
    if (hours === 0) return `${minutes}m`;
    if (minutes === 0) return `${hours}h`;
    return `${hours}h ${minutes}m`;
  };

  return (
    <SettingsContext.Provider value={{ unitSystem, updateUnitSystem, formatDistance, formatDuration, isDarkMode, toggleDarkMode }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return context;
};
