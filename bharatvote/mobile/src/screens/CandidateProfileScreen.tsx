import React, { useEffect, useState } from 'react';
import { View, Text, Image, ScrollView, StyleSheet } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { BookOpen, GraduationCap, Briefcase, MapPin, Flag } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { COLORS, COMMON_STYLES, RADIUS } from '../utils/theme';
import { getCandidateAvatarUrl } from '../utils/formatters';
import { AppButton } from '../components/AppButton';
import { LoadingState } from '../components/StateViews';

export const CandidateProfileScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<{ params: { candidateId: string } }, 'params'>>();
  const [candidate, setCandidate] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mobileApi
      .getCandidateDetails(route.params.candidateId)
      .then((res) => setCandidate(res.data.data))
      .finally(() => setLoading(false));
  }, [route.params.candidateId]);

  if (loading || !candidate) {
    return <LoadingState message="Loading candidate profile..." />;
  }

  const party = candidate.partyId;
  const constituency = candidate.constituencyId;

  return (
    <ScrollView style={COMMON_STYLES.screen} contentContainerStyle={COMMON_STYLES.scrollContent}>
      <View style={[COMMON_STYLES.card, styles.heroCard]}>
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
        <Text style={styles.name}>{candidate.fullName}</Text>
        <View style={[styles.partyBadge, { backgroundColor: party?.colorHex || COLORS.navy }]}>
          <Flag size={13} color={COLORS.white} />
          <Text style={styles.partyTxt}>
            {party?.name} ({party?.shortName})
          </Text>
        </View>
        <View style={styles.locRow}>
          <MapPin size={14} color={COLORS.saffron} />
          <Text style={styles.locTxt}>
            {constituency?.name} · {constituency?.state}
          </Text>
        </View>
      </View>

      <View style={COMMON_STYLES.card}>
        <Text style={COMMON_STYLES.sectionTitle}>Profile</Text>
        <View style={styles.infoRow}>
          <GraduationCap size={16} color={COLORS.navy} />
          <Text style={styles.infoTxt}>{candidate.education || 'Graduate'}</Text>
        </View>
        {candidate.experience ? (
          <View style={styles.infoRow}>
            <Briefcase size={16} color={COLORS.green} />
            <Text style={styles.infoTxt}>{candidate.experience}</Text>
          </View>
        ) : null}
        <Text style={styles.bio}>{candidate.biography}</Text>
      </View>

      <View style={COMMON_STYLES.card}>
        <Text style={COMMON_STYLES.sectionTitle}>Manifesto</Text>
        <Text style={styles.manTitle}>{candidate.manifestoTitle || 'Development Vision'}</Text>
        {candidate.manifestoSummary ? (
          <Text style={styles.bio}>{candidate.manifestoSummary}</Text>
        ) : null}
        <AppButton
          label="Read Full Manifesto"
          icon={<BookOpen size={17} color={COLORS.white} />}
          onPress={() => navigation.navigate('ManifestoDetails', { candidate })}
        />
      </View>

      {(candidate.developmentPlans || []).length > 0 && (
        <View style={COMMON_STYLES.card}>
          <Text style={COMMON_STYLES.sectionTitle}>Development Plans</Text>
          {candidate.developmentPlans.map((plan: any, idx: number) => (
            <View key={idx} style={styles.planBox}>
              <Text style={styles.planSector}>
                {plan.sector} · {plan.timeline}
              </Text>
              <Text style={styles.planTitle}>{plan.title}</Text>
              <Text style={styles.planDesc}>{plan.description}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  heroCard: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  avatar: { width: 88, height: 88, borderRadius: 24, backgroundColor: COLORS.surfaceMuted },
  name: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' },
  partyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  partyTxt: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  locTxt: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoTxt: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary, flex: 1 },
  bio: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  manTitle: { fontSize: 15, fontWeight: '700', color: COLORS.navy },
  planBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  planSector: { fontSize: 11, fontWeight: '700', color: COLORS.green, textTransform: 'uppercase' },
  planTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  planDesc: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18 },
});
