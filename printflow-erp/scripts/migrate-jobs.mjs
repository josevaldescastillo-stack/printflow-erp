// Migra los datos antiguos (colecciones raíz `jobs` y `counters`) al espacio de
// trabajo de un administrador: workspaces/{ADMIN_UID}/jobs y /counters.
//
// Uso (una sola vez, en tu computador):
//   1. Firebase Console > Configuración del proyecto > Cuentas de servicio >
//      "Generar nueva clave privada" y guarda el JSON (NO lo subas a GitHub).
//   2. npm i --no-save firebase-admin
//   3. GOOGLE_APPLICATION_CREDENTIALS=./clave.json node scripts/migrate-jobs.mjs <ADMIN_UID>
//      (el UID está en Authentication > Usuarios, tras crear tu espacio con Google)
//
// No borra nada de las colecciones antiguas; solo copia.
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const adminUid = process.argv[2];
if (!adminUid) {
  console.error("Falta el UID del administrador.");
  process.exit(1);
}

initializeApp({ credential: applicationDefault() });
const db = getFirestore();

for (const name of ["jobs", "counters"]) {
  const snap = await db.collection(name).get();
  let n = 0;
  for (const d of snap.docs) {
    await db.doc(`workspaces/${adminUid}/${name}/${d.id}`).set(d.data(), { merge: true });
    n++;
  }
  console.log(`${name}: ${n} documentos copiados`);
}

// Los usuarios antiguos pasan a pertenecer a este espacio
const users = await db.collection("users").get();
for (const u of users.docs) {
  if (!u.data().ownerUid) {
    await u.ref.update({ ownerUid: adminUid });
    console.log(`usuario ${u.data().email} asociado al espacio`);
  }
}
