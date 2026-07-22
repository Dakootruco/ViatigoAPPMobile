import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

class ChunkedSecureStore {
  async getItem(key) {
    try {
      const firstChunk = await SecureStore.getItemAsync(key);
      if (!firstChunk) return null;

      // Si el dato está fragmentado, leemos y unimos todos los fragmentos
      if (firstChunk.startsWith('__chunked__:')) {
        const count = parseInt(firstChunk.split(':')[1], 10);
        let value = '';
        for (let i = 0; i < count; i++) {
          const chunk = await SecureStore.getItemAsync(`${key}_chunk_${i}`);
          if (!chunk) return null; // Si falta algún fragmento, invalidamos la sesión
          value += chunk;
        }
        return value;
      }
      
      return firstChunk;
    } catch (error) {
      console.error('Error reading from ChunkedSecureStore:', error);
      return null;
    }
  }

  async setItem(key, value) {
    try {
      // Limpiamos fragmentos anteriores antes de guardar
      await this.removeItem(key);

      const chunkSize = 2000; // Límite de seguridad menor a 2048 bytes
      if (value.length > chunkSize) {
        const chunks = [];
        for (let i = 0; i < value.length; i += chunkSize) {
          chunks.push(value.substring(i, i + chunkSize));
        }

        // Guardamos el manifiesto con la cantidad total de fragmentos
        await SecureStore.setItemAsync(key, `__chunked__:${chunks.length}`);
        
        // Guardamos cada fragmento
        for (let i = 0; i < chunks.length; i++) {
          await SecureStore.setItemAsync(`${key}_chunk_${i}`, chunks[i]);
        }
      } else {
        await SecureStore.setItemAsync(key, value);
      }
    } catch (error) {
      console.error('Error writing to ChunkedSecureStore:', error);
    }
  }

  async removeItem(key) {
    try {
      const firstChunk = await SecureStore.getItemAsync(key);
      if (firstChunk && firstChunk.startsWith('__chunked__:')) {
        const count = parseInt(firstChunk.split(':')[1], 10);
        for (let i = 0; i < count; i++) {
          await SecureStore.deleteItemAsync(`${key}_chunk_${i}`);
        }
      }
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.error('Error deleting from ChunkedSecureStore:', error);
    }
  }
}

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Advertencia: Falta configurar las variables de entorno de Supabase en .env.local');
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '', {
  auth: {
    storage: new ChunkedSecureStore(),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
