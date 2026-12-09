import React, { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  onSnapshot,
  query,
  orderBy,
  setDoc,
  updateDoc,
  runTransaction,
} from "firebase/firestore";
import {
  Users,
  LogOut,
  Plus,
  ClipboardList,
  ArrowRight,
  Search,
  FilePlus2,
  Download,
  Pencil,
  Printer,
  Scissors,
  Wrench,
  Truck,
  Send,
  Receipt,
  ChevronRight,
  X,
  Calendar,
  User,
} from "lucide-react";
import { auth, db, firebaseReady, missingVars } from "./firebase";
import { getUserProfile, logoutUser } from "./authService";
import AuthScreen from "./components/AuthScreen";
import RoleManagerModal from "./components/RoleManagerModal";

const STAGES = [
  {
    id: "cotizacion",
    label: "Cotización",
    summaryLabel: "COTIZACIONES",
    isProduction: false,
    accentHex: "#00AEEF",
    badgeBg: "bg-[#00AEEF]",
    textColor: "text-[#0095D9]",
    borderSoft: "border-[#00AEEF]/35",
    bgSoft: "bg-[#00AEEF]/8",
    btnBg: "bg-[#00AEEF] hover:bg-[#0095D9] text-white",
    icon: FilePlus2,
  },
  {
    id: "ingreso",
    label: "Ingreso",
    summaryLabel: "INGRESOS",
    isProduction: true,
    accentHex: "#EC008C",
    badgeBg: "bg-[#EC008C]",
    textColor: "text-[#D4007A]",
    borderSoft: "border-[#EC008C]/35",
    bgSoft: "bg-[#EC008C]/8",
    btnBg: "bg-[#EC008C] hover:bg-[#D4007A] text-white",
    icon: Download,
  },
  {
    id: "diseno",
    label: "Diseño",
    summaryLabel: "EN DISEÑO",
    isProduction: true,
    accentHex: "#F7B500",
    badgeBg: "bg-[#F7B500]",
    textColor: "text-[#C98A00]",
    borderSoft: "border-[#F7B500]/40",
    bgSoft: "bg-[#F7B500]/10",
    btnBg: "bg-[#F7B500] hover:bg-[#E0A400] text-slate-900",
    icon: Pencil,
  },
  {
    id: "impresion",
    label: "Impresión",
    summaryLabel: "EN IMPRESIÓN",
    isProduction: true,
    accentHex: "#00AEEF",
    badgeBg: "bg-[#00AEEF]",
    textColor: "text-[#0095D9]",
    borderSoft: "border-[#00AEEF]/35",
    bgSoft: "bg-[#00AEEF]/8",
    btnBg: "bg-[#00AEEF] hover:bg-[#0095D9] text-white",
    icon: Printer,
  },
  {
    id: "terminacion",
    label: "Terminación",
    summaryLabel: "EN TERMINACIÓN",
    isProduction: true,
    accentHex: "#EC008C",
    badgeBg: "bg-[#EC008C]",
    textColor: "text-[#D4007A]",
    borderSoft: "border-[#EC008C]/35",
    bgSoft: "bg-[#EC008C]/8",
    btnBg: "bg-[#EC008C] hover:bg-[#D4007A] text-white",
    icon: Scissors,
  },
  {
    id: "instalacion",
    label: "Instalación",
    summaryLabel: "EN INSTALACIÓN",
    isProduction: true,
    accentHex: "#F7B500",
    badgeBg: "bg-[#F7B500]",
    textColor: "text-[#C98A00]",
    borderSoft: "border-[#F7B500]/40",
    bgSoft: "bg-[#F7B500]/10",
    btnBg: "bg-[#F7B500] hover:bg-[#E0A400] text-slate-900",
    icon: Wrench,
  },
  {
    id: "entrega",
    label: "Entrega",
    summaryLabel: "EN ENTREGA",
    isProduction: true,
    accentHex: "#1E293B",
    badgeBg: "bg-slate-800",
    textColor: "text-slate-800",
    borderSoft: "border-slate-300",
    bgSoft: "bg-slate-100",
    btnBg: "bg-slate-800 hover:bg-slate-900 text-white",
    icon: Truck,
  },
  {
    id: "envio",
    label: "Envío",
    summaryLabel: "EN ENVÍO",
    isProduction: true,
    accentHex: "#00AEEF",
    badgeBg: "bg-[#00AEEF]",
    textColor: "text-[#0095D9]",
    borderSoft: "border-[#00AEEF]/35",
    bgSoft: "bg-[#00AEEF]/8",
    btnBg: "bg-[#00AEEF] hover:bg-[#0095D9] text-white",
    icon: Send,
  },
  {
    id: "facturacion",
    label: "Facturación",
    summaryLabel: "FACTURACIÓN",
    isProduction: true,
    accentHex: "#1E293B",
    badgeBg: "bg-slate-800",
    textColor: "text-slate-800",
    borderSoft: "border-slate-300",
    bgSoft: "bg-slate-100",
    btnBg: "bg-slate-800 hover:bg-slate-900 text-white",
    icon: Receipt,
  },
];

const ROLE_STAGE_PERMISSIONS = {
  admin: STAGES.map((s) => s.id),
  ventas: [
    "cotizacion",
    "ingreso",
    "instalacion",
    "entrega",
    "envio",
    "facturacion",
  ],
  preprensa: ["ingreso", "diseno", "impresion"],
  taller: ["impresion", "terminacion", "instalacion", "entrega", "envio"],
};

const withTimeout = (promise, ms = 350) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Tiempo de espera agotado")), ms)
    ),
  ]);

function CmykLogoMark() {
  return (
    <div className="grid grid-cols-2 gap-0.5 w-6 h-6 shrink-0" aria-hidden="true">
      <span className="rounded-[2px] bg-[#00AEEF]" />
      <span className="rounded-[2px] bg-[#EC008C]" />
      <span className="rounded-[2px] bg-[#F7B500]" />
      <span className="rounded-[2px] bg-slate-900" />
    </div>
  );
}

function ConfigMissing() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md bg-slate-900 border border-amber-700/60 rounded-2xl p-6">
        <h1 className="text-lg font-bold text-amber-300">Falta configurar Firebase</h1>
        <p className="text-sm text-slate-300 mt-2">
          Agrega estas variables de entorno en Vercel (Settings → Environment
          Variables) y luego haz un <b>Redeploy</b>:
        </p>
        <ul className="mt-3 text-xs font-mono text-amber-200 space-y-1">
          {missingVars.map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function App() {
  return firebaseReady ? <MainApp /> : <ConfigMissing />;
}

function MainApp() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showRoleModal, setShowRoleModal] = useState(false);

  const [jobs, setJobs] = useState([]);
  const [selectedStageId, setSelectedStageId] = useState("cotizacion");
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [newLogNote, setNewLogNote] = useState("");

  // Estado para crear nueva cotización / orden
  const [showNewModal, setShowNewModal] = useState(false);
  const [clientName, setClientName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [specs, setSpecs] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [submittingJob, setSubmittingJob] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setCurrentUser(null);
        setAuthLoading(false);
        return;
      }
      try {
        const profile = await getUserProfile(firebaseUser.uid);
        // Si aún no hay perfil (p. ej. se está creando durante el registro),
        // AuthScreen termina el proceso y entrega el perfil con onAuthenticated.
        setCurrentUser(profile && profile.ownerUid ? profile : null);
      } catch (err) {
        console.error("No se pudo leer el perfil del usuario:", err);
        setCurrentUser(null);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setJobs([]);
      return;
    }
    const q = query(collection(db, "workspaces", currentUser.ownerUid, "jobs"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setJobs(list);
    });
    return () => unsub();
  }, [currentUser]);

  const filteredJobs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return jobs;
    return jobs.filter(
      (j) =>
        (j.code || "").toLowerCase().includes(term) ||
        (j.clientName || "").toLowerCase().includes(term) ||
        (j.title || "").toLowerCase().includes(term)
    );
  }, [jobs, searchTerm]);

  const activeStage = useMemo(
    () => STAGES.find((s) => s.id === selectedStageId) || STAGES[0],
    [selectedStageId]
  );

  const stageJobs = useMemo(
    () => filteredJobs.filter((j) => j.stage === activeStage.id),
    [filteredJobs, activeStage.id]
  );

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) || null,
    [jobs, selectedJobId]
  );

  const canCreateOrMoveToStage = (targetStageId) => {
    if (!currentUser) return false;
    const allowed = ROLE_STAGE_PERMISSIONS[currentUser.role] || [];
    return allowed.includes(targetStageId);
  };

  const buildLogEntry = (message) => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    message,
    userName: currentUser.name,
    userEmail: currentUser.email,
    role: currentUser.role,
    timestamp: new Date().toISOString(),
  });

  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!currentUser || !canCreateOrMoveToStage("cotizacion")) return;
    setSubmittingJob(true);
    try {
      const jobId = `job-${Date.now()}`;
      const cotCode = `COT-${String(Date.now()).slice(-4)}`;
      const initialLog = buildLogEntry(
        `Creó la cotización ${cotCode} para "${clientName.trim()}".`
      );

      const newJobData = {
        code: cotCode,
        isWorkOrder: false,
        stage: "cotizacion",
        clientName: clientName.trim(),
        title: jobTitle.trim(),
        specs: specs.trim(),
        dueDate: dueDate || "",
        createdAt: new Date().toISOString(),
        bitacora: [initialLog],
      };

      setJobs((prev) => [{ id: jobId, ...newJobData }, ...prev]);
      setSelectedStageId("cotizacion");
      setSelectedJobId(jobId);
      setClientName("");
      setJobTitle("");
      setSpecs("");
      setDueDate("");
      setShowNewModal(false);

      await withTimeout(setDoc(doc(db, "workspaces", currentUser.ownerUid, "jobs", jobId), newJobData), 4500);
    } catch (err) {
      console.error("Error al guardar cotización:", err);
      alert(
        `No se pudo sincronizar con Firestore a tiempo. Revisa tu conexión. (${err.code || err.message})`
      );
    } finally {
      setSubmittingJob(false);
    }
  };

  const handleMoveStage = async (job, targetStageId) => {
    if (!currentUser || job.stage === targetStageId) return;
    if (!canCreateOrMoveToStage(targetStageId)) {
      alert(
        `Tu rol (${currentUser.role}) no tiene permiso para mover órdenes a "${targetStageId}".`
      );
      return;
    }

    const targetStageObj = STAGES.find((s) => s.id === targetStageId);
    const shouldGenerateOT =
      job.stage === "cotizacion" &&
      targetStageObj?.isProduction &&
      !job.isWorkOrder;

    const nextCode = shouldGenerateOT
      ? `OT-${String(Date.now()).slice(-4)}`
      : job.code;

    const logEntry = buildLogEntry(
      shouldGenerateOT
        ? `Aprobó cotización y generó ${nextCode}; movió a "${targetStageObj.label}".`
        : `Movió la orden ${job.code} a "${targetStageObj?.label || targetStageId}".`
    );

    const updatedFields = {
      code: nextCode,
      isWorkOrder: shouldGenerateOT ? true : job.isWorkOrder,
      stage: targetStageId,
      bitacora: [logEntry, ...(job.bitacora || [])],
    };

    setJobs((prev) =>
      prev.map((item) =>
        item.id === job.id ? { ...item, ...updatedFields } : item
      )
    );

    try {
      const jobRef = doc(db, "workspaces", currentUser.ownerUid, "jobs", job.id);
      if (shouldGenerateOT) {
        const counterRef = doc(db, "workspaces", currentUser.ownerUid, "counters", "workOrders");
        await withTimeout(
          runTransaction(db, async (transaction) => {
            const counterSnap = await transaction.get(counterRef);
            const currentSeq = counterSnap.exists()
              ? counterSnap.data().seq || 0
              : 0;
            const nextSeq = currentSeq + 1;
            const otCode = `OT-${String(nextSeq).padStart(4, "0")}`;

            transaction.set(counterRef, { seq: nextSeq }, { merge: true });
            transaction.update(jobRef, {
              ...updatedFields,
              code: otCode,
              bitacora: [
                buildLogEntry(
                  `Aprobó cotización y generó ${otCode}; movió a "${targetStageObj.label}".`
                ),
                ...(job.bitacora || []),
              ],
            });
          }),
          5000
        );
      } else {
        await withTimeout(updateDoc(jobRef, updatedFields), 4000);
      }
    } catch (err) {
      console.error("Error al mover etapa en Firestore:", err);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!selectedJob || !newLogNote.trim() || !currentUser) return;
    const noteText = newLogNote.trim();
    const logEntry = buildLogEntry(`Nota: ${noteText}`);
    const nextBitacora = [logEntry, ...(selectedJob.bitacora || [])];

    setJobs((prev) =>
      prev.map((item) =>
        item.id === selectedJob.id ? { ...item, bitacora: nextBitacora } : item
      )
    );
    setNewLogNote("");

    try {
      await withTimeout(
        updateDoc(doc(db, "workspaces", currentUser.ownerUid, "jobs", selectedJob.id), { bitacora: nextBitacora }),
        4000
      );
    } catch (err) {
      console.error("Error al guardar nota:", err);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-dvh bg-[#F4F6F9] text-slate-700 flex items-center justify-center text-sm p-4">
        Cargando sesión de PrintFlow ERP...
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen onAuthenticated={(profile) => setCurrentUser(profile)} />;
  }

  const ActiveStageIcon = activeStage.icon;

  return (
    <div className="min-h-dvh w-full bg-[#F4F6F9] text-slate-800 flex flex-col">
      {/* Barra superior estilo CMYK claro */}
      {/* Capa de fondo con patrón de imprenta en baja opacidad */}
   <div
     aria-hidden="true"
     className="fixed inset-0 z-0 pointer-events-none opacity-[0.20] bg-repeat bg-[length:520px_auto]"
     style={{ backgroundImage: "url('/fondo-imprenta.jpg')" }}
   />

   {/* Contenido de la aplicación por encima del fondo */}
   <div className="relative z-10 flex-1 flex flex-col">
   </div>
      <header className="bg-white border-b border-slate-200/90 px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <CmykLogoMark />
            <span className="font-bold text-lg tracking-tight text-slate-900">
              PrintFlow ERP
            </span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs text-slate-700">
            <span className="w-5 h-5 rounded-full bg-[#00AEEF]/15 text-[#0095D9] flex items-center justify-center font-bold">
              <User className="w-3 h-3" />
            </span>
            <span className="font-medium truncate max-w-[160px] sm:max-w-none">
              {currentUser.name}
            </span>
            <span className="text-slate-400">•</span>
            <span className="font-bold uppercase text-[#0095D9]">
              {currentUser.role}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar OT, cliente o trabajo..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#00AEEF] focus:bg-white transition"
            />
          </div>

          {canCreateOrMoveToStage("cotizacion") && (
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#00AEEF] hover:bg-[#0095D9] text-white font-semibold text-xs shadow-2xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Nueva Cotización
            </button>
          )}

          {currentUser.role === "admin" && (
            <button
              type="button"
              onClick={() => setShowRoleModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium border border-slate-200 transition cursor-pointer"
            >
              <Users className="w-4 h-4 text-slate-600" /> Usuarios y Roles
            </button>
          )}

          <button
            type="button"
            onClick={() => logoutUser()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EC008C] hover:bg-[#D4007A] text-white text-xs font-medium transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Salir
          </button>
        </div>
      </header>

      {/* Contenido principal: lista vertical de etapas + panel izquierdo de órdenes */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-6 flex flex-col gap-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Columna 1 (izquierda): Lista vertical de etapas con nombre y cantidad */}
          <aside className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h1 className="text-sm font-bold text-slate-900">
                  Etapas del flujo
                </h1>
                <p className="text-[11px] text-slate-500">
                  Selecciona una etapa para ver sus órdenes
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                {filteredJobs.length} total
              </span>
            </div>

            <div className="p-3 flex flex-col gap-2.5 bg-slate-50/50">
              {STAGES.map((stage) => {
                const count = filteredJobs.filter(
                  (j) => j.stage === stage.id
                ).length;
                const isSelected = stage.id === activeStage.id;
                const StageIcon = stage.icon;

                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => {
                      setSelectedStageId(stage.id);
                      setSelectedJobId(null);
                    }}
                    style={{
                      borderLeftColor: stage.accentHex,
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border border-l-4 text-left transition-all duration-150 cursor-pointer ${
                      isSelected
                        ? `${stage.bgSoft} border-slate-300 shadow-md -translate-y-0.5`
                        : "bg-white border-slate-200/90 shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-white border shadow-2xs ${stage.borderSoft} ${stage.textColor}`}
                      >
                        <StageIcon className="w-4 h-4" />
                      </span>
                      <span
                        className={`text-sm truncate ${
                          isSelected
                            ? "font-bold text-slate-900"
                            : "font-semibold text-slate-700"
                        }`}
                      >
                        {stage.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`min-w-[26px] h-6 px-2 rounded-full text-xs font-bold text-white flex items-center justify-center shadow-2xs ${stage.badgeBg}`}
                      >
                        {count}
                      </span>
                      <ChevronRight
                        className={`w-4 h-4 transition ${
                          isSelected
                            ? `${stage.textColor} translate-x-0.5`
                            : "text-slate-400"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Columna 2 (derecha): Órdenes dentro de la etapa seleccionada */}
          <section className="lg:col-span-8 xl:col-span-9 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div
              className="h-1.5 w-full"
              style={{ backgroundColor: activeStage.accentHex }}
            />

            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border ${activeStage.borderSoft} ${activeStage.bgSoft} ${activeStage.textColor}`}
                >
                  <ActiveStageIcon className="w-5 h-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      {activeStage.label}
                    </h2>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full text-white ${activeStage.badgeBg}`}
                    >
                      {stageJobs.length}{" "}
                      {stageJobs.length === 1 ? "trabajo" : "trabajos"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Haz clic en cualquier orden para abrir su ficha completa y
                    bitácora
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5">
              {stageJobs.length === 0 ? (
                <div
                  className={`rounded-2xl border border-dashed ${activeStage.borderSoft} ${activeStage.bgSoft} py-14 px-6 text-center flex flex-col items-center justify-center gap-2.5`}
                >
                  <span
                    className={`w-12 h-12 rounded-2xl bg-white border ${activeStage.borderSoft} flex items-center justify-center ${activeStage.textColor}`}
                  >
                    <ActiveStageIcon className="w-6 h-6" />
                  </span>
                  <p className="text-sm font-semibold text-slate-700">
                    Sin órdenes en {activeStage.label}
                  </p>
                  <p className="text-xs text-slate-500 max-w-sm">
                    Cuando haya trabajos en esta etapa aparecerán aquí listos
                    para abrir o mover.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {stageJobs.map((job) => {
                    const currentStageIdx = STAGES.findIndex(
                      (s) => s.id === job.stage
                    );
                    const nextStage = STAGES[currentStageIdx + 1];
                    const isJobSelected = selectedJobId === job.id;

                    return (
                      <div
                        key={job.id}
                        onClick={() => setSelectedJobId(job.id)}
                        className={`rounded-2xl p-4 border transition cursor-pointer flex flex-col justify-between gap-3 ${
                          isJobSelected
                            ? "bg-[#00AEEF]/5 border-[#00AEEF] ring-2 ring-[#00AEEF]/20"
                            : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span
                              className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-md ${
                                job.isWorkOrder
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-[#F7B500]/15 text-amber-800 border border-[#F7B500]/40"
                              }`}
                            >
                              {job.code}
                            </span>
                            {job.dueDate && (
                              <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                {job.dueDate}
                              </span>
                            )}
                          </div>

                          <h3 className="text-sm font-bold text-slate-900">
                            {job.title}
                          </h3>
                          <p className="text-xs text-slate-600 mt-1">
                            Cliente:{" "}
                            <span className="font-medium text-slate-800">
                              {job.clientName}
                            </span>
                          </p>
                          {job.specs && (
                            <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                              {job.specs}
                            </p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#0095D9]">
                            Ver detalle y bitácora
                          </span>

                          {nextStage && canCreateOrMoveToStage(nextStage.id) && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveStage(job, nextStage.id);
                              }}
                              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${activeStage.btnBg}`}
                            >
                              Mover a {nextStage.label}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Barra inferior de resumen por etapas estilo captura */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs px-3 py-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            {STAGES.map((st) => {
              const count = filteredJobs.filter(
                (j) => j.stage === st.id
              ).length;
              const IconComp = st.icon;
              const isCurrent = st.id === activeStage.id;

              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setSelectedStageId(st.id);
                    setSelectedJobId(null);
                  }}
                  className={`px-2 py-2 flex flex-col items-center justify-center gap-1.5 transition cursor-pointer ${
                    isCurrent ? "bg-slate-50/90 rounded-xl" : "hover:bg-slate-50/60"
                  }`}
                >
                  <IconComp className={`w-5 h-5 ${st.textColor}`} />
                  <span className="text-base font-extrabold text-slate-900 leading-none">
                    {count}
                  </span>
                  <span
                    className={`text-[10px] font-bold tracking-wide uppercase pb-1.5 border-b-2 ${st.textColor}`}
                    style={{ borderBottomColor: st.accentHex }}
                  >
                    {st.summaryLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="py-3 px-4 text-center text-[11px] text-slate-500">
        © 2026 <strong className="text-slate-700">PrintFlow ERP</strong>. Todos
        los derechos reservados.
      </footer>

      {/* Modal / panel de información completa de la orden seleccionada */}
      {selectedJob && (
        <div
          onClick={() => setSelectedJobId(null)}
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-end"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg h-full bg-white border-l border-slate-200 p-5 sm:p-6 flex flex-col gap-5 shadow-2xl overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-md ${
                      selectedJob.isWorkOrder
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-[#F7B500]/15 text-amber-800 border border-[#F7B500]/40"
                    }`}
                  >
                    {selectedJob.code}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 capitalize">
                    Etapa: {selectedJob.stage}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {selectedJob.title}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Cliente:{" "}
                  <strong className="text-slate-800">
                    {selectedJob.clientName}
                  </strong>
                </p>
                {selectedJob.dueDate && (
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Entrega estimada: {selectedJob.dueDate}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedJobId(null)}
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
                aria-label="Cerrar detalle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const idx = STAGES.findIndex((s) => s.id === selectedJob.stage);
              const nextSt = STAGES[idx + 1];
              if (!nextSt || !canCreateOrMoveToStage(nextSt.id)) return null;
              return (
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-600">
                    Avanzar esta orden a la siguiente etapa del flujo:
                  </div>
                  <button
                    type="button"
                    onClick={() => handleMoveStage(selectedJob, nextSt.id)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00AEEF] hover:bg-[#0095D9] text-white text-xs font-semibold shrink-0 transition cursor-pointer"
                  >
                    Mover a {nextSt.label}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })()}

            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-xs text-slate-700">
              <p className="font-bold text-slate-900 mb-1.5">
                Especificaciones técnicas
              </p>
              <p className="whitespace-pre-line text-slate-600">
                {selectedJob.specs || "Sin especificaciones registradas."}
              </p>
            </div>

            <div className="flex-1 flex flex-col">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
                <ClipboardList className="w-4 h-4 text-[#00AEEF]" /> Bitácora de
                trazabilidad
              </h4>

              <form onSubmit={handleAddNote} className="flex gap-2 mb-4">
                <input
                  type="text"
                  value={newLogNote}
                  onChange={(e) => setNewLogNote(e.target.value)}
                  placeholder="Agregar observación o avance..."
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#00AEEF] focus:bg-white"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-[#00AEEF] hover:bg-[#0095D9] text-white font-semibold text-xs shrink-0 transition cursor-pointer"
                >
                  Registrar
                </button>
              </form>

              <div className="space-y-2.5">
                {(selectedJob.bitacora || []).length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">
                    Aún no hay registros en la bitácora.
                  </p>
                ) : (
                  (selectedJob.bitacora || []).map((entry) => (
                    <div
                      key={entry.id}
                      className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs"
                    >
                      <p className="text-slate-800 font-medium">
                        {entry.message}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {entry.userName} ({entry.role}) •{" "}
                        {new Date(entry.timestamp).toLocaleString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Modal nueva cotización */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateJob}
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 max-h-[90dvh] overflow-y-auto shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Nueva Cotización
              </h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cliente
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Ej. Constructora Andina"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#00AEEF] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Trabajo / Producto
              </label>
              <input
                type="text"
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Ej. 2.000 dípticos couché 300g"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#00AEEF] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Especificaciones técnicas
              </label>
              <textarea
                rows={3}
                value={specs}
                onChange={(e) => setSpecs(e.target.value)}
                placeholder="Medidas, tintas, corte, laminado..."
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#00AEEF] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Fecha estimada de entrega
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#00AEEF] focus:bg-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submittingJob}
                className="px-4 py-2 rounded-lg bg-[#00AEEF] hover:bg-[#0095D9] text-white font-semibold text-xs cursor-pointer"
              >
                {submittingJob ? "Guardando..." : "Crear cotización"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Gestión de Usuarios y Roles */}
      {showRoleModal && currentUser.role === "admin" && (
        <RoleManagerModal
          currentUser={currentUser}
          onClose={() => setShowRoleModal(false)}
        />
      )}
    </div>
  );
}