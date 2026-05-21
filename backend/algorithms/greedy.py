import time
from typing import List
from models import Truck, DeliveryOrder, AllocationResult, Assignment
from algorithms.base import BaseAllocator, haversine_km, compute_metrics


class GreedyAllocator(BaseAllocator):
    """
    Greedy allocation: sort orders by priority (desc) then by deadline (asc).
    For each order, assign the nearest available truck that satisfies all
    hard constraints (capacity, refrigeration). Multiple orders may be packed
    onto one truck as long as capacity allows.
    """

    def allocate(self, trucks: List[Truck], orders: List[DeliveryOrder]) -> AllocationResult:
        start_ms = time.time() * 1000

        truck_states = {t.id: t.model_copy(deep=True) for t in trucks}

        # Process orders: urgent first, then earlier deadlines first
        sorted_orders = sorted(orders, key=lambda o: (-o.priority, o.time_window_end))

        assignments: List[Assignment] = []
        unassigned_ids: List[str] = []

        for order in sorted_orders:
            best_truck = None
            best_dist = float("inf")

            for truck in truck_states.values():
                if not truck.can_handle(order):
                    continue
                dist = haversine_km(
                    truck.location.lat, truck.location.lng,
                    order.delivery_location.lat, order.delivery_location.lng,
                )
                if dist < best_dist:
                    best_dist = dist
                    best_truck = truck

            if best_truck is None:
                unassigned_ids.append(order.id)
                continue

            best_truck.current_load_kg += order.weight_kg
            explanation = (
                f"Nearest truck by distance ({best_dist:.1f} km). "
                f"Load after assignment: {best_truck.current_load_kg:.0f}/{best_truck.capacity_kg:.0f} kg. "
                f"Order priority: {order.priority}/4."
            )
            assignments.append(Assignment(
                truck_id=best_truck.id,
                order_id=order.id,
                distance_km=round(best_dist, 3),
                score=round(1.0 / (1.0 + best_dist), 4),
                explanation=explanation,
                algorithm="greedy",
            ))

        elapsed_ms = time.time() * 1000 - start_ms
        return AllocationResult(
            algorithm="greedy",
            algorithm_display_name="Greedy (Nearest First)",
            assignments=assignments,
            unassigned_order_ids=unassigned_ids,
            metrics=compute_metrics(trucks, orders, assignments, unassigned_ids, elapsed_ms),
            execution_time_ms=elapsed_ms,
        )
