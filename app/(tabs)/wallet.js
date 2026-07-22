import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  ActivityIndicator, 
  RefreshControl,
  TouchableOpacity,
  Dimensions,
  Platform,
  Alert,
  LayoutAnimation,
  UIManager
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { Image } from 'react-native'; // Importar el componente Image
import { useRouter, useFocusEffect } from 'expo-router'; // Importar useRouter y useFocusEffect
import { api } from '../../src/lib/api';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';

const { width } = Dimensions.get('window');

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// SIM Chip component for credit card mockup
const CardChip = () => (
  <View style={styles.cardChip}>
    <View style={styles.chipLineHorizontal} />
    <View style={styles.chipLineVertical} />
    <View style={styles.chipInnerSquare} />
  </View>
);

// --- Logos de Bancos vectorizados en SVG para alto rendimiento y nitidez ---

const BanreservasLogo = () => (
  <View style={styles.logoBadgeContainer}>
    <Image 
      source={require('../../assets/reservas.png')} 
      style={styles.logoImage} 
      resizeMode="cover" 
    />
  </View>
);

const SantanderLogo = () => (
  <View style={styles.logoBadgeContainer}>
    <Svg width="22" height="22" viewBox="0 0 100 100">
      {/* Llama de Santander */}
      <Path d="M50 12 C35 28 22 44 22 60 C22 76 34 88 50 88 C66 88 78 76 78 60 C78 44 65 28 50 12 Z" fill="#ffffff" />
      <Path d="M50 32 C43 42 35 52 35 62 C35 70 41 76 50 76 C59 76 65 70 65 62 C65 52 57 42 50 32 Z" fill="#ec0000" />
    </Svg>
  </View>
);

const BancoDeChileLogo = () => (
  <View style={styles.logoBadgeContainer}>
    <Text style={styles.chileLogoText}>Ch</Text>
  </View>
);

const BancoEstadoLogo = () => (
  <View style={[styles.logoBadgeContainer, { backgroundColor: '#ffffff' }]}>
    <Ionicons name="logo-octocat" size={20} color="#ff5000" />
  </View>
);

const BciLogo = () => (
  <View style={styles.logoBadgeContainer}>
    <Text style={styles.bciLogoText}>Bci</Text>
  </View>
);

const BancoPopularLogo = () => (
  <View style={styles.logoBadgeContainer}>
    <Image 
      source={require('../../assets/popular.png')} 
      style={styles.logoImage} 
      resizeMode="cover" 
    />
  </View>
);

const BhdLogo = () => (
  <View style={styles.logoBadgeContainer}>
    <Image 
      source={require('../../assets/bhd.png')} 
      style={styles.logoImage} 
      resizeMode="cover" 
    />
  </View>
);

const QikLogo = () => (
  <View style={styles.logoBadgeContainer}>
    <Image 
      source={require('../../assets/qik.png')} 
      style={styles.logoImage} 
      resizeMode="cover" 
    />
  </View>
);

const GenericLogo = () => (
  <View style={[styles.logoBadgeContainer, { backgroundColor: '#334155' }]}>
    <Ionicons name="business-outline" size={18} color="#ffffff" />
  </View>
);

const renderBankLogo = (type) => {
  switch (type) {
    case 'banreservas':
      return <BanreservasLogo />;
    case 'santander':
      return <SantanderLogo />;
    case 'chile':
      return <BancoDeChileLogo />;
    case 'estado':
      return <BancoEstadoLogo />;
    case 'bci':
      return <BciLogo />;
    case 'popular':
      return <BancoPopularLogo />;
    case 'bhd':
      return <BhdLogo />;
    case 'qik':
      return <QikLogo />;
    default:
      return <GenericLogo />;
  }
};

const getBankConfig = (bankName) => {
  const name = (bankName || '').toLowerCase();
  if (name.includes('reservas') || name.includes('banreservas')) {
    return {
      name: 'BANRESERVAS',
      logoType: 'banreservas',
      bgColor: '#002F75',
    };
  }
  if (name.includes('santander')) {
    return {
      name: 'SANTANDER',
      logoType: 'santander',
      bgColor: '#ec0000',
    };
  }
  if (name.includes('chile') || name.includes('edwards')) {
    return {
      name: 'BANCO DE CHILE',
      logoType: 'chile',
      bgColor: '#0c2440',
    };
  }
  if (name.includes('estado')) {
    return {
      name: 'BANCOESTADO',
      logoType: 'estado',
      bgColor: '#ff5000',
    };
  }
  if (name.includes('bci')) {
    return {
      name: 'BCI',
      logoType: 'bci',
      bgColor: '#0033a0',
    };
  }
  if (name.includes('popular')) {
    return {
      name: 'BANCO POPULAR',
      logoType: 'popular',
      bgColor: '#005691',
    };
  }
  if (name.includes('bhd') || name.includes('leon')) {
    return {
      name: 'BHD LEÓN',
      logoType: 'bhd',
      bgColor: '#008b47',
    };
  }
  if (name.includes('qik')) {
    return {
      name: 'QIK BANCO DIGITAL',
      logoType: 'qik',
      bgColor: '#4c1d95',
    };
  }
  return {
    name: bankName ? bankName.toUpperCase() : 'CUENTA BANCARIA',
    logoType: 'generic',
    bgColor: '#1e293b',
  };
};

export default function WalletScreen() {
  const router = useRouter();
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creditCards, setCreditCards] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [activeTab, setActiveTab] = useState('bank');
  
  const [activeCardId, setActiveCardId] = useState(null);

  const orderedCards = React.useMemo(() => {
    if (!creditCards.length) return [];
    const active = creditCards.find(c => c.id === activeCardId) || creditCards[0];
    const others = creditCards.filter(c => c.id !== active.id);
    return [active, ...others];
  }, [creditCards, activeCardId]);

  const handleCardPress = (cardId) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveCardId(cardId);
  };

  const fetchData = async () => {
    try {
      const cards = await api.get('/credit-cards');
      const banks = await api.get('/bank-accounts');
      setCreditCards(cards || []);
      setBankAccounts(banks || []);
    } catch (error) {
      console.error('Error loading wallet data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleEditBankAccount = (bank) => {
    router.push({
      pathname: '/add-bank-account',
      params: {
        id: bank.id,
        name: bank.name,
        bank_name: bank.bank_name,
        last_digits: bank.last_digits,
        balance: String(bank.balance)
      }
    });
  };

  const confirmDeleteBankAccount = (bank) => {
    Alert.alert(
      '¿Eliminar cuenta bancaria?',
      `Esta acción eliminará de forma permanente la cuenta "${bank.name}" (${bank.bank_name}). Las transacciones asociadas también podrían verse afectadas.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await api.delete(`/bank-accounts/${bank.id}`);
              Alert.alert('Éxito', 'La cuenta ha sido eliminada.');
              fetchData();
            } catch (err) {
              Alert.alert('Error', err.message || 'No se pudo eliminar la cuenta bancaria.');
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleEditCreditCard = (card) => {
    router.push({
      pathname: '/add-credit-card',
      params: {
        id: card.id,
        card_name: card.card_name,
        bank: card.bank,
        brand: card.brand,
        last_digits: card.last_digits,
        balance: String(card.balance),
        color_theme: card.color_theme
      }
    });
  };

  const handleDeleteCreditCard = (card) => {
    Alert.alert(
      '¿Eliminar tarjeta de crédito?',
      `Esta acción eliminará de forma permanente la tarjeta "${card.card_name}" de ${card.bank}.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await api.delete(`/credit-cards/${card.id}`);
              Alert.alert('Éxito', 'La tarjeta ha sido eliminada.');
              fetchData();
            } catch (err) {
              Alert.alert('Error', err.message || 'No se pudo eliminar la tarjeta de crédito.');
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const formatCurrency = (val) => {
    if (val === undefined || val === null) return '$0.00';
    const isNegative = val < 0;
    const absVal = Math.abs(val);
    const formatted = absVal.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    return isNegative ? `-$${formatted}` : `$${formatted}`;
  };

  const renderCardBrand = (brandName) => {
    const brand = (brandName || '').toLowerCase();
    if (brand.includes('visa')) {
      return (
        <View style={styles.visaBrandContainer}>
          <Text style={styles.visaBrandText}>VISA</Text>
        </View>
      );
    }
    if (brand.includes('mastercard') || brand.includes('master')) {
      return (
        <View style={styles.mastercardCircles}>
          <View style={[styles.mcCircle, { backgroundColor: '#ef4444' }]} />
          <View style={[styles.mcCircle, { backgroundColor: '#f59e0b', marginLeft: -8 }]} />
        </View>
      );
    }
    if (brand.includes('amex') || brand.includes('american')) {
      return (
        <View style={styles.amexBrandContainer}>
          <Text style={styles.amexBrandText}>AMEX</Text>
        </View>
      );
    }
    return (
      <Text style={styles.cardBrandText}>{brandName}</Text>
    );
  };

  const getExpiryDate = (card) => {
    const lastDigitsVal = parseInt(card.last_digits || '0', 10);
    const month = String((lastDigitsVal % 12) + 1).padStart(2, '0');
    const year = 26 + (lastDigitsVal % 4);
    return `${month}/${year}`;
  };

  const renderCardBrandBottomRight = (brandName) => {
    const brand = (brandName || '').toLowerCase();
    if (brand.includes('visa')) {
      return <Text style={styles.visaBottomRightText}>VISA</Text>;
    }
    if (brand.includes('mastercard') || brand.includes('master')) {
      return (
        <View style={[styles.mastercardCircles, { alignSelf: 'flex-end' }]}>
          <View style={[styles.mcCircle, { backgroundColor: '#ef4444', width: 22, height: 22, borderRadius: 11 }]} />
          <View style={[styles.mcCircle, { backgroundColor: '#f59e0b', width: 22, height: 22, borderRadius: 11, marginLeft: -10 }]} />
        </View>
      );
    }
    if (brand.includes('amex') || brand.includes('american')) {
      return <Text style={styles.amexBottomRightText}>AMEX</Text>;
    }
    return <Text style={styles.genericBottomRightText}>{brandName.toUpperCase()}</Text>;
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color="#FB00FF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FB00FF" />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('wallet.title')}</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity style={[styles.headerButton, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }]}>
              <Ionicons name="notifications-outline" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>
        {/* Credit Card Slider */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('wallet.creditCards')}</Text>
        {orderedCards.length === 0 ? (
          <View style={[styles.emptyStateBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Ionicons name="card-outline" size={24} color={colors.subtext} style={{ marginBottom: 6 }} />
            <Text style={[styles.emptyStateTitle, { color: colors.text }]}>{t('wallet.noCards')}</Text>
            <Text style={[styles.emptyStateSubtitle, { color: colors.subtext }]}>{t('wallet.noCardsDesc')}</Text>
          </View>
        ) : (
          <View style={[styles.cardStackContainer, { height: 220 + (orderedCards.length > 1 ? (orderedCards.length - 1) * 24 : 0) }]}>
            {orderedCards.map((card, index) => {
              const expiryDate = getExpiryDate(card);
              return (
                <TouchableOpacity 
                  key={card.id} 
                  activeOpacity={0.95}
                  onPress={() => handleCardPress(card.id)}
                  style={[
                    styles.creditCard, 
                    { 
                      position: 'absolute',
                      top: (orderedCards.length - 1 - index) * 24,
                      backgroundColor: card.color_theme || '#13151D',
                      marginRight: 0,
                      zIndex: orderedCards.length - index,
                    }
                  ]}
                >
                  {/* Top row: Bank Name + Action Buttons */}
                  <View style={styles.cardHeader}>
                    <View>
                      <Text style={styles.cardBankTitle}>{card.bank}</Text>
                      <Text style={styles.cardBankSubtitle}>{card.bank.toUpperCase()}</Text>
                    </View>
                    <View style={styles.cardActionsRow}>
                      <TouchableOpacity 
                        style={styles.cardActionButton} 
                        onPress={() => handleEditCreditCard(card)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="pencil-sharp" size={13} color="#ffffff" />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.cardActionButton} 
                        onPress={() => handleDeleteCreditCard(card)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="trash-outline" size={13} color="#ffffff" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Middle row: Chip, Contactless + Debt Balance */}
                  <View style={styles.cardMiddleRow}>
                    <View style={styles.chipContactlessContainer}>
                      <CardChip />
                      <Ionicons name="wifi" size={16} color="#ffffff" style={styles.contactlessIcon} />
                    </View>
                    <View style={styles.cardDebtContainer}>
                      <Text style={styles.cardDebtValue}>{formatCurrency(card.balance)}</Text>
                      <Text style={styles.cardDebtLabel}>{t('wallet.debtBalance')}</Text>
                    </View>
                  </View>

                  {/* Number row */}
                  <View style={styles.cardNumberContainer}>
                    <Text style={styles.cardNumberText}>••••   ••••   ••••   {card.last_digits}</Text>
                  </View>

                  {/* Divider line */}
                  <View style={styles.cardDivider} />

                  {/* Bottom row: Valid thru + Brand Logo */}
                  <View style={styles.cardFooter}>
                    <View>
                      <Text style={styles.validThruLabel}>{t('wallet.validThru')}</Text>
                      <Text style={styles.validThruValue}>{t('wallet.expires')}{expiryDate}</Text>
                    </View>
                    {renderCardBrandBottomRight(card.brand)}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Action Buttons Row */}
        <View style={styles.actionsRow}>
          <TouchableOpacity 
            style={[styles.walletActionButton, { backgroundColor: colors.cardBg, borderColor: colors.border }]} 
            onPress={() => router.push('/add-bank-account')}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIconContainer, { backgroundColor: colors.buttonNonPinkBg }]}>
              <Ionicons name="add-circle-outline" size={20} color={colors.text} />
            </View>
            <Text style={[styles.walletActionText, { color: colors.text }]}>{t('wallet.addAccount')}</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.walletActionButton, { backgroundColor: colors.cardBg, borderColor: colors.border }]} 
            onPress={() => router.push('/add-credit-card')}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIconContainer, { backgroundColor: colors.buttonNonPinkBg }]}>
              <Ionicons name="card-outline" size={20} color={colors.text} />
            </View>
            <Text style={[styles.walletActionText, { color: colors.text }]}>{t('wallet.addCard')}</Text>
          </TouchableOpacity>
        </View>

        {/* Bank Accounts Section */}
        <View style={styles.bankAccountsContainer}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('wallet.bankAccounts')}</Text>

          {bankAccounts.length === 0 ? (
            <View style={[styles.emptyStateBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <Ionicons name="business-outline" size={24} color="#94a3b8" style={{ marginBottom: 6 }} />
              <Text style={[styles.emptyStateTitle, { color: colors.text }]}>{t('wallet.noAccounts')}</Text>
              <Text style={[styles.emptyStateSubtitle, { color: colors.subtext }]}>Agrega tus cuentas bancarias para visualizar tus saldos y conciliar tus movimientos.</Text>
            </View>
          ) : (
            bankAccounts.map((bank) => {
              const config = getBankConfig(bank.bank_name || bank.name);
              return (
                <View 
                  key={bank.id} 
                  style={[styles.bankCardContainer, { backgroundColor: config.bgColor }]}
                >
                  <View style={[styles.bankCardHeader, { justifyContent: 'space-between', alignItems: 'center' }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      {renderBankLogo(config.logoType)}
                      <Text style={styles.bankCardBrandName}>{config.name}</Text>
                    </View>
                    
                    <View style={styles.cardActionsRow}>
                      <TouchableOpacity 
                        style={styles.cardActionButton} 
                        onPress={() => handleEditBankAccount(bank)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="pencil-sharp" size={13} color="#ffffff" />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.cardActionButton} 
                        onPress={() => confirmDeleteBankAccount(bank)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="trash-outline" size={13} color="#ffffff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  
                  <View style={styles.bankCardBody}>
                    <Text style={styles.bankCardBalanceLabel}>{t('wallet.availableBalanceUpper')}</Text>
                    <Text style={styles.bankCardBalanceValue}>{formatCurrency(bank.balance)}</Text>
                  </View>
                  
                  <View style={styles.bankCardFooter}>
                    <Text style={styles.bankCardDigits}>••••   {bank.last_digits || '0000'}</Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Space for Floating Navigation Bar */}
        <View style={{ height: 100 }} />

      </ScrollView>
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
    backgroundColor: '#F8F9FA',
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: Platform.OS === 'ios' ? 10 : 25,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
  },
  headerActions: {
    flexDirection: 'row',
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 16,
  },
  cardStackContainer: {
    marginBottom: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  creditCard: {
    width: width - 40,
    height: 220,
    borderRadius: 24,
    padding: 22,
    justifyContent: 'space-between',
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardBankTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  cardBankSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.45)',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cardActionButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  cardMiddleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  chipContactlessContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardChip: {
    width: 36,
    height: 26,
    borderRadius: 6,
    backgroundColor: '#ffd700', // Color dorado
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: '#cda816',
  },
  chipLineHorizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 1,
    backgroundColor: '#8b6c00',
  },
  chipLineVertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '50%',
    width: 1,
    backgroundColor: '#8b6c00',
  },
  chipInnerSquare: {
    position: 'absolute',
    left: 9,
    right: 9,
    top: 5,
    bottom: 5,
    borderWidth: 1,
    borderColor: '#8b6c00',
    borderRadius: 3,
  },
  contactlessIcon: {
    transform: [{ rotate: '90deg' }],
    opacity: 0.75,
    marginLeft: 8,
  },
  cardDebtContainer: {
    alignItems: 'flex-end',
  },
  cardDebtValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  cardDebtLabel: {
    fontSize: 8.5,
    fontWeight: '750',
    color: 'rgba(255, 255, 255, 0.45)',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  cardNumberContainer: {
    marginVertical: 10,
  },
  cardNumberText: {
    fontSize: 18,
    color: '#ffffff',
    letterSpacing: 3,
    fontWeight: '600',
  },
  cardDivider: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  validThruLabel: {
    fontSize: 8,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.45)',
    letterSpacing: 0.5,
  },
  validThruValue: {
    fontSize: 13,
    fontWeight: '750',
    color: '#ffffff',
    marginTop: 2,
  },
  visaBottomRightText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 1,
    alignSelf: 'flex-end',
  },
  amexBottomRightText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
    alignSelf: 'flex-end',
  },
  genericBottomRightText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '850',
    letterSpacing: 0.5,
    alignSelf: 'flex-end',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },
  walletActionButton: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  actionIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  walletActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  bankAccountsContainer: {
    marginBottom: 20,
  },
  bankCardContainer: {
    borderRadius: 24,
    padding: 24,
    minHeight: 180,
    justifyContent: 'space-between',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  bankCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bankCardBrandName: {
    fontSize: 13,
    fontWeight: '850',
    color: '#ffffff',
    marginLeft: 12,
    letterSpacing: 0.8,
  },
  bankCardBody: {
    marginVertical: 14,
  },
  bankCardBalanceLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.6)',
    letterSpacing: 0.5,
  },
  bankCardBalanceValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 4,
  },
  bankCardFooter: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 12,
  },
  bankCardDigits: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    letterSpacing: 1.5,
  },
  logoBadgeContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#ffffff',
    overflow: 'hidden',
  },
  chileLogoText: {
    color: '#f1c40f',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 34,
  },
  bciLogoText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 34,
  },
  popularLogoText: {
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 34,
  },
  bhdLogoText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 34,
  },
  emptyStateBox: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  emptyStateTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: 8,
  },
  visaBrandContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  visaBrandText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 0.8,
  },
  amexBrandContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  amexBrandText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  cardBrandText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  logoImage: {
    width: '100%',
    height: '100%',
    transform: [{ scale: 1.15 }],
  },
});
