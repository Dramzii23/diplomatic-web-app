import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ExportControls from '../ExportControls'

function defaultProps(overrides: Partial<Parameters<typeof ExportControls>[0]> = {}) {
  return {
    onExportPDF: vi.fn(),
    onExportAllPDFs: vi.fn(),
    onGenerateStory: vi.fn(),
    onGenerateFeed: vi.fn(),
    batchProgress: null as { current: number; total: number } | null,
    hasParticipants: true,
    ...overrides,
  }
}

describe('ExportControls', () => {
  /**
   * Validates: Requirement 8.3
   * Shows progress indicator when batchProgress is provided.
   */
  it('shows progress indicator when batchProgress is provided', () => {
    render(
      <ExportControls {...defaultProps({ batchProgress: { current: 3, total: 10 } })} />
    )

    const progress = screen.getByTestId('batch-progress')
    expect(progress).toBeInTheDocument()
    expect(progress).toHaveTextContent('Procesando 3 de 10')
  })

  /**
   * Validates: Requirement 8.4
   * Shows "No hay participantes para exportar" when clicking export all with no participants.
   */
  it('shows "No hay participantes para exportar" when clicking export all with no participants', () => {
    const props = defaultProps({ hasParticipants: false })
    render(<ExportControls {...props} />)

    fireEvent.click(screen.getByTestId('export-all-pdfs-btn'))

    expect(screen.getByTestId('no-participants-msg')).toHaveTextContent(
      'No hay participantes para exportar'
    )
    expect(props.onExportAllPDFs).not.toHaveBeenCalled()
  })

  /**
   * Validates: Requirement 7.1
   * Calls onExportPDF when clicking "Exportar PDF".
   */
  it('calls onExportPDF when clicking "Exportar PDF"', () => {
    const props = defaultProps()
    render(<ExportControls {...props} />)

    fireEvent.click(screen.getByTestId('export-pdf-btn'))

    expect(props.onExportPDF).toHaveBeenCalledOnce()
  })
})
