import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState('Oscuro');

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const storedTheme = await AsyncStorage.getItem('settings_theme');
        if (storedTheme) {
          setThemeState(storedTheme);
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadTheme();
  }, []);

  const setThemeMode = async (newTheme) => {
    setThemeState(newTheme);
    try {
      await AsyncStorage.setItem('settings_theme', newTheme);
    } catch (e) {
      console.error(e);
    }
  };

  const isDark = theme === 'Oscuro';

  const colors = {
    isDark,
    bg: isDark ? '#000000' : '#F8F9FA', // El negro más oscuro para el fondo general
    cardBg: isDark ? '#141520' : '#ffffff', // Tarjetas en negro más clarito para distinguirse del fondo
    balanceCardBg: '#0d0e15', // Tarjeta de balance en negro profundo con resplandor neón #FB00FF
    text: isDark ? '#ffffff' : '#0f172a',
    subtext: isDark ? '#94a3b8' : '#64748b',
    border: isDark ? 'rgba(255, 255, 255, 0.1)' : '#f1f5f9',
    primary: '#FB00FF', // Morado fucsia neón
    buttonNonPinkBg: isDark ? '#222330' : '#f1f5f9',
    buttonNonPinkText: isDark ? '#e2e8f0' : '#334155',
    tabBarBg: '#12131A', // Nav bar mantiene su tono diferenciado
    inputBg: isDark ? '#1C1D2A' : '#ffffff',
    inputBorder: isDark ? 'rgba(255, 255, 255, 0.12)' : '#e2e8f0',
    modalBg: isDark ? '#12131A' : '#ffffff',
  };

  return (
    <ThemeContext.Provider value={{ theme, setThemeMode, isDark, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    // Fallback context when rendered outside provider
    return {
      theme: 'Oscuro',
      setThemeMode: async () => {},
      isDark: true,
      colors: {
        isDark: true,
        bg: '#000000',
        cardBg: '#141520',
        balanceCardBg: '#0d0e15',
        text: '#ffffff',
        subtext: '#94a3b8',
        border: 'rgba(255, 255, 255, 0.1)',
        primary: '#FB00FF',
        buttonNonPinkBg: '#222330',
        buttonNonPinkText: '#e2e8f0',
        tabBarBg: '#12131A',
        inputBg: '#1C1D2A',
        inputBorder: 'rgba(255, 255, 255, 0.12)',
        modalBg: '#12131A',
      }
    };
  }
  return context;
};
