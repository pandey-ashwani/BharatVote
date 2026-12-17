import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookOpen, ShieldCheck, BarChart3, ArrowRight } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { COLORS, RADIUS } from '../utils/theme';
import { TricolorRibbon } from '../components/TricolorBanner';
import { BharatVoteLogo } from '../components/BharatVoteLogo';
import { AppButton } from '../components/AppButton';

const SLIDES = [
  {
    icon: BookOpen,
    title: 'Explore Candidates & Manifestos',
    description:
      'Review candidate profiles, party information, and development plans in your constituency.',
    color: COLORS.saffron,
  },
  {
    icon: ShieldCheck,
    title: 'Cast Your Vote Privately',
    description:
      'Participate in mock elections with one-vote-per-election checks and anonymous demo ballots.',
    color: COLORS.green,
  },
  {
    icon: BarChart3,
    title: 'Track Election Results',
    description:
      'View voter turnout and clear constituency-wise results once polls conclude.',
    color: COLORS.navy,
  },
];

export const OnboardingScreen: React.FC = () => {
  const { completeOnboarding } = useAuth();
  const [index, setIndex] = useState(0);
  const current = SLIDES[index];
  const Icon = current.icon;

  const handleNext = async () => {
    if (index < SLIDES.length - 1) {
      setIndex(index + 1);
    } else {
      await completeOnboarding();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <TricolorRibbon />
      <View style={styles.inner}>
        <View style={styles.topRow}>
          <BharatVoteLogo size="sm" variant="full" />
          <TouchableOpacity onPress={completeOnboarding} style={styles.skipBtn}>
            <Text style={styles.skipTxt}>Skip</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.hero}>
          <View style={[styles.iconBox, { backgroundColor: `${current.color}14` }]}>
            <Icon size={44} color={current.color} />
          </View>
          <Text style={styles.title}>{current.title}</Text>
          <Text style={styles.desc}>{current.description}</Text>
        </View>

        <View style={styles.bottom}>
          <View style={styles.dots}>
            {SLIDES.map((_, i) => (
              <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
            ))}
          </View>

          <AppButton
            label={index === SLIDES.length - 1 ? 'Get Started' : 'Next'}
            onPress={handleNext}
            icon={<ArrowRight size={17} color={COLORS.white} />}
          />

          <Text style={styles.disclaimer}>
            Educational demo platform · Not an official ECI application
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  inner: { flex: 1, padding: 20, justifyContent: 'space-between' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  skipBtn: { paddingVertical: 8, paddingHorizontal: 12 },
  skipTxt: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  hero: { alignItems: 'center', paddingHorizontal: 12 },
  iconBox: {
    width: 96,
    height: 96,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
  },
  desc: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  bottom: { gap: 16, paddingBottom: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#CBD5E1' },
  dotActive: { width: 22, backgroundColor: COLORS.navy },
  disclaimer: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: 'center',
    borderRadius: RADIUS.sm,
  },
});
