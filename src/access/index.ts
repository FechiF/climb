import type { Access, FieldAccess, PayloadRequest, Where } from 'payload'

export type Role = 'admin' | 'editor' | 'member'

export const hasRole = (user: PayloadRequest['user'], ...roles: Role[]): boolean =>
  Boolean(user && roles.includes((user as { role?: Role }).role as Role))

export type Position = 'geographer' | 'eb' | 'explo-team'

export const hasPosition = (user: PayloadRequest['user'], ...positions: Position[]): boolean => {
  const held = (user as { positions?: Position[] } | null | undefined)?.positions ?? []
  return positions.some((p) => held.includes(p))
}
export const canSeePlanned = (user: PayloadRequest['user']): boolean =>
  hasPosition(user, 'geographer', 'eb', 'explo-team')

export const isAdmin: Access = ({ req }) => hasRole(req.user, 'admin')
export const isEditor: Access = ({ req }) => hasRole(req.user, 'admin', 'editor')
export const isAdminField: FieldAccess = ({ req }) => hasRole(req.user, 'admin')

const notRestricted: Where = { restricted: { not_equals: true } }
const published: Where = { _status: { equals: 'published' } }

/** Signed-in members see non-restricted records; editors see everything. */
export const readUnrestricted: Access = ({ req }) => {
  if (hasRole(req.user, 'admin', 'editor')) return true
  return req.user ? notRestricted : false
}

/** As above, but members also only see published (reviewed) records. */
export const readPublished: Access = ({ req }) => {
  if (hasRole(req.user, 'admin', 'editor')) return true
  return req.user ? published : false
}

export const readPublishedUnrestricted: Access = ({ req }) => {
  if (hasRole(req.user, 'admin', 'editor')) return true
  return req.user ? { and: [published, notRestricted] } : false
}
