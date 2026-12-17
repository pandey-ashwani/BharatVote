import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { CheckCircle2, Layers } from 'lucide-react-native';
import { COLORS, COMMON_STYLES } from '../utils/theme';
import { EmptyState } from '../components/StateViews';

export const ManifestoDetailsScreen: React.FC = () => {
  const route = useRoute<RouteProp<{ params: { candidate: any } }, 'params'>>();
  const candidate = route.params.candidate;
  const sections = candidate.manifestoSections || [];
  const plans = candidate.developmentPlans || [];

  return (
    <ScrollView style={COMMON_STYLES.screen} contentContainerStyle={COMMON_STYLES.scrollContent}>
      <View style={COMMON_STYLES.card}>
        <Text style={styles.kicker}>MANIFESTO</Text>
        <Text style={styles.title}>{candidate.manifestoTitle || 'Development Vision'}</Text>
        <Text style={styles.byline}>
          {candidate.fullName} · {candidate.partyId?.name}
        </Text>
        {candidate.manifestoSummary ? (
          <Text style={styles.summary}>{candidate.manifestoSummary}</Text>
        ) : null}
      </View>

      <Text style={COMMON_STYLES.sectionTitle}>Key Pillars</Text>
      {sections.length === 0 ? (
        <EmptyState title="No detailed policy sections published yet" />
      ) : (
        sections.map((sec: any, idx: number) => (
          <View key={idx} style={COMMON_STYLES.card}>
            <View style={styles.pillarHead}>
              <Layers size={16} color={COLORS.saffron} />
              <Text style={styles.pillarTitle}>{sec.title}</Text>
            </View>
            <Text style={styles.pillarSum}>{sec.summary}</Text>
            {(sec.keyPoints || []).map((kp: string, kIdx: number) => (
              <View key={kIdx} style={styles.kpRow}>
                <CheckCircle2 size={14} color={COLORS.green} />
                <Text style={styles.kpTxt}>{kp}</Text>
              </View>
            ))}
          </View>
        ))
      )}

      {plans.length > 0 && (
        <>
          <Text style={COMMON_STYLES.sectionTitle}>Development Plans</Text>
          {plans.map((plan: any, idx: number) => (
            <View key={idx} style={COMMON_STYLES.card}>
              <Text style={styles.planTag}>
                {plan.sector} · {plan.timeline}
              </Text>
              <Text style={styles.pillarTitle}>{plan.title}</Text>
              <Text style={styles.pillarSum}>{plan.description}</Text>
              {plan.estimatedImpact ? (
                <Text style={styles.impactTxt}>Impact: {plan.estimatedImpact}</Text>
              ) : null}
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  kicker: { fontSize: 11, fontWeight: '700', color: COLORS.saffron, letterSpacing: 0.8 },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
  byline: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600' },
  summary: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  pillarHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pillarTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  pillarSum: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  kpRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 2 },
  kpTxt: { fontSize: 12, color: COLORS.textPrimary, flex: 1, lineHeight: 18 },
  planTag: { fontSize: 11, fontWeight: '700', color: COLORS.green, textTransform: 'uppercase' },
  impactTxt: { fontSize: 12, fontWeight: '700', color: COLORS.navy, marginTop: 2 },
});
