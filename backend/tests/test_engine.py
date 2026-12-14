import sys, types
try:
    import pydantic  # noqa: F401
except ImportError:  # lets the calculation tests run without installing the web dependencies
    m = types.ModuleType("pydantic"); m.BaseModel = object; m.Field = lambda *a, **k: None
    sys.modules["pydantic"] = m
import math, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.models import Benchmarks
from app.predictions import optimize

bm = Benchmarks()

def test_tier_channel_counts():
    for tier, n in {"Budget": 3, "Mid": 5, "Premium": 7}.items():
        assert len(optimize(bm, "Restaurants and Cafes", 100000, tier)["channels"]) == n

def test_saas_has_only_five_channels_even_on_premium():
    assert len(optimize(bm, "SaaS and Technology", 100000, "Premium")["channels"]) == 5

def test_allocation_resplit_sums_to_100():
    for c in bm.categories:
        for t in ("Budget", "Mid", "Premium"):
            ch = optimize(bm, c, 100000, t)["channels"]
            assert math.isclose(sum(x["allocation_pct"] for x in ch), 100, abs_tol=1e-9)

def test_restaurant_budget_tier_hand_calc():
    # Budget tier = Meta 35, Influencer 25, Google 15 -> re-split over 75
    out = optimize(bm, "Restaurants and Cafes", 100000, "Budget")
    meta = next(x for x in out["channels"] if x["platform"].startswith("Meta"))
    assert meta["allocation_pct"] == 46.7 and meta["cost_per_unit"] == 9.0
    assert math.isclose(meta["conversion_rate"]["expected"], 0.024)

def test_revenue_metrics_and_optional_inputs():
    r = optimize(bm, "Tourism and Travel", 100000, "Mid", 500000, 800000)["revenue"]
    assert (r["increase"], r["growth_pct"], r["roas"]) == (300000, 60.0, 3.0)
    r = optimize(bm, "Tourism and Travel", 100000, "Mid", 500000, None)["revenue"]
    assert r["increase"] is None and r["roas"] is None
    r = optimize(bm, "Tourism and Travel", 100000, "Mid", 0, 800000)["revenue"]
    assert r["growth_pct"] is None and r["roas"] == 8.0

def test_channels_sorted_by_expected_customers():
    ch = optimize(bm, "Real Estate", 100000, "Premium")["channels"]
    v = [x["customers"]["expected"] for x in ch]
    assert v == sorted(v, reverse=True)

if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"):
            f(); print("PASS", n)
