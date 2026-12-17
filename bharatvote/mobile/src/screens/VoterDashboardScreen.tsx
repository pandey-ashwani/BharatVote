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
import { useNavigation } from '@react-navigation/native';
import {
  Bell,
  MapPin,
  CheckCircle2,
  Vote,
  ChevronRight,
  Users,
  UserCheck,
  Award,
  Megaphone,
} from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/api';
import { COLORS, COMMON_STYLES, RADIUS } from '../utils/theme';
import { TricolorRibbon } from '../components/TricolorBanner';
import { BharatVoteLogo } from '../components/BharatVoteLogo';
import { CountdownCard } from '../components/CountdownCard';
import { StatusPill } from '../components/StatusPill';
import { CandidateCard } from '../components/CandidateCard';
import { AppButton } from '../components/AppButton';
import { LoadingState, EmptyState } from '../components/StateViews';
import { formatDate, formatElectionType } from '../utils/formatters';

export const VoterDashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, voterProfile, candidateProfile } = useAuth();
  const [dashboard, setDashboard] = useState<any>(null);
  const [candidatePortalData, setCandidatePortalData] = useState<any>(null);
  const [adminOverview, setAdminOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      if (user?.role === 'voter') {
        const res = await mobileApi.getDashboard();
        setDashboard(res.data.data);
      } else if (user?.role === 'candidate') {
        const [candRes, elRes] = await Promise.all([
          mobileApi.getMyCandidateProfile(),
          mobileApi.getElections(),
        ]);
        setCandidatePortalData({
          ...candRes.data.data,
          elections: elRes.data.data || [],
        });
      } else if (user?.role === 'admin') {
        const res = await mobileApi.getAdminOverview();
        setAdminOverview(res.data.data);
      }
    } catch (_err) {
      // Handled gracefully with empty/fallback UI
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={COMMON_STYLES.screen} edges={['top']}>
        <TricolorRibbon />
        <LoadingState message="Loading dashboard..." />
      </SafeAreaView>
    );
  }

  const activeElection = dashboard?.activeElections?.[0];
  const nextUpcoming = dashboard?.upcomingElections?.[0];
  const constituency = dashboard?.voterProfile?.constituencyId || voterProfile?.constituencyId;

  return (
    <SafeAreaView style={COMMON_STYLES.screen} edges={['top']}>
      <TricolorRibbon />
      <ScrollView
        contentContainerStyle={COMMON_STYLES.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* App Header */}
        <View style={styles.header}>
          <BharatVoteLogo size="sm" variant="full" />
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={styles.bellBtn}
            accessibilityLabel="Notifications"
          >
            <Bell size={20} color={COLORS.navy} />
          </TouchableOpacity>
        </View>

        <Text style={styles.greeting}>
          Namaste, {user?.fullName?.split(' ')[0] || 'Citizen'}
        </Text>

        {user?.role === 'admin' ? (
          <>
            <View style={COMMON_STYLES.card}>
              <Text style={COMMON_STYLES.sectionTitle}>Commission Overview</Text>
              <View style={styles.adminGrid}>
                <View style={styles.adminStat}>
                  <Text style={styles.adminNum}>
                    {adminOverview?.metrics?.totalVoters ?? 0}
                  </Text>
                  <Text style={styles.adminLbl}>Voters</Text>
                </View>
                <View style={styles.adminStat}>
                  <Text style={styles.adminNum}>
                    {adminOverview?.metrics?.totalCandidates ?? 0}
                  </Text>
                  <Text style={styles.adminLbl}>Candidates</Text>
                </View>
                <View style={styles.adminStat}>
                  <Text style={[styles.adminNum, { color: COLORS.saffron }]}>
                    {(adminOverview?.metrics?.pendingCandidates ?? 0) +
                      (adminOverview?.metrics?.pendingNominations ?? 0)}
                  </Text>
                  <Text style={styles.adminLbl}>Pending</Text>
                </View>
                <View style={styles.adminStat}>
                  <Text style={[styles.adminNum, { color: COLORS.green }]}>
                    {adminOverview?.metrics?.totalVotesCast ?? 0}
                  </Text>
                  <Text style={styles.adminLbl}>Ballots</Text>
                </View>
              </View>
            </View>

            <Text style={COMMON_STYLES.sectionTitle}>Admin Actions</Text>
            <View style={COMMON_STYLES.card}>
              {[
                { tab: 'voters', label: 'Manage Voters', icon: Users },
                { tab: 'candidates', label: 'Verify Candidates', icon: UserCheck },
                { tab: 'nominations', label: 'Review Nominations', icon: Award },
                { tab: 'elections', label: 'Manage Elections', icon: Vote },
                { tab: 'broadcast', label: 'Send Announcement', icon: Megaphone },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.tab}
                    onPress={() =>
                      navigation.navigate('AdminManage', { initialTab: item.tab })
                    }
                    style={[styles.actionRow, idx > 0 && styles.actionBorder]}
                  >
                    <View style={styles.rowLeft}>
                      <Icon size={18} color={COLORS.navy} />
                      <Text style={styles.actionText}>{item.label}</Text>
                    </View>
                    <ChevronRight size={18} color={COLORS.textMuted} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        ) : user?.role === 'candidate' ? (
          <>
            <View style={COMMON_STYLES.card}>
              <View style={styles.rowBetween}>
                <Text style={COMMON_STYLES.sectionTitle}>Candidate Status</Text>
                <StatusPill
                  status={
                    candidatePortalData?.candidate?.verificationStatus ||
                    candidateProfile?.verificationStatus ||
                    'pending'
                  }
                />
              </View>
              <Text style={styles.metaLine}>
                Party: {candidatePortalData?.candidate?.partyId?.name || 'Not set'}
              </Text>
              <Text style={styles.metaLine}>
                Constituency: {candidatePortalData?.candidate?.constituencyId?.name || 'Not set'}
              </Text>
              <AppButton
                label="Manage Profile & Manifesto"
                onPress={() => navigation.navigate('CandidatePortal')}
              />
            </View>

            <Text style={COMMON_STYLES.sectionTitle}>My Nominations</Text>
            {(candidatePortalData?.nominations || []).length === 0 ? (
              <EmptyState
                title="No nominations yet"
                subtitle="Open the Candidate Portal to apply for an upcoming election."
              />
            ) : (
              candidatePortalData.nominations.map((nom: any) => (
                <View key={nom._id} style={COMMON_STYLES.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.itemTitle}>{nom.electionId?.title}</Text>
                    <StatusPill status={nom.status} />
                  </View>
                  <Text style={styles.mutedTxt}>
                    {nom.constituencyId?.name} · {formatDate(nom.electionId?.votingStartDate)}
                  </Text>
                </View>
              ))
            )}
          </>
        ) : (
          <>
            {/* My Constituency */}
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() =>
                constituency &&
                navigation.navigate('ConstituencyDetails', { constituencyId: constituency._id })
              }
              style={COMMON_STYLES.card}
            >
              <View style={styles.rowBetween}>
                <View style={styles.rowLeft}>
                  <MapPin size={16} color={COLORS.saffron} />
                  <Text style={styles.cardLabel}>My Constituency</Text>
                </View>
                <StatusPill status={voterProfile?.verificationStatus || 'verified'} />
              </View>
              <Text style={styles.constituencyName}>
                {constituency?.name || 'Assign Constituency'}
              </Text>
              <Text style={styles.mutedTxt}>
                {constituency
                  ? `${constituency.district}, ${constituency.state} · ${constituency.code}`
                  : 'Open Profile to select your constituency'}
              </Text>
              <View style={styles.dividerRow}>
                <Text style={styles.metaSmall}>
                  ID: {dashboard?.voterProfile?.voterIdNumber || voterProfile?.voterIdNumber || '—'}
                </Text>
                <Text style={styles.metaCount}>
                  Votes Cast: {dashboard?.totalElectionsParticipated ?? 0}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Countdown */}
            {activeElection ? (
              <CountdownCard
                title={`Voting ends · ${activeElection.title}`}
                targetDate={activeElection.votingEndDate}
              />
            ) : nextUpcoming ? (
              <CountdownCard
                title={`Starts soon · ${nextUpcoming.title}`}
                targetDate={nextUpcoming.votingStartDate}
              />
            ) : null}

            {/* Active Elections */}
            {activeElection ? (
              <View style={COMMON_STYLES.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardLabel}>Active Elections</Text>
                  <StatusPill status="active" />
                </View>
                <Text style={styles.electionTitle}>{activeElection.title}</Text>

                {activeElection.participation?.hasVoted ? (
                  <View style={styles.votedBox}>
                    <CheckCircle2 size={18} color={COLORS.green} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.votedTitle}>Vote Recorded</Text>
                      <Text style={styles.votedSub}>
                        Receipt: {activeElection.participation.receiptCode}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <AppButton
                    label="Cast Your Vote"
                    variant="accent"
                    icon={<Vote size={18} color={COLORS.white} />}
                    onPress={() =>
                      navigation.navigate('DemoVoting', { electionId: activeElection._id })
                    }
                  />
                )}
              </View>
            ) : null}

            {/* Upcoming Elections */}
            {(dashboard?.upcomingElections || []).length > 0 && (
              <View style={styles.section}>
                <View style={styles.rowBetween}>
                  <Text style={COMMON_STYLES.sectionTitle}>Upcoming Elections</Text>
                  <TouchableOpacity onPress={() => navigation.navigate('ElectionsTab')}>
                    <Text style={styles.seeAll}>View All</Text>
                  </TouchableOpacity>
                </View>
                {dashboard.upcomingElections.map((el: any) => (
                  <TouchableOpacity
                    key={el._id}
                    onPress={() => navigation.navigate('ElectionDetails', { electionId: el._id })}
                    style={COMMON_STYLES.card}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {el.title}
                      </Text>
                      <StatusPill status={el.status} />
                    </View>
                    <Text style={styles.mutedTxt}>
                      {formatElectionType(el.electionType)} · {formatDate(el.votingStartDate)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Featured Candidates */}
            {(dashboard?.featuredCandidates || []).length > 0 && (
              <View style={styles.section}>
                <View style={styles.rowBetween}>
                  <Text style={COMMON_STYLES.sectionTitle}>View Candidates</Text>
                  <TouchableOpacity onPress={() => navigation.navigate('CandidatesTab')}>
                    <Text style={styles.seeAll}>View All</Text>
                  </TouchableOpacity>
                </View>
                {dashboard.featuredCandidates.slice(0, 3).map((cand: any) => (
                  <CandidateCard
                    key={cand._id}
                    candidate={cand}
                    onPress={() =>
                      navigation.navigate('CandidateProfile', { candidateId: cand._id })
                    }
                  />
                ))}
              </View>
            )}
          </>
        )}

        <Text style={styles.footerNote}>
          Demo election simulation · Not an official ECI platform
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  greeting: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  constituencyName: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.navy,
  },
  mutedTxt: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  metaLine: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  dividerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  metaSmall: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  metaCount: { fontSize: 12, fontWeight: '700', color: COLORS.green },
  electionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  votedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.greenSoft,
    padding: 12,
    borderRadius: RADIUS.md,
  },
  votedTitle: { fontSize: 13, fontWeight: '700', color: COLORS.green },
  votedSub: { fontSize: 11, color: COLORS.textPrimary, marginTop: 2 },
  section: { gap: 10 },
  seeAll: { fontSize: 12, fontWeight: '700', color: COLORS.navy },
  itemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  adminGrid: { flexDirection: 'row', gap: 8 },
  adminStat: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  adminNum: { fontSize: 19, fontWeight: '800', color: COLORS.navy },
  adminLbl: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted, marginTop: 2 },
  actionRow: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  actionText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  footerNote: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
  },
});
