# Experimental Intosica selection

Stable base: aravind598/humanoit f010a688c398fef3d226875fa1e9390a52e615cc (29 Dec 2026). The upstream code and MIT notices are retained. Adapted code: intosica/humanoit-intosica a6588be, https://github.com/intosica/humanoit-intosica (MIT). No models, assets, artwork or private character packages are copied.

1. Seven optional generic proportion controls: independent head scale, upper neck width, neck length, shoulder slope, shoulder forward, upper-back relief and wrist width. Defaults are zero; existing automatic alignment parameters and saved legacy proportions are unchanged.
2. Stretch garment edge clearance: the extra pass applies only to selected flexible mesh panels, preserves rigid props and original depth reporting, and leaves short edges and gentle curves as fitted.

Tests: node --test tests/epic/selected-proportions.test.mjs tests/clothing/selected-wide-clearance.test.mjs. Synthetic geometric regressions cover neutral, legacy, isolated shape controls and a curved garment contact fixture. Broader native tests require separately licensed EPIC Packages; those fixtures were not present. This is a review branch, not a production merge. Validate on actual clothed characters and compare export/rig continuity before accepting it into main.