# City database

`cities.json` is a filtered and reordered copy of the GeoNames `cities15000.zip` export. It keeps city name, ASCII name, country code, coordinates, IANA time zone, population, and GeoNames identifier. Records without a country or time zone were excluded, and the remaining records are sorted by population so search results can show large cities first.

Source: [GeoNames](https://www.geonames.org/) — [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The dataset was downloaded from `https://download.geonames.org/export/dump/cities15000.zip` on 2026-12-20. GeoNames data is community maintained and may contain errors or changes in population and place names.
