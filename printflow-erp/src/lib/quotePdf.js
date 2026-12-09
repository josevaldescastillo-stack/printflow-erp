import {
  calcTotals,
  formatCLP,
  formatDateEs,
  lineTotal,
  quoteNumberOf,
} from "./quote";

const DEFAULT_PRIMARY = "#1F3864";

function hexToRgb(hex, fallback = DEFAULT_PRIMARY) {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || "").trim()) ||
    /^#?([0-9a-f]{6})$/i.exec(fallback);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const safeFileName = (s) =>
  String(s || "")
    .replace(/[^\p{L}\p{N} ._-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");

// Genera y descarga el PDF de una cotización con el formato de la empresa.
export async function downloadQuotePdf(job, company = {}) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable = autoTableModule.default || autoTableModule.autoTable;

  const q = job.quote || {};
  const items = q.items || [];
  const { subtotal, iva, total } = calcTotals(items, q.ivaRate);
  const primary = hexToRgb(company.primaryColor);
  const light = [236, 240, 246];

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const M = 14;
  const contentW = pageW - M * 2;

  // --- Encabezado ---
  let y = 18;
  const headerLine = (label, value, bold = true) => {
    doc.setFont("helvetica", "bold").setFontSize(9).setTextColor(...primary);
    doc.text(label, M, y);
    doc.setFont("helvetica", bold ? "bold" : "normal").setTextColor(40);
    doc.text(String(value || ""), M + 30, y);
    y += 6;
  };
  headerLine("N° Cotización:", quoteNumberOf(job));
  headerLine("Fecha:", formatDateEs(q.date), false);

  doc.setFont("helvetica", "bolditalic").setFontSize(10).setTextColor(60);
  if (company.name) {
    doc.text(company.name, M, y);
    y += 5.5;
  }
  doc.setFont("helvetica", "italic").setFontSize(9).setTextColor(90);
  const idLine = [
    company.rut && `RUT: ${company.rut}`,
    company.giro && `Giro: ${company.giro}`,
  ]
    .filter(Boolean)
    .join(" | ");
  if (idLine) {
    doc.text(idLine, M, y);
    y += 5;
  }
  if (company.address) {
    doc.text(company.address, M, y);
    y += 5;
  }

  y = Math.max(y, 48) + 4;

  // --- Información del cliente y comercial ---
  doc.setFillColor(...primary);
  doc.rect(M, y, contentW, 6.5, "F");
  doc.setFont("helvetica", "bold").setFontSize(9).setTextColor(255);
  doc.text("INFORMACIÓN DEL CLIENTE Y COMERCIAL", M + 2, y + 4.5);
  y += 6.5;

  const c = q.client || {};
  const clientLabel = [job.clientName, c.rut && `(${c.rut})`]
    .filter(Boolean)
    .join(" ");
  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M },
    theme: "grid",
    styles: {
      fontSize: 8.5,
      cellPadding: 1.6,
      lineColor: [200, 205, 215],
      lineWidth: 0.2,
      textColor: 40,
    },
    columnStyles: {
      0: { fontStyle: "bold", textColor: primary, cellWidth: 46 },
      1: { cellWidth: 52 },
      2: { fontStyle: "bold", textColor: primary, cellWidth: 32 },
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

  // --- Ítems ---
  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M },
    theme: "grid",
    head: [["ITEM", "CANT.", "DESCRIPCIÓN DEL PRODUCTO / SERVICIO", "UNIDAD", "PRECIO UNIT.", "VALOR NETO"]],
    body: items.map((it, i) => [
      i + 1,
      it.qty,
      it.description,
      it.unit || "Unid",
      formatCLP(it.price),
      formatCLP(lineTotal(it)),
    ]),
    headStyles: {
      fillColor: primary,
      textColor: 255,
      fontSize: 8.5,
      halign: "center",
    },
    styles: {
      fontSize: 8.5,
      cellPadding: 1.8,
      lineColor: [200, 205, 215],
      lineWidth: 0.2,
      textColor: 40,
    },
    alternateRowStyles: { fillColor: light },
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

  // --- Observaciones ---
  if (job.specs) {
    const lines = doc.splitTextToSize(job.specs, contentW);
    if (y + 8 + lines.length * 4 > pageH - 20) {
      doc.addPage();
      y = 18;
    }
    doc.setFont("helvetica", "bold").setFontSize(9).setTextColor(...primary);
    doc.text("OBSERVACIONES", M, y);
    doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(60);
    doc.text(lines, M, y + 5);
    y += 8 + lines.length * 4;
  }

  // --- Transferencia + totales ---
  const bank = company.bank || {};
  const bankRows = [
    ["Titular:", bank.holder],
    ["RUT:", bank.rut],
    ["Banco:", bank.bank],
    ["Tipo Cuenta:", bank.accountType],
    ["N° Cuenta:", bank.accountNumber],
  ].filter(([, v]) => v);

  const blockH = Math.max(bankRows.length * 7 + 8, 30);
  if (y + blockH > pageH - 14) {
    doc.addPage();
    y = 18;
  }

  const totalsX = pageW - M - 78;
  if (bankRows.length) {
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: pageW - M - 100 },
      theme: "grid",
      head: [[{ content: "DATOS PARA TRANSFERENCIA / PAGO", colSpan: 2 }]],
      body: bankRows,
      headStyles: { fillColor: primary, textColor: 255, fontSize: 8.5 },
      styles: {
        fontSize: 8.5,
        cellPadding: 1.6,
        lineColor: [200, 205, 215],
        lineWidth: 0.2,
        textColor: 40,
      },
      columnStyles: {
        0: { fontStyle: "bold", textColor: primary, cellWidth: 28 },
      },
    });
  }

  const valX = pageW - M;
  let ty = y + 5;
  const totalRow = (label, value, big = false) => {
    doc
      .setFont("helvetica", "bold")
      .setFontSize(big ? 11 : 9)
      .setTextColor(...(big ? primary : [60, 60, 60]));
    doc.text(label, valX - 38, ty, { align: "right" });
    doc.text(value, valX, ty, { align: "right" });
    ty += big ? 8 : 6.5;
  };
  totalRow("SUBTOTAL NETO:", formatCLP(subtotal));
  totalRow(`IVA (${Number(q.ivaRate) || 0}%):`, formatCLP(iva));
  doc.setDrawColor(...primary).setLineWidth(0.5);
  doc.line(totalsX, ty - 4, valX, ty - 4);
  totalRow("TOTAL A PAGAR:", formatCLP(total), true);

  const file = `Cotizacion-${safeFileName(quoteNumberOf(job))}-${safeFileName(job.clientName)}.pdf`;
  doc.save(file);
}
