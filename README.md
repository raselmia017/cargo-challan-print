# Cargo Transportation Report (FORM-T) – A4 Challan

A4 white page made with HTML, CSS and JavaScript that copies the layout of `reference/Vessel Dip Format - 02.pdf` point for point. The **Print** button under the page prints the challan on A4 (the button itself is not printed).

## Files
- `index.html` – everything in one file: the A4 page, Print button, styles, JavaScript (calculations, seal count, printing) and the embedded Carlito font (same letter widths as Calibri, SIL Open Font License)
- `assets/logo.jpg` – Summit logo taken from the original PDF (kept outside the HTML)
- `reference/` – backup of the original PDF

## Filling data from a script
```js
fillChallan({ reportNo: "R-101", challanNo: "55", load_P1_dip: "1420", load_P1_vol: "37204" });
fillChallan({ ... }, true);   // second argument true = clear every other field first
getChallanData();             // read back all values
printChallan();               // open the print dialog
```
Or by URL: `index.html?reportNo=R-101&challanNo=55`

Field names are the `data-field` attributes in `index.html` (see the comment at the top of the `<script>` block in `index.html`).

## Printing tips
In the print dialog choose paper **A4**, margins **None**, scale **100%**, and turn on **Background graphics**.
