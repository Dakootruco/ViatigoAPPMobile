import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';;
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';
import * as Notifications from 'expo-notifications';
import { Alert } from 'react-native';

export default function NotificationsSettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    const loadNotif = async () => {
      try {
        const storedNotif = await AsyncStorage.getItem('settings_notifications');
        if (storedNotif !== null) {
          setEnabled(storedNotif === 'true');
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadNotif();
  }, []);

  const handleToggle = async (val) => {
    if (val) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        Alert.alert(t('settings.permDenied'), t('settings.permDeniedDesc'));
        return;
      }
    }
    
    setEnabled(val);
    try {
      await AsyncStorage.setItem('settings_notifications', String(val));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Top Header */}
      <View style={[styles.headerRow, { backgroundColor: colors.isDark ? colors.bg : '#ffffff', borderBottomColor: colors.border }]}>
        <TouchableOpacity 
          style={[styles.backButton, { backgroundColor: colors.buttonNonPinkBg }]}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('settings.notifications')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        <View style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <TouchableOpacity 
            style={[styles.optionItemRow, { borderBottomColor: colors.border }]}
            onPress={() => handleToggle(true)}
            activeOpacity={0.7}
          >
            <View>
              <Text style={[styles.optionItemText, { color: colors.text }]}>{t('settings.notifActive')}</Text>
              <Text style={[styles.optionSubtext, { color: colors.subtext }]}>{t('settings.notifActiveDesc')}</Text>
            </View>
            <View style={[styles.radioCircle, enabled && styles.radioCircleActive]}>
              {enabled && <View style={styles.radioInnerDot} />}
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.optionItemRow, { borderBottomWidth: 0 }]}
            onPress={() => handleToggle(false)}
            activeOpacity={0.7}
          >
            <View>
              <Text style={[styles.optionItemText, { color: colors.text }]}>{t('settings.notifInactive')}</Text>
              <Text style={[styles.optionSubtext, { color: colors.subtext }]}>{t('settings.notifInactiveDesc')}</Text>
            </View>
            <View style={[styles.radioCircle, !enabled && styles.radioCircleActive]}>
              {!enabled && <View style={styles.radioInnerDot} />}
            </View>
          </TouchableOpacity>
        </View>
      </View>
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
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  whiteCard: {
    borderRadius: 20,
    paddingHorizontal: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  optionItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    borderBottomWidth: 1,
  },
  optionItemText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  optionSubtext: {
    fontSize: 12,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#94a3b8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleActive: {
    borderColor: '#FB00FF',
  },
  radioInnerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FB00FF',
  },
});
