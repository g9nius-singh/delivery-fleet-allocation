# Delivery Fleet Allocation Engine

A full-stack Resource Allocation Engine for the **Delivery Fleet** domain — optimally assigns trucks to delivery orders across Chicago using three distinct algorithms.

## Tech Stack

| Layer    | Technology                              |
|----------|-----------------------------------------|
| Frontend | React 18, React-Leaflet, Recharts, Axios |
| Backend  | FastAPI, Uvicorn                         |
| Algorithms | NumPy, SciPy (`linear_sum_assignment`) |
| Map tiles | OpenStreetMap (free, no API key)        |

---

## Prerequisites

| Tool | Version | Download |
|------|---------|----------|
| Python | 3.10 or 3.11 | https://www.python.org/downloads/ |
| Node.js + npm | 18 LTS or 20 LTS | https://nodejs.org/ |

> **Windows note:** When installing Python, check **"Add Python to PATH"** in the installer.  
> When installing Node.js, the installer adds `node` and `npm` to PATH automatically.

---

## Quick Start

### Step 1 — Start the backend

Open a terminal in the project root:

```bash
cd backend

# Create and activate a virtual environment
python -m venv venv

# Windows PowerShell
venv\Scripts\Activate.ps1
# Windows Command Prompt
venv\Scripts\activate.bat
# macOS / Linux
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Start FastAPI server
uvicorn main:app --reload --port 8000
```

The API is now running at `http://localhost:8000`.  
Interactive docs: `http://localhost:8000/docs`

### Step 2 — Start the frontend (new terminal)

```bash
cd frontend
npm install
npm start
```

The UI automatically opens at `http://localhost:3000`.

### Step 3 — Use the application

1. The map loads with 8 trucks (blue circles) and 15 delivery orders (coloured by priority).
2. Click **Run All Algorithms** — all three algorithms run simultaneously.
3. Dashed lines on the map show each algorithm's assignments (toggle per-algorithm visibility in the sidebar).
4. Switch to **Algorithm Comparison** for side-by-side metrics tables and bar charts.
5. Open **Analysis** for a written breakdown of algorithm design and trade-offs.
6. Use **Add Truck** / **Add Order** to add random resources and re-run.

---

## Running Tests

```bash
cd backend
# make sure the venv is activated
pytest tests/ -v
```

Expected output: all tests pass, covering utility functions, hard constraints, algorithm correctness, metrics integrity, and full integration tests on sample data.

---

## Project Structure

```
.
├── backend/
│   ├── main.py                   # FastAPI app & endpoints
│   ├── models.py                 # Pydantic data models (Truck, Order, Assignment)
│   ├── requirements.txt
│   ├── algorithms/
│   │   ├── base.py               # Haversine distance + metrics helpers
│   │   ├── greedy.py             # Greedy (Nearest First)
│   │   ├── hungarian.py          # Hungarian / Kuhn-Munkres (Iterative)
│   │   └── custom_heuristic.py   # Priority-Score Heuristic
│   ├── data/
│   │   └── sample_data.py        # 8 trucks + 15 orders (Chicago metro)
│   └── tests/
│       └── test_algorithms.py    # pytest test suite
└── frontend/
    ├── package.json
    ├── public/
    │   └── index.html
    └── src/
        ├── App.jsx               # Main app + state management
        ├── App.css
        ├── index.js
        ├── api/client.js         # Axios API helpers
        └── components/
            ├── MapView.jsx           # Leaflet map
            ├── AlgorithmComparison.jsx  # Side-by-side metrics + charts
            └── MetricsDisplay.jsx    # Quick stats sidebar
```

---

## Data Model

### Truck
| Field            | Description                                   |
|------------------|-----------------------------------------------|
| `id`             | Unique identifier (e.g., `T001`)              |
| `location`       | `{lat, lng, address}`                         |
| `capacity_kg`    | Maximum payload in kg                         |
| `vehicle_type`   | `standard` / `refrigerated` / `heavy`         |
| `available_from` | Shift start time (HH:MM)                      |
| `available_until`| Shift end time (HH:MM)                        |

### DeliveryOrder
| Field                  | Description                                  |
|------------------------|----------------------------------------------|
| `id`                   | Unique identifier (e.g., `O005`)             |
| `delivery_location`    | `{lat, lng, address}`                        |
| `weight_kg`            | Order weight in kg                           |
| `priority`             | 1 (low) → 4 (urgent)                         |
| `time_window_start/end`| Delivery window (HH:MM)                      |
| `requires_refrigeration` | Boolean — cold-chain constraint             |

---

## Algorithms

### Greedy — Nearest First
Sort orders by priority (desc) then deadline (asc). For each order, pick the closest available truck that satisfies all hard constraints. Multiple orders may be packed on one truck up to capacity.

**Complexity:** O(n·m) where n = orders, m = trucks.

### Hungarian — Global Optimal (Iterative)
Build a distance cost matrix (trucks × orders), set infeasible pairs to ∞, and run `scipy.optimize.linear_sum_assignment` (Kuhn-Munkres) to find the globally minimum-cost one-to-one batch assignment. Update truck loads and repeat for remaining orders.

**Complexity:** O(k·max(n,m)³) per round where k = number of rounds.

### Custom Heuristic — Priority-Score
Score every valid pair:

```
score = 0.35 × priority_norm
      + 0.35 × (1 − dist_norm)
      + 0.15 × capacity_fit
      + 0.15 × urgency_norm
```

Greedily assign the globally highest-scoring pair, update state, repeat.

---

## Constraints

**Hard constraints (always enforced):**
- Truck capacity: `current_load + order_weight ≤ capacity`
- Refrigeration: cold orders only go to refrigerated trucks
- Offline trucks are never assigned

**Soft constraints (encoded in scoring/cost):**
- Minimise distance (all algorithms)
- Prefer higher-priority orders (greedy + custom)
- Prefer efficient capacity utilisation (custom)
- Respect time-window urgency (greedy + custom)

---

## API Endpoints

| Method | Path                    | Description                                    |
|--------|-------------------------|------------------------------------------------|
| GET    | `/api/data`             | Return sample trucks and orders                |
| GET    | `/api/allocate/compare` | Run all 3 algorithms on sample data            |
| POST   | `/api/allocate/compare` | Run all 3 algorithms on `{trucks, orders}` body |

---

## Algorithm Comparison — Key Findings

- **Greedy** delivers the best priority coverage (urgent orders always assigned first) but can accumulate excess distance when early choices block better options.
- **Hungarian** consistently achieves the lowest total fleet distance but ignores priority — an urgent order 10 km away may lose to a routine order 2 km away.
- **Custom Heuristic** scores best on combined priority + distance: it sacrifices a few kilometres to ensure urgent and tight-window orders are handled early.
- **When does the difference matter most?** When the fleet is under capacity pressure (fewer trucks than orders) and priorities are mixed — greedy wins on priority fulfilment, Hungarian wins on distance, and the custom heuristic finds the best middle ground.

---

## Interactive Features

- **Add Truck / Add Order** — adds a randomly placed resource to the fleet
- **Reset to Sample Data** — restores the original 8-truck, 15-order dataset
- **Algorithm visibility toggles** — show/hide each algorithm's assignment lines on the map
- **Per-algorithm quick-stats selector** in the sidebar
- **Click any truck or order marker** to see full details in a popup

---

## Submission Notes

- No paid APIs or external services — map tiles from OpenStreetMap
- Runs entirely on localhost
- `node_modules/` excluded from submission per guidelines
