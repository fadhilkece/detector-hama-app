const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzYvypsM-tPhMbBwO7mUmvlKRsHSW9-sR2V78IM2YZgFMgS_8gzjWTxSuz2AwgNPaOo8g/exec';

export function isSpreadsheetUrlValid() {
  return (
    typeof APPS_SCRIPT_URL === 'string' &&
    APPS_SCRIPT_URL.startsWith('https://script.google.com/')
  );
}

export function formatZonaDeteksi(deteksi = {}) {
  const aktif = [];
  if (deteksi.u1) aktif.push('U1');
  if (deteksi.u2) aktif.push('U2');
  if (deteksi.u3) aktif.push('U3');
  return aktif.length ? aktif.join(', ') : '-';
}

export async function kirimDeteksiKeSpreadsheet(item) {
  if (!item) return { result: 'error', message: 'Data kosong.' };
  if (!isSpreadsheetUrlValid()) {
    return { result: 'error', message: 'URL Google Apps Script belum diisi.' };
  }

  const sensor = item.sensor || {};
  const deteksi = item.deteksi || {};
  const waktuLabel = item.updated_at
    ? new Date(item.updated_at).toLocaleString('id-ID')
    : new Date().toLocaleString('id-ID');

  const payload = {
    waktu: waktuLabel,
    status: item.status || (item.hama_terdeteksi ? 'HAMA TERDETEKSI!' : 'Aman'),
    hama_terdeteksi: Boolean(item.hama_terdeteksi),
    u1_cm: sensor.u1_cm ?? null,
    u2_cm: sensor.u2_cm ?? null,
    u3_cm: sensor.u3_cm ?? null,
    zona_deteksi: formatZonaDeteksi(deteksi),
  };

  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { result: res.ok ? 'success' : 'error' };
    }
  } catch (err) {
    return { result: 'error', message: err.message };
  }
}

export async function ambilRiwayatDariSpreadsheet() {
  if (!isSpreadsheetUrlValid()) return [];
  try {
    const res = await fetch(APPS_SCRIPT_URL);
    const json = await res.json();
    return Array.isArray(json?.logs) ? json.logs : [];
  } catch (err) {
    console.error('Gagal memuat riwayat Spreadsheet:', err);
    return [];
  }
}