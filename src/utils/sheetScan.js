// Reads and writes the QR code on a printed character sheet, entirely in the
// player's browser. The libraries are part of the site and load only when used:
// until 2026-12-24 they came from outside servers (one a PDF reader that a
// booby-trapped file could hijack), and sheets were sent to an outside service.

/** The QR code for a sheet as an image address, or null if the hero is too big for one. */
export async function qrImage(payload) {
  const { default: qrcode } = await import('qrcode-generator');
  try {
    const qr = qrcode(0, 'L');
    qr.addData(payload, 'Byte');
    qr.make();
    return qr.createDataURL(4, 16); // scanners need a 4-square white border
  } catch {
    return null; // over the 2,953-byte limit; the sheet's embedded text still imports
  }
}

/** The text of a QR code in raw pixels, or null. */
export async function readQr({ data, width, height }) {
  const { default: jsQR } = await import('jsqr');
  return jsQR(data, width, height, { inversionAttempts: 'dontInvert' })?.data || null;
}

/** Open the first page of a PDF. */
export async function openPdfPage(arrayBuffer) {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  return pdf.getPage(1);
}

const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

/** Shrink a sheet's data for its QR code. "Z1." marks the compressed form. */
export async function packSheet(json) {
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream('deflate-raw'));
  return 'Z1.' + btoa(String.fromCharCode(...packed));
}

/** Read packSheet's text, or the plain form that sheets used before 2026-12-25. */
export async function unpackSheet(text) {
  const t = text.replace(/\s+/g, ''); // a PDF may wrap the long line
  if (!t.startsWith('Z1.')) return decodeURIComponent(escape(atob(t)));
  const bytes = Uint8Array.from(atob(t.slice(3)), (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(await pipe(bytes, new DecompressionStream('deflate-raw')));
}
