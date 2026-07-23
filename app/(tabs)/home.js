import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  ActivityIndicator, 
  RefreshControl,
  TouchableOpacity,
  Image,
  Platform,
  Modal,
  TextInput,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router'; // Importar useRouter y useFocusEffect
import { api } from '../../src/lib/api';
import { supabase } from '../../src/lib/supabase';
import Svg, { Defs, RadialGradient, LinearGradient, Stop, Rect } from 'react-native-svg';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TutorialModal from '../../src/components/TutorialModal';

export default function HomeScreen() {
  const router = useRouter();
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [userEmail, setUserEmail] = useState('');
  const [userId, setUserId] = useState(null);
  const [userName, setUserName] = useState('');
  const [fullName, setFullName] = useState('');
  const [hideBalance, setHideBalance] = useState(false);
  const [budgets, setBudgets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [savingsGoals, setSavingsGoals] = useState([]);

  const [isAllTransactionsModalVisible, setIsAllTransactionsModalVisible] = useState(false);
  const [filterType, setFilterType] = useState('all'); // 'all', 'expense', 'income'
  const [filterDateRange, setFilterDateRange] = useState('all'); // 'all', '7days', '30days', 'thismonth'
  const [filterCategoryId, setFilterCategoryId] = useState(null);

  // Savings Goal Adjustment Modal States
  const [isSavingsModalVisible, setIsSavingsModalVisible] = useState(false);
  const [isBudgetsModalVisible, setIsBudgetsModalVisible] = useState(false);
  const [isSavingsManagementModalVisible, setIsSavingsManagementModalVisible] = useState(false);
  const [selectedSavingsGoal, setSelectedSavingsGoal] = useState(null);
  const [savingsAdjustmentAmount, setSavingsAdjustmentAmount] = useState('');
  const [adjustingSavings, setAdjustingSavings] = useState(false);
  const [categories, setCategories] = useState([]);
  
  // Tutorial Modal State
  const [isTutorialVisible, setIsTutorialVisible] = useState(false);

  const handleCloseTutorial = async () => {
    try {
      if (userId) {
        await AsyncStorage.setItem(`has_seen_tutorial_${userId}`, 'true');
      }
      setIsTutorialVisible(false);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDashboardData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const dbProfile = await api.get('/profile').catch(() => null);
      
      if (user) {
        setUserEmail(user.email);
        setUserId(user.id);
        const fetchedName = dbProfile?.name || user.user_metadata?.name || '';
        const fetchedUserName = dbProfile?.username || user.user_metadata?.username || user.email.split('@')[0];
        setFullName(fetchedName);
        setUserName(fetchedUserName);

        // Tutorial check
        try {
          const hasSeen = await AsyncStorage.getItem(`has_seen_tutorial_${user.id}`);
          if (!hasSeen) {
            setIsTutorialVisible(true);
          }
        } catch (e) {
          console.error(e);
        }
      }
      const data = await api.get('/dashboard?timeframe=all');
      setDashboardData(data);

      const budgetsData = await api.get('/budgets').catch(() => []);
      setBudgets(budgetsData || []);

      const transactionsData = await api.get('/transactions').catch(() => []);
      setTransactions(transactionsData || []);

      const goalsData = await api.get('/savings-goals').catch(() => []);
      setSavingsGoals(goalsData || []);

      const catsData = await api.get('/categories').catch(() => []);
      setCategories(catsData || []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const formatCurrency = (val) => {
    if (val === undefined || val === null) return '$0.00';
    const isNegative = val < 0;
    const absVal = Math.abs(val);
    const formatted = absVal.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    return isNegative ? `-$${formatted}` : `$${formatted}`;
  };

  const getLocalDate = (dateStr) => {
    if (!dateStr) return new Date();
    // Handles 'YYYY-MM-DD' or 'YYYY-MM-DDTHH:MM:SS...'
    const y = parseInt(dateStr.substring(0, 4), 10);
    const m = parseInt(dateStr.substring(5, 7), 10) - 1;
    const d = parseInt(dateStr.substring(8, 10), 10);
    return new Date(y, m, d);
  };

  const getFilteredTransactions = () => {
    let list = [...transactions];

    if (filterType !== 'all') {
      list = list.filter(tx => tx.type === filterType);
    }

    if (filterCategoryId) {
      list = list.filter(tx => tx.category_id === filterCategoryId);
    }

    if (filterDateRange !== 'all') {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      list = list.filter(tx => {
        const txLocalDate = getLocalDate(tx.date);
        const diffTime = todayStart - txLocalDate;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        if (filterDateRange === '7days') {
          return diffDays >= 0 && diffDays < 7;
        } else if (filterDateRange === '30days') {
          return diffDays >= 0 && diffDays < 30;
        } else if (filterDateRange === 'thismonth') {
          return txLocalDate.getMonth() === now.getMonth() && txLocalDate.getFullYear() === now.getFullYear();
        }
        return true;
      });
    }

    return list;
  };

  const formatTransactionDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const y = parseInt(dateStr.substring(0, 4), 10);
      const m = parseInt(dateStr.substring(5, 7), 10) - 1;
      const d = parseInt(dateStr.substring(8, 10), 10);
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      const monthName = months[m] || 'Ene';
      const yearShort = y.toString().substring(2);
      return `${monthName} ${d}, '${yearShort}`;
    } catch (e) {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color="#FB00FF" />
      </View>
    );
  }

  const handleAdjustSavings = async () => {
    if (!savingsAdjustmentAmount || isNaN(parseFloat(savingsAdjustmentAmount))) {
      Alert.alert(t('home.error'), t('home.errorInvalidAmount'));
      return;
    }
    setAdjustingSavings(true);
    try {
      await api.patch(`/savings-goals/${selectedSavingsGoal.id}/adjust-amount`, {
        amount: parseFloat(savingsAdjustmentAmount)
      });
      setIsSavingsModalVisible(false);
      setSavingsAdjustmentAmount('');
      fetchDashboardData();
      Alert.alert(t('home.success'), t('home.successContribution'));
    } catch (err) {
      console.error(err);
      Alert.alert(t('home.error'), err.message || t('home.errorContribution'));
    } finally {
      setAdjustingSavings(false);
    }
  };

  const handleDeleteBudget = (id) => {
    Alert.alert(
      t('home.deleteBudgetTitle'),
      t('home.deleteBudgetConfirm'),
      [
        { text: t('home.cancel'), style: 'cancel' },
        {
          text: t('home.deleteBtn'),
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/budgets/${id}`);
              fetchDashboardData();
            } catch (error) {
              console.error('Error deleting budget:', error);
              Alert.alert(t('home.error'), error.message || 'No se pudo eliminar el presupuesto.');
            }
          }
        }
      ]
    );
  };

  const handleDeleteSavingsGoal = (id) => {
    Alert.alert(
      t('home.deleteSavingsTitle'),
      t('home.deleteSavingsConfirm'),
      [
        { text: t('home.cancel'), style: 'cancel' },
        {
          text: t('home.deleteBtn'),
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/savings-goals/${id}`);
              fetchDashboardData();
            } catch (error) {
              console.error('Error deleting savings goal:', error);
              Alert.alert(t('home.error'), error.message || 'No se pudo eliminar el plan de ahorro.');
            }
          }
        }
      ]
    );
  };

  const summary = dashboardData?.summary || { totalIncome: 0, totalExpenses: 0, balance: 0 };
  const expensesByCategory = dashboardData?.expensesByCategory || [];
  
  // Calcular consumo real de cada presupuesto
  const budgetsWithSpent = budgets.map(b => {
    const expense = expensesByCategory.find(c => c.category_id === b.category_id);
    return {
      ...b,
      spent: expense ? parseFloat(expense.total) : 0
    };
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FB00FF" />
        }
      >
        {/* Header: User Profile & Quick Actions */}
        
          <View style={styles.header}>
            <View style={styles.userProfile}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {userName ? userName.substring(0, 2).toUpperCase() : 'U'}
                </Text>
              </View>
              <View style={styles.welcomeTextContainer}>
                <Text style={[styles.welcomeSubtitle, { color: colors.subtext }]}>{t('home.hello')}</Text>
                <Text style={[styles.welcomeTitle, { color: colors.text }]}>{fullName || userName}</Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity style={[styles.headerButton, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }]}>
                <Ionicons name="headset-outline" size={20} color={colors.text} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.headerButton, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }]}>
                <Ionicons name="notifications-outline" size={20} color={colors.text} />
                <View style={styles.badge} />
              </TouchableOpacity>
            </View>
          </View>
        

        {/* Total Balance Card with Magenta Backlight Glow */}
        
          <View style={styles.balanceCardWrapper}>
            {/* Slimmer Organic Magenta Backlight Glow */}
            <View style={styles.magentaBacklightGlow} pointerEvents="none">
              <Svg height="110" width="100%">
                <Defs>
                  <RadialGradient id="organicBacklight" cx="50%" cy="72%" r="36%" fx="50%" fy="72%">
                    <Stop offset="0%" stopColor="#FB00FF" stopOpacity="0.95" />
                    <Stop offset="35%" stopColor="#FB00FF" stopOpacity="0.55" />
                    <Stop offset="70%" stopColor="#FB00FF" stopOpacity="0.15" />
                    <Stop offset="100%" stopColor="#FB00FF" stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="110" fill="url(#organicBacklight)" rx={55} ry={55} />
              </Svg>
            </View>

            {/* Main Dark Balance Card */}
            <View style={styles.mainBalanceCard}>
              {/* Card Header Tag Username Handle */}
              <View style={styles.cardTagRow}>
                <Text style={styles.userHandleText}>
                  ${userName ? userName.toLowerCase().replace(/\s+/g, '') : 'usuario'}
                </Text>
              </View>

              {/* Top: Balance info & Eye button */}
              <View style={styles.balanceHeaderRow}>
                <View>
                  <Text style={styles.balanceLabel}>{t('home.totalBalance')}</Text>
                  <Text style={styles.balanceValue}>
                    {hideBalance ? '••••••' : formatCurrency(summary.balance)}
                  </Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setHideBalance(!hideBalance)} 
                  style={styles.eyeCircleButton}
                  activeOpacity={0.7}
                >
                  <Ionicons name={hideBalance ? "eye-off-outline" : "eye-outline"} size={16} color="#fff" />
                </TouchableOpacity>
              </View>

              {/* Bottom: Split Sub-cards */}
              <View style={styles.statsCardsRow}>
                <View style={styles.statSubCard}>
                  <Text style={styles.statSubCardLabel}>{t('home.income')}</Text>
                  <Text style={styles.statSubCardValue}>{formatCurrency(summary.totalIncome)}</Text>
                </View>
                <View style={styles.statSubCard}>
                  <Text style={styles.statSubCardLabel}>{t('home.expenses')}</Text>
                  <Text style={styles.statSubCardValue}>{formatCurrency(summary.totalExpenses)}</Text>
                </View>
              </View>
            </View>
          </View>
        

        {/* Limits & Budgets Progress Card */}
        <TouchableOpacity 
          style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
          activeOpacity={0.85}
          onPress={() => setIsBudgetsModalVisible(true)}
        >
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.cardSectionTitle, { color: colors.text }]}>{t('home.budgetLimits')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#FB00FF', marginRight: 4 }}>Gestionar</Text>
              <Ionicons name="chevron-forward-outline" size={14} color="#FB00FF" />
            </View>
          </View>
          {budgets.length === 0 ? (
            <View style={styles.emptyStateBox}>
              <Ionicons name="options-outline" size={24} color="#94a3b8" style={{ marginBottom: 6 }} />
              <Text style={[styles.emptyStateTitle, { color: colors.text }]}>{t('home.noBudgets')}</Text>
              <Text style={[styles.emptyStateSubtitle, { color: colors.subtext }]}>{t('home.noBudgetsDesc')}</Text>
            </View>
          ) : (
            budgetsWithSpent.map((budget, idx) => {
              const spent = budget.spent || 0;
              const limit = budget.limit_amount || 1;
              const progress = Math.min(spent / limit, 1);
              const progressPercent = progress * 100;
              
              return (
                <View key={budget.id || idx} style={styles.budgetProgressContainer}>
                  <View style={styles.budgetLabelsRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
                      <View style={[styles.catDot, { backgroundColor: budget.category_color || '#FB00FF', marginRight: 8 }]} />
                      <Text style={[styles.budgetLabelLeft, { color: colors.subtext }]} numberOfLines={1}>
                        {t('home.limitLabel')} {budget.category_name || t('home.general')}
                      </Text>
                    </View>
                    <Text style={[styles.budgetLabelRight, { color: colors.text }]}>
                      {formatCurrency(spent)} / {formatCurrency(limit)}
                    </Text>
                  </View>

                  <View style={styles.mockupProgressBarContainer}>
                    <View style={styles.mockupProgressBarBg}>
                      <View style={[styles.mockupProgressBarFill, { width: `${progressPercent}%`, backgroundColor: budget.category_color || '#FB00FF' }]} />
                      <View style={[styles.mockupProgressBarKnob, { left: `${Math.max(0, Math.min(progressPercent - 3, 95))}%`, borderColor: budget.category_color || '#FB00FF' }]} />
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </TouchableOpacity>

        {/* Transactions Section */}
        <View style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          
            <View style={styles.sectionHeaderRow}>
              
                <Text style={[styles.cardSectionTitle, { color: colors.text }]}>{t('home.recentTransactions')}</Text>
              
              <TouchableOpacity 
                style={[styles.viewAllPill, { backgroundColor: 'transparent', paddingHorizontal: 0 }]}
                onPress={() => setIsAllTransactionsModalVisible(true)}
                activeOpacity={0.7}
              >
                <Text style={[styles.viewAllText, { color: colors.primary, fontSize: 13 }]}>{t('home.viewAll')}</Text>
              </TouchableOpacity>
            </View>
          
          
          {transactions.length === 0 ? (
            <View style={styles.emptyStateBox}>
              <Ionicons name="receipt-outline" size={24} color="#94a3b8" style={{ marginBottom: 6 }} />
              <Text style={[styles.emptyStateTitle, { color: colors.text }]}>{t('home.noTransactions')}</Text>
              <Text style={[styles.emptyStateSubtitle, { color: colors.subtext }]}>{t('home.noTransactionsDesc')}</Text>
            </View>
          ) : (
            transactions.slice(0, 5).map((tx, idx) => {
              const isExpense = tx.type === 'expense';
              const displayAmount = (isExpense ? '-' : '+') + formatCurrency(tx.amount);
              
              return (
                <View key={tx.id || idx} style={styles.mockupTransactionRow}>
                  <View style={[styles.squircleIconContainer, { backgroundColor: colors.buttonNonPinkBg }]}>
                    <Ionicons 
                      name={isExpense ? "arrow-down-outline" : "arrow-up-outline"} 
                      size={20} 
                      color={isExpense ? "#ef4444" : "#10b981"} 
                    />
                  </View>
                  <View style={styles.transactionDetails}>
                    <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.mockupTransactionName, { color: colors.text }]}>{tx.description}</Text>
                    <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.mockupTransactionDesc, { color: colors.subtext }]}>
                      {tx.category_name || (isExpense ? t('home.online') : t('home.salary'))} • {formatTransactionDate(tx.date)}
                    </Text>
                  </View>
                  <Text style={[styles.mockupTransactionAmount, { color: colors.text }]}>
                    {displayAmount}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        {/* Savings Goals (Planes de Ahorro) Section */}
        <TouchableOpacity 
          style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
          activeOpacity={0.85}
          onPress={() => setIsSavingsManagementModalVisible(true)}
        >
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.cardSectionTitle, { color: colors.text }]}>{t('home.savingsPlans')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#FB00FF', marginRight: 4 }}>Gestionar</Text>
              <Ionicons name="chevron-forward-outline" size={14} color="#FB00FF" />
            </View>
          </View>
          {savingsGoals.length === 0 ? (
            <View style={styles.emptyStateBox}>
              <Ionicons name="golf-outline" size={24} color="#94a3b8" style={{ marginBottom: 6 }} />
              <Text style={[styles.emptyStateTitle, { color: colors.text }]}>{t('home.noSavings')}</Text>
              <Text style={[styles.emptyStateSubtitle, { color: colors.subtext }]}>{t('home.noSavingsDesc')}</Text>
            </View>
          ) : (
            savingsGoals.map((goal, idx) => {
              const target = goal.target_amount || 1;
              const current = goal.current_amount || 0;
              const progress = Math.min(current / target, 1);
              const progressPercent = progress * 100;
              
              return (
                <View key={goal.id || idx} style={styles.savingsGoalItem}>
                  <View style={styles.savingsGoalHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
                      <View style={[styles.catDot, { backgroundColor: goal.color_theme || '#FB00FF', marginRight: 8 }]} />
                      <Text style={[styles.savingsGoalName, { color: colors.text }]} numberOfLines={1}>{goal.name}</Text>
                    </View>
                    <Text style={[styles.savingsGoalAmounts, { color: colors.subtext }]}>
                      {formatCurrency(current)} / {formatCurrency(target)}
                    </Text>
                  </View>
                  <View style={styles.goalProgressBarBg}>
                    <View style={[styles.goalProgressBarFill, { width: `${progressPercent}%`, backgroundColor: goal.color_theme || '#FB00FF' }]} />
                  </View>
                </View>
              );
            })
          )}
        </TouchableOpacity>
        

        {/* Padding bottom to avoid cut-off from floating navigation bar */}
        <View style={{ height: 100 }} />

      </ScrollView>

      {/* Modal: All Transactions with Filters */}
      <Modal
        visible={isAllTransactionsModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsAllTransactionsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.modalBg, borderColor: colors.border, height: '90%' }]}>
            {/* Modal Header */}
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.receiptIconBadge}>
                  <Ionicons name="receipt" size={20} color="#FB00FF" />
                </View>
                <View style={{ marginLeft: 12 }}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>{t('home.allTransactions')}</Text>
                  <Text style={[styles.modalSubtitle, { color: colors.subtext }]}>{t('home.transactionHistory')}</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setIsAllTransactionsModalVisible(false)} style={[styles.closeButton, { backgroundColor: colors.buttonNonPinkBg }]}>
                <Ionicons name="close" size={20} color={colors.subtext} />
              </TouchableOpacity>
            </View>

            {/* Filter controls */}
            <View style={[styles.filtersSection, { backgroundColor: colors.isDark ? '#12131A' : '#f8fafc', borderBottomColor: colors.border }]}>
              {/* Type selector */}
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>{t('home.transactionType')}</Text>
                <View style={styles.filterPillsRow}>
                  <TouchableOpacity
                    style={[styles.filterPill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }, filterType === 'all' && styles.filterPillActive]}
                    onPress={() => setFilterType('all')}
                  >
                    <Text style={[styles.filterPillText, { color: colors.text }, filterType === 'all' && styles.filterPillTextActive]}>{t('home.both')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterPill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }, filterType === 'expense' && styles.filterPillActive]}
                    onPress={() => setFilterType('expense')}
                  >
                    <Text style={[styles.filterPillText, { color: colors.text }, filterType === 'expense' && styles.filterPillTextActive]}>{t('home.expenses')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterPill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }, filterType === 'income' && styles.filterPillActive]}
                    onPress={() => setFilterType('income')}
                  >
                    <Text style={[styles.filterPillText, { color: colors.text }, filterType === 'income' && styles.filterPillTextActive]}>{t('home.income')}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Date selector */}
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>{t('home.dateRange')}</Text>
                <View style={styles.filterPillsRow}>
                  <TouchableOpacity
                    style={[styles.filterPill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }, filterDateRange === 'all' && styles.filterPillActive]}
                    onPress={() => setFilterDateRange('all')}
                  >
                    <Text style={[styles.filterPillText, { color: colors.text }, filterDateRange === 'all' && styles.filterPillTextActive]}>{t('home.all')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterPill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }, filterDateRange === '7days' && styles.filterPillActive]}
                    onPress={() => setFilterDateRange('7days')}
                  >
                    <Text style={[styles.filterPillText, { color: colors.text }, filterDateRange === '7days' && styles.filterPillTextActive]}>{t('home.days7')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterPill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }, filterDateRange === '30days' && styles.filterPillActive]}
                    onPress={() => setFilterDateRange('30days')}
                  >
                    <Text style={[styles.filterPillText, { color: colors.text }, filterDateRange === '30days' && styles.filterPillTextActive]}>{t('home.days30')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.filterPill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }, filterDateRange === 'thismonth' && styles.filterPillActive]}
                    onPress={() => setFilterDateRange('thismonth')}
                  >
                    <Text style={[styles.filterPillText, { color: colors.text }, filterDateRange === 'thismonth' && styles.filterPillTextActive]}>{t('home.thisMonth')}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Category selector */}
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>{t('home.category')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesScroll}>
                  <TouchableOpacity
                    style={[styles.categoryPill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }, !filterCategoryId && [styles.categoryPillActive, { backgroundColor: '#FB00FF', borderColor: '#FB00FF' }]]}
                    onPress={() => setFilterCategoryId(null)}
                  >
                    <Text style={[styles.categoryPillText, { color: colors.text }, !filterCategoryId && [styles.categoryPillTextActive, { color: '#ffffff' }]]}>{t('home.allFeminine')}</Text>
                  </TouchableOpacity>
                  {categories.map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      style={[
                        styles.categoryPill,
                        { backgroundColor: colors.buttonNonPinkBg, borderColor: c.color },
                        filterCategoryId === c.id && [styles.categoryPillActive, { backgroundColor: '#FB00FF', borderColor: '#FB00FF' }]
                      ]}
                      onPress={() => setFilterCategoryId(c.id)}
                    >
                      <View style={[styles.catDot, { backgroundColor: c.color, marginRight: 6 }]} />
                      <Text style={[styles.categoryPillText, { color: colors.text }, filterCategoryId === c.id && [styles.categoryPillTextActive, { color: '#ffffff' }]]}>
                        {c.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>

            {/* Scrollable list of matched transactions */}
            <ScrollView contentContainerStyle={styles.modalBody} showsVerticalScrollIndicator={false}>
              {getFilteredTransactions().length === 0 ? (
                <View style={[styles.emptyStateBox, { marginTop: 40 }]}>
                  <Ionicons name="search-outline" size={32} color="#94a3b8" style={{ marginBottom: 8 }} />
                  <Text style={styles.emptyStateTitle}>{t('home.noMatches')}</Text>
                  <Text style={styles.emptyStateSubtitle}>{t('home.noMatchesDesc')}</Text>
                </View>
              ) : (
                getFilteredTransactions().map((tx, idx) => {
                  const isExpense = tx.type === 'expense';
                  const displayAmount = (isExpense ? '-' : '+') + formatCurrency(tx.amount);
                  
                  return (
                    <View key={tx.id || idx} style={styles.mockupTransactionRow}>
                      <View style={[styles.squircleIconContainer, { backgroundColor: colors.buttonNonPinkBg }]}>
                        <Ionicons 
                          name={isExpense ? "arrow-down-outline" : "arrow-up-outline"} 
                          size={20} 
                          color={isExpense ? "#ef4444" : "#10b981"} 
                        />
                      </View>
                      
                      <View style={styles.transactionDetails}>
                        <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.mockupTransactionName, { color: colors.text }]}>{tx.description}</Text>
                        <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.mockupTransactionDesc, { color: colors.subtext }]}>
                          {tx.category_name || (isExpense ? t('home.expense') : t('home.income'))} • {formatTransactionDate(tx.date)} • {tx.bank_account_name || t('home.cash')}
                        </Text>
                      </View>
                      
                      <Text style={[styles.mockupTransactionAmount, { color: isExpense ? '#ef4444' : '#10b981' }]}>
                        {displayAmount}
                      </Text>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal: Adjust Savings Goal */}
      <Modal
        visible={isSavingsModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setIsSavingsModalVisible(false)}
      >
        <View style={[styles.modalOverlay, { justifyContent: 'center', alignItems: 'center' }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.modalBg, borderColor: colors.border, width: '90%', borderRadius: 24, paddingTop: 24, paddingHorizontal: 24, paddingBottom: 24, height: 'auto' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.text }]}>{t('home.adjustSavingsTitle')}</Text>
                <Text style={[styles.modalSubtitle, { color: colors.subtext }]}>{selectedSavingsGoal?.name}</Text>
              </View>
              <TouchableOpacity onPress={() => setIsSavingsModalVisible(false)} style={[styles.closeButton, { backgroundColor: colors.buttonNonPinkBg }]}>
                <Ionicons name="close" size={20} color={colors.subtext} />
              </TouchableOpacity>
            </View>

            <View style={styles.filterGroup}>
              <Text style={[styles.filterLabel, { color: colors.text }]}>{t('home.amountLabel')}</Text>
              <TextInput
  keyboardAppearance={colors.isDark ? 'dark' : 'light'}
                style={[styles.modalTextInput, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text, marginTop: 8 }]}
                value={savingsAdjustmentAmount}
                onChangeText={setSavingsAdjustmentAmount}
                placeholder="0.00"
                placeholderTextColor={colors.subtext}
                keyboardType="numeric"
                autoFocus
              />
            </View>

            <TouchableOpacity 
              style={styles.modalSubmitButton} 
              onPress={handleAdjustSavings}
              disabled={adjustingSavings}
              activeOpacity={0.8}
            >
              {adjustingSavings ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text style={styles.modalSubmitButtonText}>{t('home.save')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Bottom Sheet Modal: Manage Budgets */}
      <Modal
        visible={isBudgetsModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsBudgetsModalVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsBudgetsModalVisible(false)}
        >
          <TouchableOpacity 
            activeOpacity={1}
            style={[styles.bottomSheetContainer, { backgroundColor: colors.modalBg, borderColor: colors.border }]}
          >
            <View style={styles.bottomSheetDragHandle} />
            <View style={styles.bottomSheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>{t('home.manageBudgetsTitle')}</Text>
                <Text style={[styles.modalSubtitle, { color: colors.subtext }]}>{t('home.manageBudgetsDesc')}</Text>
              </View>
              <TouchableOpacity onPress={() => setIsBudgetsModalVisible(false)} style={[styles.closeButton, { backgroundColor: colors.buttonNonPinkBg }]}>
                <Ionicons name="close" size={20} color={colors.subtext} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {budgets.length === 0 ? (
                <View style={[styles.emptyStateBox, { marginVertical: 20 }]}>
                  <Ionicons name="options-outline" size={28} color="#94a3b8" style={{ marginBottom: 6 }} />
                  <Text style={[styles.emptyStateTitle, { color: colors.text }]}>{t('home.noBudgets')}</Text>
                  <Text style={[styles.emptyStateSubtitle, { color: colors.subtext }]}>{t('home.noBudgetsDesc')}</Text>
                </View>
              ) : (
                budgetsWithSpent.map((budget) => {
                  const spent = budget.spent || 0;
                  const limit = budget.limit_amount || 1;
                  const progress = Math.min(spent / limit, 1);
                  const progressPercent = progress * 100;

                  return (
                    <View key={budget.id} style={[styles.managementCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                      <View style={styles.managementCardHeader}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                          <View style={[styles.catDot, { backgroundColor: budget.category_color || '#FB00FF', width: 12, height: 12, borderRadius: 6, marginRight: 8 }]} />
                          <Text style={[styles.managementCardName, { color: colors.text }]}>
                            {budget.category_name || t('home.general')}
                          </Text>
                        </View>
                        <Text style={[styles.managementCardAmounts, { color: colors.text }]}>
                          {formatCurrency(spent)} / {formatCurrency(limit)}
                        </Text>
                      </View>

                      <View style={[styles.goalProgressBarBg, { marginVertical: 10 }]}>
                        <View style={[styles.goalProgressBarFill, { width: `${progressPercent}%`, backgroundColor: budget.category_color || '#FB00FF' }]} />
                      </View>

                      <View style={styles.managementCardActions}>
                        <TouchableOpacity
                          style={[styles.managementActionButton, { backgroundColor: colors.buttonNonPinkBg }]}
                          onPress={() => {
                            setIsBudgetsModalVisible(false);
                            router.push({ pathname: '/add-budget', params: { id: budget.id, category_id: budget.category_id, limit_amount: budget.limit_amount } });
                          }}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="pencil-outline" size={15} color={colors.text} style={{ marginRight: 4 }} />
                          <Text style={[styles.managementActionText, { color: colors.text }]}>Editar</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.managementActionButton, { backgroundColor: colors.isDark ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.08)' }]}
                          onPress={() => handleDeleteBudget(budget.id)}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="trash-outline" size={15} color="#ef4444" style={{ marginRight: 4 }} />
                          <Text style={[styles.managementActionText, { color: '#ef4444' }]}>Eliminar</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalSubmitButton, { marginTop: 16 }]}
              onPress={() => {
                setIsBudgetsModalVisible(false);
                router.push('/add-budget');
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.modalSubmitButtonText}>{t('home.addBudgetBtn')}</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Bottom Sheet Modal: Manage Savings Plans */}
      <Modal
        visible={isSavingsManagementModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsSavingsManagementModalVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsSavingsManagementModalVisible(false)}
        >
          <TouchableOpacity 
            activeOpacity={1}
            style={[styles.bottomSheetContainer, { backgroundColor: colors.modalBg, borderColor: colors.border }]}
          >
            <View style={styles.bottomSheetDragHandle} />
            <View style={styles.bottomSheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>{t('home.manageSavingsTitle')}</Text>
                <Text style={[styles.modalSubtitle, { color: colors.subtext }]}>{t('home.manageSavingsDesc')}</Text>
              </View>
              <TouchableOpacity onPress={() => setIsSavingsManagementModalVisible(false)} style={[styles.closeButton, { backgroundColor: colors.buttonNonPinkBg }]}>
                <Ionicons name="close" size={20} color={colors.subtext} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {savingsGoals.length === 0 ? (
                <View style={[styles.emptyStateBox, { marginVertical: 20 }]}>
                  <Ionicons name="golf-outline" size={28} color="#94a3b8" style={{ marginBottom: 6 }} />
                  <Text style={[styles.emptyStateTitle, { color: colors.text }]}>{t('home.noSavings')}</Text>
                  <Text style={[styles.emptyStateSubtitle, { color: colors.subtext }]}>{t('home.noSavingsDesc')}</Text>
                </View>
              ) : (
                savingsGoals.map((goal) => {
                  const target = goal.target_amount || 1;
                  const current = goal.current_amount || 0;
                  const progress = Math.min(current / target, 1);
                  const progressPercent = progress * 100;

                  return (
                    <View key={goal.id} style={[styles.managementCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                      <View style={styles.managementCardHeader}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                          <View style={[styles.catDot, { backgroundColor: goal.color_theme || '#FB00FF', width: 12, height: 12, borderRadius: 6, marginRight: 8 }]} />
                          <Text style={[styles.managementCardName, { color: colors.text }]}>{goal.name}</Text>
                        </View>
                        <Text style={[styles.managementCardAmounts, { color: colors.text }]}>
                          {formatCurrency(current)} / {formatCurrency(target)}
                        </Text>
                      </View>

                      <View style={[styles.goalProgressBarBg, { marginVertical: 10 }]}>
                        <View style={[styles.goalProgressBarFill, { width: `${progressPercent}%`, backgroundColor: goal.color_theme || '#FB00FF' }]} />
                      </View>

                      <View style={styles.managementCardActions}>
                        <TouchableOpacity
                          style={[styles.managementActionButton, { backgroundColor: '#FB00FF' }]}
                          onPress={() => {
                            setIsSavingsManagementModalVisible(false);
                            setSelectedSavingsGoal(goal);
                            setIsSavingsModalVisible(true);
                          }}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="wallet-outline" size={15} color="#ffffff" style={{ marginRight: 4 }} />
                          <Text style={[styles.managementActionText, { color: '#ffffff' }]}>{t('home.adjustAmountBtn')}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.managementActionButton, { backgroundColor: colors.buttonNonPinkBg }]}
                          onPress={() => {
                            setIsSavingsManagementModalVisible(false);
                            router.push({ pathname: '/add-savings-goal', params: { id: goal.id, name: goal.name, target_amount: goal.target_amount, current_amount: goal.current_amount, color_theme: goal.color_theme } });
                          }}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="pencil-outline" size={15} color={colors.text} style={{ marginRight: 4 }} />
                          <Text style={[styles.managementActionText, { color: colors.text }]}>Editar</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.managementActionButton, { backgroundColor: colors.isDark ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.08)' }]}
                          onPress={() => handleDeleteSavingsGoal(goal.id)}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="trash-outline" size={15} color="#ef4444" style={{ marginRight: 4 }} />
                          <Text style={[styles.managementActionText, { color: '#ef4444' }]}>Eliminar</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalSubmitButton, { marginTop: 16 }]}
              onPress={() => {
                setIsSavingsManagementModalVisible(false);
                router.push('/add-savings-goal');
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.modalSubmitButtonText}>{t('home.addSavingsBtn')}</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Slide-based Tutorial Modal */}
      <TutorialModal 
        visible={isTutorialVisible} 
        onClose={handleCloseTutorial} 
      />

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA', // Fondo off-white limpio del mockup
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
    marginBottom: 24,
    marginTop: Platform.OS === 'ios' ? 10 : 25,
  },
  userProfile: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  welcomeTextContainer: {
    justifyContent: 'center',
  },
  welcomeSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '500',
  },
  welcomeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    textTransform: 'capitalize',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  badge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ef4444',
  },
  balanceCardWrapper: {
    position: 'relative',
    marginTop: 15,
    marginBottom: 20,
  },
  magentaBacklightGlow: {
    position: 'absolute',
    top: -38,
    left: -20,
    right: -20,
    height: 110,
    zIndex: 0,
  },
  mainBalanceCard: {
    backgroundColor: '#0d0e15',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#FB00FF',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.55,
    shadowRadius: 20,
    elevation: 12,
    zIndex: 1,
  },
  cardTagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  cardAccountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  cardAccountPillText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  userHandleText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  balanceHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  balanceLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.55)',
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  balanceValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  eyeCircleButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsCardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: -4,
  },
  statSubCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  statSubCardLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  statSubCardValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    marginTop: 4,
  },
  whiteCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
  },
  cardSectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 16,
  },
  budgetProgressContainer: {
    marginBottom: 20,
  },
  mockupProgressBarContainer: {
    height: 18,
    justifyContent: 'center',
    marginBottom: 10,
  },
  mockupProgressBarBg: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#f1f5f9',
    overflow: 'visible',
    position: 'relative',
  },
  mockupProgressBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  mockupProgressBarKnob: {
    position: 'absolute',
    top: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    borderWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  budgetLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  budgetLabelLeft: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  budgetLabelRight: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  limitsButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 12,
  },
  limitsButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FB00FF',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  viewAllPill: {
    backgroundColor: '#f1f5f9',
    borderRadius: 99,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  viewAllText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '700',
  },
  filterPillsRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  filterPillActive: {
    backgroundColor: '#FAE8FF',
    borderRadius: 99,
    paddingVertical: 6,
    paddingHorizontal: 16,
    marginRight: 8,
  },
  filterPillActiveText: {
    color: '#FB00FF',
    fontSize: 12,
    fontWeight: '700',
  },
  filterPillInactive: {
    backgroundColor: '#f8fafc',
    borderRadius: 99,
    paddingVertical: 6,
    paddingHorizontal: 16,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterPillInactiveText: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
  },
  mockupTransactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  squircleIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  transactionDetails: {
    flex: 1,
    marginRight: 16,
    justifyContent: 'center',
  },
  mockupTransactionName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  mockupTransactionDesc: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '500',
    marginTop: 2,
  },
  mockupTransactionAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  savingsGoalItem: {
    marginBottom: 16,
  },
  savingsGoalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  savingsGoalName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  savingsGoalAmounts: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  goalProgressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#f1f5f9',
    overflow: 'hidden',
  },
  goalProgressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  emptyContainer: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 13,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 19, 26, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 10,
  },
  modalTextInput: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    fontWeight: '600',
  },
  modalSubmitButton: {
    backgroundColor: '#FB00FF',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    shadowColor: '#FB00FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  modalSubmitButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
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
  },
  receiptIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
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
  filtersSection: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#f8fafc',
  },
  filterGroup: {
    marginBottom: 12,
  },
  filterLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterPillActive: {
    backgroundColor: '#FB00FF',
    borderColor: '#FB00FF',
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  filterPillTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  categoriesScroll: {
    flexDirection: 'row',
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 6,
  },
  categoryPillActive: {
    backgroundColor: '#f1f5f9',
    borderColor: '#cbd5e1',
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  categoryPillTextActive: {
    color: '#0f172a',
    fontWeight: '700',
  },
  catDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  bottomSheetContainer: {
    width: '100%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    maxHeight: '85%',
  },
  bottomSheetDragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  bottomSheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  managementCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  managementCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  managementCardName: {
    fontSize: 14,
    fontWeight: '700',
  },
  managementCardAmounts: {
    fontSize: 13,
    fontWeight: '700',
  },
  managementCardActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  managementActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  managementActionText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
