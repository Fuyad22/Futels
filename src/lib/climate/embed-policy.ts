import { createHash } from "node:crypto";

// The weather box's one script, and the Content Security Policy that allows only that script (by its hash). The policy
// is sent by the box itself (app/embed/climate) and stands in next.config.ts too, which imports it from here.

/**
 * Keeps the box right on a page that stays open: every ten minutes, while the page can be seen, it fetches its own
 * address again and swaps the new card in. When that fails, the old card stays and it tries again in a minute.
 */
export const EMBED_SCRIPT = `(function(){
var every=6e5,busy=false,due=Date.now()+(card().querySelector(".none")?6e4:every);
function card(){return document.querySelector(".card")}
function look(){
if(busy||document.hidden||Date.now()<due)return;
busy=true;
fetch(location.href,{cache:"no-cache"}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){
var c=new DOMParser().parseFromString(t,"text/html").querySelector(".card");
if(!c||c.querySelector(".none"))throw 0;
card().replaceWith(c);due=Date.now()+every
}).catch(function(){due=Date.now()+6e4}).then(function(){busy=false})}
setInterval(look,2e4);document.addEventListener("visibilitychange",look)
})()`;

const hash = createHash("sha256").update(EMBED_SCRIPT).digest("base64");

export const EMBED_POLICY = `default-src 'none'; script-src 'sha256-${hash}'; connect-src 'self'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors *`;
