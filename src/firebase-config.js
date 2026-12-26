// ============================================================
//  FIREBASE SOZLAMASI  -  onlayn rejim shu fayl orqali ishlaydi
// ------------------------------------------------------------
//  1) https://console.firebase.google.com  ->  loyiha yarating
//  2) Build -> Realtime Database -> Create Database
//  3) Build -> Authentication -> Sign-in method -> Anonymous -> Enable
//  4) Project settings -> Your apps -> Web (</>) -> chiqqan qiymatlarni pastga yozing
//  5) Realtime Database -> Rules -> database.rules.json matnini qo'yib, Publish bosing
//  Bu qiymatlar maxfiy emas: himoyani database.rules.json qoidalari beradi.
// ============================================================
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  databaseURL: '',
  projectId: '',
  appId: '',
};
// Ovozli chat uchun STUN serverlar. Ba'zi mobil tarmoqlarda TURN ham kerak bo'lishi mumkin:
//   { urls: 'turn:server:3478', username: '...', credential: '...' }
export const iceServers = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
export const SEND_HZ = 12;   // pozitsiya soniyasiga necha marta yuboriladi (10-15)
