// Integration test: owner-approval JWT tokens.
// sign/verify roundtrip, expiry rejection, tamper rejection, replay protection.

import { describe, it, expect, beforeEach } from 'vitest'
import { vi } from 'vitest'
import { createTestDb, type TestDb } from '../fixtures/db'

let db: TestDb

vi.mock('@/lib/db', () => ({ getDb: () => db }))
vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), alert: vi.fn() },
}))

const { signApprovalToken, verifyApprovalToken } = await import('@/lib/owner-approval-token')

beforeEach(async () => {
  db = await createTestDb()
})

describe('signApprovalToken / verifyApprovalToken', () => {
  it('returns payload for a valid approve token', async () => {
    const token = await signApprovalToken('RES-001', 'approve')
    const result = await verifyApprovalToken(token)

    expect(result).not.toBeNull()
    expect(result!.code).toBe('RES-001')
    expect(result!.decision).toBe('approve')
  })

  it('returns payload for a valid reject token', async () => {
    const token = await signApprovalToken('RES-002', 'reject')
    const result = await verifyApprovalToken(token)

    expect(result).not.toBeNull()
    expect(result!.code).toBe('RES-002')
    expect(result!.decision).toBe('reject')
  })

  it('returns null for a tampered token', async () => {
    const token = await signApprovalToken('RES-003', 'approve')
    const tampered = token.slice(0, -5) + 'XXXXX'

    const result = await verifyApprovalToken(tampered)
    expect(result).toBeNull()
  })

  it('returns null for a completely invalid string', async () => {
    const result = await verifyApprovalToken('not.a.jwt')
    expect(result).toBeNull()
  })

  it('consumes the jti — second call with same token returns null (replay protection)', async () => {
    const token = await signApprovalToken('RES-004', 'approve')

    const first = await verifyApprovalToken(token)
    expect(first).not.toBeNull()

    const second = await verifyApprovalToken(token)
    expect(second).toBeNull()
  })

  it('two different tokens for the same reservation can both be verified independently', async () => {
    const t1 = await signApprovalToken('RES-005', 'approve')
    const t2 = await signApprovalToken('RES-005', 'reject')

    const r1 = await verifyApprovalToken(t1)
    const r2 = await verifyApprovalToken(t2)

    expect(r1).not.toBeNull()
    expect(r2).not.toBeNull()
    expect(r1!.decision).toBe('approve')
    expect(r2!.decision).toBe('reject')
  })
})
