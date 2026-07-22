import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ActivityIndicator, 
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from './src/lib/supabase';

export default function App() {
  const [apiStatus, setApiStatus] = useState('checking'); // 'ok', 'error', 'checking'
  const [apiMessage, setApiMessage] = useState('');
  const [supabaseStatus, setSupabaseStatus] = useState('checking'); // 'ok', 'error', 'checking'
  const [checking, setChecking] = useState(false);

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'No configurado';
  const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY 
    ? `${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY.substring(0, 15)}...` 
    : 'No configurado';
  const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'No configurado';

  const checkConnections = async () => {
    setChecking(true);
    setApiStatus('checking');
    setSupabaseStatus('checking');

    // 1. Probar Backend API (/health)
    try {
      // Obtenemos la URL de salud reemplazando /api por /health
      const healthUrl = apiUrl.replace('/api', '/health');
      const response = await fetch(healthUrl, { method: 'GET' });
      if (response.ok) {
        const data = await response.json();
        setApiStatus('ok');
        setApiMessage(data.message || 'Conexión exitosa');
      } else {
        setApiStatus('error');
        setApiMessage(`Error HTTP: ${response.status}`);
      }
    } catch (error) {
      setApiStatus('error');
      setApiMessage(error.message || 'Error de red');
    }

    // 2. Probar Supabase Client
    try {
      // Hacemos una llamada básica de auth
      const { error } = await supabase.auth.getSession();
      if (error) {
        setSupabaseStatus('error');
      } else {
        setSupabaseStatus('ok');
      }
    } catch (error) {
      setSupabaseStatus('error');
    }

    setChecking(false);
  };

  useEffect(() => {
    checkConnections();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.brandTitle}>Viatigo</Text>
          <Text style={styles.brandSubtitle}>Mobile Integration Extension</Text>
        </View>

        {/* Status Hub Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Conectividad Local</Text>
          <Text style={styles.cardDesc}>
            La app móvil se conecta a tu máquina de desarrollo a través de la red local Wi-Fi.
          </Text>

          {/* Indicator: API */}
          <View style={styles.statusRow}>
            <View style={styles.statusLabelContainer}>
              <Text style={styles.statusLabel}>Backend API</Text>
              <Text style={styles.statusUrl}>{apiUrl}</Text>
            </View>
            <View style={[
              styles.badge, 
              apiStatus === 'ok' ? styles.badgeSuccess : apiStatus === 'error' ? styles.badgeDanger : styles.badgeWarning
            ]}>
              <Text style={styles.badgeText}>
                {apiStatus === 'ok' ? 'Online' : apiStatus === 'error' ? 'Offline' : 'Checking'}
              </Text>
            </View>
          </View>
          {apiMessage ? (
            <Text style={[styles.messageText, apiStatus === 'error' ? styles.errorColor : styles.successColor]}>
              {apiMessage}
            </Text>
          ) : null}

          {/* Divider */}
          <View style={styles.divider} />

          {/* Indicator: Supabase */}
          <View style={styles.statusRow}>
            <View style={styles.statusLabelContainer}>
              <Text style={styles.statusLabel}>Supabase Local</Text>
              <Text style={styles.statusUrl}>{supabaseUrl}</Text>
            </View>
            <View style={[
              styles.badge, 
              supabaseStatus === 'ok' ? styles.badgeSuccess : supabaseStatus === 'error' ? styles.badgeDanger : styles.badgeWarning
            ]}>
              <Text style={styles.badgeText}>
                {supabaseStatus === 'ok' ? 'Conectado' : supabaseStatus === 'error' ? 'Error' : 'Checking'}
              </Text>
            </View>
          </View>
        </View>

        {/* Config Summary Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Variables de Entorno</Text>
          
          <View style={styles.configItem}>
            <Text style={styles.configLabel}>EXPO_PUBLIC_API_URL</Text>
            <Text style={styles.configValue}>{apiUrl}</Text>
          </View>

          <View style={styles.configItem}>
            <Text style={styles.configLabel}>EXPO_PUBLIC_SUPABASE_URL</Text>
            <Text style={styles.configValue}>{supabaseUrl}</Text>
          </View>

          <View style={styles.configItem}>
            <Text style={styles.configLabel}>EXPO_PUBLIC_SUPABASE_ANON_KEY</Text>
            <Text style={styles.configValue} numberOfLines={1}>{supabaseKey}</Text>
          </View>
        </View>

        {/* Action Button */}
        <TouchableOpacity 
          style={styles.button} 
          onPress={checkConnections}
          disabled={checking}
        >
          {checking ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonText}>Recomprobar Conexión</Text>
          )}
        </TouchableOpacity>

        {/* Help Tip */}
        <Text style={styles.tipText}>
          Asegúrate de que tu celular y tu Mac estén en la misma red Wi-Fi y que el servidor backend de Express (`finanzas-backend`) y el stack de Supabase local estén corriendo.
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a', // Deep slate dark mode background
  },
  scrollContainer: {
    padding: 24,
    alignItems: 'stretch',
  },
  header: {
    marginTop: 40,
    marginBottom: 28,
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 38,
    fontWeight: '800',
    color: '#38bdf8', // Vibrant sky blue
    letterSpacing: 1.5,
  },
  brandSubtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#1e293b', // Darker card background
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 18,
    lineHeight: 18,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  statusLabelContainer: {
    flex: 1,
    paddingRight: 10,
  },
  statusLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#e2e8f0',
  },
  statusUrl: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    minWidth: 80,
    alignItems: 'center',
  },
  badgeSuccess: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: '#10b981',
  },
  badgeDanger: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  badgeWarning: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: '#f5980b',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#f8fafc',
  },
  messageText: {
    fontSize: 12,
    marginTop: 4,
    paddingLeft: 2,
  },
  successColor: {
    color: '#34d399',
  },
  errorColor: {
    color: '#f87171',
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 14,
  },
  configItem: {
    marginTop: 12,
  },
  configLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.5,
  },
  configValue: {
    fontSize: 13,
    color: '#cbd5e1',
    marginTop: 2,
    fontFamily: 'Courier',
  },
  button: {
    backgroundColor: '#0284c7', // Premium sky blue button
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 3,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  tipText: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 18,
    paddingHorizontal: 10,
  },
});
