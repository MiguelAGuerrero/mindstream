let handle = null;
export function start(minutes, onDone) {
  handle = setTimeout(onDone, minutes * 60000);
}
export function stop() {
  // TODO
}
