import math
from abc import ABC, abstractmethod
from typing import List
from models import Truck, DeliveryOrder, AllocationResult, Assignment


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Great-circle distance between two lat/lng coordinates in kilometres."""
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlng / 2) ** 2
    )
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def compute_metrics(
    trucks: List[Truck],
    orders: List[DeliveryOrder],
    assignments: List[Assignment],
    unassigned_ids: List[str],
    execution_time_ms: float,
) -> dict:
    assigned_order_ids = {a.order_id for a in assignments}
    total_distance = sum(a.distance_km for a in assignments)
    total_weight = sum(o.weight_kg for o in orders if o.id in assigned_order_ids)
    total_capacity = sum(t.capacity_kg for t in trucks)
    avg_distance = total_distance / len(assignments) if assignments else 0.0
    assignment_rate = len(assignments) / len(orders) if orders else 0.0

    priority_breakdown: dict[str, int] = {str(p): 0 for p in range(1, 5)}
    for o in orders:
        if o.id in assigned_order_ids:
            key = str(o.priority)
            priority_breakdown[key] = priority_breakdown.get(key, 0) + 1

    return {
        "total_distance_km": round(total_distance, 2),
        "avg_distance_km": round(avg_distance, 2),
        "assignment_rate": round(assignment_rate, 4),
        "assigned_count": len(assignments),
        "unassigned_count": len(unassigned_ids),
        "total_weight_kg": round(total_weight, 1),
        "capacity_utilization": round(total_weight / total_capacity, 4) if total_capacity > 0 else 0.0,
        "execution_time_ms": round(execution_time_ms, 3),
        "priority_breakdown": priority_breakdown,
    }


class BaseAllocator(ABC):
    @abstractmethod
    def allocate(self, trucks: List[Truck], orders: List[DeliveryOrder]) -> AllocationResult:
        pass
