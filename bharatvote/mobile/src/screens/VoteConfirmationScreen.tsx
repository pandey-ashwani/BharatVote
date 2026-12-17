import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, ScrollView } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { CheckCircle2, ShieldCheck } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { COLORS, COMMON_STYLES, RADIUS } from '../utils/theme';
import { getCandidateAvatarUrl } from '../utils/formatters';
import { AppButton } from '../components/AppButton';

export const VoteConfirmationScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route =
    useRoute<RouteProp<{ params: { election: any; constituency: any; candidate: any } }, 'params'>>();
  const { election, constituency, candidate } = route.params;

  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<any>(null);
  const [error, setError] = useState('');

  const handleConfirmVote = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await mobileApi.castDemoVote(election._id, candidate._id);
      setReceipt(res.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to record demo vote.');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <ScrollView style={COMMON_STYLES.screen} contentContainerStyle={COMMON_STYLES.scrollContent}>
        <View style={[COMMON_STYLES.card, styles.successCard]}>
          <View style={styles.successCircle}>
            <CheckCircle2 size={40} color={COLORS.green} />
          </View>
          <Text style={styles.successTitle}>Vote Recorded</Text>
          <Text style={styles.successSub}>
            Your demo ballot has been recorded anonymously.
          </Text>

          <View style={styles.receiptBox}>
            <Text style={styles.receiptLbl}>Participation Receipt</Text>
            <Text style={styles.receiptCode}>{receipt.receiptCode}</Text>
            <Text style={styles.receiptMeta}>{receipt.electionTitle}</Text>
          </View>

          <View style={styles.privacyBanner}>
            <ShieldCheck size={16} color={COLORS.green} />
            <Text style={styles.privacyTxt}>
              Your identity is never linked to your selected candidate.
            </Text>
          </View>

          <AppButton
            label="Back to Home"
            onPress={() => navigation.navigate('MainTabs', { screen: 'HomeTab' })}
            style={{ width: '100%' }}
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={COMMON_STYLES.screen} contentContainerStyle={COMMON_STYLES.scrollContent}>
      <View style={COMMON_STYLES.card}>
        <Text style={styles.kicker}>DEMO BALLOT · STEP 2 OF 2</Text>

        <Text style={styles.lbl}>Election</Text>
        <Text style={styles.val}>{election.title}</Text>

        <Text style={styles.lbl}>My Constituency</Text>
        <Text style={styles.val}>{constituency?.name}</Text>

        <View style={styles.divider} />

        <Text style={styles.lbl}>Selected Candidate</Text>
        <View style={styles.candRow}>
          <Image
            source={{
              uri: getCandidateAvatarUrl(
                candidate.fullName,
                candidate.photoUrl,
                (candidate.partyId?.colorHex || '#142B4A').replace('#', '')
              ),
            }}
            style={styles.avatar}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.candName}>{candidate.fullName}</Text>
            <Text style={styles.partyTxt}>
              {candidate.partyId?.name} ({candidate.partyId?.shortName})
            </Text>
          </View>
        </View>

        {error ? (
          <View style={COMMON_STYLES.errorBox}>
            <Text style={COMMON_STYLES.errorText}>{error}</Text>
          </View>
        ) : null}

        <AppButton
          label="Confirm & Cast Vote"
          variant="accent"
          loading={submitting}
          onPress={handleConfirmVote}
        />
        <AppButton
          label="Change Selection"
          variant="outline"
          onPress={() => navigation.goBack()}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  kicker: { fontSize: 11, fontWeight: '700', color: COLORS.saffron, letterSpacing: 0.6 },
  lbl: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase' },
  val: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  divider: { height: 1, backgroundColor: COLORS.surfaceMuted, marginVertical: 4 },
  candRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  avatar: { width: 54, height: 54, borderRadius: 16 },
  candName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  partyTxt: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  successCard: { alignItems: 'center', paddingVertical: 24, gap: 14 },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
  successSub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  receiptBox: {
    width: '100%',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 14,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  receiptLbl: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase' },
  receiptCode: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  receiptMeta: { fontSize: 11, color: COLORS.textSecondary },
  privacyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.greenSoft,
    padding: 12,
    borderRadius: RADIUS.md,
    width: '100%',
  },
  privacyTxt: { flex: 1, fontSize: 12, color: COLORS.textPrimary },
});
