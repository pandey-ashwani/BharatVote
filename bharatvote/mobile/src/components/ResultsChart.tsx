import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { CandidateTally } from '../types';
import { COLORS, RADIUS } from '../utils/theme';

export const TurnoutDonutChart: React.FC<{
  percentage: number;
  votesCast: number;
  eligibleVoters: number;
}> = ({ percentage, votesCast, eligibleVoters }) => {
  const radius = 42;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <View style={styles.donutCard}>
      <Svg width={108} height={108} viewBox="0 0 108 108">
        <G rotation="-90" origin="54, 54">
          <Circle
            cx="54"
            cy="54"
            r={radius}
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <Circle
            cx="54"
            cy="54"
            r={radius}
            stroke={COLORS.green}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
          />
        </G>
      </Svg>
      <View style={styles.donutInfo}>
        <Text style={styles.donutPct}>{clamped}%</Text>
        <Text style={styles.donutTitle}>Voter Turnout</Text>
        <Text style={styles.donutSub}>
          {votesCast} of {eligibleVoters} eligible demo voters
        </Text>
      </View>
    </View>
  );
};

export const CandidateVoteBars: React.FC<{ tallies: CandidateTally[] }> = ({ tallies }) => {
  return (
    <View style={styles.barsWrap}>
      {tallies.map((item) => (
        <View key={item.candidateId} style={styles.barItem}>
          <View style={styles.barTop}>
            <Text style={styles.candName} numberOfLines={1}>
              {item.candidateName} ({item.partyShortName})
            </Text>
            <Text style={styles.voteMeta}>
              {item.votesCount} ({item.voteSharePercentage}%)
            </Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${Math.max(item.voteSharePercentage, 4)}%`,
                  backgroundColor: item.partyColor || COLORS.navy,
                },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  donutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 14,
  },
  donutInfo: {
    flex: 1,
  },
  donutPct: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.navy,
  },
  donutTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  donutSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  barsWrap: {
    gap: 12,
    marginTop: 12,
  },
  barItem: {
    gap: 5,
  },
  barTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  candName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navy,
    flex: 1,
    marginRight: 8,
  },
  voteMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  track: {
    height: 10,
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
});
