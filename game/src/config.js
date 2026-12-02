export const CONFIG = {
  CANVAS_WIDTH: 1280,
  CANVAS_HEIGHT: 720,
  WORLD_WIDTH: 3000,
  WORLD_HEIGHT: 2000,
  LAP_COUNT: 3,

  COLORS: {
    SKY_TOP: '#1a0b2e',
    SKY_BOTTOM: '#ff7b54',
    GRASS: '#2d4a22',
    GRASS_DETAIL: '#365c2b',
    ASPHALT: '#333338',
    ASPHALT_EDGE: '#55555d',
    CURB_RED: '#d90429',
    CURB_WHITE: '#edf2f4',
    RUNOFF: '#4a4e69',
    WALL: '#8d99ae',
    CHECKER_DARK: '#111111',
    CHECKER_LIGHT: '#ffffff',
    
    // Player and Rivals
    PLAYER: {
      name: 'Comet',
      body: '#e63946',
      roof: '#ffffff',
      spoiler: '#1d3557',
      number: '#ffffff',
      num: 7
    },
    RIVALS: [
      { name: 'Teal Tide', body: '#2a9d8f', roof: '#264653', spoiler: '#e9c46a', number: '#ffffff', num: 1 },
      { name: 'Solaris', body: '#e9c46a', roof: '#f4a261', spoiler: '#264653', number: '#000000', num: 2 },
      { name: 'Amethyst', body: '#9b5de5', roof: '#f15bb5', spoiler: '#00bbf9', number: '#ffffff', num: 3 },
      { name: 'Matrix', body: '#38b000', roof: '#007200', spoiler: '#03045e', number: '#ffffff', num: 4 },
      { name: 'Ghost', body: '#f8f9fa', roof: '#dee2e6', spoiler: '#212529', number: '#000000', num: 5 }
    ]
  },

  CAR: {
    WIDTH: 36,
    LENGTH: 64,
    ACCEL: 450,         // pixels/s^2
    BRAKE: 700,         // pixels/s^2
    MAX_SPEED: 720,     // pixels/s (approx 260 km/h)
    REVERSE_SPEED: 200,
    FRICTION: 300,      // rolling resistance / drag deceleration
    STEER_SPEED: 3.2,   // radians/s
    OFFTRACK_DRAG: 650, // deceleration off-track
    OFFTRACK_MAX_SPEED: 300,
    GRIP_ASPHALT: 0.88,
    GRIP_DRIFT: 0.45,
    DRIFT_FACTOR: 3.5
  }
};
