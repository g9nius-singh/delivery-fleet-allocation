import time
from typing import List, Optional, Tuple
from models import Truck, DeliveryOrder, AllocationResult, Assignment
from algorithms.base import BaseAllocator, haversine_km, compute_metrics


class CustomHeuristicAllocator(BaseAllocator):
    """
    Deadline-Aware Priority Score heuristic.

    Domain insight: delivery fleets must balance four competing factors —
    (1) order urgency (priority + time-window tightness),
    (2) travel distance (fuel cost, ETA),
    (3) capacity fit (minimise wasted truck space),
    (4) deadline pressure (tight windows need early commitment).

    For every valid (truck, order) pair, compute a composite score:
        score = 0.35 * priority_norm
              + 0.35 * (1 - dist_norm)
              + 0.15 * capacity_fit
              + 0.15 * urgency_norm

    The globally highest-scoring pair is assigned each iteration.
    This makes locally *multi-factor* optimal choices rather than
    purely distance-optimal (greedy) or purely distance-minimising
    as a batch (Hungarian).
    """

    W_PRIORITY = 0.35
    W_DISTANCE = 0.35
    W_CAPACITY = 0.15
    W_DEADLINE = 0.15

    def _window_urgency(self, order: DeliveryOrder) -> float:
        """0→1; narrow time windows score closer to 1 (more urgent)."""
        try:
            sh, sm = map(int, order.time_window_start.split(":"))
            eh, em = map(int, order.time_window_end.split(":"))
            window_h = (eh * 60 + em - sh * 60 - sm) / 60.0
            # 2 h window → 1.0; 10 h window → 0.0
            return max(0.0, min(1.0, (10.0 - window_h) / 8.0))
        except Exception:
            return 0.5

    def allocate(self, trucks: List[Truck], orders: List[DeliveryOrder]) -> AllocationResult:
        start_ms = time.time() * 1000

        truck_states = {t.id: t.model_copy(deep=True) for t in trucks}
        pending = {o.id: o for o in orders}

        # Precompute all pairwise distances once
        dist_map: dict[Tuple[str, str], float] = {}
        for t in trucks:
            for o in orders:
                dist_map[(t.id, o.id)] = haversine_km(
                    t.location.lat, t.location.lng,
                    o.delivery_location.lat, o.delivery_location.lng,
                )
        max_dist = max(dist_map.values(), default=1.0)

        assignments: List[Assignment] = []
        assigned_ids: set = set()

        while True:
            best_score = -1.0
            best_pair: Optional[Tuple[str, str]] = None

            for t_id, truck in truck_states.items():
                for o_id, order in pending.items():
                    if o_id in assigned_ids:
                        continue
                    if not truck.can_handle(order):
                        continue

                    dist = dist_map[(t_id, o_id)]
                    dist_norm = dist / max_dist

                    priority_norm = (order.priority - 1) / 3.0  # 0–1

                    remaining = truck.capacity_kg - truck.current_load_kg
                    capacity_fit = min(1.0, order.weight_kg / remaining) if remaining > 0 else 0.0

                    urgency = self._window_urgency(order)

                    score = (
                        self.W_PRIORITY * priority_norm
                        + self.W_DISTANCE * (1.0 - dist_norm)
                        + self.W_CAPACITY * capacity_fit
                        + self.W_DEADLINE * urgency
                    )

                    if score > best_score:
                        best_score = score
                        best_pair = (t_id, o_id)

            if best_pair is None:
                break

            t_id, o_id = best_pair
            truck = truck_states[t_id]
            order = pending[o_id]
            dist = dist_map[(t_id, o_id)]

            truck.current_load_kg += order.weight_kg
            assigned_ids.add(o_id)

            p_norm = (order.priority - 1) / 3.0
            d_norm = dist / max_dist
            remaining = truck.capacity_kg - (truck.current_load_kg - order.weight_kg)
            cap_fit = min(1.0, order.weight_kg / remaining) if remaining > 0 else 0.0
            urgency = self._window_urgency(order)

            explanation = (
                f"Composite score {best_score:.3f} "
                f"[priority {p_norm:.2f} × 0.35, "
                f"proximity {1 - d_norm:.2f} × 0.35, "
                f"cap-fit {cap_fit:.2f} × 0.15, "
                f"urgency {urgency:.2f} × 0.15]. "
                f"Distance: {dist:.1f} km."
            )
            assignments.append(Assignment(
                truck_id=t_id,
                order_id=o_id,
                distance_km=round(dist, 3),
                score=round(best_score, 4),
                explanation=explanation,
                algorithm="custom",
            ))

        unassigned_ids = [o_id for o_id in pending if o_id not in assigned_ids]
        elapsed_ms = time.time() * 1000 - start_ms
        return AllocationResult(
            algorithm="custom",
            algorithm_display_name="Custom (Priority-Score Heuristic)",
            assignments=assignments,
            unassigned_order_ids=unassigned_ids,
            metrics=compute_metrics(trucks, orders, assignments, unassigned_ids, elapsed_ms),
            execution_time_ms=elapsed_ms,
        )
