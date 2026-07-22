import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert,
  Platform,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../src/lib/supabase';
import { api } from '../../src/lib/api';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';

export default function ProfileScreen() {
  const router = useRouter();
  const { isDark, colors } = useTheme();
  const { t, language } = useLanguage();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [stats, setStats] = useState({
    transactionsCount: 0,
    banksCount: 0,
    budgetsCount: 0,
    goalsCount: 0
  });

  const loadProfileData = async () => {
    try {
      const { data: { user: supabaseUser } } = await supabase.auth.getUser();
      setUser(supabaseUser);

      // Cargar perfil real de la base de datos a través de la API
      const dbProfile = await api.get('/profile').catch(() => null);
      setProfile(dbProfile);

      // Cargar estadísticas reales desde la base de datos
      const [txs, banks, budgets, goals] = await Promise.all([
        api.get('/transactions').catch(() => []),
        api.get('/bank-accounts').catch(() => []),
        api.get('/budgets').catch(() => []),
        api.get('/savings-goals').catch(() => [])
      ]);

      setStats({
        transactionsCount: txs.length,
        banksCount: banks.length,
        budgetsCount: budgets.length,
        goalsCount: goals.length
      });
    } catch (error) {
      console.error('Error loading profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadProfileData();
    }, [])
  );

  const handleLogout = async () => {
    Alert.alert(
      t('profile.logoutConfirmTitle'),
      t('profile.logoutConfirmDesc'),
      [
        { text: t('profile.cancel'), style: 'cancel' },
        { 
          text: t('profile.logoutBtn'), 
          style: 'destructive',
          onPress: async () => {
            setLoggingOut(true);
            try {
              const { error } = await supabase.auth.signOut();
              if (error) throw error;
            } catch (error) {
              console.error('Error logging out:', error);
              Alert.alert('Error', t('profile.logoutError'));
              setLoggingOut(false);
            }
          }
        }
      ]
    );
  };

  const formatJoinedDate = (dateStr) => {
    if (!dateStr) return `${t('profile.memberSince')}: -`;
    try {
      const d = new Date(dateStr);
      let day, month, year;
      
      if (language === 'en') {
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        day = d.getDate();
        month = months[d.getMonth()];
        year = d.getFullYear();
        return `${t('profile.memberSince')} ${month} ${day}, ${year}`;
      } else {
        const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
        day = d.getDate();
        month = months[d.getMonth()];
        year = d.getFullYear();
        return `${t('profile.memberSince')} ${day} de ${month} de ${year}`;
      }
    } catch (e) {
      return `${t('profile.memberSince')}: -`;
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color="#FB00FF" />
      </View>
    );
  }

  const fullName = profile?.name || user?.user_metadata?.name || 'Usuario';
  const username = profile?.username || user?.user_metadata?.username || user?.email?.split('@')[0] || 'usuario';
  const displayUsername = `@${username.toLowerCase()}`;
  const email = profile?.email || user?.email || '';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('profile.title')}</Text>
          <TouchableOpacity 
            style={[styles.settingsHeaderButton, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }]}
            onPress={() => router.push('/settings')}
            activeOpacity={0.7}
          >
            <Ionicons name="settings-outline" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* 1. Tarjeta Lateral de Perfil Rápido */}
        <View style={[styles.profileCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {fullName.substring(0, 2).toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.fullNameText, { color: colors.text }]}>{fullName}</Text>
          <Text style={[styles.usernameText, { color: colors.subtext }]}>{displayUsername}</Text>

          <View style={styles.cardSeparator} />

          <View style={styles.infoRowBlock}>
            <View style={[styles.infoRowItem, { marginTop: 10 }]}>
              <Ionicons name="calendar-outline" size={16} color={colors.subtext} />
              <Text style={[styles.infoRowText, { color: colors.subtext }]}>{formatJoinedDate(profile?.created_at || user?.created_at)}</Text>
            </View>
          </View>

          <TouchableOpacity 
            style={[styles.editProfileButton, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }]} 
            onPress={() => router.push('/edit-profile')}
            activeOpacity={0.8}
          >
            <Ionicons name="create-outline" size={16} color={colors.buttonNonPinkText} style={{ marginRight: 6 }} />
            <Text style={[styles.editProfileButtonText, { color: colors.buttonNonPinkText }]}>{t('profile.editProfile')}</Text>
          </TouchableOpacity>
        </View>

        {/* 2. Información General de la Cuenta */}
        <View style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.cardSectionTitle, { color: colors.text }]}>{t('profile.accountInfo')}</Text>
          
          <View style={styles.infoGrid}>
            <View style={styles.gridRow}>
              <View style={styles.gridCol}>
                <View style={styles.gridKeyRow}>
                  <Ionicons name="person-outline" size={14} color={colors.subtext} style={{ marginRight: 6 }} />
                  <Text style={[styles.gridKey, { color: colors.subtext }]}>{t('profile.fullName')}</Text>
                </View>
                <Text style={[styles.gridValue, { color: colors.text }]}>{fullName}</Text>
              </View>
              <View style={styles.gridCol}>
                <View style={styles.gridKeyRow}>
                  <Ionicons name="at-outline" size={14} color="#94a3b8" style={{ marginRight: 6 }} />
                  <Text style={[styles.gridKey, { color: colors.subtext }]}>{t('profile.username')}</Text>
                </View>
                <Text style={[styles.gridValue, { color: colors.text }]}>{displayUsername}</Text>
              </View>
            </View>

            <View style={styles.gridRow}>
              <View style={styles.gridCol}>
                <View style={styles.gridKeyRow}>
                  <Ionicons name="mail-outline" size={14} color="#94a3b8" style={{ marginRight: 6 }} />
                  <Text style={[styles.gridKey, { color: colors.subtext }]}>{t('profile.email')}</Text>
                </View>
                <Text style={[styles.gridValue, { color: colors.text }]} numberOfLines={1} ellipsizeMode="tail">{email}</Text>
              </View>
              <View style={styles.gridCol}>
                <View style={styles.gridKeyRow}>
                  <Ionicons name="cash-outline" size={14} color="#94a3b8" style={{ marginRight: 6 }} />
                  <Text style={[styles.gridKey, { color: colors.subtext }]}>{t('profile.baseCurrency')}</Text>
                </View>
                <Text style={[styles.gridValue, { color: colors.text }]}>{profile?.currency || 'USD'}</Text>
              </View>
            </View>

            <View style={styles.gridRow}>
              <View style={styles.gridCol}>
                <View style={styles.gridKeyRow}>
                  <Ionicons name="color-palette-outline" size={14} color="#94a3b8" style={{ marginRight: 6 }} />
                  <Text style={[styles.gridKey, { color: colors.subtext }]}>{t('profile.activeTheme')}</Text>
                </View>
                <Text style={[styles.gridValue, { color: colors.text }]}>{profile?.theme === 'dark' ? t('profile.darkTheme') : t('profile.lightTheme')}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* 3. Resumen de mi Plataforma */}
        <View style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <View style={styles.summaryHeaderRow}>
            <Ionicons name="pulse-outline" size={18} color="#FB00FF" style={{ marginRight: 6 }} />
            <Text style={[styles.cardSectionTitle, { color: colors.text }]}>{t('profile.platformSummary')}</Text>
          </View>
          
          <View style={styles.metricsGrid}>
            <View style={[styles.metricCard, { backgroundColor: colors.isDark ? '#1a1b26' : '#f8fafc', borderColor: colors.border }]}>
              <Ionicons name="trending-up" size={20} color="#10b981" style={styles.metricIcon} />
              <Text style={[styles.metricValue, { color: colors.text }]}>{stats.transactionsCount}</Text>
              <Text style={[styles.metricLabel, { color: colors.subtext }]}>{t('profile.movements')}</Text>
            </View>

            <View style={[styles.metricCard, { backgroundColor: colors.isDark ? '#1a1b26' : '#f8fafc', borderColor: colors.border }]}>
              <Ionicons name="wallet-outline" size={20} color="#3b82f6" style={styles.metricIcon} />
              <Text style={[styles.metricValue, { color: colors.text }]}>{stats.banksCount}</Text>
              <Text style={[styles.metricLabel, { color: colors.subtext }]}>{t('profile.accounts')}</Text>
            </View>

            <View style={[styles.metricCard, { backgroundColor: colors.isDark ? '#1a1b26' : '#f8fafc', borderColor: colors.border }]}>
              <Ionicons name="pulse-outline" size={20} color="#FB00FF" style={styles.metricIcon} />
              <Text style={[styles.metricValue, { color: colors.text }]}>{stats.budgetsCount}</Text>
              <Text style={[styles.metricLabel, { color: colors.subtext }]}>{t('profile.budgets')}</Text>
            </View>

            <View style={[styles.metricCard, { backgroundColor: colors.isDark ? '#1a1b26' : '#f8fafc', borderColor: colors.border }]}>
              <Ionicons name="disc-outline" size={20} color="#ef4444" style={styles.metricIcon} />
              <Text style={[styles.metricValue, { color: colors.text }]}>{stats.goalsCount}</Text>
              <Text style={[styles.metricLabel, { color: colors.subtext }]}>{t('profile.savingsGoals')}</Text>
            </View>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity 
          style={[
            styles.logoutButton, 
            { 
              backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : 'rgba(239, 68, 68, 0.05)', 
              borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fee2e2' 
            }
          ]} 
          onPress={handleLogout}
          disabled={loggingOut}
          activeOpacity={0.7}
        >
          {loggingOut ? (
            <ActivityIndicator color="#ef4444" size="small" />
          ) : (
            <>
              <Ionicons name="log-out-outline" size={20} color="#ef4444" style={{ marginRight: 8 }} />
              <Text style={styles.logoutButtonText}>{t('profile.logoutBtn')}</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Space for Floating Navigation Bar */}
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: Platform.OS === 'ios' ? 10 : 25,
  },
  settingsHeaderButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
  },
  profileCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#0f172a', // Fondo azul/negro oscuro como el mockup
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  avatarText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff', // Letras blancas
  },
  fullNameText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
  },
  usernameText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 4,
  },
  cardSeparator: {
    width: '100%',
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 20,
  },
  infoRowBlock: {
    width: '100%',
    marginBottom: 20,
  },
  infoRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoRowText: {
    fontSize: 13,
    color: '#475569',
    marginLeft: 8,
    fontWeight: '600',
  },
  editProfileButton: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: '#12131A', // Botón oscuro como en el mockup
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editProfileButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  whiteCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
  },
  cardSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 16,
  },
  infoGrid: {
    width: '100%',
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  gridCol: {
    flex: 1,
  },
  gridKeyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  gridKey: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  gridValue: {
    fontSize: 14,
    color: '#0f172a',
    fontWeight: '700',
    paddingLeft: 20, // Alinear con el texto del icono
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  metricIcon: {
    marginBottom: 6,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  metricLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: '#64748b',
    marginTop: 4,
    textAlign: 'center',
  },
  logoutButton: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#ef4444',
    backgroundColor: 'rgba(239, 68, 68, 0.03)',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logoutIcon: {
    marginRight: 8,
  },
  logoutButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '700',
  },
});
