(function () {
  'use strict';
  window.addEventListener('hashchange', function () { location.reload(); });
  var h = (location.hash || '').replace(/^#\/?/, '');
  var page = h.split('?')[0] || 'login';
  if (!RCU_PAGES[page]) page = 'login';
  window.RCU_PAGE = page;
  var tpl = document.getElementById('tpl-' + page).innerHTML;
  if (page === 'login') document.body.insertAdjacentHTML('afterbegin', tpl);
  else document.body.insertAdjacentHTML('afterbegin', '<div id="pageContent" class="hidden">' + tpl + '</div>');
  RCU_PAGES[page]();
})();
