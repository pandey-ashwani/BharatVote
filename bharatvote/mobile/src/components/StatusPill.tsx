import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../utils/theme';

const STATUS_STYLES: Record<string, { bg: string; text: string; label?: string }> = {
  active: { bg: COLORS.greenSoft, text: COLORS.green, label: 'LIVE VOTING' },
  verified: { bg: COLORS.greenSoft, text: COLORS.green },
  approved: { bg: COLORS.greenSoft, text: COLORS.green },
  voted: { bg: COLORS.greenSoft, text: COLORS.green, label: 'PARTICIPATED' },
  upcoming: { bg: COLORS.saffronSoft, text: '#B45309' },
  pending: { bg: COLORS.saffronSoft, text: '#B45309' },
  submitted: { bg: COLORS.saffronSoft, text: '#B45309' },
  results_published: { bg: '#E0EAFF', text: COLORS.navy, label: 'RESULTS OUT' },
  ended: { bg: '#EEF2F6', text: COLORS.textSecondary },
  rejected: { bg: COLORS.dangerSoft, text: COLORS.danger },
};

export const StatusPill: React.FC<{ status: string }> = ({ status }) => {
  const cfg = STATUS_STYLES[status] || { bg: '#EEF2F6', text: COLORS.textSecondary };
  const label = cfg.label || status.replace(/_/g, ' ').toUpperCase();
  return (
    <View style={[styles.pill, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.text, { color: cfg.text }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
