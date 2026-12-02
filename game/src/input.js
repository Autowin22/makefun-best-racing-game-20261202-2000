// Input handling for keyboard and mouse
export const Input = {
  up: false,
  down: false,
  left: false,
  right: false,
  space: false,
  enter: false,
  r: false,
  p: false,
  m: false,

  mouse: {
    x: 0,
    y: 0,
    clicked: false,
    clickX: 0,
    clickY: 0
  },

  init(canvas) {
    window.addEventListener('keydown', (e) => {
      this.handleKey(e.code, true, e);
    });

    window.addEventListener('keyup', (e) => {
      this.handleKey(e.code, false, e);
    });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.mouse.x = (e.clientX - rect.left) * scaleX;
      this.mouse.y = (e.clientY - rect.top) * scaleY;
    });

    canvas.addEventListener('mousedown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.mouse.clickX = (e.clientX - rect.left) * scaleX;
      this.mouse.clickY = (e.clientY - rect.top) * scaleY;
      this.mouse.clicked = true;
    });
  },

  handleKey(code, isDown, e) {
    switch (code) {
      case 'ArrowUp':
      case 'KeyW':
        this.up = isDown;
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.down = isDown;
        break;
      case 'ArrowLeft':
      case 'KeyA':
        this.left = isDown;
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.right = isDown;
        break;
      case 'Space':
        this.space = isDown;
        if (isDown) e.preventDefault();
        break;
      case 'Enter':
        this.enter = isDown;
        break;
      case 'KeyR':
        if (isDown) this.r = true;
        break;
      case 'KeyP':
        if (isDown) this.p = !this.p; // Toggle pause state or flag
        break;
      case 'KeyM':
        if (isDown) this.m = true;
        break;
    }
  },

  consumeFrameTriggers() {
    const r = this.r;
    const m = this.m;
    this.r = false;
    this.m = false;
    const clicked = this.mouse.clicked;
    this.mouse.clicked = false;
    return { r, m, clicked, mouseX: this.mouse.clickX, mouseY: this.mouse.clickY };
  }
};
