/* MC皮肤工坊 - 自研 WebGL 3D 皮肤展示器（无外部依赖） */
(function () {
  "use strict";

  // ---------- 向量 / 矩阵工具 ----------
  const M4 = {
    mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
          o[c * 4 + r] =
            a[r] * b[c * 4] +
            a[4 + r] * b[c * 4 + 1] +
            a[8 + r] * b[c * 4 + 2] +
            a[12 + r] * b[c * 4 + 3];
        }
      }
      return o;
    },
    identity() {
      return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    },
    translate(x, y, z) {
      const m = M4.identity();
      m[12] = x; m[13] = y; m[14] = z;
      return m;
    },
    scale(x, y, z) {
      const m = M4.identity();
      m[0] = x; m[5] = y; m[10] = z;
      return m;
    },
    rotX(a) {
      const c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
    },
    rotY(a) {
      const c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
    },
    rotZ(a) {
      const c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    },
    perspective(fovy, aspect, near, far) {
      const f = 1 / Math.tan(fovy / 2);
      const nf = 1 / (near - far);
      return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0,
      ]);
    },
    lookAt(eye, target, up) {
      const zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
      let zl = Math.hypot(zx, zy, zz) || 1;
      const z = [zx / zl, zy / zl, zz / zl];
      let x = [
        up[1] * z[2] - up[2] * z[1],
        up[2] * z[0] - up[0] * z[2],
        up[0] * z[1] - up[1] * z[0],
      ];
      let xl = Math.hypot(x[0], x[1], x[2]) || 1;
      x = [x[0] / xl, x[1] / xl, x[2] / xl];
      const y = [
        z[1] * x[2] - z[2] * x[1],
        z[2] * x[0] - z[0] * x[2],
        z[0] * x[1] - z[1] * x[0],
      ];
      const out = new Float32Array(16);
      out[0] = x[0]; out[1] = y[0]; out[2] = z[0]; out[3] = 0;
      out[4] = x[1]; out[5] = y[1]; out[6] = z[1]; out[7] = 0;
      out[8] = x[2]; out[9] = y[2]; out[10] = z[2]; out[11] = 0;
      out[12] = -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]);
      out[13] = -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]);
      out[14] = -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]);
      out[15] = 1;
      return out;
    },
  };

  // ---------- 贴图 UV 区域（与后端保持一致） ----------
  const TILES = {
    head: {
      top: [8, 0, 8, 8], bottom: [16, 0, 8, 8], right: [0, 8, 8, 8],
      front: [8, 8, 8, 8], left: [16, 8, 8, 8], back: [24, 8, 8, 8],
    },
    body: {
      top: [20, 16, 8, 4], bottom: [28, 16, 8, 4], right: [16, 20, 4, 12],
      front: [20, 20, 8, 12], left: [28, 20, 4, 12], back: [32, 20, 8, 12],
    },
    rightArm: {
      top: [44, 16, 4, 4], bottom: [48, 16, 4, 4], right: [40, 20, 4, 12],
      front: [44, 20, 4, 12], left: [48, 20, 4, 12], back: [52, 20, 4, 12],
    },
    leftArm: {
      top: [36, 48, 4, 4], bottom: [40, 48, 4, 4], right: [32, 52, 4, 12],
      front: [36, 52, 4, 12], left: [40, 52, 4, 12], back: [44, 52, 4, 12],
    },
    rightLeg: {
      top: [4, 16, 4, 4], bottom: [8, 16, 4, 4], right: [0, 20, 4, 12],
      front: [4, 20, 4, 12], left: [8, 20, 4, 12], back: [12, 20, 4, 12],
    },
    leftLeg: {
      top: [20, 48, 4, 4], bottom: [24, 48, 4, 4], right: [16, 52, 4, 12],
      front: [20, 52, 4, 12], left: [24, 52, 4, 12], back: [28, 52, 4, 12],
    },
    hat: {
      top: [40, 0, 8, 8], bottom: [48, 0, 8, 8], right: [32, 8, 8, 8],
      front: [40, 8, 8, 8], left: [48, 8, 8, 8], back: [56, 8, 8, 8],
    },
    jacket: {
      top: [20, 32, 8, 4], bottom: [28, 32, 8, 4], right: [16, 36, 4, 12],
      front: [20, 36, 8, 12], left: [28, 36, 4, 12], back: [32, 36, 8, 12],
    },
    rightSleeve: {
      top: [44, 32, 4, 4], bottom: [48, 32, 4, 4], right: [40, 36, 4, 12],
      front: [44, 36, 4, 12], left: [48, 36, 4, 12], back: [52, 36, 4, 12],
    },
    leftSleeve: {
      top: [52, 48, 4, 4], bottom: [56, 48, 4, 4], right: [48, 52, 4, 12],
      front: [52, 52, 4, 12], left: [56, 52, 4, 12], back: [60, 52, 4, 12],
    },
    rightPants: {
      top: [4, 32, 4, 4], bottom: [8, 32, 4, 4], right: [0, 36, 4, 12],
      front: [4, 36, 4, 12], left: [8, 36, 4, 12], back: [12, 36, 4, 12],
    },
    leftPants: {
      top: [4, 48, 4, 4], bottom: [8, 48, 4, 4], right: [0, 52, 4, 12],
      front: [4, 52, 4, 12], left: [8, 52, 4, 12], back: [12, 52, 4, 12],
    },
  };

  // 细胳膊（Alex / Slim，3px 手臂）贴图区域：仅双臂及袖层不同
  const TILES_SLIM = Object.assign({}, TILES, {
    rightArm: {
      top: [44, 16, 3, 4], bottom: [47, 16, 3, 4], right: [40, 20, 4, 12],
      front: [44, 20, 3, 12], left: [47, 20, 4, 12], back: [51, 20, 3, 12],
    },
    leftArm: {
      top: [36, 48, 3, 4], bottom: [39, 48, 3, 4], right: [32, 52, 4, 12],
      front: [36, 52, 3, 12], left: [39, 52, 4, 12], back: [43, 52, 3, 12],
    },
    rightSleeve: {
      top: [44, 32, 3, 4], bottom: [47, 32, 3, 4], right: [40, 36, 4, 12],
      front: [44, 36, 3, 12], left: [47, 36, 4, 12], back: [51, 36, 3, 12],
    },
    leftSleeve: {
      top: [52, 48, 3, 4], bottom: [55, 48, 3, 4], right: [48, 52, 4, 12],
      front: [52, 52, 3, 12], left: [55, 52, 4, 12], back: [59, 52, 3, 12],
    },
  });

  // 身体部件：静止坐标（像素单位，y 向上，脚底 y=0）
  const PARTS = {
    head:     { box: [-4, 24, -4, 4, 32, 4], pivot: [0, 24, 0], tiles: "head",  inHead: true },
    body:     { box: [-4, 12, -2, 4, 24, 2], pivot: [0, 12, 0], tiles: "body",  inHead: true },
    rightArm: { box: [-8, 12, -2, -4, 24, 2], pivot: [-6, 24, 0], tiles: "rightArm", inHead: true },
    leftArm:  { box: [4, 12, -2, 8, 24, 2],  pivot: [6, 24, 0], tiles: "leftArm", inHead: true },
    rightLeg: { box: [-4, 0, -2, 0, 12, 2],  pivot: [-2, 12, 0], tiles: "rightLeg", inHead: false },
    leftLeg:  { box: [0, 0, -2, 4, 12, 2],   pivot: [2, 12, 0], tiles: "leftLeg", inHead: false },
  };
  const PARTS_SLIM = Object.assign({}, PARTS, {
    rightArm: { box: [-7, 12, -2, -4, 24, 2], pivot: [-5.5, 24, 0], tiles: "rightArm", inHead: true },
    leftArm:  { box: [4, 12, -2, 7, 24, 2],  pivot: [5.5, 24, 0], tiles: "leftArm", inHead: true },
  });

  function buildPartVertices(box, tiles, inflate) {
    const x0 = box[0] - inflate, y0 = box[1] - inflate, z0 = box[2] - inflate;
    const x1 = box[3] + inflate, y1 = box[4] + inflate, z1 = box[5] + inflate;
    const faces = [
      // name, normal, 4 corners (BL, BR, TR, TL) 从外侧观察
      ["front", [0, 0, 1],  [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]],
      ["back",  [0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]],
      ["right", [-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]],
      ["left",  [1, 0, 0],  [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]],
      ["top",   [0, 1, 0],  [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]],
      ["bottom",[0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]],
    ];
    const verts = [];
    const order = [0, 1, 2, 0, 2, 3];
    for (const [name, n, corners] of faces) {
      const t = tiles[name];
      if (!t) continue;
      const [ux, vy, uw, uh] = t;
      const u0 = ux / 64, u1 = (ux + uw) / 64;
      const v0 = vy / 64, v1 = (vy + uh) / 64;
      // 面片 UV 内缩极小幅，并在片元着色器里按面片矩形 clamp，
      // 避免边缘像素经最近邻采样落到相邻贴图区块产生虚线残影
      const e = 1e-4;
      const uvs = [[u0 + e, v1 - e], [u1 - e, v1 - e], [u1 - e, v0 + e], [u0 + e, v0 + e]];
      const rect = [u0 + e, v0 + e, u1 - e, v1 - e];
      for (const i of order) {
        const p = corners[i], uv = uvs[i];
        verts.push(p[0], p[1], p[2], n[0], n[1], n[2], uv[0], uv[1], rect[0], rect[1], rect[2], rect[3]);
      }
    }
    return new Float32Array(verts);
  }

  const VS_BODY = `
    attribute vec3 aPos;
    attribute vec3 aNormal;
    attribute vec2 aUV;
    attribute vec4 aUVRect;
    uniform mat4 uMVP;
    uniform mat4 uModel;
    varying vec2 vUV;
    varying vec2 vUvMin;
    varying vec2 vUvMax;
    varying vec3 vNormal;
    void main() {
      gl_Position = uMVP * vec4(aPos, 1.0);
      vNormal = mat3(uModel) * aNormal;
      vUV = aUV;
      vUvMin = aUVRect.xy;
      vUvMax = aUVRect.zw;
    }
  `;
  const FS_BODY = `
    precision mediump float;
    varying vec2 vUV;
    varying vec2 vUvMin;
    varying vec2 vUvMax;
    varying vec3 vNormal;
    uniform sampler2D uTex;
    uniform vec3 uLightDir;
    uniform float uAlphaCut;
    void main() {
      vec4 c = texture2D(uTex, clamp(vUV, vUvMin, vUvMax));
      if (c.a < uAlphaCut) discard;
      vec3 n = normalize(vNormal);
      float nl = max(dot(n, normalize(uLightDir)), 0.0);
      float light = 0.74 + 0.28 * nl;
      gl_FragColor = vec4(c.rgb * light, c.a);
    }
  `;
  const VS_SHADOW = `
    attribute vec2 aXY;
    uniform mat4 uMVP;
    varying vec2 vP;
    void main() {
      vP = aXY;
      gl_Position = uMVP * vec4(aXY.x, 0.02, aXY.y, 1.0);
    }
  `;
  const FS_SHADOW = `
    precision mediump float;
    varying vec2 vP;
    uniform float uStrength;
    void main() {
      float d = length(vP);
      float a = smoothstep(1.0, 0.15, d) * uStrength;
      gl_FragColor = vec4(0.16, 0.25, 0.18, a);
    }
  `;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error("shader compile failed: " + log);
    }
    return sh;
  }
  function makeProgram(gl, vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error("program link failed: " + gl.getProgramInfoLog(p));
    }
    return p;
  }

  // ---------- 动作定义 ----------
  function zeroPose() {
    return {
      rootX: 0, rootY: 0, rootZ: 0, rootYaw: 0,
      hipLean: 0, bodyRz: 0, bodyRy: 0,
      headRx: 0, headRy: 0, headRz: 0,
      rArmRx: 0, rArmRy: 0, rArmRz: -0.06,
      lArmRx: 0, lArmRy: 0, lArmRz: 0.06,
      rLegRx: 0, rLegRy: 0, rLegRz: 0,
      lLegRx: 0, lLegRy: 0, lLegRz: 0,
    };
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function normalizePose(src) {
    const p = zeroPose();
    if (src && typeof src === "object") {
      for (const k of Object.keys(p)) {
        if (src[k] !== undefined && isFinite(Number(src[k]))) p[k] = Number(src[k]);
      }
      if (src.bodyRx !== undefined && src.hipLean === undefined && isFinite(Number(src.bodyRx))) {
        p.hipLean = Number(src.bodyRx);
      }
    }
    return p;
  }

  // 海报用静态姿势库：帅酷 / 可爱 / 自然 / 坐姿 / 动感
  const POSE_LIBRARY = [
    // ----- 自然 -----
    { id: "p_stand", name: "自然站立", cat: "自然", pose: {
      rootY: 0.1, hipLean: 0.03, bodyRz: 0.02, headRy: -0.08, headRx: 0.01,
      rArmRx: 0.04, rArmRz: -0.1, lArmRx: -0.04, lArmRz: 0.1,
      rLegRz: -0.03, lLegRz: 0.03,
    } },
    { id: "p_walk", name: "轻快行走", cat: "自然", pose: {
      rootY: 0.15, hipLean: 0.05, bodyRy: -0.05, headRy: 0.06,
      rLegRx: -0.45, rLegRz: -0.03, lLegRx: 0.42, lLegRz: 0.03,
      rArmRx: 0.35, rArmRz: -0.08, lArmRx: -0.35, lArmRz: 0.08,
    } },
    { id: "p_glance", name: "侧身回眸", cat: "自然", pose: {
      rootYaw: 0.32, hipLean: 0.02, bodyRy: -0.14, bodyRz: 0.04,
      headRy: 0.52, headRx: -0.02,
      rArmRz: -0.08, lArmRz: 0.12, lArmRx: -0.08,
      rLegRx: -0.08, lLegRx: 0.06,
    } },
    { id: "p_stretch", name: "伸个懒腰", cat: "自然", pose: {
      rootY: 0.35, hipLean: -0.12, bodyRz: -0.03, headRx: -0.18, headRy: 0.05,
      rArmRz: -2.55, lArmRz: 2.55, rArmRx: 0.1, lArmRx: 0.1,
      rLegRz: -0.04, lLegRz: 0.04,
    } },

    // ----- 帅酷 -----
    { id: "p_cool_hip", name: "帅气叉腰", cat: "帅酷", pose: {
      rootY: 0.1, hipLean: -0.03, bodyRy: 0.18, bodyRz: 0.05,
      headRy: -0.22, headRx: -0.02,
      rArmRx: 0.18, rArmRz: 0.62, rArmRy: 0.15,
      lArmRx: 0.08, lArmRz: 0.16,
      rLegRz: -0.10, lLegRz: 0.14, rLegRx: -0.05, lLegRx: 0.05,
    } },
    { id: "p_cross_arms", name: "高冷抱臂", cat: "帅酷", pose: {
      rootY: 0.15, hipLean: 0.02, bodyRz: 0.02,
      headRx: 0.05, headRy: 0.12,
      rArmRx: -1.0, rArmRz: 0.95, rArmRy: -0.35,
      lArmRx: -1.0, lArmRz: -0.95, lArmRy: 0.35,
      rLegRz: -0.1, lLegRz: 0.1,
    } },
    { id: "p_battle", name: "战斗姿态", cat: "帅酷", pose: {
      rootY: 0.2, hipLean: 0.14, bodyRy: 0.25, headRy: -0.18,
      rArmRx: -1.25, rArmRz: 0.1, lArmRx: -0.65, lArmRz: -0.55, lArmRy: -0.2,
      rLegRx: -0.35, rLegRz: -0.12, lLegRx: 0.35, lLegRz: 0.14,
    } },
    { id: "p_cast", name: "魔法释放", cat: "帅酷", pose: {
      rootY: 0.8, hipLean: -0.04, bodyRz: 0.03, headRx: -0.08,
      rArmRx: -1.15, rArmRz: -0.45, lArmRx: -1.05, lArmRz: 0.6,
      rLegRx: -0.22, rLegRz: -0.1, lLegRx: 0.18, lLegRz: 0.12,
    } },
    { id: "p_point", name: "指向远方", cat: "帅酷", pose: {
      rootY: 0.1, hipLean: 0.02, bodyRy: -0.2, headRy: 0.1, headRx: -0.03,
      rArmRx: -1.48, rArmRz: -0.08, lArmRx: 0.1, lArmRz: 0.2,
      rLegRx: -0.15, lLegRx: 0.12, lLegRz: 0.08,
    } },
    { id: "p_salute", name: "帅气敬礼", cat: "帅酷", pose: {
      rootY: 0.15, hipLean: -0.04, bodyRy: -0.12, bodyRz: -0.03, headRy: -0.08, headRx: -0.02,
      rArmRz: -2.42, rArmRx: -0.28, lArmRx: 0.38, lArmRz: 0.06, rLegRz: -0.04, lLegRz: 0.06,
    } },

    // ----- 可爱 -----
    { id: "p_wave", name: "元气挥手", cat: "可爱", pose: {
      rootY: 0.25, hipLean: 0.02, bodyRz: 0.04, headRy: 0.16, headRx: -0.02,
      rArmRz: -2.55, rArmRx: -0.12, rArmRy: 0.12,
      lArmRz: 0.12, lArmRx: 0.05, lLegRx: -0.06, lLegRz: 0.03,
    } },
    { id: "p_cheer", name: "开心欢呼", cat: "可爱", pose: {
      rootY: 1.4, hipLean: 0.03, bodyRz: 0.03, headRx: -0.1,
      rArmRz: -2.35, lArmRz: 2.35, rArmRx: -0.12, lArmRx: -0.12,
      rLegRx: -0.3, lLegRx: 0.15, rLegRz: -0.1, lLegRz: 0.1,
    } },
    { id: "p_heart", name: "害羞比心", cat: "可爱", pose: {
      rootY: 0.1, hipLean: 0.04, bodyRz: -0.03, headRz: 0.08, headRy: -0.08, headRx: 0.03,
      rArmRx: -1.05, rArmRz: 0.72, rArmRy: 0.15,
      lArmRx: -1.05, lArmRz: -0.72, lArmRy: -0.15,
      rLegRx: 0.06, lLegRx: -0.06, rLegRz: -0.04, lLegRz: 0.04,
    } },
    { id: "p_shy", name: "腼腆低头", cat: "可爱", pose: {
      rootYaw: -0.12, rootY: 0.1, hipLean: 0.08, bodyRz: -0.06,
      headRx: 0.16, headRy: -0.16,
      rArmRx: 0.55, rArmRz: -0.1, lArmRx: 0.55, lArmRz: 0.1,
      rLegRx: 0.08, lLegRx: -0.08, rLegRz: -0.04, lLegRz: 0.04,
    } },

    // ----- 坐姿 -----
    { id: "p_sit", name: "随性坐姿", cat: "坐姿", pose: {
      rootY: -9.3, hipLean: 0.12, bodyRz: 0.03, headRy: -0.1, headRx: 0.02,
      rLegRx: -1.38, lLegRx: -1.38, rLegRz: -0.16, lLegRz: 0.16, rLegRy: 0.15, lLegRy: -0.15,
      rArmRx: -0.55, lArmRx: -0.55, rArmRz: 0.2, lArmRz: -0.2,
    } },
    { id: "p_sit_deep", name: "深沉坐姿", cat: "坐姿", pose: {
      rootY: -9.4, hipLean: 0.38, headRx: 0.12, headRy: 0.15,
      rLegRx: -1.3, lLegRx: -1.3, rLegRz: -0.12, lLegRz: 0.12,
      rArmRx: -0.95, lArmRx: -0.95, rArmRz: 0.25, lArmRz: -0.25,
    } },
    { id: "p_sit_knee", name: "抱膝坐", cat: "坐姿", pose: {
      rootY: -9.3, hipLean: 0.5, headRx: 0.15, bodyRz: 0.02,
      rLegRx: -1.95, lLegRx: -1.95, rLegRz: -0.1, lLegRz: 0.1,
      rArmRx: -1.25, lArmRx: -1.25, rArmRz: 0.35, lArmRz: -0.35,
    } },
    { id: "p_sit_cross", name: "盘腿坐", cat: "坐姿", pose: {
      rootY: -8.9, hipLean: 0.06, headRy: 0.08,
      rLegRx: -1.5, lLegRx: -1.5, rLegRz: 0.55, lLegRz: -0.55, rLegRy: 0.35, lLegRy: -0.35,
      rArmRx: -0.45, lArmRx: -0.45, rArmRz: 0.3, lArmRz: -0.3,
    } },
    { id: "p_sit_side", name: "侧坐倚靠", cat: "坐姿", pose: {
      rootY: -8.8, hipLean: 0.08, bodyRz: 0.15, headRy: -0.3,
      rLegRx: -1.15, lLegRx: -1.35, rLegRz: 0.45, lLegRz: 0.25, rLegRy: 0.2, lLegRy: 0.15,
      rArmRx: -0.65, rArmRz: 0.35, lArmRx: 0.55, lArmRz: 0.35,
    } },

    // ----- 动感 -----
    { id: "p_run", name: "迎风奔跑", cat: "动感", pose: {
      rootY: 0.9, hipLean: 0.18, bodyRy: 0.1, bodyRz: 0.04, headRx: -0.1,
      rLegRx: -0.85, lLegRx: 0.75, rLegRz: -0.06, lLegRz: 0.06,
      rArmRx: 0.7, lArmRx: -0.72, rArmRz: -0.14, lArmRz: 0.14,
    } },
    { id: "p_jump", name: "跃起", cat: "动感", pose: {
      rootY: 4.2, hipLean: 0.03, bodyRz: 0.05, headRx: -0.08,
      rArmRz: -2.0, lArmRz: 2.0, rArmRx: -0.25, lArmRx: -0.25,
      rLegRx: -0.55, lLegRx: -0.35, rLegRz: -0.22, lLegRz: 0.22,
    } },
    { id: "p_crouch", name: "潜行蹲伏", cat: "动感", pose: {
      rootY: -0.2, hipLean: 0.55, headRx: -0.3,
      rArmRx: -0.44, lArmRx: -0.44, rArmRz: -0.1, lArmRz: 0.1,
      rLegRx: -0.1, lLegRx: 0.1, rLegRz: 0.04, lLegRz: -0.04,
    } },

    // ===== 新增风格动作：帅酷进阶 =====
    { id: "p_pocket", name: "休闲酷站", cat: "帅酷", pose: {
      rootY: 0.1, hipLean: 0.02, bodyRy: 0.12, bodyRz: 0.04, headRy: -0.18, headRx: -0.02, headRz: 0.04,
      rArmRx: -0.16, rArmRz: 0.06, rArmRy: 0.1,
      lArmRx: 0.05, lArmRz: 0.26, lArmRy: -0.08,
      rLegRx: -0.08, rLegRz: -0.12, lLegRx: 0.06, lLegRz: 0.1,
    } },
    { id: "p_lean", name: "歪身酷站", cat: "帅酷", pose: {
      rootY: 0.12, hipLean: -0.04, bodyRz: 0.14, bodyRy: -0.08, headRz: -0.16, headRy: 0.16, headRx: -0.03,
      rArmRx: 0.1, rArmRz: -0.16, lArmRx: -0.08, lArmRz: 0.2,
      rLegRx: -0.18, rLegRz: 0.16, rLegRy: 0.12, lLegRx: 0.08, lLegRz: 0.08,
    } },
    { id: "p_sword_ready", name: "拔刀起手", cat: "帅酷", pose: {
      rootY: 0.25, hipLean: 0.16, bodyRy: 0.35, bodyRz: 0.05, headRy: -0.3, headRx: 0.02,
      rArmRx: -0.95, rArmRz: 0.38, rArmRy: 0.3,
      lArmRx: -0.55, lArmRz: -0.5, lArmRy: -0.35,
      rLegRx: -0.42, rLegRz: -0.16, lLegRx: 0.35, lLegRz: 0.14,
    } },
    { id: "p_lookback", name: "背影回眸", cat: "帅酷", pose: {
      rootYaw: 2.55, rootY: 0.12, hipLean: 0.02, bodyRy: -0.24, bodyRz: 0.04,
      headRy: -1.38, headRx: 0.02, headRz: 0.04,
      rArmRx: 0.06, rArmRz: -0.1, lArmRx: -0.05, lArmRz: 0.14,
      rLegRx: -0.06, lLegRx: 0.08, rLegRz: -0.04, lLegRz: 0.05,
    } },

    // ===== 新增风格动作：可爱进阶 =====
    { id: "p_peace", name: "歪头比耶", cat: "可爱", pose: {
      rootY: 0.2, hipLean: 0.02, bodyRz: 0.08, bodyRy: 0.06, headRz: -0.18, headRy: 0.14, headRx: -0.02,
      rArmRx: -0.2, rArmRz: -2.45, rArmRy: 0.32,
      lArmRx: -0.26, lArmRz: -0.22, lArmRy: -0.08,
      rLegRx: -0.1, rLegRz: -0.04, lLegRx: 0.28, lLegRz: 0.12,
    } },
    { id: "p_cat_paw", name: "猫爪招手", cat: "可爱", pose: {
      rootY: 0.15, hipLean: 0.02, bodyRz: 0.08, bodyRy: 0.06,
      headRz: -0.13, headRy: 0.1, headRx: 0.02,
      rArmRx: -0.65, rArmRz: -2.55, rArmRy: 0.25,
      lArmRx: -0.28, lArmRz: -0.22, lArmRy: -0.08,
      rLegRx: -0.08, rLegRz: -0.05, lLegRx: 0.16, lLegRz: 0.1,
    } },
    { id: "p_twirl", name: "转圈裙摆", cat: "可爱", pose: {
      rootY: 0.9, rootYaw: 0.72, hipLean: -0.04, bodyRz: 0.16, bodyRy: -0.22,
      headRz: -0.14, headRy: 0.18, headRx: -0.04,
      rArmRx: -0.3, rArmRz: -2.58, rArmRy: 0.22,
      lArmRx: -0.2, lArmRz: 1.0, lArmRy: -0.18,
      rLegRx: -0.26, rLegRz: 0.24, lLegRx: 0.2, lLegRz: -0.08,
    } },
    { id: "p_sleepy", name: "困困打盹", cat: "可爱", pose: {
      rootY: 0.08, hipLean: 0.06, bodyRz: 0.06, bodyRy: 0.04,
      headRz: 0.18, headRy: 0.12, headRx: 0.14,
      rArmRx: 0.12, rArmRz: 0.15, lArmRx: 0.08, lArmRz: -0.12,
      rLegRx: 0.05, lLegRx: -0.05, rLegRz: -0.03, lLegRz: 0.03,
    } },

    // ===== 新增风格动作：动感进阶 =====
    { id: "p_dash", name: "疾风冲刺", cat: "动感", pose: {
      rootY: 0.85, hipLean: 0.35, bodyRy: -0.25, bodyRz: 0.04, headRx: -0.18, headRy: 0.12,
      rArmRx: 0.95, rArmRz: -0.12, lArmRx: -1.15, lArmRz: 0.18, lArmRy: -0.15,
      rLegRx: 0.65, rLegRz: -0.05, lLegRx: -0.85, lLegRz: 0.05,
    } },
    { id: "p_kick", name: "凌空侧踢", cat: "动感", pose: {
      rootY: 1.6, hipLean: -0.12, bodyRz: -0.28, bodyRy: -0.3,
      headRz: 0.12, headRy: 0.25, headRx: -0.05,
      rLegRx: -1.35, rLegRz: -0.55, rLegRy: -0.15,
      lLegRx: 0.15, lLegRz: 0.08,
      rArmRx: -0.6, rArmRz: 0.5, rArmRy: 0.2,
      lArmRx: -0.8, lArmRz: 1.15, lArmRy: -0.2,
    } },
    { id: "p_punch", name: "冲拳出击", cat: "动感", pose: {
      rootY: 0.28, hipLean: 0.18, bodyRy: -0.42, bodyRz: 0.04, headRy: 0.3, headRx: 0.01,
      rArmRx: -1.55, rArmRz: 0.15, rArmRy: 0.1,
      lArmRx: 0.45, lArmRz: -0.35, lArmRy: -0.1,
      rLegRx: 0.35, rLegRz: -0.08, lLegRx: -0.4, lLegRz: 0.1,
    } },
    { id: "p_dodge", name: "闪身侧步", cat: "动感", pose: {
      rootY: 0.35, rootX: 0.8, hipLean: 0.1, bodyRz: 0.24, bodyRy: 0.2,
      headRz: -0.15, headRy: -0.2,
      rArmRx: -0.55, rArmRz: -0.55, lArmRx: -0.4, lArmRz: 0.35,
      rLegRx: -0.25, rLegRz: -0.3, lLegRx: 0.25, lLegRz: 0.3,
    } },

    // ===== 新增风格动作：坐姿进阶 =====
    { id: "p_sit_wave", name: "坐姿招手", cat: "坐姿", pose: {
      rootY: -9.3, hipLean: 0.1, bodyRz: -0.05, bodyRy: 0.08,
      headRy: 0.1, headRx: 0.02, headRz: -0.06,
      rLegRx: -1.35, lLegRx: -1.32, rLegRz: -0.14, lLegRz: 0.14, rLegRy: 0.12, lLegRy: -0.12,
      rArmRx: -0.2, rArmRz: -2.35, rArmRy: 0.15,
      lArmRx: -0.55, lArmRz: -0.2,
    } },
    { id: "p_lounge", name: "后仰悠闲坐", cat: "坐姿", pose: {
      rootY: -9.35, hipLean: -0.22, bodyRz: 0.05, headRy: -0.1, headRx: -0.04,
      rLegRx: -1.28, lLegRx: -1.45, rLegRz: -0.2, lLegRz: 0.12, rLegRy: 0.2, lLegRy: -0.1,
      rArmRx: 0.55, rArmRz: -0.35, lArmRx: 0.55, lArmRz: 0.35,
    } },
    { id: "p_sit_legs", name: "翘腿坐姿", cat: "坐姿", pose: {
      rootY: -9.3, hipLean: 0.08, bodyRz: 0.04, headRy: 0.1, headRx: 0.02,
      rLegRx: -1.5, rLegRz: 0.32, rLegRy: 0.3,
      lLegRx: -1.25, lLegRz: -0.12, lLegRy: 0.1,
      rArmRx: -0.5, rArmRz: 0.35, lArmRx: -0.45, lArmRz: -0.5,
    } },

    // ===== 新增风格动作：国风 =====
    { id: "p_salute", name: "抱拳行礼", cat: "国风", pose: {
      rootY: 0.1, hipLean: 0.1, bodyRz: 0.03, headRx: 0.06, headRy: 0.06, headRz: 0.03,
      rArmRx: -1.18, rArmRz: 0.82, rArmRy: -0.38,
      lArmRx: -1.18, lArmRz: -0.82, lArmRy: 0.38,
      rLegRz: -0.08, lLegRz: 0.12, rLegRx: -0.06, lLegRx: 0.08,
    } },
    { id: "p_sleeve", name: "轻扬水袖", cat: "国风", pose: {
      rootY: 0.35, rootYaw: 0.2, hipLean: -0.06, bodyRz: 0.12, bodyRy: 0.22,
      headRz: -0.12, headRy: -0.2, headRx: -0.04,
      rArmRx: -0.35, rArmRz: -2.55, rArmRy: 0.35,
      lArmRx: -0.25, lArmRz: 0.95, lArmRy: -0.25,
      rLegRx: -0.2, rLegRz: -0.12, lLegRx: 0.15, lLegRz: 0.18,
    } },
    { id: "p_fingers", name: "剑指云间", cat: "国风", pose: {
      rootY: 0.2, hipLean: -0.02, bodyRy: 0.28, bodyRz: 0.04, headRy: -0.25, headRx: -0.08,
      rArmRx: -1.68, rArmRz: -0.12, rArmRy: 0.12,
      lArmRx: 0.55, lArmRz: 0.35, lArmRy: 0.2,
      rLegRx: -0.18, rLegRz: -0.12, lLegRx: 0.14, lLegRz: 0.12,
    } },
    { id: "p_floating", name: "御风而立", cat: "国风", pose: {
      rootY: 1.1, rootYaw: -0.18, hipLean: -0.04, bodyRz: 0.05, headRx: -0.1, headRy: 0.12,
      rArmRx: 0.08, rArmRz: -0.65, rArmRy: 0.15,
      lArmRx: 0.05, lArmRz: 0.68, lArmRy: -0.15,
      rLegRx: -0.08, rLegRz: -0.16, lLegRx: 0.16, lLegRz: 0.2,
    } },

    // ===== 新增风格动作：魔法 =====
    { id: "p_chant", name: "星辉咏唱", cat: "魔法", pose: {
      rootY: 0.75, hipLean: -0.08, bodyRz: 0.03, headRx: -0.16, headRy: 0.05,
      rArmRx: -0.25, rArmRz: -2.25, rArmRy: 0.15,
      lArmRx: -0.2, lArmRz: 2.3, lArmRy: -0.15,
      rLegRx: -0.1, rLegRz: -0.15, lLegRx: 0.12, lLegRz: 0.16,
    } },
    { id: "p_summon", name: "召唤法阵", cat: "魔法", pose: {
      rootY: 0.3, hipLean: 0.12, bodyRz: -0.04, bodyRy: 0.18, headRx: -0.1, headRy: -0.12,
      rArmRx: -1.55, rArmRz: 0.2, rArmRy: 0.1,
      lArmRx: -0.92, lArmRz: -0.3, lArmRy: -0.12,
      rLegRx: -0.28, rLegRz: -0.2, lLegRx: 0.24, lLegRz: 0.2,
    } },
    { id: "p_staff", name: "高举法杖", cat: "魔法", pose: {
      rootY: 0.4, hipLean: -0.06, bodyRz: 0.06, bodyRy: 0.15, headRx: -0.14, headRy: -0.08,
      rArmRx: -0.1, rArmRz: -2.78, rArmRy: 0.1,
      lArmRx: -1.05, lArmRz: -0.25, lArmRy: -0.2,
      rLegRx: -0.12, rLegRz: -0.14, lLegRx: 0.15, lLegRz: 0.15,
    } },
    { id: "p_shadow", name: "暗影施术", cat: "魔法", pose: {
      rootY: 0.15, hipLean: 0.2, bodyRy: -0.3, bodyRz: 0.04, headRy: 0.25, headRx: 0.02,
      rArmRx: -1.1, rArmRz: 0.55, rArmRy: 0.25,
      lArmRx: -0.35, lArmRz: 0.6, lArmRy: -0.1,
      rLegRx: -0.3, rLegRz: -0.14, lLegRx: 0.22, lLegRz: 0.12,
    } },

    // ===== 新增风格动作：舞蹈 =====
    { id: "p_hiphop", name: "街舞律动", cat: "舞蹈", pose: {
      rootY: 0.35, hipLean: 0.08, bodyRz: -0.12, bodyRy: 0.25,
      headRz: 0.14, headRy: -0.2, headRx: 0.02,
      rArmRx: -0.75, rArmRz: 0.75, rArmRy: 0.2,
      lArmRx: -0.45, lArmRz: 1.4, lArmRy: -0.25,
      rLegRx: -0.25, rLegRz: -0.18, lLegRx: 0.18, lLegRz: 0.12,
    } },
    { id: "p_ballet", name: "芭蕾展臂", cat: "舞蹈", pose: {
      rootY: 0.9, hipLean: -0.06, bodyRz: 0.1, bodyRy: 0.16,
      headRx: -0.12, headRy: 0.14, headRz: -0.08,
      rArmRx: -0.32, rArmRz: -2.62, rArmRy: 0.22,
      lArmRx: -0.22, lArmRz: 1.18, lArmRy: -0.18,
      rLegRx: 0.3, rLegRz: -0.1, lLegRx: -0.28, lLegRz: 0.12,
    } },
    { id: "p_idol", name: "偶像定格", cat: "舞蹈", pose: {
      rootY: 0.2, hipLean: -0.02, bodyRz: 0.14, bodyRy: 0.12,
      headRz: -0.12, headRy: -0.16, headRx: 0.01,
      rArmRx: -1.35, rArmRz: 0.35, rArmRy: -0.22,
      lArmRx: -0.3, lArmRz: -0.62, lArmRy: -0.1,
      rLegRx: -0.1, rLegRz: 0.14, lLegRx: 0.08, lLegRz: 0.12,
    } },
    { id: "p_waltz", name: "华尔兹舞步", cat: "舞蹈", pose: {
      rootY: 0.3, rootYaw: 0.4, hipLean: -0.03, bodyRz: -0.06, bodyRy: 0.25,
      headRy: -0.22, headRx: -0.03,
      rArmRx: -0.55, rArmRz: 0.85, rArmRy: 0.2,
      lArmRx: -0.35, lArmRz: 1.75, lArmRy: -0.2,
      rLegRx: -0.3, rLegRz: -0.12, lLegRx: 0.28, lLegRz: 0.12,
    } },
  ];
  const POSE_MAP = {};
  for (const def of POSE_LIBRARY) {
    def._pose = normalizePose(def.pose);
    POSE_MAP[def.id] = def;
  }
  window.MC_POSE_LIBRARY = POSE_LIBRARY.map((def) => ({
    id: def.id, name: def.name, cat: def.cat, pose: Object.assign({}, def._pose),
  }));

  function targetPose(name, t, customMap) {
    if (POSE_MAP[name]) return Object.assign({}, POSE_MAP[name]._pose);
    if (customMap && customMap[name]) return Object.assign({}, customMap[name]);
    const p = zeroPose();
    if (name === "walk") {
      // 行走：对侧手脚摆动 + 躯干反向扭转 + 重心起伏 + 头部平衡与轻微侧摆
      const ph = t * 5.8;
      const s = Math.sin(ph), c = Math.cos(ph), s2 = Math.sin(ph * 2);
      p.rLegRx = -s * 0.55 + 0.03;
      p.lLegRx = s * 0.55 + 0.03;
      p.rLegRz = -0.035 - Math.max(0, c) * 0.02;
      p.lLegRz = 0.035 + Math.max(0, -c) * 0.02;
      p.rArmRx = s * 0.48 - 0.02;
      p.lArmRx = -s * 0.48 - 0.02;
      p.rArmRz = -0.10 - Math.abs(s) * 0.02;
      p.lArmRz = 0.10 + Math.abs(s) * 0.02;
      p.rArmRy = s * 0.05;
      p.lArmRy = -s * 0.05;
      p.hipLean = 0.055;
      p.bodyRy = s * 0.075;
      p.bodyRz = c * 0.028;
      p.headRy = -s * 0.045 + Math.sin(ph * 0.5) * 0.035;
      p.headRx = 0.015 + s2 * 0.012;
      p.headRz = -c * 0.02;
      p.rootY = Math.abs(c) * 0.42 - 0.12;
      p.rootX = s * 0.05;
    } else if (name === "run") {
      // 奔跑：身体前倾、手臂前倾泵动、躯干扭转、腾空起伏与头部稳定
      const ph = t * 9.2;
      const s = Math.sin(ph), c = Math.cos(ph), s2 = Math.sin(ph * 2);
      p.rLegRx = -s * 0.9 - 0.05;
      p.lLegRx = s * 0.9 - 0.05;
      p.rLegRz = -0.05;
      p.lLegRz = 0.05;
      p.rArmRx = -0.3 + s * 0.92;
      p.lArmRx = -0.3 - s * 0.92;
      p.rArmRz = -0.16 - Math.max(0, s) * 0.06;
      p.lArmRz = 0.16 + Math.max(0, -s) * 0.06;
      p.rArmRy = s * 0.08;
      p.lArmRy = -s * 0.08;
      p.hipLean = 0.2;
      p.bodyRy = s * 0.11;
      p.bodyRz = c * 0.035;
      p.headRx = -0.1 + s2 * 0.022;
      p.headRy = -s * 0.06;
      p.rootY = Math.abs(Math.sin(ph)) * 0.8 + 0.25;
      p.rootX = c * 0.04;
    } else if (name === "wave") {
      // 挥手：大臂小幅摆动 + 小臂方向来回挥动 + 身体重心与头部响应
      const w = t * 7.2;
      p.rArmRz = -(1.95 + Math.sin(w) * 0.28 + Math.sin(w * 2) * 0.035);
      p.rArmRx = -0.24 + Math.cos(w) * 0.09;
      p.rArmRy = 0.18 + Math.sin(w) * 0.22;
      p.lArmRz = 0.10 + Math.sin(t * 1.7) * 0.015;
      p.lArmRx = -0.04 + Math.sin(t * 1.7 + 0.4) * 0.02;
      p.lArmRy = -Math.sin(t * 1.7) * 0.02;
      p.hipLean = 0.03 * Math.sin(t * 1.5);
      p.bodyRz = Math.sin(t * 1.8) * 0.035;
      p.bodyRy = Math.sin(t * 1.8 + 0.5) * 0.06;
      p.headRy = Math.sin(t * 1.2) * 0.12;
      p.headRx = 0.025 + Math.sin(t * 2.4) * 0.018;
      p.headRz = Math.sin(t * 1.8) * 0.035;
      p.rootY = Math.sin(t * 3.0) * 0.16;
      p.rLegRx = -0.03 * Math.sin(t * 1.8);
      p.lLegRx = 0.03 * Math.sin(t * 1.8);
      p.rLegRz = -0.04;
      p.lLegRz = 0.05;
    } else if (name === "sneak") {
      // 潜行：压低重心左右窥探，交替轻步与双臂警戒摆动
      const ph = t * 4.0;
      const s = Math.sin(ph), c = Math.cos(ph);
      p.hipLean = 0.55 + s * 0.05;
      p.bodyRz = s * 0.03;
      p.bodyRy = s * 0.06;
      p.headRx = -0.32 + s * 0.03;
      p.headRy = Math.sin(ph * 0.5) * 0.24;
      p.headRz = -s * 0.03;
      p.rArmRx = -0.46 + s * 0.28;
      p.lArmRx = -0.46 - s * 0.28;
      p.rArmRz = -0.12;
      p.lArmRz = 0.12;
      p.rArmRy = s * 0.08;
      p.lArmRy = -s * 0.08;
      p.rLegRx = -s * 0.38;
      p.lLegRx = s * 0.38;
      p.rLegRz = 0.02;
      p.lLegRz = -0.02;
      p.rootY = Math.abs(c) * 0.1;
    } else if (name === "dance") {
      // 舞步：左右重心律动 + 双臂交替上扬 + 扭胯与头部跟随
      const ph = t * 6.0;
      const s = Math.sin(ph), c = Math.cos(ph);
      p.rootY = 0.15 + Math.abs(s) * 0.28;
      p.rootX = s * 0.35;
      p.hipLean = 0.05 + Math.sin(ph * 2) * 0.03;
      p.bodyRz = -s * 0.16;
      p.bodyRy = Math.sin(ph * 0.5) * 0.2;
      p.headRz = s * 0.1;
      p.headRy = -Math.sin(ph * 0.5) * 0.14;
      p.headRx = Math.sin(ph * 2) * 0.04;
      p.rArmRz = -1.3 - s * 0.75;
      p.rArmRx = -0.35 + c * 0.25;
      p.rArmRy = s * 0.3;
      p.lArmRz = 1.3 - s * 0.75;
      p.lArmRx = -0.3 - c * 0.2;
      p.lArmRy = -s * 0.3;
      p.rLegRx = s * 0.22;
      p.lLegRx = -s * 0.22;
      p.rLegRz = -0.08 + s * 0.04;
      p.lLegRz = 0.08 + s * 0.04;
    } else if (name === "cheer") {
      // 欢呼：连续小跳 + 双臂高举交替摆动 + 收腿与落地缓冲
      const ph = t * 6.4;
      const s = Math.sin(ph), air = Math.max(0, s);
      p.rootY = 0.15 + air * 2.1;
      p.hipLean = 0.02;
      p.bodyRz = Math.sin(ph * 0.5) * 0.07;
      p.bodyRy = Math.sin(ph * 0.5) * 0.1;
      p.headRx = -0.1 + s * 0.03;
      p.headRy = Math.sin(ph * 0.5) * 0.12;
      p.headRz = Math.sin(ph * 0.5) * 0.07;
      p.rArmRz = -2.32 - s * 0.24;
      p.lArmRz = 2.32 - s * 0.24;
      p.rArmRx = -0.16 + Math.cos(ph) * 0.1;
      p.lArmRx = -0.16 - Math.cos(ph) * 0.1;
      p.rArmRy = 0.12 + s * 0.1;
      p.lArmRy = -0.12 - s * 0.1;
      p.rLegRx = -0.38 * air + s * 0.07;
      p.lLegRx = -0.26 * air - s * 0.07;
      p.rLegRz = -0.12 - air * 0.1;
      p.lLegRz = 0.12 + air * 0.1;
    } else if (name === "cast") {
      // 施法：悬浮微动 + 双手推掌引导魔力 + 躯干与头部缓慢侧转
      const ph = t * 3.2;
      const s = Math.sin(ph), c = Math.cos(ph);
      p.rootY = 0.55 + Math.sin(ph * 2) * 0.15;
      p.hipLean = -0.08 + s * 0.03;
      p.bodyRy = s * 0.14;
      p.bodyRz = c * 0.035;
      p.headRx = -0.12 + Math.sin(ph * 2) * 0.03;
      p.headRy = s * 0.1 + Math.sin(ph * 0.5) * 0.08;
      p.headRz = -c * 0.04;
      p.rArmRx = -1.78 + s * 0.16;
      p.rArmRz = 0.12 + Math.sin(ph * 2) * 0.12;
      p.rArmRy = 0.1 + c * 0.18;
      p.lArmRx = -0.98 - s * 0.16;
      p.lArmRz = -0.36 + Math.cos(ph + 0.6) * 0.2;
      p.lArmRy = -0.14 - c * 0.16;
      p.rLegRx = -0.14 + s * 0.05;
      p.lLegRx = 0.12 - s * 0.05;
      p.rLegRz = -0.1;
      p.lLegRz = 0.1;
    } else if (name === "slash") {
      // 挥击：转腰蓄力后横扫手臂，弓步重心与头部随动
      const ph = t * 4.8;
      const s = Math.sin(ph), c = Math.cos(ph);
      p.rootY = 0.3 + Math.max(0, c) * 0.18;
      p.hipLean = 0.16 + c * 0.04;
      p.bodyRy = -0.3 + s * 0.55;
      p.bodyRz = c * 0.06;
      p.headRy = 0.2 - s * 0.38;
      p.headRx = 0.02;
      p.rArmRx = -1.22 - c * 0.42;
      p.rArmRz = -0.45 - Math.sin(ph - 0.7) * 0.85;
      p.rArmRy = -0.2 + c * 0.45;
      p.lArmRx = -0.55 + s * 0.25;
      p.lArmRz = 0.55 + c * 0.2;
      p.lArmRy = 0.15;
      p.rLegRx = -0.28 + c * 0.12;
      p.lLegRx = 0.26 - c * 0.1;
      p.rLegRz = -0.14;
      p.lLegRz = 0.14;
    } else {
      // idle 站立呼吸：胸腔起伏 + 重心微移 + 头眼缓慢转动 + 双臂自然跟随
      const br = Math.sin(t * 1.7), sway = Math.sin(t * 0.85), look = Math.sin(t * 0.62);
      p.hipLean = 0.012 + br * 0.012;
      p.bodyRz = sway * 0.02;
      p.bodyRy = look * 0.045;
      p.headRy = look * 0.11 + Math.sin(t * 1.24) * 0.025;
      p.headRx = Math.sin(t * 1.3) * 0.024 - 0.005;
      p.headRz = -sway * 0.018;
      p.rArmRx = 0.035 + br * 0.03;
      p.lArmRx = -0.035 - br * 0.03;
      p.rArmRz = -0.085 - br * 0.018;
      p.lArmRz = 0.085 + br * 0.018;
      p.rArmRy = sway * 0.025;
      p.lArmRy = -sway * 0.025;
      p.rLegRx = 0.012 * sway;
      p.lLegRx = -0.012 * sway;
      p.rLegRz = -0.035;
      p.lLegRz = 0.038;
      p.rootY = Math.sin(t * 1.7) * 0.08 + 0.03;
      p.rootX = sway * 0.03;
    }
    return p;
  }

  // 临界阻尼弹簧插值：腿部/根节点更硬朗稳定，手臂与头部略柔和，形成自然的跟随滞后
  function springPose(cur, target, vel, dt) {
    const steps = 2;
    const h = dt / steps;
    for (const key in target) {
      const tg = target[key];
      let x = cur[key];
      let v = vel[key] || 0;
      const isLimb = key.indexOf("Leg") >= 0 || key.indexOf("root") >= 0;
      const isSoft = key.indexOf("Arm") >= 0 || key.indexOf("head") >= 0;
      const k = isLimb ? 260 : (isSoft ? 115 : 175);
      const d = 2 * Math.sqrt(k);
      for (let i = 0; i < steps; i++) {
        const a = (tg - x) * k - v * d;
        v += a * h;
        x += v * h;
      }
      cur[key] = x;
      vel[key] = v;
    }
  }

  // ---------- 查看器 ----------
  class SkinViewer {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: true })
        || canvas.getContext("experimental-webgl", { alpha: true, antialias: true, preserveDrawingBuffer: true });
      if (!gl) throw new Error("WebGL 不可用");
      this.gl = gl;
      this.ready = false;
      this.hasSkin = false;
      this.poseName = "idle";
      this.pose = zeroPose();
      this.poseVel = {};
      this.autoRotate = true;
      this.yaw = 0.5;
      this.pitch = 0.14;
      this.radius = 64;
      this.target = [0, 16.5, 0];
      // 海报模式：角色在 3D 空间中的自由构图
      this.posterMode = false;
      this.charX = 0; this.charY = 0; this.charZ = 0;
      this.charScale = 1; this.charYaw = 0;
      this.customPoses = {};
      this.onPosterChange = null;
      this.dragMode = "orbit";
      this.posterCamYaw = 0.45;
      this.posterCamPitch = 0.12;
      this.posterCamRadius = 67;
      this.posterTargetY = 15.2;
      this.dragging = false;
      this.lastX = 0;
      this.lastY = 0;
      this.time = 0;
      this.lastNow = 0;
      this.raf = null;
      this.running = false;
      this.slim = false;
      this.parts = PARTS;
      this.tiles = TILES;

      this._initGL();
      this._initGeometry(false);
      this._bindEvents();
      this.resize();
    }

    _initGL() {
      const gl = this.gl;
      this.progBody = makeProgram(gl, VS_BODY, FS_BODY);
      this.loc = {
        aPos: gl.getAttribLocation(this.progBody, "aPos"),
        aNormal: gl.getAttribLocation(this.progBody, "aNormal"),
        aUV: gl.getAttribLocation(this.progBody, "aUV"),
        aUVRect: gl.getAttribLocation(this.progBody, "aUVRect"),
        uMVP: gl.getUniformLocation(this.progBody, "uMVP"),
        uModel: gl.getUniformLocation(this.progBody, "uModel"),
        uTex: gl.getUniformLocation(this.progBody, "uTex"),
        uLightDir: gl.getUniformLocation(this.progBody, "uLightDir"),
        uAlphaCut: gl.getUniformLocation(this.progBody, "uAlphaCut"),
      };
      this.progShadow = makeProgram(gl, VS_SHADOW, FS_SHADOW);
      this.locS = {
        aXY: gl.getAttribLocation(this.progShadow, "aXY"),
        uMVP: gl.getUniformLocation(this.progShadow, "uMVP"),
        uStrength: gl.getUniformLocation(this.progShadow, "uStrength"),
      };

      // 纹理
      this.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      // 占位 64x64 透明像素
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(64 * 64 * 4));

      // 地面阴影四边形（两个三角形）
      this.shadowBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
        -1, -1, 1, -1, 1, 1,
        -1, -1, 1, 1, -1, 1,
      ]), gl.STATIC_DRAW);
    }

    _initGeometry(slim) {
      const gl = this.gl;
      const parts = slim ? PARTS_SLIM : PARTS;
      const tiles = slim ? TILES_SLIM : TILES;
      this.parts = parts;
      this.tiles = tiles;
      if (this.baseBuf) gl.deleteBuffer(this.baseBuf);
      if (this.outerBufs) for (const o of this.outerBufs) gl.deleteBuffer(o.buf);

      // 基础层
      const baseVerts = [];
      this.baseRanges = [];
      for (const name of Object.keys(parts)) {
        const part = parts[name];
        const data = buildPartVertices(part.box, tiles[part.tiles], 0);
        const start = baseVerts.length / 12;
        for (let i = 0; i < data.length; i++) baseVerts.push(data[i]);
        this.baseRanges.push({ name, start, count: data.length / 12 });
      }
      this.baseBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.baseBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(baseVerts), gl.STATIC_DRAW);
      this.baseCount = baseVerts.length / 12;

      // 外层叠层：帽子/头发 + 外套 + 左右袖 + 左右裤腿
      const outerDefs = [
        ["head", "hat", 0.55],
        ["body", "jacket", 0.35],
        ["rightArm", "rightSleeve", 0.35],
        ["leftArm", "leftSleeve", 0.35],
        ["rightLeg", "rightPants", 0.35],
        ["leftLeg", "leftPants", 0.35],
      ];
      this.outerBufs = outerDefs.map(([part, tileKey, inflate]) => {
        const data = buildPartVertices(parts[part].box, tiles[tileKey], inflate);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        return { part, buf, count: data.length / 12 };
      });
    }

    _bindEvents() {
      const c = this.canvas;
      c.addEventListener("contextmenu", (e) => e.preventDefault());
      c.addEventListener("pointerdown", (e) => {
        if (!this.hasSkin) return;
        e.preventDefault();
        this.dragging = true;
        this.dragMode = (this.posterMode && !(e.button === 2 || e.shiftKey)) ? "move" : "orbit";
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        c.style.cursor = this.dragMode === "move" ? "move" : "grabbing";
      });
      c.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        if (this.posterMode && this.dragMode === "move") {
          const rect = c.getBoundingClientRect();
          const pxToWorld = (2 * this.radius * Math.tan((34 * Math.PI) / 360)) / Math.max(1, rect.height);
          const k = pxToWorld / Math.max(0.35, this.charScale);
          this.charX = clamp(this.charX + dx * k, -24, 24);
          this.charY = clamp(this.charY - dy * k, -16, 20);
          this._notifyPoster();
        } else {
          this.yaw -= dx * 0.011;
          this.pitch += dy * 0.008;
          this.pitch = Math.max(-0.55, Math.min(1.1, this.pitch));
          this._needsDraw = true;
        }
      });
      const end = () => {
        this.dragging = false;
        c.style.cursor = this.posterMode ? "move" : "grab";
      };
      c.addEventListener("pointerup", end);
      c.addEventListener("pointercancel", end);
      c.addEventListener("wheel", (e) => {
        if (!this.hasSkin) return;
        e.preventDefault();
        if (this.posterMode) {
          this.charScale = clamp(this.charScale * Math.exp(-e.deltaY * 0.0009), 0.45, 2.4);
          this._notifyPoster();
        } else {
          this.radius *= Math.exp(e.deltaY * 0.0011);
          this.radius = Math.max(36, Math.min(135, this.radius));
        }
      }, { passive: false });
      c.addEventListener("dblclick", () => {
        if (this.posterMode) this.resetPoster();
        else this.resetView();
      });
    }

    _notifyPoster() {
      this._needsDraw = true;
      if (typeof this.onPosterChange === "function") {
        this.onPosterChange(this.getPosterTransform());
      }
    }

    setSkin(url, slim) {
      slim = !!slim;
      if (slim !== this.slim) {
        this.slim = slim;
        this._initGeometry(slim);
      }
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const gl = this.gl;
          if (this._disposed) { resolve(false); return; }
          gl.bindTexture(gl.TEXTURE_2D, this.tex);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          this.hasSkin = true;
          this.resize();
          if (this.posterMode && !this.running) {
            this.snapPose();
          }
          resolve(true);
        };
        img.onerror = () => {
          this.hasSkin = false;
          resolve(false);
        };
        img.src = url;
      });
    }

    setPose(name) {
      this.poseName = name;
      if (this.posterMode) this.snapPose();
    }

    snapPose() {
      const target = targetPose(this.poseName, this.time, this.customPoses);
      this.pose = normalizePose(target);
      this.poseVel = {};
      this._needsDraw = true;
      this._draw();
    }

    setCustomPoses(list) {
      this.customPoses = {};
      if (Array.isArray(list)) {
        for (const item of list) {
          if (!item || !item.id) continue;
          this.customPoses[item.id] = normalizePose(item.pose || item);
        }
      }
      if (this.poseName && (this.customPoses[this.poseName] || POSE_MAP[this.poseName])) {
        if (this.posterMode) this.snapPose();
      }
    }

    setPosterMode(v) {
      this.posterMode = !!v;
      this.canvas.style.cursor = this.posterMode ? "move" : "grab";
      if (this.posterMode) {
        this.target = [0, this.posterTargetY, 0];
      }
      this._needsDraw = true;
    }

    setCamera(yaw, pitch, radius) {
      this.yaw = Number(yaw);
      this.pitch = clamp(Number(pitch), -0.55, 1.1);
      this.radius = clamp(Number(radius), 36, 135);
      this._needsDraw = true;
    }

    getCamera() {
      return { yaw: this.yaw, pitch: this.pitch, radius: this.radius };
    }

    setPosterTransform(t) {
      t = t || {};
      this.charX = isFinite(Number(t.x)) ? Number(t.x) : 0;
      this.charY = isFinite(Number(t.y)) ? Number(t.y) : 0;
      this.charZ = isFinite(Number(t.z)) ? Number(t.z) : 0;
      this.charScale = clamp(isFinite(Number(t.scale)) ? Number(t.scale) : 1, 0.45, 2.4);
      this.charYaw = isFinite(Number(t.yaw)) ? Number(t.yaw) : 0;
      this._needsDraw = true;
    }

    getPosterTransform() {
      return { x: this.charX, y: this.charY, z: this.charZ, scale: this.charScale, yaw: this.charYaw };
    }

    resetPoster() {
      this.charX = 0; this.charY = 0; this.charZ = 0;
      this.charScale = 1; this.charYaw = 0;
      this.yaw = this.posterCamYaw;
      this.pitch = this.posterCamPitch;
      this.radius = this.posterCamRadius;
      this.target = [0, this.posterTargetY, 0];
      this._notifyPoster();
    }

    renderAt(width, height) {
      this.canvas.width = Math.max(1, Math.floor(width));
      this.canvas.height = Math.max(1, Math.floor(height));
      this._draw();
      return this.canvas;
    }

    restoreAfterCapture() {
      this.resize();
      this._draw();
    }

    getRenderState() {
      return {
        poseName: this.poseName,
        transform: this.getPosterTransform(),
        camera: this.getCamera(),
      };
    }

    // 一次性设置姿态 / 镜头 / 位置并只绘制一帧，用于批量海报直绘
    renderPoseAt(width, height, state) {
      state = state || {};
      this.customPoses = {};
      for (const item of state.customPoses || []) {
        if (item && item.id) this.customPoses[item.id] = normalizePose(item.pose || item);
      }
      this.poseName = state.poseName || this.poseName;
      const t = state.transform || {};
      this.charX = isFinite(Number(t.x)) ? Number(t.x) : 0;
      this.charY = isFinite(Number(t.y)) ? Number(t.y) : 0;
      this.charZ = isFinite(Number(t.z)) ? Number(t.z) : 0;
      this.charScale = clamp(isFinite(Number(t.scale)) ? Number(t.scale) : 1, 0.45, 2.4);
      this.charYaw = isFinite(Number(t.yaw)) ? Number(t.yaw) : 0;
      const cam = state.camera || {};
      this.yaw = Number(cam.yaw);
      this.pitch = clamp(Number(cam.pitch), -0.55, 1.1);
      this.radius = clamp(Number(cam.radius), 36, 135);
      this.pose = normalizePose(targetPose(this.poseName, this.time, this.customPoses));
      this.poseVel = {};
      this.canvas.width = Math.max(1, Math.floor(width));
      this.canvas.height = Math.max(1, Math.floor(height));
      this._draw();
      return this.canvas;
    }

    // 静默恢复预览状态（不额外绘制），等待下次进入预设模板时再重绘
    restoreRenderState(state) {
      state = state || {};
      this.customPoses = {};
      for (const item of state.customPoses || []) {
        if (item && item.id) this.customPoses[item.id] = normalizePose(item.pose || item);
      }
      this.poseName = state.poseName || "idle";
      this.pose = normalizePose(targetPose(this.poseName, this.time, this.customPoses));
      this.poseVel = {};
      const t = state.transform || {};
      this.charX = isFinite(Number(t.x)) ? Number(t.x) : 0;
      this.charY = isFinite(Number(t.y)) ? Number(t.y) : 0;
      this.charZ = isFinite(Number(t.z)) ? Number(t.z) : 0;
      this.charScale = clamp(isFinite(Number(t.scale)) ? Number(t.scale) : 1, 0.45, 2.4);
      this.charYaw = isFinite(Number(t.yaw)) ? Number(t.yaw) : 0;
      const cam = state.camera || {};
      if (isFinite(Number(cam.yaw))) this.yaw = Number(cam.yaw);
      if (isFinite(Number(cam.pitch))) this.pitch = clamp(Number(cam.pitch), -0.55, 1.1);
      if (isFinite(Number(cam.radius))) this.radius = clamp(Number(cam.radius), 36, 135);
      this.resize();
    }

    setAutoRotate(v) {
      this.autoRotate = !!v;
    }

    resetView() {
      this.yaw = 0.5;
      this.pitch = 0.14;
      this.radius = 64;
    }

    resize() {
      const c = this.canvas;
      const rect = c.parentElement ? c.parentElement.getBoundingClientRect() : c.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      if (this.gl) this.gl.viewport(0, 0, w, h);
      this._needsDraw = true;
    }

    start() {
      if (this.running || this._disposed) return;
      this.running = true;
      this.lastNow = performance.now();
      this._tick = (now) => {
        if (!this.running || this._disposed) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastNow) / 1000));
        this.lastNow = now;
        this.time += dt;
        if (this.autoRotate && !this.posterMode && !this.dragging && this.hasSkin) {
          this.yaw += dt * 0.55;
        }
        const target = targetPose(this.poseName, this.time, this.customPoses);
        if (this.posterMode) {
          this.pose = normalizePose(target);
          this.poseVel = {};
        } else {
          springPose(this.pose, target, this.poseVel, dt);
        }
        this._draw();
        this.raf = requestAnimationFrame(this._tick);
      };
      this.raf = requestAnimationFrame(this._tick);
    }

    stop() {
      this.running = false;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = null;
    }

    _draw() {
      const gl = this.gl;
      const w = this.canvas.width, h = this.canvas.height;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!this.hasSkin) return;

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.CULL_FACE);

      const proj = M4.perspective((34 * Math.PI) / 180, w / Math.max(1, h), 1, 400);
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const eye = [
        this.target[0] + Math.sin(this.yaw) * cp * this.radius,
        this.target[1] + sp * this.radius,
        this.target[2] + Math.cos(this.yaw) * cp * this.radius,
      ];
      const view = M4.lookAt(eye, this.target, [0, 1, 0]);
      let vp = M4.mul(proj, view);

      // ---- 地面阴影 ----
      gl.useProgram(this.progShadow);
      gl.uniform1f(this.locS.uStrength, 0.34);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuf);
      gl.enableVertexAttribArray(this.locS.aXY);
      gl.vertexAttribPointer(this.locS.aXY, 2, gl.FLOAT, false, 0, 0);
      // 地面阴影：随角色在海报 3D 空间中的位置 / 缩放 / 朝向同步变化
      const sMat = M4.mul(
        M4.translate(this.charX, 0, this.charZ),
        M4.mul(M4.rotY(this.charYaw), M4.scale(11 * this.charScale, 1, 9 * this.charScale))
      );
      gl.uniformMatrix4fv(this.locS.uMVP, false, M4.mul(vp, sMat));
      gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.depthMask(true);

      // ---- 角色 ----
      gl.useProgram(this.progBody);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.uniform1i(this.loc.uTex, 0);
      gl.uniform3f(this.loc.uLightDir, 0.35, 0.82, 0.55);
      gl.uniform1f(this.loc.uAlphaCut, 0.5);

      const pose = this.pose;
      const charMat = M4.mul(
        M4.translate(this.charX, this.charY, this.charZ),
        M4.mul(M4.rotY(this.charYaw), M4.scale(this.charScale, this.charScale, this.charScale))
      );
      const root = M4.mul(
        charMat,
        M4.mul(
          M4.translate(pose.rootX || 0, pose.rootY || 0, pose.rootZ || 0),
          M4.rotY(pose.rootYaw || 0)
        )
      );
      const hip = M4.mul(
        M4.translate(0, 12, 0),
        M4.mul(
          M4.mul(M4.mul(M4.rotY(pose.bodyRy || 0), M4.rotX(pose.hipLean || 0)), M4.rotZ(pose.bodyRz || 0)),
          M4.translate(0, -12, 0)
        )
      );

      const models = {};
      // 身体
      models.body = M4.mul(root, hip);
      // 头
      {
        const p = this.parts.head.pivot;
        const local = M4.mul(
          M4.mul(
            M4.mul(
              M4.mul(M4.translate(p[0], p[1], p[2]), M4.rotY(pose.headRy || 0)),
              M4.rotX(pose.headRx || 0)
            ),
            M4.rotZ(pose.headRz || 0)
          ),
          M4.translate(-p[0], -p[1], -p[2])
        );
        models.head = M4.mul(M4.mul(root, hip), local);
      }
      // 手臂
      const armModel = (name, rx, ry, rz) => {
        const p = this.parts[name].pivot;
        const local = M4.mul(
          M4.mul(M4.mul(M4.translate(p[0], p[1], p[2]), M4.rotY(ry)), M4.rotX(rx)),
          M4.mul(M4.rotZ(rz), M4.translate(-p[0], -p[1], -p[2]))
        );
        return M4.mul(M4.mul(root, hip), local);
      };
      models.rightArm = armModel("rightArm", pose.rArmRx, pose.rArmRy, pose.rArmRz);
      models.leftArm = armModel("leftArm", pose.lArmRx, pose.lArmRy, pose.lArmRz);
      // 腿
      const legModel = (name, rx, ry, rz) => {
        const p = this.parts[name].pivot;
        const local = M4.mul(
          M4.mul(M4.mul(M4.translate(p[0], p[1], p[2]), M4.rotY(ry || 0)), M4.rotX(rx || 0)),
          M4.mul(M4.rotZ(rz || 0), M4.translate(-p[0], -p[1], -p[2]))
        );
        return M4.mul(root, local);
      };
      models.rightLeg = legModel("rightLeg", pose.rLegRx, pose.rLegRy, pose.rLegRz);
      models.leftLeg = legModel("leftLeg", pose.lLegRx, pose.lLegRy, pose.lLegRz);

      // 绘制基础层
      gl.bindBuffer(gl.ARRAY_BUFFER, this.baseBuf);
      gl.enableVertexAttribArray(this.loc.aPos);
      gl.enableVertexAttribArray(this.loc.aNormal);
      gl.enableVertexAttribArray(this.loc.aUV);
      gl.enableVertexAttribArray(this.loc.aUVRect);
      gl.vertexAttribPointer(this.loc.aPos, 3, gl.FLOAT, false, 48, 0);
      gl.vertexAttribPointer(this.loc.aNormal, 3, gl.FLOAT, false, 48, 12);
      gl.vertexAttribPointer(this.loc.aUV, 2, gl.FLOAT, false, 48, 24);
      gl.vertexAttribPointer(this.loc.aUVRect, 4, gl.FLOAT, false, 48, 32);
      for (const r of this.baseRanges) {
        const mvp = M4.mul(vp, models[r.name]);
        gl.uniformMatrix4fv(this.loc.uMVP, false, mvp);
        gl.uniformMatrix4fv(this.loc.uModel, false, models[r.name]);
        gl.drawArrays(gl.TRIANGLES, r.start, r.count);
      }

      // 绘制外层叠层（头发/帽子、外套、左右袖、左右裤腿）
      gl.uniform1f(this.loc.uAlphaCut, 0.08);
      for (const o of this.outerBufs) {
        gl.bindBuffer(gl.ARRAY_BUFFER, o.buf);
        gl.enableVertexAttribArray(this.loc.aPos);
        gl.enableVertexAttribArray(this.loc.aNormal);
        gl.enableVertexAttribArray(this.loc.aUV);
        gl.enableVertexAttribArray(this.loc.aUVRect);
        gl.vertexAttribPointer(this.loc.aPos, 3, gl.FLOAT, false, 48, 0);
        gl.vertexAttribPointer(this.loc.aNormal, 3, gl.FLOAT, false, 48, 12);
        gl.vertexAttribPointer(this.loc.aUV, 2, gl.FLOAT, false, 48, 24);
        gl.vertexAttribPointer(this.loc.aUVRect, 4, gl.FLOAT, false, 48, 32);
        const mvp = M4.mul(vp, models[o.part]);
        gl.uniformMatrix4fv(this.loc.uMVP, false, mvp);
        gl.uniformMatrix4fv(this.loc.uModel, false, models[o.part]);
        gl.drawArrays(gl.TRIANGLES, 0, o.count);
      }
    }

    dispose() {
      this._disposed = true;
      this.stop();
      try {
        const ext = this.gl.getExtension("WEBGL_lose_context");
        if (ext) ext.loseContext();
      } catch (e) { /* ignore */ }
    }
  }

  window.SkinViewer = SkinViewer;
})();
