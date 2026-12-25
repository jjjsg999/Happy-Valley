// A group's own race, and the two kinds of link that lead to it. The part after # never leaves the phone.
//   #g.<key>.<their number>.<their name>, #g.<key>.tv or #g.<key>: the group's private link. J Games Library sends the group's own people here with it.
//     The key opens the group's library too, so it is remembered on this phone and shown nowhere: not in a QR code, a copied link or the address.
//   #r.<the room's name>, or with .tv for a big screen: the guest link. This is what is shared. It leads to the race and to nothing else, because the
//     room's name is made from the key and cannot be turned back into it.
import { KEY, roomOf, isGroup } from '../shared/group.js';
import { cleanName } from '../shared/protocol.js';

export const LIBRARY = 'https://j-games-library.jjjsg999.workers.dev/';
const PRIVATE = /^#g\.([a-z0-9]{12})(?:\.(?:(tv)|(\d{1,4})(?:\.(.*))?))?$/, GUEST = /^#r\.([0-9a-f]{24})(?:\.(tv))?$/;
const words = t => { try { return cleanName(decodeURIComponent(t || '')); } catch { return ''; } };
export let ours = null; // the group this phone belongs to: {key, code, person}. person: {id, name} as the library knows them, or null. A guest's phone has none

// Reads the link this page was opened with, and what the phone remembers of its own group.
// Gives the race to go to: {code, screen}, screen for a big screen, or null for the ordinary page.
export async function findGroup() {
  const m = PRIVATE.exec(location.hash), g = GUEST.exec(location.hash); let old = null; try { old = JSON.parse(localStorage.getItem('hv-group')); } catch {}
  if (!KEY.test(old?.key)) old = null;
  const key = m ? m[1] : old?.key;
  if (key) {
    let person = old?.key === key && Number.isInteger(old.person?.id) ? { id: old.person.id, name: words(encodeURIComponent(old.person.name ?? '')) } : null;
    if (m?.[3]) person = { id: +m[3], name: words(m[4]) };
    try { ours = { key, person, code: await roomOf(key) }; } catch { ours = null; } // a page that is not on https cannot
    if (m && ours) try { localStorage.setItem('hv-group', JSON.stringify({ key, person })); } catch {}
  }
  return g ? { code: `g/${g[1]}`, screen: !!g[2] } : m && ours ? { code: ours.code, screen: !!m[2] } : null;
}
// Is this the race of the group that this phone belongs to? A guest's phone, or somebody else's group, says no.
export const isOurs = code => !!ours && code === ours.code;
// The address of a room on this site, fit to be shared. as: 'room' for a phone, 'screen' for a big screen.
export const address = (code, { as = 'room', testing = false } = {}) => location.pathname + (isGroup(code)
  ? `${testing ? '?test=1' : ''}#r.${code.slice(2)}${as === 'screen' ? '.tv' : ''}`
  : `?${as}=${code}${testing ? '&test=1' : ''}`);
