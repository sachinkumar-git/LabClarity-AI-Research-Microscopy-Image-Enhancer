<div align="center">

# LabClarity AI

**Microscopy image restoration with measured results and a full audit trail.**

React 19 · Express 5 · FastAPI · MongoDB · PyTorch (optional)

</div>

<br>

![LabClarity AI overview](docs/screenshots/overview.png)

Microscopy images often come out noisy, blurred or low in contrast. AI restoration can improve them, but it can also suppress or invent structure. **LabClarity AI** lets researchers upload micrographs, get a measured diagnosis of what is wrong, run restoration pipelines built from deep-learning models and classical methods, and compare the results using quality metrics. Every result keeps a reproducible record of exactly how it was produced.

---

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/enhance.png" alt="Enhance workspace"></td>
    <td width="50%"><img src="docs/screenshots/compare.png" alt="Pipeline comparison"></td>
  </tr>
  <tr>
    <td><b>Enhance</b>: upload, automatic noise/blur/contrast analysis and a recommended pipeline with its reasons</td>
    <td><b>Compare</b>: several pipelines on one image, sharing one synchronised zoom and pan</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/run-detail.png" alt="Run detail with quality metrics"></td>
    <td><img src="docs/screenshots/dashboard.png" alt="Dashboard"></td>
  </tr>
  <tr>
    <td><b>Run detail</b>: before/after slider, PSNR/SSIM and no-reference metrics, audit trail</td>
    <td><b>Dashboard</b>: projects, runs, success rate, runs per day, operation usage and model performance</td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/batch-dark.png" alt="Batch comparison in dark mode"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><b>Batch processing</b> (dark theme): images × pipelines run in a background queue with live progress and PDF reports</td>
  </tr>
</table>

<sub>Screenshots are taken from the running application, using the bundled synthetic fluorescence sample.</sub>

---

## Key features

- **Diagnosis before treatment.** Each upload is measured for noise, sharpness, contrast and dynamic range. A rule-based recommender then suggests a pipeline and explains why.
- **Composable restoration pipelines.** Chain denoising (non-local means, total variation, SCUNet), deblurring (Richardson–Lucy, unsharp mask), super-resolution (Real-ESRGAN, SwinIR, bicubic) and contrast steps (CLAHE, percentile stretch). Large images are processed in overlapping tiles so no seams appear.
- **Side-by-side comparison.** Run up to six pipelines on the same image, inspect them in one shared viewport with slider, side-by-side and difference views, and rank them in a metrics table.
- **Quality you can quantify.** Reports PSNR/SSIM against the input or an optional ground-truth reference, plus no-reference metrics. Metrics that would mislead, such as fidelity scores after contrast remapping, are flagged.
- **Scientific audit trail.** Originals are stored read-only and fingerprinted with SHA-256, and re-verified before every run. Each result records models, weight checksums, parameters, timings and software versions. Run, batch and project reports export as PDF.
- **Private, hardened accounts.** Session-based sign-in with per-user data isolation, CSRF and Host-header protection, rate limits and checks on upload content.

---

## Technology stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, React Router 7, Vite 8, Tailwind CSS 4, Motion, Lucide icons |
| **API gateway** | Node.js 22, Express 5, Mongoose, Multer, PDFKit, Helmet, express-rate-limit |
| **Database** | MongoDB |
| **AI service** | Python, FastAPI, Uvicorn, NumPy, SciPy, scikit-image, Pillow, tifffile |
| **Deep learning** (optional) | PyTorch + spandrel: Real-ESRGAN, SwinIR, SCUNet |
| **Testing** | Vitest, Node test runner, pytest |

**Architecture:** the browser talks to the React app, which proxies `/api` to the Express gateway. The gateway owns authentication, validation, storage, the job queue and reports. It calls the Python AI service over internal HTTP, authenticated with a shared token.

---

## Getting started

**Prerequisites:** Node.js ≥ 22.9, Python ≥ 3.12, and MongoDB (or use the in-memory option below). The setup scripts are written for Windows PowerShell.

```powershell
# 1. One-time setup: Python venv, npm packages, and local config files with a generated shared token
powershell -ExecutionPolicy Bypass -File scripts\setup-local.ps1

# 2. Start the AI service, API gateway and frontend (one window each)
powershell -ExecutionPolicy Bypass -File scripts\start-all.ps1 -Open
```

Open **http://localhost:5173** and create an account.

| Option | How |
|---|---|
| No MongoDB installed | Add `-InMemory` to `start-all.ps1` for a throwaway database |
| Ports already in use | `setup-local.ps1 -GatewayPort 5050 -AiPort 8010 -WebPort 5180` |
| Deep-learning models | `setup-local.ps1 -InstallTorch`, then add weights as described in [`backend/ai-service/weights/README.md`](backend/ai-service/weights/README.md). Without them, classical methods and the bicubic baseline still work. |

**Configuration.** Each service reads its own env file, created from the matching template by `setup-local.ps1`:
`backend/api-gateway/.env.example` (MongoDB, auth, limits), `backend/ai-service/.env.example` (shared token, port) and `frontend/.env.example` (dev server and API proxy). The root [`.env.example`](.env.example) maps them out. Never commit the generated `.env` files.

**Tests**

| Suite | Run from | Command |
|---|---|---|
| Frontend | `frontend/` | `npm test` |
| API gateway | `backend/api-gateway/` | `npm test` (uses an in-memory MongoDB) |
| AI service | `backend/ai-service/` | `.venv\Scripts\python -m pytest` |
| 150-line rule | repository root | `node scripts/check-lines.mjs` |

---

## Project structure

```
├── frontend/                 React SPA
│   └── src/
│       ├── pages/            Route-level pages (lazy-loaded)
│       ├── components/       UI by feature: lab, compare, batch, run, dashboard, layout …
│       ├── hooks/ context/   Data fetching, auth, settings, model catalogue
│       └── styles/           Design tokens and motion
├── backend/
│   ├── api-gateway/          Express (MVC): routes, controllers, services, models, middleware
│   └── ai-service/           FastAPI: pipeline operators, quality metrics, model registry
├── scripts/                  Windows setup / start scripts, line-count check
└── docs/screenshots/         README images
```

---

## Author

**Sachin Kumar** · [GitHub @sachinkumar-git](https://github.com/sachinkumar-git)

<sub>LabClarity AI is a research tool. AI output can contain hallucinated structures; always validate against the original data before drawing scientific conclusions.</sub>
