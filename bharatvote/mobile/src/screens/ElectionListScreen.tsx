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
import { Calendar, ChevronRight, CheckCircle2, Vote } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { Election } from '../types';
import { COLORS, COMMON_STYLES } from '../utils/theme';
import { TricolorRibbon } from '../components/TricolorBanner';
import { StatusPill } from '../components/StatusPill';
import { LoadingState, EmptyState } from '../components/StateViews';
import { formatDate, formatElectionType } from '../utils/formatters';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Live' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'results_published', label: 'Results' },
];

export const ElectionListScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [elections, setElections] = useState<Election[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadElections = useCallback(async () => {
    try {
      const res = await mobileApi.getElections(filter !== 'all' ? { status: filter } : undefined);
      setElections(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    setLoading(true);
    loadElections();
  }, [loadElections]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadElections();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={COMMON_STYLES.screen} edges={['top']}>
      <TricolorRibbon />
      <View style={styles.header}>
        <Text style={COMMON_STYLES.screenTitle}>Elections</Text>
      </View>

      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
          >
            <Text style={[styles.filterTxt, filter === f.key && styles.filterTxtActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <LoadingState message="Loading elections..." />
      ) : (
        <ScrollView
          contentContainerStyle={COMMON_STYLES.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {elections.length === 0 ? (
            <EmptyState
              icon={<Vote size={30} color={COLORS.textMuted} />}
              title="No elections found"
              subtitle="Try a different status filter."
            />
          ) : (
            elections.map((el) => (
              <TouchableOpacity
                key={el._id}
                activeOpacity={0.88}
                onPress={() => navigation.navigate('ElectionDetails', { electionId: el._id })}
                style={COMMON_STYLES.card}
              >
                <View style={styles.rowBetween}>
                  <StatusPill status={el.status} />
                  <Text style={styles.typeTxt}>{formatElectionType(el.electionType)}</Text>
                </View>
                <Text style={styles.elTitle}>{el.title}</Text>
                <Text style={styles.desc} numberOfLines={2}>
                  {el.description}
                </Text>

                <View style={styles.footer}>
                  <View style={styles.dateRow}>
                    <Calendar size={14} color={COLORS.textMuted} />
                    <Text style={styles.dateTxt}>
                      {formatDate(el.votingStartDate)} – {formatDate(el.votingEndDate)}
                    </Text>
                  </View>
                  {el.participation?.hasVoted ? (
                    <View style={styles.votedBadge}>
                      <CheckCircle2 size={14} color={COLORS.green} />
                      <Text style={styles.votedTxt}>Voted</Text>
                    </View>
                  ) : (
                    <ChevronRight size={18} color={COLORS.navy} />
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  filterChip: {
    minHeight: 36,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  filterTxt: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  filterTxtActive: { color: COLORS.white },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeTxt: { fontSize: 11, fontWeight: '700', color: COLORS.saffron },
  elTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  desc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dateTxt: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600' },
  votedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  votedTxt: { fontSize: 12, fontWeight: '700', color: COLORS.green },
});
