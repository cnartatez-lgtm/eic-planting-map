# Reading the residential and school layers

The map uses three kinds of evidence. Census polygons show estimates of residents by nationality. Community markers point to local institutions or places mentioned by community guides. School markers show where the French Ministry of Education lists British or American programs. The sources were checked on 15 December 2026.

## What the census measures

[INSEE’s 2023 census, detailed NAT1 table](https://www.insee.fr/fr/statistiques/9005345?sommaire=9005393), published 20 October 2026, estimates **15,138 UK nationals, 15,102 US nationals and 4,672 Canadian nationals** living in Île-de-France. Of those, Paris accounts for approximately 6,225, 9,121 and 2,354 respectively. These categories provide a partial view of communities with ties to English-speaking countries.

Nationality tells us little about an individual's language, beliefs or church involvement. The UK figure includes all four UK nations. Canadian residents may speak French, English or other languages. Many other nationalities include English speakers. [INSEE counts French dual citizens as French](https://www.insee.fr/fr/metadonnees/definition/c1655). These figures leave out people with French citizenship who also have ties to Britain, the United States or Canada.

The detailed table covers areas with at least 500,000 inhabitants. All eight departments qualify. Seven administrative districts outside Paris also qualify. Each district covers several municipalities, and the department already includes those residents. **Never add district totals to department totals.** Paris city and Paris department cover the same area. The 20 smaller municipal arrondissements have no separate figures for these three nationalities in this table. Unmarked districts may still have substantial communities.

INSEE advises caution with estimates below 200 because of sampling uncertainty. Figures above 500 are generally more reliable. Compare the number of residents alongside their share of the area's total population. Neither measure reveals exact neighbourhoods or addresses.

### How to reproduce the figures

1. Download the [2023 NAT1 data and dictionary, 48 nationality categories](https://www.insee.fr/fr/statistiques/fichier/9005345/DS_RP_TD_NAT_AGESEX_NATIONALITY_D_PRINC_2023_CSV_FR.zip). Use all ages and sexes, with both `AGE` and `SEX` equal to `_T`. Select `RP_MEASURE=POP`, `TIME_PERIOD=2023` and standard observations `OBS_STATUS=A`.
2. Select region `REG 11`, departments `75, 77, 78, 91, 92, 93, 94, 95`, and available administrative districts `783, 912, 913, 922, 932, 942, 943`. Exclude `ARR 751`, which would duplicate Paris.
3. Use `NATIONALITY_TYPE=100` with `NATIONALITY` codes 826, 840 and 124 for the UK, US and Canada. Use `_T` for both fields to obtain all residents. Round each weighted estimate to the nearest person. The displayed total is the sum of the three rounded estimates. Department estimates before rounding were checked against the regional figures.
4. Link those records to the [2026 administrative boundaries](https://www.data.gouv.fr/datasets/contours-administratifs) from Etalab using [INSEE’s geographic codes as of 1 January 2026](https://www.insee.fr/fr/information/8740222). The map uses the [100 m generalized polygons](https://etalab-datasets.geo.data.gouv.fr/contours-administratifs/2026/geojson/). Municipal boundaries were combined to form each administrative district. Points within polygons are map labels. They do not designate residential clusters.

## How to interpret local clues

The selected local markers are leads for a visit or conversation with a local organization. Each includes its own source. The date on these markers indicates when the source was checked. The location is approximate. Guides reflect the experiences of their contributors. Schools, cultural centres and associations often serve people who live elsewhere. A university residence can house students from several countries.

[Apur’s February 2026 study of foreign residents in Paris, pp. 10–14](https://www.apur.org/fr/population-societe/demographie/parisiens-nationalite-etrangere) describes geographical concentration among British and American nationals using earlier censuses. Its published maps do not supply current British or American counts for each Paris neighbourhood. No neighbourhood estimate has been extrapolated from city totals.

## British and American school programs

The [Ministry of Education's international sections and BFI directory](https://data.education.gouv.fr/explore/assets/fr-en-sections-internationales/explore/) lists **55 British and 18 American program entries** in **31 municipalities or Paris arrondissements** for the 2026 school year. This covers the official directory only. Independent English-language schools may offer other curricula.

The [CSV export](https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-sections-internationales/exports/csv) was filtered to 2026, the Paris, Créteil and Versailles education authorities and the British and American sections. Each distinct school identifier and section type counts once. One campus can have several entries at different school levels. Each entry was assigned to its municipality or Paris arrondissement using the official location and 2026 boundaries. Area markers use municipal or arrondissement town halls as reference points. They do not show school addresses.

Program counts indicate the local availability of English-language education. The directory supplies no student numbers, citizenship or home locations. Families can travel across municipal boundaries. A gap on the map gives no evidence that a community is absent.

The [school directory](https://www.data.gouv.fr/datasets/sections-internationales-et-classes-menant-au-baccalaureat-francais-international-bfi-en-france-et-dans-les-etablissements-francais-a-letranger) and [boundary data](https://www.data.gouv.fr/datasets/contours-administratifs) are available under the French Open Licence. The counts, grouped markers and simplified district polygons are derived for this map.
