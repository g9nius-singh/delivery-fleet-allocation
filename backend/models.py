from pydantic import BaseModel
from typing import Optional, List
from enum import Enum


class TruckStatus(str, Enum):
    AVAILABLE = "available"
    BUSY = "busy"
    OFFLINE = "offline"


class VehicleType(str, Enum):
    STANDARD = "standard"
    REFRIGERATED = "refrigerated"
    HEAVY = "heavy"


class Location(BaseModel):
    lat: float
    lng: float
    address: Optional[str] = None


class Truck(BaseModel):
    id: str
    name: str
    location: Location
    capacity_kg: float
    current_load_kg: float = 0.0
    status: TruckStatus = TruckStatus.AVAILABLE
    vehicle_type: VehicleType = VehicleType.STANDARD
    available_from: str = "08:00"
    available_until: str = "18:00"

    def can_handle(self, order: "DeliveryOrder") -> bool:
        if self.status == TruckStatus.OFFLINE:
            return False
        if self.current_load_kg + order.weight_kg > self.capacity_kg:
            return False
        if order.requires_refrigeration and self.vehicle_type != VehicleType.REFRIGERATED:
            return False
        return True

    @property
    def remaining_capacity(self) -> float:
        return self.capacity_kg - self.current_load_kg


class DeliveryOrder(BaseModel):
    id: str
    customer_name: str
    delivery_location: Location
    weight_kg: float
    priority: int = 1  # 1=low, 2=medium, 3=high, 4=urgent
    time_window_start: str = "08:00"
    time_window_end: str = "18:00"
    requires_refrigeration: bool = False


class Assignment(BaseModel):
    truck_id: str
    order_id: str
    distance_km: float
    score: float
    explanation: str
    algorithm: str


class AllocationResult(BaseModel):
    algorithm: str
    algorithm_display_name: str
    assignments: List[Assignment]
    unassigned_order_ids: List[str]
    metrics: dict
    execution_time_ms: float
