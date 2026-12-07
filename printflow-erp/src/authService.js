import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
} from "firebase/auth";
import {
  doc,
  setDoc,
  updateDoc,
  getDoc,
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { auth, db, firebaseConfig } from "./firebase";

// Cada administrador (cuenta Google/Gmail) es dueño de un "espacio de trabajo".
// Todos los datos viven en workspaces/{ownerUid}/... y los demás usuarios
// pertenecen a ese espacio mediante el campo `ownerUid` de su perfil.
// Hay un solo administrador por espacio: los demás roles los asigna él.
export const ADMIN_ROLE = "admin";
export const TEAM_ROLES = ["preprensa", "taller", "ventas"];
export const ROLES = [ADMIN_ROLE, ...TEAM_ROLES];

export class NoProfileError extends Error {
  constructor() {
    super(
      "Esta cuenta no está registrada. Pide a tu administrador que te cree una cuenta, o crea tu propio espacio como administrador con Google."
    );
    this.code = "app/no-profile";
  }
}

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  // Compatibilidad con perfiles antiguos sin ownerUid
  const ownerUid = data.ownerUid || (data.role === ADMIN_ROLE ? uid : null);
  return { uid, ...data, ownerUid };
}

async function requireProfile(uid) {
  const profile = await getUserProfile(uid);
  if (!profile || !profile.ownerUid) {
    await signOut(auth);
    throw new NoProfileError();
  }
  return profile;
}

export async function loginWithEmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return requireProfile(cred.user.uid);
}

function googleProvider() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

// Entrar con Google a una cuenta que ya existe (admin o integrante con ese Gmail).
export async function loginWithGoogle() {
  const cred = await signInWithPopup(auth, googleProvider());
  return requireProfile(cred.user.uid);
}

// Crea un espacio de trabajo nuevo cuyo único administrador es esta cuenta Gmail.
// Si la cuenta ya existe, simplemente inicia sesión.
export async function registerAdminWithGoogle() {
  const cred = await signInWithPopup(auth, googleProvider());
  const existing = await getUserProfile(cred.user.uid);
  if (existing && existing.ownerUid) return existing;

  const profile = {
    uid: cred.user.uid,
    name: cred.user.displayName || cred.user.email.split("@")[0],
    email: cred.user.email,
    role: ADMIN_ROLE,
    ownerUid: cred.user.uid,
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, "users", cred.user.uid), profile);
  return profile;
}

// Solo el administrador del espacio puede crear integrantes (nunca otro admin).
export async function createTeamMemberAsAdmin({ name, email, password, role, ownerUid }) {
  if (!TEAM_ROLES.includes(role)) {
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
      ownerUid,
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, "users", cred.user.uid), profile);
    await signOut(secondaryAuth);
    return profile;
  } finally {
    await deleteApp(secondaryApp);
  }
}

// Solo usuarios del mismo espacio de trabajo.
export async function fetchWorkspaceUsers(ownerUid) {
  const snap = await getDocs(
    query(collection(db, "users"), where("ownerUid", "==", ownerUid))
  );
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}

export async function updateUserRole(uid, role) {
  if (!TEAM_ROLES.includes(role)) {
    throw new Error("Rol no válido.");
  }
  await updateDoc(doc(db, "users", uid), { role });
}

export async function logoutUser() {
  await signOut(auth);
}
