import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import EventManager from '../EventManager'

function defaultProps(overrides: Partial<Parameters<typeof EventManager>[0]> = {}) {
  return {
    events: ['Evento 1', 'Evento 2'],
    activeEvent: null as string | null,
    onEventChange: vi.fn(),
    onNewEvent: vi.fn(),
    onSaveEvent: vi.fn(),
    onDeleteEvent: vi.fn(),
    ...overrides,
  }
}

describe('EventManager', () => {
  /**
   * Validates: Requirements 2.2
   * Clicking "Nuevo Evento" shows the new event form with a text input.
   */
  it('clicking "Nuevo Evento" shows the new event form', () => {
    render(<EventManager {...defaultProps()} />)

    // Form should not be visible initially
    expect(screen.queryByPlaceholderText('Nombre del evento')).not.toBeInTheDocument()

    fireEvent.click(screen.getByText('Nuevo Evento'))

    // Now the input for the new event name should appear
    expect(screen.getByPlaceholderText('Nombre del evento')).toBeInTheDocument()
    expect(screen.getByText('Crear')).toBeInTheDocument()
    expect(screen.getByText('Cancelar')).toBeInTheDocument()
  })

  /**
   * Validates: Requirements 2.7
   * Clicking "Guardar" without an active event shows error message.
   */
  it('clicking "Guardar" without an active event shows error "No hay evento seleccionado"', () => {
    const props = defaultProps({ activeEvent: null })
    render(<EventManager {...props} />)

    fireEvent.click(screen.getByText('Guardar'))

    expect(screen.getByRole('alert')).toHaveTextContent('No hay evento seleccionado')
    expect(props.onSaveEvent).not.toHaveBeenCalled()
  })

  /**
   * Validates: Requirements 2.4
   * Selecting an event from dropdown calls onEventChange.
   */
  it('selecting an event from dropdown calls onEventChange', () => {
    const props = defaultProps()
    render(<EventManager {...props} />)

    fireEvent.change(screen.getByLabelText('Evento:'), { target: { value: 'Evento 2' } })

    expect(props.onEventChange).toHaveBeenCalledWith('Evento 2')
  })
})
