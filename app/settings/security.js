import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Switch, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';;
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../../src/lib/supabase';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';

export default function SecuritySettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useLanguage();

  const [pinEnabled, setPinEnabled] = useState(false);
  const [faceIdEnabled, setFaceIdEnabled] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const loadSecuritySettings = async () => {
        try {
          const storedPin = await AsyncStorage.getItem('settings_pin');
          setPinEnabled(storedPin !== null && storedPin !== '');

          const storedFaceId = await AsyncStorage.getItem('settings_faceId');
          if (storedFaceId !== null) {
            setFaceIdEnabled(storedFaceId === 'true');
          } else {
            setFaceIdEnabled(false);
          }
        } catch (e) {
          console.error(e);
        }
      };
      loadSecuritySettings();
    }, [])
  );

  const handleTogglePin = async (nextVal) => {
    if (nextVal) {
      router.push('/setup-pin');
    } else {
      setPinEnabled(false);
      try {
        await AsyncStorage.removeItem('settings_pin');
        await AsyncStorage.removeItem('settings_faceId'); // Remove biometric fallback if pin is removed
        setFaceIdEnabled(false);
        Alert.alert(t('settings.pinDeactivated'), t('settings.pinDeactivatedDesc'));
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleToggleFaceId = async (nextVal) => {
    if (!pinEnabled) {
      Alert.alert(t('settings.attention'), t('settings.pinRequiredForBio'));
      return;
    }

    if (nextVal) {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        if (!hasHardware || !isEnrolled) {
          Alert.alert(t('settings.notAvailable'), t('settings.bioNotSupported'));
          return;
        }

        // Force a prompt to get OS permission and verify it works
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: t('settings.authorizeBio'),
          fallbackLabel: t('settings.usePinFallback'),
          disableDeviceFallback: true,
        });

        if (!result.success) {
          Alert.alert(t('settings.authFailed'), result.error || t('settings.cantVerifyIdentity'));
          return;
        }
      } catch (err) {
        Alert.alert(t('settings.systemError'), err.message || String(err));
        return;
      }
    }

    setFaceIdEnabled(nextVal);
    try {
      await AsyncStorage.setItem('settings_faceId', String(nextVal));
    } catch (e) {
      console.error(e);
    }
  };

  const handleResetPassword = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !user.email) {
        Alert.alert(t('settings.error'), t('settings.noSession'));
        return;
      }

      Alert.alert(
        t('settings.changePasswordTitle'),
        t('settings.changePasswordPrompt').replace('{email}', user.email),
        [
          { text: t('settings.cancel'), style: 'cancel' },
          { 
            text: t('settings.sendEmail'), 
            onPress: async () => {
              const { error } = await supabase.auth.resetPasswordForEmail(user.email);
              if (error) throw error;
              Alert.alert(t('settings.emailSent'), t('settings.emailSentDesc'));
            }
          }
        ]
      );
    } catch (err) {
      Alert.alert(t('settings.error'), err.message || 'No se pudo procesar la solicitud.');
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('settings.securityHeader')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        <View style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          {/* Option 1: Código PIN with Switch */}
          <View style={[styles.optionItemRow, { borderBottomColor: colors.border }]}>
            <View style={styles.optionTextCol}>
              <View style={styles.optionTitleRow}>
                <Ionicons name="grid-outline" size={20} color={colors.text} style={{ marginRight: 8 }} />
                <Text style={[styles.optionItemText, { color: colors.text }]}>{t('settings.pinCode')}</Text>
              </View>
              <Text style={[styles.optionSubtext, { color: colors.subtext }]}>
                {pinEnabled ? t('settings.pinActiveDesc') : t('settings.pinInactiveDesc')}
              </Text>
            </View>

            <Switch
              value={pinEnabled}
              onValueChange={handleTogglePin}
              trackColor={{ false: '#cbd5e1', true: '#FB00FF' }}
              thumbColor={Platform.OS === 'ios' ? '#ffffff' : pinEnabled ? '#ffffff' : '#f4f3f4'}
              ios_backgroundColor="#cbd5e1"
            />
          </View>

          {/* Option 2: Face ID with Switch */}
          <View style={[styles.optionItemRow, { borderBottomColor: colors.border }]}>
            <View style={styles.optionTextCol}>
              <View style={styles.optionTitleRow}>
                <Ionicons name="happy-outline" size={20} color={colors.text} style={{ marginRight: 8 }} />
                <Text style={[styles.optionItemText, { color: colors.text }]}>{t('settings.faceIdTitle')}</Text>
              </View>
              <Text style={[styles.optionSubtext, { color: colors.subtext }]}>
                {faceIdEnabled ? t('settings.faceIdActive') : t('settings.faceIdInactive')}
              </Text>
            </View>

            <Switch
              value={faceIdEnabled}
              onValueChange={handleToggleFaceId}
              trackColor={{ false: '#cbd5e1', true: '#FB00FF' }}
              thumbColor={Platform.OS === 'ios' ? '#ffffff' : faceIdEnabled ? '#ffffff' : '#f4f3f4'}
              ios_backgroundColor="#cbd5e1"
            />
          </View>

          {/* Option 3: Cambiar Contraseña */}
          <TouchableOpacity 
            style={[styles.optionItemRow, { borderBottomWidth: 0 }]}
            onPress={handleResetPassword}
            activeOpacity={0.7}
          >
            <View style={styles.optionTextCol}>
              <View style={styles.optionTitleRow}>
                <Ionicons name="key-outline" size={20} color={colors.text} style={{ marginRight: 8 }} />
                <Text style={[styles.optionItemText, { color: colors.text }]}>{t('settings.changePasswordTitle')}</Text>
              </View>
              <Text style={[styles.optionSubtext, { color: colors.subtext }]}>{t('settings.changePasswordSubtitle')}</Text>
            </View>
            <Ionicons name="chevron-forward-outline" size={16} color="#94a3b8" />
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
    paddingHorizontal: 16,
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
  optionTextCol: {
    flex: 1,
    marginRight: 12,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  optionItemText: {
    fontSize: 15,
    fontWeight: '600',
  },
  optionSubtext: {
    fontSize: 12,
    marginTop: 2,
  },
});
