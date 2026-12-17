import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { CheckCircle2, Lock, MapPin, ShieldCheck } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { Candidate } from '../types';
import { COLORS, COMMON_STYLES, RADIUS, SHADOWS } from '../utils/theme';
import { getCandidateAvatarUrl } from '../utils/formatters';
import { AppButton } from '../components/AppButton';
import { LoadingState, EmptyState } from '../components/StateViews';

export const DemoVotingScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<{ params: { electionId: string } }, 'params'>>();
  const [ballotInfo, setBallotInfo] = useState<any>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    mobileApi
      .getVotingStatus(route.params.electionId)
      .then((res) => setBallotInfo(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load ballot.'))
      .finally(() => setLoading(false));
  }, [route.params.electionId]);

  if (loading) {
    return <LoadingState message="Loading demo ballot..." />;
  }

  if (error || !ballotInfo) {
    return (
      <View style={styles.errorWrap}>
        <EmptyState title="Ballot Unavailable" subtitle={error} />
      </View>
    );
  }

  const alreadyVoted = ballotInfo.participation?.hasVoted;

  return (
    <View style={COMMON_STYLES.screen}>
      <ScrollView contentContainerStyle={[COMMON_STYLES.scrollContent, { paddingBottom: 100 }]}>
        <View style={COMMON_STYLES.card}>
          <Text style={styles.kicker}>DEMO BALLOT · STEP 1 OF 2</Text>
          <Text style={styles.title}>{ballotInfo.election?.title}</Text>
          <View style={styles.conRow}>
            <MapPin size={14} color={COLORS.saffron} />
            <Text style={styles.conTxt}>
              {ballotInfo.constituency?.name} ({ballotInfo.constituency?.code})
            </Text>
          </View>
        </View>

        {alreadyVoted ? (
          <View style={[COMMON_STYLES.card, styles.centerCard]}>
            <CheckCircle2 size={36} color={COLORS.green} />
            <Text style={styles.stateTitle}>Vote Already Recorded</Text>
            <Text style={styles.stateDesc}>
              You have already participated in this election.
            </Text>
            <View style={styles.receiptBox}>
              <Text style={styles.receiptLbl}>Receipt Code</Text>
              <Text style={styles.receiptCode}>{ballotInfo.participation.receiptCode}</Text>
            </View>
          </View>
        ) : !ballotInfo.canVoteNow ? (
          <View style={[COMMON_STYLES.card, styles.centerCard]}>
            <Lock size={34} color={COLORS.saffron} />
            <Text style={styles.stateTitle}>Voting Closed</Text>
            <Text style={styles.stateDesc}>
              Voting is unavailable for your constituency right now.
            </Text>
          </View>
        ) : (
          <>
            <Text style={COMMON_STYLES.sectionTitle}>Select One Candidate</Text>

            {(ballotInfo.candidates || []).map((cand: Candidate) => {
              const isSelected = selectedCandidate?._id === cand._id;
              return (
                <TouchableOpacity
                  key={cand._id}
                  activeOpacity={0.85}
                  onPress={() => setSelectedCandidate(cand)}
                  style={[styles.candCard, isSelected && styles.candCardSelected]}
                >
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
                  <View style={{ flex: 1 }}>
                    <Text style={styles.candName}>{cand.fullName}</Text>
                    <Text style={styles.partyTxt}>
                      {cand.partyId?.name} ({cand.partyId?.shortName}) ·{' '}
                      {cand.partyId?.symbolName}
                    </Text>
                  </View>
                  <View style={[styles.radio, isSelected && styles.radioSelected]}>
                    {isSelected && <View style={styles.radioDot} />}
                  </View>
                </TouchableOpacity>
              );
            })}

            <View style={styles.privacyNote}>
              <ShieldCheck size={16} color={COLORS.green} />
              <Text style={styles.privacyTxt}>
                Your ballot is recorded anonymously and never linked to your profile.
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      {ballotInfo.canVoteNow && !alreadyVoted && (
        <View style={styles.bottomBar}>
          <AppButton
            label={selectedCandidate ? 'Continue to Confirm' : 'Select a Candidate'}
            variant="accent"
            disabled={!selectedCandidate}
            onPress={() =>
              selectedCandidate &&
              navigation.navigate('VoteConfirmation', {
                election: ballotInfo.election,
                constituency: ballotInfo.constituency,
                candidate: selectedCandidate,
              })
            }
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  errorWrap: { flex: 1, backgroundColor: COLORS.background, padding: 20, justifyContent: 'center' },
  kicker: { fontSize: 11, fontWeight: '700', color: COLORS.saffron, letterSpacing: 0.6 },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  conRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  conTxt: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  candCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  candCardSelected: { borderColor: COLORS.green, backgroundColor: COLORS.greenSoft },
  avatar: { width: 50, height: 50, borderRadius: 14 },
  candName: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  partyTxt: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: COLORS.green },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: COLORS.green },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.greenSoft,
    padding: 12,
    borderRadius: RADIUS.md,
  },
  privacyTxt: { flex: 1, fontSize: 12, color: COLORS.textPrimary },
  centerCard: { alignItems: 'center', paddingVertical: 24 },
  stateTitle: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
  stateDesc: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  receiptBox: {
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: RADIUS.md,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  receiptLbl: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase' },
  receiptCode: { fontSize: 14, fontWeight: '800', color: COLORS.navy, marginTop: 4 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
