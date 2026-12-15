# Church Planting Map · EIC Paris

[Open the interactive map](https://cnartatez-lgtm.github.io/eic-planting-map/)

A map of Île-de-France for prayer, local research and conversations with existing congregations. Reviewed 15 December 2026.

## Explore the region

- Toggle any combination of layers. The globe fits Île-de-France and the target returns to Greater Paris.
- Tap an orange group to see nearby congregations. The white cross on an orange circle identifies an EIC site. The English filter includes interpretation, services on selected dates and arrangements on request.
- Choose **List** to rank areas within a layer. **English examples** limits the work or student layer to areas with a source describing at least one use of English. The area count retains its original definition.
- Search a church, town, district or postcode. Select an area with overlapping layers to compare its indicators.
- **Prayer list** keeps selections in the current browser and offers a text download. **Share** copies a link to the current map position, filters and selected place. The link leaves the prayer list on the device.

## What the evidence covers

| Layer | Coverage | Limit |
| --- | --- | --- |
| Churches | 48 international congregations in 46 locations, 32 with evidence of English | A working directory, with a source per entry. Check schedules directly. |
| Work | 72 workplace areas, [INSEE MOBPRO 2023](https://www.insee.fr/fr/statistiques/9004795) | At least 3,000 workers of foreign nationality. These include speakers of many languages. |
| Students | 30 registration areas, [MESR SISE 2024–25](https://data.enseignementsup-recherche.gouv.fr/explore/dataset/fr-esr-sise-effectifs-d-etudiants-inscrits-esr-public/information/) | At least 200 international mobility enrolments in covered public institutions. Registration and teaching locations may differ. |
| Residents | [INSEE NAT1 2023](https://www.insee.fr/fr/statistiques/9005345?sommaire=9005393), 8 departments, 7 districts, 13 local references | UK, US and Canadian nationalities. Districts overlap departments. Local guides and institutions supply leads only. |
| Schools | [Ministry of Education 2026](https://data.education.gouv.fr/explore/assets/fr-en-sections-internationales/explore/), 73 British or American programmes across 31 areas | The unit is a programme. Markers represent municipalities or Paris districts. |

None of these counts measures English proficiency, personal beliefs or interest in a congregation. Blank areas can reflect gaps in sources or thresholds. Consult local churches, residents and campus groups before drawing conclusions.

[Work and study methods](research-places.md) · [Residential and school methods](research-residents.md)

## Maintenance

Static HTML, CSS and JavaScript. No build, account or API key is required. Serve this directory with any static web server. The published site uses GitHub Pages from the root of `main`.

- `data/churches.js` lists public worship information, addresses, precision and direct sources. Check worship languages and venues before refreshing a listing.
- `data/places.js` contains work and student records. The geographic code in each ID indexes `data/zones.js`. An optional `english` object records a local example.
- `data/residents.js` contains census estimates and geometry, community references and grouped school programmes. `data/towns.js` supplies offline place search.
- Update the review date, coverage notes, display thresholds and summaries alongside any changes to the underlying data. Run `node check-data.cjs` to validate the snapshot.

The map requires an internet connection for the base cartography. The app has no analytics or sign-in. GitHub Pages serves the files. The browser requests map tiles from OpenFreeMap or, in fallback mode, OpenStreetMap.

## Credits

MapLibre GL JS, OpenFreeMap Positron styling adapted for EIC, © OpenMapTiles, map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Leaflet provides the WebGL-free fallback. Administrative boundaries and town names come from [Etalab](https://geo.api.gouv.fr/decoupage-administratif/communes), [Paris Open Data](https://opendata.paris.fr/explore/dataset/arrondissements/) and [French administrative boundaries](https://www.data.gouv.fr/datasets/contours-administratifs). The [Base Adresse Nationale](https://adresse.data.gouv.fr/outils/api-doc/adresse) supports address geocoding.

EIC Paris retains its brand and logo rights. Font and library licences are included in `assets` and `vendor`. Icons by Lucide. No personal prayer list data is included in this repository.
