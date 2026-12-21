# Decision Compass

A browser-local weighted decision-making workspace. Includes editable options and criteria, normalized priority weights, live rankings, sensitivity analysis, a decision history, and text summary export.

## Run locally

Open `dist/index.html` in your browser, or run `python -m http.server 8000 --directory dist` from the repository root and visit `http://localhost:8000`.

## Tests

Run `node tests/test.cjs` from the repository root. No third-party dependencies are required.

## Data and privacy

Decision data is stored locally in the browser using localStorage. This repository contains application source and illustrative example data, not your saved decisions. The original hosted site remains independent of this repository. If you deploy elsewhere, configure private access on that host.
