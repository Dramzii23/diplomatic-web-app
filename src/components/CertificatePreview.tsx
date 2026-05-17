import { useEffect, useRef } from 'react';
import { CertificateGeneratorService } from '../services/CertificateGeneratorService';

export interface CertificatePreviewProps {
  templateImage: Blob | null;
  participantName: string;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  onTemplateUpload: (file: File) => void;
}

/** Aspect ratio matching 11×8.5 inches (landscape) */
const ASPECT_RATIO = 11 / 8.5;

const certService = new CertificateGeneratorService();

export default function CertificatePreview({
  templateImage,
  participantName,
  fontSize,
  onFontSizeChange,
  onTemplateUpload,
}: CertificatePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!templateImage) {
      // Clear and show placeholder
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientWidth / ASPECT_RATIO;
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        'Suba una imagen de plantilla para ver la vista previa',
        canvas.width / 2,
        canvas.height / 2
      );
      return;
    }

    let cancelled = false;

    certService
      .renderCertificate(templateImage, participantName, fontSize)
      .then((certCanvas) => {
        if (cancelled) return;
        // Scale the rendered certificate into the preview canvas
        const displayWidth = canvas.clientWidth || 600;
        const displayHeight = displayWidth / ASPECT_RATIO;
        canvas.width = displayWidth;
        canvas.height = displayHeight;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(certCanvas, 0, 0, canvas.width, canvas.height);
      })
      .catch(() => {
        if (cancelled) return;
        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientWidth / ASPECT_RATIO;
        ctx.fillStyle = '#fef2f2';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#dc2626';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          'Error al renderizar la vista previa',
          canvas.width / 2,
          canvas.height / 2
        );
      });

    return () => {
      cancelled = true;
    };
  }, [templateImage, participantName, fontSize]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onTemplateUpload(file);
    }
    // Reset so the same file can be re-selected
    e.target.value = '';
  };

  return (
    <div data-testid="certificate-preview" className="p-4 border border-gray-300 rounded bg-white space-y-3">
      <h3 className="text-sm font-semibold text-gray-700">Vista Previa del Certificado</h3>

      <canvas
        ref={canvasRef}
        data-testid="certificate-canvas"
        className="w-full border border-gray-200 rounded"
        style={{ aspectRatio: `${ASPECT_RATIO}` }}
      />

      <div className="flex items-center gap-3">
        <label htmlFor="font-size-slider" className="text-sm text-gray-600 whitespace-nowrap">
          Tamaño de fuente: {fontSize}
        </label>
        <input
          id="font-size-slider"
          data-testid="font-size-slider"
          type="range"
          min={12}
          max={200}
          step={1}
          value={fontSize}
          onChange={(e) => onFontSizeChange(Number(e.target.value))}
          className="flex-1"
        />
      </div>

      <button
        type="button"
        data-testid="upload-template-btn"
        onClick={handleUploadClick}
        className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
      >
        Subir Imagen
      </button>

      <input
        ref={fileInputRef}
        data-testid="template-file-input"
        type="file"
        accept=".png,.jpg,.jpeg,.bmp"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Subir imagen de plantilla"
      />
    </div>
  );
}
