# Church Planting Map · EIC Paris

[Open the interactive map](https://cnartatez-lgtm.github.io/eic-planting-map/) · [Download the printable atlas (PDF, 4 pages, 11 maps)](EIC-Paris-Planting-Atlas.pdf)

A map of Île-de-France for prayer, local research and conversations with existing congregations. Reviewed 15 December 2026.

## Install EIC Map

Open the [map](https://cnartatez-lgtm.github.io/eic-planting-map/) online in Chrome on Android, tap **Install app** (the download arrow on narrow screens) and confirm. You can also use Chrome’s menu to install the app on your home screen. On iPhone or iPad, use **Share → Add to Home Screen** in Safari.

Tap **⚡ Lite** for faster navigation on tablets and phones. It keeps the same study layers, filters and saved places on a simplified map of towns, boundaries and rivers. Tap again for street details. The device remembers your preference.

Once the first online load and offline download finish, Lite works without an internet connection while the browser retains the site data. Detailed streets, source links and the PDF need a connection. Download the PDF separately for offline reading. Opening the installed app on another device starts a separate prayer list.

## Explore the region

- Combine layers or search for a church, town, district, postcode or station. The globe shows Île-de-France and the target returns to Greater Paris.
- Tap an orange group to see the congregations. The EIC logo marks EIC sites. **English** includes interpretation and services available on request. Check arrangements before visiting.
- Choose **List** to compare places. **English examples** shows work or student areas with a documented example of English use. The underlying counts still include people of many languages.
- Turn on **Rail connections** and select a mode or line. Tap a station or any point to see which lines stop within 1 km. Distances are straight-line estimates. Check walking routes, engineering works and Sunday timetables separately.
- Save places to your **Prayer list** and download it as text. **Share** links to the current view, filters and selected place. Your list stays in this browser.

## How to read the planting suggestions

The **Planting opportunities** layer starts with 31 municipalities and Paris districts offering a British or American school programme. It keeps **13 areas** where no listed church lies inside the boundary and the nearest listed church is at least **3 km** from the town hall in a straight line. Choose **5 km** or **8 km** to narrow the list. All 43 congregations count even when their pins are hidden or their English provision is unconfirmed.

The map uses two signals to suggest where to visit first. One is the presence of at least two school programmes. The other is whether the combined share of UK, US and Canadian nationals in the wider census district or department reaches the Île-de-France average of about 0.28%.

| Map label | What it means |
| --- | --- |
| First visit · filled star | Both signals are present. |
| Explore · outlined star | One signal is present. |
| Verify locally · outlined star | Neither signal reaches the threshold. |

These are planning choices. The census share applies to the wider area, and families may commute to school. The directory can miss local churches and home groups. Ask residents and nearby congregations about languages, existing ministries and Sunday travel before interpreting a gap. The map cannot establish anyone’s beliefs or demand for a new church.

## What the evidence covers

| Layer | Coverage | Limit |
| --- | --- | --- |
| Churches | [43 international Protestant and evangelical congregations at 41 venues](church-sources.md) | 29 have evidence of worship or interpretation in English. |
| Rail | [Île-de-France Mobilités, 2026](research-rail.md) · 715 station and interchange areas across 30 lines | 16 Métro, 5 RER and 9 Transilien lines. No live departures. |
| Work | 72 workplace areas, [INSEE MOBPRO 2023](https://www.insee.fr/fr/statistiques/9004795) | At least 3,000 workers of foreign nationality. These include speakers of many languages. |
| Students | 30 registration areas, [MESR SISE 2024–25](https://data.enseignementsup-recherche.gouv.fr/explore/dataset/fr-esr-sise-effectifs-d-etudiants-inscrits-esr-public/information/) | At least 200 international mobility enrolments in covered public institutions. Registration and teaching locations may differ. |
| Residents | [INSEE NAT1 2023](https://www.insee.fr/fr/statistiques/9005345?sommaire=9005393), 8 departments, 7 districts, 13 local references | Nationality alone cannot tell us which languages people speak. Department totals already include their districts. Local references are qualitative. |
| Schools | [Ministry of Education 2026](https://data.education.gouv.fr/explore/assets/fr-en-sections-internationales/explore/), 73 British or American programmes across 31 areas | The unit is a programme. Markers represent municipalities or Paris districts. |

[Work and study methods](research-places.md) · [Residential and school methods](research-residents.md)

## Maintenance

Static HTML, CSS and JavaScript. No build, account or API key is required. Serve this directory with any static web server. The published site uses GitHub Pages from the root of `main`.

- `data/churches.js` lists public worship information, addresses, precision and direct sources. Check worship languages and venues before refreshing a listing.
- `data/places.js` contains work and student records. The geographic code in each ID indexes `data/zones.js`. An optional `english` object records a local example.
- `data/residents.js` contains census estimates and geometry, community references and grouped school programmes. `data/towns.js` supplies offline place search.
- `data/rail.js` contains lines and stations. `study.js` calculates nearby rail connections and planting suggestions.
- When data changes, refresh the review date, counts, notes, atlas and expected values in the checks. Run `node check-data.cjs` from the project root to validate the snapshot.
- `data/landmarks.js` stores simplified, delta-encoded boundary lines and river paths. These lines are for visual orientation. The planting and containment checks still use the study boundaries.
- `sw.js` caches a versioned set of app files in the scope of this GitHub Pages project. Bump the cache revision on each release and include any new local dependencies in `FILES`. Run `node check-install.cjs` to validate the offline list and manifest. To test offline use, serve the site over HTTPS or localhost, open it online, wait for the service worker to activate and reload in airplane mode.

The app has no analytics or sign-in. GitHub Pages serves the files. The detailed map requests tiles and glyphs from OpenFreeMap. The offline download excludes external tiles and the PDF.

## Credits

The Lite basemap includes the [simplified regional river network](https://data.iledefrance.fr/explore/dataset/reseau-hydrographique-principal-simplifie-dile-de-france1/) from AESN / IAU îdF, L’Institut Paris Region, 1999 geography, dataset updated 16 February 2021, Licence Ouverte 2.0. Paths have been simplified further for small screens.

MapLibre GL JS, OpenFreeMap Positron styling adapted for EIC, © OpenMapTiles, map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Leaflet provides the WebGL-free fallback. Administrative boundaries and town names come from [Etalab](https://geo.api.gouv.fr/decoupage-administratif/communes), [Paris Open Data](https://opendata.paris.fr/explore/dataset/arrondissements/) and [French administrative boundaries](https://www.data.gouv.fr/datasets/contours-administratifs). The [Base Adresse Nationale](https://adresse.data.gouv.fr/outils/api-doc/adresse) supports address geocoding.

EIC Paris retains its brand and logo rights. Font and library licences are included in `assets` and `vendor`. Icons by Lucide. No personal prayer list data is included in this repository.
