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

export default function AddBudgetScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const isEditing = !!params.id;
  const budgetId = params.id;

  const { isDark, colors } = useTheme();
  const [categories, setCategories] = useState([]);
  const [selectedCatId, setSelectedCatId] = useState(params.category_id ? parseInt(params.category_id, 10) : null);
  const [showCatDropdown, setShowCatDropdown] = useState(false);
  const [amount, setAmount] = useState(params.limit_amount ? String(params.limit_amount) : '');
  const [loadingCats, setLoadingCats] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await api.get('/categories');
        // Filtrar categorías que sean de tipo gasto ('expense')
        const expenseCats = (data || []).filter(c => c.type === 'expense');
        setCategories(expenseCats);
        if (params.category_id) {
          setSelectedCatId(parseInt(params.category_id, 10));
        } else if (expenseCats.length > 0 && !selectedCatId) {
          setSelectedCatId(expenseCats[0].id);
        }
        if (params.limit_amount && !amount) {
          setAmount(String(params.limit_amount));
        }
      } catch (error) {
        console.error('Error loading categories:', error);
        Alert.alert('Error', 'No se pudieron cargar las categorías de gastos.');
      } finally {
        setLoadingCats(false);
      }
    };
    loadCategories();
  }, []);

  const handleSave = async () => {
    if (!selectedCatId) {
      Alert.alert('Error', 'Por favor selecciona una categoría.');
      return;
    }
    const numericAmount = amount.trim() ? parseFloat(amount.replace(',', '.')) : 0;
    if (isNaN(numericAmount) || numericAmount <= 0) {
      Alert.alert('Error', 'Por favor ingresa un límite de presupuesto válido mayor a 0.');
      return;
    }

    setSaving(true);
    try {
      await api.post('/budgets', {
        category_id: selectedCatId,
        limit_amount: numericAmount
      });

      Alert.alert('Éxito', isEditing ? 'Límite de presupuesto actualizado correctamente.' : 'Límite de presupuesto guardado correctamente.', [
        { text: 'OK', onPress: () => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/(tabs)/home');
          }
        }}
      ]);
    } catch (error) {
      console.error('Error setting budget:', error);
      Alert.alert('Error', error.message || 'No se pudo guardar el presupuesto.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      '¿Eliminar Presupuesto?',
      '¿Estás seguro de que deseas eliminar este límite de presupuesto?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await api.delete(`/budgets/${budgetId}`);
              Alert.alert('Éxito', 'Presupuesto eliminado correctamente.', [
                {
                  text: 'OK',
                  onPress: () => {
                    if (router.canGoBack()) {
                      router.back();
                    } else {
                      router.replace('/(tabs)/home');
                    }
                  }
                }
              ]);
            } catch (error) {
              console.error('Error deleting budget:', error);
              Alert.alert('Error', error.message || 'No se pudo eliminar el presupuesto.');
            } finally {
              setDeleting(false);
            }
          }
        }
      ]
    );
  };

  const selectedCat = categories.find(c => c.id === selectedCatId);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={[styles.headerRow, { backgroundColor: colors.isDark ? colors.bg : '#ffffff', borderBottomColor: colors.border }]}>
        <TouchableOpacity 
          style={[styles.backButton, { backgroundColor: colors.buttonNonPinkBg }]}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)/home');
            }
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {isEditing ? 'Editar Límite' : 'Límite de Presupuesto'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {loadingCats ? (
        <View style={[styles.loadingContainer, { backgroundColor: colors.bg }]}>
          <ActivityIndicator size="large" color="#FB00FF" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          {/* Category Dropdown */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Categoría de Gasto *</Text>
            <TouchableOpacity 
              style={[styles.dropdownSelector, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}
              onPress={() => setShowCatDropdown(!showCatDropdown)}
              activeOpacity={0.8}
            >
              <View style={styles.selectedCatRow}>
                {selectedCat && (
                  <View style={[styles.catDot, { backgroundColor: selectedCat.color || '#FB00FF' }]} />
                )}
                <Text style={[styles.dropdownSelectorText, { color: colors.text }]}>
                  {selectedCat ? selectedCat.name : 'Selecciona una categoría'}
                </Text>
              </View>
              <Ionicons name={showCatDropdown ? "chevron-up" : "chevron-down"} size={16} color={colors.subtext} />
            </TouchableOpacity>

            {showCatDropdown && (
              <View style={[styles.dropdownContainer, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                {categories.map((c) => (
                  <TouchableOpacity 
                    key={c.id} 
                    style={[
                      styles.dropdownItem,
                      { borderBottomColor: colors.border },
                      selectedCatId === c.id && styles.dropdownItemActive
                    ]}
                    onPress={() => {
                      setSelectedCatId(c.id);
                      setShowCatDropdown(false);
                    }}
                  >
                    <View style={styles.selectedCatRow}>
                      <View style={[styles.catDot, { backgroundColor: c.color || '#FB00FF' }]} />
                      <Text style={[
                        styles.dropdownItemText,
                        { color: colors.text },
                        selectedCatId === c.id && styles.dropdownItemTextActive
                      ]}>{c.name}</Text>
                    </View>
                    {selectedCatId === c.id && (
                      <Ionicons name="checkmark-sharp" size={16} color={colors.text} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Amount Limit */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Monto Límite Mensual ($) *</Text>
            <TextInput
              keyboardAppearance={colors.isDark ? 'dark' : 'light'}
              style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor="#94a3b8"
              keyboardType="numeric"
            />
          </View>

          {/* Save Button */}
          <TouchableOpacity 
            style={styles.saveButton} 
            onPress={handleSave} 
            disabled={saving || deleting}
            activeOpacity={0.8}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={styles.saveButtonText}>
                {isEditing ? 'Actualizar Límite' : 'Guardar Límite'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Delete Button (if editing) */}
          {isEditing && (
            <TouchableOpacity 
              style={[
                styles.deleteButton,
                { 
                  backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : 'rgba(239, 68, 68, 0.05)', 
                  borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fee2e2' 
                }
              ]} 
              onPress={handleDelete} 
              disabled={saving || deleting}
              activeOpacity={0.8}
            >
              {deleting ? (
                <ActivityIndicator color="#ef4444" size="small" />
              ) : (
                <>
                  <Ionicons name="trash-outline" size={18} color="#ef4444" style={{ marginRight: 8 }} />
                  <Text style={styles.deleteButtonText}>Eliminar Presupuesto</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </ScrollView>
      )}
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
  selectedCatRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  catDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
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
  deleteButton: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#ef4444',
    backgroundColor: 'rgba(239, 68, 68, 0.03)',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  deleteButtonText: {
    color: '#ef4444',
    fontSize: 15,
    fontWeight: '700',
  },
});
