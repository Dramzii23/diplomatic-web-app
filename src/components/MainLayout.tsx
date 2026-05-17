import { useState } from 'react';
import type { DiplomaticEvent } from '../models/types';
import EventManager from './EventManager';
import ParticipantTable from './ParticipantTable';
import CertificatePreview from './CertificatePreview';
import SocialMediaPreview from './SocialMediaPreview';
import ExportControls from './ExportControls';

type TabId = 'certificados' | 'redes-sociales';

export interface MainLayoutProps {
  events: string[];
  activeEvent: DiplomaticEvent | null;
  selectedParticipantIndex: number;
  certificateCanvas: HTMLCanvasElement | null;
  onEventChange: (eventName: string) => void;
  onNewEvent: (name: string) => void;
  onSaveEvent: () => void;
  onDeleteEvent: () => void;
  onParticipantChange: (index: number, name: string) => void;
  onAddRow: () => void;
  onDeleteRow: (index: number) => void;
  onImportExcel: (file: File) => void;
  onSelectParticipant: (index: number) => void;
  onTemplateUpload: (file: File) => void;
  onFontSizeChange: (size: number) => void;
  onExportPDF: () => void;
  onExportAllPDFs: () => void;
  onGenerateStory: () => void;
  onGenerateFeed: () => void;
  onProfilePhotoUpload: (file: File) => void;
  batchProgress: { current: number; total: number } | null;
}

const tabs: { id: TabId; label: string }[] = [
  { id: 'certificados', label: 'Certificados' },
  { id: 'redes-sociales', label: 'Redes Sociales' },
];

export default function MainLayout(props: MainLayoutProps) {
  const [activeTab, setActiveTab] = useState<TabId>('certificados');

  return (
    <div data-testid="main-layout">
      {/* Tab bar */}
      <div className="flex border-b border-gray-300 mb-4" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`px-6 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'certificados' && (
        <div className="space-y-4">
          <EventManager
            events={props.events}
            activeEvent={props.activeEvent?.name ?? null}
            onEventChange={props.onEventChange}
            onNewEvent={props.onNewEvent}
            onSaveEvent={props.onSaveEvent}
            onDeleteEvent={props.onDeleteEvent}
          />
          <ParticipantTable
            participants={props.activeEvent?.participants ?? []}
            selectedIndex={props.selectedParticipantIndex}
            onParticipantChange={props.onParticipantChange}
            onAddRow={props.onAddRow}
            onDeleteRow={props.onDeleteRow}
            onImportExcel={props.onImportExcel}
            onSelectParticipant={props.onSelectParticipant}
          />
          <CertificatePreview
            templateImage={props.activeEvent?.templateImage ?? null}
            participantName={
              props.activeEvent?.participants[props.selectedParticipantIndex]?.name ?? ''
            }
            fontSize={props.activeEvent?.fontConfig.size ?? 60}
            onFontSizeChange={props.onFontSizeChange}
            onTemplateUpload={props.onTemplateUpload}
          />
          <ExportControls
            onExportPDF={props.onExportPDF}
            onExportAllPDFs={props.onExportAllPDFs}
            onGenerateStory={props.onGenerateStory}
            onGenerateFeed={props.onGenerateFeed}
            batchProgress={props.batchProgress}
            hasParticipants={(props.activeEvent?.participants ?? []).length > 0}
          />
        </div>
      )}

      {activeTab === 'redes-sociales' && (
        <div className="space-y-4">
          <SocialMediaPreview
            certificateCanvas={props.certificateCanvas}
            profilePhoto={
              props.activeEvent?.participants[props.selectedParticipantIndex]?.profilePhoto ?? null
            }
            onProfilePhotoUpload={props.onProfilePhotoUpload}
          />
          <ExportControls
            onExportPDF={props.onExportPDF}
            onExportAllPDFs={props.onExportAllPDFs}
            onGenerateStory={props.onGenerateStory}
            onGenerateFeed={props.onGenerateFeed}
            batchProgress={props.batchProgress}
            hasParticipants={(props.activeEvent?.participants ?? []).length > 0}
          />
        </div>
      )}
    </div>
  );
}
