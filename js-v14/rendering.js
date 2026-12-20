(function (root) {
  'use strict';

  function updateProgress({ ring, percentage, integer, decimals, value, formatted, description }) {
    const [whole, fraction = ''] = formatted.split(/[.,]/);
    integer.textContent = whole.padStart(2, '0');
    decimals.textContent = fraction ? formatted.slice(whole.length) : '';
    percentage.setAttribute('aria-label', description);
    ring.style.strokeDasharray = `${value} 100`;
    ring.parentElement.setAttribute('aria-valuenow', value.toFixed(3));
    ring.parentElement.setAttribute('aria-valuetext', description);
  }

  function updateCountdowns(container, remaining) {
    container.querySelectorAll('[data-countdown]').forEach(element => {
      element.textContent = remaining(Number(element.dataset.countdown) - Date.now());
    });
  }

  function createDetailsRenderer({ core, translate, getLocation, getLanguage, currentSolar, time, dateShort }) {
    const { localMidnight, moonInfo, pct, progress, remaining, seasonInfo, shift, utcCalendar } = core;
    let moonCache;
    let seasonCache;

    function detailHeader(title, value) {
      return `<div class="detail-header"><span class="detail-title">${title}</span><span class="detail-value">${value}</span></div>`;
    }

    function solar(now) {
      const location = getLocation();
      const sun = currentSolar(now);
      if (sun.unavailable) return detailHeader(translate('Le soleil', 'The sun'), '') + `<p class="detail-sub">${translate('Les informations solaires sont momentanément indisponibles.', 'Solar information is temporarily unavailable.')}</p>`;
      if (sun.polar) {
        const event = sun.day ? translate('coucher', 'sunset') : translate('lever', 'sunrise');
        return detailHeader(translate('Le soleil', 'The sun'), '')
          + `<div class="detail-layout"><div class="detail-text"><p class="detail-name">${sun.day ? translate('Soleil de minuit', 'Midnight sun') : translate('Nuit polaire', 'Polar night')}</p><p class="detail-sub">${sun.end ? `${translate('Prochain', 'Next')} ${event} ${translate('le', 'on')} <strong>${dateShort(sun.end)}</strong>` : translate('Aucun lever ou coucher disponible à cette latitude.', 'No sunrise or sunset is available at this latitude.')}</p></div></div>`;
      }

      const value = progress(now, sun.start, sun.end);
      const fraction = value / 100;
      const x = 10 + 180 * fraction;
      const y = 70 - 240 * fraction * (1 - fraction);
      const color = sun.day ? 'var(--accent)' : '#86aef1';
      const first = sun.day ? translate('Lever', 'Sunrise') : translate('Coucher', 'Sunset');
      const last = sun.day ? translate('Coucher', 'Sunset') : translate('Lever', 'Sunrise');

      return detailHeader(
        sun.day ? translate('Course du soleil', 'The sun’s path') : translate('Au clair de lune', 'By moonlight'),
        `${pct(value)} % <span>${translate('écoulés', 'elapsed')}</span>`
      ) + `<div class="detail-layout"><div class="detail-text"><p class="detail-name">${sun.day ? translate('La lumière du jour', 'Daylight') : translate('La nuit', 'Nighttime')}</p><p class="detail-sub"><strong data-countdown="${+sun.end}">${remaining(sun.end - now)}</strong> ${translate('avant le', 'until')} ${last.toLowerCase()}<br>${first} ${time(sun.start, location)} &nbsp;·&nbsp; ${last} ${time(sun.end, location)}</p></div><svg class="solar-arc" viewBox="0 0 200 80" aria-label="${sun.day ? translate('Trajectoire du soleil', 'Sun’s path') : translate('Trajectoire de la lune', 'Moon’s path')}"><path class="horizon" d="M0 70H200"/><path class="arc-base" d="M10 70 Q100 -50 190 70"/><path d="M10 70 Q100 -50 190 70" pathLength="100" stroke="${color}" stroke-width="1.3" stroke-dasharray="${value} 100"/>${sun.day ? `<circle cx="${x}" cy="${y}" r="4" fill="${color}" stroke="none" style="filter:drop-shadow(0 0 6px ${color})"/>` : `<path d="M${x + 2} ${y - 5} a5 5 0 1 0 3 8 a4 4 0 0 1 -3 -8" fill="${color}" stroke="none"/>`}</svg></div>`;
    }

    function week(now, bounds) {
      const location = getLocation();
      const language = getLanguage();
      const local = bounds.p;
      const dayIndex = (utcCalendar(local.year, local.month, local.day).getUTCDay() + 6) % 7;
      const saturday = localMidnight(...shift(local.year, local.month, local.day, 5 - dayIndex), location.tz);
      const isWeekend = dayIndex >= 5;
      const start = isWeekend ? saturday : bounds.start;
      const end = isWeekend ? bounds.end : saturday;
      const weekdays = language === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
      const days = [];

      for (let index = 0; index < 7; index++) {
        const dayStart = shift(local.year, local.month, local.day, index - dayIndex);
        const dayEnd = shift(...dayStart, 1);
        const value = progress(
          now,
          localMidnight(...dayStart, location.tz),
          localMidnight(...dayEnd, location.tz)
        );
        days.push(`<div class="week-day ${index >= 5 ? 'weekend' : ''}"><div class="week-line"><i style="width:${value}%"></i></div><label>${weekdays[index]}</label></div>`);
      }

      return detailHeader(
        isWeekend ? translate('Le week-end', 'The weekend') : translate('En route vers le week-end', 'Towards the weekend'),
        `${pct(progress(now, start, end))} % <span>${translate('écoulés', 'elapsed')}</span>`
      ) + `<p class="detail-name">${isWeekend ? translate('Profiter du moment', 'Enjoy the moment') : translate('Le week-end approche', 'The weekend is near')}</p><p class="detail-sub"><strong data-countdown="${+end}">${remaining(end - now)}</strong> ${translate('avant', 'until')} ${isWeekend ? translate('lundi', 'Monday') : translate('samedi', 'Saturday')}</p><div class="week-days">${days.join('')}</div>`;
    }

    function moonSvg(angle, latitude) {
      const waxing = angle < 180;
      const flip = latitude < 0 ? -1 : 1;
      const terminator = Math.cos(angle * Math.PI / 180);
      let sweep = waxing ? 1 : 0;
      if (flip < 0) sweep = 1 - sweep;
      let terminatorSweep = waxing ? 0 : 1;
      if (terminator < 0) terminatorSweep = 1 - terminatorSweep;
      if (flip < 0) terminatorSweep = 1 - terminatorSweep;

      return `<svg class="moon" viewBox="0 0 100 100" aria-label="${translate('Phase de la lune', 'Moon phase')}"><defs><radialGradient id="moonlight" cx="35%" cy="30%"><stop stop-color="#f4f3ed"/><stop offset=".7" stop-color="#c0c3c4"/><stop offset="1" stop-color="#858b91"/></radialGradient><clipPath id="phase"><path d="M50 10 A40 40 0 0 ${sweep} 50 90 A${Math.max(.01, Math.abs(terminator) * 40)} 40 0 0 ${terminatorSweep} 50 10Z"/></clipPath></defs><circle cx="50" cy="50" r="40" fill="#292b31" stroke="#555863" stroke-width=".5"/><g clip-path="url(#phase)"><circle cx="50" cy="50" r="40" fill="url(#moonlight)"/><g fill="#727881" opacity=".17" stroke="none"><circle cx="33" cy="37" r="8"/><circle cx="59" cy="26" r="6"/><circle cx="62" cy="59" r="11"/><circle cx="33" cy="66" r="6"/><circle cx="47" cy="48" r="4"/><circle cx="72" cy="42" r="3"/></g></g></svg>`;
    }

    function moon(now) {
      if (!moonCache || now - moonCache.at > 60000) moonCache = { at: +now, info: moonInfo(now) };
      const phaseNames = {
        'Nouvelle lune': 'New moon',
        'Premier croissant': 'Waxing crescent',
        'Premier quartier': 'First quarter',
        'Lune gibbeuse croissante': 'Waxing gibbous',
        'Pleine lune': 'Full moon',
        'Lune gibbeuse décroissante': 'Waning gibbous',
        'Dernier quartier': 'Last quarter',
        'Dernier croissant': 'Waning crescent'
      };
      const info = moonCache.info;
      const translatedPhase = translate(info.name, phaseNames[info.name]);

      return detailHeader(translate('La lune', 'The moon'), `${pct(info.illum)} % <span>${translate('éclairée', 'illuminated')}</span>`)
        + `<div class="detail-layout">${moonSvg(info.angle, getLocation().lat)}<div class="detail-text"><p class="detail-name">${translatedPhase}</p><p class="detail-sub">${translate('Prochaine pleine lune le', 'Next full moon on')} <strong>${dateShort(info.full)}</strong><br>${translate('Dans', 'In')} <span data-countdown="${+info.full}">${remaining(info.full - now)}</span></p></div></div>`;
    }

    const seasonIcons = {
      Printemps: '<path d="M38 66V37m0 14C20 51 18 39 19 31c12 0 19 6 19 20Zm0-9c0-15 8-21 20-21 0 13-7 21-20 21ZM22 67h32"/>',
      Été: '<circle cx="38" cy="38" r="14"/><path d="M38 6v8m0 48v8M6 38h8m48 0h8M15 15l6 6m34 34 6 6M61 15l-6 6M21 55l-6 6"/>',
      Automne: '<path d="M19 58C15 31 30 17 61 14c2 30-10 45-36 45M18 65c10-15 19-24 34-36"/>',
      Hiver: '<path d="M38 7v62M11 22l54 32M11 54l54-32M30 14l8 8 8-8M30 62l8-8 8 8M14 31l11-3-3-11M62 45l-11 3 3 11M14 45l11 3-3 11M62 31l-11-3 3-11"/>'
    };

    function seasons(now) {
      const location = getLocation();
      if (!seasonCache || now >= seasonCache.end || location.lat * seasonCache.lat < 0) {
        seasonCache = { ...seasonInfo(now, location.lat), lat: location.lat };
      }

      const season = seasonCache;
      const value = progress(now, season.start, season.end);
      const colors = { Printemps: '#9ed491', Été: '#e7c56e', Automne: '#d6905f', Hiver: '#9dbfe0' };
      const names = { Printemps: 'Spring', Été: 'Summer', Automne: 'Autumn', Hiver: 'Winter' };

      return detailHeader(translate('La saison', 'The season'), `${pct(value)} % <span>${translate('écoulés', 'elapsed')}</span>`)
        + `<div class="detail-layout" style="--season-color:${colors[season.name]}"><svg class="season-icon" viewBox="0 0 76 76" aria-hidden="true">${seasonIcons[season.name]}</svg><div class="detail-text"><p class="detail-name">${translate(season.name, names[season.name])}</p><p class="detail-sub">${translate(season.nextName, names[season.nextName])} ${translate('le', 'on')} <strong>${dateShort(season.end)}</strong><br>${translate('Dans', 'In')} <span data-countdown="${+season.end}">${remaining(season.end - now)}</span></p><div class="season-cycle">${[0, 1, 2, 3].map(index => `<span class="${season.index === index ? 'active' : ''}"></span>`).join('')}</div></div></div>`;
    }

    function render(period, now, bounds) {
      if (period === 'day') return solar(now);
      if (period === 'week') return week(now, bounds);
      if (period === 'month') return moon(now);
      return seasons(now);
    }

    return { render };
  }

  const api = { createDetailsRenderer, updateCountdowns, updateProgress };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.YearProgressRendering = api;
})(typeof window === 'undefined' ? globalThis : window);
