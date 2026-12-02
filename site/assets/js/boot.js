/* Runs before first paint. Marks that JavaScript is on, so the hero can wait for its intro animation.
   If the main script has not started the intro within 2.5 s (blocked or failed), everything is shown. */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  setTimeout(function () {
    if (!root.classList.contains('js-ready')) root.classList.add('js-fallback');
  }, 2500);
})();
