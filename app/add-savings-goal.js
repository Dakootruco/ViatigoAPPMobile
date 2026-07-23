import React, { useState } from 'react';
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

const COLORS = [
  { value: '#FB00FF', label: 'Morado' },
  { value: '#3b82f6', label: 'Azul' },
  { value: '#10b981', label: 'Verde' },
  { value: '#f59e0b', label: 'Naranja' },
  { value: '#ef4444', label: 'Rojo' }
];

export default function AddSavingsGoalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const isEditing = !!params.id;
  const goalId = params.id;

  const { isDark, colors } = useTheme();
  const [name, setName] = useState(params.name || '');
  const [targetAmount, setTargetAmount] = useState(params.target_amount ? String(params.target_amount) : '');
  const [currentAmount, setCurrentAmount] = useState(params.current_amount ? String(params.current_amount) : '');
  const [colorTheme, setColorTheme] = useState(params.color_theme || COLORS[0].value);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Por favor ingresa un nombre para tu meta de ahorro.');
      return;
    }

    const numericTarget = targetAmount.trim() ? parseFloat(targetAmount.replace(',', '.')) : 0;
    if (isNaN(numericTarget) || numericTarget <= 0) {
      Alert.alert('Error', 'Por favor ingresa una meta de ahorro total válida mayor a 0.');
      return;
    }

    const numericCurrent = currentAmount.trim() ? parseFloat(currentAmount.replace(',', '.')) : 0;
    if (isNaN(numericCurrent) || numericCurrent < 0) {
      Alert.alert('Error', 'Por favor ingresa un saldo de ahorro actual válido mayor o igual a 0.');
      return;
    }

    if (numericCurrent > numericTarget) {
      Alert.alert('Advertencia', 'El monto actual de ahorro excede tu meta total.');
    }

    setLoading(true);
    try {
      if (isEditing) {
        await api.put(`/savings-goals/${goalId}`, {
          name: name.trim(),
          target_amount: numericTarget,
          current_amount: numericCurrent,
          color_theme: colorTheme
        });
      } else {
        await api.post('/savings-goals', {
          name: name.trim(),
          target_amount: numericTarget,
          current_amount: numericCurrent,
          color_theme: colorTheme
        });
      }

      Alert.alert('Éxito', isEditing ? 'Meta de ahorro actualizada correctamente.' : 'Meta de ahorro creada correctamente.', [
        { text: 'OK', onPress: () => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/(tabs)/home');
          }
        }}
      ]);
    } catch (error) {
      console.error('Error saving savings goal:', error);
      Alert.alert('Error', error.message || 'No se pudo guardar la meta de ahorro.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      '¿Eliminar Plan de Ahorro?',
      '¿Estás seguro de que deseas eliminar este objetivo de ahorro?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await api.delete(`/savings-goals/${goalId}`);
              Alert.alert('Éxito', 'Plan de ahorro eliminado correctamente.', [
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
              console.error('Error deleting savings goal:', error);
              Alert.alert('Error', error.message || 'No se pudo eliminar el plan de ahorro.');
            } finally {
              setDeleting(false);
            }
          }
        }
      ]
    );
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
              router.replace('/(tabs)/home');
            }
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {isEditing ? 'Editar Plan de Ahorro' : 'Plan de Ahorro'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        {/* Goal Name */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Nombre de la Meta *</Text>
          <TextInput
            keyboardAppearance={colors.isDark ? 'dark' : 'light'}
            style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            value={name}
            onChangeText={setName}
            placeholder="Ej. Vacaciones de Verano, Enganche de Auto"
            placeholderTextColor={colors.subtext}
          />
        </View>

        {/* Target Amount */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Meta de Ahorro Total ($) *</Text>
          <TextInput
            keyboardAppearance={colors.isDark ? 'dark' : 'light'}
            style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            value={targetAmount}
            onChangeText={setTargetAmount}
            placeholder="0.00"
            placeholderTextColor={colors.subtext}
            keyboardType="numeric"
          />
        </View>

        {/* Current Amount */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Ahorro Inicial / Actual ($)</Text>
          <TextInput
            keyboardAppearance={colors.isDark ? 'dark' : 'light'}
            style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            value={currentAmount}
            onChangeText={setCurrentAmount}
            placeholder="0.00 (Opcional)"
            placeholderTextColor={colors.subtext}
            keyboardType="numeric"
          />
        </View>

        {/* Color Theme Selector */}
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Color Temático</Text>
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
          disabled={loading || deleting}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={styles.saveButtonText}>
              {isEditing ? 'Actualizar Plan' : 'Crear Plan'}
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
            disabled={loading || deleting}
            activeOpacity={0.8}
          >
            {deleting ? (
              <ActivityIndicator color="#ef4444" size="small" />
            ) : (
              <>
                <Ionicons name="trash-outline" size={18} color="#ef4444" style={{ marginRight: 8 }} />
                <Text style={styles.deleteButtonText}>Eliminar Plan de Ahorro</Text>
              </>
            )}
          </TouchableOpacity>
        )}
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
