import { useState, useRef } from 'react';
import type { Participant } from '../models/types';

export interface ParticipantTableProps {
  participants: Participant[];
  selectedIndex: number;
  onParticipantChange: (index: number, name: string) => void;
  onAddRow: () => void;
  onDeleteRow: (index: number) => void;
  onImportExcel: (file: File) => void;
  onSelectParticipant: (index: number) => void;
}

export default function ParticipantTable({
  participants,
  selectedIndex,
  onParticipantChange,
  onAddRow,
  onDeleteRow,
  onImportExcel,
  onSelectParticipant,
}: ParticipantTableProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDoubleClick = (index: number) => {
    setEditingIndex(index);
    setEditValue(participants[index].name);
  };

  const commitEdit = () => {
    if (editingIndex !== null) {
      onParticipantChange(editingIndex, editValue);
      setEditingIndex(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      commitEdit();
    } else if (e.key === 'Escape') {
      setEditingIndex(null);
    }
  };

  const handleDeleteRow = () => {
    if (selectedIndex < 0 || selectedIndex >= participants.length) return;
    const confirmed = window.confirm(
      `¿Está seguro de que desea eliminar a "${participants[selectedIndex].name}"?`
    );
    if (confirmed) {
      onDeleteRow(selectedIndex);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportExcel(file);
    }
    // Reset so the same file can be re-selected
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-3 p-4 bg-white rounded border border-gray-200">
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={onAddRow}
          className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          Agregar Fila
        </button>
        <button
          onClick={handleDeleteRow}
          className="px-3 py-1.5 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
        >
          Eliminar Fila
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="px-3 py-1.5 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
        >
          Subir Excel
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx"
          onChange={handleFileChange}
          className="hidden"
          data-testid="excel-file-input"
        />
      </div>

      <div className="border border-gray-300 rounded overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-100 border-b border-gray-300">
              <th className="text-left px-3 py-2 font-medium text-gray-700">#</th>
              <th className="text-left px-3 py-2 font-medium text-gray-700">Nombre</th>
            </tr>
          </thead>
          <tbody>
            {participants.length === 0 && (
              <tr>
                <td colSpan={2} className="px-3 py-4 text-center text-gray-400">
                  No hay participantes
                </td>
              </tr>
            )}
            {participants.map((participant, index) => (
              <tr
                key={participant.id}
                className={`border-b border-gray-200 cursor-pointer transition-colors ${
                  selectedIndex === index
                    ? 'bg-blue-100'
                    : 'hover:bg-gray-50'
                }`}
                onClick={() => onSelectParticipant(index)}
                onDoubleClick={() => handleDoubleClick(index)}
              >
                <td className="px-3 py-2 text-gray-500 w-12">{index + 1}</td>
                <td className="px-3 py-2">
                  {editingIndex === index ? (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={commitEdit}
                      onKeyDown={handleKeyDown}
                      className="w-full border border-blue-400 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                      autoFocus
                      data-testid="inline-edit-input"
                    />
                  ) : (
                    <span className={participant.name === 'Escribir aqui...' ? 'text-gray-400 italic' : ''}>
                      {participant.name}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
