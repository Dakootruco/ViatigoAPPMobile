import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { es } from '../locales/es';
import { en } from '../locales/en';

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState('Español');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const loadLang = async () => {
      try {
        const storedLang = await AsyncStorage.getItem('settings_language');
        if (storedLang) {
          setLanguageState(storedLang);
        }
      } catch (e) {
        console.error('Error loading language', e);
      } finally {
        setIsReady(true);
      }
    };
    loadLang();
  }, []);

  const changeLanguage = async (newLang) => {
    setLanguageState(newLang);
    try {
      await AsyncStorage.setItem('settings_language', newLang);
    } catch (e) {
      console.error('Error saving language', e);
    }
  };

  // Función traductora: t('login.welcome') o t('welcome', 'login')
  const t = (key, module = 'common') => {
    const dictionary = language === 'English' ? en : es;
    
    // Si se pasa 'module.key' como string único
    if (key.includes('.')) {
      const parts = key.split('.');
      if (dictionary[parts[0]] && dictionary[parts[0]][parts[1]]) {
        return dictionary[parts[0]][parts[1]];
      }
      return key;
    }
    
    // Si se pasa módulo y key separados
    if (dictionary[module] && dictionary[module][key]) {
      return dictionary[module][key];
    }
    return key;
  };

  return (
    <LanguageContext.Provider value={{ language, changeLanguage, t, isReady }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
