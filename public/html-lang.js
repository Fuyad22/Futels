// The root layout is shared by every page, so <html lang> is "en" in the served HTML. Each marketing
// page sets its real language (en or bn) on its wrapper, so copy it to <html> once the page is parsed:
// screen readers, browsers' translate prompt and Google's renderer then see the right language.
(function () {
  var page = document.querySelector(".futels-marketing[lang]");
  var lang = page && page.getAttribute("lang");
  if (lang && document.documentElement.lang !== lang) document.documentElement.lang = lang;
})();
