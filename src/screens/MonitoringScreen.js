import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { listenDetektorHama } from '../config/firebase';
import {
  formatZonaDeteksi,
  kirimDeteksiKeSpreadsheet,
} from '../services/spreadsheetService';

const COLORS = {
  primary: '#059669',
  primarySoft: '#ECFDF5',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  text: '#0F172A',
  muted: '#64748B',
  border: '#E2E8F0',
};

export default function MonitoringScreen() {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState(null);
  const [autoSyncSheet, setAutoSyncSheet] = useState(false);
  const [sending, setSending] = useState(false);
  const prevDetectedRef = useRef(false);

  useEffect(() => {
    const unsub = listenDetektorHama((snapshotVal) => {
      setData(snapshotVal);

      const detectedNow = Boolean(snapshotVal?.hama_terdeteksi);
      if (autoSyncSheet && detectedNow && !prevDetectedRef.current) {
        kirimDeteksiKeSpreadsheet(snapshotVal);
      }
      prevDetectedRef.current = detectedNow;
    });

    return () => unsub();
  }, [autoSyncSheet]);

  const sensor = data?.sensor || {};
  const deteksi = data?.deteksi || {};
  const isDetected = Boolean(data?.hama_terdeteksi);

  const sensorsList = [
    { key: 'u1', label: 'Ultrasonik 1 (U1)', jarak: sensor.u1_cm, aktif: Boolean(deteksi.u1) },
    { key: 'u2', label: 'Ultrasonik 2 (U2)', jarak: sensor.u2_cm, aktif: Boolean(deteksi.u2) },
    { key: 'u3', label: 'Ultrasonik 3 (U3)', jarak: sensor.u3_cm, aktif: Boolean(deteksi.u3) },
  ];

  const handleManualSend = async () => {
    if (!data) {
      Alert.alert('Belum Ada Data', 'Data /detektor_hama belum tersedia di Firebase.');
      return;
    }
    setSending(true);
    const result = await kirimDeteksiKeSpreadsheet(data);
    setSending(false);

    if (result?.result === 'success') {
      Alert.alert('Berhasil', 'Data sensor telah masuk ke Google Spreadsheet.');
    } else {
      Alert.alert('Gagal / Belum Dikonfigurasi', 'Periksa URL Web App Google Apps Script Anda.');
    }
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, 16) + 12 },
      ]}
    >
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 24 }}
      >
        <Text style={styles.title}>Detector Hama</Text>
        <Text style={styles.subtitle}>
          Zona aktif: {formatZonaDeteksi(deteksi)} • Update:{' '}
          {data?.updated_at ? new Date(data.updated_at).toLocaleTimeString('id-ID') : '-'}
        </Text>

        <View
          style={[
            styles.banner,
            {
              backgroundColor: isDetected ? COLORS.dangerSoft : COLORS.primarySoft,
              borderColor: isDetected ? COLORS.danger : COLORS.primary,
            },
          ]}
        >
          <Ionicons
            name={isDetected ? 'warning' : 'checkmark-circle'}
            size={32}
            color={isDetected ? COLORS.danger : COLORS.primary}
          />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text
              style={[
                styles.bannerTitle,
                { color: isDetected ? COLORS.danger : COLORS.primary },
              ]}
            >
              {data?.status || (isDetected ? 'HAMA TERDETEKSI!' : 'Aman')}
            </Text>
            <Text style={styles.bannerDesc}>
              Ambang deteksi ≤ 30 cm • LED Indikator {isDetected ? 'NYALA' : 'MATI'}
            </Text>
          </View>
        </View>

        <View style={styles.grid}>
          {sensorsList.map((s) => (
            <View
              key={s.key}
              style={[
                styles.sensorCard,
                s.aktif && { borderColor: COLORS.danger, backgroundColor: COLORS.dangerSoft },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.sensorLabel}>{s.label}</Text>
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: s.aktif ? COLORS.danger : COLORS.primary },
                  ]}
                />
              </View>
              <Text style={styles.sensorValue}>
                {s.jarak !== undefined && s.jarak !== null ? `${s.jarak} cm` : '-'}
              </Text>
              <Text style={[styles.sensorStatus, { color: s.aktif ? COLORS.danger : COLORS.muted }]}>
                {s.aktif ? 'Hama (< 30 cm)' : 'Normal'}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={styles.cardTitle}>Auto-Kirim ke Spreadsheet</Text>
              <Text style={styles.cardDesc}>
                Otomatis kirim saat status berubah menjadi HAMA TERDETEKSI!
              </Text>
            </View>
            <Switch
              value={autoSyncSheet}
              onValueChange={setAutoSyncSheet}
              trackColor={{ false: '#CBD5E1', true: '#6EE7B7' }}
              thumbColor={autoSyncSheet ? COLORS.primary : '#FFFFFF'}
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.btn, sending && { opacity: 0.7 }]}
          onPress={handleManualSend}
          disabled={sending}
        >
          <Ionicons name="cloud-upload-outline" size={20} color="#FFFFFF" />
          <Text style={styles.btnText}>
            {sending ? 'Mengirim ke Spreadsheet...' : 'Kirim Data Saat Ini ke Spreadsheet'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingHorizontal: 20 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.muted, marginTop: 4, marginBottom: 16 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  bannerTitle: { fontSize: 17, fontWeight: '800' },
  bannerDesc: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sensorCard: {
    width: '48.5%',
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sensorLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  dot: { width: 10, height: 10, borderRadius: 5 },
  sensorValue: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginTop: 10 },
  sensorStatus: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  card: {
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  cardDesc: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  btn: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  btnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});