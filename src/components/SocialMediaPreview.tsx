import { useEffect, useRef } from 'react';
import { SocialMediaGeneratorService } from '../services/SocialMediaGeneratorService';
import { convertPngToJpg } from '../utils/imageUtils';

export interface SocialMediaPreviewProps {
  certificateCanvas: HTMLCanvasElement | null;
  profilePhoto: Blob | null;
  onProfilePhotoUpload: (file: File) => void;
}

/** FB Story dimensions */
const STORY_WIDTH = 1080;
const STORY_HEIGHT = 1920;
const STORY_ASPECT = STORY_WIDTH / STORY_HEIGHT;

/** FB Feed dimensions */
const FEED_WIDTH = 1200;
const FEED_HEIGHT = 630;
const FEED_ASPECT = FEED_WIDTH / FEED_HEIGHT;

/** Display height for scaled previews */
const STORY_DISPLAY_HEIGHT = 400;
const FEED_DISPLAY_HEIGHT = 200;

const socialService = new SocialMediaGeneratorService();

/**
 * Creates a placeholder HTMLImageElement filled with a solid color.
 * Used as background when actual background images are not yet available.
 */
function createPlaceholderBackground(width: number, height: number, color: string): HTMLImageElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
  }
  const img = new Image();
  img.src = canvas.toDataURL();
  img.width = width;
  img.height = height;
  return img;
}

export default function SocialMediaPreview({
  certificateCanvas,
  profilePhoto,
  onProfilePhotoUpload,
}: SocialMediaPreviewProps) {
  const storyCanvasRef = useRef<HTMLCanvasElement>(null);
  const feedCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Re-render FB Story preview when certificateCanvas or profilePhoto changes
  useEffect(() => {
    const canvas = storyCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!certificateCanvas) {
      const displayW = STORY_DISPLAY_HEIGHT * STORY_ASPECT;
      canvas.width = displayW;
      canvas.height = STORY_DISPLAY_HEIGHT;
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '14px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FB Story (1080×1920)', canvas.width / 2, canvas.height / 2 - 10);
      ctx.fillText('Genere un certificado primero', canvas.width / 2, canvas.height / 2 + 14);
      return;
    }

    let cancelled = false;
    const bg = createPlaceholderBackground(STORY_WIDTH, STORY_HEIGHT, '#1e3a5f');

    const render = async () => {
      try {
        // Wait for placeholder image to be ready
        await new Promise<void>((resolve) => {
          if (bg.complete) { resolve(); return; }
          bg.onload = () => resolve();
        });
        if (cancelled) return;

        const result = await socialService.generateFBStory(certificateCanvas, profilePhoto, bg);
        if (cancelled) return;

        const displayW = STORY_DISPLAY_HEIGHT * STORY_ASPECT;
        canvas.width = displayW;
        canvas.height = STORY_DISPLAY_HEIGHT;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(result, 0, 0, canvas.width, canvas.height);
      } catch {
        if (cancelled) return;
        const displayW = STORY_DISPLAY_HEIGHT * STORY_ASPECT;
        canvas.width = displayW;
        canvas.height = STORY_DISPLAY_HEIGHT;
        ctx.fillStyle = '#fef2f2';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#dc2626';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Error al generar FB Story', canvas.width / 2, canvas.height / 2);
      }
    };

    render();
    return () => { cancelled = true; };
  }, [certificateCanvas, profilePhoto]);

  // Re-render FB Feed preview when certificateCanvas changes
  useEffect(() => {
    const canvas = feedCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!certificateCanvas) {
      const displayW = FEED_DISPLAY_HEIGHT * FEED_ASPECT;
      canvas.width = displayW;
      canvas.height = FEED_DISPLAY_HEIGHT;
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '14px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FB Feed (1200×630)', canvas.width / 2, canvas.height / 2 - 10);
      ctx.fillText('Genere un certificado primero', canvas.width / 2, canvas.height / 2 + 14);
      return;
    }

    let cancelled = false;
    const bg = createPlaceholderBackground(FEED_WIDTH, FEED_HEIGHT, '#1e3a5f');

    const render = () => {
      try {
        // Wait for placeholder image to be ready
        const doRender = () => {
          if (cancelled) return;
          const result = socialService.generateFBFeed(certificateCanvas, bg);
          const displayW = FEED_DISPLAY_HEIGHT * FEED_ASPECT;
          canvas.width = displayW;
          canvas.height = FEED_DISPLAY_HEIGHT;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(result, 0, 0, canvas.width, canvas.height);
        };

        if (bg.complete) {
          doRender();
        } else {
          bg.onload = doRender;
        }
      } catch {
        if (cancelled) return;
        const displayW = FEED_DISPLAY_HEIGHT * FEED_ASPECT;
        canvas.width = displayW;
        canvas.height = FEED_DISPLAY_HEIGHT;
        ctx.fillStyle = '#fef2f2';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#dc2626';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Error al generar FB Feed', canvas.width / 2, canvas.height / 2);
      }
    };

    render();
    return () => { cancelled = true; };
  }, [certificateCanvas]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // PNG→JPG conversion (Requirement 11.3)
    if (file.type === 'image/png') {
      try {
        const jpgBlob = await convertPngToJpg(file);
        const jpgFile = new File([jpgBlob], file.name.replace(/\.png$/i, '.jpg'), {
          type: 'image/jpeg',
        });
        onProfilePhotoUpload(jpgFile);
      } catch {
        // If conversion fails, upload original
        onProfilePhotoUpload(file);
      }
    } else {
      onProfilePhotoUpload(file);
    }

    // Reset so the same file can be re-selected
    e.target.value = '';
  };

  return (
    <div data-testid="social-media-preview" className="p-4 border border-gray-300 rounded bg-white space-y-4">
      <h3 className="text-sm font-semibold text-gray-700">Vista Previa de Redes Sociales</h3>

      <div className="flex flex-wrap gap-6 items-start">
        {/* FB Story preview */}
        <div className="space-y-1">
          <p className="text-xs text-gray-500 font-medium">FB Story (1080×1920)</p>
          <canvas
            ref={storyCanvasRef}
            data-testid="story-canvas"
            className="border border-gray-200 rounded"
            style={{ height: STORY_DISPLAY_HEIGHT, width: STORY_DISPLAY_HEIGHT * STORY_ASPECT }}
          />
        </div>

        {/* FB Feed preview */}
        <div className="space-y-1">
          <p className="text-xs text-gray-500 font-medium">FB Feed (1200×630)</p>
          <canvas
            ref={feedCanvasRef}
            data-testid="feed-canvas"
            className="border border-gray-200 rounded"
            style={{ height: FEED_DISPLAY_HEIGHT, width: FEED_DISPLAY_HEIGHT * FEED_ASPECT }}
          />
        </div>
      </div>

      {/* Upload profile photo button */}
      <button
        type="button"
        data-testid="upload-profile-photo-btn"
        onClick={handleUploadClick}
        className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
      >
        Subir Foto
      </button>

      <input
        ref={fileInputRef}
        data-testid="profile-photo-input"
        type="file"
        accept=".png,.jpg,.jpeg,.bmp"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Subir foto de perfil"
      />
    </div>
  );
}
