import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithPopup, signOut, GoogleAuthProvider, OAuthProvider
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  getFirestore, collection, query, where, limit, orderBy, getDocs, doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const C = window.CalcalouSpecialists;

// Public web config of the Calcalou Firebase project (same as the app's web build).
const app = initializeApp({
  apiKey: 'AIzaSyCWpK10edCiw7_KhWZ5k8Wocg36MLxCW5o',
  appId: '1:897669933887:web:calorietracker86018a',
  messagingSenderId: '897669933887',
  projectId: 'calorie-tracker-96de2',
  authDomain: 'calorie-tracker-96de2.firebaseapp.com'
});
const auth = getAuth(app);
const db = getFirestore(app);
const MAX_RESULTS = 500;

function toMillis(t) {
  return t && typeof t.toMillis === 'function' ? t.toMillis() : 0;
}

function fromDoc(snap) {
  const d = snap.data();
  return { ...d, id: snap.id, joinedAt: toMillis(d.joinedAt) };
}

/** The query must carry the same status and hidden filters as the read rule, or Firestore refuses it. */
export async function loadPublicSpecialists(category) {
  const filters = [where('status', 'in', C.PUBLIC_STATUSES), where('hidden', '==', false)];
  if (category) filters.push(where('category', '==', category));
  const snap = await getDocs(query(collection(db, 'specialists'), ...filters, limit(MAX_RESULTS)));
  return snap.docs.map(fromDoc);
}

export function watchUser(callback) {
  return onAuthStateChanged(auth, callback);
}

export function signIn(providerName) {
  const provider = providerName === 'apple' ? new OAuthProvider('apple.com') : new GoogleAuthProvider();
  if (providerName === 'apple') provider.addScope('email');
  return signInWithPopup(auth, provider);
}

export function signOutUser() {
  return signOut(auth);
}

/** The owner's card and private half merged, or null when the account has no profile yet. */
export async function loadOwnProfile(uid) {
  const [card, priv] = await Promise.all([getDoc(doc(db, 'specialists', uid)), getDoc(doc(db, 'specialistPrivate', uid))]);
  if (!card.exists()) return null;
  return { ...fromDoc(card), ...(priv.exists() ? priv.data() : {}) };
}

export async function saveOwnProfile(uid, draft, existing) {
  const { card, priv } = C.splitProfile(draft);
  const batch = writeBatch(db);
  const cardRef = doc(db, 'specialists', uid);
  const privRef = doc(db, 'specialistPrivate', uid);
  if (existing) {
    const badge = C.dropsBadge(existing, draft) ? { checked: false } : {};
    batch.update(cardRef, { ...card, ...badge, updatedAt: serverTimestamp() });
  } else {
    batch.set(cardRef, { ...card, hidden: false, status: 'pending', joinedAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }
  batch.set(privRef, { ...priv, updatedAt: serverTimestamp() }, { merge: true });
  return batch.commit();
}

export function setOwnHidden(uid, hidden) {
  return updateDoc(doc(db, 'specialists', uid), { hidden, updatedAt: serverTimestamp() });
}

/** Visible reviews of a listing, newest first (the query carries the read rule's hidden filter). */
export async function loadReviews(sid, max = 20) {
  const q = query(collection(db, 'specialists', sid, 'reviews'), where('hidden', '==', false), orderBy('createdAt', 'desc'), limit(max));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...d.data(), id: d.id, createdAt: toMillis(d.data().createdAt) }));
}

export async function loadOwnReview(sid, uid) {
  const snap = await getDoc(doc(db, 'specialists', sid, 'reviews', uid));
  return snap.exists() ? snap.data() : null;
}

/** One review per user per listing, keyed by the author's uid; the rules enforce the rest. */
export function saveReview(sid, uid, { rating, text }, existing) {
  const ref = doc(db, 'specialists', sid, 'reviews', uid);
  const body = { rating, text: text || null, updatedAt: serverTimestamp() };
  if (existing) return updateDoc(ref, body);
  return setDoc(ref, { ...body, authorUid: uid, hidden: false, createdAt: serverTimestamp() });
}

export function deleteOwnReview(sid, uid) {
  return deleteDoc(doc(db, 'specialists', sid, 'reviews', uid));
}
