import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { listenDetektorHama, listenRiwayatHama } from '../config/firebase';
import {
  formatZonaDeteksi,
  isSpreadsheetUrlValid,
  kirimDeteksiKeSpreadsheet,
} from '../services/spreadsheetService';

const COLORS = {
  primary: '#059669',
  primarySoft: '#ECFDF5',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  text: '#0F172A',
  muted: '#64748B',
  subtle: '#94A3B8',
  border: '#E2E8F0',
  chipBg: '#F1F5F9',
};

export default function RiwayatScreen() {
  const insets = useSafeAreaInsets();
  const [logs, setLogs] = useState([]);
  const [latest, setLatest] = useState(null);
  const [fbError, setFbError] = useState(null);
  const [sendingId, setSendingId] = useState(null);

  const sheetReady = isSpreadsheetUrlValid();

  useEffect(() => {
    const unsubRiwayat = listenRiwayatHama(
      (data) => {
        setLogs(data);
        setFbError(null);
      },
      (err) => setFbError(err.message || 'Gagal terhubung ke Firebase.')
    );

    const unsubLatest = listenDetektorHama(
      (val) => {
        setLatest(val);
        setFbError(null);
      },
      (err) => setFbError(err.message || 'Gagal membaca /detektor_hama.')
    );

    return () => {
      unsubRiwayat();
      unsubLatest();
    };
  }, []);

  const handleKirimBaris = async (item, keyId) => {
    setSendingId(keyId);
    const res = await kirimDeteksiKeSpreadsheet(item);
    setSendingId(null);

    if (res?.result === 'success') {
      Alert.alert('Berhasil', 'Data berhasil dikirim ke Google Spreadsheet.');
    } else {
      Alert.alert(
        'Gagal Mengirim',
        res?.message || 'Periksa URL Google Apps Script Anda.'
      );
    }
  };

  const renderSensorPill = (label, value, active) => (
    <View style={[styles.sensorPill, active && styles.sensorPillDanger]}>
      <Text style={[styles.sensorPillLabel, active && { color: COLORS.danger }]}>
        {label}
      </Text>
      <Text style={[styles.sensorPillValue, active && { color: COLORS.danger }]}>
        {value ?? '-'} <Text style={styles.sensorPillUnit}>cm</Text>
      </Text>
    </View>
  );

  const renderCard = (item, keyId, isLatest = false) => {
    const s = item.sensor || {};
    const d = item.deteksi || {};
    const isDanger = Boolean(item.hama_terdeteksi);
    const zona = formatZonaDeteksi(d);
    const waktu = item.updated_at
      ? new Date(item.updated_at).toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      : '-';
    const isBusy = sendingId === keyId;

    return (
      <View
        style={[
          styles.card,
          isLatest && styles.cardLatest,
          isDanger && styles.cardDangerBorder,
        ]}
      >
        {/* Header Kartu */}
        <View style={styles.cardHeader}>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: isDanger ? COLORS.dangerSoft : COLORS.primarySoft },
              ]}
            >
              <Ionicons
                name={isDanger ? 'warning' : 'shield-checkmark'}
                size={18}
                color={isDanger ? COLORS.danger : COLORS.primary}
              />
            </View>
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.cardTitle}>
                {item.status || (isDanger ? 'HAMA TERDETEKSI!' : 'Aman')}
              </Text>
              <Text style={styles.cardTime}>
                {waktu} • Zona: {zona}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.syncBtn, isBusy && { opacity: 0.7 }]}
            onPress={() => handleKirimBaris(item, keyId)}
            disabled={isBusy}
          >
            {isBusy ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <>
                <Ionicons name="cloud-upload-outline" size={16} color={COLORS.primary} />
                <Text style={styles.syncText}>Sheet</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Grid 3 Sensor Ultrasonik */}
        <View style={styles.sensorRow}>
          {renderSensorPill('U1', s.u1_cm, Boolean(d.u1))}
          {renderSensorPill('U2', s.u2_cm, Boolean(d.u2))}
          {renderSensorPill('U3', s.u3_cm, Boolean(d.u3))}
        </View>
      </View>
    );
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, 16) + 12 },
      ]}
    >
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Riwayat Kejadian</Text>
        <Text style={styles.subtitle}>
          Pantau data terkini & log deteksi sensor ultrasonik
        </Text>

        {/* Status Chips */}
        <View style={styles.chipRow}>
          <View
            style={[
              styles.statusChip,
              { backgroundColor: fbError ? COLORS.dangerSoft : COLORS.primarySoft },
            ]}
          >
            <View
              style={[
                styles.dot,
                { backgroundColor: fbError ? COLORS.danger : COLORS.primary },
              ]}
            />
            <Text
              style={[
                styles.chipText,
                { color: fbError ? COLORS.danger : COLORS.primary },
              ]}
            >
              Firebase: {fbError ? 'Terputus' : 'Terhubung'}
            </Text>
          </View>

          <View
            style={[
              styles.statusChip,
              { backgroundColor: sheetReady ? COLORS.primarySoft : COLORS.warningSoft },
            ]}
          >
            <View
              style={[
                styles.dot,
                { backgroundColor: sheetReady ? COLORS.primary : COLORS.warning },
              ]}
            />
            <Text
              style={[
                styles.chipText,
                { color: sheetReady ? COLORS.primary : COLORS.warning },
              ]}
            >
              Sheet: {sheetReady ? 'Siap' : 'Belum Diatur'}
            </Text>
          </View>
        </View>
      </View>

      {fbError && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
          <Text style={styles.errorText}>{fbError}</Text>
        </View>
      )}

      <FlatList
        data={logs}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 16) + 24,
        }}
        ListHeaderComponent={
          <View>
            {latest && (
              <View style={{ marginBottom: 18 }}>
                <Text style={styles.sectionLabel}>DATA TERKINI • /detektor_hama</Text>
                {renderCard(latest, 'latest', true)}
              </View>
            )}
            <Text style={styles.sectionLabel}>
              LOG RIWAYAT • /riwayat_hama ({logs.length})
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="document-text-outline" size={32} color={COLORS.subtle} />
            </View>
            <Text style={styles.emptyTitle}>Belum Ada Log Riwayat</Text>
            <Text style={styles.emptyDesc}>
              Data tidak ditemukan di /riwayat_hama Firebase.{'\n'}
              Normal apabila riwayat dialihkan khusus ke Google Spreadsheet.
            </Text>
          </View>
        }
        renderItem={({ item }) => renderCard(item, item.id)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 20,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 4,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.muted,
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.danger,
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    gap: 8,
  },
  errorText: {
    flex: 1,
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  cardLatest: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  cardDangerBorder: {
    borderColor: COLORS.danger,
    borderWidth: 1.5,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  cardTime: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 5,
    minWidth: 74,
  },
  syncText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  sensorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  sensorPill: {
    flex: 1,
    backgroundColor: COLORS.chipBg,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  sensorPillDanger: {
    backgroundColor: COLORS.dangerSoft,
  },
  sensorPillLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.muted,
  },
  sensorPillValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  sensorPillUnit: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.muted,
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 4,
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.chipBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: 12,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 18,
  },
});