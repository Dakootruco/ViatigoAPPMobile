import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';;
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';

export default function MainSettingsScreen() {
  const router = useRouter();
  const { theme, isDark, colors } = useTheme();
  const { t } = useLanguage();

  const [language, setLanguage] = useState('Español');
  const [notifications, setNotifications] = useState('Sí');
  const [pinStatus, setPinStatus] = useState('Inactivo');

  useEffect(() => {
    const loadSummary = async () => {
      try {
        const storedLang = await AsyncStorage.getItem('settings_language');
        if (storedLang) setLanguage(storedLang);

        const storedNotif = await AsyncStorage.getItem('settings_notifications');
        if (storedNotif !== null) setNotifications(storedNotif === 'true' ? t('settings.yes') : t('settings.no'));

        const storedPin = await AsyncStorage.getItem('settings_pin');
        setPinStatus(storedPin ? t('settings.active') : t('settings.inactive'));
      } catch (e) {
        console.error(e);
      }
    };

    loadSummary();
  }, []);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Top Header */}
      <View style={[styles.headerRow, { backgroundColor: colors.isDark ? colors.bg : '#ffffff', borderBottomColor: colors.border }]}>
        <TouchableOpacity 
          style={[styles.backButton, { backgroundColor: colors.buttonNonPinkBg }]}
          onPress={() => router.replace('/(tabs)/home?tab=profile')}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('settings.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Section: General */}
        <Text style={[styles.sectionHeader, { color: colors.subtext }]}>{t('settings.general')}</Text>
        <View style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          {/* Notificaciones */}
          <TouchableOpacity 
            style={[styles.optionRow, { borderBottomColor: colors.border }]} 
            onPress={() => router.push('/settings/notifications')}
            activeOpacity={0.7}
          >
            <View style={styles.optionLeft}>
              <View style={[styles.iconContainer, { backgroundColor: colors.buttonNonPinkBg }]}>
                <Ionicons name="notifications-outline" size={20} color={colors.text} />
              </View>
              <Text style={[styles.optionLabel, { color: colors.text }]}>{t('settings.notifications')}</Text>
            </View>
            <View style={styles.optionRight}>
              <Text style={[styles.optionValueText, { color: colors.subtext }]}>{notifications}</Text>
              <Ionicons name="chevron-forward-outline" size={16} color="#94a3b8" />
            </View>
          </TouchableOpacity>

          {/* Tema */}
          <TouchableOpacity 
            style={[styles.optionRow, { borderBottomColor: colors.border }]} 
            onPress={() => router.push('/settings/theme')}
            activeOpacity={0.7}
          >
            <View style={styles.optionLeft}>
              <View style={[styles.iconContainer, { backgroundColor: colors.buttonNonPinkBg }]}>
                <Ionicons name="sunny-outline" size={20} color={colors.text} />
              </View>
              <Text style={[styles.optionLabel, { color: colors.text }]}>{t('settings.theme')}</Text>
            </View>
            <View style={styles.optionRight}>
              <Text style={[styles.optionValueText, { color: colors.subtext }]}>{theme === 'Claro' ? t('settings.themeLight') : t('settings.themeDark')}</Text>
              <Ionicons name="chevron-forward-outline" size={16} color="#94a3b8" />
            </View>
          </TouchableOpacity>

          {/* Idioma */}
          <TouchableOpacity 
            style={[styles.optionRow, styles.optionRowLast]} 
            onPress={() => router.push('/settings/language')}
            activeOpacity={0.7}
          >
            <View style={styles.optionLeft}>
              <View style={[styles.iconContainer, { backgroundColor: colors.buttonNonPinkBg }]}>
                <Ionicons name="globe-outline" size={20} color={colors.text} />
              </View>
              <Text style={[styles.optionLabel, { color: colors.text }]}>{t('settings.language')}</Text>
            </View>
            <View style={styles.optionRight}>
              <Text style={[styles.optionValueText, { color: colors.subtext }]}>{language}</Text>
              <Ionicons name="chevron-forward-outline" size={16} color="#94a3b8" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Section: Seguridad */}
        <Text style={[styles.sectionHeader, { color: colors.subtext }]}>{t('settings.securityHeader')}</Text>
        <View style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <TouchableOpacity 
            style={[styles.optionRow, styles.optionRowLast]} 
            onPress={() => router.push('/settings/security')}
            activeOpacity={0.7}
          >
            <View style={styles.optionLeft}>
              <View style={[styles.iconContainer, { backgroundColor: colors.buttonNonPinkBg }]}>
                <Ionicons name="shield-checkmark-outline" size={20} color="#FB00FF" />
              </View>
              <Text style={[styles.optionLabel, { color: colors.text }]}>{t('settings.securityGeneral')}</Text>
            </View>
            <View style={styles.optionRight}>
              <Text style={[styles.optionValueText, { color: colors.subtext }]}>{pinStatus === t('settings.active') ? t('settings.pinActive') : t('settings.configurePin')}</Text>
              <Ionicons name="chevron-forward-outline" size={16} color="#94a3b8" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Section: Zona de Peligro */}
        <Text style={[styles.sectionHeader, { color: '#ef4444' }]}>{t('settings.dangerZone')}</Text>
        <View style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.isDark ? 'rgba(239,68,68,0.4)' : '#fca3a3' }]}>
          <TouchableOpacity 
            style={[styles.optionRow, styles.optionRowLast]} 
            onPress={() => router.push('/settings/purge')}
            activeOpacity={0.7}
          >
            <View style={styles.optionLeft}>
              <View style={[styles.iconContainer, { backgroundColor: 'rgba(239,68,68,0.1)' }]}>
                <Ionicons name="alert-circle-outline" size={20} color="#ef4444" />
              </View>
              <Text style={[styles.optionLabel, { color: '#ef4444' }]}>{t('settings.resetData')}</Text>
            </View>
            <Ionicons name="chevron-forward-outline" size={16} color="#ef4444" />
          </TouchableOpacity>
        </View>

        {/* Section: Soporte e Información */}
        <Text style={[styles.sectionHeader, { color: colors.subtext }]}>{t('settings.supportInfo')}</Text>
        <View style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          {/* Centro de Ayuda */}
          <TouchableOpacity 
            style={[styles.optionRow, { borderBottomColor: colors.border }]} 
            onPress={() => router.push('/settings/help')}
            activeOpacity={0.7}
          >
            <View style={styles.optionLeft}>
              <View style={[styles.iconContainer, { backgroundColor: colors.buttonNonPinkBg }]}>
                <Ionicons name="help-circle-outline" size={20} color={colors.text} />
              </View>
              <Text style={[styles.optionLabel, { color: colors.text }]}>{t('settings.helpCenter')}</Text>
            </View>
            <Ionicons name="chevron-forward-outline" size={16} color="#94a3b8" />
          </TouchableOpacity>

          {/* Acerca de Viatigo */}
          <TouchableOpacity 
            style={[styles.optionRow, styles.optionRowLast]} 
            onPress={() => router.push('/settings/about')}
            activeOpacity={0.7}
          >
            <View style={styles.optionLeft}>
              <View style={[styles.iconContainer, { backgroundColor: colors.buttonNonPinkBg }]}>
                <Ionicons name="information-circle-outline" size={20} color={colors.text} />
              </View>
              <Text style={[styles.optionLabel, { color: colors.text }]}>{t('settings.about')}</Text>
            </View>
            <Ionicons name="chevron-forward-outline" size={16} color="#94a3b8" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
    marginLeft: 4,
  },
  whiteCard: {
    borderRadius: 20,
    paddingHorizontal: 16,
    borderWidth: 1,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  optionRowLast: {
    borderBottomWidth: 0,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionValueText: {
    fontSize: 13,
    marginRight: 8,
    fontWeight: '500',
  },
});
