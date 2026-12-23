//plugins/ph-admin-areas/slugs.ts
export type AreaLevel = 'region' | 'province' | 'locality' | 'barangay'
export type AreaSlugs = Record<AreaLevel, string>

export const defaultSlugs: AreaSlugs = {
  region: 'regions',
  province: 'provinces',
  locality: 'localities',
  barangay: 'barangays',
}
export const resolveSlugs = (o?: Partial<AreaSlugs>): AreaSlugs => ({ ...defaultSlugs, ...o })

export const GEOMETRY_TABLE = 'admin_area_geometries'
