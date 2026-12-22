# photo-metadata

Payload 3 plugin: keeps capture time, coordinates and uploader for image uploads.

## Install
1. Copy this folder to `src/plugins/photo-metadata`.
2. `pnpm add exifr`
3. Remove any `takenOn`, `location` or `uploadedBy` fields and old metadata hooks from the collection.
4. Register it:

```ts
import { photoMetadataPlugin } from './plugins/photo-metadata'

plugins: [photoMetadataPlugin({ collections: ['media'], defaultOffset: '+08:00' })]
```

5. `pnpm payload migrate:create`, `migrate`, `generate:types`.

## Privacy
- EXIF is stripped from stored files only if the collection re-encodes them
  (`resizeOptions` / `formatOptions`). The plugin does not strip it. Check every size.
- `canRead` hides fields, not the photo. Local API calls need `overrideAccess: false`.

## Limits
- Phones and chat apps may remove GPS before upload.
- WebP metadata is not read. No backfill for files already stripped.

## Test
- Geotagged JPEG: time and coordinates filled; stored files have no EXIF.
- No GPS: uploads normally.
- Replace the file: old metadata is replaced or cleared.
- Crop or focal point change: metadata unchanged.
- Logged out: no `location` or `uploadedBy` in API responses.
