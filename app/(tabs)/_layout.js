import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Platform, Dimensions, ScrollView, Modal, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Animated } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import * as DocumentPicker from 'expo-document-picker';
import { api } from '../../src/lib/api';
import { useTheme } from '../../src/context/ThemeContext';

import HomeScreen from './home';
import WalletScreen from './wallet';
import AnalyticsScreen from './analytics';
import ProfileScreen from './profile';
import { useLanguage } from '../../src/context/LanguageContext';

const { width } = Dimensions.get('window');

export default function TabsLayout() {
  const router = useRouter();
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollViewRef = useRef(null);
  const previewScrollViewRef = useRef(null);
  const params = useLocalSearchParams();
  const tabParam = params?.tab;

  // States for PDF Import & Manual Transaction Modal
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [selectedBankId, setSelectedBankId] = useState(null);
  const [showBankDropdown, setShowBankDropdown] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [importing, setImporting] = useState(false);
  
  // States for Manual Mode inside Modal
  const [isManualMode, setIsManualMode] = useState(false);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense'); // 'income' or 'expense'
  const [categories, setCategories] = useState([]);
  const [selectedCatId, setSelectedCatId] = useState(null);
  const [showCatDropdown, setShowCatDropdown] = useState(false);

  // States for PDF Import Preview
  const [parsedTransactions, setParsedTransactions] = useState([]);
  const [isShowingPreview, setIsShowingPreview] = useState(false);
  const [activeCategoryPickerId, setActiveCategoryPickerId] = useState(null);

  // Floating Arrow Animation
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const [isAtPreviewBottom, setIsAtPreviewBottom] = useState(false);

  useEffect(() => {
    if (isShowingPreview && !isAtPreviewBottom) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(bounceAnim, {
            toValue: 10,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(bounceAnim, {
            toValue: 0,
            duration: 600,
            useNativeDriver: true,
          })
        ])
      ).start();
    } else {
      bounceAnim.setValue(0);
    }
  }, [isShowingPreview, isAtPreviewBottom]);

  const formatCurrency = (val) => {
    if (val === undefined || val === null) return '$0.00';
    const isNegative = val < 0;
    const absVal = Math.abs(val);
    const formatted = absVal.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    return isNegative ? `-$${formatted}` : `$${formatted}`;
  };

  const updatePreviewTransaction = (id, field, value) => {
    setParsedTransactions(prev => prev.map(t => {
      if (t.id === id) {
        return { ...t, [field]: value };
      }
      return t;
    }));
  };

  const handleConfirmImport = async () => {
    const selectedList = parsedTransactions.filter(t => t.selected);
    if (selectedList.length === 0) {
      Alert.alert(t('importPdf.error'), t('importPdf.errorNoSelection'));
      return;
    }

    setImporting(true);
    try {
      const mappedTransactions = selectedList.map(t => ({
        description: t.description,
        amount: parseFloat(String(t.amount)),
        type: t.type,
        date: t.date,
        category_id: t.category_id,
        bank_account_id: selectedBankId
      }));

      const bulkResult = await api.post('/transactions-import/bulk', {
        transactions: mappedTransactions
      });

      Alert.alert(
        t('importPdf.success'),
        `${t('importPdf.successImport')} ${bulkResult.count} ${t('importPdf.successImportEnd')}`,
        [{ text: 'OK', onPress: () => handleCloseModal() }]
      );
    } catch (err) {
      console.error('Error importing bulk:', err);
      Alert.alert(t('importPdf.error'), err.message || t('importPdf.errorImporting'));
    } finally {
      setImporting(false);
    }
  };

  const handleResetImport = () => {
    setParsedTransactions([]);
    setIsShowingPreview(false);
    setSelectedFile(null);
  };

  // Fetch accounts and categories when modal opens
  useEffect(() => {
    if (importModalVisible) {
      loadModalData();
    }
  }, [importModalVisible]);

  const loadModalData = async () => {
    try {
      const [banks, cats] = await Promise.all([
        api.get('/bank-accounts').catch(() => []),
        api.get('/categories').catch(() => [])
      ]);
      
      setBankAccounts(banks);
      if (banks.length > 0) {
        setSelectedBankId(banks[0].id);
      }
      
      setCategories(cats);
      if (cats.length > 0) {
        const firstExp = cats.find(c => c.type === 'expense');
        setSelectedCatId(firstExp ? firstExp.id : cats[0].id);
      }
    } catch (e) {
      console.error('Error loading modal details:', e);
    }
  };

  const handleToggleManualMode = (manual) => {
    setIsManualMode(manual);
    if (manual) {
      setSelectedBankId('cash');
    } else {
      setSelectedBankId(bankAccounts[0]?.id || null);
    }
  };

  // PDF Picker
  const handleSelectFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true
      });
      
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelectedFile(result.assets[0]);
      }
    } catch (err) {
      console.error('Error picking document:', err);
      Alert.alert(t('importPdf.error'), t('importPdf.errorImporting'));
    }
  };

  // PDF Upload & Import
  const handleImportPDF = async () => {
    if (!selectedFile) {
      Alert.alert(t('importPdf.error'), t('importPdf.pleaseSelectFile'));
      return;
    }
    if (!selectedBankId) {
      Alert.alert(t('importPdf.error'), t('importPdf.pleaseSelectDest'));
      return;
    }

    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: selectedFile.uri,
        name: selectedFile.name || 'estado_de_cuenta.pdf',
        type: 'application/pdf'
      });

      const response = await api.post('/transactions-import/import-pdf', formData);

      if (response && response.success && response.transactions && response.transactions.length > 0) {
        setParsedTransactions(response.transactions.map((t, idx) => ({
          ...t,
          id: idx,
          selected: true
        })));
        setIsShowingPreview(true);
        setIsAtPreviewBottom(false);
      } else {
        Alert.alert(t('importPdf.error'), t('importPdf.noExtracted'));
      }
    } catch (err) {
      console.error('Error importing PDF:', err);
      Alert.alert(t('importPdf.error'), err.message || t('importPdf.cantProcess'));
    } finally {
      setImporting(false);
    }
  };

  // Save Transaction Manually
  const handleSaveManual = async () => {
    if (!description.trim()) {
      Alert.alert(t('importPdf.error'), t('importPdf.pleaseEnterDesc'));
      return;
    }
    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (isNaN(numericAmount) || numericAmount <= 0) {
      Alert.alert(t('importPdf.error'), t('importPdf.pleaseEnterAmount'));
      return;
    }
    if (!selectedBankId) {
      Alert.alert(t('importPdf.error'), t('importPdf.pleaseSelectBankCat'));
      return;
    }

    const bankIdToSend = selectedBankId === 'cash' ? null : selectedBankId;

    setImporting(true);
    try {
      await api.post('/transactions', {
        amount: numericAmount,
        description: description.trim(),
        type,
        date: new Date().toISOString().split('T')[0],
        category_id: selectedCatId,
        bank_account_id: bankIdToSend
      });

      Alert.alert(t('importPdf.success'), t('importPdf.movementSaved'), [
        { text: 'OK', onPress: () => handleCloseModal() }
      ]);
    } catch (err) {
      console.error(err);
      Alert.alert(t('importPdf.error'), err.message || t('importPdf.cantSaveMovement'));
    } finally {
      setImporting(false);
    }
  };

  const handleCloseModal = () => {
    setImportModalVisible(false);
    setSelectedFile(null);
    setIsManualMode(false);
    setDescription('');
    setAmount('');
    setType('expense');
    setParsedTransactions([]);
    setIsShowingPreview(false);
    setActiveCategoryPickerId(null);
    router.replace('/(tabs)/home');
  };

  useEffect(() => {
    if (tabParam === 'profile') {
      setActiveIndex(3);
      // Retrasar levemente la ejecución del scroll para asegurar que la vista del ScrollView esté montada
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ x: 3 * width, animated: false });
      }, 50);
    }
  }, [tabParam]);

  const handleTabPress = (index) => {
    setActiveIndex(index);
    scrollViewRef.current?.scrollTo({ x: index * width, animated: true });
  };

  const handleScroll = (event) => {
    const xOffset = event.nativeEvent.contentOffset.x;
    const index = Math.round(xOffset / width);
    if (index !== activeIndex && index >= 0 && index < 4) {
      setActiveIndex(index);
    }
  };

  const tabRoutes = ['home', 'wallet', 'analytics', 'profile'];

  const renderTabItem = (routeName, index) => {
    const isFocused = activeIndex === index;
    const label = routeName === 'home' ? t('navbar.home') : routeName === 'wallet' ? t('navbar.wallet') : routeName === 'analytics' ? t('navbar.analytics') : t('navbar.settings');
    const iconName = routeName === 'home' ? 'home-outline' : routeName === 'wallet' ? 'wallet-outline' : routeName === 'analytics' ? 'bar-chart-outline' : 'settings-outline';
    const activeIconName = routeName === 'home' ? 'home' : routeName === 'wallet' ? 'wallet' : routeName === 'analytics' ? 'bar-chart' : 'settings';

    return (
      <TouchableOpacity
        key={routeName}
        onPress={() => handleTabPress(index)}
        activeOpacity={0.8}
        style={styles.tabColumn}
      >
        <View style={[styles.tabItem, isFocused ? styles.tabItemActive : null]}>
          <Ionicons 
            name={isFocused ? activeIconName : iconName} 
            size={18} 
            color={isFocused ? '#ffffff' : '#8F909A'} 
          />
          <Text 
            style={[styles.tabLabel, { color: isFocused ? '#ffffff' : '#8F909A' }]} 
            numberOfLines={1} 
            adjustsFontSizeToFit 
            minimumFontScale={0.8}
          >
            {label}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaProvider style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Contenedor deslizable (Swipeable ViewPager) */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        bounces={false}
        scrollEventThrottle={16}
        style={styles.pager}
      >
        <View style={{ width }}>
          <HomeScreen />
        </View>
        <View style={{ width }}>
          <WalletScreen />
        </View>
        <View style={{ width }}>
          <AnalyticsScreen />
        </View>
        <View style={{ width }}>
          <ProfileScreen />
        </View>
      </ScrollView>

      {/* Barra de navegación flotante rediseñada */}
      <View style={styles.tabBarContainer}>
        {/* 1. Fondo negro continuo con curva SVG (Sin máscaras de color de pantalla) */}
        <View style={styles.bgWrapper}>
          <View style={styles.bgLeft} />
          <Svg width={80} height={60} viewBox="0 0 80 60" style={styles.svgBg}>
            <Path 
              d="M 0 0 C 20 0, 24 22, 40 22 C 56 22, 60 0, 80 0 L 80 60 L 0 60 Z" 
              fill="#12131A" 
            />
          </Svg>
          <View style={styles.bgRight} />
        </View>

        {/* 2. Capa superior con iconos y botones interactivos */}
        <View style={styles.tabBarIconsContainer}>
          {renderTabItem('home', 0)}
          {renderTabItem('wallet', 1)}
          
          {/* Espaciador central exacto para la curva */}
          <View style={styles.tabColumnSpacer} />
          
          {renderTabItem('analytics', 2)}
          {renderTabItem('profile', 3)}
        </View>

        {/* 3. Botón Central "+" Flotante */}
        <TouchableOpacity 
          style={styles.centerFloatingButton} 
          onPress={() => setImportModalVisible(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={28} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Central "+" Transaction Popup Modal (PDF Import / Manual Add) */}
      <Modal
        visible={importModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.modalBg }, isShowingPreview && { height: '88%', borderTopLeftRadius: 28, borderTopRightRadius: 28 }]}>
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderLeft}>
                  <View style={[styles.pdfIconBadge, { backgroundColor: colors.buttonNonPinkBg }]}>
                    <Ionicons name="document-text" size={20} color="#FB00FF" />
                  </View>
                  <View style={{ marginLeft: 12 }}>
                    <Text style={[styles.modalTitle, { color: colors.text }]}>
                      {isShowingPreview
                        ? t('importPdf.previewTitle')
                        : isManualMode
                        ? t('importPdf.manualTitle')
                        : t('importPdf.buttonTitle')}
                    </Text>
                    <Text style={[styles.modalSubtitle, { color: colors.subtext }]}>
                      {isShowingPreview
                        ? t('importPdf.previewDesc')
                        : isManualMode 
                        ? t('importPdf.manualDesc') 
                        : t('importPdf.uploadDesc')}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={handleCloseModal} style={[styles.closeButton, { backgroundColor: colors.buttonNonPinkBg }]}>
                  <Ionicons name="close" size={20} color="#94a3b8" />
                </TouchableOpacity>
              </View>

              <ScrollView 
                ref={previewScrollViewRef}
                contentContainerStyle={styles.modalBody} 
                keyboardShouldPersistTaps="handled"
                scrollEventThrottle={16}
                onScroll={(e) => {
                  const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
                  const isAtBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 40;
                  if (isAtBottom && !isAtPreviewBottom) {
                    setIsAtPreviewBottom(true);
                  } else if (!isAtBottom && isAtPreviewBottom) {
                    setIsAtPreviewBottom(false);
                  }
                }}
              >
              {isShowingPreview ? (
                // --- PREVIEW MODE ---
                (() => {
                  const selectedTx = parsedTransactions.filter(t => t.selected);
                  const totalIncome = selectedTx.filter(t => t.type === 'income').reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
                  const totalExpense = selectedTx.filter(t => t.type === 'expense').reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
                  const balance = totalIncome - totalExpense;

                  return (
                    <>
                      <View style={styles.previewStatsContainer}>
                        {/* Stat 1: Transactions count */}
                        <View style={[styles.previewStatCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                          <Text style={[styles.previewStatLabel, { color: colors.subtext }]}>{t('importPdf.movements')}</Text>
                          <Text style={[styles.previewStatValue, { color: colors.text }]}>
                            {selectedTx.length} / {parsedTransactions.length}
                          </Text>
                        </View>
                        
                        {/* Stat 2: Total income */}
                        <View style={[styles.previewStatCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                          <Text style={[styles.previewStatLabel, { color: '#10b981' }]}>{t('importPdf.income')}</Text>
                          <Text style={[styles.previewStatValue, { color: '#059669' }]}>
                            {formatCurrency(totalIncome)}
                          </Text>
                        </View>

                        {/* Stat 3: Total expense */}
                        <View style={[styles.previewStatCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                          <Text style={[styles.previewStatLabel, { color: '#ef4444' }]}>{t('importPdf.expense')}</Text>
                          <Text style={[styles.previewStatValue, { color: '#dc2626' }]}>
                            {formatCurrency(totalExpense)}
                          </Text>
                        </View>

                        {/* Stat 4: Period balance */}
                        <View style={[styles.previewStatCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                          <Text style={[styles.previewStatLabel, { color: colors.subtext }]}>{t('importPdf.netBalance')}</Text>
                          <Text style={[styles.previewStatValue, { color: balance >= 0 ? '#2563eb' : '#dc2626' }]}>
                            {formatCurrency(balance)}
                          </Text>
                        </View>
                      </View>

                      <Text style={[styles.modalInputLabel, { marginBottom: 12, color: colors.text }]}>{t('importPdf.verifyEdit')}</Text>

                      {/* List of movements */}
                      {parsedTransactions.map((t) => (
                        <View key={t.id} style={[styles.previewCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                          {/* Row 1: Checkbox + Description + Delete */}
                          <View style={styles.previewCardRow1}>
                            <TouchableOpacity 
                              style={styles.previewCheckbox}
                              onPress={() => updatePreviewTransaction(t.id, 'selected', !t.selected)}
                            >
                              <Ionicons 
                                name={t.selected ? "checkbox-sharp" : "square-outline"} 
                                size={20} 
                                color={t.selected ? "#FB00FF" : "#94a3b8"} 
                              />
                            </TouchableOpacity>
                            
                            <TextInput
  keyboardAppearance={colors.isDark ? 'dark' : 'light'} 
                              style={[
                                styles.previewDescInput,
                                { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text },
                                !t.selected && { opacity: 0.5 }
                              ]}
                              value={t.description}
                              onChangeText={(val) => updatePreviewTransaction(t.id, 'description', val)}
                              editable={t.selected && !importing}
                            />

                            <TouchableOpacity 
                              style={[styles.previewDeleteBtn, { backgroundColor: colors.buttonNonPinkBg }]}
                              onPress={() => setParsedTransactions(prev => prev.filter(item => item.id !== t.id))}
                              disabled={importing}
                            >
                              <Ionicons name="trash-sharp" size={16} color="#ef4444" />
                            </TouchableOpacity>
                          </View>

                          {/* Row 2: Type Pill + Amount + Category Selector */}
                          <View style={styles.previewCardRow2}>
                            {/* Type Toggle */}
                            <View style={[styles.previewTypeRow, { backgroundColor: colors.buttonNonPinkBg }]}>
                              <TouchableOpacity
                                style={[
                                  styles.previewTypePill,
                                  t.type === 'expense' && { borderColor: '#FB00FF', borderWidth: 1, backgroundColor: colors.inputBg },
                                  !t.selected && { opacity: 0.5 }
                                ]}
                                onPress={() => {
                                  if (t.selected) {
                                    updatePreviewTransaction(t.id, 'type', 'expense');
                                    const matchingCats = categories.filter(c => c.type === 'expense');
                                    if (matchingCats.length > 0) {
                                      updatePreviewTransaction(t.id, 'category_id', matchingCats[0].id);
                                    }
                                  }
                                }}
                                disabled={!t.selected || importing}
                              >
                                <Text style={[
                                  styles.previewTypePillText, { color: colors.subtext },
                                  t.type === 'expense' && { color: colors.text }
                                ]}>{t('importPdf.expensePill')}</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[
                                  styles.previewTypePill,
                                  t.type === 'income' && { borderColor: '#FB00FF', borderWidth: 1, backgroundColor: colors.inputBg },
                                  !t.selected && { opacity: 0.5 }
                                ]}
                                onPress={() => {
                                  if (t.selected) {
                                    updatePreviewTransaction(t.id, 'type', 'income');
                                    const matchingCats = categories.filter(c => c.type === 'income');
                                    if (matchingCats.length > 0) {
                                      updatePreviewTransaction(t.id, 'category_id', matchingCats[0].id);
                                    }
                                  }
                                }}
                                disabled={!t.selected || importing}
                              >
                                <Text style={[
                                  styles.previewTypePillText, { color: colors.subtext },
                                  t.type === 'income' && { color: colors.text }
                                ]}>{t('importPdf.incomePill')}</Text>
                              </TouchableOpacity>
                            </View>

                            {/* Category Dropdown Toggle */}
                            <TouchableOpacity 
                              style={[
                                styles.previewCategoryBtn,
                                { backgroundColor: colors.inputBg, borderColor: colors.inputBorder },
                                activeCategoryPickerId === t.id && { borderColor: '#FB00FF' },
                                !t.selected && { opacity: 0.5 }
                              ]}
                              onPress={() => {
                                if (t.selected) {
                                  setActiveCategoryPickerId(activeCategoryPickerId === t.id ? null : t.id);
                                }
                              }}
                              disabled={!t.selected || importing}
                            >
                              <View style={[styles.catDot, { backgroundColor: categories.find(c => c.id === t.category_id)?.color || '#64748b' }]} />
                              <Text style={[styles.previewCategoryText, { color: colors.text }]} numberOfLines={1}>
                                {categories.find(c => c.id === t.category_id)?.name || t('importPdf.categoryPlaceholder')}
                              </Text>
                              <Ionicons name="chevron-down" size={12} color={colors.subtext} />
                            </TouchableOpacity>

                            {/* Amount Input */}
                            <TextInput
  keyboardAppearance={colors.isDark ? 'dark' : 'light'}
                              style={[
                                styles.previewAmountInput,
                                { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text },
                                !t.selected && { opacity: 0.5 }
                              ]}
                              value={String(t.amount)}
                              keyboardType="numeric"
                              onChangeText={(val) => updatePreviewTransaction(t.id, 'amount', val)}
                              editable={t.selected && !importing}
                            />
                          </View>

                          {/* Inline Horizontal Scroll Categories */}
                          {activeCategoryPickerId === t.id && (
                            <View style={styles.previewInlineDropdown}>
                              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ paddingVertical: 4 }}>
                                {categories.filter(c => c.type === t.type).map((c) => (
                                  <TouchableOpacity
                                    key={c.id}
                                    style={[
                                      styles.previewCatPill,
                                      { backgroundColor: colors.cardBg },
                                      t.category_id === c.id && [styles.previewCatPillActive, { backgroundColor: colors.buttonNonPinkBg }],
                                      { borderColor: c.color }
                                    ]}
                                    onPress={() => {
                                      updatePreviewTransaction(t.id, 'category_id', c.id);
                                      setActiveCategoryPickerId(null);
                                    }}
                                  >
                                    <View style={[styles.catDot, { backgroundColor: c.color }]} />
                                    <Text style={[styles.previewCatPillText, { color: colors.text }]}>{c.name}</Text>
                                  </TouchableOpacity>
                                ))}
                              </ScrollView>
                            </View>
                          )}
                        </View>
                      ))}

                      {/* Action buttons */}
                      <View style={{ marginTop: 12 }}>
                        <TouchableOpacity 
                          style={styles.importSubmitButton} 
                          onPress={handleConfirmImport} 
                          disabled={importing}
                          activeOpacity={0.8}
                        >
                          {importing ? (
                            <ActivityIndicator color="#ffffff" size="small" />
                          ) : (
                            <Text style={styles.importSubmitButtonText}>
                              {t('importPdf.confirmImport')} ({selectedTx.length} {t('importPdf.movs')})
                            </Text>
                          )}
                        </TouchableOpacity>

                        <TouchableOpacity 
                          style={[styles.manualModeButton, { marginTop: 12 }]} 
                          onPress={handleResetImport}
                          disabled={importing}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.manualModeButtonText}>{t('importPdf.reimport')}</Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  );
                })()
              ) : (
                // --- NORMAL PDF / MANUAL SECTIONS ---
                <>
                  {/* Destination Bank Account Selection */}
                  <View style={styles.modalInputGroup}>
                    <Text style={[styles.modalInputLabel, { color: colors.text }]}>
                      {isManualMode ? t('importPdf.originAccount') : t('importPdf.destAccount')}
                    </Text>
                    <TouchableOpacity 
                      style={[styles.modalDropdownSelector, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}
                      onPress={() => setShowBankDropdown(!showBankDropdown)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.modalDropdownSelectorText, { color: colors.text }]}>
                        {isManualMode && selectedBankId === 'cash'
                          ? t('importPdf.cashManual')
                          : selectedBankId && bankAccounts.length > 0 && bankAccounts.find(b => b.id === selectedBankId)
                            ? bankAccounts.find(b => b.id === selectedBankId)?.name + ' (' + bankAccounts.find(b => b.id === selectedBankId)?.bank_name + ')' 
                            : t('importPdf.selectAccount')}
                      </Text>
                      <Ionicons name={showBankDropdown ? "chevron-up" : "chevron-down"} size={14} color="#64748b" />
                    </TouchableOpacity>

                    {showBankDropdown && (
                      <View style={[styles.modalDropdownContainer, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                        {/* En modo manual, mostramos Efectivo de primero */}
                        {isManualMode && (
                          <TouchableOpacity 
                            style={[
                              styles.modalDropdownItem,
                              { borderBottomColor: colors.border },
                              selectedBankId === 'cash' && styles.modalDropdownItemActive
                            ]}
                            onPress={() => {
                              setSelectedBankId('cash');
                              setShowBankDropdown(false);
                            }}
                          >
                            <Text style={[
                              styles.modalDropdownItemText,
                              { color: colors.text },
                              selectedBankId === 'cash' && styles.modalDropdownItemTextActive
                            ]}>{t('importPdf.cashManual')}</Text>
                            {selectedBankId === 'cash' && (
                              <Ionicons name="checkmark-sharp" size={16} color="#FB00FF" />
                            )}
                          </TouchableOpacity>
                        )}

                        {bankAccounts.map((b) => (
                          <TouchableOpacity 
                            key={b.id} 
                            style={[
                              styles.modalDropdownItem,
                              { borderBottomColor: colors.border },
                              selectedBankId === b.id && styles.modalDropdownItemActive
                            ]}
                            onPress={() => {
                              setSelectedBankId(b.id);
                              setShowBankDropdown(false);
                            }}
                          >
                            <Text style={[
                              styles.modalDropdownItemText,
                              { color: colors.text },
                              selectedBankId === b.id && styles.modalDropdownItemTextActive
                            ]}>{b.name} ({b.bank_name})</Text>
                            {selectedBankId === b.id && (
                              <Ionicons name="checkmark-sharp" size={16} color="#FB00FF" />
                            )}
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                    {!isManualMode && (
                      <Text style={styles.modalHelperText}>
                        {t('importPdf.importTabInfo')}
                      </Text>
                    )}
                  </View>

                  {!isManualMode ? (
                    // --- PDF UPLOAD MODE ---
                    <>
                      {/* Dashed Upload Box */}
                      <TouchableOpacity 
                        style={[styles.dashedUploadBox, { backgroundColor: colors.isDark ? '#1a1b26' : '#fef2f2', borderColor: 'rgba(251, 0, 255, 0.4)' }]} 
                        onPress={handleSelectFile}
                        activeOpacity={0.7}
                      >
                        <View style={[styles.cloudIconContainer, { backgroundColor: colors.buttonNonPinkBg }]}>
                          <Ionicons name="cloud-upload-outline" size={26} color="#FB00FF" />
                        </View>
                        <Text style={[styles.uploadBoxBoldText, { color: colors.text }]}>
                          {selectedFile ? selectedFile.name : t('importPdf.chooseFileBtn')}
                        </Text>
                        <Text style={[styles.uploadBoxNormalText, { color: colors.subtext }]}>
                          {selectedFile 
                            ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB` 
                            : t('importPdf.uploadDesc')}
                        </Text>
                        <View style={styles.selectFileButton}>
                          <Text style={styles.selectFileButtonText}>
                            {selectedFile ? t('importPdf.chooseFileBtn') : t('importPdf.chooseFileBtn')}
                          </Text>
                        </View>
                      </TouchableOpacity>

                      {/* Submit Button */}
                      {selectedFile && (
                        <TouchableOpacity 
                          style={styles.importSubmitButton} 
                          onPress={handleImportPDF} 
                          disabled={importing}
                          activeOpacity={0.8}
                        >
                          {importing ? (
                            <ActivityIndicator color="#ffffff" size="small" />
                          ) : (
                            <Text style={styles.importSubmitButtonText}>{t('importPdf.importTransactions')}</Text>
                          )}
                        </TouchableOpacity>
                      )}

                      {/* Alternative Method Separator */}
                      <View style={styles.alternativeSeparatorRow}>
                        <View style={[styles.separatorLine, { backgroundColor: colors.border }]} />
                        <Text style={[styles.alternativeText, { color: colors.subtext }]}>{t('importPdf.orEnterManual').toUpperCase()}</Text>
                        <View style={[styles.separatorLine, { backgroundColor: colors.border }]} />
                      </View>

                      {/* Manual Button */}
                      <TouchableOpacity 
                        style={styles.manualModeButton} 
                        onPress={() => handleToggleManualMode(true)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.manualModeButtonText}>{t('importPdf.manualModeBtn')}</Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    // --- MANUAL ADD TRANSACTION MODE ---
                    <>
                      {/* Description input */}
                      <View style={styles.modalInputGroup}>
                        <Text style={[styles.modalInputLabel, { color: colors.text }]}>{t('importPdf.manualDescInput')} *</Text>
                        <TextInput
  keyboardAppearance={colors.isDark ? 'dark' : 'light'}
                          style={[styles.modalTextInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                          value={description}
                          onChangeText={setDescription}
                          placeholder={t('importPdf.manualDescPlaceholder')}
                          placeholderTextColor="#94a3b8"
                        />
                      </View>

                      {/* Amount input */}
                      <View style={styles.modalInputGroup}>
                        <Text style={[styles.modalInputLabel, { color: colors.text }]}>{t('importPdf.manualAmount')} *</Text>
                        <TextInput
  keyboardAppearance={colors.isDark ? 'dark' : 'light'}
                          style={[styles.modalTextInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
                          value={amount}
                          onChangeText={setAmount}
                          placeholder="0.00"
                          placeholderTextColor="#94a3b8"
                          keyboardType="numeric"
                        />
                      </View>

                      {/* Type input (income or expense) */}
                      <View style={styles.modalInputGroup}>
                        <Text style={[styles.modalInputLabel, { color: colors.text }]}>{t('importPdf.verifyEdit')}</Text>
                        <View style={styles.typeRow}>
                          <TouchableOpacity 
                            style={[
                              styles.typeOption,
                              { backgroundColor: colors.inputBg, borderColor: colors.inputBorder },
                              type === 'expense' && styles.typeOptionActiveExpense
                            ]}
                            onPress={() => {
                              setType('expense');
                              const firstExp = categories.find(c => c.type === 'expense');
                              if (firstExp) setSelectedCatId(firstExp.id);
                            }}
                          >
                            <Text style={[
                              styles.typeOptionText,
                              { color: colors.text },
                              type === 'expense' && styles.typeOptionTextActive
                            ]}>{t('importPdf.expensePill')}</Text>
                          </TouchableOpacity>
                          <TouchableOpacity 
                            style={[
                              styles.typeOption,
                              { backgroundColor: colors.inputBg, borderColor: colors.inputBorder },
                              type === 'income' && styles.typeOptionActiveIncome
                            ]}
                            onPress={() => {
                              setType('income');
                              const firstInc = categories.find(c => c.type === 'income');
                              if (firstInc) setSelectedCatId(firstInc.id);
                            }}
                          >
                            <Text style={[
                              styles.typeOptionText,
                              { color: colors.text },
                              type === 'income' && styles.typeOptionTextActive
                            ]}>{t('importPdf.incomePill')}</Text>
                          </TouchableOpacity>
                        </View>
                      </View>

                      {/* Category Dropdown */}
                      <View style={styles.modalInputGroup}>
                        <Text style={[styles.modalInputLabel, { color: colors.text }]}>{t('importPdf.manualCategory')} *</Text>
                        <TouchableOpacity 
                          style={[styles.modalDropdownSelector, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}
                          onPress={() => setShowCatDropdown(!showCatDropdown)}
                          activeOpacity={0.8}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            {selectedCatId && categories.length > 0 && (
                              <View style={[styles.catDot, { backgroundColor: categories.find(c => c.id === selectedCatId)?.color || '#94a3b8' }]} />
                            )}
                            <Text style={[styles.modalDropdownSelectorText, { color: colors.text }]}>
                              {selectedCatId && categories.length > 0
                                ? categories.find(c => c.id === selectedCatId)?.name 
                                : t('importPdf.categoryPlaceholder')}
                            </Text>
                          </View>
                          <Ionicons name={showCatDropdown ? "chevron-up" : "chevron-down"} size={16} color={colors.subtext} />
                        </TouchableOpacity>

                        {showCatDropdown && (
                          <View style={[styles.modalDropdownContainer, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                            {categories.filter(c => c.type === type).map((c) => (
                              <TouchableOpacity 
                                key={c.id} 
                                style={[
                                  styles.modalDropdownItem,
                                  { borderBottomColor: colors.border },
                                  selectedCatId === c.id && styles.modalDropdownItemActive
                                ]}
                                onPress={() => {
                                  setSelectedCatId(c.id);
                                  setShowCatDropdown(false);
                                }}
                              >
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                  <View style={[styles.catDot, { backgroundColor: c.color }]} />
                                  <Text style={[
                                    styles.modalDropdownItemText,
                                    { color: colors.text },
                                    selectedCatId === c.id && styles.modalDropdownItemTextActive
                                  ]}>{c.name}</Text>
                                </View>
                                {selectedCatId === c.id && (
                                  <Ionicons name="checkmark-sharp" size={16} color="#FB00FF" />
                                )}
                              </TouchableOpacity>
                            ))}
                          </View>
                        )}
                      </View>

                      {/* Submit Manual Button */}
                      <TouchableOpacity 
                        style={styles.importSubmitButton} 
                        onPress={handleSaveManual} 
                        disabled={importing}
                        activeOpacity={0.8}
                      >
                        {importing ? (
                          <ActivityIndicator color="#ffffff" size="small" />
                        ) : (
                          <Text style={styles.importSubmitButtonText}>{t('importPdf.manualSave')}</Text>
                        )}
                      </TouchableOpacity>

                      {/* Return to PDF Mode */}
                      <TouchableOpacity 
                        style={[styles.manualModeButton, { marginTop: 12 }]} 
                        onPress={() => handleToggleManualMode(false)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.manualModeButtonText}>{t('importPdf.backToImport')}</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </>
              )}

              {/* Spacing for keyboard */}
              <View style={{ height: 40 }} />
            </ScrollView>

            {isShowingPreview && !isAtPreviewBottom && (
              <Animated.View style={[styles.scrollIndicator, { transform: [{ translateY: bounceAnim }] }]}>
                <TouchableOpacity 
                  style={styles.scrollIndicatorPill} 
                  activeOpacity={0.8}
                  onPress={() => {
                    previewScrollViewRef.current?.scrollToEnd({ animated: true });
                  }}
                >
                  <Text style={styles.scrollIndicatorText}>{t('importPdf.swipeToImport')}</Text>
                  <Ionicons name="chevron-down" size={18} color="#ffffff" />
                </TouchableOpacity>
              </Animated.View>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  </SafeAreaProvider>
);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  pager: {
    flex: 1,
  },
  tabBarContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 16,
    left: 16,
    right: 16,
    height: 60,
    overflow: 'visible',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 10,
    backgroundColor: 'transparent', // Para que la sombra calce con la silueta del fondo curvo
  },
  bgWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    zIndex: 1,
  },
  bgLeft: {
    flex: 1,
    backgroundColor: '#12131A',
    height: 60,
    borderTopLeftRadius: 30,
    borderBottomLeftRadius: 30,
    marginRight: -1, // Evita líneas divisorias por sub-pixel rendering
  },
  bgRight: {
    flex: 1,
    backgroundColor: '#12131A',
    height: 60,
    borderTopRightRadius: 30,
    borderBottomRightRadius: 30,
    marginLeft: -1, // Evita líneas divisorias por sub-pixel rendering
  },
  svgBg: {
    width: 80,
    height: 60,
  },
  tabBarIconsContainer: {
    flexDirection: 'row',
    width: '100%',
    height: '100%',
    alignItems: 'center',
    paddingHorizontal: 8,
    zIndex: 5,
  },
  tabColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabColumnSpacer: {
    width: 80, // Ancho exacto del bloque de la curva SVG
  },
  centerFloatingButton: {
    position: 'absolute',
    left: '50%',
    top: -18,
    marginLeft: -25, // (50 / 2)
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FB00FF', // Color morado fucsia vibrante
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FB00FF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 10,
  },
  tabItem: {
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 16,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItemActive: {
    backgroundColor: '#272830', // Capsule de pestaña activa
  },
  tabLabel: {
    fontSize: 9, 
    fontWeight: '700',
    marginTop: 2,
    marginLeft: 0,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 19, 26, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    height: '85%',
    paddingTop: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  pdfIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#f5f3ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  modalSubtitle: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
    lineHeight: 14,
    paddingRight: 16,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBody: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 50,
  },
  modalInputGroup: {
    marginBottom: 20,
  },
  modalInputLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#475569',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  modalDropdownSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  modalDropdownSelectorText: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '600',
  },
  modalDropdownContainer: {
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
    zIndex: 99,
  },
  modalDropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalDropdownItemActive: {
    borderWidth: 1,
    borderColor: '#FB00FF',
    borderRadius: 8,
  },
  modalDropdownItemText: {
    fontSize: 14,
    color: '#334155',
  },
  modalDropdownItemTextActive: {
    color: '#FB00FF',
    fontWeight: '700',
  },
  modalHelperText: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 6,
    lineHeight: 14,
  },
  dashedUploadBox: {
    borderWidth: 1.5,
    borderColor: '#c084fc',
    borderStyle: 'dashed',
    borderRadius: 24,
    paddingVertical: 26,
    paddingHorizontal: 20,
    backgroundColor: '#faf5ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  cloudIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#f3e8ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  uploadBoxBoldText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e1b4b',
    textAlign: 'center',
    marginBottom: 6,
  },
  uploadBoxNormalText: {
    fontSize: 11,
    color: '#701a75',
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  selectFileButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e9d5ff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  selectFileButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6b21a8',
  },
  alternativeSeparatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e2e8f0',
  },
  alternativeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    marginHorizontal: 16,
    letterSpacing: 0.8,
  },
  manualModeButton: {
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#e9d5ff',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  manualModeButtonText: {
    color: '#7c3aed',
    fontSize: 13.5,
    fontWeight: '700',
  },
  importSubmitButton: {
    backgroundColor: '#FB00FF',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#FB00FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  importSubmitButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  modalTextInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: '#1e293b',
  },
  typeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  typeOption: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  typeOptionActiveExpense: {
    borderColor: '#FB00FF',
  },
  typeOptionActiveIncome: {
    borderColor: '#FB00FF',
  },
  typeOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  typeOptionTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  // Preview Stats styles
  previewStatsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
    justifyContent: 'space-between',
  },
  previewStatCard: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  previewStatLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  previewStatValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 4,
  },
  // Preview Cards list styles
  previewCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.01,
    shadowRadius: 4,
  },
  previewCardRow1: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  previewCheckbox: {
    padding: 2,
  },
  previewDescInput: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '600',
  },
  previewDeleteBtn: {
    padding: 6,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
  },
  previewCardRow2: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 2,
  },
  previewTypeRow: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 2,
  },
  previewTypePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  previewTypePillExpense: {
    backgroundColor: '#fee2e2',
  },
  previewTypePillIncome: {
    backgroundColor: '#d1fae5',
  },
  previewTypePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  previewTypePillTextExpense: {
    color: '#b91c1c',
    fontWeight: '700',
  },
  previewTypePillTextIncome: {
    color: '#065f46',
    fontWeight: '700',
  },
  previewAmountInput: {
    width: 80,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '700',
    textAlign: 'right',
  },
  previewCategoryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 4,
  },
  previewCategoryText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
  },
  previewInlineDropdown: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    marginTop: 6,
    paddingTop: 4,
  },
  previewCatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 6,
    backgroundColor: '#ffffff',
  },
  previewCatPillActive: {
    backgroundColor: '#f8fafc',
  },
  previewCatPillText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#334155',
  },
  scrollIndicator: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  scrollIndicatorPill: {
    backgroundColor: 'rgba(251, 0, 255, 0.95)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#FB00FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  scrollIndicatorText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
    marginRight: 6,
  },
});
