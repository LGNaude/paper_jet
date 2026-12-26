// The stage: draws whatever the Fold model returns, with the crease line and travel arrow on top.
{
  const DEPTH = 400; // millimetres drawn in front of and behind the point the camera looks at
  const WHITE = [0.98, 0.98, 0.96];
  const VERTEX = `attribute vec3 place, facing; uniform vec3 scale; varying vec3 normal;
    void main() {
      normal = facing;
      float away = scale.z - place.z, near = scale.z - ${DEPTH}., far = scale.z + ${DEPTH}.;
      gl_Position = vec4(place.xy * scale.xy, ((far + near) * away - 2. * far * near) / (far - near), away);
    }`;
  const FRAGMENT = `precision mediump float; varying vec3 normal; uniform vec3 front, back; uniform vec4 line;
    void main() {
      if (line.a > 0.) { gl_FragColor = line; return; }
      vec3 n = normalize(gl_FrontFacing ? normal : -normal);
      float light = .66 + .36 * max(0., dot(n, normalize(vec3(-.35, .6, .75))));
      gl_FragColor = vec4((gl_FrontFacing ? front : back) * light, 1.);
    }`;

  function program(gl) {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(p, shader);
    }
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    ['place', 'facing'].forEach((name, i) => {
      const at = gl.getAttribLocation(p, name);
      gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 24, i * 12);
    });
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.polygonOffset(1, 1); // lets crease lines sit on the paper without flickering
    return Object.fromEntries(['scale', 'front', 'back', 'line'].map(n => [n, gl.getUniformLocation(p, n)]));
  }

  function normalOf(P) {
    const n = [0, 0, 0];
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length];
      n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]);
    });
    return n;
  }

  // Returns draw(what the Fold model returned, camera). After drawing, draw.project(point) says where a point of the
  // paper is on the stage, in pixels. draw.close() gives back the browser's drawing context, as only a few can be open.
  globalThis.stage = function stage(element, { back, picture, no3d }) {
    element.innerHTML = '<canvas role="img"></canvas><svg aria-hidden="true"></svg><p role="alert"></p>';
    const [canvas, svg, alert] = element.children;
    const show3d = works => { canvas.hidden = !works; svg.style.display = works ? '' : 'none'; alert.textContent = works ? '' : no3d; };
    canvas.ariaLabel = picture;
    const gl = canvas.getContext('webgl', { antialias: true });
    if (!gl) {
      show3d(false);
      return () => {};
    }
    let uniforms = program(gl), latest;
    draw.close = () => gl.getExtension('WEBGL_lose_context')?.loseContext();
    // Tablets drop the drawing context when the page sits in the background for a while.
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); show3d(false); });
    canvas.addEventListener('webglcontextrestored', () => { uniforms = program(gl); show3d(true); if (latest) draw(...latest); });

    function draw(moment, camera) {
      latest = [moment, camera];
      const width = element.clientWidth || 1, height = element.clientHeight || 1, ratio = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round(width * ratio), h = Math.round(height * ratio);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }

      const distance = Math.max(1000, camera.fit * 1.6), zoom = distance * Math.min(width, height) / camera.fit;
      const yaw = camera.yaw * Math.PI / 180, pitch = camera.pitch * Math.PI / 180;
      const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
      const view = p => {
        const [x, y, z] = p.map((v, i) => v - camera.at[i]), across = x * cy - y * sy, along = x * sy + y * cy;
        return [across, along * cp + z * sp, z * cp - along * sp];
      };

      const paper = [], creases = [];
      for (const { at } of moment.faces) {
        const P = at.map(view), n = normalOf(P);
        for (let i = 1; i < P.length - 1; i++) for (const p of [P[0], P[i], P[i + 1]]) paper.push(...p, ...n);
      }
      for (const { at } of moment.creases) for (const p of at) creases.push(...view(p), 0, 0, 1);

      const send = (numbers, mode) => {
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(numbers), gl.DYNAMIC_DRAW);
        gl.drawArrays(mode, 0, numbers.length / 6);
      };
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(uniforms.scale, 2 * zoom / width, 2 * zoom / height, distance);
      gl.uniform3fv(uniforms.front, WHITE); gl.uniform3fv(uniforms.back, back);
      gl.uniform4f(uniforms.line, 0, 0, 0, 0);
      gl.enable(gl.POLYGON_OFFSET_FILL); send(paper, gl.TRIANGLES); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.uniform4f(uniforms.line, 0.1, 0.2, 0.3, 0.35); send(creases, gl.LINES);

      draw.project = p => {
        const [x, y, z] = view(p), k = zoom / (distance - z);
        return [width / 2 + x * k, height / 2 - y * k];
      };
      const points = P => P.map(p => draw.project(p).map(v => v.toFixed(1)).join()).join(' ');
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      // Each guide is drawn twice, the wider one underneath, so it shows on white paper, coloured paper and the dark stage.
      svg.innerHTML = '<defs><marker id="tip" viewBox="0 0 12 12" refX="6" refY="6" markerWidth="22" markerHeight="22" markerUnits="userSpaceOnUse" orient="auto"><path class="tip" d="M1 1L11 6L1 11z"/></marker></defs>'
        + moment.guides.map(({ crease, path }) =>
          (crease ? ['crease under', 'crease'].map(c => `<polyline class="${c}" points="${points(crease)}"/>`).join('') : '')
          + ['arrow under', 'arrow'].map(c => `<polyline class="${c}" points="${points(path)}"/>`).join('')
          + `<circle r="13" transform="translate(${points([path[0]])})"/>`).join('');
    }
    return draw;
  };
}
