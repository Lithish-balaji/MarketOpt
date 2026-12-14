import sys, types
try:
    import pydantic  # noqa: F401
except ImportError:  # lets the calculation tests run without installing the web dependencies
    m = types.ModuleType("pydantic"); m.BaseModel = object; m.Field = lambda *a, **k: None
    sys.modules["pydantic"] = m
"""Compares the Python engine with the original front-end JavaScript (needs node)."""
import json, math, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.models import Benchmarks
from app.predictions import optimize

def run(html_path):
    js = Path(__file__).with_name("parity_node.js")
    out = subprocess.run(["node", str(js), html_path], capture_output=True, text=True, check=True).stdout
    bm, cases, n = Benchmarks(), json.loads(out), 0
    close = lambda a, b: (a is None and b is None) or (a is not None and b is not None and math.isclose(a, b, rel_tol=1e-12, abs_tol=1e-9))
    for k in cases:
        py = optimize(bm, k["c"], k["B"], k["t"], k["rb"], k["ra"]); js_r = k["r"]
        assert len(py["channels"]) == len(js_r["ch"]), k
        for a, b in zip(py["channels"], js_r["ch"]):
            assert a["platform"] == b["p"], (k, a["platform"], b["p"])
            assert a["allocation_pct"] == b["pct"] and a["cost_per_unit"] == b["cpc"], k
            for x, y in [(a["amount"], b["amt"]), (a["responses"], b["clk"]),
                         (a["customers"]["cautious"], b["cu"]), (a["customers"]["expected"], b["eu"]),
                         (a["customers"]["optimistic"], b["ou"]),
                         (a["conversion_rate"]["expected"], b["e"])]:
                assert close(x, y), (k, x, y)
        o = py["overview"]
        assert o["top_channel"] == js_r["top"] and close(o["predicted_clicks"], js_r["tc"]) and close(o["expected_customers"], js_r["tu"]), k
        r = py["revenue"]
        assert close(r["increase"], js_r["inc"]) and close(r["growth_pct"], js_r["g"]) and close(r["roas"], js_r["roas"]), k
        n += 1
    return n

if __name__ == "__main__":
    print("parity cases matched:", run(sys.argv[1]))
