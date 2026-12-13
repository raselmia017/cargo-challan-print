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
}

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

  document.getElementById('printBtn').addEventListener('click', printChallan);
});

window.fillChallan = fillChallan;
window.getChallanData = getChallanData;
window.printChallan = printChallan;
