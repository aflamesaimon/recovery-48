// A real human body (MakeHuman, CC0) posed with simple IK. Poses are drafts: a physiotherapist has not reviewed them.
import * as T from '../vendor/three.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const D = Math.PI / 180, lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);
const mixA = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const FLOOR = 0.012;

// Frame for a segment whose "up" lies in the X-Y plane at angle a (degrees). 180 = lying on the back, 90 = upright.
const frame = (a) => {
  const up = V(Math.cos(a * D), Math.sin(a * D)), front = V(Math.sin(a * D), -Math.cos(a * D));
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(up.clone().cross(front), up, front));
};
// Rotation that carries direction a (with helper pa) onto b (with helper pb).
const basis = (d, p) => { const y = d.clone().normalize(), x = y.clone().cross(p).normalize(); return new T.Matrix4().makeBasis(x, y, x.clone().cross(y)); };
const aimQ = (a, pa, b, pb) => new T.Quaternion().setFromRotationMatrix(basis(b, pb).multiply(basis(a, pa).transpose()));

export async function loadBody(base) {
  const [info, bin] = await Promise.all([fetch(`${base}body.json`).then((r) => r.json()), fetch(`${base}body.bin`).then((r) => r.arrayBuffer())]);
  const { verts: n, tris, min, max } = info;
  let o = 0;
  const q = new Uint16Array(bin, o, n * 3); o += n * 6;
  const idx = new Uint16Array(bin, o, tris * 3); o += tris * 6;
  const si = new Uint8Array(bin, o, n * 4); o += n * 4;
  const sw = new Uint8Array(bin, o, n * 4); o += n * 4;
  const eye = new Uint8Array(bin, o, n);
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = min[i % 3] + (q[i] / 65535) * (max[i % 3] - min[i % 3]);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setIndex(new T.BufferAttribute(idx, 1));
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true));
  g.setAttribute('eye', new T.BufferAttribute(new Float32Array(eye), 1));
  g.computeVertexNormals();
  return new Body(g, info, pos);
}

class Body {
  constructor(g, info, pos) {
    this.bones = {}; this.rest = {}; this.parent = {};
    const list = info.bones.map(([name, p, at]) => {
      const b = new T.Bone(); b.name = name;
      this.bones[name] = b; this.rest[name] = V(...at);
      this.parent[name] = p < 0 ? null : info.bones[p][0];
      return b;
    });
    for (const b of list) {
      const p = this.parent[b.name];
      b.position.copy(this.rest[b.name]);
      if (p) { b.position.sub(this.rest[p]); this.bones[p].add(b); }
    }
    this.uni = { xray: { value: 0 }, heat: { value: Array.from({ length: 5 }, () => 0) }, side: { value: 1 } };
    this.mesh = new T.SkinnedMesh(g, this.material());
    this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.add(this.bones.root); this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new T.Skeleton(list));
    const [a, b] = info.palm.map((v) => V(...v));
    this.palm = { L: this.palmN(b, a, 'L'), R: null };
    this.palm.R = this.palm.L.clone().multiply(V(-1, 1, 1));
    this.back = (y0, y1) => { let m = 1; for (let i = 0; i < pos.length; i += 3) if (Math.abs(pos[i]) < 0.12 && pos[i + 1] > y0 && pos[i + 1] < y1) m = Math.min(m, pos[i + 2]); return m; };
    this.depth = { chest: this.rest.spine01.z - this.back(1.15, 1.35), hip: this.rest.root.z - this.back(0.8, 0.95) };
    this.front = (y0, y1) => { let m = -1; for (let i = 0; i < pos.length; i += 3) if (Math.abs(pos[i]) < 0.14 && pos[i + 1] > y0 && pos[i + 1] < y1) m = Math.max(m, pos[i + 2]); return m; };
    this.belly = this.front(0.88, 1.02) - this.rest.root.z;
    this.g = {}; this.p = {};
    this.buildSpine();
  }
  palmN(pinky, index, s) {
    const d = this.rest[`fing${s}`].clone().sub(this.rest[`hand${s}`]);
    return d.cross(index.clone().sub(pinky)).normalize();
  }

  material() {
    const m = new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0 });
    m.onBeforeCompile = (s) => {
      s.uniforms.xray = this.uni.xray; s.uniforms.heat = this.uni.heat; s.uniforms.hside = this.uni.side;
      const region = `
        float armT(vec3 p){ vec2 a=vec2(.179,1.338), b=vec2(.34,1.158); return dot(vec2(abs(p.x),p.y)-a, b-a)/dot(b-a,b-a); }
        float shirt(vec3 p){ float t=armT(p); float torso=step(.9,p.y)*step(p.y, 1.425-.32*max(0.,p.z-.02)+.12*max(0.,abs(p.x)-.06)); return torso*(abs(p.x)>.19 ? step(t,.62) : 1.); }
        float pants(vec3 p){ return step(p.y,.93)*step(.36,p.y)*step(abs(p.x),.36); }
        float hair(vec3 p){ float front=smoothstep(.05,.13,p.z); return step(mix(1.545-.35*min(0.,p.z+.02),1.643,front)+.02*step(.066,abs(p.x))*front,p.y)*step(abs(p.x),.2); }`;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\nattribute float eye;varying vec3 vRest;varying float vEye;${region}`)
        .replace('#include <begin_vertex>', `vec3 transformed=position; vRest=position; vEye=eye;
          float puff=max(shirt(position)*.009, pants(position)*.011); puff=max(puff,hair(position)*.011*(1.-eye)); transformed+=normal*puff;`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vRest;varying float vEye;uniform float xray;uniform float heat[5];uniform float hside;${region}
          float blob(vec3 c,float r){ return 1.-smoothstep(r*.35,r,distance(vRest,c)); }`)
        .replace('#include <color_fragment>', `
          float gy=clamp(vRest.y/1.68,0.,1.);
          vec3 col=mix(vec3(.10,.23,.80),vec3(.40,.24,.86),smoothstep(.12,.52,gy));
          col=mix(col,vec3(.90,.30,.56),smoothstep(.50,.74,gy));
          col=mix(col,vec3(.98,.56,.50),smoothstep(.74,.90,gy));
          col=mix(col,vec3(.44,.62,.98),smoothstep(.91,1.,gy));
          col=mix(col,vec3(.42,.36,.95),smoothstep(.15,.95,armT(vRest))*step(.19,abs(vRest.x))*step(.86,vRest.y)*.85);
          if(pants(vRest)>.5) col*=vec3(.66,.66,.80);
          if(shirt(vRest)>.5) col*=vec3(.92,.86,.92);
          if(hair(vRest)>.5) col=vec3(.10,.10,.42);
          float h=0.; float S=hside;
          h=max(h,heat[0]*blob(vec3(0.,1.,-.10),.13));
          h=max(h,heat[1]*blob(vec3(.09*S,.87,-.13),.12));
          h=max(h,heat[2]*max(blob(vec3(.12*S,.70,-.05),.13),blob(vec3(.13*S,.58,-.04),.11)));
          h=max(h,heat[3]*max(blob(vec3(.155*S,.36,-.03),.12),blob(vec3(.165*S,.25,-.03),.10)));
          h=max(h,heat[4]*blob(vec3(.18*S,.04,.05),.13));
          h=clamp(h,0.,1.);
          col=mix(col,vec3(1.,.66,.10),smoothstep(.02,.45,h)); col=mix(col,vec3(1.,.10,.02),smoothstep(.40,.95,h));
          float inside=xray*smoothstep(.80,.90,vRest.y)*(1.-smoothstep(1.44,1.52,vRest.y))*(1.-smoothstep(.17,.23,abs(vRest.x)));
          col=mix(col,vec3(.70,.78,1.),inside*.80);
          diffuseColor.rgb=col;`)
        // Soft light wrapping the edges, and heat that glows.
        .replace('#include <opaque_fragment>', `
          float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.2);
          outgoingLight=mix(outgoingLight,vec3(.86,.90,1.),rim*.62)+vec3(1.,.42,.10)*h*.22;
          #include <opaque_fragment>`);
    };
    return m;
  }

  // Schematic spine, placed just under the back surface and carried by the same bones.
  buildSpine() {
    const seg = []; const top = 1.47, bot = 0.925, N = 17;
    let y = bot;
    for (let i = 0; i < N; i++) { const h = lerp(0.039, 0.024, i / (N - 1)); seg.push({ y: y + h / 2, h, r: lerp(0.029, 0.017, i / (N - 1)) }); y += h; }
    const k = (top - bot) / (y - bot);
    const skin = ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck'];
    const z = (v) => { let s = 0, c = 0; for (const d of [-0.04, 0, 0.04]) { s += this.back(v + d - 0.02, v + d + 0.02); c++; } return s / c + 0.052; };
    this.verts = seg.map((s) => {
      const yy = bot + (s.y - bot) * k; let i = 1;
      while (i < skin.length - 1 && this.rest[skin[i + 1]].y < yy) i++;
      const a = this.rest[skin[i]].y, b = i + 1 < skin.length ? this.rest[skin[i + 1]].y : a + 0.2;
      return { p: V(0, yy, z(yy)), h: s.h * k, r: s.r, a: skin[i - 1], b: skin[i], w: Math.min(1, 0.5 + (yy - a) / (b - a)) };
    });
    const mat = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.55 });
    const inst = (geo, m) => { const x = new T.InstancedMesh(geo, m, N); x.frustumCulled = false; x.renderOrder = 5; x.visible = false; return x; };
    const bone = mat('#ffffff');
    this.spine = [
      inst(new T.CylinderGeometry(1, 1, 1, 20), bone),
      inst(new T.BoxGeometry(0.28, 0.5, 1.5).translate(0, -0.25, -1.75), bone),
      inst(new T.BoxGeometry(3.3, 0.34, 0.4).translate(0, 0, -0.95), bone),
      inst(new T.CylinderGeometry(1.08, 1.08, 1, 20), mat('#ff7a2e')),
    ];
    // Draw the spine over the body, still depth-sorted within itself.
    this.spine[0].renderOrder = 4;
    this.spine[0].onBeforeRender = (r) => r.clearDepth();
    for (const m of [bone, this.spine[3].material]) m.transparent = true;
  }
  updateSpine() {
    const m = new T.Matrix4(), up = V(), s = V();
    const at = (name, p) => p.clone().sub(this.rest[name]).applyQuaternion(this.g[name]).add(this.p[name]);
    const pts = this.verts.map((v) => ({ v, q: this.g[v.a].clone().slerp(this.g[v.b], v.w), p: at(v.a, v.p).lerp(at(v.b, v.p), v.w) }));
    pts.forEach(({ v, q, p }, i) => {
      const body = v.h * 0.64;
      this.spine[0].setMatrixAt(i, m.compose(p, q, s.set(v.r, body, v.r * 0.85)));
      this.spine[1].setMatrixAt(i, m.compose(p, q, s.set(v.r, body, v.r)));
      this.spine[2].setMatrixAt(i, m.compose(p, q, s.set(v.r, body, v.r)));
      const nx = pts[i + 1];
      if (nx) { const mid = p.clone().lerp(nx.p, 0.5); m.compose(mid, q.clone().slerp(nx.q, 0.5), s.set(v.r, v.h * 0.4, v.r * 0.85)); } else m.makeScale(0, 0, 0);
      this.spine[3].setMatrixAt(i, m);
    });
    for (const x of this.spine) x.instanceMatrix.needsUpdate = true;
  }

  // ---- posing: this.g = global rotations, this.p = joint positions
  set(name, q) {
    this.g[name] = q;
    const par = this.parent[name];
    if (par) this.p[name] = this.rest[name].clone().sub(this.rest[par]).applyQuaternion(this.g[par]).add(this.p[par]);
  }
  limb(a, b, c, target, pole) {
    const A = this.p[a], l1 = this.rest[b].distanceTo(this.rest[a]), l2 = this.rest[c].distanceTo(this.rest[b]);
    const d = target.clone().sub(A), len = Math.min(d.length(), (l1 + l2) * 0.9995); d.normalize();
    const cos = (l1 * l1 + len * len - l2 * l2) / (2 * l1 * len), side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    const mid = A.clone().addScaledVector(d, l1 * cos).addScaledVector(side, l1 * Math.sqrt(Math.max(0, 1 - cos * cos)));
    const end = A.clone().addScaledVector(d, len);
    return [mid.clone().sub(A), end.sub(mid), side];
  }
  bone(name, child, dir, restPole, pole) {
    this.set(name, aimQ(this.rest[child].clone().sub(this.rest[name]), restPole, dir, pole));
  }
  leg(s, ankle, pole, foot) {
    this.set(`thigh${s}`, this.g.root.clone());
    const [u, l, side] = this.limb(`thigh${s}`, `shin${s}`, `foot${s}`, ankle, pole);
    this.bone(`thigh${s}`, `shin${s}`, u, V(0, 0, 1), side);
    this.set(`shin${s}`, this.g[`thigh${s}`]);
    this.bone(`shin${s}`, `foot${s}`, l, V(0, 0, 1), side);
    this.set(`foot${s}`, foot); this.set(`toes${s}`, foot.clone());
  }
  arm(s, wrist, pole, fingers, palm, curl = 0.15) {
    const x = s === 'L' ? 1 : -1;
    this.set(`clav${s}`, this.g.spine01.clone()); this.set(`arm${s}`, this.g[`clav${s}`]);
    const [u, l, side] = this.limb(`arm${s}`, `fore${s}`, `hand${s}`, wrist, pole);
    const rp = V(x * 0.4, 0.3, -1); // elbow points back at rest
    this.bone(`arm${s}`, `fore${s}`, u, rp, side);
    this.set(`fore${s}`, this.g[`arm${s}`]);
    // Forearm roll is shared with the hand so the wrist does not pinch.
    const rd = this.rest[`fing${s}`].clone().sub(this.rest[`hand${s}`]);
    const handQ = aimQ(rd, this.palm[s], fingers, palm);
    const swing = aimQ(this.rest[`hand${s}`].clone().sub(this.rest[`fore${s}`]), rp, l, side);
    const rolled = aimQ(this.rest[`hand${s}`].clone().sub(this.rest[`fore${s}`]), this.palm[s], l, palm);
    this.set(`fore${s}`, swing.slerp(rolled, 0.6));
    this.set(`hand${s}`, handQ);
    const axis = fingers.clone().cross(palm).normalize();
    this.set(`fing${s}`, new T.Quaternion().setFromAxisAngle(axis, curl * 1.3).multiply(handQ));
    this.set(`tips${s}`, new T.Quaternion().setFromAxisAngle(axis, curl * 2.6).multiply(handQ));
  }
  trunk(angles, neck, head, anchor, at, F = frame) {
    const names = ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01'];
    this.p.root = V();
    names.forEach((n, i) => this.set(n, F(angles[i])));
    const shift = at.clone().sub(this.p[anchor]);
    for (const n of names) this.p[n].add(shift);
    this.set('neck', F(neck)); this.set('head', F(head));
  }
  // Where a pain zone sits in the current pose, for the markers.
  zone(name, side) {
    const x = side === 'left' ? 1 : -1, l = side === 'left' ? 'L' : 'R';
    const [bone, p] = { back: ['spine05', V(0, 1.0, -0.1)], hip: ['root', V(0.095 * x, 0.86, -0.14)], thigh: [`thigh${l}`, V(0.12 * x, 0.64, -0.08)], calf: [`shin${l}`, V(0.16 * x, 0.33, -0.06)], foot: [`foot${l}`, V(0.18 * x, 0.05, -0.05)] }[name];
    return p.sub(this.rest[bone]).applyQuaternion(this.g[bone]).add(this.p[bone]);
  }
  joint(name) { return this.rest[name].clone().sub(this.rest.root).applyQuaternion(this.g.root).add(this.p.root); }

  commit() {
    const inv = new T.Quaternion();
    for (const n in this.bones) {
      const p = this.parent[n], b = this.bones[n];
      if (p) b.quaternion.copy(inv.copy(this.g[p]).invert().multiply(this.g[n]));
      else { b.quaternion.copy(this.g[n]); b.position.copy(this.p[n]); }
    }
    if (this.spine[0].visible) this.updateSpine();
  }

  pose(name, k, t = 0) { POSES[name](this, k, t); this.commit(); }
}

const FLAT = frame(90), DOWN = V(0, -1, 0), TO_FEET = V(1, 0, 0);
function restingArms(b, k = 1) {
  for (const [s, z] of [['L', -1], ['R', 1]]) b.arm(s, V(b.p.spine01.x + 0.44, FLOOR + 0.035, z * 0.33), V(0, 0.25, z), V(1, -0.02, z * 0.1), DOWN, 0.12 * k);
}
const lieTrunk = (b, a, sink = 0) => b.trunk(a, 184, 187, 'spine01', V(-0.42, FLOOR + b.depth.chest - 0.012 + sink, 0));

const POSES = {
  // Lying, knees bent. The low back goes from a small arch to flat on the mat.
  tilt(b, k) {
    lieTrunk(b, mixA([169, 170, 178, 187, 187, 181], [189, 188, 184, 179, 178, 180], k));
    for (const [s, z] of [['L', -1], ['R', 1]]) b.leg(s, V(0.42, FLOOR + 0.07, z * 0.13), V(0, 1, z * 0.04), FLAT.clone());
    restingArms(b);
  },
  // Same start; one knee comes to the chest, held with both hands.
  knee(b, k) {
    lieTrunk(b, mixA([174, 175, 179, 184, 184, 181], [184, 184, 182, 180, 179, 180], k));
    b.leg('L', V(0.42, FLOOR + 0.07, -0.13), V(0, 1, -0.04), FLAT.clone());
    const hip = b.joint('thighR'), start = V(0.42, FLOOR + 0.07, 0.13);
    const lift = ease(Math.min(1, k * 1.05));
    const L1 = b.rest.thighR.distanceTo(b.rest.shinR), L2 = b.rest.shinR.distanceTo(b.rest.footR);
    b.set('thighR', b.g.root.clone());
    const [u, l] = b.limb('thighR', 'shinR', 'footR', start, V(0, 1, 0.04));
    const a = lerp(Math.atan2(u.y, u.x) / D, 122, lift), c = lerp(Math.atan2(l.y, l.x) / D, -14, lift);
    const knee = hip.clone().add(V(Math.cos(a * D), Math.sin(a * D)).multiplyScalar(L1)), ankle = knee.clone().add(V(Math.cos(c * D), Math.sin(c * D)).multiplyScalar(L2));
    ankle.z = lerp(0.13, 0.10, lift);
    b.leg('R', ankle, V(Math.cos((a + 20) * D), Math.sin((a + 20) * D), 0.05), frame(lerp(90, 148, lift)));
    const shin = b.p.footR.clone().sub(b.p.shinR).normalize(), out = V(-shin.y, shin.x, 0);
    const hold = b.p.shinR.clone().addScaledVector(shin, 0.10).addScaledVector(out, 0.072);
    const r = ease(Math.max(0, Math.min(1, (k - 0.25) / 0.65)));
    for (const [s, z] of [['L', -1], ['R', 1]]) {
      const floor = V(b.p.spine01.x + 0.44, FLOOR + 0.035, z * 0.33), grab = hold.clone().add(V(-0.045, 0.005, z * 0.095));
      const w = floor.lerp(grab, r).add(V(0, 0.16 * Math.sin(Math.PI * r), 0));
      const fing = V(1, -0.02, z * 0.1).lerp(V(0.35, 0.25, -z), r).normalize(), palm = DOWN.clone().lerp(out.clone().negate(), r).normalize();
      b.arm(s, w, V(0, lerp(0.25, -0.55, r), z), fing, palm, lerp(0.12, 0.42, r));
    }
  },
  // Sitting with hands behind, then lifting to one straight line from shoulders to heels.
  plank(b, k) {
    const ankle = V(0.80, FLOOR + 0.062, 0), L = b.rest.thighR.y - b.rest.footR.y;
    const legA = lerp(177.5, 157.5, k), tr = lerp(114, 157.5, k);
    const hip = ankle.clone().add(V(Math.cos(legA * D), Math.sin(legA * D)).multiplyScalar(L));
    const bend = mixA([128, 124, 119, 115, 113, 112], Array(6).fill(tr), k);
    b.trunk(bend, lerp(108, 158, k), lerp(104, 160, k), 'root', V());
    const off = b.joint('thighR').sub(b.p.root); off.z = 0;
    for (const n of ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck', 'head']) b.p[n].add(hip).sub(off);
    for (const [s, z] of [['L', -1], ['R', 1]]) {
      b.leg(s, ankle.clone().setZ(z * 0.10), V(0.35, 1, 0), frame(lerp(172, 138, k)));
      b.arm(s, V(-0.40, FLOOR + 0.03, z * 0.23), V(-1, 0, z * 0.25), V(1, -0.02, z * 0.12), DOWN, 0.02);
    }
  },
  stand(b, k, t) {
    const br = Math.sin(t * 1.6) * 0.6;
    b.trunk([90, 90, 90, 90 + br * 0.3, 90 + br * 0.5, 90 + br * 0.3], 90, 90, 'root', V(0, b.rest.root.y + FLOOR, 0));
    for (const [s, z] of [['L', -1], ['R', 1]]) {
      b.leg(s, V(0.02, FLOOR + 0.068, z * 0.12), V(1, 0, z * 0.12), FLAT.clone());
      b.arm(s, b.p.spine01.clone().add(V(0.05, -0.33, z * 0.30)), V(-1, 0, z * 0.35), V(0.12, -1, -z * 0.02), V(0, 0, -z), 0.22);
    }
  },
  walk(b, k, t) {
    const w = t * 4.4;
    b.trunk([89, 89, 88, 88, 87, 88], 89, 90, 'root', V(0, b.rest.root.y + FLOOR - 0.012 + 0.012 * Math.cos(2 * w), 0));
    for (const [s, z, ph] of [['L', -1, 0], ['R', 1, Math.PI]]) {
      const c = Math.cos(w + ph), sn = Math.sin(w + ph), up = Math.max(0, sn);
      b.leg(s, V(0.24 * -c + 0.02 + 0.02 * up, FLOOR + 0.07 + 0.11 * up + (c > 0.55 ? (c - 0.55) * 0.14 : 0), z * 0.09), V(1, 0.1, 0), frame(90 - 16 * Math.max(0, -c) * -1 - Math.max(0, c) * 26 * 1));
      b.arm(s, b.p.spine01.clone().add(V(0.05 + 0.2 * c, -0.31 + 0.05 * Math.abs(c), z * 0.27)), V(-1, 0, z * 0.3), V(0.35 + 0.3 * c, -1, 0), V(0, 0, -z), 0.3);
    }
  },
};
// Stooped, one hand on the low back.
POSES.ache = (b, k, t) => {
  const s0 = Math.sin(t * 1.4) * 0.8;
  b.trunk([80, 76, 72, 68 + s0, 64 + s0, 60 + s0], 62, 70, 'root', V(-0.03, b.rest.root.y + FLOOR - 0.015, 0));
  for (const [s, z] of [['L', -1], ['R', 1]]) b.leg(s, V(0.02 - z * 0.05, FLOOR + 0.068, z * 0.12), V(1, 0, z * 0.12), frame(90));
  b.arm('L', b.p.spine01.clone().add(V(0.24, -0.38, -0.2)), V(-1, 0, -0.4), V(0.1, -1, 0), V(0, 0, 1), 0.3);
  b.arm('R', b.p.spine05.clone().add(V(-0.13, 0.05, 0.13)), V(-0.6, 0, 1), V(-0.1, -0.5, -1), V(1, 0.1, -0.2), 0.12);
};
// ---- face down: the head points to -X and the front of the body looks at the mat
const prone = (a) => { const up = V(Math.cos(a * D), Math.sin(a * D)), front = V(-Math.sin(a * D), Math.cos(a * D)); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(up.clone().cross(front), up, front)); };
const BOTH = [['L', 1], ['R', -1]]; // face down, the left side is nearest the viewer
// Raise the chest until the shoulder joint reaches height h; the pelvis stays on the mat.
function raise(b, h, look) {
  const at = V(-0.06, FLOOR + b.belly - 0.01, 0), shape = [0, 0.2, 0.48, 0.76, 0.94, 1];
  const put = (a) => { b.trunk(shape.map((v) => 180 - v * a), 180 - a - look, 180 - a - look * 1.4, 'root', at, prone); b.set('clavL', b.g.spine01.clone()); b.set('armL', b.g.clavL); return b.p.armL.y; };
  let lo = 0, hi = 95;
  for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (put(m) < h) lo = m; else hi = m; }
  put(hi);
}
const proneLeg = (b, s, z, up = -4.5) => { // reaches past full length, so the knee stays straight
  const hip = b.joint(`thigh${s}`), a = up * D;
  b.leg(s, hip.clone().add(V(0.95 * Math.cos(a), 0.95 * Math.sin(a), z * 0.03)), V(0.1, -1, 0), prone(-98 + up));
};
Object.assign(POSES, {
  // Resting on the front, then propped on the forearms.
  elbows(b, k) {
    raise(b, lerp(0.15, 0.285, k), lerp(4, 12, k));
    for (const [s, z] of BOTH) { proneLeg(b, s, z); b.arm(s, V(-0.72, FLOOR + 0.035, z * lerp(0.24, 0.2, k)), V(lerp(0.2, 0.5, k), -k, z * lerp(1, 0.25, k)), V(-1, 0, -z * 0.12), DOWN, 0.08); }
  },
  // From the same start the arms straighten and the pelvis stays down.
  pressup(b, k) {
    raise(b, lerp(0.15, 0.45, k), lerp(4, 10, k));
    for (const [s, z] of BOTH) { proneLeg(b, s, z); b.arm(s, V(lerp(-0.5, -0.52, k), FLOOR + 0.032, z * 0.29), V(0.8, lerp(0.12, 0.05, k), z * 0.6), V(-1, 0, -z * 0.05), DOWN, 0.05); }
  },
  // Forehead on the hands, one straight leg lifts a little.
  hipext(b, k) {
    raise(b, 0.15, 2);
    proneLeg(b, 'R', -1); proneLeg(b, 'L', 1, lerp(-4.5, 11, k));
    for (const [s, z] of BOTH) b.arm(s, V(-0.7, FLOOR + 0.04, z * 0.17), V(-0.1, 0, z), V(-0.35, 0, -z), DOWN, 0.08);
  },
  // Hands and knees; opposite arm and leg reach out while the back stays level.
  birddog(b, k) {
    b.trunk([176, 176, 175, 174, 173, 172], 173, 172, 'root', V(0.13, FLOOR + 0.485, 0), prone);
    for (const [s, z] of BOTH) {
      const hip = b.joint(`thigh${s}`), down = V(hip.x + 0.36, FLOOR + 0.05, z * 0.1), out = V(hip.x + 0.92, hip.y, z * 0.1), m = s === 'L' ? k : 0;
      b.leg(s, down.lerp(out, m), V(-0.35, -1, 0), prone(lerp(-98, -30, m)));
      const sh = b.p.spine01, h = V(sh.x - 0.13, FLOOR + 0.03, z * 0.18), r = V(sh.x - 0.62, sh.y - 0.02, z * 0.19), n = s === 'R' ? k : 0;
      b.arm(s, h.lerp(r, n).add(V(0, 0.05 * Math.sin(Math.PI * n), 0)), V(1, -0.2, z * 0.5), V(-1, 0, 0), DOWN.clone().lerp(V(0, -0.2, -z), n).normalize(), 0.04);
    }
  },
  // Lying, knees bent; the hips rise until shoulders, hips and knees line up.
  bridge(b, k) {
    const a = lerp(180, 202, k);
    b.trunk([a, a, a, a, lerp(181, 199, k), lerp(181, 192, k)], 184, lerp(187, 185, k), 'spine01', V(-0.42, FLOOR + b.depth.chest - 0.012 + 0.03 * k, 0));
    for (const [s, z] of [['L', -1], ['R', 1]]) b.leg(s, V(0.31, FLOOR + 0.07, z * 0.13), V(0, 1, z * 0.04), FLAT.clone());
    restingArms(b);
  },
  // Lying, knees bent; one bent leg lifts until the thigh points up.
  march(b, k) {
    lieTrunk(b, [183, 183, 182, 181, 180, 180]);
    b.leg('L', V(0.42, FLOOR + 0.07, -0.13), V(0, 1, -0.04), FLAT.clone());
    const hip = b.joint('thighR');
    b.leg('R', V(0.42, FLOOR + 0.07, 0.13).lerp(V(hip.x + 0.36, hip.y + 0.37, 0.12), k), V(-0.1, 1, 0.02), frame(lerp(90, 160, k)));
    restingArms(b);
  },
  // Lying on the right side, heels together; the top knee opens like a shell.
  clam(b, k) {
    const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, 1, 0), V(-1, 0, 0), V(0, 0, 1))), F = () => q.clone();
    b.trunk([0, 0, 0, 0, 0, 0], 0, 0, 'root', V(-0.06, FLOOR + 0.178, -0.12), F);
    const c = Math.SQRT1_2, foot = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, 1, 0), V(-c, 0, c), V(c, 0, c)));
    for (const [s, y] of [['R', 0.055], ['L', 0.15]]) {
      const hip = b.joint(`thigh${s}`), ankle = V(hip.x + 0.55, FLOOR + y, hip.z + 0.06), f = s === 'L' ? 52 * D * k : 0;
      b.leg(s, ankle, V(0, Math.sin(f) - (s === 'L' ? 0.12 * (1 - k) : 0), Math.cos(f)), new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -f * 0.35).multiply(foot));
    }
    b.arm('R', V(b.p.spine01.x - 0.7, FLOOR + 0.05, -0.02), V(0, 0, 1), V(-1, 0, 0.1), V(0, 1, 0), 0.12);
    b.arm('L', V(b.p.spine01.x + 0.1, FLOOR + 0.04, 0.2), V(0.7, 0.8, 0.2), V(-0.5, 0, 1), DOWN, 0.05);
  },
  // Standing, hands on the low back, leaning gently backwards.
  standext(b, k) {
    b.trunk([lerp(90, 93, k), lerp(90, 97, k), lerp(90, 102, k), lerp(90, 106, k), lerp(90, 109, k), lerp(90, 110, k)], lerp(90, 110, k), lerp(90, 108, k), 'root', V(lerp(0, 0.055, k), b.rest.root.y + FLOOR - 0.006, 0));
    for (const [s, z] of [['L', -1], ['R', 1]]) {
      b.leg(s, V(0.02, FLOOR + 0.068, z * 0.12), V(1, 0, z * 0.12), FLAT.clone());
      const at = b.p.spine05.clone().add(V(-0.125, 0.155, z * 0.15).applyQuaternion(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), 6 * D * k)));
      b.arm(s, at, V(-0.75, 0, z), V(0.02, -1, -z * 0.3), V(1, 0.05, -z * 0.2), 0.1);
    }
  },
});
export const hasPose = (n) => Object.hasOwn(POSES, n);
