# Île-de-France rail network

Snapshot checked on 15 December 2026. Data from Île-de-France Mobilités.

## Scope

The layers show 715 interchange areas with 884 regular station and line combinations on 30 lines. The 16 Métro lines include 3bis and 7bis. Five RER lines cover A through E. The nine Transilien lines are H, J, K, L, N, P, R, U and V. Of the 715 areas, 114 serve multiple included lines. Mode totals overlap. There are 321 Métro areas, 236 RER areas and 212 Transilien areas.

## Sources and attribution

Data adapted from two geographic datasets published by Île-de-France Mobilités under the [Licence Ouverte / Open Licence 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Both were last modified on 21 October 2026.

- [Gares et stations du réseau ferré d’Île-de-France, par ligne](https://data.iledefrance-mobilites.fr/explore/dataset/emplacement-des-gares-idf/) supplies station locations, names, interchange zones and permanent line assignments.
- [Tracés du réseau de transport ferré d’Île-de-France](https://data.iledefrance-mobilites.fr/explore/dataset/traces-du-reseau-ferre-idf/) supplies geographic line shapes and web colours. These official colours can differ from other palettes used in journey planners.

The [GTFS-derived line list](https://data.iledefrance-mobilites.fr/explore/dataset/traces-des-lignes-de-transport-en-commun-idfm/) dated 15 December 2026 and the [GTFS stop and line list](https://data.iledefrance-mobilites.fr/explore/dataset/arrets-lignes/) dated 14 December 2026 were consulted for service verification. These two reference sources carry the ODbL. No GTFS coordinates or timetable records are included.

## Preparation and limits

- Select in-region features flagged `idf = 1` for the permanent commercial networks `METRO`, `RER` and `TRAIN`. Check the commercial line identifiers against both active-service lists. Métro 18 was present in the October cartographic files but absent from both December service lists and is omitted. Bus, tram, funicular, airport shuttles, long-distance rail and TER services are outside the layer.
- Keep the regular station assignments in the geographic inventory. Additional calls that appear only in the short-term timetable can reflect engineering works or special services. The map contains no live departures, disruptions or journey recommendations.
- Group stations by the official `id_ref_zdc` interchange zone. A marker is the mean position of the rail stops in that zone. A large interchange can span several blocks. For example, IDFM assigns separate zones to Châtelet and Châtelet–Les Halles, and to Saint-Lazare and Haussmann–Saint-Lazare. Nearby zones can be linked on foot. Station names alone are not unique.
- Preserve in-region route segments as classified by IDFM. Cross-border services can continue past the last displayed station. The route geometry follows the source segments and does not use a strict administrative boundary clip.
- Group geometry by `res_com` so a Train J segment with a truncated commercial ID inherits the line’s valid metadata. Use the source `colourweb_hexa` value for each line. Simplify individual source segments with a Douglas–Peucker tolerance of approximately 4 metres for Métro and 10 metres for RER and Transilien. Keep the segment endpoints. Join only coincident, unbranched endpoints, preserving forks and small source discontinuities. The result contains 107 paths with 5,038 vertices.
- Coordinates are WGS 84, rounded to five decimal places. Paths are ordered as latitude then longitude for Leaflet. Station-to-line distance checks placed 866 of 884 assignments within 100 metres of the corresponding displayed route. The maximum offset was about 207 metres at Montparnasse, a large interchange. Markers do not locate station entrances.

## File conventions

The app loads two arrays in [data/rail.js](data/rail.js). Each station has `id`, `name`, `lat`, `lng` and a list of line IDs in `lines`. The ID is the interchange zone number prefixed by `s`. Every line has `id`, `name`, `mode`, `code`, `color` and `paths`. Each path is an array of `[latitude, longitude]` pairs. Example IDs include `M1`, `M3bis`, `RERA` and `TH`.
