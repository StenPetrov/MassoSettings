# MASSO G3 Touch settings viewer

[Open the F1 Setup viewer](https://stenpetrov.github.io/MassoSettings/)

A read-only reference for manually entering settings on a controller. On v5, use **Save Printable File** in the calibration backup window. Browse for the resulting .txt file or drop it onto the viewer.

Choose a machine setting to open its window. Left and right arrow keys step through the sections. Esc closes the window. **Print** includes the entire export, including all tool slots. **Print Section** prints the current window. The tool table and work offsets are available from the same screen for convenience.

The viewer reads printable text locally and stores the last accepted file in this browser's local storage. **Clear File** removes the saved copy. People using the same browser profile can see it. Private browsing or disabled storage may prevent persistence.

Tested with G3 Touch v5.07 printable format v2.30. Other versions may include different fields. The viewer includes fields seen on the v5.13 setup screens and labels omitted values **Not in export**. The single v5.07 homing rate appears under Linear. Angular requires its own value. Axis resolution and maximum pulse rate are calculated from the motion settings when available.

Empty numbered I/O rows represent pins without exported assignments. A dash means no value was supplied. The viewer has no live signals and cannot read .htg backups or control the machine. Check the source export and machine documentation before operation.

## Development

The site is static HTML, CSS and JavaScript. GitHub Pages serves the `docs` folder on `main`. Run a local preview with `python -m http.server --directory docs`. Run the tests with `node --test tests/*.test.js`. Keep private exports and reference photos in the ignored `DataIn` directory.

## References

- [MASSO settings](https://docs.masso.com.au/masso-settings)
- [Save and load settings](https://docs.masso.com.au/wiring-and-setup/save-and-load-settings)
- [G3 hardware and I/O](https://docs.masso.com.au/MASSO_FAQ/masso_g3_series)
- [Work offsets](https://docs.masso.com.au/getting-started-guides/machining-with-masso/work-offsets)

Independent project. No affiliation with MASSO.
