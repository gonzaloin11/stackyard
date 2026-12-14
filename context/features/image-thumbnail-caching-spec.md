# Image Thumbnail Caching & Fade-in

## Overview

Gallery thumbnails on `/items/images` are downloaded again on every visit and pop in abruptly. Make the browser cache them for a short time, and fade each image in once it has loaded.

## Problem

- `GET /api/items/[id]/file` (`src/app/api/items/[id]/file/route.ts`) signs a new R2 URL on every request (`createDownloadUrl` in `src/lib/r2.ts`, `X-Amz-Date` = now) and answers the 302 with `Cache-Control: private, no-store`.
- Every page load therefore costs, per image: one 302 from the app (session check + database lookup), then one full download from R2 under a URL the browser has never seen. Nothing is cached.
- Until the download finishes the card shows an empty placeholder, then the image appears all at once.
- The placeholder icon in `ImageCard` stays visible behind transparent PNGs and SVGs, since the image only covers it with its opaque pixels.

## Requirements

### Stable signed URLs

- `createDownloadUrl` signs with a time rounded down to a fixed step (e.g. 5 minutes) instead of now, so every request for the same key in that step gets the same URL. Check the presigner's `signingDate` option in the `@aws-sdk/s3-request-presigner` docs before using it.
- The URL must still be valid for at least the current `DOWNLOAD_URL_TTL_SECONDS` (300 s) after it is handed out: the expiry counts from the signing time, so raise `expiresIn` to step + TTL.
- Same key, same step: same URL (unit test with fake timers). Next step: different URL.

### Cache headers

- The 302 answers `Cache-Control: private, max-age=<seconds left in the step, minus a margin>`, never longer than the signed URL stays valid. Keep `private`: the answer depends on the session.
- Error answers (401, 404, 500) stay uncached.
- Check whether R2 sends a cache header on the object itself; if not, decide whether to store `Cache-Control` on upload (`PutObjectCommand`) for new objects. Existing objects keep their headers.
- The drawer's `FilePreview` and the Download button use the same route, so they benefit too; downloads must still save under the original name.

### Fade-in

- A small client component (e.g. `ItemThumbnail`) renders the `<img>` at `opacity-0` and switches to `opacity-100` with a 200 ms transition when it loads; `motion-reduce` skips the transition.
- It must handle an image that finished loading before hydration (check `img.complete` through a ref, not only `onLoad`).
- Once loaded, hide the placeholder icon, which also fixes it showing behind transparent images.
- On error, keep the placeholder (no broken-image icon).
- `ImageCard` stays a server component; only the thumbnail is client.

## Testing

- Unit tests for the rounded signing time, the longer `expiresIn` and the route's new `Cache-Control` (success and error answers).
- In the browser: load `/items/images`, reload, and check in the network panel that the 302 and the R2 image come from the cache within the step; images fade in; transparent PNG shows no icon behind it; reduced motion shows no fade.

## Out of scope

- Generated thumbnails (resizing on upload): separate feature.
- Caching for file (non-image) downloads beyond what the shared route gives.
