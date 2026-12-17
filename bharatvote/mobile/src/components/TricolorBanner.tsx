import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS } from '../utils/theme';

export const TricolorRibbon: React.FC = () => (
  <View style={styles.ribbon}>
    <View style={[styles.stripe, { backgroundColor: COLORS.saffron }]} />
    <View style={[styles.stripe, { backgroundColor: COLORS.white }]} />
    <View style={[styles.stripe, { backgroundColor: COLORS.green }]} />
  </View>
);

const styles = StyleSheet.create({
  ribbon: {
    flexDirection: 'row',
    height: 3,
    width: '100%',
  },
  stripe: {
    flex: 1,
  },
});
