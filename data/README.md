# City database

`cities-v14.json` is a filtered and reordered copy of the GeoNames `cities15000.zip` export. It keeps city name, ASCII name, country code, coordinates, IANA time zone, population, and GeoNames identifier, and adds a first-level region to distinguish same-named cities in the same country. Region names come from GeoNames admin1CodesASCII.txt, downloaded on 2026-12-20. Records without a country or time zone were excluded, and the remaining records are sorted by population so search results can show large cities first.

Source: [GeoNames](https://www.geonames.org/) — [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The dataset was downloaded from `https://download.geonames.org/export/dump/cities15000.zip` on 2026-12-20. GeoNames data is community maintained and may contain errors or changes in population and place names.

`aliases.json` is derived from GeoNames `alternateNamesV2.zip`, downloaded on 2026-12-20. It retains current, non-colloquial French, English, German, Italian, Spanish, Portuguese and Dutch names for cities in `cities-v14.json`. Preferred names are listed first within each language. Data from GeoNames is available under CC BY 4.0, with attribution and license linked above.
