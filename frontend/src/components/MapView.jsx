import React, { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Polyline, Popup, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons (CRA asset resolution quirk)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const ALGO_COLORS = {
  greedy: '#2563eb',
  hungarian: '#059669',
  custom: '#d97706',
};

const PRIORITY_COLORS = {
  1: '#9ca3af',
  2: '#f59e0b',
  3: '#f97316',
  4: '#dc2626',
};

const PRIORITY_LABELS = {
  1: 'Low',
  2: 'Medium',
  3: 'High',
  4: 'Urgent',
};

function buildAssignmentLines(results, visibleAlgos, trucks, orders) {
  const lines = [];
  const truckMap = Object.fromEntries(trucks.map(t => [t.id, t]));
  const orderMap = Object.fromEntries(orders.map(o => [o.id, o]));

  visibleAlgos.forEach(algo => {
    const result = results[algo];
    if (!result) return;
    result.assignments.forEach(a => {
      const truck = truckMap[a.truck_id];
      const order = orderMap[a.order_id];
      if (!truck || !order) return;
      lines.push({
        algo,
        positions: [
          [truck.location.lat, truck.location.lng],
          [order.delivery_location.lat, order.delivery_location.lng],
        ],
        color: ALGO_COLORS[algo],
        label: `${a.truck_id} → ${a.order_id} (${a.distance_km} km)`,
        explanation: a.explanation,
      });
    });
  });
  return lines;
}

export default function MapView({ trucks, orders, results, visibleAlgos }) {
  const lines = results
    ? buildAssignmentLines(results, visibleAlgos, trucks, orders)
    : [];

  const center = [41.88, -87.63];

  return (
    <MapContainer
      center={center}
      zoom={11}
      style={{ height: '100%', width: '100%' }}
      className="map-container"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors'
      />

      {/* Assignment lines */}
      {lines.map((line, idx) => (
        <Polyline
          key={`${line.algo}-${idx}`}
          positions={line.positions}
          pathOptions={{
            color: line.color,
            weight: 2.5,
            opacity: 0.75,
            dashArray: '6 4',
          }}
        >
          <Tooltip sticky>{line.label}</Tooltip>
        </Polyline>
      ))}

      {/* Truck markers (blue circles) */}
      {trucks.map(truck => (
        <CircleMarker
          key={truck.id}
          center={[truck.location.lat, truck.location.lng]}
          radius={10}
          pathOptions={{
            fillColor: '#1e40af',
            color: '#1e3a5f',
            weight: 2,
            fillOpacity: 0.9,
          }}
        >
          <Tooltip permanent={false} direction="top" offset={[0, -10]}>
            {truck.id}
          </Tooltip>
          <Popup>
            <div style={{ minWidth: 180 }}>
              <strong style={{ fontSize: '0.9rem' }}>{truck.name}</strong>
              <br />
              <span style={{ fontSize: '0.78rem', color: '#6b7280' }}>
                {truck.location.address}
              </span>
              <hr style={{ margin: '6px 0' }} />
              <table style={{ fontSize: '0.8rem', width: '100%' }}>
                <tbody>
                  <tr>
                    <td style={{ color: '#6b7280' }}>Capacity</td>
                    <td style={{ fontWeight: 700, textAlign: 'right' }}>{truck.capacity_kg} kg</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#6b7280' }}>Type</td>
                    <td style={{ fontWeight: 700, textAlign: 'right', textTransform: 'capitalize' }}>
                      {truck.vehicle_type}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ color: '#6b7280' }}>Hours</td>
                    <td style={{ fontWeight: 700, textAlign: 'right' }}>
                      {truck.available_from}–{truck.available_until}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Popup>
        </CircleMarker>
      ))}

      {/* Order markers (colored by priority) */}
      {orders.map(order => (
        <CircleMarker
          key={order.id}
          center={[order.delivery_location.lat, order.delivery_location.lng]}
          radius={7}
          pathOptions={{
            fillColor: PRIORITY_COLORS[order.priority] || '#6b7280',
            color: '#374151',
            weight: 1.5,
            fillOpacity: 0.85,
          }}
        >
          <Tooltip permanent={false} direction="top" offset={[0, -8]}>
            {order.id}
          </Tooltip>
          <Popup>
            <div style={{ minWidth: 200 }}>
              <strong style={{ fontSize: '0.9rem' }}>{order.customer_name}</strong>
              <br />
              <span style={{ fontSize: '0.78rem', color: '#6b7280' }}>
                {order.delivery_location.address}
              </span>
              <hr style={{ margin: '6px 0' }} />
              <table style={{ fontSize: '0.8rem', width: '100%' }}>
                <tbody>
                  <tr>
                    <td style={{ color: '#6b7280' }}>Weight</td>
                    <td style={{ fontWeight: 700, textAlign: 'right' }}>{order.weight_kg} kg</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#6b7280' }}>Priority</td>
                    <td
                      style={{
                        fontWeight: 700,
                        textAlign: 'right',
                        color: PRIORITY_COLORS[order.priority],
                      }}
                    >
                      {PRIORITY_LABELS[order.priority]} ({order.priority}/4)
                    </td>
                  </tr>
                  <tr>
                    <td style={{ color: '#6b7280' }}>Window</td>
                    <td style={{ fontWeight: 700, textAlign: 'right' }}>
                      {order.time_window_start}–{order.time_window_end}
                    </td>
                  </tr>
                  {order.requires_refrigeration && (
                    <tr>
                      <td colSpan={2} style={{ color: '#2563eb', fontWeight: 700 }}>
                        ❄ Requires refrigeration
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
