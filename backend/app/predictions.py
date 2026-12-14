"""Channel predictions: responses (clicks / enquiries / leads) and customers per scenario."""
from .calculations import allocate, assumptions, revenue_metrics
from .models import Benchmarks

SOURCE = "synthetic benchmark"


def predict_channels(bm: Benchmarks, category_name: str, budget: float, budget_category: str) -> list:
    cat = bm.categories[category_name]
    channels = []
    for platform, pct, amount in allocate(cat, budget, budget_category):
        p = bm.platforms[platform]
        cost, c, e, o = assumptions(p, cat)
        responses = amount / cost
        channels.append({
            "platform": platform, "allocation_pct": pct, "amount": amount,
            "cost_label": p.cost_label, "cost_per_unit": cost,
            "response_label": p.response_label, "responses": responses, "source": SOURCE,
            "conversion_rate": {"cautious": c, "expected": e, "optimistic": o},
            "customers": {"cautious": responses * c, "expected": responses * e, "optimistic": responses * o},
        })
    channels.sort(key=lambda x: -x["customers"]["expected"])  # best expected performer first
    return channels


def optimize(bm: Benchmarks, business_category: str, budget: float, budget_category: str,
             revenue_before=None, revenue_after=None) -> dict:
    channels = predict_channels(bm, business_category, budget, budget_category)
    return {
        "input": {"business_category": business_category, "budget": budget, "budget_category": budget_category},
        "overview": {
            "total_budget": budget,
            "top_channel": channels[0]["platform"],
            "predicted_clicks": sum(x["responses"] for x in channels if x["response_label"] == "clicks"),
            "expected_customers": sum(x["customers"]["expected"] for x in channels),
        },
        "channels": channels,
        "revenue": revenue_metrics(budget, revenue_before, revenue_after),
    }
