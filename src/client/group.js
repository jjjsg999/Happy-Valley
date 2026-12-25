// The group this phone belongs to, if it was ever opened with a group's link. J Games Library sends people here with
// #g.<key>.<their number>.<their name>, and a computer with #g.<key>.tv. The QR code in the group's own waiting room is #g.<key>.
// The part after # never leaves the phone.
import { KEY, roomOf, isGroup } from '../shared/group.js';
import { cleanName } from '../shared/protocol.js';

export const LIBRARY = 'https://j-games-library.jjjsg999.workers.dev/';
const LINK = /^#g\.([a-z0-9]{12})(?:\.(?:(tv)|(\d{1,4})(?:\.(.*))?))?$/;
const words = t => { try { return cleanName(decodeURIComponent(t || '')); } catch { return ''; } };
export let ours = null; // {key, code, person}. person: {id, name} as the library knows them, or null

// Reads the link this page was opened with, or else what the phone remembers. Says how it was opened: 'ride', 'screen', or null for the ordinary page.
export async function findGroup() {
  const m = LINK.exec(location.hash); let old = null; try { old = JSON.parse(localStorage.getItem('hv-group')); } catch {}
  if (!KEY.test(old?.key)) old = null;
  const key = m ? m[1] : old?.key; if (!key) return null;
  let person = old?.key === key && Number.isInteger(old.person?.id) ? { id: old.person.id, name: words(encodeURIComponent(old.person.name ?? '')) } : null;
  if (m?.[3]) person = { id: +m[3], name: words(m[4]) };
  try { ours = { key, person, code: await roomOf(key) }; } catch { return null; } // a page that is not on https cannot
  if (m) try { localStorage.setItem('hv-group', JSON.stringify({ key, person })); } catch {}
  return !m ? null : m[2] ? 'screen' : 'ride';
}
// The address of a room on this site. as: 'room' for a phone, 'screen' for a big screen.
export const address = (code, { as = 'room', testing = false } = {}) => location.pathname + (isGroup(code)
  ? `${testing ? '?test=1' : ''}#g.${ours.key}${as === 'screen' ? '.tv' : ''}`
  : `?${as}=${code}${testing ? '&test=1' : ''}`);
