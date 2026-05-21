import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

const ALGO_META = {
  greedy:   { label: 'Greedy',   color: '#2563eb', className: 'greedy' },
  hungarian:{ label: 'Hungarian',color: '#059669', className: 'hungarian' },
  custom:   { label: 'Custom',   color: '#d97706', className: 'custom' },
};

function getBest(results, key, lowerIsBetter = true) {
  const vals = Object.entries(results).map(([algo, r]) => ({
    algo,
    value: r.metrics[key],
  }));
  const best = vals.reduce((a, b) =>
    lowerIsBetter ? (a.value < b.value ? a : b) : (a.value > b.value ? a : b)
  );
  return best.algo;
}

function MetricValue({ value, algo, bestAlgo, worstAlgo, format }) {
  const cls =
    algo === bestAlgo ? 'metric-value best' :
    algo === worstAlgo ? 'metric-value worst' :
    'metric-value';
  return <span className={cls}>{format(value)}</span>;
}

export default function AlgorithmComparison({ results }) {
  if (!results) {
    return (
      <div className="empty-state">
        <div className="icon">📊</div>
        <p>Run the algorithms to see comparison results.</p>
      </div>
    );
  }

  const algos = Object.keys(ALGO_META);

  const metrics = [
    {
      key: 'assigned_count',
      label: 'Orders Assigned',
      lowerIsBetter: false,
      format: v => `${v}`,
    },
    {
      key: 'unassigned_count',
      label: 'Orders Unassigned',
      lowerIsBetter: true,
      format: v => `${v}`,
    },
    {
      key: 'assignment_rate',
      label: 'Assignment Rate',
      lowerIsBetter: false,
      format: v => `${(v * 100).toFixed(1)}%`,
    },
    {
      key: 'total_distance_km',
      label: 'Total Distance',
      lowerIsBetter: true,
      format: v => `${v} km`,
    },
    {
      key: 'avg_distance_km',
      label: 'Avg Distance / Order',
      lowerIsBetter: true,
      format: v => `${v} km`,
    },
    {
      key: 'total_weight_kg',
      label: 'Weight Delivered',
      lowerIsBetter: false,
      format: v => `${v} kg`,
    },
    {
      key: 'capacity_utilization',
      label: 'Fleet Utilisation',
      lowerIsBetter: false,
      format: v => `${(v * 100).toFixed(1)}%`,
    },
    {
      key: 'execution_time_ms',
      label: 'Run Time',
      lowerIsBetter: true,
      format: v => `${v.toFixed(2)} ms`,
    },
  ];

  // Data for distance chart
  const distanceData = [
    {
      name: 'Total (km)',
      Greedy: results.greedy?.metrics.total_distance_km,
      Hungarian: results.hungarian?.metrics.total_distance_km,
      Custom: results.custom?.metrics.total_distance_km,
    },
    {
      name: 'Avg/Order (km)',
      Greedy: results.greedy?.metrics.avg_distance_km,
      Hungarian: results.hungarian?.metrics.avg_distance_km,
      Custom: results.custom?.metrics.avg_distance_km,
    },
  ];

  // Data for assignment chart
  const assignmentData = [
    {
      name: 'Assigned',
      Greedy: results.greedy?.metrics.assigned_count,
      Hungarian: results.hungarian?.metrics.assigned_count,
      Custom: results.custom?.metrics.assigned_count,
    },
    {
      name: 'Unassigned',
      Greedy: results.greedy?.metrics.unassigned_count,
      Hungarian: results.hungarian?.metrics.unassigned_count,
      Custom: results.custom?.metrics.unassigned_count,
    },
  ];

  return (
    <div className="comparison-layout">
      {/* Per-algorithm metric cards */}
      <div className="comparison-grid">
        {algos.map(algo => {
          const result = results[algo];
          if (!result) return null;
          const meta = ALGO_META[algo];
          return (
            <div key={algo} className={`algo-card ${meta.className}`}>
              <h2 style={{ color: meta.color }}>{meta.label}</h2>
              <p style={{ fontSize: '0.78rem', color: '#6b7280', marginBottom: 12 }}>
                {result.algorithm_display_name}
              </p>
              {metrics.map(m => {
                const bestAlgo  = getBest(results, m.key, m.lowerIsBetter);
                const worstAlgo = getBest(results, m.key, !m.lowerIsBetter);
                return (
                  <div className="metric-row" key={m.key}>
                    <span className="metric-label">{m.label}</span>
                    <MetricValue
                      value={result.metrics[m.key]}
                      algo={algo}
                      bestAlgo={bestAlgo}
                      worstAlgo={worstAlgo}
                      format={m.format}
                    />
                  </div>
                );
              })}

              {/* Unassigned order badges */}
              {result.unassigned_order_ids.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <p style={{ fontSize: '0.73rem', color: '#6b7280', marginBottom: 4 }}>
                    Unassigned:
                  </p>
                  {result.unassigned_order_ids.map(id => (
                    <span key={id} className="unassigned-badge">{id}</span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="charts-row">
        <div className="chart-container">
          <h3>Distance Comparison (km)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={distanceData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => `${v} km`} />
              <Legend />
              <Bar dataKey="Greedy"    fill="#2563eb" radius={[4,4,0,0]} />
              <Bar dataKey="Hungarian" fill="#059669" radius={[4,4,0,0]} />
              <Bar dataKey="Custom"    fill="#d97706" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-container">
          <h3>Assignment Coverage</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={assignmentData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Greedy"    fill="#2563eb" radius={[4,4,0,0]} />
              <Bar dataKey="Hungarian" fill="#059669" radius={[4,4,0,0]} />
              <Bar dataKey="Custom"    fill="#d97706" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Assignments table */}
      <div className="card">
        <h3>Assignment Detail</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 8 }}>
          {algos.map(algo => {
            const result = results[algo];
            if (!result) return null;
            const meta = ALGO_META[algo];
            return (
              <div key={algo}>
                <p style={{ fontSize: '0.8rem', fontWeight: 700, color: meta.color, marginBottom: 6 }}>
                  {meta.label}
                </p>
                <div className="assignment-list">
                  {result.assignments.map(a => (
                    <div key={a.order_id} className="assignment-item">
                      <span className="truck-badge">{a.truck_id}</span>
                      <span style={{ color: '#9ca3af', fontSize: '0.7rem' }}>→</span>
                      <span className="order-badge">{a.order_id}</span>
                      <span style={{ color: '#9ca3af', fontSize: '0.72rem', marginLeft: 'auto' }}>
                        {a.distance_km} km
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
