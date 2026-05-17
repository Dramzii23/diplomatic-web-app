import { useState, useEffect, useCallback } from 'react';
import { saveAs } from 'file-saver';
import SplashScreen from './components/SplashScreen';
import MainLayout from './components/MainLayout';
import { StorageService } from './services/StorageService';
import { ExcelImporterService } from './services/ExcelImporterService';
import { CertificateGeneratorService } from './services/CertificateGeneratorService';
import { PDFExporterService } from './services/PDFExporterService';
import { SocialMediaGeneratorService } from './services/SocialMediaGeneratorService';
import { convertPngToJpg } from './utils/imageUtils';
import type { DiplomaticEvent, Participant } from './models/types';

const storageService = new StorageService();
const excelImporter = new ExcelImporterService();
const certGenerator = new CertificateGeneratorService();
const pdfExporter = new PDFExporterService();
const socialMediaGenerator = new SocialMediaGeneratorService();

/** Creates a placeholder background HTMLImageElement */
function createPlaceholderBackground(width: number, height: number, color: string): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, width, height);
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.src = canvas.toDataURL();
  });
}

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [events, setEvents] = useState<string[]>([]);
  const [activeEvent, setActiveEvent] = useState<DiplomaticEvent | null>(null);
  const [selectedParticipantIndex, setSelectedParticipantIndex] = useState<number>(-1);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number } | null>(null);
  const [certificateCanvas, setCertificateCanvas] = useState<HTMLCanvasElement | null>(null);

  // Load event list from StorageService on mount
  useEffect(() => {
    const available = storageService.isAvailable();
    setStorageAvailable(available);

    if (available) {
      storageService.listEvents().then((eventNames) => {
        setEvents(eventNames);
      });
    }
  }, []);

  // Re-render certificate canvas when relevant state changes
  useEffect(() => {
    if (!activeEvent?.templateImage || selectedParticipantIndex < 0) {
      setCertificateCanvas(null);
      return;
    }
    const participant = activeEvent.participants[selectedParticipantIndex];
    if (!participant) {
      setCertificateCanvas(null);
      return;
    }

    let cancelled = false;
    certGenerator
      .renderCertificate(activeEvent.templateImage, participant.name, activeEvent.fontConfig.size)
      .then((canvas) => {
        if (!cancelled) setCertificateCanvas(canvas);
      })
      .catch(() => {
        if (!cancelled) setCertificateCanvas(null);
      });

    return () => { cancelled = true; };
  }, [activeEvent?.templateImage, activeEvent?.fontConfig.size, activeEvent?.participants, selectedParticipantIndex]);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  // ── Event Management ──

  const handleNewEvent = useCallback((name: string) => {
    const now = new Date().toISOString();
    const newEvent: DiplomaticEvent = {
      name,
      participants: [],
      templateImage: null,
      fontConfig: { size: 60, family: 'Arial' },
      createdAt: now,
      updatedAt: now,
    };
    setActiveEvent(newEvent);
    setSelectedParticipantIndex(-1);
    setCertificateCanvas(null);
    setEvents((prev) => (prev.includes(name) ? prev : [...prev, name]));
  }, []);

  const handleEventChange = useCallback(async (eventName: string) => {
    try {
      const loaded = await storageService.loadEvent(eventName);
      if (loaded) {
        setActiveEvent(loaded);
        setSelectedParticipantIndex(loaded.participants.length > 0 ? 0 : -1);
      }
    } catch (err) {
      alert(`Error al cargar evento: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, []);

  const handleSaveEvent = useCallback(async () => {
    if (!activeEvent) {
      alert('No hay evento seleccionado para guardar.');
      return;
    }
    try {
      const updated = { ...activeEvent, updatedAt: new Date().toISOString() };
      await storageService.saveEvent(updated);
      setActiveEvent(updated);
      setEvents((prev) => (prev.includes(updated.name) ? prev : [...prev, updated.name]));
    } catch (err) {
      alert(`Error al guardar evento: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [activeEvent]);

  const handleDeleteEvent = useCallback(async () => {
    if (!activeEvent) {
      alert('No hay evento seleccionado para borrar.');
      return;
    }
    try {
      await storageService.deleteEvent(activeEvent.name);
      setEvents((prev) => prev.filter((e) => e !== activeEvent.name));
      setActiveEvent(null);
      setSelectedParticipantIndex(-1);
      setCertificateCanvas(null);
    } catch (err) {
      alert(`Error al borrar evento: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [activeEvent]);

  // ── Participant Management ──

  const handleParticipantChange = useCallback((index: number, name: string) => {
    setActiveEvent((prev) => {
      if (!prev) return prev;
      const participants = prev.participants.map((p, i) =>
        i === index ? { ...p, name } : p
      );
      return { ...prev, participants, updatedAt: new Date().toISOString() };
    });
  }, []);

  const handleAddRow = useCallback(() => {
    setActiveEvent((prev) => {
      if (!prev) return prev;
      const newId = prev.participants.length > 0
        ? Math.max(...prev.participants.map((p) => p.id)) + 1
        : 1;
      const newParticipant: Participant = {
        id: newId,
        name: 'Escribir aqui...',
        profilePhoto: null,
      };
      return {
        ...prev,
        participants: [...prev.participants, newParticipant],
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const handleDeleteRow = useCallback((index: number) => {
    setActiveEvent((prev) => {
      if (!prev) return prev;
      const participants = prev.participants.filter((_, i) => i !== index);
      return { ...prev, participants, updatedAt: new Date().toISOString() };
    });
    setSelectedParticipantIndex((prev) => {
      if (prev >= (activeEvent?.participants.length ?? 0) - 1) {
        return Math.max(-1, prev - 1);
      }
      return prev;
    });
  }, [activeEvent?.participants.length]);

  const handleImportExcel = useCallback(async (file: File) => {
    try {
      const names = await excelImporter.importParticipants(file);
      if (names.length === 0) {
        alert('El archivo Excel no contiene nombres de participantes.');
        return;
      }
      setActiveEvent((prev) => {
        if (!prev) return prev;
        const participants: Participant[] = names.map((name, i) => ({
          id: i + 1,
          name,
          profilePhoto: null,
        }));
        return { ...prev, participants, updatedAt: new Date().toISOString() };
      });
      setSelectedParticipantIndex(0);
    } catch (err) {
      alert(`Error al importar Excel: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, []);

  const handleSelectParticipant = useCallback((index: number) => {
    setSelectedParticipantIndex(index);
  }, []);

  // ── Template & Font ──

  const handleTemplateUpload = useCallback((file: File) => {
    const blob = new Blob([file], { type: file.type });
    setActiveEvent((prev) => {
      if (!prev) return prev;
      return { ...prev, templateImage: blob, updatedAt: new Date().toISOString() };
    });
  }, []);

  const handleFontSizeChange = useCallback((size: number) => {
    setActiveEvent((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        fontConfig: { ...prev.fontConfig, size },
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  // ── Export ──

  const handleExportPDF = useCallback(async () => {
    if (!activeEvent?.templateImage) {
      alert('Cargue una plantilla de certificado primero.');
      return;
    }
    if (selectedParticipantIndex < 0 || !activeEvent.participants[selectedParticipantIndex]) {
      alert('Seleccione un participante primero.');
      return;
    }
    try {
      const participant = activeEvent.participants[selectedParticipantIndex];
      const canvas = await certGenerator.renderCertificate(
        activeEvent.templateImage,
        participant.name,
        activeEvent.fontConfig.size
      );
      const pdfBytes = await pdfExporter.generatePDF(canvas);
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      saveAs(blob, `${participant.name}.pdf`);
    } catch (err) {
      alert(`Error al exportar PDF: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [activeEvent, selectedParticipantIndex]);

  const handleExportAllPDFs = useCallback(async () => {
    if (!activeEvent?.templateImage) {
      alert('Cargue una plantilla de certificado primero.');
      return;
    }
    if (activeEvent.participants.length === 0) {
      alert('No hay participantes para exportar.');
      return;
    }
    try {
      setBatchProgress({ current: 0, total: activeEvent.participants.length });
      const certificates: Array<{ name: string; canvas: HTMLCanvasElement }> = [];
      for (let i = 0; i < activeEvent.participants.length; i++) {
        const p = activeEvent.participants[i];
        const canvas = await certGenerator.renderCertificate(
          activeEvent.templateImage,
          p.name,
          activeEvent.fontConfig.size
        );
        certificates.push({ name: p.name, canvas });
        setBatchProgress({ current: i + 1, total: activeEvent.participants.length });
      }
      const zipBytes = await pdfExporter.generateBatchPDFs(certificates);
      const blob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
      saveAs(blob, `${activeEvent.name}_certificados.zip`);
    } catch (err) {
      alert(`Error al exportar PDFs: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBatchProgress(null);
    }
  }, [activeEvent]);

  const handleGenerateStory = useCallback(async () => {
    if (!certificateCanvas) {
      alert('Genere un certificado primero (seleccione participante y cargue plantilla).');
      return;
    }
    try {
      const profilePhoto = activeEvent?.participants[selectedParticipantIndex]?.profilePhoto ?? null;
      const bg = await createPlaceholderBackground(1080, 1920, '#1e3a5f');
      const storyCanvas = await socialMediaGenerator.generateFBStory(certificateCanvas, profilePhoto, bg);
      storyCanvas.toBlob((blob) => {
        if (blob) saveAs(blob, 'FB_Story.png');
      }, 'image/png');
    } catch (err) {
      alert(`Error al generar FB Story: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [certificateCanvas, activeEvent, selectedParticipantIndex]);

  const handleGenerateFeed = useCallback(async () => {
    if (!certificateCanvas) {
      alert('Genere un certificado primero (seleccione participante y cargue plantilla).');
      return;
    }
    try {
      const bg = await createPlaceholderBackground(1200, 630, '#1e3a5f');
      const feedCanvas = socialMediaGenerator.generateFBFeed(certificateCanvas, bg);
      feedCanvas.toBlob((blob) => {
        if (blob) saveAs(blob, 'FB_Feed.png');
      }, 'image/png');
    } catch (err) {
      alert(`Error al generar FB Feed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [certificateCanvas]);

  // ── Profile Photo ──

  const handleProfilePhotoUpload = useCallback(async (file: File) => {
    if (selectedParticipantIndex < 0 || !activeEvent) {
      alert('Seleccione un participante primero.');
      return;
    }
    try {
      let photoBlob: Blob = file;
      if (file.type === 'image/png') {
        photoBlob = await convertPngToJpg(file);
      }
      setActiveEvent((prev) => {
        if (!prev) return prev;
        const participants = prev.participants.map((p, i) =>
          i === selectedParticipantIndex ? { ...p, profilePhoto: photoBlob } : p
        );
        return { ...prev, participants, updatedAt: new Date().toISOString() };
      });
    } catch (err) {
      alert(`Error al subir foto: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, [selectedParticipantIndex, activeEvent]);

  // ── Render ──

  if (showSplash) {
    return <SplashScreen onFinish={handleSplashFinish} />;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {!storageAvailable && (
        <div
          data-testid="indexeddb-banner"
          className="bg-yellow-100 border-b border-yellow-400 text-yellow-800 px-4 py-2 text-center text-sm"
          role="alert"
        >
          IndexedDB no está disponible. Los datos no se guardarán entre sesiones.
        </div>
      )}
      <div className="p-4">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">DIPLOMATIC</h1>
        <MainLayout
          events={events}
          activeEvent={activeEvent}
          selectedParticipantIndex={selectedParticipantIndex}
          certificateCanvas={certificateCanvas}
          onEventChange={handleEventChange}
          onNewEvent={handleNewEvent}
          onSaveEvent={handleSaveEvent}
          onDeleteEvent={handleDeleteEvent}
          onParticipantChange={handleParticipantChange}
          onAddRow={handleAddRow}
          onDeleteRow={handleDeleteRow}
          onImportExcel={handleImportExcel}
          onSelectParticipant={handleSelectParticipant}
          onTemplateUpload={handleTemplateUpload}
          onFontSizeChange={handleFontSizeChange}
          onExportPDF={handleExportPDF}
          onExportAllPDFs={handleExportAllPDFs}
          onGenerateStory={handleGenerateStory}
          onGenerateFeed={handleGenerateFeed}
          onProfilePhotoUpload={handleProfilePhotoUpload}
          batchProgress={batchProgress}
        />
      </div>
    </div>
  );
}

export default App;
