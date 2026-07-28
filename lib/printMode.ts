/** Define o modo de impressão (cupom térmico vs relatório A4) e ajusta @page. */
export type PrintMode = "cupom" | "relatorio";

const STYLE_ID = "eco-print-page-style";

export function setPrintMode(mode: PrintMode) {
  if (typeof document === "undefined") return;

  document.body.dataset.printMode = mode;

  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.head.appendChild(style);
  }

  style.textContent =
    mode === "cupom"
      ? `@media print { @page { size: 80mm auto !important; margin: 0 0 0 2mm !important; } }`
      : `@media print { @page { size: A4 portrait !important; margin: 12mm !important; } }`;
}

export function clearPrintMode() {
  if (typeof document === "undefined") return;
  delete document.body.dataset.printMode;
}

export function printWithMode(mode: PrintMode, delayMs = 120) {
  setPrintMode(mode);

  const cleanup = () => {
    clearPrintMode();
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);

  window.setTimeout(() => {
    window.print();
  }, delayMs);
}
