/**
 * A script for the top of a Bangla page. On a first visit over a mobile line, Tiro Bangla comes a moment after the styles. Without this
 * the browser lays the whole page out in the phone's own Bangla letters (half a second of work on a cheap phone), shows that, and then does
 * it all again in Tiro Bangla, so the words change and jump. Now nothing is laid out until the font is in, for 0.4 seconds at most: the
 * first screen comes sooner and in one piece. While the page waits, <html> has data-wait (marketing.css).
 *
 * It runs once the styles are in, on slow 4G about 0.9 seconds after the tap. Three kinds of visit don't wait: a weak signal, where getting
 * this far took more than 1.1 seconds and the font would take longer than the limit; a link to a part of a page, which has to scroll there
 * at once; and very old browsers. English pages don't have this at all: their letters are quick to lay out, and waiting made them slower.
 */
export const WAIT_FOR_LETTERS = `(function(page,fonts){
if(!fonts||!fonts.load||location.hash||performance.now()>1100||/2g|3g/.test((navigator.connection||{}).effectiveType))return;
function show(){page.removeAttribute("data-wait")}
setTimeout(show,400);
page.setAttribute("data-wait","");
Promise.all([fonts.load("16px "+getComputedStyle(page).getPropertyValue("--tiro"),"ক"),fonts.load("16px 'Google Sans'","A")]).then(show,show);
})(document.documentElement,document.fonts)`;
