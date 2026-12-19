# Philippine Administrative Areas

## Description

The data for this plugin was sourced from https://data.bettergov.ph/datasets/23/resources/424.

## Four collections:

`regions`, `provinces`, `localities`, `barangays`.

- Each has a unique `pcode`, a disambiguated `label` (so "Poblacion" isn't ambiguous in dropdowns), the full original `properties` as JSON, and denormalized ancestors.
- Polygons live in a sidecar PostGIS table, `admin_area_geometries`. Payload has no polygon field type, and a sidecar keeps big geometry out of every API read.

## What shaped the design:

1. **The LGU level is split across 5 files** (municipalities, component cities, HUCs, independent component cities, SGA) and gets merged into `localities` with a `type`.
2. **Use `ADM*_PCODE` as the key, not `psgc_id`.** They differ for HUCs: Angeles City has `ADM3_PCODE` `PH0305401` but `psgc_id` `PH0330100`. The barangay hierarchy uses the ADM codes.
3. **Quirks handled:**
   - NCR "provinces" are districts (`mm_district`), so `provinces.type` includes `district`.
   - "City of Isabela (not a province)" is an ADM2-level city with no province, so it becomes a locality with `province = null`.
   - The BARMM Special Geographic Area is a pseudo-province with pseudo-municipality children.
4. **Non-administrative areas** (Mt. Apo NP, forest lands, and so on) are stored in `barangays` with `kind: 'non_administrative'`, parented to the LGU named in their `ADM3_PCODE`. Mt. Apo is then just three coverage rows: Davao City, Kidapawan, and Magpet.
5. **Rows are never deleted.** PSGC changes over time. I believe the BARMM SGA in particular has been reorganized since your 2023-10-24 snapshot, but verify that. Mountains reference these rows, so missing rows can only be flagged `isActive: false` (opt-in).

## Rollout

bash

```bash
pnpm add stream-json stream-chain
pnpm add -D @types/stream-json

# 1. add phAdminAreasPlugin() to payload.config.ts plugins
# 2. pnpm payload migrate:create admin_areas
#    -> in the generated file: import { createGeometryTable, dropGeometryTable } from the plugin,
#       call createGeometryTable(db) at the end of up(), dropGeometryTable(db) in down()
# 3. pnpm payload migrate
# 4. ADMIN_AREAS_DIR=./data/better-gov pnpm payload run scripts/ingest-admin-areas.ts
```

### Things to check

- **Old `province`/`region` text columns:** the migration will drop them. If Mountains already has real data, tell me and I'll write a one-off script that maps those names onto province rows, so coverage is prefilled.
- **Schema push in dev:** Payload's dev schema push may try to drop the unmanaged `admin_area_geometries` table. Use `push: false` and migrations, or declare the table via `beforeSchemaInit`.
- **API assumptions:** I wrote against Payload 3 and haven't run any of this. Please confirm your version on these points:
  - `defaultPopulate`
  - `select` on `find`
  - `payload.db.pool` (used for raw SQL)
- **Truncated uploads:** your files were excerpts, so I only saw 3 of the 6 `unresolved.geojson` features and none of the SGA barangay parentage. Barangays that can't find their locality are still ingested with `locality: null` and listed in the report's `problems`. Run it and send me that list.
- **Runtime:** the ingester streams files, so memory stays small. At concurrency 8, 42k Local-API writes will probably take on the order of 10 to 20 minutes. I haven't measured it.
- **Serving polygons:** don't send raw barangay polygons to clients. Generate PMTiles from this table for maps.
- **Data license:** check the license and attribution terms of the better-gov / NAMRIA data before publishing anything derived from it.
- **Protected areas:** permits often come from DENR/PAMB protected-area rules, which don't map cleanly to LGUs. The non-administrative rows approximate this, but a separate `protectedAreas` collection may be worth it later.
