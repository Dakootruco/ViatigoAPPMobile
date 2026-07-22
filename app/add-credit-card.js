import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  ActivityIndicator, 
  Alert,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../src/lib/api';
import { useTheme } from '../src/context/ThemeContext';

const BRANDS = ['Visa', 'Mastercard', 'American Express', 'Otro'];
const COLORS = [
  { value: '#13151D', label: 'Carbón' },
  { value: '#1e3a8a', label: 'Azul' },
  { value: '#064e3b', label: 'Esmeralda' },
  { value: '#7f1d1d', label: 'Carmesí' },
  { value: '#4c1d95', label: 'Violeta' }
];

export default function AddCreditCardScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isDark, colors } = useTheme();
  const isEdit = !!params.id;

  const [cardName, setCardName] = useState('');
  const [bank, setBank] = useState('');
  const [brand, setBrand] = useState(BRANDS[0]);
  const [lastDigits, setLastDigits] = useState('');
  const [balance, setBalance] = useState('');
  const [colorTheme, setColorTheme] = useState(COLORS[0].value);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (params.id) {
      setCardName(params.card_name || '');
      setBank(params.bank || '');
      if (params.brand && BRANDS.includes(params.brand)) {
        setBrand(params.brand);
      } else if (params.brand) {
        setBrand('Otro');
      }
      setLastDigits(params.last_digits || '');
      setBalance(params.balance || '');
      if (params.color_theme) {
        setColorTheme(params.color_theme);
      }
    }
  }, [params]);

  const handleSave = async () => {
    if (!cardName.trim()) {
      Alert.alert('Error', 'Por favor ingresa un nombre descriptivo para la tarjeta.');
      return;
    }
    if (!bank.trim()) {
      Alert.alert('Error', 'Por favor ingresa el banco emisor.');
      return;
    }
    if (!lastDigits.trim() || lastDigits.length !== 4 || isNaN(lastDigits)) {
      Alert.alert('Error', 'Los últimos dígitos deben ser exactamente 4 números.');
      return;
    }

    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/credit-cards/${params.id}`, {
          card_name: cardName.trim(),
          bank: bank.trim(),
          brand,
          last_digits: lastDigits.trim(),
          color_theme: colorTheme
        });
        Alert.alert('Éxito', 'Tarjeta de crédito actualizada correctamente.', [
          { text: 'OK', onPress: () => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)/wallet');
            }
          }}
        ]);
      } else {
        const numericBalance = balance.trim() ? parseFloat(balance.replace(',', '.')) : 0;
        if (isNaN(numericBalance)) {
          Alert.alert('Error', 'Por favor ingresa un saldo deudor válido.');
          setLoading(false);
          return;
        }

        await api.post('/credit-cards', {
          card_name: cardName.trim(),
          bank: bank.trim(),
          brand,
          last_digits: lastDigits.trim(),
          balance: numericBalance,
          color_theme: colorTheme
        });

        Alert.alert('Éxito', 'Tarjeta de crédito agregada correctamente.', [
          { text: 'OK', onPress: () => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)/wallet');
            }
          }}
        ]);
      }
    } catch (error) {
      console.error('Error saving credit card:', error);
      Alert.alert('Error', error.message || 'No se pudo guardar la tarjeta de crédito.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={[styles.headerRow, { backgroundColor: colors.isDark ? colors.bg : '#ffffff', borderBottomColor: colors.border }]}>
        <TouchableOpacity 
          style={[styles.backButton, { backgroundColor: colors.buttonNonPinkBg }]}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)/wallet');
            }
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{isEdit ? 'Editar Tarjeta' : 'Agregar Tarjeta'}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        {/* Card Name */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Nombre de la Tarjeta *</Text>
          <TextInput
  keyboardAppearance={colors.isDark ? 'dark' : 'light'}
            style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            value={cardName}
            onChangeText={setCardName}
            placeholder="Ej. Visa Oro, Mastercard Cash Back"
            placeholderTextColor={colors.subtext}
          />
        </View>

        {/* Bank */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Banco Emisor *</Text>
          <TextInput
  keyboardAppearance={colors.isDark ? 'dark' : 'light'}
            style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            value={bank}
            onChangeText={setBank}
            placeholder="Ej. Banreservas, Santander"
            placeholderTextColor={colors.subtext}
          />
        </View>

        {/* Brand Selector */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Marca de la Tarjeta *</Text>
          <View style={styles.brandRow}>
            {BRANDS.map((b) => (
              <TouchableOpacity
                key={b}
                style={[
                  styles.brandOption,
                  { backgroundColor: colors.cardBg, borderColor: colors.border },
                  brand === b && styles.brandOptionActive
                ]}
                onPress={() => setBrand(b)}
                activeOpacity={0.8}
              >
                <Text style={[
                  styles.brandOptionText,
                  { color: colors.text },
                  brand === b && styles.brandOptionTextActive
                ]}>{b}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Last Digits */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Últimos 4 Dígitos *</Text>
          <TextInput
  keyboardAppearance={colors.isDark ? 'dark' : 'light'}
            style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            value={lastDigits}
            onChangeText={(val) => setLastDigits(val.replace(/[^0-9]/g, '').substring(0, 4))}
            placeholder="Ej. 9808"
            placeholderTextColor={colors.subtext}
            keyboardType="number-pad"
            maxLength={4}
          />
        </View>

        {/* Balance (Saldo Deudor, only visible when creating new) */}
        {!isEdit && (
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Saldo Deudor Actual ($) *</Text>
            <TextInput
  keyboardAppearance={colors.isDark ? 'dark' : 'light'}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              value={balance}
              onChangeText={setBalance}
              placeholder="0.00"
              placeholderTextColor={colors.subtext}
              keyboardType="numeric"
            />
          </View>
        )}

        {/* Color Theme Selector */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Diseño / Color de Fondo</Text>
          <View style={styles.colorPillsRow}>
            {COLORS.map((c) => (
              <TouchableOpacity
                key={c.value}
                style={[
                  styles.colorPill,
                  { backgroundColor: c.value },
                  colorTheme === c.value && styles.colorPillActive
                ]}
                onPress={() => setColorTheme(c.value)}
                activeOpacity={0.8}
              >
                {colorTheme === c.value && (
                  <Ionicons name="checkmark-sharp" size={16} color="#ffffff" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity 
          style={styles.saveButton} 
          onPress={handleSave} 
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={styles.saveButtonText}>{isEdit ? 'Guardar Cambios' : 'Guardar Tarjeta'}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
    marginTop: Platform.OS === 'ios' ? 10 : 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#0f172a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
  },
  brandRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  brandOption: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  brandOptionActive: {
    borderColor: '#FB00FF',
  },
  brandOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  brandOptionTextActive: {
    color: '#FB00FF',
    fontWeight: '700',
  },
  colorPillsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  colorPill: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  colorPillActive: {
    borderWidth: 3,
    borderColor: '#ffffff',
    scaleX: 1.1,
    scaleY: 1.1,
  },
  saveButton: {
    backgroundColor: '#FB00FF',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#FB00FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
