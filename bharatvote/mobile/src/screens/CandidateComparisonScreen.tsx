import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Image, StyleSheet } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { mobileApi } from '../services/api';
import { Candidate } from '../types';
import { COLORS, COMMON_STYLES, RADIUS, SHADOWS } from '../utils/theme';
import { getCandidateAvatarUrl } from '../utils/formatters';
import { LoadingState, EmptyState } from '../components/StateViews';

export const CandidateComparisonScreen: React.FC = () => {
  const route = useRoute<RouteProp<{ params: { ids: string[] } }, 'params'>>();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mobileApi
      .compareCandidates(route.params.ids)
      .then((res) => setCandidates(res.data.data || []))
      .finally(() => setLoading(false));
  }, [route.params.ids]);

  if (loading) {
    return <LoadingState message="Loading comparison..." />;
  }

  return (
    <ScrollView style={COMMON_STYLES.screen} contentContainerStyle={COMMON_STYLES.scrollContent}>
      <Text style={COMMON_STYLES.sectionTitle}>Candidate Comparison</Text>

      {candidates.length === 0 ? (
        <EmptyState title="Unable to load selected candidates" />
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cols}
        >
          {candidates.map((cand) => (
            <View key={cand._id} style={styles.colCard}>
              <Image
                source={{
                  uri: getCandidateAvatarUrl(
                    cand.fullName,
                    cand.photoUrl,
                    (cand.partyId?.colorHex || '#142B4A').replace('#', '')
                  ),
                }}
                style={styles.avatar}
              />
              <Text style={styles.name}>{cand.fullName}</Text>
              <View
                style={[
                  styles.partyPill,
                  { backgroundColor: cand.partyId?.colorHex || COLORS.navy },
                ]}
              >
                <Text style={styles.partyTxt}>{cand.partyId?.shortName || 'IND'}</Text>
              </View>

              <View style={styles.rowBlock}>
                <Text style={styles.lbl}>Constituency</Text>
                <Text style={styles.val}>{cand.constituencyId?.name}</Text>
              </View>

              <View style={styles.rowBlock}>
                <Text style={styles.lbl}>Education</Text>
                <Text style={styles.val}>{cand.education || 'Graduate'}</Text>
              </View>

              <View style={styles.rowBlock}>
                <Text style={styles.lbl}>Experience</Text>
                <Text style={styles.val}>{cand.experience || '—'}</Text>
              </View>

              <View style={styles.rowBlock}>
                <Text style={styles.lbl}>Manifesto</Text>
                <Text style={styles.val}>{cand.manifestoTitle || '—'}</Text>
              </View>

              <View style={styles.rowBlock}>
                <Text style={styles.lbl}>
                  Plans ({cand.developmentPlans?.length || 0})
                </Text>
                {(cand.developmentPlans || []).map((p, idx) => (
                  <Text key={idx} style={styles.planItem}>
                    • {p.sector}: {p.title}
                  </Text>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  cols: { gap: 12, paddingVertical: 4 },
  colCard: {
    width: 240,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    ...SHADOWS.card,
  },
  avatar: { width: 64, height: 64, borderRadius: 18, alignSelf: 'center' },
  name: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' },
  partyPill: { alignSelf: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  partyTxt: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
  rowBlock: { borderTopWidth: 1, borderTopColor: COLORS.surfaceMuted, paddingTop: 8, gap: 3 },
  lbl: { fontSize: 10, fontWeight: '700', color: COLORS.saffron, textTransform: 'uppercase' },
  val: { fontSize: 12, color: COLORS.textPrimary, fontWeight: '600' },
  planItem: { fontSize: 11, color: COLORS.textSecondary, lineHeight: 16 },
});
