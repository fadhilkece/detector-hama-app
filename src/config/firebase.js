import { getApps, initializeApp } from 'firebase/app';
import { getDatabase, onValue, ref } from 'firebase/database';

const firebaseConfig = {
  apiKey: 'AIzaSyClkIIMJZEyK6kl_H5JtpSsYY7gpwTHbXc',
  authDomain: 'pengusir-hama-60357.firebaseapp.com',
  databaseURL: 'https://pengusir-hama-60357-default-rtdb.firebaseio.com/',
  projectId: 'pengusir-hama-60357',
  storageBucket: 'pengusir-hama-60357.appspot.com',
  messagingSenderId: '580561907439',
  appId: '1:580561907439:android:2327de4874151137acb51a',
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getDatabase(app);

export function listenDetektorHama(callback, onError) {
  const detektorRef = ref(db, '/detektor_hama');
  return onValue(
    detektorRef,
    (snapshot) => {
      callback(snapshot.val() || null);
    },
    (err) => {
      console.error('Error baca /detektor_hama:', err);
      if (onError) onError(err);
    }
  );
}

export function listenRiwayatHama(callback, onError) {
  const riwayatRef = ref(db, '/riwayat_hama');
  return onValue(
    riwayatRef,
    (snapshot) => {
      const raw = snapshot.val();
      if (!raw) {
        callback([]);
        return;
      }
      const list = Object.keys(raw)
        .map((key) => ({
          id: key,
          ...raw[key],
        }))
        .sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
      callback(list);
    },
    (err) => {
      console.error('Error baca /riwayat_hama:', err);
      if (onError) onError(err);
    }
  );
}