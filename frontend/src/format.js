export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN')
export const num = (n) => Math.round(n).toLocaleString('en-IN')
export const pct2 = (x) => (x * 100).toFixed(2) + '%'
