import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Vibration } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';;
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../src/context/ThemeContext';
import * as LocalAuthentication from 'expo-local-authentication';

export default function SetupPinScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState('create'); // 'create' | 'confirm'
  const [errorMsg, setErrorMsg] = useState('');
  
  const PIN_LENGTH = 4;

  const handleKeyPress = (val) => {
    setErrorMsg('');
    if (step === 'create') {
      if (pin.length < PIN_LENGTH) {
        const newPin = pin + val;
        setPin(newPin);
        if (newPin.length === PIN_LENGTH) {
          setTimeout(() => setStep('confirm'), 300);
        }
      }
    } else {
      if (confirmPin.length < PIN_LENGTH) {
        const newConfirm = confirmPin + val;
        setConfirmPin(newConfirm);
        if (newConfirm.length === PIN_LENGTH) {
          if (newConfirm === pin) {
            handleSavePin(newConfirm);
          } else {
            Vibration.vibrate(50);
            setErrorMsg('Los códigos no coinciden. Intenta de nuevo.');
            setConfirmPin('');
            setPin('');
            setStep('create');
          }
        }
      }
    }
  };

  const handleDelete = () => {
    if (step === 'create') {
      setPin(prev => prev.slice(0, -1));
    } else {
      setConfirmPin(prev => prev.slice(0, -1));
    }
  };

  const handleSavePin = async (finalPin) => {
    try {
      await AsyncStorage.setItem('settings_pin', finalPin);
      router.back();
    } catch (e) {
      console.error(e);
      setErrorMsg('Error al guardar el PIN.');
    }
  };

  const currentVal = step === 'create' ? pin : confirmPin;
  
  const renderDots = () => {
    let dots = [];
    for (let i = 0; i < PIN_LENGTH; i++) {
      const isFilled = i < currentVal.length;
      dots.push(
        <View 
          key={i} 
          style={[
            styles.dot, 
            { backgroundColor: isFilled ? colors.primary : colors.inputBg },
            isFilled && styles.dotFilled
          ]} 
        />
      );
    }
    return <View style={styles.dotsContainer}>{dots}</View>;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>
          {step === 'create' ? 'Crea tu código de inicio' : 'Confirma tu código'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.inputArea}>
          {renderDots()}
          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
        </View>

        <View style={styles.keypad}>
          {/* Row 1 */}
          <View style={styles.keyRow}>
            <TouchableOpacity style={styles.keyBtn} onPress={() => handleKeyPress('1')}>
              <Text style={[styles.keyText, { color: colors.text }]}>1</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.keyBtn} onPress={() => handleKeyPress('2')}>
              <Text style={[styles.keyText, { color: colors.text }]}>2</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.keyBtn} onPress={() => handleKeyPress('3')}>
              <Text style={[styles.keyText, { color: colors.text }]}>3</Text>
            </TouchableOpacity>
          </View>
          {/* Row 2 */}
          <View style={styles.keyRow}>
            <TouchableOpacity style={styles.keyBtn} onPress={() => handleKeyPress('4')}>
              <Text style={[styles.keyText, { color: colors.text }]}>4</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.keyBtn} onPress={() => handleKeyPress('5')}>
              <Text style={[styles.keyText, { color: colors.text }]}>5</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.keyBtn} onPress={() => handleKeyPress('6')}>
              <Text style={[styles.keyText, { color: colors.text }]}>6</Text>
            </TouchableOpacity>
          </View>
          {/* Row 3 */}
          <View style={styles.keyRow}>
            <TouchableOpacity style={styles.keyBtn} onPress={() => handleKeyPress('7')}>
              <Text style={[styles.keyText, { color: colors.text }]}>7</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.keyBtn} onPress={() => handleKeyPress('8')}>
              <Text style={[styles.keyText, { color: colors.text }]}>8</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.keyBtn} onPress={() => handleKeyPress('9')}>
              <Text style={[styles.keyText, { color: colors.text }]}>9</Text>
            </TouchableOpacity>
          </View>
          {/* Row 4 */}
          <View style={styles.keyRow}>
            <View style={styles.keyBtn} />
            <TouchableOpacity style={styles.keyBtn} onPress={() => handleKeyPress('0')}>
              <Text style={[styles.keyText, { color: colors.text }]}>0</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.keyBtn} onPress={handleDelete}>
              <Ionicons name="backspace-outline" size={28} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  closeBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: 40,
  },
  inputArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  dotFilled: {
    shadowColor: '#FB00FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 5,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    marginTop: 10,
  },
  keypad: {
    paddingHorizontal: 40,
    gap: 20,
  },
  keyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  keyBtn: {
    width: 70,
    height: 70,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 35,
  },
  keyText: {
    fontSize: 28,
    fontWeight: '600',
  }
});
