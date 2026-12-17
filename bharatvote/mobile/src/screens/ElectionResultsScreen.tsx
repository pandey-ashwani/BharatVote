import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Award, Lock, BarChart3 } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { COLORS, COMMON_STYLES } from '../utils/theme';
import { TricolorRibbon } from '../components/TricolorBanner';
import { StatusPill } from '../components/StatusPill';
import { CandidateVoteBars, TurnoutDonutChart } from '../components/ResultsChart';
import { LoadingState, EmptyState } from '../components/StateViews';

export const ElectionResultsScreen: React.FC = () => {
  const [summaries, setSummaries] = useState<any[]>([]);
  const [selectedElectionId, setSelectedElectionId] = useState<string>('');
  const [resultData, setResultData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const res = await mobileApi.getResultsOverview();
      const list = res.data.data || [];
      setSummaries(list);
      if (!selectedElectionId && list.length > 0) {
        const published = list.find((s: any) => s.isPublished) || list[0];
        setSelectedElectionId(published.election._id);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedElectionId]);

  const loadDetails = useCallback(async (electionId: string) => {
    if (!electionId) return;
    const res = await mobileApi.getElectionResults(electionId);
    setResultData(res.data.data);
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (selectedElectionId) loadDetails(selectedElectionId);
  }, [selectedElectionId, loadDetails]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOverview();
    if (selectedElectionId) await loadDetails(selectedElectionId);
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={COMMON_STYLES.screen} edges={['top']}>
      <TricolorRibbon />
      <View style={styles.header}>
        <Text style={COMMON_STYLES.screenTitle}>Election Results</Text>
      </View>

      {loading ? (
        <LoadingState message="Loading election results..." />
      ) : summaries.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={<BarChart3 size={30} color={COLORS.textMuted} />}
            title="No election results available"
            subtitle="Results appear once polling starts or concludes."
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={COMMON_STYLES.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            {summaries.map((s) => {
              const active = selectedElectionId === s.election._id;
              return (
                <TouchableOpacity
                  key={s.election._id}
                  onPress={() => setSelectedElectionId(s.election._id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipTxt, active && styles.chipTxtActive]} numberOfLines={1}>
                    {s.election.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {resultData && (
            <>
              <View style={COMMON_STYLES.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.elTitle}>{resultData.election?.title}</Text>
                  <StatusPill status={resultData.election?.status || 'ended'} />
                </View>

                {resultData.overallTurnout && (
                  <TurnoutDonutChart
                    percentage={resultData.overallTurnout.turnoutPercentage || 0}
                    votesCast={resultData.overallTurnout.totalVotesCast || 0}
                    eligibleVoters={resultData.overallTurnout.totalEligibleVoters || 0}
                  />
                )}
              </View>

              {resultData.turnoutOnly ? (
                <View style={[COMMON_STYLES.card, styles.sealedCard]}>
                  <Lock size={28} color={COLORS.saffron} />
                  <Text style={styles.sealedTitle}>Candidate Totals Sealed</Text>
                  <Text style={styles.sealedDesc}>{resultData.message}</Text>
                </View>
              ) : (
                (resultData.results || []).map((resItem: any) => (
                  <View key={resItem._id} style={COMMON_STYLES.card}>
                    <View>
                      <Text style={styles.conName}>{resItem.constituencyId?.name}</Text>
                      <Text style={styles.conMeta}>
                        {resItem.totalVotesCast} votes · {resItem.turnoutPercentage}% turnout
                      </Text>
                    </View>

                    {resItem.winningCandidateId && (
                      <View style={styles.winnerBanner}>
                        <Award size={16} color={COLORS.green} />
                        <Text style={styles.winnerTxt}>
                          Winner: {resItem.winningCandidateId.fullName}
                        </Text>
                      </View>
                    )}

                    <CandidateVoteBars tallies={resItem.candidateTallies || []} />
                  </View>
                ))
              )}
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 },
  emptyWrap: { padding: 16 },
  chips: { gap: 8, paddingVertical: 4 },
  chip: {
    maxWidth: 230,
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipTxt: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  chipTxtActive: { color: COLORS.white },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  elTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  sealedCard: { alignItems: 'center', paddingVertical: 24 },
  sealedTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  sealedDesc: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 18 },
  conName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  conMeta: { fontSize: 12, color: COLORS.textMuted },
  winnerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.greenSoft,
    padding: 10,
    borderRadius: 10,
  },
  winnerTxt: { fontSize: 13, fontWeight: '700', color: COLORS.green, flex: 1 },
});
