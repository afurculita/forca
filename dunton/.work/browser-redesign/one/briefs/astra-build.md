# For Astra only (read before the shared build brief below)

- Your sandbox cannot start a browser, so you cannot run `verify`, `measure`, `reach` or `gone`. Do not try.
  After you finish, a separate checker runs them on your files and fixes only mechanical errors (script errors,
  API misuse, tag or key spelling, file names). Anything that changes what a person sees or reads comes back to
  you in `views/<cluster>/CHECK-astra.md`.
- You can still check syntax: run `node --check <file>` on every JS file you write.
- Estimate Heft by hand from `briefs/digest/budgets.md` while you build, and stay inside the budgets.
- When done, write `views/<cluster>/BUILD-astra.md` (at most 60 lines): the files, every view and state id you
  registered, each setting moment and its `.paths.js`, your Heft estimate per view at rest and at its busiest,
  and anything you could not build.
- Write only your own files: `views/<cluster>/*.g.*`, `views/_shared/astra.<cluster>.*`, `BUILD-astra.md`,
  and new request blocks appended to `core/REQUESTS.md`.

---

