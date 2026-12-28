/** Shared TypeScript types for the fitness tracker. */

export interface Exercise {
  id: string
  user_id: string
  name: string
  tags: string[]
  created_at: string
}

export interface RecordRead {
  id: string
  exercise_id: string
  user_id: string
  exercise_name: string
  recorded_at: string
  weight_unit_used: 'LB' | 'KG'
  distance_unit_used: 'MI' | 'KM' | null
  sets: Array<{ reps: number; weight: number }>
}

export interface PaginatedRecords {
  items: RecordRead[]
  total: number
  links: { next?: string; prev?: string } | null
}

export interface SetInput {
  reps: number
  weight: number
}

export interface ChartDatum {
  date: string
  weight: number | null
  reps: number | null
  /** The weight unit this datum was originally recorded in. */
  weight_unit: 'LB' | 'KG'
}
