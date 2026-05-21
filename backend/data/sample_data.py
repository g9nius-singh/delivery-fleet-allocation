from models import Truck, DeliveryOrder, Location, VehicleType, TruckStatus


def get_sample_trucks():
    return [
        Truck(
            id="T001", name="Truck Alpha",
            location=Location(lat=41.8677, lng=-87.6270, address="South Loop, Chicago"),
            capacity_kg=1000, vehicle_type=VehicleType.STANDARD,
            available_from="07:00", available_until="18:00",
        ),
        Truck(
            id="T002", name="Van Beta (Refrigerated)",
            location=Location(lat=41.9214, lng=-87.6513, address="Lincoln Park, Chicago"),
            capacity_kg=700, vehicle_type=VehicleType.REFRIGERATED,
            available_from="08:00", available_until="18:00",
        ),
        Truck(
            id="T003", name="Hauler Gamma",
            location=Location(lat=41.9083, lng=-87.6771, address="Wicker Park, Chicago"),
            capacity_kg=2500, vehicle_type=VehicleType.HEAVY,
            available_from="06:00", available_until="16:00",
        ),
        Truck(
            id="T004", name="Truck Delta",
            location=Location(lat=41.7943, lng=-87.5963, address="Hyde Park, Chicago"),
            capacity_kg=1000, vehicle_type=VehicleType.STANDARD,
            available_from="08:00", available_until="20:00",
        ),
        Truck(
            id="T005", name="Van Epsilon (Refrigerated)",
            location=Location(lat=42.0450, lng=-87.6877, address="Evanston, IL"),
            capacity_kg=700, vehicle_type=VehicleType.REFRIGERATED,
            available_from="07:00", available_until="17:00",
        ),
        Truck(
            id="T006", name="Truck Zeta",
            location=Location(lat=41.8850, lng=-87.7845, address="Oak Park, IL"),
            capacity_kg=1000, vehicle_type=VehicleType.STANDARD,
            available_from="08:00", available_until="18:00",
        ),
        Truck(
            id="T007", name="Hauler Eta",
            location=Location(lat=41.8935, lng=-87.6338, address="River North, Chicago"),
            capacity_kg=2500, vehicle_type=VehicleType.HEAVY,
            available_from="06:00", available_until="18:00",
        ),
        Truck(
            id="T008", name="Truck Theta",
            location=Location(lat=41.8571, lng=-87.6598, address="Pilsen, Chicago"),
            capacity_kg=1000, vehicle_type=VehicleType.STANDARD,
            available_from="09:00", available_until="19:00",
        ),
    ]


def get_sample_orders():
    return [
        DeliveryOrder(
            id="O001", customer_name="Andersonville Foods",
            delivery_location=Location(lat=42.0014, lng=-87.6690, address="Andersonville"),
            weight_kg=150, priority=2, time_window_start="09:00", time_window_end="17:00",
        ),
        DeliveryOrder(
            id="O002", customer_name="Bridgeport Supply Co.",
            delivery_location=Location(lat=41.8363, lng=-87.6435, address="Bridgeport"),
            weight_kg=300, priority=1, time_window_start="08:00", time_window_end="18:00",
        ),
        DeliveryOrder(
            id="O003", customer_name="Bucktown Bistro",
            delivery_location=Location(lat=41.9186, lng=-87.6772, address="Bucktown"),
            weight_kg=80, priority=3, time_window_start="10:00", time_window_end="14:00",
            requires_refrigeration=True,
        ),
        DeliveryOrder(
            id="O004", customer_name="Chinatown Market",
            delivery_location=Location(lat=41.8527, lng=-87.6320, address="Chinatown"),
            weight_kg=200, priority=2, time_window_start="08:00", time_window_end="16:00",
        ),
        DeliveryOrder(
            id="O005", customer_name="Downtown Office Complex",
            delivery_location=Location(lat=41.8827, lng=-87.6244, address="The Loop"),
            weight_kg=500, priority=4, time_window_start="08:00", time_window_end="10:00",
        ),
        DeliveryOrder(
            id="O006", customer_name="Edgewater Café",
            delivery_location=Location(lat=42.0063, lng=-87.6686, address="Edgewater"),
            weight_kg=120, priority=1, time_window_start="09:00", time_window_end="18:00",
        ),
        DeliveryOrder(
            id="O007", customer_name="Fulton Market Restaurant",
            delivery_location=Location(lat=41.8866, lng=-87.6496, address="Fulton Market"),
            weight_kg=750, priority=3, time_window_start="07:00", time_window_end="11:00",
        ),
        DeliveryOrder(
            id="O008", customer_name="Gold Coast Hotel",
            delivery_location=Location(lat=41.9053, lng=-87.6268, address="Gold Coast"),
            weight_kg=90, priority=2, time_window_start="10:00", time_window_end="14:00",
            requires_refrigeration=True,
        ),
        DeliveryOrder(
            id="O009", customer_name="Humboldt Park Grocery",
            delivery_location=Location(lat=41.9006, lng=-87.7235, address="Humboldt Park"),
            weight_kg=400, priority=2, time_window_start="09:00", time_window_end="17:00",
        ),
        DeliveryOrder(
            id="O010", customer_name="Irving Park Hardware",
            delivery_location=Location(lat=41.9539, lng=-87.7038, address="Irving Park"),
            weight_kg=250, priority=1, time_window_start="10:00", time_window_end="18:00",
        ),
        DeliveryOrder(
            id="O011", customer_name="Lakeview Boutique",
            delivery_location=Location(lat=41.9437, lng=-87.6488, address="Lakeview"),
            weight_kg=180, priority=3, time_window_start="11:00", time_window_end="16:00",
        ),
        DeliveryOrder(
            id="O012", customer_name="Little Italy Deli",
            delivery_location=Location(lat=41.8722, lng=-87.6598, address="Little Italy"),
            weight_kg=220, priority=2, time_window_start="08:00", time_window_end="14:00",
        ),
        DeliveryOrder(
            id="O013", customer_name="Logan Square Imports",
            delivery_location=Location(lat=41.9272, lng=-87.7031, address="Logan Square"),
            weight_kg=350, priority=2, time_window_start="09:00", time_window_end="17:00",
        ),
        DeliveryOrder(
            id="O014", customer_name="Midway Distribution",
            delivery_location=Location(lat=41.7868, lng=-87.7418, address="Midway"),
            weight_kg=600, priority=1, time_window_start="08:00", time_window_end="20:00",
        ),
        DeliveryOrder(
            id="O015", customer_name="Navy Pier Events",
            delivery_location=Location(lat=41.8919, lng=-87.6051, address="Navy Pier"),
            weight_kg=175, priority=3, time_window_start="09:00", time_window_end="13:00",
            requires_refrigeration=True,
        ),
    ]
