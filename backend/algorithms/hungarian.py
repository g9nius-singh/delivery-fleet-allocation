import time
import numpy as np
from scipy.optimize import linear_sum_assignment
from typing import List
from models import Truck, DeliveryOrder, AllocationResult, Assignment
from algorithms.base import BaseAllocator, haversine_km, compute_metrics

INF = 9999.0


class HungarianAllocator(BaseAllocator):
    """
    Iterative Hungarian (Kuhn-Munkres) algorithm: in each round, build a cost
    matrix where cost[i][j] = distance from truck i to order j (or INF if the
    assignment violates a hard constraint). Use scipy's linear_sum_assignment to
    find the globally optimal one-to-one batch assignment for that round, then
    update truck loads and repeat for remaining orders.

    This allows multiple orders per truck while preserving the global-optimality
    guarantee within each batch round.
    """

    def allocate(self, trucks: List[Truck], orders: List[DeliveryOrder]) -> AllocationResult:
        start_ms = time.time() * 1000

        truck_states = {t.id: t.model_copy(deep=True) for t in trucks}
        pending: List[DeliveryOrder] = list(orders)
        all_assignments: List[Assignment] = []
        assigned_ids: set = set()

        round_num = 0
        while pending:
            round_num += 1
            avail_trucks = list(truck_states.values())
            n_t = len(avail_trucks)
            n_o = len(pending)
            if n_t == 0:
                break

            size = max(n_t, n_o)
            cost = np.full((size, size), INF)
            dist_cache = np.zeros((n_t, n_o))

            for i, truck in enumerate(avail_trucks):
                for j, order in enumerate(pending):
                    d = haversine_km(
                        truck.location.lat, truck.location.lng,
                        order.delivery_location.lat, order.delivery_location.lng,
                    )
                    dist_cache[i, j] = d
                    if truck.can_handle(order):
                        cost[i, j] = d

            row_ind, col_ind = linear_sum_assignment(cost)

            new_this_round = 0
            for r, c in zip(row_ind, col_ind):
                if r >= n_t or c >= n_o:
                    continue
                if cost[r, c] >= INF:
                    continue

                truck = avail_trucks[r]
                order = pending[c]
                dist = dist_cache[r, c]

                truck.current_load_kg += order.weight_kg
                assigned_ids.add(order.id)
                new_this_round += 1

                explanation = (
                    f"Global optimum found by Hungarian algorithm (round {round_num}). "
                    f"Distance: {dist:.1f} km. "
                    f"Minimises total fleet distance across all simultaneous assignments."
                )
                all_assignments.append(Assignment(
                    truck_id=truck.id,
                    order_id=order.id,
                    distance_km=round(dist, 3),
                    score=round(1.0 / (1.0 + dist), 4),
                    explanation=explanation,
                    algorithm="hungarian",
                ))

            if new_this_round == 0:
                break

            pending = [o for o in pending if o.id not in assigned_ids]

        unassigned_ids = [o.id for o in orders if o.id not in assigned_ids]
        elapsed_ms = time.time() * 1000 - start_ms
        return AllocationResult(
            algorithm="hungarian",
            algorithm_display_name="Hungarian (Global Optimal)",
            assignments=all_assignments,
            unassigned_order_ids=unassigned_ids,
            metrics=compute_metrics(trucks, orders, all_assignments, unassigned_ids, elapsed_ms),
            execution_time_ms=elapsed_ms,
        )
