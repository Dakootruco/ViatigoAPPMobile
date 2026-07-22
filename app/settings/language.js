import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';;
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';

export default function LanguageSettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { language, changeLanguage, t } = useLanguage();

  const handleSelectLanguage = (selectedLang) => {
    changeLanguage(selectedLang);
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('language.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        <View style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <TouchableOpacity 
            style={[styles.optionItemRow, { borderBottomColor: colors.border }]}
            onPress={() => handleSelectLanguage('Español')}
            activeOpacity={0.7}
          >
            <Text style={[styles.optionItemText, { color: colors.text }]}>{t('language.spanish')}</Text>
            <View style={[styles.radioCircle, language === 'Español' && styles.radioCircleActive]}>
              {language === 'Español' && <View style={styles.radioInnerDot} />}
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.optionItemRow, { borderBottomWidth: 0 }]}
            onPress={() => handleSelectLanguage('English')}
            activeOpacity={0.7}
          >
            <Text style={[styles.optionItemText, { color: colors.text }]}>{t('language.english')}</Text>
            <View style={[styles.radioCircle, language === 'English' && styles.radioCircleActive]}>
              {language === 'English' && <View style={styles.radioInnerDot} />}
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
    paddingVertical: 20,
    borderBottomWidth: 1,
  },
  optionItemText: {
    fontSize: 16,
    fontWeight: '600',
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
