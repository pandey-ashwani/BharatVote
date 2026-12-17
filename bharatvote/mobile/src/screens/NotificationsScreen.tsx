import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Bell, CheckCheck } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { NotificationItem } from '../types';
import { COLORS, COMMON_STYLES } from '../utils/theme';
import { formatDateTime } from '../utils/formatters';
import { LoadingState, EmptyState } from '../components/StateViews';

export const NotificationsScreen: React.FC = () => {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await mobileApi.getNotifications();
      setItems(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: string) => {
    await mobileApi.markNotificationRead(id);
    await load();
  };

  const markAll = async () => {
    await mobileApi.markAllNotificationsRead();
    await load();
  };

  if (loading) {
    return <LoadingState message="Loading notifications..." />;
  }

  return (
    <ScrollView style={COMMON_STYLES.screen} contentContainerStyle={COMMON_STYLES.scrollContent}>
      <View style={styles.topRow}>
        <Text style={COMMON_STYLES.sectionTitle}>Updates</Text>
        {items.length > 0 && (
          <TouchableOpacity onPress={markAll} style={styles.markAllBtn}>
            <CheckCheck size={14} color={COLORS.navy} />
            <Text style={styles.markAllTxt}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      {items.length === 0 ? (
        <EmptyState
          icon={<Bell size={30} color={COLORS.textMuted} />}
          title="No notifications"
          subtitle="Election updates and announcements will appear here."
        />
      ) : (
        items.map((n) => (
          <TouchableOpacity
            key={n._id}
            onPress={() => markRead(n._id)}
            style={[COMMON_STYLES.card, !n.isRead && styles.cardUnread]}
          >
            <View style={styles.row}>
              <Bell size={16} color={n.isRead ? COLORS.textMuted : COLORS.saffron} />
              <Text style={styles.nTitle}>{n.title}</Text>
            </View>
            <Text style={styles.msg}>{n.message}</Text>
            <Text style={styles.time}>{formatDateTime(n.createdAt)}</Text>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  markAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4 },
  markAllTxt: { fontSize: 12, fontWeight: '700', color: COLORS.navy },
  cardUnread: { borderLeftColor: COLORS.saffron, borderLeftWidth: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  msg: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18 },
  time: { fontSize: 11, color: COLORS.textMuted },
});
