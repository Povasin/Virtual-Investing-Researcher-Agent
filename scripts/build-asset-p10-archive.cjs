// Freeze the dated asset observations and the fixed-rate P10 model.
// Run only when intentionally replacing the model archive, never on a page view.
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(__dirname, '../data/educational');
const source = JSON.parse(fs.readFileSync(path.join(dir, 'forecast-snapshots.json'), 'utf8'));
const rates = { A: -18, B: -7, O1: -0.8, O2: -0.8 };
const result = {};
for (const [key, asset] of Object.entries(source)) {
  const prices = new Map(Object.values(asset.snapshots).flat().map(([issued, , price]) => [issued, price]));
  for (const [date, price] of Object.entries(asset.closes)) prices.set(date, price);
  const rate = rates[key];
  result[key] = {
    prices: [...prices].sort(([a], [b]) => a.localeCompare(b)),
    // The source archive uses a different forecast model. Reuse its saved date
    // pairs and issue prices, not its prediction values.
    p10: asset.snapshots['21'].map(([issued, target, price]) => [
      issued, target, rate, Math.round(price * (1 + rate / 100) * 100) / 100
    ])
  };
}
fs.writeFileSync(path.join(dir, 'asset-p10-archive.json'), JSON.stringify(result) + '\n');
