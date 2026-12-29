# Bailey's Med Schedule

## Files
- `index.html`: self-contained build. Open it directly in a browser, or serve it with GitHub Pages.
- `Bailey's Med Schedule (standalone).html`: identical to `index.html`.
- `Bailey's Med Schedule.html`: source page. Loads `app.jsx` and `tweaks-panel.jsx`, so serve it over HTTP
  (for example `python3 -m http.server`); it does not work when opened from disk.
- `app.jsx`, `tweaks-panel.jsx`: application code.

`index.html` is not rebuilt automatically when you edit the source files.

## Printing
All views print on US Letter paper, portrait or landscape.
- Week and Month: one page.
- Custom range: up to 21 days per page, with each medication's icon in its boxes.
- Custom range boxes have a small square to tick by pen.
- Each dose box has a "Food:" line with blank space for writing in feedings. Turn them off in Settings > Print to fit up to 62 days of a custom range per page.
- Settings > Medications > Print color fills a medication's boxes with a light tint in the Month and Custom printouts. The default is blank.

Where the browser blocks the print window, Print downloads a printable HTML copy instead.

## Data
The page always opens with a sample: Bailey's profile and medications with a randomly generated
dose history. It stores nothing in the browser.

1. Choose **Import history** and pick your history file.
2. Log doses or change settings.
3. Choose **Export history** to download an updated file before you leave. The page warns you if you forget.

Leaving or reloading the page clears your data and brings the sample back. Never commit a history file here: this repository is public.
