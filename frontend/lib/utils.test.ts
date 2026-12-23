import { describe, it, expect } from 'vitest'
import { convertWeight, convertDistance, weightSymbol, isCardioExercise } from './utils'

describe('convertWeight', () => {
  it('returns the same value when units match (LB to LB)', () => {
    expect(convertWeight(185, 'LB', 'LB')).toBe(185)
  })

  it('returns the same value when units match (KG to KG)', () => {
    expect(convertWeight(84.1, 'KG', 'KG')).toBe(84.1)
  })

  it('converts LB to KG rounded to 1 decimal', () => {
    // 185 lbs / 2.20462 = ~83.9 kg (rounded to 1 dp)
    expect(convertWeight(185, 'LB', 'KG')).toBe(83.9)
  })

  it('converts KG to LB rounded to 1 decimal', () => {
    // 84.1 kg * 2.20462 = ~185.4 lbs (rounded to 1 dp)
    expect(convertWeight(84.1, 'KG', 'LB')).toBe(185.4)
  })

  it('converts zero correctly', () => {
    expect(convertWeight(0, 'LB', 'KG')).toBe(0)
  })

  it('handles negative values (edge case)', () => {
    expect(convertWeight(-10, 'LB', 'KG')).toBe(-4.5)
  })
})

describe('convertDistance', () => {
  it('returns the same value when units match (MI to MI)', () => {
    expect(convertDistance(5, 'MI', 'MI')).toBe(5)
  })

  it('returns the same value when units match (KM to KM)', () => {
    expect(convertDistance(8, 'KM', 'KM')).toBe(8)
  })

  it('converts MI to KM rounded to 1 decimal', () => {
    // 5 mi / 0.621371 = ~8.0 km (rounded to 1 dp)
    expect(convertDistance(5, 'MI', 'KM')).toBe(8.0)
  })

  it('converts KM to MI rounded to 1 decimal', () => {
    // 8 km * 0.621371 = 4.970968 → rounds to 5
    expect(convertDistance(8, 'KM', 'MI')).toBe(5)
  })

  it('converts zero correctly', () => {
    expect(convertDistance(0, 'MI', 'KM')).toBe(0)
  })
})

describe('weightSymbol', () => {
  it('returns lbs for LB unit', () => {
    expect(weightSymbol('LB')).toBe('lbs')
  })

  it('returns kg for KG unit', () => {
    expect(weightSymbol('KG')).toBe('kg')
  })
})

describe('isCardioExercise', () => {
  const cardioTags = ['cardio', 'running', 'cycling', 'walking', 'swimming', 'row', 'rowing', 'hiking']

  it('returns true for any cardio tag', () => {
    for (const tag of cardioTags) {
      expect(isCardioExercise([tag])).toBe(true)
    }
  })

  it('is case-insensitive', () => {
    expect(isCardioExercise(['Running'])).toBe(true)
    expect(isCardioExercise(['CARDIO'])).toBe(true)
    expect(isCardioExercise(['Swimming'])).toBe(true)
  })

  it('returns false for non-cardio tags', () => {
    expect(isCardioExercise(['chest', 'compound'])).toBe(false)
    expect(isCardioExercise(['legs', 'push'])).toBe(false)
  })

  it('returns false for empty array', () => {
    expect(isCardioExercise([])).toBe(false)
  })

  it('returns false for undefined', () => {
    expect(isCardioExercise(undefined)).toBe(false)
  })

  it('returns false for null-like inputs', () => {
    // @ts-expect-error testing null — TS allows this in runtime tests
    expect(isCardioExercise(null)).toBe(false)
  })
})
