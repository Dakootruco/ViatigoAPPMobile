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

const BANKS = [
  { id: 'reservas', name: 'Banreservas' },
  { id: 'popular', name: 'Banco Popular' },
  { id: 'bhd', name: 'BHD León' },
  { id: 'qik', name: 'Qik Banco Digital' },
  { id: 'santander', name: 'Santander' },
  { id: 'other', name: 'Otro / General' }
];

export default function AddBankAccountScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { colors } = useTheme();
  const isEdit = !!params.id;

  const [name, setName] = useState('');
  const [selectedBank, setSelectedBank] = useState(BANKS[0]);
  const [showBankDropdown, setShowBankDropdown] = useState(false);
  const [lastDigits, setLastDigits] = useState('');
  const [balance, setBalance] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (params.id) {
      setName(params.name || '');
      const foundBank = BANKS.find(b => b.name === params.bank_name);
      if (foundBank) setSelectedBank(foundBank);
      setLastDigits(params.last_digits || '');
      setBalance(params.balance || '');
    }
  }, [params]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Por favor ingresa un nombre para la cuenta.');
      return;
    }
    if (!lastDigits.trim() || lastDigits.length !== 4 || isNaN(lastDigits)) {
      Alert.alert('Error', 'Los últimos dígitos deben ser exactamente 4 números.');
      return;
    }

    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/bank-accounts/${params.id}`, {
          name: name.trim(),
          bank_name: selectedBank.name,
          last_digits: lastDigits.trim()
        });
        Alert.alert('Éxito', 'Cuenta bancaria actualizada correctamente.', [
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
          Alert.alert('Error', 'Por favor ingresa un saldo inicial válido.');
          setLoading(false);
          return;
        }

        await api.post('/bank-accounts', {
          name: name.trim(),
          bank_name: selectedBank.name,
          last_digits: lastDigits.trim(),
          balance: numericBalance
        });
        Alert.alert('Éxito', 'Cuenta bancaria agregada correctamente.', [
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
      console.error('Error saving bank account:', error);
      Alert.alert('Error', error.message || 'No se pudo guardar la cuenta bancaria.');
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>{isEdit ? 'Editar Cuenta' : 'Agregar Cuenta'}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        {/* Account Name */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Alias de la Cuenta *</Text>
          <TextInput
  keyboardAppearance={colors.isDark ? 'dark' : 'light'}
            style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            value={name}
            onChangeText={setName}
            placeholder="Ej. Nómina, Ahorros"
            placeholderTextColor="#94a3b8"
          />
        </View>

        {/* Bank Selection Dropdown */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Banco Emisor *</Text>
          <TouchableOpacity 
            style={[styles.dropdownSelector, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}
            onPress={() => setShowBankDropdown(!showBankDropdown)}
            activeOpacity={0.8}
          >
            <Text style={[styles.dropdownSelectorText, { color: colors.text }]}>{selectedBank.name}</Text>
            <Ionicons name={showBankDropdown ? "chevron-up" : "chevron-down"} size={16} color={colors.subtext} />
          </TouchableOpacity>

          {showBankDropdown && (
            <View style={[styles.dropdownContainer, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              {BANKS.map((b) => (
                <TouchableOpacity 
                  key={b.id} 
                  style={[
                    styles.dropdownItem,
                    { borderBottomColor: colors.border },
                    selectedBank.id === b.id && styles.dropdownItemActive
                  ]}
                  onPress={() => {
                    setSelectedBank(b);
                    setShowBankDropdown(false);
                  }}
                >
                  <Text style={[
                    styles.dropdownItemText,
                    { color: colors.text },
                    selectedBank.id === b.id && styles.dropdownItemTextActive
                  ]}>{b.name}</Text>
                  {selectedBank.id === b.id && (
                    <Ionicons name="checkmark-sharp" size={16} color="#FB00FF" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Last Digits */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Últimos 4 Dígitos de Cuenta *</Text>
          <TextInput
  keyboardAppearance={colors.isDark ? 'dark' : 'light'}
            style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            value={lastDigits}
            onChangeText={(val) => setLastDigits(val.replace(/[^0-9]/g, '').substring(0, 4))}
            placeholder="Ej. 1234"
            placeholderTextColor={colors.subtext}
            keyboardType="number-pad"
            maxLength={4}
          />
        </View>

        {/* Balance (Only visible when creating a new account) */}
        {!isEdit && (
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Saldo Inicial ($) *</Text>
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
            <Text style={styles.saveButtonText}>{isEdit ? 'Guardar Cambios' : 'Guardar Cuenta'}</Text>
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
  dropdownSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dropdownSelectorText: {
    fontSize: 15,
    color: '#0f172a',
    fontWeight: '500',
  },
  dropdownContainer: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    marginTop: 6,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dropdownItemActive: {
    borderWidth: 1,
    borderColor: '#FB00FF',
    borderRadius: 8,
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#334155',
  },
  dropdownItemTextActive: {
    color: '#FB00FF',
    fontWeight: '700',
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
