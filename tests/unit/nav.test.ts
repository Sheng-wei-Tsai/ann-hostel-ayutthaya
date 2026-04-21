import { describe, it, expect } from 'vitest'
import { isActiveRoute } from '@/lib/nav'

describe('isActiveRoute', () => {
  it('matches root exactly when pathname is locale root', () => {
    expect(isActiveRoute('/en', '/')).toBe(true)
  })

  it('matches root with trailing slash on pathname', () => {
    expect(isActiveRoute('/en/', '/')).toBe(true)
  })

  it('does not match root when pathname has a path segment', () => {
    expect(isActiveRoute('/en/tours', '/')).toBe(false)
  })

  it('matches exact top-level route', () => {
    expect(isActiveRoute('/en/tours', '/tours')).toBe(true)
  })

  it('matches route for different locale', () => {
    expect(isActiveRoute('/th/tours', '/tours')).toBe(true)
  })

  it('matches zh locale route', () => {
    expect(isActiveRoute('/zh/coworking', '/coworking')).toBe(true)
  })

  it('activates parent when on a child route', () => {
    expect(isActiveRoute('/en/rooms/male-dorm', '/rooms')).toBe(true)
  })

  it('matches deep child route exactly', () => {
    expect(isActiveRoute('/en/rooms/male-dorm', '/rooms/male-dorm')).toBe(true)
  })

  it('does not match sibling child route', () => {
    expect(isActiveRoute('/en/rooms/male-dorm', '/rooms/female-dorm')).toBe(false)
  })

  it('does not match unrelated route', () => {
    expect(isActiveRoute('/en/tours', '/about')).toBe(false)
  })

  it('does not match partial prefix without slash boundary', () => {
    expect(isActiveRoute('/en/coworking', '/co')).toBe(false)
  })

  it('matches self-checkin route', () => {
    expect(isActiveRoute('/th/self-checkin', '/self-checkin')).toBe(true)
  })
})
