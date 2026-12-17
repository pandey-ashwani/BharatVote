import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import {
  Search,
  ShieldCheck,
  ShieldBan,
  CheckCircle2,
  XCircle,
  Play,
  Square,
  Award,
  Send,
  Plus,
} from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { COLORS, COMMON_STYLES, RADIUS } from '../utils/theme';
import { StatusPill } from '../components/StatusPill';
import { AppButton } from '../components/AppButton';
import { LoadingState, EmptyState } from '../components/StateViews';

type AdminTab = 'voters' | 'candidates' | 'nominations' | 'elections' | 'broadcast';

const ELECTION_TYPES = [
  { key: 'lok_sabha', label: 'Lok Sabha' },
  { key: 'vidhan_sabha', label: 'Vidhan Sabha' },
  { key: 'municipal', label: 'Municipal' },
  { key: 'panchayat', label: 'Panchayat' },
  { key: 'student', label: 'Student' },
];

export const AdminManageScreen: React.FC = () => {
  const route = useRoute<RouteProp<{ params?: { initialTab?: AdminTab } }, 'params'>>();
  const [tab, setTab] = useState<AdminTab>(route.params?.initialTab || 'voters');
  const [voters, setVoters] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [nominations, setNominations] = useState<any[]>([]);
  const [elections, setElections] = useState<any[]>([]);
  const [constituencies, setConstituencies] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [showCreateEl, setShowCreateEl] = useState(false);
  const [elTitle, setElTitle] = useState('');
  const [elDesc, setElDesc] = useState('');
  const [elType, setElType] = useState('student');
  const [selectedConIds, setSelectedConIds] = useState<string[]>([]);

  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [notifAudience, setNotifAudience] = useState<'all' | 'voter' | 'candidate'>('all');

  const loadData = useCallback(async () => {
    try {
      const [vRes, cRes, nRes, eRes, conRes] = await Promise.all([
        mobileApi.getAdminVoters(search ? { search } : undefined),
        mobileApi.getAdminCandidates(),
        mobileApi.getAdminNominations(),
        mobileApi.getElections(),
        mobileApi.getConstituencies(),
      ]);
      setVoters(vRes.data.data || []);
      setCandidates(cRes.data.data || []);
      setNominations(nRes.data.data || []);
      setElections(eRes.data.data || []);
      const conList = conRes.data.data || [];
      setConstituencies(conList);
      if (selectedConIds.length === 0 && conList[0]) {
        setSelectedConIds([conList[0]._id]);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [search, selectedConIds.length]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const runAction = async (fn: () => Promise<any>, successMsg: string) => {
    setFeedback('');
    setError('');
    try {
      await fn();
      setFeedback(successMsg);
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Action failed.');
    }
  };

  const handleCreateElection = async () => {
    if (elTitle.trim().length < 3 || elDesc.trim().length < 5 || selectedConIds.length === 0) {
      setError('Enter title, description, and select at least 1 constituency.');
      return;
    }
    const now = Date.now();
    const iso = (days: number) => new Date(now + days * 86400000).toISOString();
    await runAction(
      () =>
        mobileApi.createAdminElection({
          title: elTitle.trim(),
          description: elDesc.trim(),
          electionType: elType,
          status: 'upcoming',
          nominationStartDate: iso(0),
          nominationEndDate: iso(5),
          votingStartDate: iso(6),
          votingEndDate: iso(10),
          constituencyIds: selectedConIds,
        }),
      'Election created.'
    );
    setElTitle('');
    setElDesc('');
    setShowCreateEl(false);
  };

  const handleBroadcast = async () => {
    if (notifTitle.trim().length < 3 || notifMsg.trim().length < 5) {
      setError('Enter announcement title and message.');
      return;
    }
    await runAction(
      () =>
        mobileApi.broadcastAdminNotification({
          title: notifTitle.trim(),
          message: notifMsg.trim(),
          audienceRole: notifAudience,
          type: 'announcement',
        }),
      'Announcement sent.'
    );
    setNotifTitle('');
    setNotifMsg('');
  };

  return (
    <View style={COMMON_STYLES.screen}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabStrip}
        contentContainerStyle={styles.tabContent}
      >
        {(
          [
            ['voters', `Voters (${voters.length})`],
            ['candidates', `Candidates (${candidates.length})`],
            ['nominations', `Nominations (${nominations.length})`],
            ['elections', `Elections (${elections.length})`],
            ['broadcast', 'Broadcast'],
          ] as [AdminTab, string][]
        ).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            onPress={() => setTab(key)}
            style={[styles.tabPill, tab === key && styles.tabPillActive]}
          >
            <Text style={[styles.tabTxt, tab === key && styles.tabTxtActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <LoadingState message="Loading commission console..." />
      ) : (
        <ScrollView
          contentContainerStyle={COMMON_STYLES.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {feedback ? (
            <View style={styles.feedbackBox}>
              <Text style={styles.feedbackTxt}>{feedback}</Text>
            </View>
          ) : null}
          {error ? (
            <View style={COMMON_STYLES.errorBox}>
              <Text style={COMMON_STYLES.errorText}>{error}</Text>
            </View>
          ) : null}

          {tab === 'voters' && (
            <>
              <View style={styles.searchRow}>
                <Search size={16} color={COLORS.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search voters"
                  placeholderTextColor={COLORS.textMuted}
                />
                <TouchableOpacity onPress={loadData} style={styles.searchBtn}>
                  <Text style={styles.searchBtnTxt}>Search</Text>
                </TouchableOpacity>
              </View>

              {voters.length === 0 ? (
                <EmptyState title="No voters found" />
              ) : (
                voters.map((v) => (
                  <View key={v._id} style={COMMON_STYLES.card}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{v.fullName}</Text>
                        <Text style={styles.cardSub}>{v.email}</Text>
                      </View>
                      <StatusPill status={v.status} />
                    </View>

                    <Text style={styles.metaTxt}>
                      {v.voterProfile?.voterIdNumber || 'No ID'} ·{' '}
                      {v.voterProfile?.constituencyId?.name || 'Unassigned'}
                    </Text>

                    <View style={styles.actionRow}>
                      {v.voterProfile && v.voterProfile.verificationStatus !== 'verified' && (
                        <TouchableOpacity
                          onPress={() =>
                            runAction(
                              () =>
                                mobileApi.updateAdminVoter(v._id, {
                                  status: 'active',
                                  verificationStatus: 'verified',
                                }),
                              `Verified ${v.fullName}.`
                            )
                          }
                          style={[styles.btn, { backgroundColor: COLORS.green }]}
                        >
                          <ShieldCheck size={13} color={COLORS.white} />
                          <Text style={styles.btnTxt}>Verify</Text>
                        </TouchableOpacity>
                      )}

                      {v.status === 'active' ? (
                        <TouchableOpacity
                          onPress={() =>
                            runAction(
                              () =>
                                mobileApi.updateAdminVoter(v._id, {
                                  status: 'suspended',
                                  suspensionReason: 'Suspended by Admin',
                                }),
                              `Suspended ${v.fullName}.`
                            )
                          }
                          style={[styles.btn, { backgroundColor: COLORS.danger }]}
                        >
                          <ShieldBan size={13} color={COLORS.white} />
                          <Text style={styles.btnTxt}>Suspend</Text>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          onPress={() =>
                            runAction(
                              () => mobileApi.updateAdminVoter(v._id, { status: 'active' }),
                              `Reactivated ${v.fullName}.`
                            )
                          }
                          style={[styles.btn, { backgroundColor: COLORS.green }]}
                        >
                          <ShieldCheck size={13} color={COLORS.white} />
                          <Text style={styles.btnTxt}>Reactivate</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))
              )}
            </>
          )}

          {tab === 'candidates' &&
            (candidates.length === 0 ? (
              <EmptyState title="No candidates found" />
            ) : (
              candidates.map((c) => (
                <View key={c._id} style={COMMON_STYLES.card}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{c.fullName}</Text>
                      <Text style={styles.cardSub}>
                        {c.partyId?.shortName || 'IND'} · {c.constituencyId?.name || '—'}
                      </Text>
                    </View>
                    <StatusPill status={c.verificationStatus} />
                  </View>
                  <Text style={styles.metaTxt} numberOfLines={2}>
                    {c.biography}
                  </Text>
                  <View style={styles.actionRow}>
                    {c.verificationStatus !== 'verified' && (
                      <TouchableOpacity
                        onPress={() =>
                          runAction(
                            () =>
                              mobileApi.verifyAdminCandidate(c._id, {
                                verificationStatus: 'verified',
                                isFeatured: c.isFeatured,
                              }),
                            `Verified ${c.fullName}.`
                          )
                        }
                        style={[styles.btn, { backgroundColor: COLORS.green }]}
                      >
                        <CheckCircle2 size={13} color={COLORS.white} />
                        <Text style={styles.btnTxt}>Verify</Text>
                      </TouchableOpacity>
                    )}
                    {c.verificationStatus !== 'rejected' && (
                      <TouchableOpacity
                        onPress={() =>
                          runAction(
                            () =>
                              mobileApi.verifyAdminCandidate(c._id, {
                                verificationStatus: 'rejected',
                                isFeatured: false,
                              }),
                            `Rejected ${c.fullName}.`
                          )
                        }
                        style={[styles.btn, { backgroundColor: COLORS.danger }]}
                      >
                        <XCircle size={13} color={COLORS.white} />
                        <Text style={styles.btnTxt}>Reject</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))
            ))}

          {tab === 'nominations' &&
            (nominations.length === 0 ? (
              <EmptyState title="No nominations found" />
            ) : (
              nominations.map((nom) => (
                <View key={nom._id} style={COMMON_STYLES.card}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>
                        {nom.candidateId?.fullName || 'Candidate'}
                      </Text>
                      <Text style={styles.cardSub}>{nom.electionId?.title}</Text>
                    </View>
                    <StatusPill status={nom.status} />
                  </View>
                  <Text style={styles.metaTxt}>
                    {nom.partyId?.shortName} · {nom.constituencyId?.name}
                  </Text>
                  <View style={styles.actionRow}>
                    {nom.status !== 'approved' && (
                      <TouchableOpacity
                        onPress={() =>
                          runAction(
                            () =>
                              mobileApi.reviewAdminNomination(nom._id, { status: 'approved' }),
                            'Nomination approved.'
                          )
                        }
                        style={[styles.btn, { backgroundColor: COLORS.green }]}
                      >
                        <CheckCircle2 size={13} color={COLORS.white} />
                        <Text style={styles.btnTxt}>Approve</Text>
                      </TouchableOpacity>
                    )}
                    {nom.status !== 'rejected' && (
                      <TouchableOpacity
                        onPress={() =>
                          runAction(
                            () =>
                              mobileApi.reviewAdminNomination(nom._id, { status: 'rejected' }),
                            'Nomination rejected.'
                          )
                        }
                        style={[styles.btn, { backgroundColor: COLORS.danger }]}
                      >
                        <XCircle size={13} color={COLORS.white} />
                        <Text style={styles.btnTxt}>Reject</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))
            ))}

          {tab === 'elections' && (
            <>
              <AppButton
                label={showCreateEl ? 'Close Form' : 'Create Election'}
                icon={<Plus size={16} color={COLORS.white} />}
                onPress={() => setShowCreateEl(!showCreateEl)}
              />

              {showCreateEl && (
                <View style={COMMON_STYLES.card}>
                  <Text style={COMMON_STYLES.sectionTitle}>New Election</Text>
                  <TextInput
                    style={COMMON_STYLES.input}
                    placeholder="Election title"
                    placeholderTextColor={COLORS.textMuted}
                    value={elTitle}
                    onChangeText={setElTitle}
                  />
                  <TextInput
                    style={COMMON_STYLES.input}
                    placeholder="Description"
                    placeholderTextColor={COLORS.textMuted}
                    value={elDesc}
                    onChangeText={setElDesc}
                  />
                  <View style={styles.chipsWrap}>
                    {ELECTION_TYPES.map((t) => (
                      <TouchableOpacity
                        key={t.key}
                        onPress={() => setElType(t.key)}
                        style={[styles.smallChip, elType === t.key && styles.smallChipActive]}
                      >
                        <Text
                          style={[
                            styles.smallChipTxt,
                            elType === t.key && styles.smallChipTxtActive,
                          ]}
                        >
                          {t.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={styles.chipsWrap}>
                    {constituencies.map((c) => {
                      const sel = selectedConIds.includes(c._id);
                      return (
                        <TouchableOpacity
                          key={c._id}
                          onPress={() =>
                            setSelectedConIds((prev) =>
                              prev.includes(c._id)
                                ? prev.filter((x) => x !== c._id)
                                : [...prev, c._id]
                            )
                          }
                          style={[styles.smallChip, sel && styles.smallChipActive]}
                        >
                          <Text
                            style={[styles.smallChipTxt, sel && styles.smallChipTxtActive]}
                          >
                            {c.code}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <AppButton label="Save Election" variant="accent" onPress={handleCreateElection} />
                </View>
              )}

              {elections.map((el) => (
                <View key={el._id} style={COMMON_STYLES.card}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.cardTitle, { flex: 1 }]}>{el.title}</Text>
                    <StatusPill status={el.status} />
                  </View>
                  <Text style={styles.metaTxt}>{el.description}</Text>
                  <View style={styles.actionRow}>
                    {(el.status === 'upcoming' || el.status === 'draft') && (
                      <TouchableOpacity
                        onPress={() =>
                          runAction(
                            () => mobileApi.startAdminElection(el._id),
                            `Started ${el.title}.`
                          )
                        }
                        style={[styles.btn, { backgroundColor: COLORS.green }]}
                      >
                        <Play size={13} color={COLORS.white} />
                        <Text style={styles.btnTxt}>Start</Text>
                      </TouchableOpacity>
                    )}
                    {el.status === 'active' && (
                      <TouchableOpacity
                        onPress={() =>
                          runAction(
                            () => mobileApi.endAdminElection(el._id),
                            `Ended ${el.title}.`
                          )
                        }
                        style={[styles.btn, { backgroundColor: COLORS.danger }]}
                      >
                        <Square size={13} color={COLORS.white} />
                        <Text style={styles.btnTxt}>End</Text>
                      </TouchableOpacity>
                    )}
                    {el.status === 'ended' && (
                      <TouchableOpacity
                        onPress={() =>
                          runAction(
                            () => mobileApi.publishAdminResults(el._id),
                            `Published results for ${el.title}.`
                          )
                        }
                        style={[styles.btn, { backgroundColor: COLORS.navy }]}
                      >
                        <Award size={13} color={COLORS.white} />
                        <Text style={styles.btnTxt}>Publish Results</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
            </>
          )}

          {tab === 'broadcast' && (
            <View style={COMMON_STYLES.card}>
              <Text style={COMMON_STYLES.sectionTitle}>Broadcast Notice</Text>
              <TextInput
                style={COMMON_STYLES.input}
                placeholder="Title"
                placeholderTextColor={COLORS.textMuted}
                value={notifTitle}
                onChangeText={setNotifTitle}
              />
              <TextInput
                style={[COMMON_STYLES.input, { minHeight: 84, textAlignVertical: 'top' }]}
                multiline
                placeholder="Message"
                placeholderTextColor={COLORS.textMuted}
                value={notifMsg}
                onChangeText={setNotifMsg}
              />
              <View style={styles.chipsWrap}>
                {(['all', 'voter', 'candidate'] as const).map((aud) => (
                  <TouchableOpacity
                    key={aud}
                    onPress={() => setNotifAudience(aud)}
                    style={[styles.smallChip, notifAudience === aud && styles.smallChipActive]}
                  >
                    <Text
                      style={[
                        styles.smallChipTxt,
                        notifAudience === aud && styles.smallChipTxtActive,
                      ]}
                    >
                      {aud.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <AppButton
                label="Send Notice"
                variant="accent"
                icon={<Send size={15} color={COLORS.white} />}
                onPress={handleBroadcast}
              />
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  tabStrip: {
    maxHeight: 54,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabContent: { paddingHorizontal: 14, paddingVertical: 8, gap: 8, alignItems: 'center' },
  tabPill: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabPillActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  tabTxt: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  tabTxtActive: { color: COLORS.white },
  feedbackBox: { backgroundColor: COLORS.greenSoft, padding: 12, borderRadius: 12 },
  feedbackTxt: { color: COLORS.green, fontSize: 12, fontWeight: '700' },
  searchRow: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingLeft: 12,
    paddingRight: 6,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  searchBtn: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  searchBtnTxt: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  cardSub: { fontSize: 12, color: COLORS.textSecondary },
  metaTxt: { fontSize: 12, color: COLORS.textMuted },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 4, flexWrap: 'wrap' },
  btn: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    borderRadius: 9,
  },
  btnTxt: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  smallChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  smallChipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  smallChipTxt: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  smallChipTxtActive: { color: COLORS.white },
});
