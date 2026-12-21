import React, { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  setDoc,
  updateDoc,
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
  Trash2,
  Archive,
  CheckCircle2,
  ChevronRight,
  X,
  Calendar,
  User,
  FileDown,
  Building2,
} from "lucide-react";
import { auth, db, firebaseReady, missingVars } from "./firebase";
import { getUserProfile, logoutUser } from "./authService";
import AuthScreen from "./components/AuthScreen";
import RoleManagerModal from "./components/RoleManagerModal";
import QuoteFormModal from "./components/QuoteFormModal";
import ApproveModal from "./components/ApproveModal";
import CompanySettingsModal from "./components/CompanySettingsModal";
import { downloadQuotePdf } from "./lib/quotePdf";
import { calcTotals, formatCLP, lineTotal, quoteNumberOf } from "./lib/quote";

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
  {
    id: "historial",
    label: "Historial",
    summaryLabel: "HISTORIAL",
    isProduction: false,
    accentHex: "#16A34A",
    badgeBg: "bg-emerald-600",
    textColor: "text-emerald-700",
    borderSoft: "border-emerald-300",
    bgSoft: "bg-emerald-50",
    btnBg: "bg-emerald-600 hover:bg-emerald-700 text-white",
    icon: Archive,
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
    "historial",
  ],
  preprensa: ["ingreso", "diseno", "impresion"],
  taller: ["impresion", "terminacion", "instalacion", "entrega", "envio"],
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit", year: "numeric" });
};

const invoiceStartOf = (job) => job.invoicedAt || (job.bitacora || []).find((entry) => /a \"Facturación\"/i.test(entry.message || ""))?.timestamp || null;

const daysSince = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return Math.max(0, Math.floor((Date.now() - date.getTime()) / 86400000));
};

const monthLabel = (monthKey) => {
  if (!monthKey || monthKey === "sin-fecha") return "Sin fecha de pago";
  return new Date(monthKey + "-01T12:00:00").toLocaleDateString("es-CL", { month: "long", year: "numeric" });
};

const withTimeout = (promise, ms = 350) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Tiempo de espera agotado")), ms)
    ),
  ]);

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

  // Cotización: null = cerrado; { job: null } = nueva; { job } = editar
  const [quoteModal, setQuoteModal] = useState(null);
  const [approveCtx, setApproveCtx] = useState(null);
  const [company, setCompany] = useState(null);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [poDraft, setPoDraft] = useState(null);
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

  useEffect(() => {
    if (!currentUser) {
      setCompany(null);
      return;
    }
    const ref = doc(db, "workspaces", currentUser.ownerUid, "settings", "company");
    const unsub = onSnapshot(
      ref,
      (snap) => setCompany(snap.exists() ? snap.data() : null),
      (err) => console.error("Error al leer datos de empresa:", err)
    );
    return () => unsub();
  }, [currentUser]);

  const filteredJobs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return jobs;
    return jobs.filter(
      (j) =>
        (j.code || "").toLowerCase().includes(term) ||
        (j.quoteCode || "").toLowerCase().includes(term) ||
        (j.poNumber || "").toLowerCase().includes(term) ||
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

  const jobRefOf = (id) =>
    doc(db, "workspaces", currentUser.ownerUid, "jobs", id);

  const handleSaveQuote = async (data, editingJob) => {
    if (!currentUser || !canCreateOrMoveToStage("cotizacion")) return;
    setSubmittingJob(true);
    const quoteCode = `COT-${data.quoteNumber}`;
    try {
      if (editingJob) {
        const fields = {
          ...data,
          code: editingJob.isWorkOrder ? editingJob.code : quoteCode,
          bitacora: [
            buildLogEntry(`Editó la cotización ${quoteCode}.`),
            ...(editingJob.bitacora || []),
          ],
        };
        setJobs((prev) =>
          prev.map((j) => (j.id === editingJob.id ? { ...j, ...fields } : j))
        );
        setQuoteModal(null);
        await withTimeout(updateDoc(jobRefOf(editingJob.id), fields), 4500);
      } else {
        const jobId = `job-${Date.now()}`;
        const newJobData = {
          ...data,
          code: quoteCode,
          isWorkOrder: false,
          stage: "cotizacion",
          createdAt: new Date().toISOString(),
          startedAt: new Date().toISOString(),
          bitacora: [
            buildLogEntry(
              `Creó la cotización ${quoteCode} para "${data.clientName}".`
            ),
          ],
        };
        setJobs((prev) => [{ id: jobId, ...newJobData }, ...prev]);
        setSelectedStageId("cotizacion");
        setSelectedJobId(jobId);
        setQuoteModal(null);
        await withTimeout(setDoc(jobRefOf(jobId), newJobData), 4500);
      }
    } catch (err) {
      console.error("Error al guardar cotización:", err);
      alert(
        `No se pudo guardar en Firestore. Revisa tu conexión. (${err.code || err.message})`
      );
    } finally {
      setSubmittingJob(false);
    }
  };

  const handleMoveStage = async (job, targetStageId, extra) => {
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

    // Al aprobar una cotización se pide el N° de OT y la OC del cliente
    if (shouldGenerateOT && !extra) {
      setApproveCtx({ job, targetStageId });
      return;
    }

    const nextCode = shouldGenerateOT ? extra.otCode : job.code;
    const logEntry = buildLogEntry(
      shouldGenerateOT
        ? `Aprobó la cotización ${job.code} y generó ${nextCode}${
            extra.poNumber ? ` (OC cliente: ${extra.poNumber})` : ""
          }; movió a "${targetStageObj.label}".`
        : `Movió la orden ${job.code} a "${targetStageObj?.label || targetStageId}".`
    );

    const updatedFields = {
      code: nextCode,
      isWorkOrder: shouldGenerateOT ? true : job.isWorkOrder,
      stage: targetStageId,
      ...(targetStageId === "facturacion" && !job.invoicedAt ? { invoicedAt: new Date().toISOString() } : {}),
      bitacora: [logEntry, ...(job.bitacora || [])],
      ...(shouldGenerateOT
        ? { quoteCode: job.code, poNumber: extra.poNumber || "" }
        : {}),
    };

    setJobs((prev) =>
      prev.map((item) =>
        item.id === job.id ? { ...item, ...updatedFields } : item
      )
    );

    try {
      await withTimeout(updateDoc(jobRefOf(job.id), updatedFields), 4500);
    } catch (err) {
      console.error("Error al mover etapa en Firestore:", err);
      alert(
        `No se pudo guardar el cambio de etapa. (${err.code || err.message})`
      );
    }
  };

  const handleDeleteJob = async (job) => {
    if (!currentUser || currentUser.role !== "admin") {
      alert("Solo un administrador puede eliminar trabajos.");
      return;
    }
    const confirmed = window.confirm(
      "¿Eliminar definitivamente el trabajo " + job.code + " - " + job.title + "?\\n\\nEsta acción no se puede deshacer y también eliminará su bitácora."
    );
    if (!confirmed) return;
    try {
      await deleteDoc(jobRefOf(job.id));
      setJobs((prev) => prev.filter((item) => item.id !== job.id));
      setSelectedJobId(null);
      alert("El trabajo " + job.code + " fue eliminado.");
    } catch (err) {
      console.error("Error al eliminar trabajo:", err);
      alert("No se pudo eliminar el trabajo. (" + (err.code || err.message) + ")");
    }
  };

  const handleMarkPaid = async (job) => {
    if (!currentUser || job.stage !== "facturacion" || !canCreateOrMoveToStage("historial")) return;
    const paidAt = new Date().toISOString();
    const logEntry = buildLogEntry("Registró el pago del trabajo y lo trasladó al historial.");
    const updatedFields = { stage: "historial", paidAt, bitacora: [logEntry, ...(job.bitacora || [])] };
    setJobs((prev) => prev.map((item) => item.id === job.id ? { ...item, ...updatedFields } : item));
    try {
      await withTimeout(updateDoc(jobRefOf(job.id), updatedFields), 4500);
    } catch (err) {
      console.error("Error al registrar pago:", err);
      alert("No se pudo registrar el pago. (" + (err.code || err.message) + ")");
    }
  };

  const handleSavePo = async (job, value) => {
    const poNumber = value.trim();
    setPoDraft(null);
    if (poNumber === (job.poNumber || "")) return;
    const bitacora = [
      buildLogEntry(
        poNumber
          ? `Registró la OC del cliente: ${poNumber}.`
          : "Quitó la OC del cliente."
      ),
      ...(job.bitacora || []),
    ];
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, poNumber, bitacora } : j))
    );
    try {
      await withTimeout(updateDoc(jobRefOf(job.id), { poNumber, bitacora }), 4500);
    } catch (err) {
      console.error("Error al guardar OC:", err);
      alert(`No se pudo guardar la OC. (${err.code || err.message})`);
    }
  };

  const handleSaveCompany = async (form) => {
    await setDoc(
      doc(db, "workspaces", currentUser.ownerUid, "settings", "company"),
      form,
      { merge: true }
    );
  };

  const handleDownloadPdf = async (job) => {
    try {
      await downloadQuotePdf(job, company || {});
    } catch (err) {
      console.error("Error al generar PDF:", err);
      alert("No se pudo generar el PDF.");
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
            {company?.logo ? (
              <img
                src={company.logo}
                alt={company.name || "Logo"}
                className="h-8 max-w-[120px] object-contain"
              />
            ) : (
              <img
                src="/icon-192.png"
                alt="PrintFlow"
                className="h-8 w-8 rounded-lg"
              />
            )}
            <span className="font-bold text-lg tracking-tight text-slate-900">
              {company?.name || "PrintFlow ERP"}
            </span>
            {company?.name && (
              <span className="hidden sm:inline text-[10px] text-slate-400 self-end pb-1">
                PrintFlow ERP
              </span>
            )}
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
              onClick={() => setQuoteModal({ job: null })}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#00AEEF] hover:bg-[#0095D9] text-white font-semibold text-xs shadow-2xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Nueva Cotización
            </button>
          )}

          {currentUser.role === "admin" && (
            <button
              type="button"
              onClick={() => setShowCompanyModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium border border-slate-200 transition cursor-pointer"
            >
              <Building2 className="w-4 h-4 text-slate-600" /> Empresa y apariencia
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
                  {stageJobs.slice().sort((a, b) => activeStage.id === "historial" ? new Date(b.paidAt || b.createdAt || 0) - new Date(a.paidAt || a.createdAt || 0) : new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).map((job, index, orderedJobs) => {
                    const currentStageIdx = STAGES.findIndex(
                      (s) => s.id === job.stage
                    );
                    const nextStage = STAGES[currentStageIdx + 1];
                    const isJobSelected = selectedJobId === job.id;
                    const invoiceStart = invoiceStartOf(job);
                    const invoiceDays = daysSince(invoiceStart);
                    const monthKey = (job.paidAt || job.createdAt || "").slice(0, 7) || "sin-fecha";
                    const previousMonthKey = index > 0 ? ((orderedJobs[index - 1].paidAt || orderedJobs[index - 1].createdAt || "").slice(0, 7) || "sin-fecha") : null;

                    return (
                      <React.Fragment key={job.id}>
                      {activeStage.id === "historial" && monthKey !== previousMonthKey && (
                        <div className="col-span-full flex items-center gap-2 pt-2">
                          <Calendar className="w-4 h-4 text-emerald-600" />
                          <h3 className="text-sm font-bold text-slate-800 capitalize">{monthLabel(monthKey)}</h3>
                          <span className="h-px flex-1 bg-slate-200" />
                        </div>
                      )}
                      <div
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
                          {activeStage.id === "facturacion" && (
                            <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-xs font-semibold text-amber-800">
                              <Calendar className="w-3.5 h-3.5" />
                              {invoiceDays === null ? "Sin fecha de facturación" : invoiceDays + (invoiceDays === 1 ? " día en facturación" : " días en facturación")}
                            </p>
                          )}
                          {activeStage.id === "historial" && (
                            <div className="mt-2 space-y-1 text-[11px] text-slate-600">
                              <p>Inicio: <strong className="text-slate-800">{formatDate(job.startedAt || job.createdAt)}</strong></p>
                              <p>Pago: <strong className="text-emerald-700">{formatDate(job.paidAt)}</strong></p>
                            </div>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#0095D9]">
                            Ver detalle y bitácora
                          </span>

                          {activeStage.id === "facturacion" && canCreateOrMoveToStage("historial") ? (
                            <button type="button" onClick={(e) => { e.stopPropagation(); handleMarkPaid(job); }} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Marcar pagado
                            </button>
                          ) : activeStage.id !== "historial" && nextStage && nextStage.id !== "historial" && canCreateOrMoveToStage(nextStage.id) && (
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
                      </React.Fragment>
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
                {selectedJob.isWorkOrder && (
                  <div className="text-xs text-slate-600 mt-0.5 flex items-center gap-1.5 flex-wrap">
                    OC cliente:
                    {poDraft === null ? (
                      <>
                        <strong className="text-slate-800">
                          {selectedJob.poNumber || "—"}
                        </strong>
                        {canCreateOrMoveToStage("ingreso") && (
                          <button
                            type="button"
                            onClick={() => setPoDraft(selectedJob.poNumber || "")}
                            className="text-[#0095D9] hover:underline cursor-pointer"
                          >
                            {selectedJob.poNumber ? "Editar" : "Agregar"}
                          </button>
                        )}
                      </>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSavePo(selectedJob, poDraft);
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          autoFocus
                          value={poDraft}
                          onChange={(e) => setPoDraft(e.target.value)}
                          className="w-32 px-2 py-1 rounded border border-slate-300 text-xs"
                        />
                        <button type="submit" className="text-[#0095D9] font-semibold cursor-pointer">
                          Guardar
                        </button>
                        <button type="button" onClick={() => setPoDraft(null)} className="text-slate-500 cursor-pointer">
                          Cancelar
                        </button>
                      </form>
                    )}
                    {selectedJob.quoteCode && (
                      <span className="text-slate-400">· Origen: {selectedJob.quoteCode}</span>
                    )}
                  </div>
                )}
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

            {selectedJob.stage === "facturacion" && canCreateOrMoveToStage("historial") ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="text-xs text-emerald-800">¿El cliente ya realizó el pago?</div>
                <button type="button" onClick={() => handleMarkPaid(selectedJob)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shrink-0 transition cursor-pointer">
                  <CheckCircle2 className="w-4 h-4" /> Marcar como pagado
                </button>
              </div>
            ) : (() => {
              const idx = STAGES.findIndex((s) => s.id === selectedJob.stage);
              const nextSt = STAGES[idx + 1];
              if (!nextSt || nextSt.id === "historial" || !canCreateOrMoveToStage(nextSt.id)) return null;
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

            {currentUser.role === "admin" && (
              <div className="mt-auto pt-4 border-t border-red-100">
                <button
                  type="button"
                  onClick={() => handleDeleteJob(selectedJob)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-100 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Eliminar trabajo definitivamente
                </button>
                <p className="text-[11px] text-slate-500 text-center mt-2">Esta acción elimina el trabajo y su bitácora de forma permanente.</p>
              </div>
            )}

            {selectedJob.stage === "historial" && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-900 space-y-1">
                <p><strong>Fecha de inicio:</strong> {formatDate(selectedJob.startedAt || selectedJob.createdAt)}</p>
                <p><strong>Fecha de pago:</strong> {formatDate(selectedJob.paidAt)}</p>
              </div>
            )}

            {selectedJob.quote && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">
                    Cotización N° {quoteNumberOf(selectedJob)}
                  </p>
                  <div className="flex gap-1.5">
                    {selectedJob.stage === "cotizacion" &&
                      canCreateOrMoveToStage("cotizacion") && (
                        <button
                          type="button"
                          onClick={() => setQuoteModal({ job: selectedJob })}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Editar
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(selectedJob)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#00AEEF] hover:bg-[#0095D9] text-white font-semibold cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5" /> PDF
                    </button>
                  </div>
                </div>
                <div className="divide-y divide-slate-100">
                  {(selectedJob.quote.items || []).map((it) => (
                    <div key={it.id} className="flex justify-between gap-3 py-1.5 text-slate-700">
                      <span>
                        {it.qty} × {it.description}
                      </span>
                      <span className="shrink-0">{formatCLP(lineTotal(it))}</span>
                    </div>
                  ))}
                </div>
                {(() => {
                  const t = calcTotals(selectedJob.quote.items, selectedJob.quote.ivaRate);
                  return (
                    <div className="space-y-0.5 text-slate-600 border-t border-slate-200 pt-2">
                      <div className="flex justify-between"><span>Subtotal neto</span><span>{formatCLP(t.subtotal)}</span></div>
                      <div className="flex justify-between"><span>IVA ({selectedJob.quote.ivaRate}%)</span><span>{formatCLP(t.iva)}</span></div>
                      <div className="flex justify-between font-bold text-slate-900"><span>Total</span><span>{formatCLP(t.total)}</span></div>
                    </div>
                  );
                })()}
                {!company?.name && (
                  <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">
                    El PDF saldrá sin los datos de tu empresa. El administrador puede completarlos en "Datos de empresa".
                  </p>
                )}
              </div>
            )}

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

      {quoteModal && (
        <QuoteFormModal
          job={quoteModal.job}
          jobs={jobs}
          currentUser={currentUser}
          submitting={submittingJob}
          onSubmit={(data) => handleSaveQuote(data, quoteModal.job)}
          onClose={() => setQuoteModal(null)}
        />
      )}

      {approveCtx && (
        <ApproveModal
          job={approveCtx.job}
          jobs={jobs}
          targetLabel={
            STAGES.find((st) => st.id === approveCtx.targetStageId)?.label || ""
          }
          onClose={() => setApproveCtx(null)}
          onConfirm={(extra) => {
            const { job, targetStageId } = approveCtx;
            setApproveCtx(null);
            handleMoveStage(job, targetStageId, extra);
          }}
        />
      )}

      {showCompanyModal && currentUser.role === "admin" && (
        <CompanySettingsModal
          company={company}
          onSave={handleSaveCompany}
          onClose={() => setShowCompanyModal(false)}
        />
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