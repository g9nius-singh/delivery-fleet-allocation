import React, { useState } from 'react';

const ALGO_COLORS = {
  greedy:   '#2563eb',
  hungarian:'#059669',
  custom:   '#d97706',
};
const ALGO_LABELS = {
  greedy:   'Greedy',
  hungarian:'Hungarian',
  custom:   'Custom',
};

export default function MetricsDisplay({ results }) {
  const [selected, setSelected] = useState('greedy');

  if (!results) return null;

  const result = results[selected];
  if (!result) return null;
  const m = result.metrics;

  return (
    <div className="card">
      <h3>Quick Stats</h3>
      <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
        {Object.keys(ALGO_LABELS).map(algo => (
          <button
            key={algo}
            onClick={() => setSelected(algo)}
            style={{
              padding: '4px 10px',
              fontSize: '0.75rem',
              fontWeight: 700,
              borderRadius: 5,
              border: `2px solid ${ALGO_COLORS[algo]}`,
              background: selected === algo ? ALGO_COLORS[algo] : 'transparent',
              color: selected === algo ? 'white' : ALGO_COLORS[algo],
              cursor: 'pointer',
            }}
          >
            {ALGO_LABELS[algo]}
          </button>
        ))}
      </div>

      <div className="stat-row">
        <div className="stat-mini">
          <div className="value">{m.assigned_count}</div>
          <div className="label">Assigned</div>
        </div>
        <div className="stat-mini">
          <div className="value">{m.unassigned_count}</div>
          <div className="label">Unassigned</div>
        </div>
        <div className="stat-mini">
          <div className="value">{(m.assignment_rate * 100).toFixed(0)}%</div>
          <div className="label">Fill Rate</div>
        </div>
        <div className="stat-mini">
          <div className="value">{m.total_distance_km}</div>
          <div className="label">Total km</div>
        </div>
      </div>

      <div style={{ marginTop: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginTop: 6 }}>
          <span style={{ color: '#6b7280' }}>Avg distance</span>
          <span style={{ fontWeight: 700 }}>{m.avg_distance_km} km</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginTop: 4 }}>
          <span style={{ color: '#6b7280' }}>Fleet utilisation</span>
          <span style={{ fontWeight: 700 }}>{(m.capacity_utilization * 100).toFixed(1)}%</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginTop: 4 }}>
          <span style={{ color: '#6b7280' }}>Weight delivered</span>
          <span style={{ fontWeight: 700 }}>{m.total_weight_kg} kg</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginTop: 4 }}>
          <span style={{ color: '#6b7280' }}>Run time</span>
          <span style={{ fontWeight: 700 }}>{m.execution_time_ms.toFixed(2)} ms</span>
        </div>
      </div>
    </div>
  );
}
