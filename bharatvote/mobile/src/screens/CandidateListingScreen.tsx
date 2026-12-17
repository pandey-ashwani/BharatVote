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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Search, Scale, Flag, X, Users } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { Candidate, PoliticalParty } from '../types';
import { COLORS, COMMON_STYLES, RADIUS, SHADOWS } from '../utils/theme';
import { TricolorRibbon } from '../components/TricolorBanner';
import { CandidateCard } from '../components/CandidateCard';
import { LoadingState, EmptyState } from '../components/StateViews';

export const CandidateListingScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [tab, setTab] = useState<'candidates' | 'parties'>('candidates');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [parties, setParties] = useState<PoliticalParty[]>([]);
  const [search, setSearch] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [candRes, partyRes] = await Promise.all([
        mobileApi.getCandidates(search ? { search } : undefined),
        mobileApi.getParties(),
      ]);
      setCandidates(candRes.data.data || []);
      setParties(partyRes.data.data || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  return (
    <SafeAreaView style={COMMON_STYLES.screen} edges={['top']}>
      <TricolorRibbon />
      <View style={styles.header}>
        <Text style={COMMON_STYLES.screenTitle}>View Candidates</Text>

        <View style={styles.tabs}>
          <TouchableOpacity
            onPress={() => setTab('candidates')}
            style={[styles.tabBtn, tab === 'candidates' && styles.tabBtnActive]}
          >
            <Text style={[styles.tabTxt, tab === 'candidates' && styles.tabTxtActive]}>
              Candidates ({candidates.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('parties')}
            style={[styles.tabBtn, tab === 'parties' && styles.tabBtnActive]}
          >
            <Text style={[styles.tabTxt, tab === 'parties' && styles.tabTxtActive]}>
              Parties ({parties.length})
            </Text>
          </TouchableOpacity>
        </View>

        {tab === 'candidates' && (
          <View style={styles.searchWrap}>
            <Search size={16} color={COLORS.textMuted} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search candidate or manifesto"
              placeholderTextColor={COLORS.textMuted}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <X size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {loading ? (
        <LoadingState message="Loading candidates..." />
      ) : (
        <ScrollView
          contentContainerStyle={[COMMON_STYLES.scrollContent, { paddingBottom: 92 }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {tab === 'candidates' ? (
            candidates.length === 0 ? (
              <EmptyState
                icon={<Users size={30} color={COLORS.textMuted} />}
                title="No candidates found"
                subtitle="Try clearing your search filter."
              />
            ) : (
              candidates.map((cand) => (
                <CandidateCard
                  key={cand._id}
                  candidate={cand}
                  isSelectedForCompare={compareIds.includes(cand._id)}
                  onToggleCompare={() => toggleCompare(cand._id)}
                  onPress={() =>
                    navigation.navigate('CandidateProfile', { candidateId: cand._id })
                  }
                />
              ))
            )
          ) : parties.length === 0 ? (
            <EmptyState title="No political parties found" />
          ) : (
            parties.map((p) => (
              <View key={p._id} style={COMMON_STYLES.card}>
                <View style={styles.partyTop}>
                  <View style={[styles.partyBadge, { backgroundColor: p.colorHex || COLORS.navy }]}>
                    <Flag size={13} color={COLORS.white} />
                    <Text style={styles.partyShort}>{p.shortName}</Text>
                  </View>
                  <Text style={styles.symbolTxt}>{p.symbolName}</Text>
                </View>
                <Text style={styles.partyName}>{p.name}</Text>
                <Text style={styles.partyIdeo}>{p.ideology}</Text>
                {(p.manifestoHighlights || []).map((h, i) => (
                  <Text key={i} style={styles.highlightTxt}>
                    • {h}
                  </Text>
                ))}
              </View>
            ))
          )}
        </ScrollView>
      )}

      {compareIds.length >= 2 && tab === 'candidates' && (
        <View style={styles.compareBar}>
          <Text style={styles.compareBarTxt}>{compareIds.length} selected</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('CandidateComparison', { ids: compareIds })}
            style={styles.compareGoBtn}
          >
            <Scale size={15} color={COLORS.navy} />
            <Text style={styles.compareGoTxt}>Compare</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: { padding: 16, gap: 10, paddingBottom: 6 },
  tabs: { flexDirection: 'row', gap: 8 },
  tabBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  tabTxt: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  tabTxtActive: { color: COLORS.white },
  searchWrap: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  partyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  partyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  partyShort: { color: COLORS.white, fontWeight: '700', fontSize: 12 },
  symbolTxt: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted },
  partyName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  partyIdeo: { fontSize: 12, color: COLORS.textSecondary },
  highlightTxt: { fontSize: 12, color: COLORS.textPrimary, lineHeight: 18 },
  compareBar: {
    position: 'absolute',
    bottom: 12,
    left: 16,
    right: 16,
    backgroundColor: COLORS.navy,
    borderRadius: RADIUS.lg,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOWS.card,
  },
  compareBarTxt: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  compareGoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.saffron,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  compareGoTxt: { color: COLORS.navy, fontSize: 12, fontWeight: '700' },
});
