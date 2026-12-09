import {
  calcTotals,
  formatCLP,
  formatDateEs,
  lineTotal,
  quoteNumberOf,
} from "./quote";
import { DEFAULT_BRANDING } from "./branding";
import { SAMPLE_JOB } from "./sampleQuote";

function hexToRgb(hex, fallback) {
  const m =
    /^#?([0-9a-f]{6})$/i.exec((hex || "").trim()) ||
    /^#?([0-9a-f]{6})$/i.exec(fallback);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Mezcla un color con blanco (t = 0 → color, 1 → blanco)
const tint = (rgb, t) => rgb.map((v) => Math.round(v + (255 - v) * t));

const safeFileName = (s) =>
  String(s || "")
    .replace(/[^\p{L}\p{N} ._-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");

const M = 14; // margen

// Construye el documento PDF según la plantilla y los colores de la empresa.
async function buildQuotePdf(job, company = {}) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable = autoTableModule.default || autoTableModule.autoTable;

  const template = ["clasico", "moderno", "minimalista"].includes(company.template)
    ? company.template
    : DEFAULT_BRANDING.template;
  const primary = hexToRgb(company.primaryColor, DEFAULT_BRANDING.primaryColor);
  const accent = hexToRgb(company.accentColor, DEFAULT_BRANDING.accentColor);
  const light = tint(primary, 0.92);
  const grid = [200, 205, 215];
  const muted = [110, 110, 110];

  const q = job.quote || {};
  const c = q.client || {};
  const items = q.items || [];
  const { subtotal, iva, total } = calcTotals(items, q.ivaRate);

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const contentW = pageW - M * 2;
  const logoLeft = company.logoPosition === "left";

  // ---------- Logo ----------
  let logoDrawnW = 0;
  if (company.logo && company.logoW && company.logoH) {
    const maxW = 52;
    const maxH = 26;
    const ratio = company.logoW / company.logoH;
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) {
      h = maxH;
      w = h * ratio;
    }
    const x = logoLeft ? M : pageW - M - w;
    try {
      doc.addImage(company.logo, "PNG", x, 12, w, h);
      logoDrawnW = w;
    } catch {
      logoDrawnW = 0;
    }
  }
  const textX = logoLeft && logoDrawnW ? M + logoDrawnW + 6 : M;

  // ---------- Encabezado ----------
  let y = 18;
  const companyLines = () => {
    if (company.name) {
      doc
        .setFont("helvetica", "bold")
        .setFontSize(template === "clasico" ? 10 : 12)
        .setTextColor(...(template === "clasico" ? [60, 60, 60] : primary));
      doc.text(company.name, textX, y);
      y += 5.5;
    }
    doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(...muted);
    const idLine = [
      company.rut && `RUT: ${company.rut}`,
      company.giro && `Giro: ${company.giro}`,
    ]
      .filter(Boolean)
      .join(" | ");
    if (idLine) {
      doc.text(idLine, textX, y);
      y += 4.8;
    }
    if (company.address) {
      doc.text(company.address, textX, y);
      y += 4.8;
    }
  };

  if (template === "clasico") {
    const line = (label, value, bold) => {
      doc.setFont("helvetica", "bold").setFontSize(9).setTextColor(...primary);
      doc.text(label, textX, y);
      doc.setFont("helvetica", bold ? "bold" : "normal").setTextColor(40);
      doc.text(String(value || ""), textX + 30, y);
      y += 6;
    };
    line("N° Cotización:", quoteNumberOf(job), true);
    line("Fecha:", formatDateEs(q.date), false);
    companyLines();
    y = Math.max(y, 48) + 4;
  } else {
    companyLines();
    y = Math.max(y, 42) + 4;
    // Título
    doc
      .setFont("helvetica", "bold")
      .setFontSize(template === "moderno" ? 22 : 15)
      .setTextColor(...primary);
    doc.text("COTIZACIÓN", M, y + 6);
    doc.setFontSize(10).setTextColor(40);
    doc.text(`N° ${quoteNumberOf(job)}`, pageW - M, y + 3, { align: "right" });
    doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(...muted);
    doc.text(`Fecha: ${formatDateEs(q.date)}`, pageW - M, y + 8, { align: "right" });
    y += 11;
    if (template === "moderno") {
      doc.setFillColor(...accent);
      doc.rect(M, y, contentW, 1.2, "F");
      doc.setFillColor(...primary);
      doc.rect(M, y, contentW * 0.3, 1.2, "F");
    } else {
      doc.setDrawColor(...primary).setLineWidth(0.4);
      doc.line(M, y, pageW - M, y);
    }
    y += 6;
  }

  // ---------- Títulos de sección ----------
  const sectionTitle = (text) => {
    if (template === "clasico") {
      doc.setFillColor(...primary);
      doc.rect(M, y, contentW, 6.5, "F");
      doc.setFont("helvetica", "bold").setFontSize(9).setTextColor(255);
      doc.text(text, M + 2, y + 4.5);
      y += 6.5;
    } else {
      doc
        .setFont("helvetica", "bold")
        .setFontSize(8.5)
        .setTextColor(...(template === "moderno" ? primary : muted));
      doc.text(text, M, y + 3.5);
      y += 6;
    }
  };

  // Estilos de tabla por plantilla
  const baseStyles = {
    fontSize: 8.5,
    cellPadding: template === "clasico" ? 1.6 : 2,
    textColor: 40,
    ...(template === "clasico"
      ? { lineColor: grid, lineWidth: 0.2 }
      : { lineWidth: 0 }),
  };
  const rowLines = (data) => {
    if (template === "clasico") return;
    const { cell, section } = data;
    if (section === "head") {
      if (template === "minimalista") {
        doc.setDrawColor(...primary).setLineWidth(0.5);
        doc.line(cell.x, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
      }
      return;
    }
    doc.setDrawColor(225, 228, 235).setLineWidth(0.2);
    doc.line(cell.x, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
  };
  const headStyles =
    template === "minimalista"
      ? { fillColor: false, textColor: primary, fontStyle: "bold", fontSize: 8.5 }
      : { fillColor: primary, textColor: 255, fontStyle: "bold", fontSize: 8.5 };
  const tableTheme = template === "clasico" ? "grid" : "plain";
  const labelColor = template === "minimalista" ? muted : primary;

  // ---------- Cliente y condiciones ----------
  sectionTitle("INFORMACIÓN DEL CLIENTE Y COMERCIAL");
  const clientLabel = [job.clientName, c.rut && `(${c.rut})`]
    .filter(Boolean)
    .join(" ");
  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M },
    theme: tableTheme,
    styles: baseStyles,
    didDrawCell: rowLines,
    columnStyles: {
      0: { fontStyle: "bold", textColor: labelColor, cellWidth: 46 },
      1: { cellWidth: 52 },
      2: { fontStyle: "bold", textColor: labelColor, cellWidth: 32 },
      3: { cellWidth: "auto" },
    },
    body: [
      ["CLIENTE / RAZÓN SOCIAL", clientLabel, "FECHA VALIDEZ:", q.validity || ""],
      ["CONTACTO:", c.contact || "", "FORMA DE PAGO:", q.paymentTerms || ""],
      ["CIUDAD / REGIÓN:", c.city || "", "EJECUTIVO:", q.executive || ""],
      ["EMAIL / TELÉFONO:", c.contactInfo || "", "ESTADO CLIENTE:", c.status || ""],
    ],
  });
  y = doc.lastAutoTable.finalY + 6;

  // ---------- Ítems ----------
  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M },
    theme: tableTheme,
    head: [["ITEM", "CANT.", "DESCRIPCIÓN DEL PRODUCTO / SERVICIO", "UNIDAD", "PRECIO UNIT.", "VALOR NETO"]],
    body: items.map((it, i) => [
      i + 1,
      it.qty,
      it.description,
      it.unit || "Unid",
      formatCLP(it.price),
      formatCLP(lineTotal(it)),
    ]),
    headStyles: { ...headStyles, halign: "center" },
    styles: baseStyles,
    alternateRowStyles: template === "clasico" ? { fillColor: light } : {},
    didDrawCell: rowLines,
    columnStyles: {
      0: { halign: "center", cellWidth: 14 },
      1: { halign: "center", cellWidth: 16 },
      2: { halign: "left" },
      3: { halign: "center", cellWidth: 20 },
      4: { halign: "right", cellWidth: 28 },
      5: { halign: "right", cellWidth: 28 },
    },
  });
  y = doc.lastAutoTable.finalY + 8;

  // ---------- Observaciones ----------
  if (job.specs) {
    const lines = doc.splitTextToSize(job.specs, contentW);
    if (y + 8 + lines.length * 4 > pageH - 20) {
      doc.addPage();
      y = 18;
    }
    doc.setFont("helvetica", "bold").setFontSize(9).setTextColor(...labelColor);
    doc.text("OBSERVACIONES", M, y);
    doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(60);
    doc.text(lines, M, y + 5);
    y += 8 + lines.length * 4;
  }

  // ---------- Transferencia + totales ----------
  const bank = company.bank || {};
  const bankRows = [
    ["Titular:", bank.holder],
    ["RUT:", bank.rut],
    ["Banco:", bank.bank],
    ["Tipo Cuenta:", bank.accountType],
    ["N° Cuenta:", bank.accountNumber],
  ].filter(([, v]) => v);

  const blockH = Math.max(bankRows.length * 7 + 10, 34);
  if (y + blockH > pageH - 14) {
    doc.addPage();
    y = 18;
  }

  if (bankRows.length) {
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: pageW - M - 100 },
      theme: tableTheme,
      head: [[{ content: "DATOS PARA TRANSFERENCIA / PAGO", colSpan: 2, styles: { halign: "left" } }]],
      body: bankRows,
      headStyles,
      styles: baseStyles,
      didDrawCell: rowLines,
      columnStyles: {
        0: { fontStyle: "bold", textColor: labelColor, cellWidth: 28 },
      },
    });
  }

  const valX = pageW - M;
  const boxW = 76;
  const boxX = valX - boxW;
  let ty = y + 5;

  if (template === "moderno") {
    doc.setFillColor(...light);
    doc.rect(boxX, y - 2, boxW, 29, "F");
    doc.setFillColor(...accent);
    doc.rect(boxX, y - 2, 1.4, 29, "F");
    ty = y + 5;
  }

  const totalRow = (label, value, big = false) => {
    doc
      .setFont("helvetica", "bold")
      .setFontSize(big ? 11 : 9)
      .setTextColor(...(big ? primary : [60, 60, 60]));
    doc.text(label, valX - 40, ty, { align: "right" });
    doc.text(value, valX - (template === "moderno" ? 3 : 0), ty, { align: "right" });
    ty += big ? 8 : 6.5;
  };
  totalRow("SUBTOTAL NETO:", formatCLP(subtotal));
  totalRow(`IVA (${Number(q.ivaRate) || 0}%):`, formatCLP(iva));
  doc.setDrawColor(...primary).setLineWidth(template === "minimalista" ? 0.3 : 0.5);
  doc.line(boxX + (template === "moderno" ? 6 : 0), ty - 4, valX - (template === "moderno" ? 3 : 0), ty - 4);
  totalRow("TOTAL A PAGAR:", formatCLP(total), true);

  return doc;
}

export async function downloadQuotePdf(job, company = {}) {
  const doc = await buildQuotePdf(job, company);
  const file = `Cotizacion-${safeFileName(quoteNumberOf(job))}-${safeFileName(job.clientName)}.pdf`;
  doc.save(file);
}

// Abre en otra pestaña una cotización de ejemplo con la apariencia indicada.
export async function previewQuotePdf(company = {}) {
  const win = window.open("about:blank", "_blank");
  try {
    const doc = await buildQuotePdf(SAMPLE_JOB, company);
    const url = URL.createObjectURL(doc.output("blob"));
    if (win) win.location.href = url;
    else window.location.href = url;
  } catch (err) {
    if (win) win.close();
    throw err;
  }
}
