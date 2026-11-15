// If this page is shown on a website that is not Futels (someone copied the site), tell the visitor where the real one is.
// It cannot stop copying (anyone can delete this file from their copy), but it warns people who land on a copy and
// points them to futels.com. Futels' own addresses, previews and local testing are left alone.
(function () {
  var host = location.hostname.toLowerCase();
  var ours =
    host === "futels.com" ||
    host.slice(-11) === ".futels.com" ||
    host === "futels.tech" ||
    host.slice(-12) === ".futels.tech" ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]" ||
    host.slice(-10) === ".localhost" ||
    (host.slice(-11) === ".vercel.app" && host.indexOf("futels") === 0);
  if (ours) return;

  function show() {
    var bar = document.createElement("div");
    bar.setAttribute("role", "alert");
    var set = function (k, v) { bar.style.setProperty(k, v, "important"); };
    set("position", "fixed");
    set("inset", "0 0 auto 0");
    set("z-index", "2147483647");
    set("padding", "14px 16px");
    set("background", "#b3261e");
    set("color", "#fff");
    set("font", "600 15px/1.4 system-ui, sans-serif");
    set("text-align", "center");
    bar.appendChild(document.createTextNode("This is a copy of the Futels website and not the real one. Go to the real site: "));
    var link = document.createElement("a");
    link.href = "https://www.futels.com";
    link.textContent = "www.futels.com";
    link.style.setProperty("color", "#fff", "important");
    link.style.setProperty("text-decoration", "underline", "important");
    bar.appendChild(link);
    document.body.appendChild(bar);
  }

  if (document.body) show();
  else document.addEventListener("DOMContentLoaded", show);
})();
