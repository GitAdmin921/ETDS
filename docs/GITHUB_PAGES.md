# ETDS on GitHub Pages

The Pages build is a standalone dashboard preview. It runs in the browser and
uses clearly labelled simulated readings. No local server is needed to view it.
The live API, database, and Arduino bridge are not hosted by GitHub Pages.
For actual device readings, run the existing backend and bridge as described in
`METER_MONITORING.md`.

## Publish

1. In the ETDS repository, open **Settings → Pages** and choose **GitHub Actions**
   as the source.
2. Commit and push the frontend changes, lockfile, and
   `.github/workflows/pages.yml` on `redesign/visual-overhaul`.
3. Open **Actions → Publish ETDS preview**. After it succeeds, the deployment
   link appears in the workflow run and under **Settings → Pages**.

Future pushes to that branch which change the frontend or workflow rebuild and
publish the preview automatically. The workflow does not change `main`.
Pages sites may be publicly visible. Keep `.env`, device data, and private
coordinates out of commits.

The regular local build remains available for the live workspace. The Pages
workflow alone enables the standalone preview.
