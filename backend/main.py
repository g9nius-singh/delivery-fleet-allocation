from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Dict, Any
from models import Truck, DeliveryOrder
from algorithms.greedy import GreedyAllocator
from algorithms.hungarian import HungarianAllocator
from algorithms.custom_heuristic import CustomHeuristicAllocator
from data.sample_data import get_sample_trucks, get_sample_orders

app = FastAPI(title="Delivery Fleet Allocation Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ALLOCATORS = {
    "greedy": GreedyAllocator(),
    "hungarian": HungarianAllocator(),
    "custom": CustomHeuristicAllocator(),
}


@app.get("/api/data")
def get_data() -> Dict[str, Any]:
    """Return the sample fleet and orders."""
    return {
        "trucks": [t.model_dump() for t in get_sample_trucks()],
        "orders": [o.model_dump() for o in get_sample_orders()],
    }


@app.get("/api/allocate/compare")
def compare_default() -> Dict[str, Any]:
    """Run all three algorithms on the built-in sample data."""
    trucks = get_sample_trucks()
    orders = get_sample_orders()
    return {
        name: allocator.allocate(trucks, orders).model_dump()
        for name, allocator in ALLOCATORS.items()
    }


@app.post("/api/allocate/compare")
def compare_custom(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Run all three algorithms on caller-supplied trucks and orders."""
    try:
        trucks = [Truck(**t) for t in payload.get("trucks", [])]
        orders = [DeliveryOrder(**o) for o in payload.get("orders", [])]
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    if not trucks:
        raise HTTPException(status_code=400, detail="At least one truck is required.")
    if not orders:
        raise HTTPException(status_code=400, detail="At least one order is required.")

    return {
        name: allocator.allocate(trucks, orders).model_dump()
        for name, allocator in ALLOCATORS.items()
    }
