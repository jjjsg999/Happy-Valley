// A group's own race: a room with no code. Everyone with the group's private key comes to the same one, and the first to arrive opens it.
// Its name is made from the key and cannot be turned back into it. Used by the phones and by the server.
export const KEY = /^[a-z0-9]{12}$/, GROUP_ROOM = /^g\/[0-9a-f]{24}$/;
export const isGroup = code => GROUP_ROOM.test(code);
export async function roomOf(key) {
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`happy-valley race ${key}`));
  return `g/${Array.from(new Uint8Array(sum, 0, 12), b => b.toString(16).padStart(2, '0')).join('')}`;
}
