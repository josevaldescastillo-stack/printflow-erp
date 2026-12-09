import React, { useState } from "react";
import { X } from "lucide-react";
import {
  isOtCodeTaken,
  normalizeOtCode,
  suggestOtCode,
} from "../lib/quote";

const inputCls =
  "w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#00AEEF] focus:bg-white";

// Se muestra al aprobar una cotización: número de OT y orden de compra del cliente.
export default function ApproveModal({ job, jobs, targetLabel, onConfirm, onClose }) {
  const [otCode, setOtCode] = useState(suggestOtCode(jobs));
  const [poNumber, setPoNumber] = useState(job.poNumber || "");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const code = normalizeOtCode(otCode);
    if (!code) return setError("Ingresa el número de OT.");
    if (isOtCodeTaken(jobs, code, job.id)) {
      return setError(`Ya existe una orden con el número ${code}.`);
    }
    onConfirm({ otCode: code, poNumber: poNumber.trim() });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Aprobar e ingresar</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-slate-600">
          La cotización <b>{job.code}</b> de <b>{job.clientName}</b> pasará a{" "}
          <b>{targetLabel}</b> como orden de trabajo.
        </p>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            N° de OT
          </label>
          <input
            required
            value={otCode}
            onChange={(e) => setOtCode(e.target.value)}
            className={inputCls}
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Sugerido automáticamente; puedes escribir otro (ej. 125 o OT-0125).
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            N° de orden de compra del cliente (opcional)
          </label>
          <input
            value={poNumber}
            onChange={(e) => setPoNumber(e.target.value)}
            placeholder="Ej. OC-45821"
            className={inputCls}
          />
        </div>

        {error && (
          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#00AEEF] hover:bg-[#0095D9] text-white text-sm font-semibold cursor-pointer"
          >
            Aprobar y mover
          </button>
        </div>
      </form>
    </div>
  );
}
