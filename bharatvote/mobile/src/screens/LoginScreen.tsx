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
import { Mail, Lock, Eye, EyeOff, Server } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { API_URL, loadSavedApiUrl, setCustomApiUrl, testServerHealth } from '../services/api';
import { COLORS, COMMON_STYLES, RADIUS } from '../utils/theme';
import { TricolorRibbon } from '../components/TricolorBanner';
import { BharatVoteLogo } from '../components/BharatVoteLogo';
import { AppButton } from '../components/AppButton';

export const LoginScreen: React.FC<{ navigation: NativeStackNavigationProp<any> }> = ({
  navigation,
}) => {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('aarav.voter@bharatvote.demo');
  const [password, setPassword] = useState('Voter@1234');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrl, setServerUrl] = useState(API_URL);
  const [serverStatus, setServerStatus] = useState('');
  const [testingServer, setTestingServer] = useState(false);

  useEffect(() => {
    loadSavedApiUrl().then((url) => setServerUrl(url));
  }, []);

  const handleSaveServerUrl = async () => {
    setServerStatus('');
    setTestingServer(true);
    try {
      const updated = await setCustomApiUrl(serverUrl);
      setServerUrl(updated);
      const ok = await testServerHealth(updated);
      if (ok) {
        setServerStatus(`Connected to ${updated}`);
        setError('');
      }
    } catch (_err) {
      setServerStatus('Saved URL, but server is unreachable from this device.');
    } finally {
      setTestingServer(false);
    }
  };

  const handleLogin = async () => {
    setError('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setLoading(true);
    try {
      await signIn(trimmedEmail, password);
    } catch (err: any) {
      setError(
        err.response?.data?.message || `Unable to reach server (${API_URL}).`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={COMMON_STYLES.screen}>
      <TricolorRibbon />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.brandWrap}>
          <BharatVoteLogo size="md" variant="full" showTagline />
        </View>

        <View style={COMMON_STYLES.card}>
          <Text style={styles.cardHeading}>Sign In</Text>

          {error ? (
            <View style={COMMON_STYLES.errorBox}>
              <Text style={COMMON_STYLES.errorText}>{error}</Text>
            </View>
          ) : null}

          <View>
            <Text style={COMMON_STYLES.fieldLabel}>Email</Text>
            <View style={styles.inputRow}>
              <Mail size={16} color={COLORS.textMuted} />
              <TextInput
                style={styles.input}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                placeholder="name@bharatvote.demo"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
          </View>

          <View>
            <Text style={COMMON_STYLES.fieldLabel}>Password</Text>
            <View style={styles.inputRow}>
              <Lock size={16} color={COLORS.textMuted} />
              <TextInput
                style={styles.input}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={COLORS.textMuted}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                {showPassword ? (
                  <EyeOff size={17} color={COLORS.textMuted} />
                ) : (
                  <Eye size={17} color={COLORS.textMuted} />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <AppButton label="Sign In" onPress={handleLogin} loading={loading} />

          <View style={styles.quickSection}>
            <Text style={styles.quickLabel}>Demo Accounts</Text>
            <View style={styles.quickRow}>
              <TouchableOpacity
                style={styles.rolePill}
                onPress={() => {
                  setEmail('aarav.voter@bharatvote.demo');
                  setPassword('Voter@1234');
                }}
              >
                <Text style={styles.rolePillText}>Voter</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.rolePill}
                onPress={() => {
                  setEmail('ananya.verma@bharatvote.demo');
                  setPassword('Candidate@1234');
                }}
              >
                <Text style={styles.rolePillText}>Candidate</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.rolePill}
                onPress={() => {
                  setEmail('admin@bharatvote.demo');
                  setPassword('Admin@1234');
                }}
              >
                <Text style={styles.rolePillText}>Admin</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('Register')}
          style={styles.registerLink}
        >
          <Text style={styles.registerTxt}>
            New user? <Text style={styles.registerBold}>Create Account</Text>
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setShowServerConfig((prev) => !prev)}
          style={styles.serverToggle}
        >
          <Server size={13} color={COLORS.textMuted} />
          <Text style={styles.serverToggleTxt}>API Server Settings</Text>
        </TouchableOpacity>

        {showServerConfig && (
          <View style={COMMON_STYLES.card}>
            <Text style={COMMON_STYLES.fieldLabel}>Backend API URL</Text>
            <TextInput
              style={COMMON_STYLES.input}
              autoCapitalize="none"
              value={serverUrl}
              onChangeText={setServerUrl}
              placeholder="http://192.168.1.10:5000/api or https://..."
              placeholderTextColor={COLORS.textMuted}
            />
            {serverStatus ? (
              <Text style={styles.serverStatusTxt}>{serverStatus}</Text>
            ) : null}
            <AppButton
              label="Save & Test Connection"
              variant="outline"
              loading={testingServer}
              onPress={handleSaveServerUrl}
            />
          </View>
        )}

        <Text style={styles.notice}>
          Educational demo simulation only · Not an official ECI app
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    gap: 18,
  },
  brandWrap: {
    alignItems: 'center',
    marginBottom: 4,
  },
  cardHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  inputRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    backgroundColor: COLORS.background,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  quickSection: {
    marginTop: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
    gap: 8,
  },
  quickLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  rolePill: {
    flex: 1,
    minHeight: 38,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rolePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navy,
  },
  registerLink: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  registerTxt: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  registerBold: {
    color: COLORS.navy,
    fontWeight: '700',
  },
  serverToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  serverToggleTxt: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  serverStatusTxt: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.navy,
  },
  notice: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});
