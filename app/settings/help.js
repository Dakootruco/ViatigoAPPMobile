import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';;
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';

export default function HelpSettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useLanguage();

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
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('settings.helpCenter')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        <View style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <View style={[styles.cardHeaderIcon, { backgroundColor: colors.buttonNonPinkBg }]}>
            <Ionicons name="headset-outline" size={32} color="#FB00FF" />
          </View>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{t('settings.techSupport')}</Text>
          <Text style={[styles.cardDesc, { color: colors.subtext }]}>
            {t('settings.techSupportDesc')}
          </Text>
        </View>

        <View style={[styles.whiteCardOptions, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <TouchableOpacity 
            style={[styles.optionItemRow, { borderBottomColor: colors.border }]}
            onPress={() => Linking.openURL('mailto:dacarlosloratorres@gmail.com')}
            activeOpacity={0.7}
          >
            <View>
              <Text style={[styles.optionItemText, { color: colors.text }]}>{t('settings.email')}</Text>
              <Text style={[styles.optionSubtext, { color: colors.subtext }]}>dacarlosloratorres@gmail.com</Text>
            </View>
            <Ionicons name="mail-outline" size={20} color="#FB00FF" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.optionItemRow, { borderBottomWidth: 0 }]}
            onPress={() => Linking.openURL('https://viatigofront.vercel.app')}
            activeOpacity={0.7}
          >
            <View>
              <Text style={[styles.optionItemText, { color: colors.text }]}>{t('settings.docsGuides')}</Text>
              <Text style={[styles.optionSubtext, { color: colors.subtext }]}>viatigofront.vercel.app</Text>
            </View>
            <Ionicons name="open-outline" size={20} color="#FB00FF" />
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
    paddingTop: 20,
  },
  whiteCard: {
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeaderIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  whiteCardOptions: {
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
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  optionSubtext: {
    fontSize: 13,
  },
});
