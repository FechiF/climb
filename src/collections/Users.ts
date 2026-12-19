import type { Access, CollectionConfig } from 'payload'
import { hasRole, isAdmin, isAdminField } from '../access'

const selfOrAdmin: Access = ({ req }) => {
  if (hasRole(req.user, 'admin')) return true
  return req.user ? { id: { equals: req.user.id } } : false
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    // Long sessions so members are not signed out in the field.
    tokenExpiration: 60 * 60 * 24 * 30,
    cookies: { secure: process.env.NODE_ENV === 'production', sameSite: 'Lax' },
  },
  admin: { useAsTitle: 'name' },
  access: {
    admin: ({ req }) => hasRole(req.user, 'admin', 'editor'),
    create: isAdmin,
    read: selfOrAdmin,
    update: selfOrAdmin,
    delete: isAdmin,
    unlock: ({ req }) => hasRole(req.user, 'admin'),
  },
  hooks: {
    beforeChange: [
      // The very first account becomes admin, otherwise nobody could manage roles.
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data
        const { totalDocs } = await req.payload.count({ collection: 'users', req })
        return totalDocs === 0 ? { ...data, role: 'admin' } : data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'member',
      saveToJWT: true,
      options: ['admin', 'editor', 'member'],
      access: { create: isAdminField, update: isAdminField },
    },
  ],
}
