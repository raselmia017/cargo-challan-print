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
 *   load_sealBy, load_seal1From, load_seal1To, load_seal2From, load_seal2To,
 *   load_brokenSeal, load_sampleSeal, load_sealTotal (auto)   (dis_ same)
 *
 * You can also pass data in the URL: index.html?reportNo=R-101&challanNo=55
 * Every field can also be typed into directly on screen.
 *
 * AUTO CALCULATION: type Observed Density (e.g. 0.96750) and Temperature (Total row Temp °C).
 * Density@15°C (ASTM Table 53B), VCF (Table 54B), WCF (= D15 - 0.0011), Net Volume,
 * Qty in M.Tons and U.S. Barrels (net litres / 158.987) are filled automatically.
 * Total Volume is the sum of the tank volumes.
 * SEAL COUNT: Total = seals in range 1 + range 2 + Sample seal(s) - Broken seal(s).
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
  "load_sealBy": "SOSCL (SNTT)",
  "load_seal1From": "148449",
  "load_seal1To": "148483",
  "load_sampleSeal": "137887"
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

/* ---- Auto calculation: ASTM D1250-80 / API 2540 (1980) Tables 53B, 54B & 56 ----
   Rounding follows the 1980 implementation procedure (half-up on the written figure):
   - observed density -> 0.1 kg/m3, temperature -> nearest 0.05 °C
   - Table 53B iteration: CTL to 6 dp, density @15 to 3 dp, stop when change < 0.05 kg/m3
     (0.07 in the transition zone); final density @15 to 0.1 kg/m3
   - Table 54B VCF (table value) to 4 dp; Table 56 WCF to 4 dp
   - net volume to whole litres, metric tons to 3 dp                                   */
function _r(x, d) {                 // half-up rounding, safe against binary float error
  const s = Number(x).toPrecision(15);
  const v = Math.round(Math.abs(Number(s + 'e' + d)) + 1e-9) * (x < 0 ? -1 : 1);
  return Number(v + 'e-' + d);
}
function _t05(t) { return _r(Math.round(_r(t, 6) / 0.05) * 0.05, 2); }   // nearest 0.05 °C
function _alpha(rho) {            // rho = density @15°C in kg/m³ (Table 53B/54B constants)
  if (rho < 770.5) return 346.4228 / (rho * rho) + 0.4388 / rho;          // gasolines
  if (rho < 787.5) return -0.00336312 + 2680.3206 / (rho * rho);         // transition zone
  if (rho < 838.5) return 594.5418 / (rho * rho);                        // jet fuels / kerosene
  return 186.9696 / (rho * rho) + 0.4862 / rho;                          // fuel oils / diesel
}
function _ctl(rho15, t) {
  const a = _alpha(rho15), dt = t - 15;
  return Math.exp(-a * dt * (1 + 0.8 * a * dt));
}
function vcf54B(rho15, t) {       // Table 54B: VCF to 15 °C, table value 4 dp
  return _r(_ctl(_r(rho15, 1), _t05(t)), 4);
}
function density15_53B(obs, t) {  // Table 53B: obs & result in kg/m³, glass hydrometer correction included
  obs = _r(obs, 1); t = _t05(t);
  const dt = t - 15;
  const corrected = obs * (1 - 0.000023 * dt - 0.00000002 * dt * dt);
  let r = _r(corrected, 3);
  for (let i = 0; i < 100; i++) {
    const next = _r(corrected / _r(_ctl(r, t), 6), 3);
    const lim = (next >= 770.5 && next < 787.5) ? 0.07 : 0.05;
    const done = Math.abs(next - r) < lim;
    r = next;
    if (done) break;
  }
  return _r(r, 1);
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

  const d15kg = density15_53B(obs, temp);                // kg/m³, 1 dp
  const d15 = _r(d15kg / 1000, 4);                       // g/ml, 4 dp
  const vcf = vcf54B(d15kg, temp);                       // Table 54B, 4 dp
  const wcf = _r((d15kg - 1.1) / 1000, 4);               // Table 56, weight in air, 4 dp
  _set(side + '_density15', d15.toFixed(4));
  _set(side + '_vcf', vcf.toFixed(4));
  _set(side + '_wcf', wcf.toFixed(4));

  if (vol === null) { ['netVolume','qtyMt','usBarrels'].forEach(function (f) { _set(side + '_' + f, ''); }); return; }
  const net = _r(vol * vcf, 0);                          // litres @15°C, whole litres
  const mt = _r(net * wcf / 1000, 3);                    // metric tons in air, 3 dp
  _set(side + '_netVolume', String(net));
  _set(side + '_qtyMt', mt.toFixed(3));
  _set(side + '_usBarrels', _r(net / 158.987, 2).toFixed(2));
}

/* ---- Seal count ----
   Total = (range 1) + (range 2) + sample seal numbers - broken seal numbers
   A range counts both ends (148449 .. 148483 = 35). Only one end filled = 1 seal.
   Broken / Sample: one serial = 1 seal; two serials (JP 148450 JP 148455) = range;
   comma list 148455,56,57,58 = 4 seals (short numbers keep the leading digits). */
function _intOf(v) { const m = String(v || '').match(/\d+/); return m ? parseInt(m[0], 10) : null; }
function _countRange(a, b) {
  const x = _intOf(a), y = _intOf(b);
  if (x !== null && y !== null) return Math.abs(y - x) + 1;
  return (x !== null || y !== null) ? 1 : 0;
}
function _expand(full, short) {     // "148455" + "58" -> 148458 (short serials keep the leading digits)
  if (short.length >= full.length) return parseInt(short, 10);
  return parseInt(full.slice(0, full.length - short.length) + short, 10);
}
function _countList(v) {
  // Comma-separated parts are single seals:  148455,56,57,58  = 4
  // Two serials in one part are a range:     148450 JP 148455 / 148450-148455 / 148450-55 = 6
  let n = 0;
  String(v || '').split(/[,;]+/).forEach(function (part) {
    const nums = part.match(/\d+/g);
    if (!nums) return;
    if (nums.length === 1) { n += 1; return; }
    const a = parseInt(nums[0], 10), b = _expand(nums[0], nums[nums.length - 1]);
    n += Math.abs(b - a) + 1;
  });
  return n;
}
function calcSeals(side) {
  const g = function (f) { return _get(side + '_' + f); };
  const any = ['seal1From','seal1To','seal2From','seal2To','brokenSeal','sampleSeal']
    .some(function (f) { return /\d/.test(g(f)); });
  if (!any) { _set(side + '_sealTotal', ''); return; }
  const total = _countRange(g('seal1From'), g('seal1To')) + _countRange(g('seal2From'), g('seal2To'))
              + _countList(g('sampleSeal')) - _countList(g('brokenSeal'));
  _set(side + '_sealTotal', String(Math.max(total, 0)));
}
function calcAll() { calcSide('load'); calcSide('dis'); calcSeals('load'); calcSeals('dis'); }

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
