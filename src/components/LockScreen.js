import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  SafeAreaView, 
  Vibration 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import * as LocalAuthentication from 'expo-local-authentication';

export default function LockScreen({ onUnlock }) {
  const { colors, isDark } = useTheme();
  
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [storedPin, setStoredPin] = useState('');
  const [faceIdEnabled, setFaceIdEnabled] = useState(false);
  
  const PIN_LENGTH = 4;

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const savedPin = await AsyncStorage.getItem('settings_pin');
        if (savedPin) setStoredPin(savedPin);

        const savedFaceId = await AsyncStorage.getItem('settings_faceId');
        if (savedFaceId === 'true') {
          setFaceIdEnabled(true);
          // Auto-trigger biometric on mount
          setTimeout(handleBiometricAuth, 500);
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadSettings();
  }, []);

  const handleBiometricAuth = async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      
      if (hasHardware && isEnrolled) {
        try {
          const result = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Desbloquea Viatigo',
            fallbackLabel: 'Usar PIN',
            disableDeviceFallback: true,
          });

          if (result.success) {
            onUnlock();
          } else {
            if (result.error === 'user_cancel' || result.error === 'system_cancel') {
              setErrorMsg('No pudimos verificar mediante Face ID. Por favor ingresa tu PIN.');
            } else {
              setErrorMsg('Error de biometría. Usa tu PIN.');
            }
          }
        } catch (authErr) {
          setErrorMsg('Error de biometría. Usa tu PIN.');
        }
      }
    } catch (e) {
      console.error(e);
      setErrorMsg(e.message || String(e));
    }
  };

  const handleKeyPress = (val) => {
    setErrorMsg('');
    if (pin.length < PIN_LENGTH) {
      const newPin = pin + val;
      setPin(newPin);
      
      if (newPin.length === PIN_LENGTH) {
        if (newPin === storedPin) {
          onUnlock();
        } else {
          Vibration.vibrate(50);
          setErrorMsg('Código incorrecto.');
          setTimeout(() => setPin(''), 500);
        }
      }
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
  };
  
  const renderDots = () => {
    let dots = [];
    for (let i = 0; i < PIN_LENGTH; i++) {
      const isFilled = i < pin.length;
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
        <Text style={[styles.title, { color: colors.text }]}>Ingresa tu clave</Text>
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
            {faceIdEnabled ? (
              <TouchableOpacity style={styles.keyBtn} onPress={handleBiometricAuth}>
                <Ionicons name="scan-outline" size={32} color={colors.text} />
              </TouchableOpacity>
            ) : (
              <View style={styles.keyBtn} />
            )}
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
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 99999,
  },
  header: {
    alignItems: 'center',
    paddingTop: 40,
  },
  title: {
    fontSize: 20,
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
    width: 18,
    height: 18,
    borderRadius: 9,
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
    fontSize: 32,
    fontWeight: '600',
  }
});
