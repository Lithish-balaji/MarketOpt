"""MarketOpt API. Stateless: no login, no database, nothing stored per visitor."""
import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .calculations import TIER_CHANNELS, benchmark_table
from .models import Benchmarks, OptimizeRequest
from .predictions import optimize

bm = Benchmarks()  # loaded once at startup from /data
app = FastAPI(title="MarketOpt API", version="2.0.0")

# Comma-separated list of frontend URLs allowed to call this API, e.g. https://marketopt.vercel.app
origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET", "POST"], allow_headers=["*"])


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/meta")
def meta():
    return {"business_categories": list(bm.categories), "budget_categories": list(TIER_CHANNELS)}


@app.get("/api/benchmarks")
def benchmarks():
    return benchmark_table(bm)


@app.post("/api/optimize")
def run_optimize(req: OptimizeRequest):
    if req.business_category not in bm.categories:
        raise HTTPException(status_code=422, detail=f"Unknown business_category '{req.business_category}'")
    return optimize(bm, req.business_category, req.budget, req.budget_category,
                    req.revenue_before, req.revenue_after)
