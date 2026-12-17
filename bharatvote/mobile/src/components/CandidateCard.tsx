import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { ChevronRight, Scale } from 'lucide-react-native';
import { Candidate } from '../types';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { getCandidateAvatarUrl } from '../utils/formatters';

interface CandidateCardProps {
  candidate: Candidate;
  onPress: () => void;
  onToggleCompare?: () => void;
  isSelectedForCompare?: boolean;
}

export const CandidateCard: React.FC<CandidateCardProps> = ({
  candidate,
  onPress,
  onToggleCompare,
  isSelectedForCompare = false,
}) => {
  const party = candidate.partyId;
  const constituency = candidate.constituencyId;

  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <Image
          source={{
            uri: getCandidateAvatarUrl(
              candidate.fullName,
              candidate.photoUrl,
              (party?.colorHex || '#142B4A').replace('#', '')
            ),
          }}
          style={styles.avatar}
        />
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {candidate.fullName}
            </Text>
            {party && (
              <View style={[styles.partyBadge, { backgroundColor: party.colorHex || COLORS.navy }]}>
                <Text style={styles.partyText}>{party.shortName}</Text>
              </View>
            )}
          </View>
          <Text style={styles.sub} numberOfLines={1}>
            {party?.name || 'Independent'} · {constituency?.name || ''}
          </Text>
          {candidate.manifestoTitle ? (
            <Text style={styles.manifesto} numberOfLines={1}>
              {candidate.manifestoTitle}
            </Text>
          ) : null}
        </View>
        <ChevronRight size={18} color={COLORS.textMuted} />
      </View>

      {onToggleCompare && (
        <View style={styles.footer}>
          <TouchableOpacity
            onPress={onToggleCompare}
            style={[styles.compareBtn, isSelectedForCompare && styles.compareBtnActive]}
          >
            <Scale size={13} color={isSelectedForCompare ? COLORS.white : COLORS.navy} />
            <Text style={[styles.compareTxt, isSelectedForCompare && styles.compareTxtActive]}>
              {isSelectedForCompare ? 'Selected' : 'Compare'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceMuted,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
  },
  partyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  partyText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },
  sub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  manifesto: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  footer: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  compareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  compareBtnActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  compareTxt: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.navy,
  },
  compareTxtActive: {
    color: COLORS.white,
  },
});
