/**
 * Muse shared database — ONE Apps Script web app for BOTH apps.
 * Collections: "smart-tutor" and "gold" (separate JSON files in your Drive).
 * Visitors read publicly; only requests with the owner PIN can write.
 *
 * ONE-TIME SETUP (Karam, ~3 minutes):
 * 1. Open script.google.com with your Google account > New project.
 * 2. Delete the default code, paste this whole file, save.
 * 3. Project Settings (gear) > Script Properties > Add property:
 *      OWNER_PIN = <choose a PIN only you know>
 * 4. Deploy > New deployment > type: Web app.
 *      Execute as: Me   |   Who has access: Anyone
 * 5. Authorize when asked, copy the Web app URL (ends with /exec)
 *    and send it to Muse. Muse pastes it into both apps.
 * Then on your phone open each app once, tap 🔐 and enter the PIN.
 * Every edit after that updates automatically for anyone with the link.
 */
var APPS = { 'smart-tutor': true, 'gold': true };

function fileFor_(app) {
  var name = 'muse-shared-' + app + '.json';
  var it = DriveApp.getFilesByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFile(name, '{}', 'application/json');
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
function doGet(e) {
  var app = (e && e.parameter && e.parameter.app) || '';
  if (!APPS[app]) return json_({ error: 'unknown_app' });
  try { return json_(JSON.parse(fileFor_(app).getBlob().getDataAsString() || '{}')); }
  catch (err) { return json_({}); }
}
function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad_json' }); }
  if (!APPS[body.app]) return json_({ ok: false, error: 'unknown_app' });
  var pin = PropertiesService.getScriptProperties().getProperty('OWNER_PIN');
  if (!pin) return json_({ ok: false, error: 'pin_not_set' });
  if (String(body.pin || '') !== String(pin)) return json_({ ok: false, error: 'bad_pin' });
  if (!body.data || typeof body.data !== 'object') return json_({ ok: false, error: 'bad_data' });
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    fileFor_(body.app).setContent(JSON.stringify(body.data));
    return json_({ ok: true, app: body.app, updatedAt: body.updatedAt || new Date().toISOString() });
  } finally { lock.releaseLock(); }
}
