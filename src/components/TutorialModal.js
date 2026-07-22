import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  Dimensions, 
  ScrollView, 
  TouchableOpacity,
  SafeAreaView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

const { width, height } = Dimensions.get('window');

export default function TutorialModal({ visible, onClose }) {
  const { t } = useLanguage();
  const { isDark, colors } = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollRef = useRef(null);

  const steps = [
    {
      title: t('tutorial.step1Title'),
      desc: t('tutorial.step1Desc'),
      icon: 'sparkles-outline',
    },
    {
      title: t('tutorial.step2Title'),
      desc: t('tutorial.step2Desc'),
      icon: 'business-outline',
    },
    {
      title: t('tutorial.step3Title'),
      desc: t('tutorial.step3Desc'),
      icon: 'document-text-outline',
    },
    {
      title: t('tutorial.step4Title'),
      desc: t('tutorial.step4Desc'),
      icon: 'cash-outline',
    },
    {
      title: t('tutorial.step5Title'),
      desc: t('tutorial.step5Desc'),
      icon: 'pie-chart-outline',
    },
    {
      title: t('tutorial.step6Title'),
      desc: t('tutorial.step6Desc'),
      icon: 'card-outline',
    },
    {
      title: t('tutorial.step7Title'),
      desc: t('tutorial.step7Desc'),
      icon: 'bar-chart-outline',
    }
  ];

  const handleScroll = (event) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / width);
    setCurrentIndex(index);
  };

  const goToNext = () => {
    if (currentIndex < steps.length - 1) {
      const nextIndex = currentIndex + 1;
      scrollRef.current?.scrollTo({ x: width * nextIndex, animated: true });
      setCurrentIndex(nextIndex);
    } else {
      onClose();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={[styles.overlay, { backgroundColor: isDark ? '#000000' : '#ffffff' }]}>
        <SafeAreaView style={{ flex: 1 }}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.skipButton}>
              <Text style={[styles.skipText, { color: colors.subtext }]}>{t('tutorial.skip')}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView 
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            style={styles.scrollView}
          >
            {steps.map((step, index) => (
              <View key={index} style={styles.slide}>
                <View style={styles.iconContainer}>
                  <Ionicons name={step.icon} size={80} color="#FB00FF" />
                </View>
                <Text style={[styles.title, { color: colors.text }]}>{step.title}</Text>
                <Text style={[styles.desc, { color: colors.subtext }]}>{step.desc}</Text>
              </View>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            {/* Pagination Dots */}
            <View style={styles.pagination}>
              {steps.map((_, index) => (
                <View 
                  key={index} 
                  style={[
                    styles.dot, 
                    currentIndex === index ? styles.activeDot : [styles.inactiveDot, { backgroundColor: isDark ? '#334155' : '#cbd5e1' }]
                  ]} 
                />
              ))}
            </View>

            {/* Next/Start Button */}
            <TouchableOpacity style={styles.nextButton} onPress={goToNext} activeOpacity={0.8}>
              <Text style={styles.nextButtonText}>
                {currentIndex === steps.length - 1 ? t('tutorial.start') : t('tutorial.next')}
              </Text>
              <Ionicons 
                name={currentIndex === steps.length - 1 ? "checkmark" : "arrow-forward"} 
                size={20} 
                color="#ffffff" 
              />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  skipButton: {
    padding: 8,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  slide: {
    width: width,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  iconContainer: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(251, 0, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 16,
  },
  desc: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    alignItems: 'center',
  },
  pagination: {
    flexDirection: 'row',
    marginBottom: 32,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: '#FB00FF',
    width: 24,
  },
  inactiveDot: {
  },
  nextButton: {
    backgroundColor: '#FB00FF',
    width: '100%',
    paddingVertical: 18,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FB00FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  nextButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginRight: 8,
  }
});
