/*
 * Cargo Transportation Report (FORM-T) – challan filler & printer
 *
 * Fill the form from your own script:
 *   fillChallan({ reportNo: "R-101", vesselName: "OT. Binjaman  - 01", load_P1_dip: "1420" });
 *
 * Field names = the data-field attributes in index.html, e.g.
 *   reportNo, vesselName, challanNo, dateMonth, dateDay, dateYear, time, draftFwd, draftAft,
 *   load_P1_dip / load_P1_vol / load_P1_temp / load_P1_qty   (P1..P6, S1..S6)
 *   dis_P1_dip  / dis_P1_vol  / dis_P1_temp  / dis_P1_qty
 *   load_totalVol, load_totalTemp, load_totalQty  (dis_ same)
 *   load_obsDensity, load_density15, load_vcf, load_netVolume, load_wcf, load_qtyMt, load_usBarrels (dis_ same)
 *   load_remarks1..5, dis_remarks1..5
 *
 * You can also pass data in the URL: index.html?reportNo=R-101&challanNo=55
 * Every field can also be typed into directly on screen.
 *
 * AUTO CALCULATION: type Observed Density (e.g. 0.96750) and Temperature (Total row Temp °C).
 * Density@15°C (ASTM Table 53B), VCF (Table 54B), WCF (= D15 - 0.0011), Net Volume,
 * Qty in M.Tons and U.S. Barrels (net litres / 158.987) are filled automatically.
 * Total Volume is the sum of the tank volumes.
 */

// Sample values copied from the original PDF
const SAMPLE_DATA = {
  "vesselName": "OT. Binjaman  - 01",
  "dateMonth": "December",
  "dateDay": "02",
  "dateYear": "2026",
  "load_P1_dip": "1420",
  "load_P1_vol": "37204",
  "load_P1_temp": "29.00",
  "load_S1_dip": "1434",
  "load_S1_vol": "38001",
  "load_P2_dip": "2441",
  "load_P2_vol": "69063",
  "load_S2_dip": "2420",
  "load_S2_vol": "68792",
  "load_P3_dip": "1922",
  "load_P3_vol": "75577",
  "load_S3_dip": "1917",
  "load_S3_vol": "75200",
  "load_totalVol": "363837",
  "load_totalTemp": "29.00",
  "load_obsDensity": "0.96750",
  "load_density15": "0.9767",
  "load_vcf": "0.9903",
  "load_netVolume": "360308",
  "load_wcf": "0.9756",
  "load_qtyMt": "351.516",
  "load_remarks1": "Total =   36  Plastic Sealed by SOSCL (SNTT)",
  "load_remarks2": "JP- 148449         --  JP- 148483",
  "load_remarks3": "JP-                     --  JP-",
  "load_remarks4": "Broken Seal: JP -",
  "load_remarks5": "Sample: JP - 137887"
};

function fillChallan(data, clearOthers) {
  document.querySelectorAll('[data-field]').forEach(function (el) {
    const key = el.dataset.field;
    if (data && Object.prototype.hasOwnProperty.call(data, key)) {
      el.textContent = data[key] == null ? '' : String(data[key]);
    } else if (clearOthers) {
      el.textContent = '';
    }
  });
  if (typeof calcAll === 'function') calcAll();
}

/* ---- Auto calculation (ASTM D1250 Table 53B / 54B, generalized products) ---- */
function _alpha(rho) {            // rho = density @15°C in kg/m³
  if (rho < 770.5) return 346.4228 / (rho * rho) + 0.4388 / rho;          // gasolines
  if (rho < 787.5) return -0.00336312 + 2680.3206 / (rho * rho);         // transition zone
  if (rho < 838.5) return 594.5418 / (rho * rho);                        // jet fuels / kerosene
  return 186.9696 / (rho * rho) + 0.4862 / rho;                          // fuel oils / diesel
}
function vcf54B(rho15, t) {       // Volume Correction Factor to 15°C
  const a = _alpha(rho15), dt = t - 15;
  return Math.exp(-a * dt * (1 + 0.8 * a * dt));
}
function density15_53B(obs, t) {  // obs & result in kg/m³; includes glass hydrometer correction
  const dt = t - 15;
  const corrected = obs * (1 - 0.000023 * dt - 0.00000002 * dt * dt);
  let r = corrected;
  for (let i = 0; i < 50; i++) {
    const next = corrected / vcf54B(r, t);
    if (Math.abs(next - r) < 1e-7) { r = next; break; }
    r = next;
  }
  return r;
}
function _num(v) {
  const n = parseFloat(String(v || '').replace(/,/g, '').trim());
  return isFinite(n) ? n : null;
}
function _get(f) { const el = document.querySelector('[data-field="' + f + '"]'); return el ? el.textContent : ''; }
function _set(f, v) { const el = document.querySelector('[data-field="' + f + '"]'); if (el && document.activeElement !== el) el.textContent = v; }

// side = 'load' or 'dis'
function calcSide(side) {
  const tanks = ['P1','S1','P2','S2','P3','S3','P4','S4','P5','S5','P6','S6'];

  // Total volume = sum of tank volumes (only when at least one tank volume is filled)
  let sum = 0, anyVol = false, temps = [];
  tanks.forEach(function (t) {
    const v = _num(_get(side + '_' + t + '_vol'));
    if (v !== null) { sum += v; anyVol = true; }
    const tp = _num(_get(side + '_' + t + '_temp'));
    if (tp !== null) temps.push(tp);
  });
  if (anyVol) _set(side + '_totalVol', String(Math.round(sum)));

  const vol = _num(_get(side + '_totalVol'));
  let temp = _num(_get(side + '_totalTemp'));
  if (temp === null && temps.length) temp = temps.reduce(function (a, b) { return a + b; }, 0) / temps.length;
  let obs = _num(_get(side + '_obsDensity'));

  const outs = ['density15','vcf','netVolume','wcf','qtyMt','usBarrels'];
  if (obs === null || temp === null) { outs.forEach(function (f) { _set(side + '_' + f, ''); }); return; }
  if (obs < 2) obs = obs * 1000;                 // g/ml -> kg/m³

  const d15 = Math.round(density15_53B(obs, temp) / 1000 * 10000) / 10000;  // g/ml, 4 dp
  const vcf = Math.round(vcf54B(d15 * 1000, temp) * 10000) / 10000;         // 4 dp
  const wcf = Math.round((d15 - 0.0011) * 10000) / 10000;                   // weight in air
  _set(side + '_density15', d15.toFixed(4));
  _set(side + '_vcf', vcf.toFixed(4));
  _set(side + '_wcf', wcf.toFixed(4));

  if (vol === null) { ['netVolume','qtyMt','usBarrels'].forEach(function (f) { _set(side + '_' + f, ''); }); return; }
  const net = Math.round(vol * vcf);                                         // litres @15°C
  const mt = net * wcf / 1000;
  _set(side + '_netVolume', String(net));
  _set(side + '_qtyMt', mt.toFixed(3));
  _set(side + '_usBarrels', (net / 158.987).toFixed(2));
}
function calcAll() { calcSide('load'); calcSide('dis'); }

function getChallanData() {
  const out = {};
  document.querySelectorAll('[data-field]').forEach(function (el) {
    out[el.dataset.field] = el.textContent;
  });
  return out;
}

function printChallan() {
  window.print();
}

document.addEventListener('DOMContentLoaded', function () {
  // Make each field editable on screen
  document.querySelectorAll('[data-field]').forEach(function (el) {
    el.contentEditable = 'true';
    el.spellcheck = false;
  });

  fillChallan(SAMPLE_DATA, true);

  // Values from the URL override the sample
  const params = new URLSearchParams(window.location.search);
  const fromUrl = {};
  params.forEach(function (v, k) { fromUrl[k] = v; });
  if (Object.keys(fromUrl).length) fillChallan(fromUrl);

  // Recalculate whenever a field is typed into
  document.addEventListener('input', function (e) {
    if (e.target && e.target.dataset && e.target.dataset.field) calcAll();
  });
  calcAll();

  document.getElementById('printBtn').addEventListener('click', printChallan);
});

window.fillChallan = fillChallan;
window.getChallanData = getChallanData;
window.printChallan = printChallan;
