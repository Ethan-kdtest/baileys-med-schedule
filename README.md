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
- Custom range: up to 21 days per page (24 in landscape), with each medication's icon in its boxes.
- Custom range boxes have a small square to tick by pen.
- Each dose box has a "Food:" line with blank space for writing in feedings. Turn them off in Settings > Print to fit up to 62 days of a custom range per page.
- Settings > Medications > Print color fills a medication's boxes with a light tint in the Month and Custom printouts. The default is blank.
- Settings > Instructions: text entered there prints as a cover page before the schedule. **Translate to Russian** prints both languages side by side.

Where the browser blocks the print window, Print downloads a printable HTML copy instead.

## Data
The page always opens with a sample: Bailey's profile, medications and instructions with a randomly
generated dose history. It stores nothing in the browser.

1. Choose **Import history** and pick your history file.
2. Log doses or change settings.
3. Choose **Export history** to download an updated file before you leave. The page warns you if you forget.

Translation runs on the device in Chrome and Edge on a computer. Other browsers ask first, then send the instructions text to the online service MyMemory.

Leaving or reloading the page clears your data and brings the sample back. Never commit a history file here: this repository is public.
