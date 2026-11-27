# Brain Rot Assessment

An interactive web app that turns a data science project on short-form video habits and cognitive decay into a
personalised assessment. Users answer 10 questions; a **Random Forest trained on your dataset** predicts which
cognitive-decay group their habits resemble, and the app explains the result.

> **Educational tool, not a medical diagnosis.** It compares self-reported habits with patterns in one dataset.

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Framer Motion, Lucide Icons |
| Backend | Python, FastAPI, Pydantic |
| ML | scikit-learn (Pipeline + RandomForest), pandas, NumPy, Joblib |

## What the data analysis found (and what it changed)

1. **Six columns define the label.** Using attention span, working memory, task-switch latency, attention retention,
   brain-fog score and dopamine-burnout index, a Random Forest reaches **99.8%** accuracy. That is target leakage:
   those are the outcome measurements, and nobody can type them into a questionnaire. They are excluded.
2. **Habits alone still predict the tier well.** With only things a person can report, 5-fold CV accuracy is ~88%.
3. **`gender` was dropped.** Removing it changed CV accuracy from 0.8788 to 0.8780 (noise), so it is an unnecessary
   sensitive question. `participant_id` is dropped too.
4. **Final 10 features:** platform, daily short-form hours, total screen time, scroll sessions/day, typical clip
   length, swipes/minute, minutes scrolling in bed, sleep hours, multitasking score, age.

### Model results (held-out 20% test split, 1,800 records, from `backend/artifacts/metrics.json`)

| Metric | Value |
|---|---|
| Accuracy | **86.4%** (majority-class baseline 42.9%) |
| Macro F1 / Balanced accuracy | 0.819 / 0.837 |
| Recall per group | Normal 90%, Mild 84%, Severe 85%, Acute 76% (only 21 test cases) |

Hyper-parameters (`min_samples_leaf=3`, `max_features=0.5`, 300 trees) were picked by 3-fold CV on the **training**
split only; the test split was evaluated once. These numbers are lower than the 91.2% in your notebook. The notebook
cell that defines `X` was not in the file, so I can't confirm why, but the notebook also evaluated on a deliberately
"dirtied" copy of the data, and this model uses a stricter, leakage-free feature set. Re-running training regenerates
every number; the app only ever displays what `metrics.json` contains.

## Architecture

```
brain-rot-assessment/
├── data/                       your CSV + original notebook
├── backend/
│   ├── app/
│   │   ├── config.py           features, bounds, tiers: single source of truth
│   │   ├── preprocessing.py    cleaning + sklearn Pipeline (imputer + one-hot + Random Forest)
│   │   ├── schemas.py          Pydantic validation (bounds, enums, no extra fields)
│   │   ├── model_service.py    loads model, predicts, "what-if" drivers
│   │   ├── insights.py         habit comparison, summary, recommendations
│   │   └── main.py             FastAPI app (CORS, rate limit, headers, error handlers)
│   ├── training/train.py       train + evaluate + export artifacts
│   ├── artifacts/              model.joblib, metrics.json, reference_stats.json
│   └── tests/                  pytest suite (pipeline + API)
└── frontend/src/
    ├── components/             Landing, Questionnaire, inputs, Analyzing, Results, ui
    └── lib/                    api client, question definitions, severity colours
```

**No train/serve skew:** the imputer and one-hot encoder are inside the saved sklearn `Pipeline`, fitted on the
training split only. A user's answers go through exactly the same object that was trained.

**API**

| Endpoint | Purpose |
|---|---|
| `POST /api/predict` | Validated answers → prediction, probabilities for all 4 groups, habit comparison, drivers, recommendations |
| `GET /api/model-info` | Real evaluation metrics, confusion matrix, excluded features |
| `GET /api/health` | Liveness + whether the model loaded |
| `GET /api/docs` | Interactive OpenAPI docs |

**How the personalised parts work (all honest about their origin):** probabilities are the Random Forest's tree-vote
shares. "What shaped your result" is a what-if check using the model (swap one answer for the typical value, see how
the expected tier moves). Habit percentiles use descriptive statistics of the dataset. Recommendations are transparent
rules over your own answers, not model output.

**Why not Plotly?** Plotly.js adds ~3 MB to the bundle. The charts here (probability bars, percentile markers,
confusion-matrix heat-map) are simple, so they are drawn with Framer Motion and CSS, which stays faster and matches the
design system exactly. The training notebook can keep using Plotly.

**Simpler alternatives** if you ever want less infrastructure: a single FastAPI service serving Jinja + htmx
(no Node build), or exporting the model to ONNX and running it in the browser (no backend, but harder to test and the
dataset statistics would ship to the client). The React + FastAPI split chosen here gives the best design control and a
clean, testable ML API.

## Run locally on Windows with VS Code

Prerequisites: [Python 3.10+](https://www.python.org/downloads/) (tick *Add python.exe to PATH*), [Node.js 18+](https://nodejs.org/), VS Code with the *Python* extension.

1. Open the `brain-rot-assessment` folder in VS Code (**File → Open Folder**), then open a terminal (**Ctrl+`**, PowerShell).
2. **Backend**
   ```powershell
   cd backend
   py -m venv ..\.venv
   ..\.venv\Scripts\Activate.ps1
   pip install -r requirements-dev.txt
   python -m training.train          # ~1 min; recommended so the model matches your scikit-learn version
   uvicorn app.main:app --reload --port 8000
   ```
   If PowerShell blocks activation: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
   In VS Code press **Ctrl+Shift+P → Python: Select Interpreter** and pick `.venv`.
3. **Frontend** (second terminal)
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
4. Open **http://localhost:5173**. Vite proxies `/api` to the API on port 8000.

Shortcut: **Terminal → Run Task → Run everything** starts both servers (after step 2's `pip install` and training).

## Tests

```powershell
cd backend
pytest -v
```
The suite trains a small model into a temp folder (your real artifacts are untouched) and checks: no leaky columns, cleaning
of duplicates/outliers, imputation and unknown-category handling, probabilities summing to 1 in tier order, service output
equal to the raw pipeline output, heavy-use profile scoring above light-use, honest metrics, bounds covering the dataset,
and the API (200s, 422 validation errors for missing / out-of-range / wrong-type / extra / inconsistent fields,
`no-store` headers, 503 when the model is missing).

## Deployment

**Option A: one container (simplest).** The `Dockerfile` builds the React app, trains the model inside the image, and
serves everything from FastAPI.
- *Render:* push to GitHub → **New → Web Service → Docker** (a `render.yaml` is included). Set nothing else.
- *Railway / Fly.io / Azure Container Apps* also work: the container listens on `$PORT` (default 8000).
- Locally: `docker build -t brain-rot . && docker run -p 8000:8000 brain-rot` → http://localhost:8000

**Option B: split hosting.** Frontend on Vercel/Netlify (root `frontend`, build `npm run build`, output `dist`,
env `VITE_API_URL=https://your-api.example.com`). Backend on Render/Railway (build: `pip install -r requirements.txt && python -m training.train`,
start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, root `backend`) with `ALLOWED_ORIGINS=https://your-frontend.example.com`.

| Env var | Default | Meaning |
|---|---|---|
| `ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | CORS allow-list (comma separated) |
| `RATE_LIMIT_PER_MIN` | `60` | Predictions per client IP per minute (in-memory; use a gateway limiter when scaling to several instances) |
| `VITE_API_URL` | empty | API origin for split hosting |

## Privacy and security

- Answers exist only in the browser's memory and in the request body. The API **does not write or log them**, and sends `Cache-Control: no-store`.
- Strict Pydantic validation (types, bounds, enum platforms, no unknown fields, no NaN/Infinity, cross-field checks).
- CORS allow-list, per-IP rate limit, security headers, generic error messages (no stack traces to clients).
- Behind a proxy all clients may share one IP for rate limiting; configure the proxy accordingly.

## Limitations

- The model reproduces relationships in **one dataset** whose labels come from cognitive measurements; it has not been clinically validated.
- Inputs are self-estimates (e.g. swipe speed, multitasking), noisier than measured data.
- The most severe group has few examples (105 of 9,000), so its predictions are the least stable.
- Training ages are 16–55; answers outside the observed ranges trigger an on-screen warning.
- Random Forest probabilities are tree-vote shares, not calibrated clinical probabilities.

## Retraining

Replace `data/short_form_brain_rot_cognitive_decay.csv` (same columns) and run `python -m training.train`
(`--no-tune` skips the small CV search, `--trees N` sets forest size).
