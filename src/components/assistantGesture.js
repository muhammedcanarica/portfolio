const THROW_WINDOW_MS = 110;
const THROW_SPEED = 900;
const SHAKE_STROKE = 32;
const SHAKE_WINDOW_MS = 1000;

export function startAssistantGesture(x, time) {
  return { samples: [{ x, time }], strokeX: x, direction: 0, turns: [] };
}

export function trackAssistantGesture(gesture, x, time) {
  gesture.samples = gesture.samples.filter((sample) => time - sample.time <= THROW_WINDOW_MS);
  gesture.samples.push({ x, time });

  const distance = x - gesture.strokeX;
  if (Math.abs(distance) < SHAKE_STROKE) {
    return false;
  }

  const direction = Math.sign(distance);
  if (gesture.direction && gesture.direction !== direction) {
    gesture.turns = gesture.turns.filter((turn) => time - turn <= SHAKE_WINDOW_MS);
    gesture.turns.push(time);
  }
  gesture.direction = direction;
  gesture.strokeX = x;
  return gesture.turns.length >= 4;
}

export function getAssistantThrowVelocity(gesture, releaseTime) {
  const first = gesture.samples.find((sample) => releaseTime - sample.time <= THROW_WINDOW_MS);
  const last = gesture.samples.at(-1);
  if (!first || releaseTime - last.time > 75) {
    return 0;
  }

  const distance = last.x - first.x;
  const elapsed = releaseTime - first.time;
  if (Math.abs(distance) < 36 || elapsed <= 0) {
    return 0;
  }

  const velocity = distance * 1000 / elapsed;
  return Math.abs(velocity) >= THROW_SPEED ? velocity : 0;
}
