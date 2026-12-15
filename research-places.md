# Work and study in Île-de-France

Public sources checked on 15 December 2026 for EIC Paris. The map uses two independent indicators of international connections. Neither dataset measures English proficiency, language spoken at home or work, religious affiliation, or demand for worship. The same person can study and work. Keep the two totals separate.

| Indicator | Across the region | In the visible selection before filtering | Selection rule |
|---|---:|---:|---|
| Non-French workers, 2023 census estimate | 966,164 of 6,085,831 workers | 631,402 in 72 areas, or 65.4% of the regional estimate | At least 3,000 non-French workers |
| International mobility enrolments, 2024–25 | 74,207 of 460,692 main enrolments in covered public institutions | 72,955 in 30 areas, or 98.3% of covered international mobility enrolments | At least 200 international mobility enrolments |

The display thresholds are editorial choices based on absolute counts. Areas below them may still have substantial communities. No point can stand for an individual, the local English-speaking population or a preferred site for a church. A useful next step is to ask existing churches and campus groups which languages they hear, when people are actually present and what would make a gathering accessible.

## Work

The [INSEE RP 2023 mobility file](https://www.insee.fr/fr/statistiques/9004795) was released on 25 June 2026. It covers employed census respondents aged 15 and over by reported workplace. The [variable dictionary](https://www.insee.fr/fr/statistiques/fichier/9004795/contenu_RP2023_mobpro.pdf) explains the workplace code, nationality, census weight and usual transport mode.

1. Read the [MOBPRO Parquet file](https://www.insee.fr/fr/statistiques/fichier/9004795/RP2023_mobpro.parquet) and retain workers whose workplace region `REGLT` is `11`.
2. Group by workplace commune or Paris municipal arrondissement `DCLT`. Sum the individual weights `IPONDI` for the whole group to get `population`, then sum them for `INATC = 2` to get `metric`. The latter category covers foreign nationals of all origins. French nationals who use English are outside this measure.
3. For public transport, divide the weight of workers with both `INATC = 2` and `TRANS = 6` by the total weight of workers with `INATC = 2` within the same workplace area. This is the usual main mode of travel reported by that group.
4. Apply the threshold before rounding. Round local counts to the nearest ten and regional totals to the nearest person. Individual rounded counts sum to 631,390. The unrounded estimates for the mapped areas sum to about 631,402. Percentages use unrounded weights.

Workplace geography is the whole commune or arrondissement. A name such as [La Défense](https://www.parisladefense.com/fr/infos-pratiques/acces/voiture) helps readers recognise the area. The figures for Courbevoie and Puteaux cover every workplace in their respective communes. A sum of those counts would extend beyond the business district. The same caution applies to airports and individual employers.

## Study

The [French higher education ministry’s SISE public institution dataset](https://data.enseignementsup-recherche.gouv.fr/explore/dataset/fr-esr-sise-effectifs-d-etudiants-inscrits-esr-public/information/) provided 2024–25 as its latest available year at registration-unit level when checked. A [2025–26 national release](https://www.enseignementsup-recherche.gouv.fr/fr/les-effectifs-d-etudiants-etrangers-en-mobilite-internationale-en-2025-2026-104487) covers a wider sector. Its nationwide figures cannot update the registration locations shown here.

The ministry defines international mobility using foreign nationality and a secondary school qualification obtained abroad. Its [methodology](https://data.enseignementsup-recherche.gouv.fr/api/v2/catalog/datasets/fr-esr-effectifs-d-etudiants-etrangers-france/attachments/opendata_mobilite_descriptif_2425pdf) includes French baccalauréat holders who earned that qualification abroad. Nationality alone does not determine mobility.

1. Select `annee_universitaire = "2024-25"` and registration region `implantation_id_region = "R11"`. Use the registration unit, which may be separate from the institution’s headquarters.
2. Sum `effectif_sans_cpge` by `implantation_code_commune` for [all primary enrolments](https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-sise-effectifs-d-etudiants-inscrits-esr-public/records?select=implantation_code_commune%2Cimplantation_commune%2Csum(effectif_sans_cpge)%20as%20total&where=implantation_id_region%3D%22R11%22%20and%20annee_universitaire%3D%222024-25%22&group_by=implantation_code_commune%2Cimplantation_commune&order_by=total%20desc&limit=100) to get `population`. This measure excludes parallel enrolments in preparatory classes.
3. Repeat with `mobilite_intern = "M"` to get [international mobility enrolments](https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-sise-effectifs-d-etudiants-inscrits-esr-public/records?select=implantation_code_commune%2Cimplantation_commune%2Csum(effectif_sans_cpge)%20as%20total&where=implantation_id_region%3D%22R11%22%20and%20annee_universitaire%3D%222024-25%22%20and%20mobilite_intern%3D%22M%22&group_by=implantation_code_commune%2Cimplantation_commune&order_by=total%20desc&limit=100) for `metric`. Further grouping by [institution](https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-sise-effectifs-d-etudiants-inscrits-esr-public/records?select=implantation_code_commune%2Cimplantation_commune%2Cetablissement_lib%2Csum(effectif_sans_cpge)%20as%20total&where=implantation_id_region%3D%22R11%22%20and%20annee_universitaire%3D%222024-25%22%20and%20mobilite_intern%3D%22M%22&group_by=implantation_code_commune%2Cimplantation_commune%2Cetablissement_lib&order_by=total%20desc&limit=100) identifies the largest contributors to local counts.
4. Retain the 30 areas with 200 or more international mobility enrolments. Use each institution name as a landmark. The number is for the whole registration area. The source covers institutions supervised by the ministry, so private schools and other institutions may be missing. It includes distance learning. Teaching, administration and housing can be in three different places.

## Geographic references

The number in each marker ID is the official five-digit geographic code. All 102 markers were checked against [French government administrative boundaries](https://geo.api.gouv.fr/decoupage-administratif/communes). They represent areas at commune or arrondissement scale, even when placed next to a named campus.

- Work markers use [government centre coordinates](https://geo.api.gouv.fr/communes?codeRegion=11&fields=code,nom,centre&format=json&type=commune-actuelle,arrondissement-municipal). For Paris 12e and 16e, district town halls were used to avoid placing points inside the Bois de Vincennes and Bois de Boulogne. [Paris Open Data](https://opendata.paris.fr/explore/dataset/arrondissements/) provides the district names.
- Study markers use campus landmarks from the [ministry’s public institution location directory](https://data.enseignementsup-recherche.gouv.fr/explore/dataset/fr-esr-implantations_etablissements_d_enseignement_superieur_publics/). The [Nation campus](https://nation.sorbonne-nouvelle.fr/accueil) and [Palaiseau site](https://www.universite-paris-saclay.fr/vie-de-campus/vie-etudiante-et-associations/lieux-de-vie-etudiante/lieux-de-vie-campus-saclay-moulon) use addresses published by the universities. The four address-based references were positioned with the [French public geocoder](https://data.geopf.fr/geocodage/search).
