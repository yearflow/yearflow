(function (root) {
  'use strict';

  const FALLBACK_CITIES = [
    ['Paris, France', 48.8566, 2.3522, 'Europe/Paris'],
    ['Lyon, France', 45.764, 4.8357, 'Europe/Paris'],
    ['Marseille, France', 43.2965, 5.3698, 'Europe/Paris'],
    ['Bordeaux, France', 44.8378, -0.5792, 'Europe/Paris'],
    ['Lille, France', 50.6292, 3.0573, 'Europe/Paris'],
    ['Nantes, France', 47.2184, -1.5536, 'Europe/Paris'],
    ['Strasbourg, France', 48.5734, 7.7521, 'Europe/Paris'],
    ['Toulouse, France', 43.6047, 1.4442, 'Europe/Paris'],
    ['Nice, France', 43.7102, 7.262, 'Europe/Paris'],
    ['Bruxelles, Belgique', 50.8503, 4.3517, 'Europe/Brussels'],
    ['Genève, Suisse', 46.2044, 6.1432, 'Europe/Zurich'],
    ['Montréal, Canada', 45.5019, -73.5674, 'America/Toronto'],
    ['Québec, Canada', 46.8139, -71.208, 'America/Toronto'],
    ['Toronto, Canada', 43.6532, -79.3832, 'America/Toronto'],
    ['Vancouver, Canada', 49.2827, -123.1207, 'America/Vancouver'],
    ['New York, États-Unis', 40.7128, -74.006, 'America/New_York'],
    ['Los Angeles, États-Unis', 34.0522, -118.2437, 'America/Los_Angeles'],
    ['Mexico, Mexique', 19.4326, -99.1332, 'America/Mexico_City'],
    ['São Paulo, Brésil', -23.5505, -46.6333, 'America/Sao_Paulo'],
    ['Buenos Aires, Argentine', -34.6037, -58.3816, 'America/Argentina/Buenos_Aires'],
    ['Londres, Royaume-Uni', 51.5072, -0.1276, 'Europe/London'],
    ['Lisbonne, Portugal', 38.7223, -9.1393, 'Europe/Lisbon'],
    ['Madrid, Espagne', 40.4168, -3.7038, 'Europe/Madrid'],
    ['Rome, Italie', 41.9028, 12.4964, 'Europe/Rome'],
    ['Berlin, Allemagne', 52.52, 13.405, 'Europe/Berlin'],
    ['Amsterdam, Pays-Bas', 52.3676, 4.9041, 'Europe/Amsterdam'],
    ['Stockholm, Suède', 59.3293, 18.0686, 'Europe/Stockholm'],
    ['Oslo, Norvège', 59.9139, 10.7522, 'Europe/Oslo'],
    ['Tromsø, Norvège', 69.6492, 18.9553, 'Europe/Oslo'],
    ['Reykjavik, Islande', 64.1466, -21.9426, 'Atlantic/Reykjavik'],
    ['Casablanca, Maroc', 33.5731, -7.5898, 'Africa/Casablanca'],
    ['Alger, Algérie', 36.7538, 3.0588, 'Africa/Algiers'],
    ['Tunis, Tunisie', 36.8065, 10.1815, 'Africa/Tunis'],
    ['Dakar, Sénégal', 14.7167, -17.4677, 'Africa/Dakar'],
    ['Le Cap, Afrique du Sud', -33.9249, 18.4241, 'Africa/Johannesburg'],
    ['Dubaï, Émirats arabes unis', 25.2048, 55.2708, 'Asia/Dubai'],
    ['Mumbai, Inde', 19.076, 72.8777, 'Asia/Kolkata'],
    ['Bangkok, Thaïlande', 13.7563, 100.5018, 'Asia/Bangkok'],
    ['Singapour', 1.3521, 103.8198, 'Asia/Singapore'],
    ['Tokyo, Japon', 35.6762, 139.6503, 'Asia/Tokyo'],
    ['Sydney, Australie', -33.8688, 151.2093, 'Australia/Sydney'],
    ['Melbourne, Australie', -37.8136, 144.9631, 'Australia/Melbourne'],
    ['Auckland, Nouvelle-Zélande', -36.8509, 174.7645, 'Pacific/Auckland'],
    ['Papeete, Polynésie française', -17.5516, -149.5585, 'Pacific/Tahiti'],
    ['Saint-Denis, La Réunion', -20.8789, 55.4481, 'Indian/Reunion'],
    ['Fort-de-France, Martinique', 14.6161, -61.0588, 'America/Martinique']
  ].map(([name, lat, lon, tz]) => ({ name, lat, lon, tz }));

  const englishFallbackNames = {
    'Position actuelle': 'Current location',
    'Bruxelles, Belgique': 'Brussels, Belgium',
    'Genève, Suisse': 'Geneva, Switzerland',
    'Montréal, Canada': 'Montreal, Canada',
    'Québec, Canada': 'Quebec City, Canada',
    'New York, États-Unis': 'New York, United States',
    'Los Angeles, États-Unis': 'Los Angeles, United States',
    'Mexico, Mexique': 'Mexico City, Mexico',
    'São Paulo, Brésil': 'São Paulo, Brazil',
    'Buenos Aires, Argentine': 'Buenos Aires, Argentina',
    'Londres, Royaume-Uni': 'London, United Kingdom',
    'Lisbonne, Portugal': 'Lisbon, Portugal',
    'Madrid, Espagne': 'Madrid, Spain',
    'Rome, Italie': 'Rome, Italy',
    'Berlin, Allemagne': 'Berlin, Germany',
    'Amsterdam, Pays-Bas': 'Amsterdam, Netherlands',
    'Stockholm, Suède': 'Stockholm, Sweden',
    'Oslo, Norvège': 'Oslo, Norway',
    'Tromsø, Norvège': 'Tromsø, Norway',
    'Reykjavik, Islande': 'Reykjavik, Iceland',
    'Casablanca, Maroc': 'Casablanca, Morocco',
    'Alger, Algérie': 'Algiers, Algeria',
    'Tunis, Tunisie': 'Tunis, Tunisia',
    'Dakar, Sénégal': 'Dakar, Senegal',
    'Le Cap, Afrique du Sud': 'Cape Town, South Africa',
    'Dubaï, Émirats arabes unis': 'Dubai, United Arab Emirates',
    'Mumbai, Inde': 'Mumbai, India',
    'Bangkok, Thaïlande': 'Bangkok, Thailand',
    Singapour: 'Singapore',
    'Tokyo, Japon': 'Tokyo, Japan',
    'Sydney, Australie': 'Sydney, Australia',
    'Melbourne, Australie': 'Melbourne, Australia',
    'Auckland, Nouvelle-Zélande': 'Auckland, New Zealand',
    'Papeete, Polynésie française': 'Papeete, French Polynesia',
    'Saint-Denis, La Réunion': 'Saint-Denis, Réunion'
  };
  const countryNames = new Map();
  const citySearchIndex = new WeakMap();

  function normalize(value) {
    return String(value)
      .toLocaleLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[’'`\-–—]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function countryLabel(code, language) {
    if (!code) return '';
    const key = `${language}:${code}`;
    if (countryNames.has(key)) return countryNames.get(key);
    try {
      const label = new Intl.DisplayNames([language], { type: 'region' }).of(code) || code;
      countryNames.set(key, label);
      return label;
    } catch {
      countryNames.set(key, code);
      return code;
    }
  }

  function cityName(city, language) {
    if (city.country) {
      const name = city.aliases?.[language]?.[0] || (language === 'en' ? city.asciiName : city.name) || city.name;
      return `${name}${city.region ? ', ' + city.region : ''}, ${countryLabel(city.country, language)}`;
    }
    if (city.name === 'Position actuelle') return language === 'en' ? 'Current location' : city.name;
    return language === 'en' ? (englishFallbackNames[city.name] || city.name) : city.name;
  }

  function fromRows(rows, aliases = {}) {
    return rows.map(([name, asciiName, country, lat, lon, tz, population, geonameId, region]) => {
      const city = { name, asciiName, country, lat, lon, tz, population, geonameId, region, aliases: aliases[geonameId] };
      indexCity(city);
      return city;
    });
  }

  function indexCity(city) {
    const primary = [city.name, city.aliases?.fr?.[0], city.aliases?.en?.[0], !city.country && englishFallbackNames[city.name]].filter(Boolean).map(normalize);
    const ascii = normalize(city.asciiName || '');
    const region = [city.region, city.country, countryLabel(city.country, 'fr'), countryLabel(city.country, 'en'), cityName(city, 'fr'), cityName(city, 'en')].filter(Boolean).map(normalize);
    const aliases = [...(city.aliases?.fr || []).slice(1), ...(city.aliases?.en || []).slice(1), ...(city.aliases?.other || [])].map(normalize);
    const international = (city.aliases?.other || []).map(normalize);
    const index = { primary, ascii, region, aliases, international };
    citySearchIndex.set(city, index);
    return index;
  }

  function search(cities, query, language, limit = 8) {
    const needle = normalize(query);
    if (!needle) return FALLBACK_CITIES.slice(0, limit);
    const matches = [];
    for (const city of cities) {
      const { primary, ascii, region, aliases, international } = citySearchIndex.get(city) || indexCity(city);
      let rank = Infinity;
      if ((needle === 'nyc' && city.geonameId === 5128581) || (needle === 'la' && city.geonameId === 5368361)) rank = -1;
      else if (primary.some(name => name === needle)) rank = 0;
      else if (international.some(name => name === needle)) rank = 1;
      else if (ascii === needle) rank = 2;
      else if (primary.some(name => name.startsWith(needle)) || ascii.startsWith(needle)) rank = 3;
      else if (primary.some(name => name.includes(needle)) || ascii.includes(needle)) rank = 4;
      else if (region.some(name => name.includes(needle))) rank = 5;
      else if (aliases.some(name => name.includes(needle))) rank = 6;
      if (rank < Infinity) matches.push({ city, rank });
    }
    return matches.sort((a, b) => a.rank - b.rank || (b.city.population || 0) - (a.city.population || 0)).slice(0, limit).map(item => item.city);
  }

  async function load(url = './data/cities-v16.json', fetcher = root.fetch.bind(root)) {
    const response = await fetcher(url);
    if (!response.ok) throw new Error(`City database request failed (${response.status})`);
    const payload = await response.json();
    if (!Array.isArray(payload.cities)) throw new Error('City database has an invalid format');
    let aliases = {};
    try { const response = await fetcher('./data/aliases.json'); if (response.ok) aliases = await response.json(); } catch {}
    return fromRows(payload.cities, aliases);
  }

  const api = { fallbackCities: FALLBACK_CITIES, cityName, fromRows, load, normalize, search };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.YearProgressLocation = api;
})(typeof window === 'undefined' ? globalThis : window);
