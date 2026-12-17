// Firebase and connection settings for Arena.
// The Firebase web config below is public (it is the same client config used by the other GlimmerFall sites).
// Arena uses Firestore only for room state and for the two connection messages (offer and answer).
// The live match runs on a direct WebRTC link between the two browsers.
// No Firebase SDK is loaded; all calls use the Firestore REST API.

export const ARENA_FIREBASE = {
  projectId: 'glimmerfall-shared',
  apiKey: 'AIzaSyAQRVknWk24uptdf2aZb-U5M7O-C3H1Thw',
  authDomain: 'glimmerfall-shared.firebaseapp.com',
  appId: '1:154285910211:web:a4f90012b5596e138ada76'
};

export const ARENA_COLLECTION = 'rumble_arena_rooms';

// Free public STUN servers help two devices find each other. There is no TURN server.
// If a direct WebRTC link cannot be made, Arena falls back to the Firestore room relay.
export const ARENA_ICE = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }
];

// Room and lobby polling periods (milliseconds). Lobby polling is light: one small read per room per poll.
export const ARENA_POLL_MS = 650;
export const ARENA_SIGNAL_POLL_MS = 350;
export const ARENA_CONNECT_TIMEOUT_MS = 9000;
export const ARENA_HEARTBEAT_MS = 2000;
export const ARENA_PEER_TIMEOUT_MS = 12000;

// Relay fallback: small batches of inputs pass through the room document in Firestore.
// More input delay hides Firestore round-trip time. Reads and writes are batched to stay light.
export const ARENA_RELAY_POLL_MS = 140;
export const ARENA_RELAY_FLUSH_MS = 100;
export const ARENA_RELAY_INPUT_DELAY = 42; // ticks (about 700 ms)
export const ARENA_RELAY_LOG_SIZE = 240;

// Local test mode: add ?arenaLocal=1 when running `npm run dev`.
// The local server then answers the same Firestore REST calls from memory (see server.mjs).
// Static hosting (Firebase Hosting) has no mock path, so production always uses Firestore.
export function isLocalArena() {
  try {
    return new URLSearchParams(window.location.search).get('arenaLocal') === '1';
  } catch (err) {
    return false;
  }
}

export function firestoreDocsBase() {
  if (isLocalArena()) return `${window.location.origin}/mock-firestore/v1/projects/${ARENA_FIREBASE.projectId}/databases/(default)/documents`;
  return `https://firestore.googleapis.com/v1/projects/${ARENA_FIREBASE.projectId}/databases/(default)/documents`;
}
