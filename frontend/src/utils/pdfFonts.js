const OUTFIT_REGULAR_URL = '/fonts/Outfit-Regular.ttf';
const OUTFIT_SEMIBOLD_URL = '/fonts/Outfit-SemiBold.ttf';

let fontDataPromise = null;

const bufferToBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
};

const fetchFontBase64 = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load font: ${url}`);
  return bufferToBase64(await res.arrayBuffer());
};

const loadFontData = () => {
  if (!fontDataPromise) {
    fontDataPromise = Promise.all([
      fetchFontBase64(OUTFIT_REGULAR_URL),
      fetchFontBase64(OUTFIT_SEMIBOLD_URL),
    ]);
  }
  return fontDataPromise;
};

/** Register Outfit (same family as the website) on a jsPDF instance. */
export async function registerOutfitFont(pdf) {
  const [regular, semibold] = await loadFontData();
  pdf.addFileToVFS('Outfit-Regular.ttf', regular);
  pdf.addFont('Outfit-Regular.ttf', 'Outfit', 'normal');
  pdf.addFileToVFS('Outfit-SemiBold.ttf', semibold);
  pdf.addFont('Outfit-SemiBold.ttf', 'Outfit', 'bold');
}

export const PDF_FONT = 'Outfit';
