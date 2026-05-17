import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ParticipantTable from '../ParticipantTable'
import type { Participant } from '../../models/types'

function makeParticipants(names: string[]): Participant[] {
  return names.map((name, i) => ({ id: i + 1, name, profilePhoto: null }))
}

function defaultProps(overrides: Partial<Parameters<typeof ParticipantTable>[0]> = {}) {
  return {
    participants: makeParticipants(['Alice', 'Bob', 'Carlos']),
    selectedIndex: 0,
    onParticipantChange: vi.fn(),
    onAddRow: vi.fn(),
    onDeleteRow: vi.fn(),
    onImportExcel: vi.fn(),
    onSelectParticipant: vi.fn(),
    ...overrides,
  }
}

describe('ParticipantTable', () => {
  /**
   * Validates: Requirements 4.2
   * Renders participant list correctly.
   */
  it('renders participant list correctly', () => {
    render(<ParticipantTable {...defaultProps()} />)

    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByText('Bob')).toBeInTheDocument()
    expect(screen.getByText('Carlos')).toBeInTheDocument()
  })

  /**
   * Validates: Requirements 4.4
   * Clicking "Agregar Fila" calls onAddRow.
   */
  it('clicking "Agregar Fila" calls onAddRow', () => {
    const props = defaultProps()
    render(<ParticipantTable {...props} />)

    fireEvent.click(screen.getByText('Agregar Fila'))

    expect(props.onAddRow).toHaveBeenCalledOnce()
  })

  /**
   * Validates: Requirements 4.2
   * Double-clicking a row enters edit mode (shows input).
   */
  it('double-clicking a row enters edit mode', () => {
    render(<ParticipantTable {...defaultProps()} />)

    // No inline edit input initially
    expect(screen.queryByTestId('inline-edit-input')).not.toBeInTheDocument()

    // Double-click on the first participant name
    fireEvent.doubleClick(screen.getByText('Alice'))

    // Now the inline edit input should appear with the participant's name
    const input = screen.getByTestId('inline-edit-input') as HTMLInputElement
    expect(input).toBeInTheDocument()
    expect(input.value).toBe('Alice')
  })

  /**
   * Validates: Requirements 3.1
   * File input has accept=".xlsx" attribute for Excel filter.
   */
  it('file input has accept=".xlsx" attribute', () => {
    render(<ParticipantTable {...defaultProps()} />)

    const fileInput = screen.getByTestId('excel-file-input') as HTMLInputElement
    expect(fileInput).toHaveAttribute('accept', '.xlsx')
  })
})
