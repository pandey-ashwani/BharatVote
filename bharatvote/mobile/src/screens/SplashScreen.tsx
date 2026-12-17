import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { COLORS } from '../utils/theme';
import { TricolorRibbon } from '../components/TricolorBanner';
import { BharatVoteLogo } from '../components/BharatVoteLogo';

export const SplashScreen: React.FC = () => {
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    }).start();
  }, [fade]);

  return (
    <View style={styles.container}>
      <TricolorRibbon />
      <Animated.View style={[styles.center, { opacity: fade }]}>
        <BharatVoteLogo size="lg" variant="full" tone="dark" showTagline />
      </Animated.View>
      <Text style={styles.footer}>
        Educational Election Simulation · Not an official ECI app
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'space-between',
  },
  center: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  footer: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    paddingBottom: 32,
    paddingHorizontal: 20,
  },
});
