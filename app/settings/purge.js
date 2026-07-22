import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';;
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/lib/api';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';

export default function PurgeSettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useLanguage();

  const [purgeType, setPurgeType] = useState('transactions'); // 'transactions' or 'all'
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const targetWord = purgeType === 'transactions' ? t('settings.purgeTransactionsCode') : t('settings.purgeAllCode');

  const handlePurgeSubmit = async () => {
    setErrorMessage('');

    if (confirmText.trim().toUpperCase() !== targetWord.toUpperCase()) {
      setErrorMessage(t('settings.purgeTypeToConfirm').replace('{word}', targetWord));
      return;
    }

    setLoading(true);
    try {
      if (purgeType === 'transactions') {
        await api.delete('/transactions/purge/all');
      } else {
        await api.delete('/transactions/purge/all-data');
      }

      Alert.alert(
        t('settings.success'),
        purgeType === 'transactions'
          ? t('settings.purgeTransactionsSuccess')
          : t('settings.purgeAllSuccess'),
        [{ text: 'OK', onPress: () => router.replace('/(tabs)/home') }]
      );
    } catch (err) {
      console.error(err);
      setErrorMessage(err.message || t('settings.purgeError'));
    } finally {
      setLoading(false);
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
        <Text style={styles.headerTitle}>{t('settings.dangerZone')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.bodyContent}>
        <View style={[styles.warningBox, { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.3)' }]}>
          <Ionicons name="warning-outline" size={32} color="#ef4444" style={{ marginBottom: 8 }} />
          <Text style={styles.warningTitle}>{t('settings.irreversibleAction')}</Text>
          <Text style={[styles.warningDesc, { color: colors.subtext }]}>
            {t('settings.irreversibleDesc')}
          </Text>
        </View>

        {/* Selection Options */}
        <View style={styles.optionsList}>
          <TouchableOpacity 
            style={[styles.optionRow, { backgroundColor: colors.cardBg, borderColor: purgeType === 'transactions' ? '#ef4444' : colors.border }]}
            onPress={() => {
              setPurgeType('transactions');
              setConfirmText('');
              setErrorMessage('');
            }}
            activeOpacity={0.7}
          >
            <View>
              <Text style={[styles.optionTitle, { color: colors.text }]}>{t('settings.purgeTransactionsTitle')}</Text>
              <Text style={[styles.optionDesc, { color: colors.subtext }]}>{t('settings.purgeTransactionsDesc')}</Text>
            </View>
            <Ionicons 
              name={purgeType === 'transactions' ? "radio-button-on" : "radio-button-off"} 
              size={22} 
              color={purgeType === 'transactions' ? "#ef4444" : colors.subtext} 
            />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.optionRow, { backgroundColor: colors.cardBg, borderColor: purgeType === 'all' ? '#ef4444' : colors.border }]}
            onPress={() => {
              setPurgeType('all');
              setConfirmText('');
              setErrorMessage('');
            }}
            activeOpacity={0.7}
          >
            <View>
              <Text style={[styles.optionTitle, { color: colors.text }]}>{t('settings.purgeAllTitle')}</Text>
              <Text style={[styles.optionDesc, { color: colors.subtext }]}>{t('settings.purgeAllDesc')}</Text>
            </View>
            <Ionicons 
              name={purgeType === 'all' ? "radio-button-on" : "radio-button-off"} 
              size={22} 
              color={purgeType === 'all' ? "#ef4444" : colors.subtext} 
            />
          </TouchableOpacity>
        </View>

        {/* Confirmation Input */}
        <Text style={[styles.confirmPrompt, { color: colors.subtext }]}>
          {t('settings.confirmPrompt')} <Text style={{ fontWeight: '800', color: '#ef4444' }}>{targetWord}</Text>
        </Text>
        <TextInput
  keyboardAppearance={colors.isDark ? 'dark' : 'light'} 
          style={[styles.confirmInput, { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.inputBorder }]}
          value={confirmText}
          onChangeText={setConfirmText}
          placeholder={targetWord}
          placeholderTextColor="#94a3b8"
          autoCapitalize="characters"
        />

        {errorMessage !== '' && (
          <Text style={styles.errorText}>{errorMessage}</Text>
        )}

        <TouchableOpacity 
          style={[styles.deleteButton, loading && { opacity: 0.6 }]}
          onPress={handlePurgeSubmit}
          disabled={loading}
          activeOpacity={0.7}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.deleteButtonText}>{t('settings.confirmDelete')}</Text>
          )}
        </TouchableOpacity>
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
    color: '#ef4444',
  },
  bodyContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  warningBox: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 20,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ef4444',
    marginBottom: 4,
  },
  warningDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  optionsList: {
    marginBottom: 20,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  optionDesc: {
    fontSize: 12,
  },
  confirmPrompt: {
    fontSize: 13,
    marginBottom: 8,
  },
  confirmInput: {
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    fontWeight: '700',
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
    marginBottom: 12,
  },
  deleteButton: {
    backgroundColor: '#ef4444',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  deleteButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
