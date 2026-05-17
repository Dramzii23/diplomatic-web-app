import type { ISocialMediaGeneratorService } from './interfaces';

/** FB Story dimensions */
const STORY_WIDTH = 1080;
const STORY_HEIGHT = 1920;

/** FB Feed dimensions */
const FEED_WIDTH = 1200;
const FEED_HEIGHT = 630;

/** Story: certificate transform */
const STORY_CERT_X = 74;
const STORY_CERT_Y = 942;
const STORY_CERT_W = 956;
const STORY_CERT_H = 750;
const STORY_CERT_ANGLE = (-14.6 * Math.PI) / 180;

/** Story: profile photo transform */
const STORY_PHOTO_SIZE = 310;
const STORY_PHOTO_X = 160;
const STORY_PHOTO_Y = 260;
const STORY_PHOTO_ANGLE = (8.5 * Math.PI) / 180;
const STORY_SHADOW_OFFSET = 6;
const STORY_SHADOW_BLUR = 18;
const STORY_SHADOW_COLOR = 'rgba(0, 0, 0, 0.45)';

/** Feed: certificate transform */
const FEED_CERT_X = 484;
const FEED_CERT_Y = 228;
const FEED_CERT_W = 702;
const FEED_CERT_H = 543;
const FEED_CERT_ANGLE = (-15 * Math.PI) / 180;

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
      reject(new Error('Failed to load profile photo'));
    };
    img.src = url;
  });
}

/**
 * Draws an image rotated around its center at the given position and size.
 */
function drawRotated(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement | HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  angle: number
): void {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.drawImage(image, -w / 2, -h / 2, w, h);
  ctx.restore();
}

export class SocialMediaGeneratorService implements ISocialMediaGeneratorService {
  async generateFBStory(
    certificateCanvas: HTMLCanvasElement,
    profilePhoto: Blob | null,
    backgroundImage: HTMLImageElement
  ): Promise<HTMLCanvasElement> {
    const canvas = document.createElement('canvas');
    canvas.width = STORY_WIDTH;
    canvas.height = STORY_HEIGHT;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not get 2D rendering context');
    }

    // 1. Draw background image
    ctx.drawImage(backgroundImage, 0, 0, STORY_WIDTH, STORY_HEIGHT);

    // 2. Draw certificate rotated -14.6° in lower zone
    drawRotated(
      ctx,
      certificateCanvas,
      STORY_CERT_X,
      STORY_CERT_Y,
      STORY_CERT_W,
      STORY_CERT_H,
      STORY_CERT_ANGLE
    );

    // 3. Draw profile photo (if provided) rotated 8.5° in upper left zone
    if (profilePhoto) {
      const photoImg = await loadImageFromBlob(profilePhoto);

      // Draw shadow first
      ctx.save();
      ctx.translate(
        STORY_PHOTO_X + STORY_PHOTO_SIZE / 2,
        STORY_PHOTO_Y + STORY_PHOTO_SIZE / 2
      );
      ctx.rotate(STORY_PHOTO_ANGLE);
      ctx.shadowColor = STORY_SHADOW_COLOR;
      ctx.shadowBlur = STORY_SHADOW_BLUR;
      ctx.shadowOffsetX = STORY_SHADOW_OFFSET;
      ctx.shadowOffsetY = STORY_SHADOW_OFFSET;
      ctx.drawImage(
        photoImg,
        -STORY_PHOTO_SIZE / 2,
        -STORY_PHOTO_SIZE / 2,
        STORY_PHOTO_SIZE,
        STORY_PHOTO_SIZE
      );
      ctx.restore();

      // Draw profile photo on top (without shadow)
      drawRotated(
        ctx,
        photoImg,
        STORY_PHOTO_X,
        STORY_PHOTO_Y,
        STORY_PHOTO_SIZE,
        STORY_PHOTO_SIZE,
        STORY_PHOTO_ANGLE
      );
    }

    return canvas;
  }

  generateFBFeed(
    certificateCanvas: HTMLCanvasElement,
    backgroundImage: HTMLImageElement
  ): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = FEED_WIDTH;
    canvas.height = FEED_HEIGHT;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not get 2D rendering context');
    }

    // 1. Draw background image
    ctx.drawImage(backgroundImage, 0, 0, FEED_WIDTH, FEED_HEIGHT);

    // 2. Draw certificate rotated -15° in right zone
    drawRotated(
      ctx,
      certificateCanvas,
      FEED_CERT_X,
      FEED_CERT_Y,
      FEED_CERT_W,
      FEED_CERT_H,
      FEED_CERT_ANGLE
    );

    return canvas;
  }
}
