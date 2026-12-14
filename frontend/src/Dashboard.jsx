import { useEffect, useState } from 'react'
import { getBenchmarks, optimize } from './api.js'
import Results from './Results.jsx'
import { pct2 } from './format.js'

const TIERS = ['Budget', 'Mid', 'Premium']
const toNumber = (v) => (v === '' ? NaN : parseFloat(v))

function Assumptions({ rows }) {
  return (
    <details id="asm" className="empty" style={{ marginTop: 14 }}>
      <summary><b>CPC and conversion rates</b> (synthetic benchmark values, not verified statistics)</summary>
      <div style={{ maxHeight: 260, overflow: 'auto', marginTop: 10 }}>
        <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
          <tbody>
            <tr><th align="left">Business</th><th align="left">Platform</th><th>Cost ₹</th><th>Cautious</th><th>Expected</th><th>Optimistic</th></tr>
            {rows.map((r) => (
              <tr key={r.business_category + r.platform}>
                <td>{r.business_category}</td><td>{r.platform}</td><td align="center">{r.cost}</td>
                <td align="center">{pct2(r.cautious)}</td><td align="center">{pct2(r.expected)}</td><td align="center">{pct2(r.optimistic)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="note">Base cost and medium conversion rate are multiplied by the business-type multipliers. Cautious is 0.6x and optimistic is 1.5x of the adjusted medium rate. Cost means CPC for Meta, Google and YouTube, cost per tracked response for Influencer, cost per enquiry for Newspaper and Outdoor, and cost per qualified lead for Agencies.</div>
    </details>
  )
}

export default function Dashboard({ onHome }) {
  const [categories, setCategories] = useState([])
  const [rows, setRows] = useState([])
  const [category, setCategory] = useState('')
  const [tier, setTier] = useState('Budget')
  const [budget, setBudget] = useState('')
  const [before, setBefore] = useState('')
  const [after, setAfter] = useState('')
  const [data, setData] = useState(null)
  const [open, setOpen] = useState(null)
  const [message, setMessage] = useState(null)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    getBenchmarks()
      .then((d) => { setCategories(d.categories); setCategory(d.categories[0]); setRows(d.rows) })
      .catch(() => setMessage('Could not load business categories from the server. Please refresh the page.'))
  }, [])

  const run = async () => {
    const b = toNumber(budget), rb = toNumber(before), ra = toNumber(after)
    if (!(b > 0)) { setData(null); return setMessage('Enter a marketing budget greater than zero.') }
    try {
      const d = await optimize({
        business_category: category, budget: b, budget_category: tier,
        revenue_before: rb >= 0 ? rb : null, revenue_after: ra >= 0 ? ra : null,
      })
      setData(d); setOpen(null); setMessage(null)
    } catch {
      setData(null); setMessage('Could not get results from the server. Please try again.')
    }
  }

  return (
    <div id="app" style={{ display: 'block' }}>
      <div className={'shell' + (collapsed ? ' col' : '')} id="shell">
        <aside>
          <span className="logo">
            <svg width="22" height="22" viewBox="0 0 26 26"><path d="M3 22V14h4v8zM10 22V8h4v14zM17 22V3h4v19z" fill="#B82035" /></svg>
            Market<b>Opt</b>
          </span>
          <div>
            <label htmlFor="cat">Business Category</label>
            <select id="cat" value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="bud">Marketing Budget (₹)</label>
            <input id="bud" type="number" min="1" placeholder="e.g. 500000" value={budget} onChange={(e) => setBudget(e.target.value)} />
          </div>
          <div>
            <label>Budget Category</label>
            <div className="seg" id="bc">
              {TIERS.map((t) => <button key={t} className={t === tier ? 'on' : undefined} onClick={() => setTier(t)}>{t}</button>)}
            </div>
          </div>
          <button className="btn" id="opt" style={{ borderRadius: 12 }} onClick={run}>Optimize Budget</button>
        </aside>

        <main>
          <div className="top">
            <button className="ghost" id="tg" aria-label="Toggle input sidebar" onClick={() => setCollapsed(!collapsed)}>
              <svg className="ico" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" /></svg>Inputs
            </button>
            <button className="ghost home" onClick={onHome}>← Home</button>
          </div>
          <div className="rev">
            <h2>Revenue Inputs</h2>
            <div className="grid g2">
              <div>
                <label htmlFor="rb">Revenue Before Marketing (₹)</label>
                <input id="rb" type="number" min="0" placeholder="e.g. 1500000" value={before} onChange={(e) => setBefore(e.target.value)} />
              </div>
              <div>
                <label htmlFor="ra">Revenue After Marketing (₹, if known)</label>
                <input id="ra" type="number" min="0" placeholder="Leave blank if unknown" value={after} onChange={(e) => setAfter(e.target.value)} />
              </div>
            </div>
          </div>

          <div id="out">
            {message ? <div className="warn">{message}</div>
              : data ? <Results data={data} open={open} onToggle={(i) => setOpen(open === i ? null : i)} />
              : <div className="empty"><h2>Choose your inputs</h2>Pick a business category, enter a budget and select Optimize Budget. Budget split comes from your dataset. CPC and conversion rates are assumed values (see below).</div>}
          </div>
          <Assumptions rows={rows} />
          <p className="note">Calculations are done by the MarketOpt API. All benchmark values are synthetic starting assumptions, not verified statistics.</p>
        </main>
      </div>
    </div>
  )
}
