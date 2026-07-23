import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  Platform,
  Alert,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/context/ThemeContext';
import { supabase } from '../../src/lib/supabase';
import { useLanguage } from '../../src/context/LanguageContext';

let GoogleSignin = null;
let statusCodes = {};

try {
  const googleModule = require('@react-native-google-signin/google-signin');
  GoogleSignin = googleModule.GoogleSignin;
  statusCodes = googleModule.statusCodes || {};
  if (GoogleSignin && typeof GoogleSignin.configure === 'function') {
    GoogleSignin.configure({
      scopes: ['https://www.googleapis.com/auth/userinfo.email', 'https://www.googleapis.com/auth/userinfo.profile'],
      iosClientId: '135513074012-46veftktba393418oj1gu9f7ljn7j72m.apps.googleusercontent.com',
      webClientId: '135513074012-aedvaaqkvndrphrp6saffa8odlc5sgat.apps.googleusercontent.com',
    });
  }
} catch (e) {
  console.log('GoogleSignin disabled or running in Expo Go:', e.message);
}

export default function LoginScreen() {
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  
  // Usamos blanco puro o negro puro para igualar el fondo sólido de la imagen del logo
  const screenBg = isDark ? '#000000' : '#ffffff';
  
  // States for Email Form
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [identifier, setIdentifier] = useState(''); // Email o Username
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!identifier.trim() || !password.trim()) {
      Alert.alert(t('login.incompleteFields'), t('login.incompleteMsg'));
      return;
    }

    setLoading(true);
    let email = identifier.trim();

    try {
      // Si el identificador no tiene '@', asumimos que es un nombre de usuario
      if (!email.includes('@')) {
        const cleanUsername = email;
        const apiBase = process.env.EXPO_PUBLIC_API_URL;
        
        const response = await fetch(`${apiBase}/auth/email-by-username/${cleanUsername}`);
        if (!response.ok) {
          throw new Error('Usuario no encontrado en la base de datos.');
        }
        
        const data = await response.json();
        if (!data.email) {
          throw new Error('No se pudo resolver el correo del usuario.');
        }
        email = data.email;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      
    } catch (error) {
      console.error('Error de login:', error);
      Alert.alert(t('login.loginError'), error.message || t('login.invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      if (!GoogleSignin || typeof GoogleSignin.hasPlayServices !== 'function') {
        Alert.alert('Expo Go', 'El inicio de sesión nativo con Google requiere una app instalada (Build de Desarrollo), no está disponible en la app genérica Expo Go. Por favor inicia sesión con correo y contraseña.');
        return;
      }
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      
      // userInfo may contain idToken
      const idToken = userInfo.data ? userInfo.data.idToken : userInfo.idToken;

      if (!idToken) {
        throw new Error('No ID token present. Asegúrate de configurar el Web Client ID en el código.');
      }

      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: idToken,
      });

      if (error) throw error;
      
      Alert.alert(t('login.success'), t('login.googleSuccess'));
    } catch (error) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        // user cancelled the login flow
        console.log('Login cancelled');
      } else if (error.code === statusCodes.IN_PROGRESS) {
        // operation (e.g. sign in) is in progress already
        console.log('Login in progress');
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        // play services not available or outdated
        Alert.alert('Error', t('login.playServicesError'));
      } else {
        console.error(error);
        Alert.alert(t('login.googleError'), error.message || t('login.googleErrorMsg'));
      }
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={[styles.container, { backgroundColor: screenBg }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      
      {/* Center Area */}
      <View style={styles.centerArea}>
        <Image 
          source={isDark ? require('../../assets/viatigoapplogo.png') : require('../../assets/logoviatigoblanco.png')} 
          style={styles.logoImage} 
          resizeMode="contain" 
        />
        <Text style={[styles.brandName, { color: colors.text }]}>ViatiGo</Text>
      </View>

      {/* Bottom Section */}
      <View style={styles.bottomSection}>
        <Text style={[styles.title, { color: colors.text }]}>{t('login.welcome')}</Text>
        <Text style={[styles.subtitle, { color: colors.subtext }]}>{t('login.subtitle')}</Text>

        <View style={styles.buttonsContainer}>
          {!showEmailForm ? (
            <>
              {/* Continue with Email Button (Primary) */}
              <TouchableOpacity 
                style={[
                  styles.primaryButton, 
                  { backgroundColor: colors.text }
                ]}
                activeOpacity={0.8}
                onPress={() => setShowEmailForm(true)}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="mail-outline" size={20} color={colors.bg} style={styles.buttonIcon} />
                  <Text style={[
                    styles.primaryButtonText, 
                    { color: colors.bg }
                  ]}>
                    {t('login.continueEmail')}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Continue with Apple Button */}
              <TouchableOpacity 
                style={[
                  styles.secondaryButton, 
                  { backgroundColor: isDark ? '#1e293b' : '#f1f5f9' }
                ]}
                activeOpacity={0.8}
                onPress={() => Alert.alert('Próximamente', 'Login con Apple')}
              >
                <Ionicons name="logo-apple" size={20} color={colors.text} style={styles.buttonIcon} />
                <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
                  {t('login.continueApple')}
                </Text>
              </TouchableOpacity>

              {/* Continue with Google Button */}
              <TouchableOpacity 
                style={[
                  styles.secondaryButton, 
                  { backgroundColor: isDark ? '#1e293b' : '#f1f5f9' }
                ]}
                activeOpacity={0.8}
                onPress={handleGoogleLogin}
              >
                <Ionicons name="logo-google" size={20} color={colors.text} style={styles.buttonIcon} />
                <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
                  {t('login.continueGoogle')}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.emailFormContainer}>
              <TouchableOpacity 
                style={styles.backToOptionsButton} 
                onPress={() => setShowEmailForm(false)}
              >
                <Ionicons name="arrow-back" size={20} color={colors.text} />
                <Text style={[styles.backToOptionsText, { color: colors.text }]}>{t('login.backToOptions')}</Text>
              </TouchableOpacity>

              <View style={styles.formHeader}>
                <Text style={[styles.formTitle, { color: colors.text }]}>{t('login.loginTitle')}</Text>
                <Text style={[styles.formSubtitle, { color: colors.subtext }]}>{t('login.loginSubtitle')}</Text>
              </View>

              {/* Email / Username Input */}
              <View style={styles.inputContainer}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>{t('login.emailLabel')}</Text>
                <View style={[styles.inputWrapper, { backgroundColor: isDark ? '#1e293b' : '#f8fafc', borderColor: colors.border }]}>
                  <Ionicons name="person-outline" size={20} color={colors.subtext} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    keyboardAppearance={isDark ? 'dark' : 'light'}
                    placeholder={t('login.emailPlaceholder')}
                    placeholderTextColor="#94a3b8"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={identifier}
                    onChangeText={setIdentifier}
                  />
                </View>
              </View>

              {/* Password Input */}
              <View style={styles.inputContainer}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>{t('login.passwordLabel')}</Text>
                <View style={[styles.inputWrapper, { backgroundColor: isDark ? '#1e293b' : '#f8fafc', borderColor: colors.border }]}>
                  <Ionicons name="lock-closed-outline" size={20} color={colors.subtext} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    keyboardAppearance={isDark ? 'dark' : 'light'}
                    placeholder="••••••••"
                    placeholderTextColor={colors.subtext}
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                    autoCapitalize="none"
                  />
                </View>
                <TouchableOpacity style={styles.forgotPasswordContainer}>
                  <Text style={styles.forgotPasswordText}>{t('login.forgotPassword')}</Text>
                </TouchableOpacity>
              </View>

              {/* Login Button */}
              <TouchableOpacity 
                style={[styles.loginButton, { backgroundColor: '#FB00FF' }]} 
                onPress={handleLogin}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.loginButtonText}>{t('login.enterButton')}</Text>
                )}
              </TouchableOpacity>

              {/* Register Link */}
              <View style={styles.registerContainer}>
                <Text style={[styles.registerText, { color: colors.subtext }]}>
                  {t('login.noAccount')}
                  <Text style={styles.registerLink}>{t('login.signUp')}</Text>
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Footer Terms */}
        <Text style={[styles.footerText, { color: colors.subtext }]}>
          By pressing on "Continue with..." you agree{'\n'}
          to our <Text style={[styles.linkText, { color: colors.text }]}>Terms of Service</Text> and <Text style={[styles.linkText, { color: colors.text }]}>Privacy Policy</Text>
        </Text>
      </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  topIconContainer: {
    alignItems: 'center',
    marginTop: 10,
  },
  iconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoImage: {
    width: '100%',
    height: 180, // Reducido un poco para dar espacio al texto
    maxHeight: 200,
    marginBottom: 16,
  },
  brandName: {
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  bottomSection: {
    paddingBottom: Platform.OS === 'ios' ? 20 : 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 36,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    marginBottom: 32,
    textAlign: 'center',
  },
  buttonsContainer: {
    width: '100%',
    gap: 16,
    marginBottom: 32,
  },
  primaryButton: {
    width: '100%',
    paddingVertical: 18,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  secondaryButton: {
    width: '100%',
    paddingVertical: 18,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginRight: 8,
    marginBottom: 2,
  },
  secondaryButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  emailFormContainer: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    flex: 1,
    fontSize: 16,
    height: '100%',
  },
  backToOptionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backToOptionsText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 4,
  },
  formHeader: {
    marginBottom: 32,
  },
  formTitle: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  formSubtitle: {
    fontSize: 15,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 56,
  },
  inputIcon: {
    marginRight: 12,
  },
  forgotPasswordContainer: {
    alignItems: 'flex-end',
    marginTop: 12,
  },
  forgotPasswordText: {
    color: '#FB00FF',
    fontWeight: '600',
  },
  loginButton: {
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  loginButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  registerContainer: {
    alignItems: 'center',
    marginTop: 24,
  },
  registerText: {
    fontSize: 14,
  },
  registerLink: {
    color: '#FB00FF',
    fontWeight: '700',
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  linkText: {
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
