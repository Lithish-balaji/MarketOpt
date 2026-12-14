"""Data models: benchmark dataset loader and the API request schema."""
import csv
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Literal, Optional

from pydantic import BaseModel, Field

# data/ sits at the repository root; override with the DATA_DIR environment variable
DATA_DIR = Path(os.getenv("DATA_DIR") or Path(__file__).resolve().parents[2] / "data")


@dataclass(frozen=True)
class Platform:
    name: str
    base_cost: float
    cost_label: str
    response_label: str
    cr_medium_pct: float


@dataclass(frozen=True)
class Category:
    name: str
    cost_multiplier: float
    conversion_multiplier: float
    allocation: tuple  # ((platform, pct), ...) in dataset order, 0% platforms removed


class Benchmarks:
    def __init__(self, data_dir: Path = DATA_DIR):
        self.platforms: dict[str, Platform] = {}
        self.categories: dict[str, Category] = {}
        with open(Path(data_dir) / "platforms.csv", newline="", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                self.platforms[r["platform"]] = Platform(
                    r["platform"], float(r["base_cost"]), r["cost_label"],
                    r["response_label"], float(r["cr_medium_pct"]))
        with open(Path(data_dir) / "industries.csv", newline="", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                alloc = [(p, float(r[p])) for p in self.platforms]
                if abs(sum(v for _, v in alloc) - 100) > 1e-9:
                    raise ValueError(f"Allocation for {r['business_category']} does not sum to 100")
                self.categories[r["business_category"]] = Category(
                    r["business_category"], float(r["cost_multiplier"]),
                    float(r["conversion_multiplier"]), tuple((p, v) for p, v in alloc if v > 0))


class OptimizeRequest(BaseModel):
    business_category: str
    budget: float = Field(gt=0, le=1_000_000_000, description="Marketing budget in INR")
    budget_category: Literal["Budget", "Mid", "Premium"]
    revenue_before: Optional[float] = Field(default=None, ge=0)
    revenue_after: Optional[float] = Field(default=None, ge=0)
