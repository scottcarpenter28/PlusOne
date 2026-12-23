import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MiniChart } from '../../components/MiniChart'

vi.mock('@/hooks/useProfile', () => ({
  useUserProfile: vi.fn(() => ({ weight_unit: 'LB', distance_unit: 'MI' })),
}))

const data = [
  { date: '2025-01-01', weight: 135 },
  { date: '2025-01-08', weight: 140 },
  { date: '2025-01-15', weight: 142 },
]

describe('MiniChart', () => {
  it('renders an area chart when given data', () => {
    const { container } = render(<MiniChart data={data} />)
    const wrapper = container.querySelector('.recharts-responsive-container')
    expect(wrapper).toBeInTheDocument()
  })

  it('shows placeholder text when no data provided', () => {
    render(<MiniChart data={[]} />)
    expect(screen.getByText('No data')).toBeInTheDocument()
  })

  it('applies custom height prop', () => {
    const { container } = render(<MiniChart data={data} strokeColor="#4ade80" height={120} />)
    const wrapper = container.querySelector('.recharts-responsive-container')
    expect(wrapper).toHaveAttribute('style', 'width: 100%; height: 120px; min-width: 0px;')
  })

  it('renders chart with cardio tags (triggers km unit in formatValue)', () => {
    const cardioData = [
      { date: '2025-01-01', weight: 3.2 },
      { date: '2025-01-08', weight: 4.5 },
    ]
    const { container } = render(<MiniChart data={cardioData} tags={['running']} />)
    const wrapper = container.querySelector('.recharts-responsive-container')
    expect(wrapper).toBeInTheDocument()
  })

  it('shows placeholder for cardio data with no points', () => {
    render(<MiniChart data={[]} tags={['swimming']} />)
    expect(screen.getByText('No data')).toBeInTheDocument()
  })
})
