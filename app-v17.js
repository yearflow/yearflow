/* YearFlow browser bootstrap and calculation API for tests. */
(function (root) {
  'use strict';
  const core = root.YearFlowCore || (typeof require === 'function' ? require('./js-v17/core.js') : null);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = core;
    return;
  }
  root.YearFlowApp.start();
})(typeof window === 'undefined' ? globalThis : window);
