import { supabase } from './supabase';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

if (!API_URL) {
  console.warn('Advertencia: Falta configurar la variable EXPO_PUBLIC_API_URL en .env.local');
}

/**
 * Cliente HTTP personalizado que gestiona de manera automática los tokens de sesión de Supabase
 * para comunicarse con nuestro backend finanzas-backend.
 */
export const apiFetch = async (endpoint, options = {}) => {
  // Obtener la sesión actual de Supabase
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;

  const headers = {
    ...options.headers,
  };

  // No poner Content-Type: json si es FormData para permitir que fetch configure el boundary de forma automática
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  // Si hay un token de autenticación activo, lo adjuntamos como Bearer token
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  
  try {
    const response = await fetch(`${API_URL}${cleanEndpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const error = new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
      error.status = response.status;
      error.data = errorData;
      throw error;
    }

    return await response.json();
  } catch (error) {
    console.error(`API Fetch Error [${options.method || 'GET'} ${cleanEndpoint}]:`, error);
    throw error;
  }
};

export const api = {
  get: (endpoint, options) => apiFetch(endpoint, { ...options, method: 'GET' }),
  post: (endpoint, body, options) => {
    const isFormData = body instanceof FormData;
    return apiFetch(endpoint, {
      ...options,
      method: 'POST',
      body: isFormData ? body : JSON.stringify(body)
    });
  },
  put: (endpoint, body, options) => {
    const isFormData = body instanceof FormData;
    return apiFetch(endpoint, {
      ...options,
      method: 'PUT',
      body: isFormData ? body : JSON.stringify(body)
    });
  },
  delete: (endpoint, options) => apiFetch(endpoint, { ...options, method: 'DELETE' }),
};
