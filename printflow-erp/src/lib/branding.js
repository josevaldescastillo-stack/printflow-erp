export const PALETTES = [
  { id: "azul", name: "Azul", primary: "#1F3864", accent: "#2E75B6" },
  { id: "rojo", name: "Rojo", primary: "#A4262C", accent: "#D13438" },
  { id: "verde", name: "Verde", primary: "#1E6B52", accent: "#2FA37C" },
  { id: "naranja", name: "Naranja", primary: "#B8470C", accent: "#F2711C" },
  { id: "morado", name: "Morado", primary: "#5B3A8C", accent: "#8764B8" },
  { id: "grafito", name: "Grafito", primary: "#2B2B2B", accent: "#6B6B6B" },
];

export const TEMPLATES = [
  { id: "clasico", label: "Clásico", desc: "Barras de color y tablas con borde" },
  { id: "moderno", label: "Moderno", desc: "Título grande y bloque de totales" },
  { id: "minimalista", label: "Minimalista", desc: "Líneas finas, sin rellenos" },
];

export const DEFAULT_BRANDING = {
  primaryColor: PALETTES[0].primary,
  accentColor: PALETTES[0].accent,
  template: "clasico",
  logoPosition: "right",
};

const MAX_LOGO_CHARS = 450_000; // límite prudente dentro del documento de Firestore

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la imagen."));
    };
    img.src = url;
  });
}

// Achica el logo (conserva transparencia) y lo devuelve como PNG en base64.
export async function fileToLogo(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
    throw new Error("Sube una imagen PNG, JPG o WebP.");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("La imagen pesa más de 8 MB.");
  }
  const img = await loadImage(file);

  for (const max of [500, 360, 240]) {
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(img, 0, 0, w, h);
    const logo = canvas.toDataURL("image/png");
    if (logo.length <= MAX_LOGO_CHARS) return { logo, logoW: w, logoH: h };
  }
  throw new Error("El logo es demasiado pesado. Prueba con una versión más simple.");
}
