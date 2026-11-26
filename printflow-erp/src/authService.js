import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  doc,
  setDoc,
  updateDoc,
  getDoc,
  collection,
  getDocs,
} from "firebase/firestore";
import { auth, db, firebaseConfig } from "./firebase";

export const ROLES = ["admin", "preprensa", "taller", "ventas"];

export async function getUserProfile(uid, fallbackEmail = "") {
  const userRef = doc(db, "users", uid);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    const fallbackProfile = {
      uid,
      email: fallbackEmail,
      name: fallbackEmail ? fallbackEmail.split("@")[0] : "Usuario",
      role: "ventas",
      createdAt: new Date().toISOString(),
    };
    await setDoc(userRef, fallbackProfile);
    return fallbackProfile;
  }

  return { uid, ...snap.data() };
}

export async function loginWithEmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return await getUserProfile(cred.user.uid, cred.user.email);
}

export async function registerAdminAccount({ name, email, password }) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const profile = {
    uid: cred.user.uid,
    name: name.trim(),
    email: email.trim(),
    role: "admin",
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, "users", cred.user.uid), profile);
  return profile;
}

export async function createTeamMemberAsAdmin({ name, email, password, role }) {
  if (!ROLES.includes(role)) {
    throw new Error("Rol no válido.");
  }

  const secondaryApp = initializeApp(firebaseConfig, `Secondary-${Date.now()}`);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      email.trim(),
      password
    );
    const profile = {
      uid: cred.user.uid,
      name: name.trim(),
      email: email.trim(),
      role,
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, "users", cred.user.uid), profile);
    await signOut(secondaryAuth);
    return profile;
  } finally {
    await deleteApp(secondaryApp);
  }
}

export async function fetchAllUsers() {
  const snap = await getDocs(collection(db, "users"));
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}

export async function updateUserRole(uid, role) {
  if (!ROLES.includes(role)) {
    throw new Error("Rol no válido.");
  }
  await updateDoc(doc(db, "users", uid), { role });
}

export async function logoutUser() {
  await signOut(auth);
}