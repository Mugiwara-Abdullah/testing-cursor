(() => {
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');

  const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  // Handle high-DPI rendering without changing CSS size
  const cssWidth = canvas.width;
  const cssHeight = canvas.height;
  canvas.width = Math.round(cssWidth * DPR);
  canvas.height = Math.round(cssHeight * DPR);
  canvas.style.width = cssWidth + 'px';
  canvas.style.height = cssHeight + 'px';
  ctx.scale(DPR, DPR);

  const width = cssWidth;
  const height = cssHeight;

  // Define an equilateral triangle centered horizontally with a margin
  const margin = 40;
  const triHeight = height - margin * 2;
  const side = (2 * triHeight) / Math.sqrt(3);
  const centerX = width / 2;
  const topY = margin;
  const bottomY = margin + triHeight;
  const halfSide = side / 2;

  const A = { x: centerX, y: topY }; // top
  const B = { x: centerX - halfSide, y: bottomY }; // bottom-left
  const C = { x: centerX + halfSide, y: bottomY }; // bottom-right

  const triangleEdges = [
    [A, B],
    [B, C],
    [C, A],
  ];

  function drawTriangle() {
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(B.x, B.y);
    ctx.lineTo(C.x, C.y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function reflectVelocity(velocity, normal) {
    // v' = v - 2 (v·n) n, where n is unit normal
    const dot = velocity.x * normal.x + velocity.y * normal.y;
    return {
      x: velocity.x - 2 * dot * normal.x,
      y: velocity.y - 2 * dot * normal.y,
    };
  }

  function normalize(v) {
    const len = Math.hypot(v.x, v.y) || 1;
    return { x: v.x / len, y: v.y / len };
  }

  function edgeNormal(p1, p2) {
    // Outward normal for edge p1->p2 (clockwise triangle A->B->C)
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const n = { x: dy, y: -dx }; // rotate right 90deg
    return normalize(n);
  }

  function pointToLineDistance(point, p1, p2) {
    // Signed distance from point to infinite line through p1-p2, positive when in direction of normal
    const n = edgeNormal(p1, p2);
    const vx = point.x - p1.x;
    const vy = point.y - p1.y;
    return { distance: vx * n.x + vy * n.y, normal: n };
  }

  function clampInsideTriangle(pos, radius) {
    // If slightly outside due to numerical issues, nudge back in
    for (const [p1, p2] of triangleEdges) {
      const { distance, normal } = pointToLineDistance(pos, p1, p2);
      if (distance > -radius) continue; // inside or touching
      const correction = (-radius - distance) + 0.5;
      pos.x += normal.x * correction;
      pos.y += normal.y * correction;
    }
  }

  class Ball {
    constructor(x, y, vx, vy, color) {
      this.position = { x, y };
      this.velocity = { x: vx, y: vy };
      this.color = color;
      this.radius = 10;
    }

    step(dt) {
      // Integrate
      this.position.x += this.velocity.x * dt;
      this.position.y += this.velocity.y * dt;

      // Collide with triangle edges
      for (const [p1, p2] of triangleEdges) {
        const { distance, normal } = pointToLineDistance(this.position, p1, p2);
        const isInside = distance >= this.radius * -1; // small tolerance
        if (!isInside) {
          // Check if the ball is moving towards the edge (prevent sticking)
          const approach = this.velocity.x * normal.x + this.velocity.y * normal.y;
          if (approach < 0) {
            this.velocity = reflectVelocity(this.velocity, normal);
          }
          // Move it out to the boundary plus small epsilon
          const pushOut = (-this.radius - distance) + 0.5;
          this.position.x += normal.x * pushOut;
          this.position.y += normal.y * pushOut;
        }
      }

      // Keep within triangle if rounding errors accumulate
      clampInsideTriangle(this.position, this.radius);
    }

    draw() {
      ctx.save();
      ctx.beginPath();
      ctx.fillStyle = this.color;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 12;
      ctx.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Place balls roughly near triangle vertices, with varied velocities
  const balls = [
    new Ball(A.x, (A.y + B.y) / 2, 160, 130, '#ff3b3b'), // red
    new Ball(B.x + 30, B.y - 20, -140, -120, '#2bd84c'),  // green
    new Ball(C.x - 30, C.y - 40, -60, -180, '#2b6fff'),   // blue
    // four yellow balls
    new Ball(centerX, topY + triHeight * 0.45, 120, -100, '#ffd23f'),
    new Ball(centerX - halfSide * 0.25, bottomY - triHeight * 0.35, -80, 140, '#ffd23f'),
    new Ball(centerX + halfSide * 0.25, bottomY - triHeight * 0.5, 130, 90, '#ffd23f'),
    new Ball(centerX, topY + triHeight * 0.7, -150, -60, '#ffd23f'),
  ];

  // Animation loop
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;

    ctx.clearRect(0, 0, width, height);
    drawTriangle();

    for (const ball of balls) {
      ball.step(dt);
      ball.draw();
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();


