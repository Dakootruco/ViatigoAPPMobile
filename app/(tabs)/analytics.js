import React, { useState, useEffect } from 'react';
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
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Defs, LinearGradient, Stop, Circle, G, Rect, Text as SvgText } from 'react-native-svg';
import { api } from '../../src/lib/api';
import { useTheme } from '../../src/context/ThemeContext';

import { useLanguage } from '../../src/context/LanguageContext';

const { width } = Dimensions.get('window');

export default function AnalyticsScreen() {
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [timeframe, setTimeframe] = useState('30d'); // Valor por defecto: 30 días

  const fetchAnalyticsData = async (currentTimeframe = timeframe) => {
    setLoading(true);
    try {
      const data = await api.get(`/dashboard?timeframe=${currentTimeframe}`);
      setDashboardData(data);
    } catch (error) {
      console.error('Error loading analytics data:', error);
      Alert.alert(t('analytics.error'), t('analytics.errorLoading'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const getSpendingLabelText = (tf) => {
    if (tf === '30d') return t('analytics.spent30d');
    if (tf === '3m') return t('analytics.spent3m');
    if (tf === '6m') return t('analytics.spent6m');
    if (tf === '1y') return t('analytics.spent1y');
    return t('analytics.spentAll');
  };

  useEffect(() => {
    fetchAnalyticsData(timeframe);
  }, [timeframe]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAnalyticsData(timeframe);
  };

  const formatCurrency = (val) => {
    if (val === undefined || val === null) return '$0.00';
    const isNegative = val < 0;
    const absVal = Math.abs(val);
    const formatted = absVal.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    return isNegative ? `-$${formatted}` : `$${formatted}`;
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color="#FB00FF" />
      </View>
    );
  }

  const formatShortCurrency = (val) => {
    if (val === 0) return '0';
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `${(val / 1000).toFixed(0)}k`;
    return `${val}`;
  };

  const summary = dashboardData?.summary || { totalIncome: 0, totalExpenses: 0, balance: 0 };
  const history = dashboardData?.monthlyHistory || [];
  const categories = dashboardData?.expensesByCategory || [];

  const hasHistory = history.length >= 1;

  let chartWidth = width - 40;
  let chartHeight = 180;
  let paddingX = 45; // Espacio a la izquierda para las etiquetas de los valores de Y
  let paddingY = 20;

  let expensePoints = [];
  let incomePoints = [];
  let expensePathD = '';
  let incomePathD = '';
  let expenseFillD = '';
  let incomeFillD = '';
  let chartLabels = [];
  let yLabels = [];

  if (hasHistory) {
    const incomes = history.map(h => parseFloat(h.income || 0));
    const expenses = history.map(h => parseFloat(h.expense || 0));
    chartLabels = history.map(h => {
      const parts = h.month.split('-');
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      return `${months[parseInt(parts[1], 10) - 1]} ${parts[0].substring(2)}`;
    });

    const maxVal = Math.max(...incomes, ...expenses, 1000);
    const minVal = 0;
    const valRange = maxVal - minVal || 1;

    // Y Axis Labels
    yLabels = [0, 0.25, 0.5, 0.75, 1.0].map(ratio => {
      const val = minVal + ratio * valRange;
      const y = chartHeight - paddingY - ratio * (chartHeight - paddingY * 2);
      return { val, y };
    });

    const isSinglePoint = history.length === 1;

    expensePoints = expenses.map((val, idx) => {
      const x = isSinglePoint 
        ? paddingX + (chartWidth - paddingX - 16) / 2
        : paddingX + (idx * (chartWidth - paddingX - 16)) / (expenses.length - 1);
      const y = chartHeight - paddingY - ((val - minVal) / valRange) * (chartHeight - paddingY * 2);
      return { x, y, val };
    });

    incomePoints = incomes.map((val, idx) => {
      const x = isSinglePoint
        ? paddingX + (chartWidth - paddingX - 16) / 2
        : paddingX + (idx * (chartWidth - paddingX - 16)) / (incomes.length - 1);
      const y = chartHeight - paddingY - ((val - minVal) / valRange) * (chartHeight - paddingY * 2);
      return { x, y, val };
    });

    if (isSinglePoint) {
      expensePathD = `M ${paddingX} ${expensePoints[0].y} L ${chartWidth - 30} ${expensePoints[0].y}`;
      expenseFillD = `M ${paddingX} ${expensePoints[0].y} L ${chartWidth - 30} ${expensePoints[0].y} L ${chartWidth - 30} ${chartHeight - paddingY} L ${paddingX} ${chartHeight - paddingY} Z`;
      incomePathD = `M ${paddingX} ${incomePoints[0].y} L ${chartWidth - 30} ${incomePoints[0].y}`;
      incomeFillD = `M ${paddingX} ${incomePoints[0].y} L ${chartWidth - 30} ${incomePoints[0].y} L ${chartWidth - 30} ${chartHeight - paddingY} L ${paddingX} ${chartHeight - paddingY} Z`;
      
      // Update points so dots are drawn at both ends to look like a full line
      expensePoints = [
        { x: paddingX, y: expensePoints[0].y, val: expensePoints[0].val },
        { x: chartWidth - 30, y: expensePoints[0].y, val: expensePoints[0].val }
      ];
      incomePoints = [
        { x: paddingX, y: incomePoints[0].y, val: incomePoints[0].val },
        { x: chartWidth - 30, y: incomePoints[0].y, val: incomePoints[0].val }
      ];
    } else {
      expensePathD = expensePoints.reduce((acc, p, idx) => {
        return acc + `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y} `;
      }, '');
      expenseFillD = expensePathD + `L ${expensePoints[expensePoints.length - 1].x} ${chartHeight - paddingY} L ${expensePoints[0].x} ${chartHeight - paddingY} Z`;

      incomePathD = incomePoints.reduce((acc, p, idx) => {
        return acc + `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y} `;
      }, '');
      incomeFillD = incomePathD + `L ${incomePoints[incomePoints.length - 1].x} ${chartHeight - paddingY} L ${incomePoints[0].x} ${chartHeight - paddingY} Z`;
    }
  }

  const totalExpenses = categories.reduce((sum, cat) => sum + cat.total, 0);

  // Agrupar categorías: tomar las top 4 y agrupar el resto para el gráfico concéntrico
  let displayCategories = [];
  if (categories.length > 5) {
    const top4 = categories.slice(0, 4);
    const rest = categories.slice(4);
    const restTotal = rest.reduce((sum, cat) => sum + cat.total, 0);
    displayCategories = [
      ...top4,
      {
        category_id: 'others',
        category_name: 'Otros Gastos',
        category_color: '#64748b',
        total: restTotal
      }
    ];
  } else {
    displayCategories = [...categories];
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FB00FF" />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('analytics.title')}</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity style={[styles.headerButton, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }]}>
              <Ionicons name="ellipsis-horizontal-outline" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Filtros de Rango de Tiempo (Timeframe Filter Pills) */}
        <View style={styles.timeframeRow}>
          <TouchableOpacity 
            style={timeframe === '30d' ? styles.activePill : [styles.inactivePill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }]}
            onPress={() => setTimeframe('30d')}
            activeOpacity={0.7}
          >
            <Text style={timeframe === '30d' ? styles.activePillText : [styles.inactivePillText, { color: colors.subtext }]}>{t('analytics.time30d')}</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={timeframe === '3m' ? styles.activePill : [styles.inactivePill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }]}
            onPress={() => setTimeframe('3m')}
            activeOpacity={0.7}
          >
            <Text style={timeframe === '3m' ? styles.activePillText : [styles.inactivePillText, { color: colors.subtext }]}>{t('analytics.time3m')}</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={timeframe === '6m' ? styles.activePill : [styles.inactivePill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }]}
            onPress={() => setTimeframe('6m')}
            activeOpacity={0.7}
          >
            <Text style={timeframe === '6m' ? styles.activePillText : [styles.inactivePillText, { color: colors.subtext }]}>{t('analytics.time6m')}</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={timeframe === '1y' ? styles.activePill : [styles.inactivePill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }]}
            onPress={() => setTimeframe('1y')}
            activeOpacity={0.7}
          >
            <Text style={timeframe === '1y' ? styles.activePillText : [styles.inactivePillText, { color: colors.subtext }]}>{t('analytics.time1y')}</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={timeframe === 'all' ? styles.activePill : [styles.inactivePill, { backgroundColor: colors.buttonNonPinkBg, borderColor: colors.border }]}
            onPress={() => setTimeframe('all')}
            activeOpacity={0.7}
          >
            <Text style={timeframe === 'all' ? styles.activePillText : [styles.inactivePillText, { color: colors.subtext }]}>{t('analytics.timeAll')}</Text>
          </TouchableOpacity>
        </View>

        {/* Total Spending Section */}
        <View style={styles.spendingSection}>
          <Text style={[styles.spendingLabel, { color: colors.subtext }]}>{getSpendingLabelText(timeframe)}</Text>
          <Text style={[styles.spendingValue, { color: colors.text }]}>{formatCurrency(summary.totalExpenses)}</Text>
        </View>

        {/* Line Chart Card */}
        <View style={[styles.chartCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          {!hasHistory ? (
            <View style={styles.emptyChartBox}>
              <Ionicons name="bar-chart-outline" size={32} color="#94a3b8" style={{ marginBottom: 8 }} />
              <Text style={[styles.emptyStateTitle, { color: colors.text }]}>{t('analytics.noData')}</Text>
              <Text style={[styles.emptyStateSubtitle, { color: colors.subtext }]}>{t('analytics.noDataDesc')}</Text>
            </View>
          ) : (
            <>
              {/* Encabezado del gráfico con leyenda */}
              <View style={styles.chartHeaderRow}>
                <Text style={styles.chartTitle}>{t('analytics.balanceOverview')}</Text>
                <View style={styles.legendContainer}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
                    <Text style={[styles.legendText, { color: '#ef4444' }]}>{t('home.expenses').toUpperCase()}</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
                    <Text style={[styles.legendText, { color: '#10b981' }]}>{t('home.income').toUpperCase()}</Text>
                  </View>
                </View>
              </View>

              <Svg width={chartWidth} height={chartHeight}>
                <Defs>
                  <LinearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor="#ef4444" stopOpacity="0.10" />
                    <Stop offset="100%" stopColor="#ef4444" stopOpacity="0.00" />
                  </LinearGradient>
                  <LinearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor="#10b981" stopOpacity="0.10" />
                    <Stop offset="100%" stopColor="#10b981" stopOpacity="0.00" />
                  </LinearGradient>
                </Defs>

                {/* Y Axis Labels and Horizontal Grid Lines */}
                {yLabels.map((lbl, idx) => (
                  <G key={idx}>
                    {/* Horizontal dotted grid line */}
                    <Path 
                      d={`M ${paddingX} ${lbl.y} L ${chartWidth - 30} ${lbl.y}`} 
                      stroke="#f1f5f9" 
                      strokeWidth="1" 
                      strokeDasharray="4 4" 
                    />
                    {/* Left label */}
                    <SvgText 
                      x={8} 
                      y={lbl.y + 3} 
                      fill="#94a3b8" 
                      fontSize="9" 
                      fontWeight="700"
                    >
                      {formatShortCurrency(lbl.val)}
                    </SvgText>
                  </G>
                ))}

                {/* Gradient Area Fills */}
                <Path d={incomeFillD} fill="url(#incomeGradient)" />
                <Path d={expenseFillD} fill="url(#expenseGradient)" />

                {/* Line Paths */}
                <Path d={incomePathD} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />
                <Path d={expensePathD} fill="none" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />

                {/* Dots on points */}
                {incomePoints.map((p, idx) => (
                  <Circle key={`in-${idx}`} cx={p.x} cy={p.y} r="3" fill="#10b981" />
                ))}
                {expensePoints.map((p, idx) => (
                  <Circle key={`ex-${idx}`} cx={p.x} cy={p.y} r="3" fill="#ef4444" />
                ))}
              </Svg>

              {/* X Axis Labels */}
              <View style={styles.chartLabelsRow}>
                {chartLabels.map((lbl, idx) => (
                  <Text key={idx} style={styles.chartLabelText}>{lbl}</Text>
                ))}
              </View>
            </>
          )}
        </View>

        {/* Analytics Breakdown Grid */}
        <View style={styles.breakdownGrid}>
          <View style={[styles.breakdownItem, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Text style={[styles.breakdownLabel, { color: colors.subtext }]}>{t('analytics.netBalance')}</Text>
            <Text style={[styles.breakdownValue, summary.balance >= 0 ? styles.positiveText : styles.negativeText]}>
              {formatCurrency(summary.balance)}
            </Text>
          </View>
          <View style={[styles.breakdownItem, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Text style={[styles.breakdownLabel, { color: colors.subtext }]}>Porcentaje</Text>
            <Text style={[styles.breakdownValue, { color: colors.text }]}>
              {summary.totalIncome > 0 ? `${Math.round((summary.totalExpenses / summary.totalIncome) * 100)}%` : '0%'}
            </Text>
          </View>
        </View>

        {/* Category Breakdown list */}
        <View style={[styles.whiteCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <View style={styles.breakdownHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('analytics.expensesByCategory')}</Text>
          </View>

          {categories.length === 0 ? (
            <View style={[styles.emptyStateBox, { backgroundColor: colors.isDark ? '#1a1b26' : '#f8fafc', borderColor: colors.border }]}>
              <Ionicons name="pie-chart-outline" size={24} color={colors.subtext} style={{ marginBottom: 6 }} />
              <Text style={[styles.emptyStateTitle, { color: colors.text }]}>{t('analytics.noData')}</Text>
              <Text style={[styles.emptyStateSubtitle, { color: colors.subtext }]}>{t('analytics.noDataDesc')}</Text>
            </View>
          ) : (
            <>
              {/* Concentric Progress Ring Chart */}
              <View style={styles.chartWrapper}>
                <Svg width={220} height={220} viewBox="0 0 220 220">
                  {displayCategories.map((cat, idx) => {
                    const R_i = 105 - idx * 9; // Radios concéntricos más grandes y juntos (hoyo interior más amplio)
                    const C_i = 2 * Math.PI * R_i;
                    const pct = totalExpenses > 0 ? (cat.total / totalExpenses) : 0;
                    const strokeLength = C_i * pct;
                    
                    return (
                      <G key={cat.category_id || idx} transform="rotate(-90 110 110)">
                        {/* Círculo de Fondo (Track) */}
                        <Circle 
                          cx={110} 
                          cy={110} 
                          r={R_i} 
                          fill="none" 
                          stroke="#f8fafc" 
                          strokeWidth={6} 
                        />
                        {/* Círculo de Progreso */}
                        {pct > 0 && (
                          <Circle 
                            cx={110} 
                            cy={110} 
                            r={R_i} 
                            fill="none" 
                            stroke={cat.category_color || '#64748b'} 
                            strokeWidth={6} 
                            strokeDasharray={`${strokeLength} ${C_i}`}
                            strokeLinecap="round"
                          />
                        )}
                      </G>
                    );
                  })}
                  </Svg>
                  {/* Etiquetas centrales del gráfico usando React Native Text absoluto */}
                  <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ color: colors.subtext, fontSize: 10, fontWeight: '800', letterSpacing: 0.8, marginBottom: 4 }}>{t('analytics.totalExpenses').toUpperCase()}</Text>
                    <Text style={{ color: colors.text, fontSize: 18, fontWeight: '900' }}>{formatCurrency(totalExpenses)}</Text>
                  </View>
              </View>

              {/* Lista de categorías con porcentajes */}
              {displayCategories.map((cat, idx) => {
                const percentage = totalExpenses > 0 ? Math.round((cat.total / totalExpenses) * 100) : 0;
                return (
                  <View key={cat.category_id || idx} style={styles.breakdownRow}>
                    <View style={styles.breakdownRowLeft}>
                      <View style={[styles.categoryPillColor, { backgroundColor: cat.category_color || '#64748b' }]} />
                      <Text style={[styles.categoryName, { color: colors.text }]} numberOfLines={1} ellipsizeMode="tail">
                        {cat.category_name}
                      </Text>
                    </View>
                    <View style={styles.breakdownRowRight}>
                      <Text style={[styles.categoryAmount, { color: colors.text }]}>{formatCurrency(cat.total)}</Text>
                      <View style={styles.percentageBadge}>
                        <Text style={[styles.percentageText, { color: colors.subtext }]}>{percentage}%</Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </>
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
  spendingSection: {
    marginBottom: 20,
    paddingLeft: 4,
  },
  spendingLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
    marginBottom: 4,
  },
  spendingValue: {
    fontSize: 34,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  chartCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
  },
  chartHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  chartTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  legendContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  legendText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  chartLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingLeft: 45, // Alinear con el área de dibujo de las líneas
    paddingRight: 16,
    marginTop: 8,
  },
  chartLabelText: {
    fontSize: 9.5,
    color: '#94a3b8',
    fontWeight: '700',
  },
  breakdownGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  breakdownItem: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  breakdownLabel: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  positiveText: {
    color: '#10b981',
  },
  negativeText: {
    color: '#ef4444',
  },
  whiteCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  breakdownHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  dropdownText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  chartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
  },
  breakdownRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  breakdownRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryPillColor: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  categoryName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    flexShrink: 1,
  },
  categoryTotal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  percentageBadge: {
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 36,
    alignItems: 'center',
  },
  percentageText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748b',
  },
  emptyContainer: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 13,
  },
  emptyChartBox: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 180,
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
    width: '100%',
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
  timeframeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 6,
  },
  activePill: {
    flex: 1,
    backgroundColor: '#FB00FF', // Color morado premium consistente
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FB00FF',
  },
  inactivePill: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  activePillText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  inactivePillText: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '600',
  },
});
