(function (root) {
  'use strict';

  const astronomy = root.YearProgressAstronomy || (
    typeof require === 'function' ? require('./astronomy.js') : null
  );
  const locations = root.YearProgressLocation || (
    typeof require === 'function' ? require('./location.js') : null
  );
  const formatters = new Map();
  const dateFormatters = new Map();
  let language = 'fr';
  let precision = 3;

  function setLanguage(value) {
    language = value === 'en' ? 'en' : 'fr';
  }

  function setPrecision(value) {
    precision = Math.max(0, Math.min(3, Number(value) || 0));
  }

  function parts(date, timeZone) {
    let formatter = formatters.get(timeZone);
    if (!formatter) {
      formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
      });
      formatters.set(timeZone, formatter);
    }

    const result = {};
    for (const item of formatter.formatToParts(date)) {
      if (item.type !== 'literal') result[item.type] = Number(item.value);
    }
    return result;
  }

  function utcCalendar(year, month, day) {
    return new Date(Date.UTC(year, month - 1, day));
  }

  function localMidnight(year, month, day, timeZone) {
    const targetKey = year * 10000 + month * 100 + day;
    const key = value => value.year * 10000 + value.month * 100 + value.day;
    let low = Date.UTC(year, month - 1, day) - 48 * 60 * 60 * 1000;
    let high = low + 96 * 60 * 60 * 1000;

    while (high - low > 1000) {
      const middle = Math.floor((low + high) / 2000) * 1000;
      if (key(parts(new Date(middle), timeZone)) < targetKey) low = middle + 1000;
      else high = middle;
    }
    return new Date(high);
  }

  function shift(year, month, day, days) {
    const value = utcCalendar(year, month, day + days);
    return [value.getUTCFullYear(), value.getUTCMonth() + 1, value.getUTCDate()];
  }

  function bounds(now, timeZone, period) {
    const local = parts(now, timeZone);
    const { year, month, day } = local;
    let start;
    let end;

    if (period === 'day') {
      start = [year, month, day];
      end = shift(year, month, day, 1);
    } else if (period === 'week') {
      const weekday = (utcCalendar(year, month, day).getUTCDay() + 6) % 7;
      start = shift(year, month, day, -weekday);
      end = shift(...start, 7);
    } else if (period === 'month') {
      start = [year, month, 1];
      end = month === 12 ? [year + 1, 1, 1] : [year, month + 1, 1];
    } else {
      start = [year, 1, 1];
      end = [year + 1, 1, 1];
    }

    return {
      start: localMidnight(...start, timeZone),
      end: localMidnight(...end, timeZone),
      p: local
    };
  }

  function progress(now, start, end) {
    return Math.max(0, Math.min(100, (+now - +start) / (+end - +start) * 100));
  }

  function pct(value, locale = language, digits = precision) {
    const decimalPlaces = Math.max(0, Math.min(3, Number(digits) || 0));
    const clamped = Math.max(0, Math.min(100, Number(value) || 0));
    let rounded = Number(clamped.toFixed(decimalPlaces));
    if (clamped < 100 && rounded >= 100) rounded = 100 - 10 ** -decimalPlaces;

    const [integer, fraction] = rounded.toFixed(decimalPlaces).split('.');
    return integer.padStart(2, '0') + (
      fraction === undefined ? '' : (locale === 'en' ? '.' : ',') + fraction
    );
  }

  function isoWeek(local) {
    const date = utcCalendar(local.year, local.month, local.day);
    date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
    return Math.ceil(((date - new Date(Date.UTC(date.getUTCFullYear(), 0, 1))) / 86400000 + 1) / 7);
  }

  function formatDate(date, timeZone, options) {
    const locale = language === 'en' ? 'en-US' : 'fr-FR';
    const key = `${locale}:${timeZone}:${JSON.stringify(options)}`;
    let formatter = dateFormatters.get(key);
    if (!formatter) {
      formatter = new Intl.DateTimeFormat(locale, { timeZone, ...options });
      dateFormatters.set(key, formatter);
    }
    return formatter.format(date);
  }

  function capitalize(value) {
    return value.charAt(0).toLocaleUpperCase(language) + value.slice(1);
  }

  function remaining(milliseconds) {
    let seconds = Math.max(0, Math.floor(milliseconds / 1000));
    const days = Math.floor(seconds / 86400);
    seconds %= 86400;
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds % 3600 / 60);
    const rest = seconds % 60;

    if (language === 'en') {
      return days ? `${days}d ${hours}h`
        : hours ? `${hours}h ${String(minutes).padStart(2, '0')}m`
          : `${minutes}m ${String(rest).padStart(2, '0')}s`;
    }
    return days ? `${days} j ${hours} h`
      : hours ? `${hours} h ${String(minutes).padStart(2, '0')} min`
        : `${minutes} min ${String(rest).padStart(2, '0')} s`;
  }

  const api = {
    CITIES: locations.fallbackCities,
    bounds,
    capitalize,
    formatDate,
    isoWeek,
    localMidnight,
    moonInfo: astronomy.moonInfo,
    parts,
    pct,
    progress,
    remaining,
    seasonInfo: astronomy.seasonInfo,
    setLanguage,
    setPrecision,
    shift,
    solarInfo: astronomy.solarInfo,
    sunAboveHorizon: astronomy.sunAboveHorizon,
    utcCalendar
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.YearProgressCore = api;
})(typeof window === 'undefined' ? globalThis : window);
