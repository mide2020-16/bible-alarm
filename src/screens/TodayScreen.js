import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getReadingForDate } from '../data/readingPlan';
import { getProgressForDate, saveProgressForDate } from '../utils/storage';

const TRACKS = [
  { key: 'ot',       label: 'OT History & Prophets', emoji: '📜', color: '#F59E0B' },
  { key: 'poetry',   label: 'Poetry & Wisdom',        emoji: '🎵', color: '#10B981' },
  { key: 'gospels',  label: 'The Gospels',             emoji: '✝️',  color: '#3B82F6' },
  { key: 'epistles', label: 'Acts, Epistles & Rev.',  emoji: '✉️',  color: '#EC4899' },
];

export default function TodayScreen() {
  const [reading,  setReading]  = useState(null);
  const [progress, setProgress] = useState({});
  const [loading,  setLoading]  = useState(true);

  const today    = new Date();
  const dateKey  = toDateKey(today);
  const dayLabel = today.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  function toDateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  const load = useCallback(async () => {
    setLoading(true);
    const r = getReadingForDate(today);
    setReading(r);
    if (r) {
      const saved = await getProgressForDate(dateKey);
      if (saved) {
        setProgress(saved);
      } else {
        // Initialise empty progress
        const init = {};
        TRACKS.forEach(t => { init[t.key] = (r[t.key] || []).map(() => false); });
        setProgress(init);
      }
    }
    setLoading(false);
  }, [dateKey]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function toggleChapter(trackKey, index) {
    const updated = {
      ...progress,
      [trackKey]: progress[trackKey].map((v, i) => i === index ? !v : v),
    };
    setProgress(updated);
    await saveProgressForDate(dateKey, updated);
  }

  // Overall completion %
  function completionPct() {
    if (!reading) return 0;
    let total = 0, done = 0;
    TRACKS.forEach(t => {
      const chapters = reading[t.key] || [];
      total += chapters.length;
      done  += (progress[t.key] || []).filter(Boolean).length;
    });
    return total === 0 ? 0 : Math.round((done / total) * 100);
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  const pct = completionPct();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor="#7C3AED" />}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.dayLabel}>{dayLabel}</Text>
        <Text style={styles.title}>Today's Reading</Text>

        {/* Progress bar */}
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${pct}%` }]} />
        </View>
        <Text style={styles.progressText}>{pct}% completed today</Text>
      </View>

      {/* Tracks */}
      {reading ? (
        TRACKS.map(track => {
          const chapters = reading[track.key] || [];
          if (chapters.length === 0) return null;
          return (
            <View key={track.key} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.trackEmoji}>{track.emoji}</Text>
                <Text style={[styles.trackLabel, { color: track.color }]}>{track.label}</Text>
              </View>
              {chapters.map((chapter, idx) => {
                const done = progress[track.key]?.[idx] || false;
                return (
                  <TouchableOpacity
                    key={idx}
                    style={styles.chapterRow}
                    onPress={() => toggleChapter(track.key, idx)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.checkbox, done && styles.checkboxDone, { borderColor: track.color }]}>
                      {done && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                    <Text style={[styles.chapterText, done && styles.chapterDone]}>
                      {chapter}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          );
        })
      ) : (
        <View style={styles.card}>
          <Text style={styles.noReadingText}>
            🎉 No reading assigned for today. You're all caught up!
          </Text>
        </View>
      )}

      {/* Completion banner */}
      {pct === 100 && (
        <View style={styles.doneBanner}>
          <Text style={styles.doneText}>🙌 All done for today! Great work.</Text>
        </View>
      )}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0A1E' },
  content:   { padding: 16 },
  center:    { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0F0A1E' },

  header: { marginBottom: 20 },
  dayLabel:  { color: '#9CA3AF', fontSize: 13, marginBottom: 4 },
  title:     { color: '#F3F4F6', fontSize: 26, fontWeight: '700', marginBottom: 14 },

  progressBar: {
    height: 8, backgroundColor: '#1F1135', borderRadius: 4, overflow: 'hidden', marginBottom: 6,
  },
  progressFill:  { height: '100%', backgroundColor: '#7C3AED', borderRadius: 4 },
  progressText:  { color: '#9CA3AF', fontSize: 12 },

  card: {
    backgroundColor: '#1A0F2E', borderRadius: 16, padding: 16, marginBottom: 14,
    borderWidth: 1, borderColor: '#2D1B5E',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  trackEmoji:  { fontSize: 18, marginRight: 8 },
  trackLabel:  { fontSize: 14, fontWeight: '600', flexShrink: 1 },

  chapterRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderTopWidth: 1, borderTopColor: '#2D1B5E',
  },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 2,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  checkboxDone:  { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  checkmark:     { color: '#fff', fontSize: 13, fontWeight: '700' },
  chapterText:   { color: '#E5E7EB', fontSize: 15, flex: 1 },
  chapterDone:   { color: '#6B7280', textDecorationLine: 'line-through' },

  noReadingText: { color: '#9CA3AF', fontSize: 15, textAlign: 'center', paddingVertical: 8 },

  doneBanner: {
    backgroundColor: '#14532D', borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 16,
  },
  doneText: { color: '#86EFAC', fontSize: 16, fontWeight: '600' },
});
