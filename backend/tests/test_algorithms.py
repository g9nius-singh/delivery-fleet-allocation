"""
Test suite for the Delivery Fleet Allocation Engine.
Covers utility functions, hard constraints, algorithm correctness,
metrics integrity, and a full integration test with sample data.
"""
import pytest
from models import Truck, DeliveryOrder, Location, VehicleType, TruckStatus
from algorithms.base import haversine_km
from algorithms.greedy import GreedyAllocator
from algorithms.hungarian import HungarianAllocator
from algorithms.custom_heuristic import CustomHeuristicAllocator
from data.sample_data import get_sample_trucks, get_sample_orders


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture
def two_trucks():
    return [
        Truck(id="T1", name="Truck 1",
              location=Location(lat=41.88, lng=-87.63), capacity_kg=1000),
        Truck(id="T2", name="Truck 2",
              location=Location(lat=41.90, lng=-87.65), capacity_kg=500),
    ]


@pytest.fixture
def two_orders():
    return [
        DeliveryOrder(id="O1", customer_name="Alpha",
                      delivery_location=Location(lat=41.89, lng=-87.64),
                      weight_kg=200, priority=2),
        DeliveryOrder(id="O2", customer_name="Beta",
                      delivery_location=Location(lat=41.92, lng=-87.66),
                      weight_kg=300, priority=3),
    ]


@pytest.fixture
def fridge_truck():
    return Truck(id="TF", name="Fridge Van",
                 location=Location(lat=41.88, lng=-87.63), capacity_kg=700,
                 vehicle_type=VehicleType.REFRIGERATED)


@pytest.fixture
def fridge_order():
    return DeliveryOrder(id="OF", customer_name="Cold Client",
                         delivery_location=Location(lat=41.89, lng=-87.64),
                         weight_kg=100, priority=3, requires_refrigeration=True)


# ---------------------------------------------------------------------------
# Haversine utility
# ---------------------------------------------------------------------------

def test_haversine_same_point():
    assert haversine_km(41.88, -87.63, 41.88, -87.63) == pytest.approx(0.0, abs=1e-9)


def test_haversine_known_distance():
    # Chicago → New York: roughly 1,145–1,200 km
    d = haversine_km(41.88, -87.63, 40.71, -74.01)
    assert 1100 < d < 1300


def test_haversine_symmetric():
    d1 = haversine_km(41.88, -87.63, 41.90, -87.65)
    d2 = haversine_km(41.90, -87.65, 41.88, -87.63)
    assert d1 == pytest.approx(d2, rel=1e-9)


# ---------------------------------------------------------------------------
# Hard constraint: capacity
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("AllocClass", [GreedyAllocator, HungarianAllocator, CustomHeuristicAllocator])
def test_capacity_never_exceeded(AllocClass, two_trucks, two_orders):
    extra = DeliveryOrder(id="O_big", customer_name="Heavy",
                          delivery_location=Location(lat=41.89, lng=-87.64),
                          weight_kg=800, priority=1)
    result = AllocClass().allocate(two_trucks, two_orders + [extra])
    truck_loads = {}
    for a in result.assignments:
        truck_loads[a.truck_id] = truck_loads.get(a.truck_id, 0.0)
        truck = next(t for t in two_trucks if t.id == a.truck_id)
        truck_loads[a.truck_id] += next(
            o.weight_kg for o in two_orders + [extra] if o.id == a.order_id
        )
    for t_id, load in truck_loads.items():
        truck = next(t for t in two_trucks if t.id == t_id)
        assert load <= truck.capacity_kg


# ---------------------------------------------------------------------------
# Hard constraint: refrigeration
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("AllocClass", [GreedyAllocator, HungarianAllocator, CustomHeuristicAllocator])
def test_refrigerated_order_goes_to_fridge_truck(AllocClass, two_trucks, fridge_truck, fridge_order):
    result = AllocClass().allocate(two_trucks + [fridge_truck], [fridge_order])
    assert len(result.assignments) == 1
    assert result.assignments[0].truck_id == fridge_truck.id


@pytest.mark.parametrize("AllocClass", [GreedyAllocator, HungarianAllocator, CustomHeuristicAllocator])
def test_refrigerated_order_unassigned_without_fridge_truck(AllocClass, two_trucks, fridge_order):
    result = AllocClass().allocate(two_trucks, [fridge_order])
    assert len(result.assignments) == 0
    assert fridge_order.id in result.unassigned_order_ids


# ---------------------------------------------------------------------------
# Algorithm correctness: all feasible orders should be assigned
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("AllocClass", [GreedyAllocator, HungarianAllocator, CustomHeuristicAllocator])
def test_all_feasible_orders_assigned(AllocClass, two_trucks, two_orders):
    result = AllocClass().allocate(two_trucks, two_orders)
    assert result.metrics["assigned_count"] == len(two_orders)
    assert result.metrics["unassigned_count"] == 0


@pytest.mark.parametrize("AllocClass", [GreedyAllocator, HungarianAllocator, CustomHeuristicAllocator])
def test_empty_trucks_leaves_all_unassigned(AllocClass, two_orders):
    result = AllocClass().allocate([], two_orders)
    assert result.metrics["assigned_count"] == 0
    assert set(result.unassigned_order_ids) == {o.id for o in two_orders}


@pytest.mark.parametrize("AllocClass", [GreedyAllocator, HungarianAllocator, CustomHeuristicAllocator])
def test_empty_orders_returns_zero_assignments(AllocClass, two_trucks):
    result = AllocClass().allocate(two_trucks, [])
    assert result.metrics["assigned_count"] == 0


# ---------------------------------------------------------------------------
# Partial assignment when capacity is scarce
# ---------------------------------------------------------------------------

def test_greedy_respects_priority_under_scarcity():
    """When only one order can fit, the urgent one should win."""
    truck = Truck(id="T1", name="T", location=Location(lat=41.88, lng=-87.63), capacity_kg=300)
    urgent = DeliveryOrder(id="O_urg", customer_name="U",
                           delivery_location=Location(lat=41.89, lng=-87.64),
                           weight_kg=250, priority=4)
    low = DeliveryOrder(id="O_low", customer_name="L",
                        delivery_location=Location(lat=41.89, lng=-87.64),
                        weight_kg=250, priority=1)
    result = GreedyAllocator().allocate([truck], [urgent, low])
    assert result.metrics["assigned_count"] == 1
    assert result.assignments[0].order_id == urgent.id


def test_assignment_rate_partial():
    truck = Truck(id="T1", name="T", location=Location(lat=41.88, lng=-87.63), capacity_kg=100)
    orders = [
        DeliveryOrder(id="O1", customer_name="A",
                      delivery_location=Location(lat=41.89, lng=-87.64), weight_kg=90),
        DeliveryOrder(id="O2", customer_name="B",
                      delivery_location=Location(lat=41.92, lng=-87.66), weight_kg=90),
    ]
    result = GreedyAllocator().allocate([truck], orders)
    assert result.metrics["assigned_count"] == 1
    assert result.metrics["unassigned_count"] == 1
    assert result.metrics["assignment_rate"] == pytest.approx(0.5)


# ---------------------------------------------------------------------------
# Metrics integrity
# ---------------------------------------------------------------------------

REQUIRED_METRIC_KEYS = [
    "total_distance_km", "avg_distance_km", "assignment_rate",
    "assigned_count", "unassigned_count", "total_weight_kg",
    "capacity_utilization", "execution_time_ms", "priority_breakdown",
]

@pytest.mark.parametrize("AllocClass", [GreedyAllocator, HungarianAllocator, CustomHeuristicAllocator])
def test_metrics_keys_present(AllocClass, two_trucks, two_orders):
    result = AllocClass().allocate(two_trucks, two_orders)
    for key in REQUIRED_METRIC_KEYS:
        assert key in result.metrics, f"Missing metric key: {key}"


@pytest.mark.parametrize("AllocClass", [GreedyAllocator, HungarianAllocator, CustomHeuristicAllocator])
def test_metrics_assignment_rate_bounds(AllocClass, two_trucks, two_orders):
    result = AllocClass().allocate(two_trucks, two_orders)
    assert 0.0 <= result.metrics["assignment_rate"] <= 1.0


@pytest.mark.parametrize("AllocClass", [GreedyAllocator, HungarianAllocator, CustomHeuristicAllocator])
def test_no_order_in_both_assigned_and_unassigned(AllocClass, two_trucks, two_orders):
    result = AllocClass().allocate(two_trucks, two_orders)
    assigned = {a.order_id for a in result.assignments}
    unassigned = set(result.unassigned_order_ids)
    assert assigned.isdisjoint(unassigned)


@pytest.mark.parametrize("AllocClass", [GreedyAllocator, HungarianAllocator, CustomHeuristicAllocator])
def test_assignments_reference_valid_ids(AllocClass, two_trucks, two_orders):
    result = AllocClass().allocate(two_trucks, two_orders)
    truck_ids = {t.id for t in two_trucks}
    order_ids = {o.id for o in two_orders}
    for a in result.assignments:
        assert a.truck_id in truck_ids
        assert a.order_id in order_ids


# ---------------------------------------------------------------------------
# Full integration test with sample data
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("AllocClass", [GreedyAllocator, HungarianAllocator, CustomHeuristicAllocator])
def test_sample_data_integration(AllocClass):
    trucks = get_sample_trucks()
    orders = get_sample_orders()
    result = AllocClass().allocate(trucks, orders)

    assert result.metrics["assigned_count"] > 0
    assert result.execution_time_ms >= 0

    # All assigned orders must be from the original set
    order_ids = {o.id for o in orders}
    for a in result.assignments:
        assert a.order_id in order_ids

    # No duplicate (truck, order) pairs
    pairs = [(a.truck_id, a.order_id) for a in result.assignments]
    assert len(pairs) == len(set(pairs))

    # Assigned + unassigned = total
    assert result.metrics["assigned_count"] + result.metrics["unassigned_count"] == len(orders)
