(function (root) {
  'use strict';

  const astronomy = root.Astronomy || (
    typeof require === 'function' ? require('../lib/astronomy.browser.min.js') : null
  );

  function progress(now, start, end) {
    return Math.max(0, Math.min(100, (+now - +start) / (+end - +start) * 100));
  }

  function moonInfo(now) {
    const angle = astronomy.MoonPhase(now);
    const illum = astronomy.Illumination(astronomy.Body.Moon, now).phase_fraction * 100;
    const names = [
      'Nouvelle lune', 'Premier croissant', 'Premier quartier',
      'Lune gibbeuse croissante', 'Pleine lune', 'Lune gibbeuse décroissante',
      'Dernier quartier', 'Dernier croissant'
    ];

    return {
      angle,
      illum,
      name: names[Math.floor((angle + 22.5) % 360 / 45)],
      full: astronomy.SearchMoonPhase(180, now, 35).date
    };
  }

  function seasonInfo(now, latitude) {
    const events = [];
    for (let year = now.getUTCFullYear() - 1; year <= now.getUTCFullYear() + 1; year++) {
      const seasons = astronomy.Seasons(year);
      [seasons.mar_equinox, seasons.jun_solstice, seasons.sep_equinox, seasons.dec_solstice]
        .forEach((event, index) => events.push({ date: event.date, index }));
    }
    events.sort((left, right) => left.date - right.date);

    const nextIndex = events.findIndex(event => event.date > now);
    const current = events[nextIndex - 1];
    const next = events[nextIndex];
    const names = latitude < 0
      ? ['Automne', 'Hiver', 'Printemps', 'Été']
      : ['Printemps', 'Été', 'Automne', 'Hiver'];

    return {
      name: names[current.index],
      nextName: names[next.index],
      start: current.date,
      end: next.date,
      index: current.index,
      progress: progress(now, current.date, next.date)
    };
  }

  function sunAboveHorizon(now, latitude, longitude) {
    const observer = new astronomy.Observer(latitude, longitude, 0);
    const sun = astronomy.Equator(astronomy.Body.Sun, now, observer, true, true);
    return astronomy.Horizon(now, observer, sun.ra, sun.dec, 'normal').altitude >= 0;
  }

  function solarInfo(now, latitude, longitude) {
    const observer = new astronomy.Observer(latitude, longitude, 0);
    const rise = astronomy.SearchRiseSet(astronomy.Body.Sun, observer, 1, now, -370);
    const set = astronomy.SearchRiseSet(astronomy.Body.Sun, observer, -1, now, -370);
    const nextRise = astronomy.SearchRiseSet(astronomy.Body.Sun, observer, 1, now, 370);
    const nextSet = astronomy.SearchRiseSet(astronomy.Body.Sun, observer, -1, now, 370);

    if (!rise || !set || !nextRise || !nextSet) {
      return { polar: true, day: sunAboveHorizon(now, latitude, longitude) };
    }

    let day = rise.date > set.date;
    let start = day ? rise.date : set.date;
    let end = day ? nextSet.date : nextRise.date;
    const polar = end - start > 48 * 60 * 60 * 1000;

    if (polar) {
      day = sunAboveHorizon(now, latitude, longitude);
      start = day ? rise.date : set.date;
      end = day ? nextSet.date : nextRise.date;
    }

    return { day, start, end, progress: progress(now, start, end), polar };
  }

  const api = { moonInfo, seasonInfo, solarInfo, sunAboveHorizon };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.YearProgressAstronomy = api;
})(typeof window === 'undefined' ? globalThis : window);
