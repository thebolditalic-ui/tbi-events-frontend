// /api/_listing-source.js -- shared helper (not a function: the leading underscore keeps it
// out of Vercel's function count, same as _meshy.js).
//
// Decides which event listings are open to search engines.
//
//   OPEN to Google (indexable, listed in the sitemap):
//     - listings written by hand in the admin (source "Manual")
//     - listings pulled straight from a venue's own calendar (the source IS the venue)
//
//   KEPT OUT of Google (page says "noindex", left off the sitemap):
//     - everything pulled from another calendar: Funcheap, Partiful, Meetup, DoTheBay,
//       Eventbrite, TheGayCalendar
//
// Why (decided 2026-12-12): the pulled listings are copies of pages that already exist on
// the sites they came from, and there are over a thousand new ones a month. Google's own
// guidance says content like that on a subdomain can count toward its read on the whole
// site, and the main site's stories are what must be protected. Venue-direct and
// hand-written listings are a small, steady set and the only ones that carry ads.
//
// Kept out of Google does NOT mean hidden: those listings stay on the site, and their share
// cards (link previews in Messages, Signal, Facebook and so on) work exactly as before.
//
// This mirrors adsAllowed() in index.html, with two differences: a sponsored listing can
// still be indexed, and TheGayCalendar is not included (it is another calendar). If a new
// venue source is added to AD_OK_SOURCES in index.html, add it to VENUE_SOURCES here too.

var PULLED = ['funcheap', 'partiful', 'meetup', 'dothebay', 'eventbrite', 'thegaycal', 'the gay calendar'];

// A hand-written listing still stays out if its picture or source link is borrowed from one
// of the calendars above (their image hosts included).
var PULLED_ASSETS = ['funcheap', 'partiful', 'meetup', 'dothebay', 'dostuffmedia', 'eventbrite', 'evbuc', 'thegaycal'];

// Venue sources whose name may not match the venue field letter for letter.
var VENUE_SOURCES = ['sf eagle', 'el rio', 'mother', 'cat club', 'the stud'];

// The columns isOwnListing() needs. Add these to any select that feeds it.
var COLUMNS = 'source_name,source_url,image_url,venue';

// PostgREST filter that drops the pulled calendars inside the database, so a 1,000-row
// response is not used up by listings that would be thrown away anyway.
var NOT_PULLED_FILTER = '&and=(' + ['funcheap', 'partiful', 'meetup', 'dothebay', 'eventbrite', 'thegaycal']
  .map(function (s) { return 'source_name.not.ilike.*' + s + '*'; }).join(',') + ')';

function hostOf(url) {
  try { return new URL(url || '').hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; }
}

function isOwnListing(event) {
  if (!event) return false;
  var name = String(event.source_name || '').toLowerCase().trim();
  if (!name) return false;
  var host = hostOf(event.source_url);
  for (var i = 0; i < PULLED.length; i++) {
    if (name.indexOf(PULLED[i]) !== -1 || host.indexOf(PULLED[i].replace(/\s+/g, '')) !== -1) return false;
  }
  if (name === 'manual') {
    var assets = (String(event.source_url || '') + ' ' + String(event.image_url || '')).toLowerCase();
    for (var k = 0; k < PULLED_ASSETS.length; k++) {
      if (assets.indexOf(PULLED_ASSETS[k]) !== -1) return false;
    }
    return true;
  }
  if (VENUE_SOURCES.indexOf(name) !== -1) return true;
  // A venue listing its own events: the source is the venue itself.
  return name === String(event.venue || '').toLowerCase().trim();
}

module.exports = { isOwnListing: isOwnListing, COLUMNS: COLUMNS, NOT_PULLED_FILTER: NOT_PULLED_FILTER };
