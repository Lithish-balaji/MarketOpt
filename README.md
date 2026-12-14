# MarketOpt

Marketing budget optimization and revenue prediction for Indian businesses.
Choose a business category and budget; MarketOpt splits the budget across marketing channels,
predicts clicks / enquiries / leads and new customers (cautious, expected, optimistic),
and shows revenue growth and ROAS.

No login, no database. Nothing is stored about visitors.
All benchmark values are synthetic starting assumptions, not verified advertising statistics.

```
MarketOpt/
  frontend/   React + Vite website
  backend/    FastAPI: calculations and API
  data/       benchmark dataset (platforms.csv, industries.csv)
  .gitignore
  README.md
```

## Run locally
Backend (terminal 1):

    cd backend
    pip install -r requirements.txt
    uvicorn app.main:app --reload          # http://localhost:8000/docs

Frontend (terminal 2):

    cd frontend
    npm install
    npm run dev                            # http://localhost:5173  (proxies /api to the backend)

## Deploy
**Backend (for example Render, Railway or any Python host).** Use the repository root as the project root.
- Build: `pip install -r backend/requirements.txt`
- Start: `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment: `ALLOWED_ORIGINS=https://your-frontend-url` (see `backend/.env.example`)

**Frontend (for example Vercel or Netlify).** Set the root directory to `frontend`.
- Build: `npm run build`, output: `dist`
- Environment: `VITE_API_URL=https://your-backend-url` (see `frontend/.env.example`)

## API
- `GET  /api/health`
- `GET  /api/meta`          business categories and budget categories
- `GET  /api/benchmarks`    cost and conversion assumptions
- `POST /api/optimize`
      {"business_category":"Restaurants and Cafes","budget":500000,"budget_category":"Mid",
       "revenue_before":1500000,"revenue_after":2750000}
  The two revenue fields are optional; figures that need them come back as null.

## How the numbers are produced
- Budget category sets the channel count: Budget 3, Mid 5, Premium 7 (highest allocation first);
  the budget is re-split across those channels in proportion. 0% platforms are excluded.
- Cost = base cost x business cost multiplier (rounded to 2 decimals).
  Medium conversion = base rate x conversion multiplier; cautious = 0.6x; optimistic = 1.5x.
- Responses (clicks, enquiries or leads) = channel budget / cost. Customers = responses x conversion rate.
- Revenue increase = after - before; growth % = increase / before x 100; ROAS = increase / budget.

## Backend files
- `app/models.py` dataset loader and request schema
- `app/calculations.py` allocation, assumptions and revenue maths
- `app/predictions.py` per-channel predictions and the overview
- `app/main.py` API routes

## Tests
    cd backend && python tests/test_engine.py
