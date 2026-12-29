import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ExerciseCard } from '../../components/ExerciseCard'

describe('ExerciseCard', () => {
  const base = {
    id: 'abc-123',
    name: 'Bench Press',
    tags: ['chest', 'compound'],
  }

  it('renders the exercise name', () => {
    render(<ExerciseCard {...base} />)
    expect(screen.getByText('Bench Press')).toBeInTheDocument()
  })

  it('renders a link to the exercise detail page', () => {
    const { container } = render(<ExerciseCard {...base} />)
    const link = container.querySelector('a')
    expect(link).toHaveAttribute('href', '/exercises/abc-123')
  })

  it('renders tag badges when tags provided', () => {
    render(<ExerciseCard {...base} />)
    expect(screen.getByText('chest')).toBeInTheDocument()
    expect(screen.getByText('compound')).toBeInTheDocument()
  })

  it('does not render tag section when no tags', () => {
    const { container } = render(<ExerciseCard id="x" name="Pushup" />)
    const badges = container.querySelectorAll('[class*="bg-secondary"]')
    expect(badges.length).toBe(0)
  })

  it('renders mini-chart area when weight history provided', () => {
    const weightHistory = [
      { date: '2025-01-01', weight: 135 },
      { date: '2025-01-08', weight: 140 },
      { date: '2025-01-15', weight: 142 },
    ]
    const { container } = render(<ExerciseCard {...base} weightHistory={weightHistory} />)
    // A link wrapping the card contains an SVG from Recharts
    const links = container.querySelectorAll('a')
    let svgFound = false
    for (const link of links) {
      if (link.querySelector('svg')) {
        svgFound = true
        break
      }
    }
    expect(svgFound).toBe(true)
  })

  it('shows latest weight value', () => {
    const weightHistory = [
      { date: '2025-01-01', weight: 135 },
      { date: '2025-01-08', weight: 140 },
    ]
    render(<ExerciseCard {...base} weightHistory={weightHistory} />)
    expect(screen.getByText(/140\s*l?b?s/i)).toBeInTheDocument()
  })

  it('does not render action buttons when no callbacks provided', () => {
    const { container } = render(<ExerciseCard {...base} />)
    expect(container.querySelector('button')).toBeNull()
  })

  it('renders edit and delete action buttons wired to the callbacks', () => {
    const onEditTags = vi.fn()
    const onDelete = vi.fn()
    render(<ExerciseCard {...base} onEditTags={onEditTags} onDelete={onDelete} />)

    fireEvent.click(screen.getByRole('button', { name: /edit tags for bench press/i }))
    expect(onEditTags).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: /delete bench press/i }))
    expect(onDelete).toHaveBeenCalledTimes(1)
  })
})
