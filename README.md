# WizzLabs

Jithin Rishi’s 3D museum and portrait portfolio, built with Vite and Three.js.

Use Node.js 22.12+ and run `npm install`, then `npm run dev`.

## Cloudflare Pages

Run `npm run build` on `main`. Vite generates `dist/`. The postbuild step copies the same files to `out/` for compatibility with the previous Next.js export directory.

## Testing

Run `npm test` with Microsoft Edge installed. The suite checks navigation, controls, contact links and portrait and landscape layouts.
