import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Clock } from 'lucide-react-native';
import { useCountdown } from '../hooks/useCountdown';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';

interface CountdownCardProps {
  title: string;
  targetDate: string;
}

export const CountdownCard: React.FC<CountdownCardProps> = ({ title, targetDate }) => {
  const { days, hours, minutes, seconds, expired } = useCountdown(targetDate);

  const items = [
    { label: 'Days', value: days },
    { label: 'Hrs', value: hours },
    { label: 'Min', value: minutes },
    { label: 'Sec', value: seconds },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Clock size={15} color={COLORS.saffron} />
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>

      {expired ? (
        <Text style={styles.expiredText}>Voting window ended</Text>
      ) : (
        <View style={styles.grid}>
          {items.map((item) => (
            <View key={item.label} style={styles.box}>
              <Text style={styles.num}>{String(item.value).padStart(2, '0')}</Text>
              <Text style={styles.lbl}>{item.label}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  box: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  num: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
  },
  lbl: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  expiredText: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 6,
  },
});
