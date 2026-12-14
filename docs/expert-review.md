# Expert review checklist

NakhLink gives farmers advice, so every number and every piece of guidance must be checked by a qualified person before real use. This page lists what needs review, where each value comes from, and space to record sign-off.

**How to use it:** share this page with an agricultural engineer, an ADAFSA extension officer or a university expert (for example at UAE University, Al Ain). Fill in the last two columns as items are reviewed, then update [`app/js/config.js`](../app/js/config.js) or [`app/js/data.js`](../app/js/data.js).

---

## 1. Alert thresholds

| Metric | Warning | Critical | Basis | Status | Reviewed by / date |
|---|---|---|---|---|---|
| Irrigation water salinity (TDS) | > 2,900 ppm | > 4,700 ppm | FAO salt-tolerance data for date palm (threshold ECe 4.0 dS/m, yield −3.6% per dS/m). Converted with ECe ≈ 1.5 × ECw and TDS ≈ 640 × ECw. Warning ≈ 10% yield loss, critical ≈ 25% | 🟡 Literature-based | |
| Irrigation water pH | < 6.5 or > 8.4 | — | FAO Irrigation & Drainage Paper 29, normal range for irrigation water | 🟡 Literature-based | |
| Soil salinity (ECe) | > 6.8 dS/m | > 10.9 dS/m | Same FAO yield model: ≈ 10% and ≈ 25% yield loss | 🟡 Literature-based | |
| Turbidity | > 5 NTU | > 10 NTU | Placeholder; depends on the drip emitters used | 🔴 Needs expert input | |
| Soil moisture | < 12% | < 8% | Placeholder; depends on soil type and sensor calibration | 🔴 Needs expert input | |
| Tank level | < 30% | < 15% | Farm-specific; should be set by each farmer | 🟢 Farmer setting | |
| GUARD trunk activity | > 40 / 100 | > 70 / 100 | Placeholder until the GUARD sensing method is chosen and tested | 🔴 Needs field data | |
| GUARD trap captures | > 3 / day | > 8 / day | Placeholder; ask ADAFSA what trap counts trigger action | 🔴 Needs expert input | |
| Uneven irrigation | line < 70% of median | — | Engineering rule of thumb | 🟡 Check with irrigation engineer | |

**Questions for experts**
1. Are the FAO salinity values right for the varieties grown in Al Dhafra? The ICBA long-term study found large differences in salinity tolerance between varieties, so per-variety limits may be better.
2. What soil moisture range is right for mature date palms on Al Dhafra sandy soils, measured at what depth?
3. At what weekly trap count does ADAFSA treat a block as at risk?

## 2. Suitability score (TERRA)

| Factor | Current method | Status |
|---|---|---|
| Soil salinity | FAO relative-yield formula: 100 − 3.6 × (ECe − 4.0) | 🟡 Literature-based |
| Water access | Fixed score: on network 92, no line 40 | 🔴 Placeholder |
| Soil temperature | Score drops 4 points per °C away from 24 °C | 🔴 Placeholder |
| Drainage | Fixed 85 for sandy soil | 🔴 Placeholder |
| Overall | Average of factors; ≥ 85 highly suitable, ≥ 65 suitable with preparation | 🔴 Needs expert weighting |

## 3. Academy content

| Course | Facts to verify | Sources used | Status |
|---|---|---|---|
| Date palm basics | Palm anatomy, fruit stages (Kimri, Khalal, Rutab, Tamr), harvest timing | General horticulture knowledge | 🟡 Review |
| Smart irrigation | Salinity threshold ≈ 2.7 dS/m irrigation water | FAO salt-tolerance data | 🟡 Review |
| Red palm weevil | Signs of infestation; ADAFSA trap programme (124,000+ traps, ~21,000 farms) | ADAFSA via WAM / Aletihad (2025) | 🟡 Review |
| Soil & site selection | FAO ECe threshold 4.0 dS/m and 3.6% slope | FAO Annex (Maas & Grattan 1999) | 🟡 Review |
| Harvest & quality | Picking stages, handling | General knowledge | 🟡 Review |
| Selling with NakhLink Market | Price examples | Khaleej Times (Sharjah date festival) | 🟡 Review |

The Arabic translations of all lessons should also be checked by a native-speaking agricultural expert.

## 4. Market prices

Prices are reference values from public UAE sources (see the price guide in the app). They should be refreshed each season.

| Variety | App price (AED/kg) | Source |
|---|---|---|
| Khalas | 20 (18–22) | Khaleej Times; Bayara; Spinneys |
| Barhi | 20 (20–25) | Khaleej Times |
| Khenaizi | 25 (25–40) | Khaleej Times; Date Crown via talabat |
| Fard | 26 (25–34) | Carrefour UAE; talabat |
| Lulu | 16 (15–34) | Gulf News; Date Crown via talabat |
| Dabbas | 16 (15–16) | Gulf News; talabat |

## 5. Sources

- FAO, *Salt tolerance of crops* (annex reproducing Maas & Grattan 1999): https://www.fao.org/4/Y4263E/y4263e0e.htm
- FAO, *Date palm cultivation* (Klein & Zaid): https://www.fao.org/4/y4360e/y4360e0a.htm
- FAO Irrigation & Drainage Paper 29, *Water quality for agriculture*: https://www.fao.org/3/t0234e/T0234E03.htm
- ICBA, *Long term assessment of salinity impact on fruit yield in eighteen date palm varieties*: https://www.biosaline.org/ar/node/13090
- ADAFSA palm pest programme (WAM, 2026): https://www.wam.ae/en/article/c06bwv3-adafsa-reaffirms-commitment-strengthening-food
- Aletihad, ADAFSA trap numbers: https://en.aletihad.ae/amp/news/uae/4573902/adafsa-strengthens-plant-health--biosecurity-initiatives-on
- Khaleej Times, fresh UAE date prices: https://www.khaleejtimes.com/uae/fresh-dates-from-dh15-per-kg-best-picks
- Gulf News, most expensive dates in the UAE: https://gulfnews.com/amp/story/uae%2Fenvironment%2Fmost-expensive-dates-in-uae-and-world-1.2073013
