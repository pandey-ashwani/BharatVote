import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { MapPin, Users, Building2 } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { COLORS, COMMON_STYLES, RADIUS } from '../utils/theme';
import { CandidateCard } from '../components/CandidateCard';
import { StatusPill } from '../components/StatusPill';
import { LoadingState, EmptyState } from '../components/StateViews';

export const ConstituencyDetailsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<{ params: { constituencyId: string } }, 'params'>>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mobileApi
      .getConstituencyDetails(route.params.constituencyId)
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, [route.params.constituencyId]);

  if (loading || !data) {
    return <LoadingState message="Loading constituency..." />;
  }

  return (
    <ScrollView style={COMMON_STYLES.screen} contentContainerStyle={COMMON_STYLES.scrollContent}>
      <View style={COMMON_STYLES.card}>
        <View style={styles.row}>
          <View style={styles.codeBadge}>
            <Text style={styles.codeTxt}>{data.code}</Text>
          </View>
          <Text style={styles.typeTxt}>{data.type}</Text>
        </View>

        <Text style={styles.title}>{data.name}</Text>
        <View style={styles.metaRow}>
          <MapPin size={14} color={COLORS.saffron} />
          <Text style={styles.metaTxt}>
            {data.district}, {data.state}
          </Text>
        </View>

        {data.description ? <Text style={styles.desc}>{data.description}</Text> : null}

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Users size={16} color={COLORS.navy} />
            <Text style={styles.statNum}>{data.verifiedVotersCount || 0}</Text>
            <Text style={styles.statLbl}>Voters</Text>
          </View>
          <View style={styles.statBox}>
            <Building2 size={16} color={COLORS.green} />
            <Text style={styles.statNum}>{data.pollingBoothsCount || 0}</Text>
            <Text style={styles.statLbl}>Booths</Text>
          </View>
        </View>

        {(data.keyIssues || []).length > 0 && (
          <View style={styles.issuesWrap}>
            <Text style={styles.issuesTitle}>Key Priorities</Text>
            <View style={styles.chips}>
              {data.keyIssues.map((issue: string) => (
                <View key={issue} style={styles.chip}>
                  <Text style={styles.chipTxt}>{issue}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      <Text style={COMMON_STYLES.sectionTitle}>Elections</Text>
      {(data.elections || []).length === 0 ? (
        <EmptyState title="No scheduled elections" />
      ) : (
        data.elections.map((el: any) => (
          <TouchableOpacity
            key={el._id}
            onPress={() => navigation.navigate('ElectionDetails', { electionId: el._id })}
            style={styles.electionItem}
          >
            <Text style={styles.elTitle}>{el.title}</Text>
            <StatusPill status={el.status} />
          </TouchableOpacity>
        ))
      )}

      <Text style={COMMON_STYLES.sectionTitle}>
        Candidates ({(data.candidates || []).length})
      </Text>
      {(data.candidates || []).length === 0 ? (
        <EmptyState title="No candidates listed yet" />
      ) : (
        data.candidates.map((cand: any) => (
          <CandidateCard
            key={cand._id}
            candidate={cand}
            onPress={() => navigation.navigate('CandidateProfile', { candidateId: cand._id })}
          />
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  codeBadge: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  codeTxt: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
  typeTxt: { fontSize: 12, fontWeight: '700', color: COLORS.saffron },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaTxt: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '600' },
  desc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 12,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statNum: { fontSize: 19, fontWeight: '800', color: COLORS.navy },
  statLbl: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  issuesWrap: { gap: 6, marginTop: 4 },
  issuesTitle: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    backgroundColor: COLORS.saffronSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  chipTxt: { fontSize: 11, fontWeight: '700', color: '#B45309' },
  electionItem: {
    backgroundColor: COLORS.white,
    padding: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  elTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
});
