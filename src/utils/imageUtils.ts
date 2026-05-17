/**
 * Utility functions for image conversion.
 */

/**
 * Loads a Blob as an HTMLImageElement.
 */
function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image for conversion'));
    };
    img.src = url;
  });
}

/**
 * Converts a PNG blob to a JPG blob using the Canvas API.
 *
 * 1. Creates an HTMLImageElement from the Blob via URL.createObjectURL
 * 2. Waits for the image to load
 * 3. Creates a canvas with the same dimensions as the image
 * 4. Draws the image onto the canvas
 * 5. Uses canvas.toBlob('image/jpeg') to produce the JPEG blob
 *
 * @param pngBlob - A Blob containing a PNG image
 * @returns A Promise that resolves to a Blob in JPEG format
 *
 * Validates: Requirement 11.3
 */
export async function convertPngToJpg(pngBlob: Blob): Promise<Blob> {
  const img = await loadImageFromBlob(pngBlob);

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not get 2D rendering context');
  }

  // Fill with white background (JPEG has no transparency)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Draw the PNG image on top
  ctx.drawImage(img, 0, 0);

  // Export as JPEG
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to convert image to JPEG'));
        }
      },
      'image/jpeg',
      0.92
    );
  });
}
