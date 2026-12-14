import { useState } from 'react'
import Icon, { PlatformIcon } from './Icon.jsx'
import { inr, num, pct2 } from './format.js'

const PALETTE = [
  'var(--red)', 'var(--char)',
  'color-mix(in srgb,var(--char) 45%,var(--off))',
  'color-mix(in srgb,var(--red) 40%,var(--off))',
  'color-mix(in srgb,var(--char) 70%,var(--off))',
  'var(--line)',
]
const NA = 'Not available'

const Metric = ({ icon, label, value, big }) => (
  <div className="m">
    <small><Icon name={icon} />{label}</small>
    <strong style={big ? { fontSize: 20 } : undefined}>{value}</strong>
  </div>
)

function Donut({ channels }) {
  const [tip, setTip] = useState(null)
  let offset = 0
  return (
    <div id="dn" style={{ position: 'relative', width: 130, height: 130 }}>
      <svg viewBox="0 0 42 42" width="130" height="130" role="img" aria-label="Budget split by platform"
        style={{ transform: 'rotate(-90deg)', overflow: 'visible' }}>
        {channels.map((x, i) => {
          const o = offset
          offset += x.allocation_pct
          return (
            <circle key={x.platform} r="15.915" cx="21" cy="21" fill="none"
              strokeWidth={tip && tip.i === i ? 7.5 : 6}
              strokeDasharray={`${x.allocation_pct} ${100 - x.allocation_pct}`} strokeDashoffset={-o}
              style={{ stroke: PALETTE[i % 6], cursor: 'pointer', transition: 'stroke-width .15s' }}
              onMouseEnter={(e) => setTip({ i, x: e.clientX, y: e.clientY })}
              onMouseMove={(e) => setTip({ i, x: e.clientX, y: e.clientY })}
              onMouseLeave={() => setTip(null)} />
          )
        })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontWeight: 700, pointerEvents: 'none' }}>100%</div>
      {tip && (
        <div style={{ position: 'fixed', left: tip.x + 14, top: tip.y + 14, background: 'var(--char)', color: '#fff', padding: '8px 12px', borderRadius: 10, fontSize: 13, pointerEvents: 'none', zIndex: 9, boxShadow: '0 4px 14px rgba(0,0,0,.3)' }}>
          <b>{channels[tip.i].platform}</b><br />{channels[tip.i].allocation_pct}% · {inr(channels[tip.i].amount)}
        </div>
      )}
    </div>
  )
}

function Detail({ x }) {
  const cost = x.cost_per_unit.toFixed(2)
  return (
    <div className="detail" style={{ marginTop: 14 }}>
      <h3 style={{ margin: '0 0 10px' }}>{x.platform}</h3>
      <table><tbody>
        <tr><td>Allocated budget</td><td>{inr(x.amount)}</td></tr>
        <tr><td>Budget allocation</td><td>{x.allocation_pct}%</td></tr>
        <tr><td>{x.cost_label} ({x.source})</td><td>₹{cost}</td></tr>
        <tr><td>Estimated {x.response_label} = {inr(x.amount)} ÷ ₹{cost}</td><td>{num(x.responses)}</td></tr>
        <tr><td>Conversion rate, expected ({x.source})</td><td>{pct2(x.conversion_rate.expected)}</td></tr>
      </tbody></table>
      <div className="sc">
        {[['cautious', 'Cautious'], ['expected', 'Expected'], ['optimistic', 'Optimistic']].map(([k, label]) => (
          <div key={k} className={k === 'expected' ? 'ex' : undefined}>
            <small>{label} · {pct2(x.conversion_rate[k])}</small><b>{num(x.customers[k])}</b><small>customers</small>
          </div>
        ))}
      </div>
    </div>
  )
}

// data = response of POST /api/optimize
export default function Results({ data, open, onToggle }) {
  const { channels, overview, revenue: rv } = data
  const budget = data.input.budget
  const top = channels[0].platform
  const growth = rv.growth_pct
  return (
    <>
      <h2>Marketing Overview</h2>
      <div className="grid g4">
        <Metric icon="wallet" label="Total Marketing Budget" value={inr(budget)} />
        <div className="m">
          <small><Icon name="star" />Top Performing Channel</small>
          <strong style={{ fontSize: 20 }} title={top}>{top.replace(/\s*\(.*\)/, '')}</strong>
        </div>
        <Metric icon="click" label="Predicted Clicks (digital ads)" value={num(overview.predicted_clicks)} />
        <Metric icon="users" label="Expected New Customers" value={num(overview.expected_customers)} />
      </div>

      <h3>Channel Allocation</h3>
      <div className="donut">
        <Donut channels={channels} />
        <div className="note" style={{ maxWidth: '36ch' }}>Select a channel to see its clicks, conversion rate and customer scenarios.</div>
      </div>

      <div className="grid g3" style={{ marginTop: 14 }}>
        {channels.map((x, i) => (
          <div key={x.platform} className={'card' + (open === i ? ' open' : '')} tabIndex={0} role="button"
            aria-expanded={open === i} onClick={() => onToggle(i)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(i) } }}>
            <span className="ic"><PlatformIcon platform={x.platform} /></span>
            <b>{x.platform}</b><span className="pct">{x.allocation_pct}%</span><span></span>
            <span className="amt">{inr(x.amount)}</span>
          </div>
        ))}
      </div>
      {open !== null && <Detail x={channels[open]} />}

      <h3>Revenue &amp; ROAS Analysis</h3>
      <div className="grid g3">
        <Metric icon="bars" label="Revenue Before Marketing" value={rv.before != null ? inr(rv.before) : NA} />
        <Metric icon="bars" label="Revenue After Marketing" value={rv.after != null ? inr(rv.after) : NA} />
        <Metric icon="bars" label="Revenue Increase" value={rv.increase != null ? inr(rv.increase) : NA} />
        <Metric icon="trend" label="Revenue Growth" value={growth != null ? (growth >= 0 ? '+' : '') + growth.toFixed(2) + '%' : NA} />
        <Metric icon="target" label="ROAS" value={rv.roas != null ? rv.roas.toFixed(2) + 'x' : NA} />
      </div>
      {rv.after == null && <div className="warn">Some metrics are unavailable: enter revenue after marketing.</div>}
    </>
  )
}
