import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio, Video, ResizeMode } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { getMedia, saveMedia, clearMedia } from '../utils/storage';

const MEDIA_DIR = FileSystem.documentDirectory + 'alarm_media/';

export default function MediaScreen({ shouldAutoPlay }) {
  const [media,    setMedia]    = useState(null);
  const [status,   setStatus]   = useState(null);   // expo-av playback status
  const [loading,  setLoading]  = useState(false);
  const [picking,  setPicking]  = useState(false);
  const soundRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    loadMedia();
    return () => { stopMedia(); };
  }, []);

  // Auto-play when opened via notification
  useEffect(() => {
    if (shouldAutoPlay && media) {
      setTimeout(() => playMedia(), 600);
    }
  }, [shouldAutoPlay, media]);

  async function loadMedia() {
    const saved = await getMedia();
    setMedia(saved);
  }

  async function pickFile(type) {
    try {
      setPicking(true);
      const result = await DocumentPicker.getDocumentAsync({
        type: type === 'audio'
          ? ['audio/*']
          : ['video/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) { setPicking(false); return; }

      setLoading(true);
      await stopMedia();

      // Ensure our media directory exists
      const dirInfo = await FileSystem.getInfoAsync(MEDIA_DIR);
      if (!dirInfo.exists) await FileSystem.makeDirectoryAsync(MEDIA_DIR, { intermediates: true });

      const asset    = result.assets[0];
      const ext      = asset.name.split('.').pop();
      const destPath = MEDIA_DIR + `alarm_media.${ext}`;

      // Remove old file if present
      const existing = await FileSystem.getInfoAsync(destPath);
      if (existing.exists) await FileSystem.deleteAsync(destPath);

      await FileSystem.copyAsync({ from: asset.uri, to: destPath });

      const mediaInfo = {
        uri:      destPath,
        name:     asset.name,
        size:     asset.size,
        type,
        mimeType: asset.mimeType,
      };

      await saveMedia(mediaInfo);
      setMedia(mediaInfo);
      setLoading(false);
      setPicking(false);
    } catch (e) {
      console.warn('pickFile error', e);
      Alert.alert('Error', 'Could not load the selected file. Please try again.');
      setLoading(false);
      setPicking(false);
    }
  }

  async function playMedia() {
    if (!media) return;
    if (media.type === 'audio') {
      await playAudio();
    }
    // For video, the Video component handles playback via videoRef
    if (media.type === 'video' && videoRef.current) {
      await videoRef.current.playAsync();
    }
  }

  async function playAudio() {
    try {
      await stopMedia();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
      });
      const { sound } = await Audio.Sound.createAsync(
        { uri: media.uri },
        { shouldPlay: true, isLooping: false },
        onPlaybackStatus,
      );
      soundRef.current = sound;
    } catch (e) {
      console.warn('playAudio error', e);
      Alert.alert('Playback error', 'Could not play the audio file.');
    }
  }

  async function stopMedia() {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }
    if (videoRef.current) {
      await videoRef.current.stopAsync();
    }
    setStatus(null);
  }

  function onPlaybackStatus(s) {
    setStatus(s);
    if (s.didJustFinish) {
      setStatus(null);
    }
  }

  async function removeMedia() {
    Alert.alert('Remove media', 'Remove the alarm media file?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: async () => {
          await stopMedia();
          if (media?.uri) {
            const info = await FileSystem.getInfoAsync(media.uri);
            if (info.exists) await FileSystem.deleteAsync(media.uri);
          }
          await clearMedia();
          setMedia(null);
        },
      },
    ]);
  }

  function formatSize(bytes) {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  const isPlaying = status?.isPlaying;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Alarm Media</Text>
      <Text style={styles.subtitle}>
        This audio or video will play automatically when you open the app from an alarm notification.
      </Text>

      {/* Current media card */}
      {media ? (
        <View style={styles.mediaCard}>
          <View style={styles.mediaIcon}>
            <Ionicons
              name={media.type === 'audio' ? 'musical-notes' : 'videocam'}
              size={32}
              color="#7C3AED"
            />
          </View>
          <View style={styles.mediaInfo}>
            <Text style={styles.mediaName} numberOfLines={2}>{media.name}</Text>
            <Text style={styles.mediaMeta}>
              {media.type === 'audio' ? '🔊 Audio' : '🎬 Video'}
              {media.size ? `  •  ${formatSize(media.size)}` : ''}
            </Text>
          </View>

          {/* Playback controls (audio) */}
          {media.type === 'audio' && (
            <View style={styles.controls}>
              <TouchableOpacity
                style={styles.playBtn}
                onPress={isPlaying ? stopMedia : playMedia}
              >
                <Ionicons
                  name={isPlaying ? 'pause-circle' : 'play-circle'}
                  size={52}
                  color="#7C3AED"
                />
              </TouchableOpacity>
              {isPlaying && (
                <Text style={styles.playingText}>▶ Playing…</Text>
              )}
            </View>
          )}

          {/* Video player */}
          {media.type === 'video' && (
            <View style={styles.videoWrapper}>
              <Video
                ref={videoRef}
                source={{ uri: media.uri }}
                style={styles.video}
                resizeMode={ResizeMode.CONTAIN}
                useNativeControls
                onPlaybackStatusUpdate={onPlaybackStatus}
              />
            </View>
          )}

          <TouchableOpacity style={styles.removeBtn} onPress={removeMedia}>
            <Ionicons name="trash-outline" size={16} color="#EF4444" />
            <Text style={styles.removeText}>Remove media</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <Ionicons name="musical-notes-outline" size={52} color="#4B3080" />
          <Text style={styles.emptyText}>No media selected</Text>
          <Text style={styles.emptyHint}>
            Pick an audio or video file from your phone. It will play when you open the app from an alarm.
          </Text>
        </View>
      )}

      {/* Pick buttons */}
      <View style={styles.pickRow}>
        <TouchableOpacity
          style={[styles.pickBtn, (picking || loading) && styles.pickBtnDisabled]}
          onPress={() => pickFile('audio')}
          disabled={picking || loading}
        >
          {picking || loading
            ? <ActivityIndicator color="#fff" size="small" />
            : <Ionicons name="musical-notes-outline" size={20} color="#fff" />
          }
          <Text style={styles.pickText}>Pick Audio</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.pickBtn, styles.pickBtnVideo, (picking || loading) && styles.pickBtnDisabled]}
          onPress={() => pickFile('video')}
          disabled={picking || loading}
        >
          {picking || loading
            ? <ActivityIndicator color="#fff" size="small" />
            : <Ionicons name="videocam-outline" size={20} color="#fff" />
          }
          <Text style={styles.pickText}>Pick Video</Text>
        </TouchableOpacity>
      </View>

      {/* Instructions */}
      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>💡 How it works</Text>
        <Text style={styles.infoText}>
          1. Set your alarm times in the Alarms tab.{'\n'}
          2. Pick an audio or video file here.{'\n'}
          3. When the alarm fires, a notification appears with today's chapters.{'\n'}
          4. Tap the notification → the app opens and your media plays automatically.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0A1E' },
  content:   { padding: 20, paddingBottom: 40 },

  title:    { color: '#F3F4F6', fontSize: 26, fontWeight: '700', marginBottom: 6 },
  subtitle: { color: '#9CA3AF', fontSize: 14, lineHeight: 20, marginBottom: 24 },

  mediaCard: {
    backgroundColor: '#1A0F2E', borderRadius: 16, padding: 18, marginBottom: 20,
    borderWidth: 1, borderColor: '#2D1B5E',
  },
  mediaIcon: {
    width: 56, height: 56, borderRadius: 14, backgroundColor: '#0F0A1E',
    justifyContent: 'center', alignItems: 'center', marginBottom: 14,
    borderWidth: 1, borderColor: '#4B3080',
  },
  mediaInfo: { marginBottom: 14 },
  mediaName: { color: '#F3F4F6', fontSize: 15, fontWeight: '600', lineHeight: 20 },
  mediaMeta: { color: '#9CA3AF', fontSize: 13, marginTop: 4 },

  controls:    { alignItems: 'center', marginBottom: 14 },
  playBtn:     {},
  playingText: { color: '#7C3AED', fontSize: 13, marginTop: 6 },

  videoWrapper: { borderRadius: 12, overflow: 'hidden', marginBottom: 14, backgroundColor: '#000' },
  video:        { width: '100%', height: 200 },

  removeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingTop: 12, borderTopWidth: 1, borderTopColor: '#2D1B5E', gap: 6,
  },
  removeText: { color: '#EF4444', fontSize: 14 },

  emptyCard: {
    backgroundColor: '#1A0F2E', borderRadius: 16, padding: 32, marginBottom: 20,
    borderWidth: 1, borderColor: '#2D1B5E', alignItems: 'center',
  },
  emptyText: { color: '#6B7280', fontSize: 16, fontWeight: '600', marginTop: 12 },
  emptyHint: { color: '#4B3080', fontSize: 13, textAlign: 'center', marginTop: 8, lineHeight: 18 },

  pickRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  pickBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#7C3AED', borderRadius: 12, padding: 16, gap: 8,
  },
  pickBtnVideo:    { backgroundColor: '#1D4ED8' },
  pickBtnDisabled: { opacity: 0.5 },
  pickText:        { color: '#fff', fontSize: 15, fontWeight: '600' },

  infoBox: {
    backgroundColor: '#1A0F2E', borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: '#2D1B5E',
  },
  infoTitle: { color: '#D1D5DB', fontSize: 14, fontWeight: '700', marginBottom: 8 },
  infoText:  { color: '#9CA3AF', fontSize: 13, lineHeight: 22 },
});
