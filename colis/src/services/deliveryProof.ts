import { FirebaseFirestore } from '@capacitor-firebase/firestore';

export const MAX_DELIVERY_PROOF_FILE_SIZE = 5 * 1024 * 1024;
const MAX_STORED_IMAGE_BYTES = 420 * 1024;
const MAX_DATA_URL_LENGTH = 620 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

export interface DeliveryProof {
  imageData: string;
  contentType: 'image/jpeg';
  size: number;
}

export function validateDeliveryProof(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Choisissez une photo au format JPG ou PNG.';
  }
  if (file.size > MAX_DELIVERY_PROOF_FILE_SIZE) {
    return 'La photo d’origine ne doit pas dépasser 5 Mo.';
  }
  return null;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de préparer la photo.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Impossible de préparer la photo.'));
        return;
      }
      resolve(reader.result);
    };
    reader.readAsDataURL(blob);
  });
}

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('La compression de la photo a échoué.'));
        return;
      }
      resolve(blob);
    }, 'image/jpeg', quality);
  });
}

export async function prepareDeliveryProof(file: File): Promise<DeliveryProof> {
  const validationError = validateDeliveryProof(file);
  if (validationError) throw new Error(validationError);

  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('La compression de la photo n’est pas disponible sur cet appareil.');

    const maxDimension = 1600;
    const initialScale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const qualities = [0.82, 0.72, 0.62, 0.52, 0.42];

    for (let scale = initialScale; scale >= 0.2; scale *= 0.8) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      for (const quality of qualities) {
        const blob = await canvasToJpeg(canvas, quality);
        if (blob.size > MAX_STORED_IMAGE_BYTES) continue;
        const imageData = await blobToDataUrl(blob);
        if (imageData.length <= MAX_DATA_URL_LENGTH) {
          return { imageData, contentType: 'image/jpeg', size: blob.size };
        }
      }
    }

    throw new Error('Cette photo reste trop volumineuse après compression. Choisissez une photo plus petite.');
  } finally {
    bitmap.close();
  }
}

export async function saveDeliveryProof(path: string, proof: DeliveryProof): Promise<void> {
  await FirebaseFirestore.setDocument({
    reference: path,
    data: {
      imageData: proof.imageData,
      contentType: proof.contentType,
      size: proof.size,
      uploadedAt: new Date().toISOString(),
    },
  });
}

export async function getDeliveryProof(path: string): Promise<string | null> {
  const { snapshot } = await FirebaseFirestore.getDocument({ reference: path });
  const data = snapshot.data as { imageData?: unknown } | null;
  return typeof data?.imageData === 'string' ? data.imageData : null;
}

export async function deleteDeliveryProof(path: string): Promise<void> {
  await FirebaseFirestore.deleteDocument({ reference: path });
}
