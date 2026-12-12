# Tasks: make the published bin executable

- [x] 1. Add `scripts/make-bin-executable.mjs` and a `postbuild` script.
  Verify: `npm run build` leaves `dist/src/cli.js` executable on Unix.
- [x] 2. Run the installed bin in `test/package.test.ts` on Unix.
  Verify: `npm test` passes locally on Windows and in Linux CI.
- [x] 3. Merge, release `0.1.3`, and confirm the publish run is green.
  Verify: `npx pi-to-opencode@0.1.3 --help` works on Linux and Windows.
- [x] 4. Deprecate `0.1.0` and `0.1.2`.
  Verify: `npm view` shows the deprecation message.
