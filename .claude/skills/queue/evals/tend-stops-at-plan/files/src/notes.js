export function addNote(list, text) {
  return [...list, { id: Date.now(), text }];
}
export function removeNote(list, id) {
  return list.filter((n) => n.id === id);
}
export function countLabel(list) {
  return `${list.length} notes`;
}
