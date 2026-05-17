import type { ICertificateGeneratorService } from './interfaces';

/** Canvas dimensions: 11×8.5 inches at 300 DPI */
const CANVAS_WIDTH = 3300;
const CANVAS_HEIGHT = 2550;

/** Vertical position of the participant name (65% of height) */
const NAME_Y_RATIO = 0.65;

/** Default font family */
const DEFAULT_FONT_FAMILY = 'Arial';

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
      reject(new Error('Failed to load template image'));
    };
    img.src = url;
  });
}

export class CertificateGeneratorService implements ICertificateGeneratorService {
  private fontFamily: string;

  constructor(fontFamily: string = DEFAULT_FONT_FAMILY) {
    this.fontFamily = fontFamily;
  }

  async renderCertificate(
    templateImage: Blob,
    participantName: string,
    fontSize: number
  ): Promise<HTMLCanvasElement> {
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not get 2D rendering context');
    }

    // Load and draw the template image scaled to fill the canvas
    const img = await loadImageFromBlob(templateImage);
    ctx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Configure font and draw participant name centered at 65% vertical
    ctx.fillStyle = 'black';
    ctx.font = `${fontSize}px ${this.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const x = CANVAS_WIDTH / 2;
    const y = CANVAS_HEIGHT * NAME_Y_RATIO;
    ctx.fillText(participantName, x, y);

    return canvas;
  }
}
