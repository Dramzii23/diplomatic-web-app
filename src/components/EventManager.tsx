import { useState } from 'react';

export interface EventManagerProps {
  events: string[];
  activeEvent: string | null;
  onEventChange: (eventName: string) => void;
  onNewEvent: (name: string) => void;
  onSaveEvent: () => void;
  onDeleteEvent: () => void;
}

export default function EventManager({
  events,
  activeEvent,
  onEventChange,
  onNewEvent,
  onSaveEvent,
  onDeleteEvent,
}: EventManagerProps) {
  const [showNewEventForm, setShowNewEventForm] = useState(false);
  const [newEventName, setNewEventName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleNewEventClick = () => {
    setShowNewEventForm(true);
    setNewEventName('');
    setErrorMessage(null);
  };

  const handleConfirmNewEvent = () => {
    const trimmed = newEventName.trim();
    if (!trimmed) {
      return; // Don't allow empty names
    }
    onNewEvent(trimmed);
    setShowNewEventForm(false);
    setNewEventName('');
  };

  const handleCancelNewEvent = () => {
    setShowNewEventForm(false);
    setNewEventName('');
  };

  const handleSave = () => {
    if (!activeEvent) {
      setErrorMessage('No hay evento seleccionado');
      return;
    }
    setErrorMessage(null);
    onSaveEvent();
  };

  const handleDelete = () => {
    if (!activeEvent) {
      setErrorMessage('No hay evento seleccionado');
      return;
    }
    const confirmed = window.confirm(
      `¿Está seguro de que desea borrar el evento "${activeEvent}"?`
    );
    if (confirmed) {
      setErrorMessage(null);
      onDeleteEvent();
    }
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setErrorMessage(null);
    onEventChange(e.target.value);
  };

  return (
    <div className="flex flex-col gap-3 p-4 bg-white rounded border border-gray-200">
      <div className="flex items-center gap-3 flex-wrap">
        <label htmlFor="event-select" className="text-sm font-medium text-gray-700">
          Evento:
        </label>
        <select
          id="event-select"
          value={activeEvent ?? ''}
          onChange={handleSelectChange}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm bg-white min-w-[200px]"
        >
          <option value="">-- Seleccionar evento --</option>
          {events.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <button
          onClick={handleNewEventClick}
          className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          Nuevo Evento
        </button>
        <button
          onClick={handleSave}
          className="px-3 py-1.5 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
        >
          Guardar
        </button>
        <button
          onClick={handleDelete}
          className="px-3 py-1.5 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
        >
          Borrar Evento
        </button>
      </div>

      {showNewEventForm && (
        <div className="flex items-center gap-2 p-3 bg-gray-50 rounded border border-gray-200">
          <input
            type="text"
            value={newEventName}
            onChange={(e) => setNewEventName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConfirmNewEvent();
              if (e.key === 'Escape') handleCancelNewEvent();
            }}
            placeholder="Nombre del evento"
            className="border border-gray-300 rounded px-3 py-1.5 text-sm flex-1"
            autoFocus
          />
          <button
            onClick={handleConfirmNewEvent}
            disabled={!newEventName.trim()}
            className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Crear
          </button>
          <button
            onClick={handleCancelNewEvent}
            className="px-3 py-1.5 text-sm bg-gray-400 text-white rounded hover:bg-gray-500 transition-colors"
          >
            Cancelar
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded border border-red-200" role="alert">
          {errorMessage}
        </div>
      )}
    </div>
  );
}
