// input.js — keyboard and mouse, gathered into one plain state object the
// game loop reads each frame. No key is ever sent anywhere; this is local.

export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    thrust: false,
    scanKey: false,
    mouseX: 880,
    mouseY: 360,
    mouseDown: false,
    pressed: new Set(),
    anyGesture: false,
  };

  const KEYMAP = {
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowUp: "thrust", KeyW: "thrust", Space: "thrust",
    KeyE: "scanKey", KeyF: "scanKey",
  };

  window.addEventListener("keydown", (ev) => {
    input.anyGesture = true;
    const slot = KEYMAP[ev.code];
    if (slot) {
      input[slot] = true;
      ev.preventDefault();
    }
    if (!ev.repeat) input.pressed.add(ev.code);
    if (ev.code === "Space" || ev.code.startsWith("Arrow")) ev.preventDefault();
  });

  window.addEventListener("keyup", (ev) => {
    const slot = KEYMAP[ev.code];
    if (slot) input[slot] = false;
  });

  window.addEventListener("blur", () => {
    input.left = input.right = input.thrust = input.scanKey = false;
    input.mouseDown = false;
  });

  function trackMouse(ev) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((ev.clientY - rect.top) / rect.height) * canvas.height;
  }

  canvas.addEventListener("pointermove", trackMouse);
  canvas.addEventListener("pointerdown", (ev) => {
    input.anyGesture = true;
    trackMouse(ev);
    input.mouseDown = true;
    input.pressed.add("Mouse");
    canvas.focus();
  });
  window.addEventListener("pointerup", () => { input.mouseDown = false; });

  input.consumePressed = function consumePressed() {
    const codes = [...input.pressed];
    input.pressed.clear();
    return codes;
  };

  return input;
}
