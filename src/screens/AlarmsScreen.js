import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, Switch,
  Modal, TextInput, StyleSheet, Alert, ScrollView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getAlarms, saveAlarms } from '../utils/storage';
import {
  scheduleAlarmNotifications,
  cancelAllAlarmNotifications,
  requestNotificationPermissions,
} from '../utils/notifications';

export default function AlarmsScreen() {
  const [alarms,      setAlarms]      = useState([]);
  const [modalVisible, setModal]      = useState(false);
  const [editHour,    setEditHour]    = useState('08');
  const [editMinute,  setEditMinute]  = useState('00');
  const [editLabel,   setEditLabel]   = useState('');
  const [editId,      setEditId]      = useState(null);   // null = new alarm
  const [saving,      setSaving]      = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    setAlarms(await getAlarms());
  }

  async function persist(updated) {
    setAlarms(updated);
    await saveAlarms(updated);
    await scheduleAlarmNotifications(updated);
  }

  function openAddModal() {
    setEditId(null);
    setEditHour('08');
    setEditMinute('00');
    setEditLabel('');
    setModal(true);
  }

  function openEditModal(alarm) {
    setEditId(alarm.id);
    setEditHour(String(alarm.hour).padStart(2, '0'));
    setEditMinute(String(alarm.minute).padStart(2, '0'));
    setEditLabel(alarm.label || '');
    setModal(true);
  }

  async function saveAlarm() {
    const hour   = parseInt(editHour,   10);
    const minute = parseInt(editMinute, 10);

    if (isNaN(hour) || hour < 0 || hour > 23) {
      Alert.alert('Invalid time', 'Hour must be between 0 and 23.'); return;
    }
    if (isNaN(minute) || minute < 0 || minute > 59) {
      Alert.alert('Invalid time', 'Minute must be between 0 and 59.'); return;
    }

    setSaving(true);
    const granted = await requestNotificationPermissions();
    if (!granted) {
      Alert.alert(
        'Permission required',
        'Please allow notifications in Settings so alarms can fire.',
      );
      setSaving(false);
      return;
    }

    let updated;
    if (editId) {
      // Update existing
      updated = alarms.map(a =>
        a.id === editId ? { ...a, hour, minute, label: editLabel.trim() } : a,
      );
    } else {
      // Add new
      const newAlarm = {
        id:      Date.now().toString(),
        hour,
        minute,
        enabled: true,
        label:   editLabel.trim() || defaultLabel(hour),
      };
      updated = [...alarms, newAlarm];
    }

    await persist(updated);
    setSaving(false);
    setModal(false);
  }

  async function toggleAlarm(id, value) {
    const updated = alarms.map(a => a.id === id ? { ...a, enabled: value } : a);
    await persist(updated);
  }

  async function deleteAlarm(id) {
    Alert.alert('Delete alarm', 'Remove this alarm?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          const updated = alarms.filter(a => a.id !== id);
          if (updated.length === 0) await cancelAllAlarmNotifications();
          await persist(updated);
        },
      },
    ]);
  }

  function defaultLabel(hour) {
    if (hour < 12) return 'Morning Reading';
    if (hour < 17) return 'Afternoon Reading';
    return 'Evening Reading';
  }

  function formatTime(hour, minute) {
    const h   = hour % 12 || 12;
    const m   = String(minute).padStart(2, '0');
    const ampm = hour < 12 ? 'AM' : 'PM';
    return `${h}:${m} ${ampm}`;
  }

  return (
    <View style={styles.container}>
      {alarms.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="alarm-outline" size={64} color="#4B3080" />
          <Text style={styles.emptyTitle}>No alarms set</Text>
          <Text style={styles.emptySubtitle}>
            Tap the + button below to add your first Bible reading alarm.
          </Text>
        </View>
      ) : (
        <FlatList
          data={alarms}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 16 }}
          ListHeaderComponent={
            <Text style={styles.sectionHint}>
              Alarms fire daily even when your phone is locked.
            </Text>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <TouchableOpacity style={styles.cardMain} onPress={() => openEditModal(item)} activeOpacity={0.8}>
                <View>
                  <Text style={[styles.timeText, !item.enabled && styles.dimmed]}>
                    {formatTime(item.hour, item.minute)}
                  </Text>
                  <Text style={[styles.labelText, !item.enabled && styles.dimmed]}>
                    {item.label || defaultLabel(item.hour)}
                  </Text>
                </View>
                <View style={styles.cardRight}>
                  <Switch
                    value={item.enabled}
                    onValueChange={v => toggleAlarm(item.id, v)}
                    trackColor={{ false: '#374151', true: '#7C3AED' }}
                    thumbColor={item.enabled ? '#D8B4FE' : '#9CA3AF'}
                  />
                </View>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteAlarm(item.id)}>
                <Ionicons name="trash-outline" size={18} color="#EF4444" />
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={openAddModal}>
        <Ionicons name="add" size={30} color="#fff" />
      </TouchableOpacity>

      {/* Add / Edit Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{editId ? 'Edit Alarm' : 'New Alarm'}</Text>

            {/* Time input */}
            <Text style={styles.inputLabel}>Time</Text>
            <View style={styles.timeRow}>
              <TextInput
                style={styles.timeInput}
                keyboardType="number-pad"
                maxLength={2}
                value={editHour}
                onChangeText={t => setEditHour(t.replace(/[^0-9]/g, ''))}
                placeholder="HH"
                placeholderTextColor="#4B3080"
                selectTextOnFocus
              />
              <Text style={styles.colon}>:</Text>
              <TextInput
                style={styles.timeInput}
                keyboardType="number-pad"
                maxLength={2}
                value={editMinute}
                onChangeText={t => setEditMinute(t.replace(/[^0-9]/g, ''))}
                placeholder="MM"
                placeholderTextColor="#4B3080"
                selectTextOnFocus
              />
              <Text style={styles.ampm}>
                {parseInt(editHour || '0', 10) < 12 ? 'AM' : 'PM'}
              </Text>
            </View>

            {/* Label input */}
            <Text style={styles.inputLabel}>Label (optional)</Text>
            <TextInput
              style={styles.labelInput}
              placeholder="e.g. Morning Reading"
              placeholderTextColor="#4B3080"
              value={editLabel}
              onChangeText={setEditLabel}
              maxLength={40}
            />

            {/* Buttons */}
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModal(false)}
                disabled={saving}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, saving && styles.savingBtn]}
                onPress={saveAlarm}
                disabled={saving}
              >
                <Text style={styles.saveText}>{saving ? 'Saving…' : 'Save Alarm'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0A1E' },

  empty: {
    flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40,
  },
  emptyTitle:    { color: '#D1D5DB', fontSize: 20, fontWeight: '700', marginTop: 16 },
  emptySubtitle: { color: '#6B7280', fontSize: 14, textAlign: 'center', marginTop: 8, lineHeight: 20 },

  sectionHint: { color: '#6B7280', fontSize: 12, marginBottom: 12, textAlign: 'center' },

  card: {
    backgroundColor: '#1A0F2E', borderRadius: 16, marginBottom: 14,
    borderWidth: 1, borderColor: '#2D1B5E', overflow: 'hidden',
  },
  cardMain: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', padding: 18,
  },
  cardRight: { flexDirection: 'row', alignItems: 'center' },
  timeText:  { color: '#F3F4F6', fontSize: 32, fontWeight: '700', letterSpacing: -1 },
  labelText: { color: '#9CA3AF', fontSize: 13, marginTop: 2 },
  dimmed:    { opacity: 0.4 },
  deleteBtn: {
    borderTopWidth: 1, borderTopColor: '#2D1B5E',
    padding: 12, alignItems: 'center',
  },

  fab: {
    position: 'absolute', bottom: 28, right: 24,
    width: 58, height: 58, borderRadius: 29,
    backgroundColor: '#7C3AED', justifyContent: 'center', alignItems: 'center',
    elevation: 8,
    shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 8,
  },

  // Modal
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: {
    backgroundColor: '#1A0F2E', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 28, paddingBottom: 40,
    borderTopWidth: 1, borderColor: '#2D1B5E',
  },
  modalTitle: { color: '#F3F4F6', fontSize: 20, fontWeight: '700', marginBottom: 24, textAlign: 'center' },
  inputLabel: { color: '#9CA3AF', fontSize: 12, fontWeight: '600', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.8 },

  timeRow:   { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  timeInput: {
    backgroundColor: '#0F0A1E', borderRadius: 12, width: 72, height: 60,
    textAlign: 'center', color: '#F3F4F6', fontSize: 28, fontWeight: '700',
    borderWidth: 1, borderColor: '#4B3080',
  },
  colon: { color: '#7C3AED', fontSize: 28, fontWeight: '700', marginHorizontal: 8 },
  ampm:  { color: '#9CA3AF', fontSize: 18, marginLeft: 10 },

  labelInput: {
    backgroundColor: '#0F0A1E', borderRadius: 12, padding: 14,
    color: '#F3F4F6', fontSize: 15, borderWidth: 1, borderColor: '#4B3080', marginBottom: 28,
  },

  modalBtns: { flexDirection: 'row', gap: 12 },
  cancelBtn: {
    flex: 1, padding: 16, borderRadius: 12, backgroundColor: '#0F0A1E',
    alignItems: 'center', borderWidth: 1, borderColor: '#2D1B5E',
  },
  cancelText: { color: '#9CA3AF', fontSize: 15, fontWeight: '600' },
  saveBtn: {
    flex: 2, padding: 16, borderRadius: 12,
    backgroundColor: '#7C3AED', alignItems: 'center',
  },
  savingBtn:  { opacity: 0.6 },
  saveText:   { color: '#fff', fontSize: 15, fontWeight: '700' },
});
