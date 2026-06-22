import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  ALARMS:   'brp_alarms',
  MEDIA:    'brp_media',
  PROGRESS: 'brp_progress',
};

// ── Alarms ─────────────────────────────────────────────────────────────────

/**
 * Returns the saved alarms array, e.g.:
 * [{ id: '1', hour: 8, minute: 0, enabled: true, label: 'Morning' }]
 */
export async function getAlarms() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.ALARMS);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export async function saveAlarms(alarms) {
  try {
    await AsyncStorage.setItem(KEYS.ALARMS, JSON.stringify(alarms));
  } catch (e) { console.warn('saveAlarms error', e); }
}

// ── Media ───────────────────────────────────────────────────────────────────

/**
 * Returns saved media info:
 * { uri: string, name: string, type: 'audio'|'video', mimeType: string } | null
 */
export async function getMedia() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.MEDIA);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export async function saveMedia(mediaInfo) {
  try {
    await AsyncStorage.setItem(KEYS.MEDIA, JSON.stringify(mediaInfo));
  } catch (e) { console.warn('saveMedia error', e); }
}

export async function clearMedia() {
  try { await AsyncStorage.removeItem(KEYS.MEDIA); }
  catch (e) { console.warn('clearMedia error', e); }
}

// ── Reading Progress ─────────────────────────────────────────────────────────

/**
 * Progress structure: { [dateKey]: { ot: bool[], poetry: bool[], gospels: bool[], epistles: bool[] } }
 */
export async function getProgressForDate(dateKey) {
  try {
    const raw = await AsyncStorage.getItem(`${KEYS.PROGRESS}_${dateKey}`);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export async function saveProgressForDate(dateKey, progress) {
  try {
    await AsyncStorage.setItem(
      `${KEYS.PROGRESS}_${dateKey}`,
      JSON.stringify(progress),
    );
  } catch (e) { console.warn('saveProgress error', e); }
}
