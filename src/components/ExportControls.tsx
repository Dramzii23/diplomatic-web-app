import { useState } from 'react';

export interface ExportControlsProps {
  onExportPDF: () => void;
  onExportAllPDFs: () => void;
  onGenerateStory: () => void;
  onGenerateFeed: () => void;
  batchProgress: { current: number; total: number } | null;
  hasParticipants: boolean;
}

export default function ExportControls({
  onExportPDF,
  onExportAllPDFs,
  onGenerateStory,
  onGenerateFeed,
  batchProgress,
  hasParticipants,
}: ExportControlsProps) {
  const [noParticipantsMsg, setNoParticipantsMsg] = useState(false);

  const handleExportAll = () => {
    if (!hasParticipants) {
      setNoParticipantsMsg(true);
      return;
    }
    setNoParticipantsMsg(false);
    onExportAllPDFs();
  };

  return (
    <div data-testid="export-controls" className="p-4 border border-gray-300 rounded bg-white space-y-3">
      <h3 className="text-sm font-semibold text-gray-700">Controles de Exportación</h3>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="export-pdf-btn"
          onClick={onExportPDF}
          className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
        >
          Exportar PDF
        </button>
        <button
          type="button"
          data-testid="export-all-pdfs-btn"
          onClick={handleExportAll}
          className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
        >
          Exportar Todos los PDFs
        </button>
        <button
          type="button"
          data-testid="generate-story-btn"
          onClick={onGenerateStory}
          className="px-4 py-2 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
        >
          Generar FB Story
        </button>
        <button
          type="button"
          data-testid="generate-feed-btn"
          onClick={onGenerateFeed}
          className="px-4 py-2 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
        >
          Generar FB Feed
        </button>
      </div>

      {batchProgress !== null && (
        <div data-testid="batch-progress" className="space-y-1">
          <p className="text-sm text-gray-600">
            Procesando {batchProgress.current} de {batchProgress.total}...
          </p>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{
                width: `${batchProgress.total > 0 ? (batchProgress.current / batchProgress.total) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      )}

      {noParticipantsMsg && (
        <p data-testid="no-participants-msg" className="text-sm text-red-600">
          No hay participantes para exportar
        </p>
      )}
    </div>
  );
}
