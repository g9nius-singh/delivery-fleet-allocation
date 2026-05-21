import React, { useState, useEffect, useCallback } from 'react';
import './App.css';
import MapView from './components/MapView';
import AlgorithmComparison from './components/AlgorithmComparison';
import MetricsDisplay from './components/MetricsDisplay';
import { fetchData, runComparison } from './api/client';

const ALGO_COLORS = {
  greedy:    '#2563eb',
  hungarian: '#059669',
  custom:    '#d97706',
};

const ALGO_LABELS = {
  greedy:    'Greedy',
  hungarian: 'Hungarian',
  custom:    'Custom Heuristic',
};

const PRIORITY_LABELS = { 1: 'Low', 2: 'Medium', 3: 'High', 4: 'Urgent' };

let nextTruckNum = 9;
let nextOrderNum = 16;

function randChicago() {
  return {
    lat: 41.75 + Math.random() * 0.37,
    lng: -87.82 + Math.random() * 0.35,
  };
}

export default function App() {
  const [trucks, setTrucks] = useState([]);
  const [orders, setOrders] = useState([]);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('map');
  const [visibleAlgos, setVisibleAlgos] = useState(['greedy', 'hungarian', 'custom']);

  // Load sample data on mount
  useEffect(() => {
    fetchData()
      .then(d => {
        setTrucks(d.trucks);
        setOrders(d.orders);
      })
      .catch(() => {
        setStatus('error');
        setErrorMsg('Cannot connect to backend. Is the FastAPI server running on port 8000?');
      });
  }, []);

  const handleRunAlgorithms = useCallback(async () => {
    if (!trucks.length || !orders.length) return;
    setLoading(true);
    setStatus('loading');
    setErrorMsg('');
    try {
      const data = await runComparison(trucks, orders);
      setResults(data);
      setStatus('ready');
    } catch (e) {
      setStatus('error');
      setErrorMsg(e?.response?.data?.detail || 'Algorithm run failed. Check the backend logs.');
    } finally {
      setLoading(false);
    }
  }, [trucks, orders]);

  const handleAddTruck = () => {
    const pos = randChicago();
    const id = `T${String(nextTruckNum).padStart(3, '0')}`;
    nextTruckNum++;
    setTrucks(prev => [...prev, {
      id,
      name: `Truck ${id}`,
      location: { lat: pos.lat, lng: pos.lng, address: 'Chicago area' },
      capacity_kg: [500, 1000, 2500][Math.floor(Math.random() * 3)],
      current_load_kg: 0,
      status: 'available',
      vehicle_type: 'standard',
      available_from: '08:00',
      available_until: '18:00',
    }]);
    setResults(null);
  };

  const handleAddOrder = () => {
    const pos = randChicago();
    const id = `O${String(nextOrderNum).padStart(3, '0')}`;
    nextOrderNum++;
    setOrders(prev => [...prev, {
      id,
      customer_name: `Customer ${id}`,
      delivery_location: { lat: pos.lat, lng: pos.lng, address: 'Chicago area' },
      weight_kg: 50 + Math.floor(Math.random() * 500),
      priority: 1 + Math.floor(Math.random() * 4),
      time_window_start: '08:00',
      time_window_end: '18:00',
      requires_refrigeration: false,
    }]);
    setResults(null);
  };

  const handleReset = () => {
    fetchData().then(d => {
      setTrucks(d.trucks);
      setOrders(d.orders);
      setResults(null);
      setStatus('idle');
      nextTruckNum = 9;
      nextOrderNum = 16;
    });
  };

  const toggleAlgo = (algo) => {
    setVisibleAlgos(prev =>
      prev.includes(algo) ? prev.filter(a => a !== algo) : [...prev, algo]
    );
  };

  return (
    <div>
      {/* Header */}
      <div className="header">
        <div>
          <h1>Delivery Fleet Allocation Engine</h1>
          <p>Chicago metro — {trucks.length} trucks &middot; {orders.length} delivery orders</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <span className={`status-badge ${status === 'loading' ? 'loading' : status === 'error' ? 'error' : status === 'ready' ? 'ready' : 'loading'}`}
            style={status === 'idle' ? { background: '#e2e8f0', color: '#374151' } : undefined}>
            {status === 'idle' && 'Awaiting run'}
            {status === 'loading' && 'Running…'}
            {status === 'ready' && 'Results ready'}
            {status === 'error' && 'Error'}
          </span>
        </div>
      </div>

      {/* Control bar */}
      <div className="control-bar">
        <button
          className="btn btn-primary"
          onClick={handleRunAlgorithms}
          disabled={loading || !trucks.length}
        >
          {loading && <span className="spinner" />}
          {loading ? 'Running…' : 'Run All Algorithms'}
        </button>
        <button className="btn btn-success" onClick={handleAddTruck}>
          + Add Truck
        </button>
        <button className="btn btn-warning" onClick={handleAddOrder}>
          + Add Order
        </button>
        <button className="btn btn-secondary" onClick={handleReset}>
          Reset to Sample Data
        </button>

        {errorMsg && (
          <span style={{ fontSize: '0.8rem', color: '#dc2626', marginLeft: 8 }}>
            {errorMsg}
          </span>
        )}
      </div>

      {/* Tab nav */}
      <div className="tab-nav">
        {[
          { key: 'map', label: 'Map View' },
          { key: 'comparison', label: 'Algorithm Comparison' },
          { key: 'analysis', label: 'Analysis' },
        ].map(tab => (
          <button
            key={tab.key}
            className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="main-content">
        {/* ── MAP TAB ── */}
        {activeTab === 'map' && (
          <div className="map-layout">
            {/* Sidebar */}
            <div className="sidebar">
              {/* Legend */}
              <div className="card">
                <h3>Legend</h3>
                <div className="legend-item">
                  <div className="legend-dot" style={{ background: '#1e40af' }} />
                  Trucks ({trucks.length})
                </div>
                <hr style={{ margin: '8px 0' }} />
                <p style={{ fontSize: '0.73rem', color: '#6b7280', marginBottom: 6 }}>Orders by priority:</p>
                {[
                  { p: 4, color: '#dc2626', label: 'Urgent' },
                  { p: 3, color: '#f97316', label: 'High' },
                  { p: 2, color: '#f59e0b', label: 'Medium' },
                  { p: 1, color: '#9ca3af', label: 'Low' },
                ].map(({ p, color, label }) => (
                  <div key={p} className="legend-item">
                    <div className="legend-dot" style={{ background: color }} />
                    {label} ({orders.filter(o => o.priority === p).length})
                  </div>
                ))}
                <hr style={{ margin: '8px 0' }} />
                <p style={{ fontSize: '0.73rem', color: '#6b7280', marginBottom: 6 }}>Assignment lines:</p>
                {Object.entries(ALGO_COLORS).map(([algo, color]) => (
                  <div key={algo} className="legend-item">
                    <div className="legend-line" style={{ background: color }} />
                    {ALGO_LABELS[algo]}
                  </div>
                ))}
              </div>

              {/* Visibility toggles */}
              <div className="card">
                <h3>Show Assignments</h3>
                {Object.keys(ALGO_LABELS).map(algo => (
                  <label key={algo} className="algo-toggle">
                    <input
                      type="checkbox"
                      checked={visibleAlgos.includes(algo)}
                      onChange={() => toggleAlgo(algo)}
                    />
                    <div className="algo-color" style={{ background: ALGO_COLORS[algo] }} />
                    {ALGO_LABELS[algo]}
                  </label>
                ))}
                {!results && (
                  <p style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: 8 }}>
                    Click "Run All Algorithms" to visualise assignments.
                  </p>
                )}
              </div>

              {/* Quick stats */}
              <MetricsDisplay results={results} />

              {/* Trucks list */}
              <div className="card">
                <h3>Trucks ({trucks.length})</h3>
                <div style={{ maxHeight: 160, overflowY: 'auto' }}>
                  {trucks.map(t => (
                    <div key={t.id} style={{ fontSize: '0.78rem', padding: '3px 0', borderBottom: '1px solid #f0f4f8', display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: 600 }}>{t.id}</span>
                      <span style={{ color: '#6b7280' }}>{t.capacity_kg} kg · {t.vehicle_type}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Orders list */}
              <div className="card">
                <h3>Orders ({orders.length})</h3>
                <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {orders.map(o => (
                    <div key={o.id} style={{ fontSize: '0.78rem', padding: '3px 0', borderBottom: '1px solid #f0f4f8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600 }}>{o.id}</span>
                      <span style={{ color: '#6b7280' }}>{o.weight_kg} kg</span>
                      <span className={`priority-${o.priority}`} style={{ fontWeight: 700, fontSize: '0.72rem' }}>
                        P{o.priority}
                        {o.requires_refrigeration ? ' ❄' : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Map */}
            <div className="map-container" style={{ height: '100%' }}>
              <MapView
                trucks={trucks}
                orders={orders}
                results={results}
                visibleAlgos={visibleAlgos}
              />
            </div>
          </div>
        )}

        {/* ── COMPARISON TAB ── */}
        {activeTab === 'comparison' && (
          <AlgorithmComparison results={results} />
        )}

        {/* ── ANALYSIS TAB ── */}
        {activeTab === 'analysis' && (
          <div className="analysis-layout">
            <div className="analysis-card">
              <h2>Algorithm Design Decisions</h2>

              <h3>Greedy — Nearest First</h3>
              <p>
                Orders are sorted by priority (descending) then by deadline (earliest first).
                For each order in sequence, the closest truck that satisfies all hard
                constraints (weight capacity, refrigeration) is chosen. Multiple orders
                can be packed onto the same truck until capacity is full.
              </p>
              <p>
                <strong>Strengths:</strong> Very fast (O(n·m) per order), easy to explain,
                handles tight deadlines naturally because high-priority/tight-window orders
                are processed first. Works well when the fleet is lightly loaded.
              </p>
              <p>
                <strong>Weaknesses:</strong> Locally optimal only — assigning order #1 to
                the nearest truck might leave order #2 stranded far from any remaining truck.
                No global view of the assignment landscape.
              </p>

              <h3>Hungarian — Global Optimal (Iterative)</h3>
              <p>
                In each round a cost matrix (trucks × pending orders) is built where
                cost = Haversine distance, and infeasible pairs are set to ∞. The
                Kuhn-Munkres (scipy <code>linear_sum_assignment</code>) algorithm finds
                the globally minimum-cost one-to-one assignment. Truck loads are updated
                and the process repeats until no valid assignments remain.
              </p>
              <p>
                <strong>Strengths:</strong> Minimises total fleet distance at each round.
                Avoids the "bad early choice" problem of greedy by considering all pairs
                simultaneously. Particularly effective when trucks and orders are spread
                across a wide geographic area.
              </p>
              <p>
                <strong>Weaknesses:</strong> Ignores order priority — a low-priority order
                near a truck beats an urgent order further away. Slightly slower for large
                fleets (O(n³) per round). Multi-round iteration can drift from true global
                optimum across rounds.
              </p>

              <h3>Custom Heuristic — Priority-Score</h3>
              <p>
                Each valid (truck, order) pair receives a composite score:
                <br />
                <code>score = 0.35 × priority_norm + 0.35 × (1 − dist_norm) + 0.15 × capacity_fit + 0.15 × urgency</code>
              </p>
              <p>
                The globally highest-scoring pair is assigned each iteration (similar to
                a best-first search). Urgency is derived from time-window width — a 2-hour
                window scores 1.0 while a 10-hour window scores 0.0. Capacity-fit rewards
                orders that efficiently use remaining truck space.
              </p>
              <p>
                <strong>Strengths:</strong> Balances all four operational factors. Delivers
                urgent orders earlier without completely ignoring distance. Often achieves
                the best combined score across priority fulfilment and distance.
              </p>
              <p>
                <strong>Weaknesses:</strong> Not provably optimal for any single metric.
                Weight choices (0.35/0.35/0.15/0.15) are heuristic and may need tuning
                for different fleet profiles.
              </p>
            </div>

            <div className="analysis-card">
              <h2>Algorithm Comparison Insights</h2>

              <h3>When does Greedy win?</h3>
              <ul>
                <li>Fleet is lightly loaded (trucks can take all orders).</li>
                <li>Orders are spatially clustered near specific trucks.</li>
                <li>Response time matters more than total-distance optimality.</li>
                <li>Priority order strongly determines the right assignment anyway.</li>
              </ul>

              <h3>When does Hungarian win?</h3>
              <ul>
                <li>Fleet and orders are spread across a large area — greedy's local choices cause long detours.</li>
                <li>Trucks and orders are roughly equal in number (one-to-one is the dominant case).</li>
                <li>Minimising total fleet distance is the primary objective (fuel cost, emissions).</li>
                <li>All orders have similar priority so urgency weighting does not matter.</li>
              </ul>

              <h3>When does Custom Heuristic win?</h3>
              <ul>
                <li>Mixed priority landscape — some urgent, some routine orders.</li>
                <li>Time windows vary widely and urgent orders carry high business cost if missed.</li>
                <li>Trucks have different capacities and capacity efficiency matters.</li>
                <li>You want a single algorithm that is "good enough" across all dimensions.</li>
              </ul>

              <h3>Key takeaway</h3>
              <p>
                There is no universally best algorithm. Greedy is fast and priority-aware;
                Hungarian is distance-optimal but priority-blind; the custom heuristic
                trades provable optimality for balanced real-world performance. In practice,
                a production fleet system would choose the algorithm based on the current
                operational context — or combine them (e.g., Hungarian for routine loads,
                greedy for urgent same-day rush orders).
              </p>

              <h3>Constraint design</h3>
              <p>
                Hard constraints (capacity, refrigeration) are enforced in every algorithm —
                no infeasible assignments can be made. Soft constraints (minimise distance,
                prefer capacity fit, respect priority) are encoded differently:
                greedy sorts by priority; Hungarian minimises distance in the cost matrix;
                the custom heuristic explicitly weights all soft constraints in a single score.
              </p>

              <h3>Domain: Delivery Fleet (Chicago metro)</h3>
              <p>
                The sample dataset uses 8 trucks distributed across Chicago neighbourhoods
                and 15 delivery orders. Three orders require refrigeration (cold chain),
                one order is urgent with a tight 2-hour window, and capacities range from
                700 kg (refrigerated vans) to 2,500 kg (heavy haulers).
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
