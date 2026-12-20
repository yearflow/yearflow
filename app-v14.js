/* YearProgress browser bootstrap and calculation API for tests. */
(function (root) {
  'use strict';
  const core = root.YearProgressCore || (typeof require === 'function' ? require('./js-v14/core.js') : null);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = core;
    return;
  }
  root.YearProgressApp.start();
})(typeof window === 'undefined' ? globalThis : window);
