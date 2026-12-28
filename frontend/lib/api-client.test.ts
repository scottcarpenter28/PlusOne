/**
 * Tests for lib/api-client — the app's network boundary.
 * Stubs global fetch to pin the wire contract: URL, method, auth header, body.
 */

import { describe, it, expect, vi, afterEach } from 'vitest'
import { updateExercise, deleteExercise, updateRecord, deleteRecord } from './api-client'

afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

describe('updateExercise', () => {
  it('sends PATCH to /api/exercises/{id} with the tags payload and auth header', async () => {
    sessionStorage.setItem('fitness-tracker-token', 'test-token')

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            id: 'abc',
            user_id: 'u1',
            name: 'Bench Press',
            tags: ['chest', 'compound'],
            created_at: '2025-01-01T00:00:00Z',
          }),
      }),
    )

    const result = await updateExercise('abc', ['chest', 'compound'])

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/exercises/abc',
      expect.objectContaining({
        method: 'PATCH',
        headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
        body: JSON.stringify({ tags: ['chest', 'compound'] }),
      }),
    )
    expect(result.tags).toEqual(['chest', 'compound'])
  })
})

describe('deleteExercise', () => {
  it('sends DELETE to /api/exercises/{id}', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ id: 'abc', deleted_count: 3 }),
      }),
    )

    const result = await deleteExercise('abc')

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/exercises/abc',
      expect.objectContaining({ method: 'DELETE' }),
    )
    expect(result).toEqual({ id: 'abc', deleted_count: 3 })
  })
})

describe('updateRecord', () => {
  const mockRecord = {
    id: 'rec1',
    exercise_id: 'ex1',
    user_id: 'u1',
    exercise_name: 'Bench Press',
    recorded_at: '2025-01-15T12:00:00',
    weight_unit_used: 'LB',
    distance_unit_used: null,
    sets: [{ reps: 5, weight: 135 }],
  }

  it('sends PATCH to the record URL with the update payload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockRecord),
      }),
    )

    const result = await updateRecord('ex1', 'rec1', {
      weight_unit_used: 'KG',
      sets: [{ reps: 5, weight: 80 }],
    })

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/exercises/ex1/records/rec1',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ weight_unit_used: 'KG', sets: [{ reps: 5, weight: 80 }] }),
      }),
    )
    expect(result.id).toBe('rec1')
  })
})

describe('deleteRecord', () => {
  it('resolves on the backend 204 no-content response without parsing a body', async () => {
    // A real 204 response has an empty body — Response.json() rejects on it.
    // This pins the trap: api-client must not call res.json() for 204.
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 204,
        json: () => Promise.reject(new SyntaxError('Unexpected end of JSON input')),
      }),
    )

    await expect(deleteRecord('ex1', 'rec1')).resolves.toBeUndefined()

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/exercises/ex1/records/rec1',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('throws with the backend status when the request fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        text: () => Promise.resolve('{"detail":"Record not found"}'),
        json: () => Promise.reject(new Error('no body on errors')),
      }),
    )

    await expect(deleteRecord('ex1', 'missing')).rejects.toThrow(/API error 404/)
  })
})
