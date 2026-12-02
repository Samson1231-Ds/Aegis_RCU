// Applied in <head> so the saved theme is set before the page paints (no flash).
(function () { try { document.documentElement.setAttribute('data-theme', localStorage.getItem('rcu_theme') || 'dark'); } catch (e) { /* ignore */ } })();
