import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/api';
import { Constituency, PoliticalParty } from '../types';
import { COLORS, COMMON_STYLES, RADIUS } from '../utils/theme';
import { BharatVoteLogo } from '../components/BharatVoteLogo';
import { AppButton } from '../components/AppButton';

export const RegisterScreen: React.FC<{ navigation: NativeStackNavigationProp<any> }> = ({
  navigation,
}) => {
  const { register } = useAuth();
  const [role, setRole] = useState<'voter' | 'candidate' | 'admin'>('voter');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [biography, setBiography] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('BHARATVOTE-ADMIN-2026');
  const [constituencyId, setConstituencyId] = useState('');
  const [partyId, setPartyId] = useState('');
  const [constituencies, setConstituencies] = useState<Constituency[]>([]);
  const [parties, setParties] = useState<PoliticalParty[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([mobileApi.getConstituencies(), mobileApi.getParties()])
      .then(([cRes, pRes]) => {
        const cList = cRes.data.data || [];
        const pList = pRes.data.data || [];
        setConstituencies(cList);
        setParties(pList);
        if (cList[0]) setConstituencyId(cList[0]._id);
        if (pList[0]) setPartyId(pList[0]._id);
      })
      .catch(() => {});
  }, []);

  const handleRegister = async () => {
    setError('');
    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (role !== 'admin' && !constituencyId) {
      setError('Select a constituency.');
      return;
    }

    setLoading(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role,
        ...(role !== 'admin' ? { constituencyId } : {}),
        ...(role === 'voter' ? { address: address.trim() || 'Demo Address' } : {}),
        ...(role === 'candidate'
          ? {
              partyId,
              biography: biography.trim() || 'Candidate in BharatVote simulation.',
            }
          : {}),
        ...(role === 'admin' ? { adminPasscode: adminPasscode.trim() } : {}),
      });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={COMMON_STYLES.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={COMMON_STYLES.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.logoRow}>
          <BharatVoteLogo size="sm" variant="full" />
        </View>

        <View style={styles.roleTabs}>
          {(
            [
              ['voter', 'Voter'],
              ['candidate', 'Candidate'],
              ['admin', 'Admin'],
            ] as const
          ).map(([key, label]) => (
            <TouchableOpacity
              key={key}
              onPress={() => setRole(key)}
              style={[styles.roleTab, role === key && styles.roleTabActive]}
            >
              <Text style={[styles.roleTabTxt, role === key && styles.roleTabTxtActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={COMMON_STYLES.card}>
          {error ? (
            <View style={COMMON_STYLES.errorBox}>
              <Text style={COMMON_STYLES.errorText}>{error}</Text>
            </View>
          ) : null}

          <View>
            <Text style={COMMON_STYLES.fieldLabel}>Full Name</Text>
            <TextInput
              style={COMMON_STYLES.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Full Name"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>

          <View>
            <Text style={COMMON_STYLES.fieldLabel}>Email</Text>
            <TextInput
              style={COMMON_STYLES.input}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              placeholder="email@example.com"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>

          <View>
            <Text style={COMMON_STYLES.fieldLabel}>Phone (Optional)</Text>
            <TextInput
              style={COMMON_STYLES.input}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98XXX XXXXX"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>

          <View>
            <Text style={COMMON_STYLES.fieldLabel}>Password</Text>
            <TextInput
              style={COMMON_STYLES.input}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              placeholder="Minimum 6 characters"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>

          {role !== 'admin' && (
            <View>
              <Text style={COMMON_STYLES.fieldLabel}>Constituency</Text>
              <View style={styles.chipGrid}>
                {constituencies.map((c) => {
                  const selected = constituencyId === c._id;
                  return (
                    <TouchableOpacity
                      key={c._id}
                      onPress={() => setConstituencyId(c._id)}
                      style={[styles.chip, selected && styles.chipSelected]}
                    >
                      <Text style={[styles.chipTxt, selected && styles.chipTxtSelected]}>
                        {c.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {role === 'voter' ? (
            <View>
              <Text style={COMMON_STYLES.fieldLabel}>Address</Text>
              <TextInput
                style={COMMON_STYLES.input}
                value={address}
                onChangeText={setAddress}
                placeholder="Locality / Ward"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
          ) : role === 'candidate' ? (
            <>
              <View>
                <Text style={COMMON_STYLES.fieldLabel}>Political Party</Text>
                <View style={styles.chipGrid}>
                  {parties.map((p) => {
                    const selected = partyId === p._id;
                    return (
                      <TouchableOpacity
                        key={p._id}
                        onPress={() => setPartyId(p._id)}
                        style={[styles.chip, selected && styles.chipSelected]}
                      >
                        <Text style={[styles.chipTxt, selected && styles.chipTxtSelected]}>
                          {p.shortName} · {p.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View>
                <Text style={COMMON_STYLES.fieldLabel}>Short Bio</Text>
                <TextInput
                  style={[COMMON_STYLES.input, { minHeight: 80, textAlignVertical: 'top' }]}
                  multiline
                  value={biography}
                  onChangeText={setBiography}
                  placeholder="Key civic experience and priorities"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
            </>
          ) : (
            <View>
              <Text style={COMMON_STYLES.fieldLabel}>Admin Setup Code</Text>
              <TextInput
                style={COMMON_STYLES.input}
                value={adminPasscode}
                onChangeText={setAdminPasscode}
                placeholder="BHARATVOTE-ADMIN-2026"
                placeholderTextColor={COLORS.textMuted}
              />
              <Text style={styles.helperTxt}>Demo code: BHARATVOTE-ADMIN-2026</Text>
            </View>
          )}

          <AppButton
            label="Create Account"
            variant="accent"
            onPress={handleRegister}
            loading={loading}
          />
        </View>

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backLink}>
          <Text style={styles.backTxt}>Already registered? Sign In</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  logoRow: { alignItems: 'center', paddingVertical: 4 },
  roleTabs: { flexDirection: 'row', gap: 8 },
  roleTab: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTabActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  roleTabTxt: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  roleTabTxtActive: { color: COLORS.white },
  helperTxt: { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSelected: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipTxt: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  chipTxtSelected: { color: COLORS.white },
  backLink: { alignItems: 'center', paddingVertical: 8 },
  backTxt: { color: COLORS.navy, fontWeight: '700', fontSize: 13 },
});
