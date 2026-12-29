# Bailey's Med Schedule

## Files
- `index.html`: self-contained build. Open it directly in a browser, or serve it with GitHub Pages.
- `Bailey's Med Schedule (standalone).html`: identical to `index.html`.
- `Bailey's Med Schedule.html`: source page. Loads `app.jsx` and `tweaks-panel.jsx`, so serve it over HTTP
  (for example `python3 -m http.server`); it does not work when opened from disk.
- `app.jsx`, `tweaks-panel.jsx`: application code.

`index.html` is not rebuilt automatically when you edit the source files.

## Printing
- Week: one line per day, portrait.
- Month: portrait or landscape, filling a letter page, with medication icons.
- Custom range: one day per line (portrait) or two (landscape), up to 62 days per page.

Where the browser blocks the print window, Print downloads a printable HTML copy instead.

## Data
The page always opens with a sample: Bailey's profile with randomly generated medications, dose
history and date of birth. It stores nothing in the browser.

1. Choose **Import history** and pick your history file.
2. Log doses or change settings.
3. Choose **Export history** to download an updated file before you leave. The page warns you if you forget.

Leaving or reloading the page clears your data and brings the sample back. Never commit a history file here: this repository is public.
