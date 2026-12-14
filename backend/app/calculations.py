"""Budget allocation and revenue maths (mirrors the approved dashboard calculation)."""
import math
from decimal import ROUND_HALF_UP, Decimal

from .models import Benchmarks, Category, Platform

TIER_CHANNELS = {"Budget": 3, "Mid": 5, "Premium": 7}  # budget category -> max channels
CAUTIOUS_FACTOR, OPTIMISTIC_FACTOR = 0.6, 1.5          # relative to the medium conversion rate


def _fixed1(x: float) -> float:
    """Round to 1 decimal, halves up (same as the dashboard's toFixed(1))."""
    return float(Decimal(x).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))


def _round_half_up(x: float) -> float:
    return math.floor(x + 0.5)


def assumptions(p: Platform, cat: Category):
    """Adjusted cost (2 dp) and cautious / expected / optimistic conversion rates (fractions)."""
    cost = _round_half_up(p.base_cost * cat.cost_multiplier * 100) / 100
    e = p.cr_medium_pct * cat.conversion_multiplier
    return cost, e * CAUTIOUS_FACTOR / 100, e / 100, e * OPTIMISTIC_FACTOR / 100


def allocate(cat: Category, budget: float, budget_category: str):
    """Top-N channels by allocation, budget re-split in proportion (last channel takes the remainder)."""
    rows = sorted(cat.allocation, key=lambda r: -r[1])[: TIER_CHANNELS[budget_category]]
    total, acc, out = sum(v for _, v in rows), 0.0, []
    for i, (platform, alloc) in enumerate(rows):
        pct = _fixed1(100 - acc) if i == len(rows) - 1 else _fixed1(alloc / total * 100)
        acc += pct
        out.append((platform, pct, budget * pct / 100))
    return out


def revenue_metrics(budget: float, before, after) -> dict:
    has_before = before is not None and before >= 0
    increase = (after - before) if (after is not None and has_before) else None
    return {
        "before": before if has_before else None,
        "after": after,
        "increase": increase,
        "growth_pct": increase / before * 100 if increase is not None and before > 0 else None,
        "roas": increase / budget if increase is not None else None,
    }


def benchmark_table(bm: Benchmarks) -> dict:
    """Every category x platform assumption, for the dashboard's assumptions panel."""
    rows = []
    for cat in bm.categories.values():
        for platform, alloc in cat.allocation:
            cost, c, e, o = assumptions(bm.platforms[platform], cat)
            rows.append({"business_category": cat.name, "platform": platform, "allocation_pct": alloc,
                         "cost": cost, "cautious": c, "expected": e, "optimistic": o})
    return {"categories": list(bm.categories), "rows": rows}
