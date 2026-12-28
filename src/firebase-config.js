// ============================================================
//  FIREBASE SOZLAMASI  -  akkaunt (kirish) va dunyo reytingi shu fayl orqali ishlaydi
// ------------------------------------------------------------
//  1) https://console.firebase.google.com  ->  loyiha yarating
//  2) Build -> Realtime Database -> Create Database
//  3) Build -> Authentication -> Sign-in method -> Anonymous, Google, Email/Password -> Enable
//     Settings -> Authorized domains -> behruzjon1554.github.io ni qo'shing
//  4) Project settings -> Your apps -> Web (</>) -> chiqqan qiymatlarni pastga yozing
//  5) Realtime Database -> Rules -> database.rules.json matnini qo'yib, Publish bosing
//  Bu qiymatlar maxfiy emas: himoyani database.rules.json qoidalari beradi.
// ============================================================
export const firebaseConfig = {
  apiKey: 'AIzaSyCjV1VZqvHaX9OuiwVebaMq2uB6yENJlFY',
  authDomain: 'ralli-1bda9.firebaseapp.com',
  databaseURL: 'https://ralli-1bda9-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'ralli-1bda9',
  appId: '1:1072341558891:web:7b987a2a26d57611abb32e',
};
// Profilda ko'rinadigan kirish usullari. Konsolda yoqilganlarinigina qoldiring:
//   'phone' - SMS pullik (Blaze tarifi kerak), 'apple' - Apple Developer a'zoligi kerak ($99/yil)
export const loginWith = ['google', 'email'];
// Onlayn poyga: 'peer' - hozirgidek to'g'ridan-to'g'ri, 'firebase' - Firebase xonalari
export const onlineVia = 'peer';
// Ovozli chat uchun STUN serverlar. Ba'zi mobil tarmoqlarda TURN ham kerak bo'lishi mumkin:
//   { urls: 'turn:server:3478', username: '...', credential: '...' }
export const iceServers = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
export const SEND_HZ = 12;   // pozitsiya soniyasiga necha marta yuboriladi (10-15)
