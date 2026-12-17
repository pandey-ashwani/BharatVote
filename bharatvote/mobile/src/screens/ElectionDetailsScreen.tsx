import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { Calendar, MapPin, Vote, BarChart3, CheckCircle2 } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/api';
import { COLORS, COMMON_STYLES, RADIUS } from '../utils/theme';
import { StatusPill } from '../components/StatusPill';
import { CandidateCard } from '../components/CandidateCard';
import { AppButton } from '../components/AppButton';
import { LoadingState, EmptyState } from '../components/StateViews';
import { formatDateTime, formatElectionType } from '../utils/formatters';

export const ElectionDetailsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<{ params: { electionId: string } }, 'params'>>();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mobileApi
      .getElectionDetails(route.params.electionId)
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, [route.params.electionId]);

  if (loading || !data) {
    return <LoadingState message="Loading election details..." />;
  }

  const election = data.election;
  const participation = data.participation;
  const turnout = data.turnout;
  const candidates = data.candidates || [];

  return (
    <ScrollView style={COMMON_STYLES.screen} contentContainerStyle={COMMON_STYLES.scrollContent}>
      <View style={COMMON_STYLES.card}>
        <View style={styles.rowBetween}>
          <StatusPill status={election.status} />
          <Text style={styles.typeTxt}>{formatElectionType(election.electionType)}</Text>
        </View>
        <Text style={styles.title}>{election.title}</Text>
        <Text style={styles.desc}>{election.description}</Text>

        <View style={styles.scheduleBox}>
          <View style={styles.schedRow}>
            <Calendar size={14} color={COLORS.saffron} />
            <Text style={styles.schedTxt}>
              Nominations: {formatDateTime(election.nominationStartDate)} –{' '}
              {formatDateTime(election.nominationEndDate)}
            </Text>
          </View>
          <View style={styles.schedRow}>
            <Calendar size={14} color={COLORS.green} />
            <Text style={styles.schedTxt}>
              Voting: {formatDateTime(election.votingStartDate)} –{' '}
              {formatDateTime(election.votingEndDate)}
            </Text>
          </View>
        </View>

        {turnout && (
          <View style={styles.turnoutBox}>
            <Text style={styles.turnoutTxt}>
              Turnout: {turnout.totalVotesCast} / {turnout.totalEligibleVoters} voters (
              {turnout.turnoutPercentage}%)
            </Text>
          </View>
        )}

        {user?.role === 'voter' && election.status === 'active' && (
          participation?.hasVoted ? (
            <View style={styles.votedBox}>
              <CheckCircle2 size={18} color={COLORS.green} />
              <Text style={styles.votedTxt}>
                Vote Recorded · Receipt: {participation.receiptCode}
              </Text>
            </View>
          ) : (
            <AppButton
              label="Cast Your Vote"
              variant="accent"
              icon={<Vote size={18} color={COLORS.white} />}
              onPress={() => navigation.navigate('DemoVoting', { electionId: election._id })}
            />
          )
        )}

        {election.status === 'results_published' && (
          <AppButton
            label="Election Results"
            icon={<BarChart3 size={18} color={COLORS.white} />}
            onPress={() =>
              navigation.navigate('MainTabs', {
                screen: 'ResultsTab',
                params: { electionId: election._id },
              })
            }
          />
        )}
      </View>

      <Text style={COMMON_STYLES.sectionTitle}>Constituencies</Text>
      <View style={styles.conList}>
        {(election.constituencyIds || []).map((c: any) => (
          <TouchableOpacity
            key={c._id}
            onPress={() =>
              navigation.navigate('ConstituencyDetails', { constituencyId: c._id })
            }
            style={styles.conChip}
          >
            <MapPin size={14} color={COLORS.navy} />
            <Text style={styles.conTxt}>
              {c.name} ({c.code})
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={COMMON_STYLES.sectionTitle}>
        Candidates ({candidates.length})
      </Text>
      {candidates.length === 0 ? (
        <EmptyState
          title="No approved candidates yet"
          subtitle="Approved candidates for this election will appear here."
        />
      ) : (
        candidates.map((cand: any) => (
          <CandidateCard
            key={cand._id}
            candidate={cand}
            onPress={() =>
              navigation.navigate('CandidateProfile', { candidateId: cand._id })
            }
          />
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeTxt: { fontSize: 11, fontWeight: '700', color: COLORS.saffron },
  title: { fontSize: 19, fontWeight: '700', color: COLORS.textPrimary },
  desc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  scheduleBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 8,
  },
  schedRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  schedTxt: { fontSize: 12, color: COLORS.textPrimary, fontWeight: '600', flex: 1 },
  turnoutBox: {
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  turnoutTxt: { fontSize: 12, fontWeight: '700', color: COLORS.navy },
  votedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.greenSoft,
    padding: 12,
    borderRadius: RADIUS.md,
  },
  votedTxt: { fontSize: 12, fontWeight: '700', color: COLORS.green, flex: 1 },
  conList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  conChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  conTxt: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
});
