import { randomUUID } from 'node:crypto'
import type { Field, FieldHook } from 'payload'

/**
 * On duplicate, Payload passes the SOURCE document as `originalDoc` with operation
 * 'create', so a create must never reuse an existing value.
 */
export const stableUuid: FieldHook = ({ operation, originalDoc }) =>
  (operation === 'update' && originalDoc?.uuid) || randomUUID()

/** Permanent identifier, set by the server only. Values sent by clients are ignored. */
export const uuidField: Field = {
  name: 'uuid',
  type: 'text',
  unique: true,
  index: true,
  admin: { readOnly: true, position: 'sidebar' },
  hooks: {
    // Replaces Payload's default for unique text, which appends " - Copy".
    beforeDuplicate: [() => null],
    beforeChange: [stableUuid],
  },
}
