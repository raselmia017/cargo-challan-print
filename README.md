# Cargo Transportation Report (FORM-T) – A4 Challan

A4 white page made with HTML, CSS and JavaScript that copies the layout of `reference/Vessel Dip Format - 02.pdf` point for point. The **Print** button under the page prints the challan on A4 (the button itself is not printed).

## Files
- `index.html` – the A4 page and the Print button layout
- `style.css` – A4 size, print rules, fonts
- `script.js` – fills data and prints
- `assets/logo.jpg` – Summit logo taken from the original PDF
- `assets/fonts/` – Carlito (same letter widths as Calibri, SIL Open Font License)
- `reference/` – backup of the original PDF

## Filling data from a script
```js
fillChallan({ reportNo: "R-101", challanNo: "55", load_P1_dip: "1420", load_P1_vol: "37204" });
fillChallan({ ... }, true);   // second argument true = clear every other field first
getChallanData();             // read back all values
printChallan();               // open the print dialog
```
Or by URL: `index.html?reportNo=R-101&challanNo=55`

Field names are the `data-field` attributes in `index.html` (see the comment at the top of `script.js`).

## Printing tips
In the print dialog choose paper **A4**, margins **None**, scale **100%**, and turn on **Background graphics**.
