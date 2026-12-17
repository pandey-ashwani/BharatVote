import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, Image, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Send, Save } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/api';
import { COLORS, COMMON_STYLES } from '../utils/theme';
import { StatusPill } from '../components/StatusPill';
import { AppButton } from '../components/AppButton';
import { LoadingState, EmptyState } from '../components/StateViews';
import { getCandidateAvatarUrl } from '../utils/formatters';

export const CandidatePortalScreen: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [candidate, setCandidate] = useState<any>(null);
  const [elections, setElections] = useState<any[]>([]);
  const [nominations, setNominations] = useState<any[]>([]);
  const [partyId, setPartyId] = useState('');
  const [constituencyId, setConstituencyId] = useState('');

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [education, setEducation] = useState('');
  const [biography, setBiography] = useState('');
  const [manifestoTitle, setManifestoTitle] = useState('');
  const [manifestoSummary, setManifestoSummary] = useState('');
  const [planTitle, setPlanTitle] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [meRes, pRes, cRes, eRes] = await Promise.all([
        mobileApi.getMyCandidateProfile(),
        mobileApi.getParties(),
        mobileApi.getConstituencies(),
        mobileApi.getElections({ status: 'upcoming' }),
      ]);

      const cand = meRes.data.data?.candidate;
      setCandidate(cand);
      setNominations(meRes.data.data?.nominations || []);
      setElections(eRes.data.data || []);

      if (cand) {
        setFullName(cand.fullName);
        setPartyId(cand.partyId?._id || '');
        setConstituencyId(cand.constituencyId?._id || '');
        setEducation(cand.education || '');
        setBiography(cand.biography || '');
        setManifestoTitle(cand.manifestoTitle || '');
        setManifestoSummary(cand.manifestoSummary || '');
      } else {
        if (pRes.data.data?.[0]) setPartyId(pRes.data.data[0]._id);
        if (cRes.data.data?.[0]) setConstituencyId(cRes.data.data[0]._id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUploadPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const formData = new FormData();
    formData.append('photo', {
      uri: asset.uri,
      name: 'candidate.jpg',
      type: asset.mimeType || 'image/jpeg',
    } as any);
    await mobileApi.uploadCandidatePhoto(formData);
    setFeedback('Photo updated.');
    await loadData();
  };

  const handleSave = async () => {
    setFeedback('');
    setError('');
    if (biography.trim().length < 10) {
      setError('Biography must be at least 10 characters.');
      return;
    }

    setSaving(true);
    try {
      const existingPlans = candidate?.developmentPlans || [];
      const developmentPlans =
        planTitle.trim() && planDesc.trim()
          ? [
              ...existingPlans,
              {
                sector: 'Development',
                title: planTitle.trim(),
                description: planDesc.trim(),
                timeline: '2026–2028',
              },
            ]
          : existingPlans;

      await mobileApi.saveMyCandidateProfile({
        fullName,
        partyId,
        constituencyId,
        education,
        biography: biography.trim(),
        manifestoTitle,
        manifestoSummary,
        developmentPlans,
      });
      setPlanTitle('');
      setPlanDesc('');
      setFeedback('Profile and manifesto saved.');
      await refreshProfile();
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitNomination = async (electionId: string) => {
    setFeedback('');
    setError('');
    try {
      await mobileApi.submitNomination({
        electionId,
        constituencyId,
        statement: `Nomination submitted by ${fullName}`,
      });
      setFeedback('Nomination submitted.');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Nomination failed.');
    }
  };

  if (loading) {
    return <LoadingState message="Loading candidate portal..." />;
  }

  return (
    <ScrollView style={COMMON_STYLES.screen} contentContainerStyle={COMMON_STYLES.scrollContent}>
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

      <View style={COMMON_STYLES.card}>
        <View style={styles.photoRow}>
          <Image
            source={{ uri: getCandidateAvatarUrl(fullName, candidate?.photoUrl) }}
            style={styles.avatar}
          />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.title}>{fullName}</Text>
            <StatusPill status={candidate?.verificationStatus || 'pending'} />
            <TouchableOpacity onPress={handleUploadPhoto} style={styles.photoBtn}>
              <Camera size={14} color={COLORS.navy} />
              <Text style={styles.photoBtnTxt}>Change Photo</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View>
          <Text style={COMMON_STYLES.fieldLabel}>Education</Text>
          <TextInput style={COMMON_STYLES.input} value={education} onChangeText={setEducation} />
        </View>

        <View>
          <Text style={COMMON_STYLES.fieldLabel}>Biography</Text>
          <TextInput
            style={[COMMON_STYLES.input, { minHeight: 78, textAlignVertical: 'top' }]}
            multiline
            value={biography}
            onChangeText={setBiography}
          />
        </View>

        <View>
          <Text style={COMMON_STYLES.fieldLabel}>Manifesto Title</Text>
          <TextInput
            style={COMMON_STYLES.input}
            value={manifestoTitle}
            onChangeText={setManifestoTitle}
          />
        </View>

        <View>
          <Text style={COMMON_STYLES.fieldLabel}>Manifesto Summary</Text>
          <TextInput
            style={[COMMON_STYLES.input, { minHeight: 78, textAlignVertical: 'top' }]}
            multiline
            value={manifestoSummary}
            onChangeText={setManifestoSummary}
          />
        </View>

        <View>
          <Text style={COMMON_STYLES.fieldLabel}>Add Development Plan (Optional)</Text>
          <TextInput
            style={[COMMON_STYLES.input, { marginBottom: 8 }]}
            placeholder="Plan title"
            placeholderTextColor={COLORS.textMuted}
            value={planTitle}
            onChangeText={setPlanTitle}
          />
          <TextInput
            style={COMMON_STYLES.input}
            placeholder="Plan description"
            placeholderTextColor={COLORS.textMuted}
            value={planDesc}
            onChangeText={setPlanDesc}
          />
        </View>

        <AppButton
          label="Save Profile & Manifesto"
          loading={saving}
          icon={<Save size={16} color={COLORS.white} />}
          onPress={handleSave}
        />
      </View>

      <View style={COMMON_STYLES.card}>
        <Text style={COMMON_STYLES.sectionTitle}>Upcoming Elections</Text>
        {elections.length === 0 ? (
          <EmptyState title="No upcoming elections open for nominations" />
        ) : (
          elections.map((el) => {
            const already = nominations.find((n) => n.electionId?._id === el._id);
            return (
              <View key={el._id} style={styles.nomRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.nomTitle}>{el.title}</Text>
                  <Text style={styles.nomSub}>
                    {already ? `Status: ${already.status.toUpperCase()}` : 'Nominations Open'}
                  </Text>
                </View>
                {already ? (
                  <StatusPill status={already.status} />
                ) : (
                  <TouchableOpacity
                    onPress={() => handleSubmitNomination(el._id)}
                    style={styles.nomBtn}
                  >
                    <Send size={13} color={COLORS.white} />
                    <Text style={styles.nomBtnTxt}>Apply</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  feedbackBox: { backgroundColor: COLORS.greenSoft, padding: 12, borderRadius: 12 },
  feedbackTxt: { color: COLORS.green, fontSize: 12, fontWeight: '700' },
  photoRow: { flexDirection: 'row', gap: 14, alignItems: 'center', marginBottom: 4 },
  avatar: { width: 70, height: 70, borderRadius: 20, backgroundColor: COLORS.surfaceMuted },
  title: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  photoBtnTxt: { fontSize: 12, fontWeight: '600', color: COLORS.navy },
  nomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  nomTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  nomSub: { fontSize: 11, color: COLORS.textMuted },
  nomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.navy,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  nomBtnTxt: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
});
