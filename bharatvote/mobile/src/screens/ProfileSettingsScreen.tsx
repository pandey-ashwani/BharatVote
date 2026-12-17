import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LogOut, History, User, Edit3 } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/api';
import { Constituency } from '../types';
import { COLORS, COMMON_STYLES, RADIUS } from '../utils/theme';
import { TricolorRibbon } from '../components/TricolorBanner';
import { BharatVoteLogo } from '../components/BharatVoteLogo';
import { StatusPill } from '../components/StatusPill';
import { AppButton } from '../components/AppButton';
import { formatDate } from '../utils/formatters';

export const ProfileSettingsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, voterProfile, refreshProfile, signOut } = useAuth();
  const [history, setHistory] = useState<any[]>([]);
  const [constituencies, setConstituencies] = useState<Constituency[]>([]);
  const [editing, setEditing] = useState(false);
  const [address, setAddress] = useState(voterProfile?.address || '');
  const [selectedCon, setSelectedCon] = useState(voterProfile?.constituencyId?._id || '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.role === 'voter') {
      Promise.all([mobileApi.getVotingHistory(), mobileApi.getConstituencies()])
        .then(([hRes, cRes]) => {
          setHistory(hRes.data.data || []);
          setConstituencies(cRes.data.data || []);
        })
        .catch(() => {});
    }
  }, [user?.role]);

  const handleSaveVoterProfile = async () => {
    setFeedback('');
    setError('');
    if (address.trim().length < 4) {
      setError('Enter an address of at least 4 characters.');
      return;
    }

    setSaving(true);
    try {
      await mobileApi.updateVoterProfile({
        dateOfBirth: voterProfile?.dateOfBirth || '1996-05-14',
        gender: voterProfile?.gender || 'Prefer not to say',
        address: address.trim(),
        constituencyId: selectedCon || constituencies[0]?._id,
      });
      await refreshProfile();
      setEditing(false);
      setFeedback('Profile updated.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={COMMON_STYLES.screen} edges={['top']}>
      <TricolorRibbon />
      <ScrollView contentContainerStyle={COMMON_STYLES.scrollContent}>
        <Text style={COMMON_STYLES.screenTitle}>Profile</Text>

        <View style={COMMON_STYLES.card}>
          <View style={styles.rowBetween}>
            <View style={styles.rowCenter}>
              <View style={styles.avatarCircle}>
                <User size={22} color={COLORS.white} />
              </View>
              <View>
                <Text style={styles.name}>{user?.fullName}</Text>
                <Text style={styles.email}>{user?.email}</Text>
              </View>
            </View>
            <StatusPill status={user?.role || 'voter'} />
          </View>

          {user?.role === 'voter' && (
            <View style={styles.metaBox}>
              <Text style={styles.metaTxt}>
                Demo ID: {voterProfile?.voterIdNumber || '—'}
              </Text>
              <Text style={styles.metaTxt}>
                Constituency: {voterProfile?.constituencyId?.name || 'Not assigned'}
              </Text>
              <Text style={styles.metaTxt}>Address: {voterProfile?.address || '—'}</Text>
              <TouchableOpacity
                onPress={() => {
                  setError('');
                  setEditing(!editing);
                }}
                style={styles.editLink}
              >
                <Edit3 size={14} color={COLORS.navy} />
                <Text style={styles.editTxt}>
                  {editing ? 'Cancel' : 'Edit Profile'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {user?.role === 'candidate' && (
            <AppButton
              label="Open Candidate Portal"
              onPress={() => navigation.navigate('CandidatePortal')}
            />
          )}

          {user?.role === 'admin' && (
            <AppButton
              label="Open Admin Console"
              onPress={() => navigation.navigate('AdminManage')}
            />
          )}
        </View>

        {feedback ? (
          <View style={styles.feedbackBox}>
            <Text style={styles.feedbackTxt}>{feedback}</Text>
          </View>
        ) : null}

        {editing && user?.role === 'voter' && (
          <View style={COMMON_STYLES.card}>
            <Text style={COMMON_STYLES.sectionTitle}>Edit Voter Profile</Text>
            {error ? (
              <View style={COMMON_STYLES.errorBox}>
                <Text style={COMMON_STYLES.errorText}>{error}</Text>
              </View>
            ) : null}
            <TextInput
              style={COMMON_STYLES.input}
              value={address}
              onChangeText={setAddress}
              placeholder="Address"
              placeholderTextColor={COLORS.textMuted}
            />
            <View style={styles.chips}>
              {constituencies.map((c) => (
                <TouchableOpacity
                  key={c._id}
                  onPress={() => setSelectedCon(c._id)}
                  style={[styles.chip, selectedCon === c._id && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipTxt, selectedCon === c._id && styles.chipTxtActive]}
                  >
                    {c.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <AppButton
              label="Save Changes"
              variant="accent"
              loading={saving}
              onPress={handleSaveVoterProfile}
            />
          </View>
        )}

        {user?.role === 'voter' && (
          <View style={COMMON_STYLES.card}>
            <View style={styles.rowCenter}>
              <History size={18} color={COLORS.navy} />
              <Text style={COMMON_STYLES.sectionTitle}>Voting History</Text>
            </View>
            {history.length === 0 ? (
              <Text style={styles.emptyTxt}>No elections voted in yet.</Text>
            ) : (
              history.map((h) => (
                <View key={h._id} style={styles.histItem}>
                  <Text style={styles.histTitle}>{h.election?.title}</Text>
                  <Text style={styles.histMeta}>
                    {h.constituency?.name} · {formatDate(h.participatedAt)}
                  </Text>
                  <Text style={styles.receiptTxt}>Receipt: {h.receiptCode}</Text>
                  {h.publishedSummary?.winnerName && (
                    <Text style={styles.winnerTxt}>
                      Winner: {h.publishedSummary.winnerName} (
                      {h.publishedSummary.turnoutPercentage}% turnout)
                    </Text>
                  )}
                </View>
              ))
            )}
          </View>
        )}

        {/* About BharatVote */}
        <View style={COMMON_STYLES.card}>
          <BharatVoteLogo size="sm" variant="full" showTagline />
          <Text style={styles.aboutText}>
            Educational civic simulation platform. Not affiliated with the Election Commission of
            India.
          </Text>
        </View>

        <AppButton
          label="Sign Out"
          variant="outline"
          icon={<LogOut size={16} color={COLORS.danger} />}
          onPress={signOut}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  email: { fontSize: 12, color: COLORS.textMuted },
  metaBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaTxt: { fontSize: 12, color: COLORS.textPrimary, fontWeight: '600' },
  editLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  editTxt: { fontSize: 12, fontWeight: '700', color: COLORS.navy },
  feedbackBox: { backgroundColor: COLORS.greenSoft, padding: 12, borderRadius: RADIUS.md },
  feedbackTxt: { fontSize: 12, fontWeight: '700', color: COLORS.green },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipTxt: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600' },
  chipTxtActive: { color: COLORS.white },
  emptyTxt: { fontSize: 12, color: COLORS.textMuted },
  histItem: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  histTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  histMeta: { fontSize: 11, color: COLORS.textMuted },
  receiptTxt: { fontSize: 11, fontWeight: '700', color: COLORS.navy },
  winnerTxt: { fontSize: 11, fontWeight: '700', color: COLORS.green },
  aboutText: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18 },
});
