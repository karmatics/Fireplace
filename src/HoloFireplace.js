class HoloFireplace {

  static get PRESETS() {
    if (!HoloFireplace._presetCache) {
      const P = (name, stops, o) => Object.assign({
        name, stops,
        height: 0.68, turb: 0.62, speed: 1.05, gain: 1.05, sparks: 1.15,
        scan: 0, glitch: 0, contour: 0, veins: 0, logGlow: 1.0, light: 1.0,
        rainbow: 0, span: 0.5, fuel: 'logs', ledGlow: 0.05, sound: 'organic'
      }, o);

      HoloFireplace._presetCache = [
        P('🪵 Classic Wood Fire',     [[0.32, 0.02, 0.00], [1.00, 0.28, 0.02], [1.00, 0.65, 0.10], [1.00, 0.95, 0.68]], {}),
        P('🔥 Roaring Bonfire',       [[0.44, 0.03, 0.00], [1.00, 0.36, 0.03], [1.00, 0.78, 0.18], [1.00, 1.00, 0.88]],
          { height: 0.92, turb: 0.88, speed: 1.45, gain: 1.15, sparks: 2.1, logGlow: 1.45, light: 1.4 }),
        P('🔵 Blue Gas Flame',        [[0.40, 0.12, 0.04], [0.08, 0.25, 1.00], [0.25, 0.72, 1.00], [0.92, 0.98, 1.00]],
          { height: 0.52, turb: 0.32, speed: 0.95, sparks: 0.25, logGlow: 0.45, light: 0.85 }),
        P('🌆 Cyberpunk Neon',        [[0.36, 0.00, 0.58], [1.00, 0.05, 0.68], [0.00, 0.88, 1.00], [0.88, 1.00, 1.00]],
          { height: 0.80, turb: 0.75, speed: 1.30, sparks: 1.35, scan: 0.34, glitch: 0.26, contour: 0.22, veins: 0.24, fuel: 'coils', ledGlow: 0.85, sound: 'synth' }),
        P('🌈 Rainbow Hologram',      [[0.52, 0.20, 1.00], [0.18, 0.92, 1.00], [1.00, 0.40, 0.90], [1.00, 1.00, 1.00]],
          { height: 0.84, turb: 0.74, speed: 1.22, sparks: 1.75, scan: 0.58, glitch: 0.42, contour: 0.62, logGlow: 0.95, rainbow: 1.0, span: 0.58, fuel: 'coils', ledGlow: 0.95, sound: 'synth' }),
        P('⚡ Plasma Storm',          [[0.18, 0.02, 0.48], [0.52, 0.16, 1.00], [0.80, 0.55, 1.00], [1.00, 1.00, 1.00]],
          { height: 0.86, turb: 1.05, speed: 1.75, sparks: 1.65, scan: 0.08, glitch: 0.14, veins: 0.95, light: 1.25, fuel: 'coils', ledGlow: 0.75, sound: 'synth' }),
        P('🧪 Chemical Rainbow Fire', [[0.92, 0.10, 0.10], [0.92, 0.72, 0.10], [0.18, 0.92, 0.42], [1.00, 1.00, 1.00]],
          { height: 0.74, turb: 0.68, speed: 1.05, sparks: 1.55, contour: 0.14, rainbow: 1.0, span: 0.34, light: 1.1, ledGlow: 0.35 }),
        P('👻 Spirit Emerald',        [[0.00, 0.20, 0.06], [0.05, 0.74, 0.26], [0.42, 1.00, 0.48], [0.94, 1.00, 0.86]],
          { height: 0.72, turb: 0.66, speed: 0.85, sparks: 1.25, contour: 0.24, veins: 0.20, ledGlow: 0.45 }),
        P('⚙️ Steampunk Forge',       [[0.36, 0.05, 0.00], [0.96, 0.40, 0.07], [0.06, 0.85, 0.82], [0.96, 1.00, 0.92]],
          { height: 0.70, turb: 0.64, sparks: 1.45, scan: 0.14, veins: 0.16, logGlow: 1.25, ledGlow: 0.40 }),
        P('❄️ Aurora Ice Fire',       [[0.04, 0.16, 0.46], [0.16, 0.70, 0.96], [0.42, 1.00, 0.82], [0.96, 1.00, 1.00]],
          { height: 0.68, turb: 0.52, speed: 0.78, sparks: 1.60, contour: 0.34, veins: 0.42, logGlow: 0.65, light: 0.95, ledGlow: 0.55, sound: 'synth' }),
        P('🌋 Smolder & Embers',      [[0.20, 0.01, 0.00], [0.88, 0.15, 0.01], [1.00, 0.44, 0.04], [1.00, 0.76, 0.30]],
          { height: 0.24, turb: 0.40, speed: 0.65, sparks: 0.75, logGlow: 1.75, light: 0.75 })
      ];
    }
    return HoloFireplace._presetCache;
  }

  static get _NUM_KEYS() {
    return ['height', 'turb', 'speed', 'gain', 'sparks', 'scan', 'glitch', 'contour', 'veins', 'logGlow', 'light', 'rainbow', 'span', 'ledGlow'];
  }

  static get GLSL_COMMON() {
    return `
      float hash21(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = p * 2.03 + vec2(17.1, 9.7);
          a *= 0.5;
        }
        return v / 0.9375;
      }
      vec3 hsv2rgb(vec3 c) {
        vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
        vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
        return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
      }
    `;
  }

  static mountInto(appOrThree, parentGroup, options = {}) {
    const instance = new HoloFireplace(appOrThree, options);
    const parent = parentGroup || (appOrThree?.scene ? appOrThree.scene : null);
    if (parent && instance.rootGroup) {
      parent.add(instance.rootGroup);
      instance.rootGroup.updateMatrixWorld(true);
    }
    return instance;
  }

  constructor(appOrThree, options = {}) {
      const isLoader = Boolean(appOrThree && appOrThree.THREE);
      this.app = isLoader ? appOrThree : null;
      this.THREE = isLoader
        ? appOrThree.THREE
        : (appOrThree && appOrThree.Vector3 ? appOrThree : globalThis.THREE);
      if (!this.THREE) {
        throw new Error('[HoloFireplace] Requires a ThreeJSLoader instance or THREE namespace.');
      }
      const THREE = this.THREE;

      this.options = {
        position: [0, 0, 0],
        rotationY: 0,
        scale: 1.0,
        enabled: true,
        interactive: true,
        openingWidth: 1.40,
        openingHeight: 0.98,
        depth: 0.66,
        showStoneSurround: true,
        controlPodVisible: true,
        domElement: this.app?.renderer?.domElement || null,
        camera: this.app?.camera || null,
        renderer: this.app?.renderer || null,
        env: null,
        onStateChange: null,
        ...options
      };

      const presetCount = HoloFireplace.PRESETS.length;
      this._presetIdx = (((Math.round(Number(options.params?.preset) || 0)) % presetCount) + presetCount) % presetCount;
      this.params = {
        ...this._presetValues(this._presetIdx),
        fuelStyle: 'auto', // 'auto' | 'logs' | 'coils' | 'both'
        showStoneSurround: Boolean(this.options.showStoneSurround),
        autoCycle: true,
        autoCycleSec: 9,
        sound: false,
        volume: 0.55,
        ...(options.params || {})
      };
      this.params.preset = this._presetIdx;

      this.enabled = Boolean(this.options.enabled);
      this.rootGroup = null;
      this.stoneSurroundGroup = null;
      this.logsGroup = null;
      this.coilsGroup = null;
      this.flameGroup = null;
      this.flameLayers = [];
      this.hazeMats = [];
      this.sparks = null;
      this.glowMat = null;
      this.emberMat = null;
      this.coalMats = [];
      this.logMats = [];
      this.coilGlowMats = [];
      this.ledMat = null;
      this.arcLine = null;
      this.arcMat = null;
      this.lightFront = null;
      this.lightInner = null;
      this.lightEmber = null;

      this._hit = null;
      this._baseButtons = [];
      this._powerBtnLedMat = null;
      this._hoveredBtn = null;
      this._textures = [];
      this._uiBindings = [];
      this.dialog = null;
      this._cleanupClick = null;
      this._audio = null;
      this._suspendT = null;

      this._time = 0;
      this._flicker = 1.0;
      this._flare = 0.0;
      this._arcFlash = 0.0;
      this._blendSpeed = 3.4;
      this._autoTimer = this.params.autoCycleSec;
      this._cA = new THREE.Color();
      this._cB = new THREE.Color();
      this._cC = new THREE.Color();
      this._lightCol = new THREE.Color(1, 0.42, 0.08);
      this._emberLow = new THREE.Color(0.55, 0.04, 0.01);
      this._tmpS = new THREE.Vector3(1, 1, 1);

      this._refreshTargets();
      const t = this._tgt;
      this._cur = { ...t, stops: t.stops.map((s) => s.slice()), power: this.enabled ? 1 : 0 };

      this._build();
      this._applyTransform(this.options.position, this.options.rotationY, this.options.scale);
      this._syncFuelVisibility();
      if (this.options.interactive) this._installPointerTrigger();
    }
  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------
  getObject3D() { return this.rootGroup; }

  getOpeningInfo() {
    return {
      width: this.dim.OW,
      height: this.dim.OH,
      depth: this.dim.D,
      center: [0, this.dim.OH / 2, 0]
    };
  }

  getPresetNames() { return HoloFireplace.PRESETS.map((p) => p.name); }
  getPresetName() { return HoloFireplace.PRESETS[this._presetIdx].name; }

  setPosition(x, y, z) {
    if (!this.rootGroup) return;
    if (Array.isArray(x)) this.rootGroup.position.set(x[0] || 0, x[1] || 0, x[2] || 0);
    else if (x && typeof x === 'object') this.rootGroup.position.set(x.x || 0, x.y || 0, x.z || 0);
    else this.rootGroup.position.set(x || 0, y || 0, z || 0);
    this.rootGroup.updateMatrixWorld(true);
  }

  setEnabled(on) {
    const next = Boolean(on);
    const changed = next !== this.enabled;
    this.enabled = next;
    if (changed && next) this._flare = Math.min(1.4, this._flare + 0.65);
    this._notifyState();
    return this.enabled;
  }

  toggle() { return this.setEnabled(!this.enabled); }

  flare(strength = 1.0) {
    if (!this.enabled) { this.setEnabled(true); return; }
    this._flare = Math.min(1.45, this._flare + strength);
    if (this._preset().sound === 'synth' || this._preset().veins > 0.2) {
      this._arcFlash = Math.max(this._arcFlash, 1.15);
    }
    if (this.params.sound && this._audio) {
      const organic = this._preset().sound !== 'synth';
      for (let i = 0; i < 7; i++) {
        setTimeout(() => {
          if (this._audio && this.params.sound) this._playPop(organic);
        }, i * 42 + Math.random() * 45);
      }
    }
  }

  triggerArc(strength = 1.35) {
    if (!this.enabled) this.setEnabled(true);
    this._arcFlash = Math.max(this._arcFlash, strength);
    this._flare = Math.max(this._flare, 0.45);
    if (this.params.sound && this._audio) {
      this._playPop(false);
    }
  }

  setPreset(idx, keepSliders = false, slowBlend = false) {
      const n = HoloFireplace.PRESETS.length;
      const i = (((Math.round(idx) % n) + n) % n);
      this._presetIdx = i;
      this.params.preset = i;
      this._blendSpeed = slowBlend ? 1.15 : 3.8;
      if (!keepSliders) Object.assign(this.params, this._presetValues(i));
      this._refreshTargets();
      this._syncFuelVisibility();
      this._autoTimer = this.params.autoCycleSec;
      this._notifyState();
      return i;
    }
  nextPreset(dir = 1) { return this.setPreset(this._presetIdx + dir); }

  setStoneSurroundVisible(vis) {
    this.params.showStoneSurround = Boolean(vis);
    if (this.stoneSurroundGroup) {
      this.stoneSurroundGroup.visible = this.params.showStoneSurround;
    }
    this._notifyState();
  }

  setFuelStyle(style) {
    this.params.fuelStyle = style || 'auto';
    this._syncFuelVisibility();
    this._notifyState();
  }

  setSoundEnabled(on) {
    this.params.sound = Boolean(on);
    this._applySound();
    this._notifyState();
    return this.params.sound;
  }

  getParams() { return { ...this.params, enabled: this.enabled }; }

  setParams(partial = {}) {
    if (!partial || typeof partial !== 'object') return this.getParams();
    if (partial.enabled !== undefined) this.enabled = Boolean(partial.enabled);
    if (partial.preset !== undefined && Math.round(partial.preset) !== this._presetIdx) {
      this.setPreset(partial.preset, true);
    }
    const rest = { ...partial };
    delete rest.preset;
    delete rest.enabled;
    Object.assign(this.params, rest);
    this._refreshTargets();
    if (rest.fuelStyle !== undefined) this._syncFuelVisibility();
    if (rest.showStoneSurround !== undefined && this.stoneSurroundGroup) {
      this.stoneSurroundGroup.visible = Boolean(this.params.showStoneSurround);
    }
    if (rest.sound !== undefined || rest.volume !== undefined) this._applySound();
    this._notifyState();
    return this.getParams();
  }

  handlePluginSignal(action, value = 1) {
    if (action === 'toggle') return this.toggle();
    if (action === 'flare') { this.flare(1); return true; }
    if (action === 'arc') { this.triggerArc(1.35); return true; }
    if (action === 'next') { this.nextPreset(1); return true; }
    if (action === 'prev') { this.nextPreset(-1); return true; }
    if (action === 'hue') return this.setParams({ hue: ((Number(value) % 1) + 1) % 1 });
    if (action === 'height') return this.setParams({ height: Math.max(0.12, Math.min(1.0, Number(value))) });
    return false;
  }

  getPropAdapter(env = null) {
    return {
      id: 'holo_fireplace',
      name: '🔥 Cyber-Steampunk Stone Fireplace',
      kind: 'subapp',
      role: 'exhibit',
      getObject3D: () => this.rootGroup,
      getOpeningInfo: () => this.getOpeningInfo(),
      onTransformChanged: () => this.rootGroup?.updateMatrixWorld(true),
      onActivate: () => this.openControlsDialog(env || this.options.env),
      onSignal: (a, v) => this.handlePluginSignal(a, v),
      getCameraFocusPose: () => {
        if (!this.rootGroup) return null;
        const p = new this.THREE.Vector3();
        this.rootGroup.getWorldPosition(p);
        return { camPos: [p.x, p.y + 1.05, p.z + 3.0], lookPos: [p.x, p.y + 0.56, p.z - 0.1] };
      }
    };
  }

  createWallWithHole(opts = {}) {
    const THREE = this.THREE;
    const W = opts.width || 8;
    const H = opts.height || 3.4;
    const floorY = opts.floorY !== undefined ? opts.floorY : -0.10;
    const ow = this.dim.OW;
    const oh = this.dim.OH;
    const shape = new THREE.Shape();
    shape.moveTo(-W / 2, floorY);
    shape.lineTo(W / 2, floorY);
    shape.lineTo(W / 2, H);
    shape.lineTo(-W / 2, H);
    shape.lineTo(-W / 2, floorY);

    const hole = new THREE.Path();
    hole.moveTo(-ow / 2, 0);
    hole.lineTo(-ow / 2, oh);
    hole.lineTo(ow / 2, oh);
    hole.lineTo(ow / 2, 0);
    hole.lineTo(-ow / 2, 0);
    shape.holes.push(hole);

    const mat = opts.material || new THREE.MeshStandardMaterial({
      color: 0x151b26, roughness: 0.88, metalness: 0.25, side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
    mesh.position.z = -0.002;
    mesh.name = 'FireplaceWallWithHole';
    return mesh;
  }

  // ---------------------------------------------------------------------------
  // Preset / Color Math
  // ---------------------------------------------------------------------------
  _preset() { return HoloFireplace.PRESETS[this._presetIdx]; }

  _presetValues(idx) {
    const p = HoloFireplace.PRESETS[idx];
    return {
      height: p.height, turb: p.turb, speed: p.speed, gain: p.gain, sparks: p.sparks,
      scan: p.scan, glitch: p.glitch, contour: p.contour, veins: p.veins,
      logGlow: p.logGlow, lightLevel: p.light, ledGlow: p.ledGlow, hue: 0
    };
  }

  _hueRotate(s, ang) {
    const c = Math.cos(ang), n = Math.sin(ang);
    const r = s[0], g = s[1], b = s[2];
    return [
      Math.max(0, (0.299 + 0.701 * c + 0.168 * n) * r + (0.587 - 0.587 * c + 0.330 * n) * g + (0.114 - 0.114 * c - 0.497 * n) * b),
      Math.max(0, (0.299 - 0.299 * c - 0.328 * n) * r + (0.587 + 0.413 * c + 0.035 * n) * g + (0.114 - 0.114 * c + 0.292 * n) * b),
      Math.max(0, (0.299 - 0.300 * c + 1.250 * n) * r + (0.587 - 0.588 * c - 1.050 * n) * g + (0.114 + 0.886 * c - 0.203 * n) * b)
    ];
  }

  _refreshTargets() {
    const p = this.params;
    const pr = this._preset();
    const ang = (p.hue || 0) * Math.PI * 2;
    this._tgt = {
      height: p.height, turb: p.turb, speed: p.speed, gain: p.gain, sparks: p.sparks,
      scan: p.scan, glitch: p.glitch, contour: p.contour, veins: p.veins,
      logGlow: p.logGlow, light: p.lightLevel, ledGlow: p.ledGlow,
      rainbow: pr.rainbow || 0, span: pr.span || 0.5,
      stops: pr.stops.map((s) => this._hueRotate(s, ang))
    };
  }

  _notifyState() {
    this._syncUI();
    if (typeof this.options.onStateChange === 'function') {
      try { this.options.onStateChange(this); } catch (e) {}
    }
  }

  _applyTransform(pos, rotY, scale) {
    if (!this.rootGroup) return;
    this.setPosition(pos || [0, 0, 0]);
    this.rootGroup.rotation.y = Number(rotY) || 0;
    this.rootGroup.scale.setScalar(Number(scale) || 1.0);
    this.rootGroup.updateMatrixWorld(true);
  }

  _ramp(c, out) {
    const st = this._cur.stops;
    c = Math.min(1, Math.max(0, c));
    const s = c * 3;
    const i = Math.min(2, Math.floor(s));
    const f = s - i;
    const a = st[i], b = st[i + 1];
    return out.setRGB(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
  }

  _sparkColor(c, hueOff, out) {
    this._ramp(c, out);
    const rb = this._cur.rainbow;
    if (rb > 0.01) {
      this._cB.setHSL((((this.params.hue + hueOff) % 1) + 1) % 1, 0.92, 0.60);
      out.lerp(this._cB, rb);
    }
    return out;
  }

  _syncFuelVisibility() {
    const mode = this._preset();
    const fuel = this.params.fuelStyle === 'auto' ? mode.fuel : this.params.fuelStyle;
    if (this.logsGroup) this.logsGroup.visible = (fuel === 'logs' || fuel === 'both');
    if (this.coilsGroup) this.coilsGroup.visible = (fuel === 'coils' || fuel === 'both');
  }

  _makeStoneTexture(opts) {
      const THREE = this.THREE;
      const S = 512;
      const cv = document.createElement('canvas');
      cv.width = S; cv.height = S;
      const ctx = cv.getContext('2d');

      const bcv = document.createElement('canvas');
      bcv.width = S; bcv.height = S;
      const bctx = bcv.getContext('2d');

      ctx.fillStyle = opts.baseHex || '#55504b';
      ctx.fillRect(0, 0, S, S);
      bctx.fillStyle = '#808080';
      bctx.fillRect(0, 0, S, S);

      // Broad organic mineral blotches & natural weathering variation
      for (let i = 0; i < 65; i++) {
        const x = Math.random() * S;
        const y = Math.random() * S;
        const r = 18 + Math.random() * 58;
        const warm = Math.random() < 0.45;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, warm ? 'rgba(130, 108, 86, 0.22)' : 'rgba(22, 24, 28, 0.24)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);

        const bg = bctx.createRadialGradient(x, y, 2, x, y, r);
        bg.addColorStop(0, warm ? 'rgba(215, 215, 215, 0.30)' : 'rgba(42, 42, 42, 0.32)');
        bg.addColorStop(1, 'rgba(128,128,128,0)');
        bctx.fillStyle = bg;
        bctx.fillRect(x - r, y - r, r * 2, r * 2);
      }

      // Crisp chiseled stone grain & pitted mineral flecks
      for (let i = 0; i < 7500; i++) {
        const x = Math.random() * S;
        const y = Math.random() * S;
        const w = 1 + Math.random() * 5.5;
        const h = 1 + Math.random() * 3.5;
        const kind = Math.random();
        if (kind < 0.48) {
          ctx.fillStyle = 'rgba(10, 10, 12, 0.30)';
          bctx.fillStyle = 'rgba(45, 45, 45, 0.45)';
        } else if (kind < 0.88) {
          ctx.fillStyle = 'rgba(225, 218, 206, 0.16)';
          bctx.fillStyle = 'rgba(225, 225, 225, 0.42)';
        } else {
          ctx.fillStyle = 'rgba(165, 130, 96, 0.18)';
          bctx.fillStyle = 'rgba(195, 195, 195, 0.35)';
        }
        ctx.fillRect(x, y, w, h);
        bctx.fillRect(x, y, w, h);
      }

      // Sharp rock cleavage fractures / strata veins
      for (let v = 0; v < 36; v++) {
        let x = Math.random() * S;
        let y = Math.random() * S;
        const dark = v % 3 !== 0;
        ctx.strokeStyle = dark ? 'rgba(12, 11, 13, 0.34)' : 'rgba(235, 226, 212, 0.12)';
        bctx.strokeStyle = dark ? 'rgba(25, 25, 25, 0.55)' : 'rgba(225, 225, 225, 0.35)';
        const lw = 0.8 + Math.random() * 2.1;
        ctx.lineWidth = lw;
        bctx.lineWidth = lw;
        ctx.beginPath();
        bctx.beginPath();
        ctx.moveTo(x, y);
        bctx.moveTo(x, y);
        for (let s = 0; s < 9; s++) {
          x += 16 + Math.random() * 24;
          y += (Math.random() - 0.5) * 18;
          ctx.lineTo(x, y);
          bctx.lineTo(x, y);
        }
        ctx.stroke();
        bctx.stroke();
      }

      const map = new THREE.CanvasTexture(cv);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;

      const bumpMap = new THREE.CanvasTexture(bcv);
      bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
      bumpMap.anisotropy = 4;
      this._textures.push(map, bumpMap);
      return { map, bumpMap };
    }
  _makeBrickTexture() {
    const THREE = this.THREE;
    const S = 512;
    const cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    const ctx = cv.getContext('2d');
    const bcv = document.createElement('canvas');
    bcv.width = S; bcv.height = S;
    const bctx = bcv.getContext('2d');

    ctx.fillStyle = '#090707';
    ctx.fillRect(0, 0, S, S);
    bctx.fillStyle = '#242424';
    bctx.fillRect(0, 0, S, S);

    const rows = 12;
    const cols = 5;
    const rh = S / rows;
    const bw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * bw + off;
        const y = r * rh;
        const l = 11 + Math.floor(Math.random() * 11);
        ctx.fillStyle = `rgb(${l + 4}, ${l + 1}, ${l})`;
        ctx.fillRect(x + 2, y + 2, bw - 4, rh - 4);
        const bv = 135 + Math.floor(Math.random() * 70);
        bctx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
        bctx.fillRect(x + 2, y + 2, bw - 4, rh - 4);
      }
    }

    const soot = ctx.createLinearGradient(0, 0, 0, S);
    soot.addColorStop(0.0, 'rgba(3,3,4,0.88)');
    soot.addColorStop(0.65, 'rgba(7,5,6,0.32)');
    soot.addColorStop(1.0, 'rgba(12,8,8,0.12)');
    ctx.fillStyle = soot;
    ctx.fillRect(0, 0, S, S);

    const map = new THREE.CanvasTexture(cv);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    if (THREE.SRGBColorSpace) map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bcv);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    this._textures.push(map, bumpMap);
    return { map, bumpMap };
  }

  _makeSculptedStone(w, h, d, seed, tone = 1.0, bottomW = null) {
      const THREE = this.THREE;
      const geo = new THREE.BoxGeometry(w, h, d, 6, 5, 4);
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
      const taperRatio = (bottomW !== null && w > 0.001) ? (bottomW / w) : 1.0;

      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);

        // Optional wedge taper for radial arch voussoir stones
        if (taperRatio !== 1.0) {
          const yFrac = (y + hh) / Math.max(0.001, h);
          x *= taperRatio + (1.0 - taperRatio) * yFrac;
        }

        const curHw = Math.max(0.001, hw * (taperRatio !== 1.0 ? (taperRatio + (1.0 - taperRatio) * ((y + hh) / Math.max(0.001, h))) : 1.0));
        const nx = Math.abs(x) / curHw;
        const ny = Math.abs(y) / Math.max(0.001, hh);
        const nz = Math.abs(z) / Math.max(0.001, hd);
        const edgeProx = Math.max(0, nx - 0.74) + Math.max(0, ny - 0.74) + Math.max(0, nz - 0.70);
        if (edgeProx > 0.14) {
          const pull = 1.0 - Math.min(0.11, edgeProx * 0.14);
          x *= pull; y *= pull; z *= pull;
        }

        // Deeper split-face rock relief
        const chip = Math.sin(x * 21.0 + seed * 5.1) * Math.cos(y * 17.0 + seed * 3.7) * 0.0085
                   + Math.sin(y * 34.0 + z * 27.0 + seed * 8.3) * 0.0045;
        x += chip * 0.55;
        y += chip * 0.45;
        z += chip * (z > 0 ? 1.45 : 0.35);
        pos.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();

      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * (w * 1.9 + 0.15) + seed * 0.17, uv.getY(i) * (h * 1.9 + 0.15) + seed * 0.23);
      }
      uv.needsUpdate = true;

      const c = new THREE.Color(0x746d66).multiplyScalar(tone);
      const mat = new THREE.MeshStandardMaterial({
        color: c,
        map: this._stoneTex.map,
        bumpMap: this._stoneTex.bumpMap,
        bumpScale: 0.045,
        roughness: 0.87,
        metalness: 0.05
      });
      return new THREE.Mesh(geo, mat);
    }

  _build() {
      const THREE = this.THREE;
      const OW = this.options.openingWidth;
      const OH = this.options.openingHeight;
      const D = this.options.depth;
      // Sleeker 2/3 stone dimensions so surround frames the fire cleanly without looking gargantuan
      this.dim = { OW, OH, D, PW: 0.28, LH: 0.23, SD: 0.15 };

      this.rootGroup = new THREE.Group();
      this.rootGroup.name = 'HoloFireplaceRoot';

      this._stoneTex = this._makeStoneTexture({ baseHex: '#59534d' });
      this._brickTex = this._makeBrickTexture();

      this.gunmetalMat = new THREE.MeshStandardMaterial({
        color: 0x161a22, metalness: 0.78, roughness: 0.36
      });
      this.brassMat = new THREE.MeshPhysicalMaterial({
        color: 0xd9a441, metalness: 0.88, roughness: 0.22, clearcoat: 0.35
      });
      this.copperMat = new THREE.MeshStandardMaterial({
        color: 0xc2653d, metalness: 0.82, roughness: 0.26
      });
      this.woodMat = new THREE.MeshStandardMaterial({
        color: 0x26170e, roughness: 0.56, metalness: 0.08
      });
      this.ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });

      this._buildFirebox(THREE);
      this._buildStoneSurround(THREE);
      this._buildHearthFuel(THREE);
      this._buildFlames(THREE);
      this._buildSparks(THREE);
      this._buildPlasmaArcs(THREE);
      this._buildLights(THREE);

      this._hit = new THREE.Mesh(new THREE.PlaneGeometry(OW, OH), new THREE.MeshBasicMaterial({ visible: false }));
      this._hit.position.set(0, OH / 2, 0.02);
      this.rootGroup.add(this._hit);
    }
  _buildFirebox(THREE) {
    const { OW, OH, D } = this.dim;
    const g = new THREE.Group();
    g.name = 'FireboxChamber';

    const linerMat = new THREE.MeshStandardMaterial({
      color: 0xb8a8a0,
      map: this._brickTex.map,
      bumpMap: this._brickTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.95,
      metalness: 0.02,
      side: THREE.DoubleSide
    });
    const sootMat = new THREE.MeshStandardMaterial({ color: 0x090809, roughness: 1.0, side: THREE.DoubleSide });
    const blackoutMat = new THREE.MeshBasicMaterial({ color: 0x020204 });

    const scalePlane = (w, h, mat) => {
      const geo = new THREE.PlaneGeometry(w, h);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * 1.2, uv.getY(i) * h * 1.2);
      uv.needsUpdate = true;
      return new THREE.Mesh(geo, mat);
    };

    const back = scalePlane(OW, OH, linerMat);
    back.position.set(0, OH / 2, -D);
    const left = scalePlane(D, OH, linerMat);
    left.rotation.y = Math.PI / 2;
    left.position.set(-OW / 2, OH / 2, -D / 2);
    const right = scalePlane(D, OH, linerMat);
    right.rotation.y = -Math.PI / 2;
    right.position.set(OW / 2, OH / 2, -D / 2);
    const ceil = scalePlane(OW, D, sootMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, OH, -D / 2);

    // Matte-black outer occlusion shell behind & around chamber so zero background bleeds through
    const occBack = new THREE.Mesh(new THREE.PlaneGeometry(OW + 0.16, OH + 0.16), blackoutMat);
    occBack.position.set(0, OH / 2, -D - 0.015);
    occBack.rotation.y = Math.PI;
    const occLeft = new THREE.Mesh(new THREE.PlaneGeometry(D + 0.04, OH + 0.16), blackoutMat);
    occLeft.rotation.y = -Math.PI / 2;
    occLeft.position.set(-OW / 2 - 0.015, OH / 2, -D / 2);
    const occRight = new THREE.Mesh(new THREE.PlaneGeometry(D + 0.04, OH + 0.16), blackoutMat);
    occRight.rotation.y = Math.PI / 2;
    occRight.position.set(OW / 2 + 0.015, OH / 2, -D / 2);
    const occTop = new THREE.Mesh(new THREE.PlaneGeometry(OW + 0.16, D + 0.04), blackoutMat);
    occTop.rotation.x = -Math.PI / 2;
    occTop.position.set(0, OH + 0.015, -D / 2);

    g.add(back, left, right, ceil, occBack, occLeft, occRight, occTop);

    // Continuous full-floor Ash & Smoldering Coal Bed (replaces the old elliptical mat!)
    this.emberMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColorLow: { value: this._emberLow },
        uColorHigh: { value: this._lightCol },
        uGlow: { value: 1.0 },
        uFlare: { value: 0.0 },
        uPower: { value: 1.0 },
        uScan: { value: 0.0 },
        uSize: { value: new THREE.Vector2(OW, D) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorLow;
        uniform vec3 uColorHigh;
        uniform float uGlow;
        uniform float uFlare;
        uniform float uPower;
        uniform float uScan;
        uniform vec2 uSize;
        varying vec2 vUv;

        ${HoloFireplace.GLSL_COMMON}

        void main() {
          // World-scaled coordinates across the entire firebox floor
          vec2 pos = vec2((vUv.x - 0.5) * uSize.x, (vUv.y - 0.5) * uSize.y);
          vec2 p = pos * 11.0;

          float n1 = fbm(p + vec2(0.0, uTime * 0.03));
          float n2 = fbm(p * 2.4 + vec2(7.3 - uTime * 0.08, 2.9));
          float crack = 1.0 - smoothstep(0.03, 0.28, abs(n1 - 0.50) + abs(n2 - 0.50) * 0.50);

          // Irregular organic hearth heat zone directly under the logs (no clean geometric ellipse!)
          float warp = (fbm(pos * 4.5 + vec2(1.4, 3.8)) - 0.5) * 0.34;
          float dLogs = length(vec2(pos.x * 0.88, (pos.y + 0.05) * 1.45)) + warp;
          float heatMask = 1.0 - smoothstep(0.14, 0.56, dLogs);

          float breathe = 0.62 + 0.38 * sin(uTime * 1.9 + n1 * 12.0 + pos.x * 4.0);
          float coalHeat = crack * heatMask * breathe * (0.28 + 0.85 * uPower + 0.65 * uFlare) * uGlow;

          // Dark uneven ash & soot across the outer floor edges
          float ashTex = fbm(p * 1.6);
          vec3 coldAsh = vec3(0.022, 0.020, 0.021) + vec3(0.018, 0.016, 0.017) * ashTex;
          vec3 emberCol = mix(uColorLow, uColorHigh, clamp(coalHeat * 1.25, 0.0, 1.0));

          // Soft ambient firelight bounce on surrounding ash
          float bounce = (1.0 - smoothstep(0.15, 0.85, length(pos))) * (0.10 + 0.20 * uPower) * uGlow;
          vec3 col = coldAsh + uColorHigh * bounce * (0.6 + 0.4 * ashTex)
                   + emberCol * clamp(coalHeat * 1.65, 0.0, 1.8);

          if (uScan > 0.01) {
            float sl = 0.68 + 0.32 * sin(pos.y * 160.0 - uTime * 9.0);
            col *= mix(1.0, sl, uScan * 0.65);
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      toneMapped: false
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(OW, D), this.emberMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0.002, -D / 2);
    g.add(floor);

    // Subtle back-wall additive firelight glow plane
    this.glowMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: this._lightCol },
        uStrength: { value: 0.85 },
        uSize: { value: new THREE.Vector2(OW, OH) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uStrength;
        uniform vec2 uSize;
        varying vec2 vUv;
        ${HoloFireplace.GLSL_COMMON}
        void main() {
          vec2 p = vec2((vUv.x - 0.5) * uSize.x, vUv.y * uSize.y);
          float r = length(vec2(p.x * 0.92, (p.y - 0.14) * 1.25));
          float g = exp(-r * r * 2.2);
          g *= 0.62 + 0.72 * fbm(vec2(p.x * 2.0, p.y * 1.5 - uTime * 0.65));
          g *= smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x)) * (1.0 - smoothstep(0.75, 1.0, vUv.y));
          gl_FragColor = vec4(uColor, g * uStrength);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(OW, OH), this.glowMat);
    glow.position.set(0, OH / 2, -D + 0.012);
    glow.renderOrder = 2;
    g.add(glow);

    this.rootGroup.add(g);
  }

  _buildStoneSurround(THREE) {
      const { OW, OH, PW, LH, SD } = this.dim;
      const g = new THREE.Group();
      g.name = 'SculptedStoneSurround';
      const totalW = OW + 2 * PW;
      const mortarMat = new THREE.MeshStandardMaterial({ color: 0x181513, roughness: 0.98, metalness: 0.02 });
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.62, metalness: 0.65 });
      const gap = 0.010;

      // Gentle segmental arch geometry above the opening
      const springY = OH - 0.12;
      const crownY = OH + 0.04;
      const halfSpan = OW * 0.5;
      const rise = crownY - springY;
      const R = (halfSpan * halfSpan + rise * rise) / (2 * rise);
      const cy = crownY - R;
      const thetaMax = Math.atan2(halfSpan, R - rise);
      const archThick = LH * 0.92;
      const topWallY = crownY + archThick + 0.015;

      // Recessed mortar backing behind left & right piers (up to full lintel top)
      const mortarL = new THREE.Mesh(new THREE.BoxGeometry(PW - 0.016, topWallY, SD - 0.02), mortarMat);
      mortarL.position.set(-(OW / 2 + PW / 2), topWallY / 2, SD / 2 - 0.012);
      const mortarR = mortarL.clone();
      mortarR.position.x = (OW / 2 + PW / 2);
      g.add(mortarL, mortarR);

      // Arched spandrel mortar & cast-iron surround plate so firebox corners never peek out below the arch
      const spShape = new THREE.Shape();
      spShape.moveTo(-(halfSpan + 0.03), springY - 0.02);
      spShape.lineTo(-(halfSpan + 0.03), topWallY - 0.02);
      spShape.lineTo((halfSpan + 0.03), topWallY - 0.02);
      spShape.lineTo((halfSpan + 0.03), springY - 0.02);
      const arcPts = 28;
      for (let i = 0; i <= arcPts; i++) {
        const a = thetaMax - (i / arcPts) * (thetaMax * 2);
        spShape.lineTo(Math.sin(a) * (R - 0.004), cy + Math.cos(a) * (R - 0.004));
      }
      spShape.closePath();
      const spandrelMesh = new THREE.Mesh(new THREE.ShapeGeometry(spShape), ironMat);
      spandrelMesh.position.set(0, 0, SD * 0.25);
      g.add(spandrelMesh);

      // 5-course staggered 3D stone blocks on Left and Right piers
      const courses = 5;
      const ch = topWallY / courses;
      let seed = 1.0;
      for (const side of [-1, 1]) {
        const pierCx = side * (OW / 2 + PW / 2);
        for (let r = 0; r < courses; r++) {
          const y = (r + 0.5) * ch;
          const split = (r % 2 === 0) ? 0.58 : 0.42;
          const w1 = PW * split - gap;
          const w2 = PW * (1 - split) - gap;
          const x1 = pierCx - PW / 2 + w1 / 2 + gap * 0.25;
          const x2 = pierCx + PW / 2 - w2 / 2 - gap * 0.25;

          const b1 = this._makeSculptedStone(w1, ch - gap, SD, seed++, 0.84 + (r % 3) * 0.09);
          b1.position.set(x1, y, SD / 2);
          const b2 = this._makeSculptedStone(w2, ch - gap, SD, seed++, 0.96 - (r % 2) * 0.10);
          b2.position.set(x2, y, SD / 2);
          g.add(b1, b2);
        }
      }

      // 7 Tapered Arch Voussoirs + Proud Central Keystone (cleanly above arch soffit—zero intersecting bars!)
      const voussoirCount = 7;
      const dTheta = (thetaMax * 2) / voussoirCount;
      for (let i = 0; i < voussoirCount; i++) {
        const isKey = (i === 3);
        const ang = -thetaMax + (i + 0.5) * dTheta;
        const h = isKey ? archThick + 0.036 : archThick;
        const rIn = isKey ? R - 0.006 : R;
        const rMid = rIn + h * 0.5;
        const wIn = 2 * rIn * Math.sin(dTheta * 0.5) - 0.009;
        const wOut = 2 * (rIn + h) * Math.sin(dTheta * 0.5) - 0.009;
        const stoneD = isKey ? SD + 0.022 : SD + 0.004;

        const vStone = this._makeSculptedStone(wOut, h, stoneD, seed++, isKey ? 1.06 : (0.88 + (i % 2) * 0.07), wIn);
        vStone.position.set(Math.sin(ang) * rMid, cy + Math.cos(ang) * rMid, SD / 2 + (isKey ? 0.011 : 0.002));
        vStone.rotation.z = -ang;
        g.add(vStone);
      }

      // Slimmer 4-slab dressed Stone Hearth Apron at base
      const apronW = totalW + 0.20;
      const slabW = apronW / 4;
      for (let i = 0; i < 4; i++) {
        const sx = -apronW / 2 + (i + 0.5) * slabW;
        const slab = this._makeSculptedStone(slabW - gap * 0.7, 0.075, 0.38, seed++, 0.87 + (i % 2) * 0.07);
        slab.position.set(sx, -0.0375, 0.16);
        g.add(slab);
      }

      // Sleek Oiled Walnut & Brass Mantel Shelf sitting cleanly above the Keystone
      const mantelY = topWallY + 0.038;
      const mantel = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.26, 0.068, 0.26), this.woodMat);
      mantel.position.set(0, mantelY, 0.10);
      const mantelTrim = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.27, 0.010, 0.012), this.brassMat);
      mantelTrim.position.set(0, mantelY, 0.232);
      g.add(mantel, mantelTrim);

      for (const sx of [-(OW / 2 + PW * 0.52), (OW / 2 + PW * 0.52)]) {
        const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.11, 0.09), this.gunmetalMat);
        corbel.position.set(sx, mantelY - 0.085, SD + 0.028);
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.010, 12, 10), this.brassMat);
        stud.position.set(sx, mantelY - 0.070, SD + 0.074);
        g.add(corbel, stud);
      }

      // Clean vertical inner gunmetal jamb trims up to springY (stops below the arch!)
      const frameT = 0.026;
      const frameL = new THREE.Mesh(new THREE.BoxGeometry(frameT, springY, 0.016), this.gunmetalMat);
      frameL.position.set(-(OW / 2 + frameT / 2), springY / 2, SD + 0.006);
      const frameR = frameL.clone();
      frameR.position.x = OW / 2 + frameT / 2;
      g.add(frameL, frameR);

      // Subtle recessed inner reveal LED edge strips along vertical jambs (never cuts across arch!)
      const ledL = new THREE.Mesh(new THREE.BoxGeometry(0.010, springY - 0.02, 0.010), this.ledMat);
      ledL.position.set(-(OW / 2 - 0.009), springY / 2, SD - 0.014);
      const ledR = ledL.clone();
      ledR.position.x = OW / 2 - 0.009;
      g.add(ledL, ledR);

      // Wrought-Iron & Brass Fireplace Poker leaning naturally against the right stone pier
      const poker = new THREE.Group();
      poker.name = 'FireplacePoker';
      const shaftLen = 0.86;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0078, shaftLen, 10), ironMat);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.028, 12), this.brassMat);
      collar.position.y = shaftLen * 0.28;
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.009, 0.14, 14), this.brassMat);
      handle.position.y = shaftLen * 0.42;
      const pommel = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 10, 20), this.brassMat);
      pommel.position.y = shaftLen * 0.5 + 0.012;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.065, 8), ironMat);
      tip.rotation.x = Math.PI;
      tip.position.y = -shaftLen * 0.5 - 0.028;
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 8, 14, Math.PI * 0.85), ironMat);
      hook.position.set(0.022, -shaftLen * 0.5 + 0.02, 0);
      hook.rotation.z = -Math.PI * 0.65;
      poker.add(shaft, collar, handle, pommel, tip, hook);

      // Lean poker from hearth apron up against the right stone pier
      poker.position.set(OW / 2 + PW * 0.42, 0.42, SD + 0.095);
      poker.rotation.set(-0.22, -0.18, 0.11);
      g.add(poker);

      // Tactile Steampunk Hearth Control Pod tucked cleanly on left front apron corner
      if (this.options.controlPodVisible) {
        const pod = this._buildControlPod(THREE);
        pod.position.set(-(OW / 2 + PW * 0.48), 0.008, 0.25);
        g.add(pod);
      }

      g.visible = Boolean(this.params.showStoneSurround);
      this.stoneSurroundGroup = g;
      this.rootGroup.add(g);
    }
  _buildControlPod(THREE) {
    const pod = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.020, 0.072), this.gunmetalMat);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.188, 0.012, 0.078), this.brassMat);
    rim.position.y = -0.002;
    pod.add(rim, base);

    const reg = (mesh, action, label) => {
      mesh.userData.hearthAction = action;
      mesh.userData.hearthLabel = label;
      this._baseButtons.push(mesh);
      return mesh;
    };

    const pwrBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.020, 0.008, 20), this.brassMat);
    pwrBezel.position.set(-0.052, 0.012, 0);
    reg(pwrBezel, 'toggle', 'Ignite / Extinguish');
    this._powerBtnLedMat = new THREE.MeshStandardMaterial({
      color: 0xff8822, emissive: 0xff5500, emissiveIntensity: 1.0, roughness: 0.2
    });
    const pwrDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.0135, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      this._powerBtnLedMat
    );
    pwrDome.position.set(-0.052, 0.014, 0);
    pwrDome.userData.restY = 0.014;
    reg(pwrDome, 'toggle', 'Ignite / Extinguish');
    pod.add(pwrBezel, pwrDome);

    const modeBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.008, 20), this.copperMat);
    modeBezel.position.set(0.0, 0.012, 0);
    reg(modeBezel, 'nextPreset', 'Next Fire Style');
    const modeDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.0115, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.85, roughness: 0.2 })
    );
    modeDome.position.set(0.0, 0.014, 0);
    modeDome.userData.restY = 0.014;
    reg(modeDome, 'nextPreset', 'Next Fire Style');
    pod.add(modeBezel, modeDome);

    const flarePlate = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.010, 0.030), this.brassMat);
    flarePlate.position.set(0.052, 0.013, 0);
    flarePlate.userData.restY = 0.013;
    reg(flarePlate, 'flare', 'Flare / Stoke');
    pod.add(flarePlate);

    return pod;
  }

  _buildHearthFuel(THREE) {
      const centerZ = -0.33;
      const grateGrp = new THREE.Group();
      grateGrp.position.set(0, 0, centerZ);

      // Wrought-iron & brass hearth grate / andirons
      for (const sx of [-0.34, 0.34]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.36), this.gunmetalMat);
        rail.position.set(sx, 0.036, 0);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.14, 14), this.gunmetalMat);
        post.position.set(sx, 0.075, 0.17);
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.023, 14, 12), this.brassMat);
        finial.position.set(sx, 0.150, 0.17);
        grateGrp.add(rail, post, finial);
      }
      for (let i = -2; i <= 2; i++) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.84, 10), this.gunmetalMat);
        bar.rotation.z = Math.PI * 0.5;
        bar.position.set(0, 0.044, i * 0.065);
        grateGrp.add(bar);
      }
      this.rootGroup.add(grateGrp);

      // 16 scattered 3D glowing charcoal chunks sitting naturally under the logs & grate
      this.coalMats = [];
      const coalGrp = new THREE.Group();
      coalGrp.position.set(0, 0, centerZ);
      for (let i = 0; i < 16; i++) {
        const r = 0.024 + Math.random() * 0.024;
        const geo = new THREE.DodecahedronGeometry(r, 1);
        const pa = geo.attributes.position;
        for (let v = 0; v < pa.count; v++) {
          const s = 0.78 + Math.sin(v * 3.7 + i * 2.1) * 0.24;
          pa.setXYZ(v, pa.getX(v) * s * 1.2, pa.getY(v) * s * 0.65, pa.getZ(v) * s);
        }
        geo.computeVertexNormals();
        const mat = new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uSeed: { value: i * 1.93 },
            uColorLow: { value: this._emberLow },
            uColorHigh: { value: this._lightCol },
            uGlow: { value: 1.0 },
            uPower: { value: 1.0 },
            uFlare: { value: 0.0 }
          },
          vertexShader: `
            varying vec3 vNormal;
            varying vec3 vLocal;
            void main() {
              vLocal = position;
              vNormal = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform float uTime;
            uniform float uSeed;
            uniform vec3 uColorLow;
            uniform vec3 uColorHigh;
            uniform float uGlow;
            uniform float uPower;
            uniform float uFlare;
            varying vec3 vNormal;
            varying vec3 vLocal;
            ${HoloFireplace.GLSL_COMMON}
            void main() {
              float n = fbm(vLocal.xz * 75.0 + vec2(uSeed, uSeed * 1.7));
              float crack = smoothstep(0.42, 0.75, n);
              float pulse = 0.65 + 0.35 * sin(uTime * 2.4 + uSeed * 3.0);
              float topMask = smoothstep(0.55, -0.5, vNormal.y);
              float heat = crack * (0.35 + topMask * 0.75) * pulse * (0.3 + uPower * 0.8 + uFlare * 0.6) * uGlow;
              vec3 charCol = vec3(0.025, 0.022, 0.022);
              vec3 glowCol = mix(uColorLow, uColorHigh, clamp(heat, 0.0, 1.0)) * (1.2 + heat * 1.6);
              gl_FragColor = vec4(charCol + glowCol * clamp(heat * 1.35, 0.0, 1.4), 1.0);
            }
          `,
          toneMapped: false
        });
        const chunk = new THREE.Mesh(geo, mat);
        const ang = (i / 16) * Math.PI * 2 + Math.random() * 0.5;
        const rad = 0.08 + Math.random() * 0.28;
        chunk.position.set(Math.cos(ang) * rad * 1.25, 0.016 + Math.random() * 0.012, Math.sin(ang) * rad * 0.45);
        chunk.rotation.set(Math.random() * 2, Math.random() * 3, Math.random() * 2);
        coalGrp.add(chunk);
        this.coalMats.push(mat);
      }
      this.rootGroup.add(coalGrp);

      // Rich Procedural Oak Bark Texture for Realistic Split Firewood Logs
      const barkCv = document.createElement('canvas');
      barkCv.width = 512; barkCv.height = 512;
      const bctx = barkCv.getContext('2d');
      bctx.fillStyle = '#241811';
      bctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 240; i++) {
        const x = Math.random() * 512;
        const light = Math.random() < 0.38;
        bctx.strokeStyle = light ? 'rgba(92, 66, 46, 0.42)' : 'rgba(10, 7, 5, 0.65)';
        bctx.lineWidth = 1.2 + Math.random() * 4.5;
        bctx.beginPath();
        bctx.moveTo(x, 0);
        for (let y = 0; y <= 512; y += 20) {
          bctx.lineTo(x + Math.sin(y * 0.035 + i) * 5 + (Math.random() - 0.5) * 3, y);
        }
        bctx.stroke();
      }
      // Wood knots & moss/ash flecks
      for (let k = 0; k < 14; k++) {
        const kx = Math.random() * 512, ky = Math.random() * 512;
        const kr = 8 + Math.random() * 16;
        const rg = bctx.createRadialGradient(kx, ky, 2, kx, ky, kr);
        rg.addColorStop(0, 'rgba(12, 8, 6, 0.85)');
        rg.addColorStop(0.65, 'rgba(68, 48, 34, 0.5)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        bctx.fillStyle = rg;
        bctx.fillRect(kx - kr, ky - kr, kr * 2, kr * 2);
      }
      const barkTex = new THREE.CanvasTexture(barkCv);
      barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping;
      if (THREE.SRGBColorSpace) barkTex.colorSpace = THREE.SRGBColorSpace;
      this._textures.push(barkTex);

      // Charred Split Firewood Logs
      const logsGrp = new THREE.Group();
      logsGrp.position.set(0, 0, centerZ);
      this.logMats = [];
      const makeLogMat = (seed) => {
        const mat = new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uSeed: { value: seed },
            uBarkMap: { value: barkTex },
            uPower: { value: 1.0 },
            uGlow: { value: 1.0 },
            uFlare: { value: 0.0 },
            uColorLow: { value: this._emberLow },
            uColorHigh: { value: this._lightCol },
            uScan: { value: 0.0 }
          },
          vertexShader: `
            varying vec3 vNormal;
            varying vec3 vLocal;
            varying vec3 vWorld;
            varying vec2 vUv;
            varying float vSplitMask;
            void main() {
              vUv = uv;
              vLocal = position;
              // Detect split-wood flat face vs outer bark
              vSplitMask = smoothstep(0.02, 0.05, position.x);
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWorld = wp.xyz;
              vNormal = normalize(mat3(modelMatrix) * normal);
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `,
          fragmentShader: `
            uniform float uTime;
            uniform float uSeed;
            uniform sampler2D uBarkMap;
            uniform float uPower;
            uniform float uGlow;
            uniform float uFlare;
            uniform vec3 uColorLow;
            uniform vec3 uColorHigh;
            uniform float uScan;
            varying vec3 vNormal;
            varying vec3 vLocal;
            varying vec3 vWorld;
            varying vec2 vUv;
            varying float vSplitMask;
            ${HoloFireplace.GLSL_COMMON}
            void main() {
              vec3 barkSample = texture2D(uBarkMap, vec2(vUv.x * 2.0 + uSeed * 0.13, vUv.y * 1.4)).rgb;
              float grain = vnoise(vec2(vLocal.y * 28.0 + uSeed, vLocal.z * 48.0));
              float splitWood = mix(0.24, 0.36, grain);
              vec3 heartwood = vec3(splitWood * 1.05, splitWood * 0.72, splitWood * 0.44);

              // End-grain growth rings on ends of the log
              float endProx = smoothstep(0.22, 0.36, abs(vLocal.y));
              float ring = 0.5 + 0.5 * sin(length(vLocal.xz) * 165.0 + vnoise(vLocal.xz * 24.0) * 4.0);
              vec3 endCol = mix(vec3(0.28, 0.19, 0.11), vec3(0.10, 0.07, 0.05), ring);

              vec3 woodBase = mix(barkSample, heartwood, vSplitMask * 0.55);
              woodBase = mix(woodBase, endCol, endProx * 0.65);

              // Charring & incandescent ember cracks concentrated near the fire core & underside
              float charNoise = fbm(vec2(vLocal.y * 12.0 + uSeed * 1.7, atan(vLocal.z, vLocal.x) * 6.0));
              float crack = fbm(vec2(vLocal.y * 22.0 + uSeed * 2.9, atan(vLocal.z, vLocal.x) * 13.0));
              float fissure = smoothstep(0.44, 0.74, crack) * smoothstep(0.32, 0.68, charNoise);

              float heatZone = clamp(0.68 - vNormal.y * 0.52 + (1.0 - smoothstep(0.0, 0.36, abs(vLocal.y))) * 0.38, 0.0, 1.0);
              float pulse = 0.70 + 0.30 * sin(uTime * 2.7 + uSeed * 4.0 + vLocal.y * 8.0);
              float ember = fissure * heatZone * pulse * (0.24 + uPower * 0.96 + uFlare * 0.68) * uGlow;

              // Darken charred areas before adding ember glow
              woodBase *= mix(1.0, 0.18, heatZone * 0.78);
              vec3 fireFill = uColorHigh * max(0.0, dot(vNormal, normalize(vec3(0.0, 0.85, 0.45)))) * 0.32 * uPower;
              vec3 crackCol = mix(uColorLow, uColorHigh, clamp(ember * 1.35, 0.0, 1.0)) * (1.45 + ember * 1.85);
              vec3 col = woodBase + fireFill + crackCol * clamp(ember * 1.4, 0.0, 1.0);

              if (uScan > 0.02) {
                float fresnel = pow(max(0.0001, 1.0 - abs(dot(normalize(vNormal), normalize(cameraPosition - vWorld)))), 2.3);
                col += uColorHigh * fresnel * uScan * 0.75;
              }
              gl_FragColor = vec4(col, 1.0);
            }
          `,
          toneMapped: false
        });
        this.logMats.push(mat);
        return mat;
      };

      const logDefs = [
        { r: 0.072, len: 0.86, pos: [-0.04, 0.088,  0.04], rot: [ 0.04,  0.14, Math.PI * 0.5 + 0.02], seed: 1.1, split: true,  bend: 0.022 },
        { r: 0.066, len: 0.80, pos: [ 0.06, 0.084, -0.09], rot: [-0.05, -0.18, Math.PI * 0.5 - 0.03], seed: 2.7, split: false, bend: -0.018 },
        { r: 0.058, len: 0.70, pos: [-0.15, 0.156, -0.02], rot: [ 0.22,  0.40, Math.PI * 0.5 - 0.24], seed: 4.3, split: true,  bend: 0.016 },
        { r: 0.054, len: 0.64, pos: [ 0.16, 0.162, -0.01], rot: [-0.18, -0.44, Math.PI * 0.5 + 0.25], seed: 6.1, split: true,  bend: -0.015 },
        { r: 0.048, len: 0.56, pos: [ 0.01, 0.194, -0.04], rot: [ 0.14, -0.12, Math.PI * 0.5 + 0.14], seed: 8.4, split: false, bend: 0.020 },
        { r: 0.036, len: 0.46, pos: [-0.24, 0.135,  0.06], rot: [-0.26,  0.30, Math.PI * 0.5 - 0.42], seed: 9.7, split: true,  bend: 0.012 }
      ];
      for (const d of logDefs) {
        const geo = new THREE.CylinderGeometry(d.r * 0.84, d.r, d.len, 22, 12);
        const pa = geo.attributes.position;
        for (let i = 0; i < pa.count; i++) {
          let px = pa.getX(i), py = pa.getY(i), pz = pa.getZ(i);
          const yn = py / (d.len * 0.5); // -1 .. +1 along length
          const ang = Math.atan2(pz, px);

          // Deep bark ridges + knot swellings
          const barkRidge = 1.0 + 0.11 * Math.sin(ang * 7.0 + py * 6.0 + d.seed)
                                + 0.05 * Math.cos(ang * 13.0 - py * 11.0 + d.seed * 2.0);
          const knot = Math.exp(-Math.pow((yn - 0.25) * 4.5, 2)) * Math.max(0, Math.cos(ang - d.seed)) * 0.016;
          px = px * barkRidge + Math.cos(ang) * knot;
          pz = pz * barkRidge + Math.sin(ang) * knot;

          // Split-firewood flat heartwood chord
          if (d.split && px > d.r * 0.22) {
            px = d.r * 0.22 + (px - d.r * 0.22) * 0.12;
          }

          // Jagged axe-chopped ends + natural crooked trunk bend
          if (Math.abs(yn) > 0.82) {
            py += Math.sin(ang * 3.0 + d.seed) * 0.018 * (Math.abs(yn) - 0.82) * 4.0;
          }
          px += Math.cos(yn * Math.PI * 0.5) * d.bend;
          pz += Math.sin(yn * Math.PI) * d.bend * 0.7;

          pa.setXYZ(i, px, py, pz);
        }
        geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, makeLogMat(d.seed));
        m.position.set(...d.pos);
        m.rotation.set(...d.rot);
        logsGrp.add(m);
      }
      this.logsGroup = logsGrp;
      this.rootGroup.add(logsGrp);

      // Cyber-Steampunk Emitter Coils (for Holo / Plasma modes or user choice)
      const coilsGrp = new THREE.Group();
      coilsGrp.position.set(0, 0, centerZ);
      this.coilGlowMats = [];
      for (let i = -1; i <= 1; i++) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.78, 20), this.gunmetalMat);
        bar.rotation.z = Math.PI * 0.5;
        bar.position.set(0, 0.088 + (i === 0 ? 0.026 : 0), i * 0.095);
        coilsGrp.add(bar);

        const coreMat = new THREE.MeshStandardMaterial({
          color: 0xffffff, emissive: 0x00f2fe, emissiveIntensity: 1.5, roughness: 0.15, toneMapped: false
        });
        this.coilGlowMats.push(coreMat);

        for (let k = -2; k <= 2; k++) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.007, 12, 24), this.copperMat);
          ring.rotation.y = Math.PI * 0.5;
          ring.position.set(k * 0.15, bar.position.y, bar.position.z);
          const slit = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0045, 10, 24), coreMat);
          slit.rotation.y = Math.PI * 0.5;
          slit.position.set(k * 0.15 + 0.035, bar.position.y, bar.position.z);
          coilsGrp.add(ring, slit);
        }
      }
      this.coilsGroup = coilsGrp;
      this.rootGroup.add(coilsGrp);
    }
  _createFlameMaterial(def, w, h) {
    const THREE = this.THREE;
    const v3 = () => ({ value: new THREE.Vector3() });
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSeed: { value: def.seed },
        uSize: { value: new THREE.Vector2(w, h) },
        uHeight: { value: 0.65 },
        uTurb: { value: 0.6 },
        uSpeed: { value: 1.0 },
        uFreq: { value: def.freq },
        uGain: { value: 1.0 },
        uPower: { value: 1.0 },
        uLayerAlpha: { value: def.alpha },
        uIsAdditive: { value: def.add ? 1.0 : 0.0 },
        uRainbow: { value: 0.0 },
        uRainbowSpan: { value: 0.5 },
        uHueBase: { value: 0.0 },
        uScan: { value: 0.0 },
        uGlitch: { value: 0.0 },
        uContour: { value: 0.0 },
        uVeins: { value: 0.0 },
        uPal0: v3(), uPal1: v3(), uPal2: v3(), uPal3: v3()
      },
      vertexShader: `
        uniform float uTime;
        uniform float uSeed;
        uniform float uSpeed;
        uniform float uTurb;
        uniform float uGlitch;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float t = uTime * (1.1 + uSpeed * 0.85);
          float swayMask = pow(max(0.0001, uv.y), 1.35);
          float billowX = sin(uv.y * 5.0 - t * 2.2 + uSeed * 6.28) * 0.042 * uTurb;
          float billowZ = cos(uv.y * 4.2 - t * 1.8 + uSeed * 9.13) * 0.032 * uTurb;
          float jitter = uGlitch * 0.010 * sin(pos.y * 80.0 + uTime * 46.0 + uSeed * 12.0);
          pos.x += (billowX + jitter) * swayMask;
          pos.z += billowZ * swayMask;
          vec4 wp = modelMatrix * vec4(pos, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uSeed;
        uniform vec2  uSize;
        uniform float uHeight;
        uniform float uTurb;
        uniform float uSpeed;
        uniform float uFreq;
        uniform float uGain;
        uniform float uPower;
        uniform float uLayerAlpha;
        uniform float uIsAdditive;
        uniform float uRainbow;
        uniform float uRainbowSpan;
        uniform float uHueBase;
        uniform float uScan;
        uniform float uGlitch;
        uniform float uContour;
        uniform float uVeins;
        uniform vec3 uPal0;
        uniform vec3 uPal1;
        uniform vec3 uPal2;
        uniform vec3 uPal3;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        ${HoloFireplace.GLSL_COMMON}

        vec3 ramp4(float c) {
          c = clamp(c, 0.0, 1.0);
          float s = c * 3.0;
          vec3 col = mix(uPal0, uPal1, clamp(s, 0.0, 1.0));
          col = mix(col, uPal2, clamp(s - 1.0, 0.0, 1.0));
          col = mix(col, uPal3, clamp(s - 2.0, 0.0, 1.0));
          return col;
        }

        float tongues(float x, float t, float seed) {
          float acc = 0.0;
          for (int i = 0; i < 5; i++) {
            float fi = float(i);
            float cx = (fi - 2.0) * 0.24 + 0.11 * sin(t * (0.52 + 0.13 * fi) + fi * 2.3 + seed * 5.0);
            float amp = 0.56 + 0.44 * sin(t * (1.12 + 0.27 * fi) + fi * 1.9 + seed * 3.1);
            float wd = 0.19 + 0.055 * sin(fi * 1.7 + seed);
            float dx = (x - cx) / wd;
            acc = max(acc, amp * exp(-dx * dx));
          }
          return acc;
        }

        void main() {
          float wx = (vUv.x - 0.5) * uSize.x;
          float wy = vUv.y * uSize.y;
          float t = uTime * uSpeed;

          if (uGlitch > 0.001) {
            float band = floor(wy * 26.0);
            float tick = floor(uTime * 8.5);
            float r = hash21(vec2(band, tick + uSeed * 13.0));
            float tear = step(0.955, r) * (hash21(vec2(band + 7.0, tick)) - 0.5);
            wx += tear * 0.42 * uGlitch;
          }

          float h = wy / max(0.06, uHeight);

          vec2 sp = vec2(wx * 2.2 * uFreq + uSeed * 11.0, wy * 1.7 * uFreq - t * 1.25);
          float tw = fbm(sp) - 0.5;
          float tw2 = fbm(sp * 1.9 + vec2(5.3, -t * 0.9)) - 0.5;
          float x2 = wx + (tw * 0.55 + tw2 * 0.25) * uTurb * (0.12 + h * 0.88);

          float reach = tongues(x2, t * 0.9, uSeed);
          float d = reach - h;

          vec2 np = vec2(x2 * 4.2 * uFreq + uSeed * 7.0, wy * 3.4 * uFreq - t * 2.55);
          float n1 = fbm(np);
          float n2 = fbm(np * 2.1 + vec2(n1 * 2.2, -t * 1.7));
          float detail = mix(n1, n2, 0.55);
          float body = d * 1.55 + (detail - 0.5) * (0.55 + h * 1.32) * (0.6 + 0.8 * uTurb);

          float heat = smoothstep(0.0, 0.70, body);
          float c = clamp(body * 0.62 + 0.06 - h * 0.30, 0.0, 1.0);
          vec3 col = ramp4(c);

          if (uRainbow > 0.001) {
            float hue = uHueBase + h * uRainbowSpan + wx * 0.24 - uTime * 0.11 + (detail - 0.5) * 0.36;
            vec3 rb = hsv2rgb(vec3(fract(hue), 0.92 - c * 0.42, 0.58 + c * 0.72));
            col = mix(col, rb, uRainbow);
          }

          // Luminous flowing contour ribbons ("flurry" silk waves)
          if (uContour > 0.001) {
            float lines = pow(max(0.0001, 1.0 - abs(fract(body * 6.5 - uTime * 0.16) - 0.5) * 2.0), 14.0);
            col += (col * 0.65 + 0.25) * lines * uContour * 1.65 * smoothstep(0.02, 0.20, heat);
          }

          // Horizontal holographic CRT scanlines + rolling sync bar
          if (uScan > 0.001) {
            float sl = 0.5 + 0.5 * sin(wy * 480.0 - uTime * 7.5);
            float roll = exp(-pow((fract(h * 0.55 - uTime * 0.24) - 0.5) * 6.0, 2.0));
            col *= mix(1.0, 0.42 + 0.76 * sl, uScan);
            col += col * roll * uScan * 0.55;
          }

          // Electric plasma veins racing up the flame
          if (uVeins > 0.001) {
            float rn = vnoise(np * 1.6 + vec2(0.0, -t * 3.2) + n1 * 3.0);
            float vein = pow(max(0.0001, 1.0 - abs(rn * 2.0 - 1.0)), 8.0) * smoothstep(-0.28, 0.25, body);
            col += mix(uPal2, uPal3, 0.7) * vein * uVeins * 2.3;
            heat = clamp(heat + vein * uVeins * 0.9, 0.0, 1.0);
          }

          float edge = smoothstep(0.0, 0.06, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y))
                     * smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));
          float alpha = clamp(heat * edge * uLayerAlpha * uPower, 0.0, 0.96);
          alpha *= 1.0 - 0.32 * uContour;
          col *= uGain * (0.76 + 0.58 * c);

          if (alpha < 0.004) discard;
          if (uIsAdditive > 0.5) {
            gl_FragColor = vec4(col * alpha, 1.0);
          } else {
            gl_FragColor = vec4(col, alpha * 0.75);
          }
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: def.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      side: THREE.DoubleSide,
      toneMapped: false
    });
  }

  _buildFlames(THREE) {
    const { OW, OH } = this.dim;
    const Hh = OH - 0.05;
    this.dim.Hh = Hh;

    const grp = new THREE.Group();
    grp.position.set(0, 0.055, -0.33);

    // 9 curved & cross-angled volumetric flame sheets (alpha body + glowing additive inner cores)
    const defs = [
      { x:  0.00, z: -0.10, rotY:  0.04, curve: 0.09, wMul: 0.92, hMul: 1.00, seed: 0.0, freq: 0.85, alpha: 0.54, sMul: 0.86, add: false, order: 3 },
      { x: -0.02, z:  0.00, rotY: -0.05, curve: 0.08, wMul: 0.88, hMul: 0.96, seed: 2.1, freq: 0.95, alpha: 0.50, sMul: 0.94, add: false, order: 4 },
      { x:  0.02, z:  0.08, rotY:  0.05, curve: 0.06, wMul: 0.82, hMul: 0.86, seed: 4.9, freq: 1.10, alpha: 0.44, sMul: 1.04, add: false, order: 5 },

      { x:  0.00, z: -0.05, rotY:  0.00, curve: 0.10, wMul: 0.90, hMul: 1.02, seed: 3.7, freq: 1.00, alpha: 0.76, sMul: 1.00, add: true,  order: 6 },
      { x: -0.04, z:  0.03, rotY:  0.22, curve: 0.08, wMul: 0.80, hMul: 0.92, seed: 5.4, freq: 1.15, alpha: 0.62, sMul: 1.08, add: true,  order: 7 },
      { x:  0.04, z:  0.03, rotY: -0.22, curve: 0.08, wMul: 0.80, hMul: 0.92, seed: 7.9, freq: 1.25, alpha: 0.62, sMul: 1.14, add: true,  order: 7 },

      // Steep cross-angled sheets so side-angle views keep full 3D depth
      { x: -0.09, z:  0.00, rotY:  0.90, curve: 0.05, wMul: 0.64, hMul: 0.88, seed: 9.2, freq: 1.12, alpha: 0.48, sMul: 1.05, add: true,  order: 8 },
      { x:  0.09, z:  0.00, rotY: -0.90, curve: 0.05, wMul: 0.64, hMul: 0.88, seed: 11.1,freq: 1.12, alpha: 0.48, sMul: 1.05, add: true,  order: 8 },

      // Low bright core near the logs
      { x:  0.00, z:  0.04, rotY:  0.00, curve: 0.05, wMul: 0.76, hMul: 0.62, seed: 6.3, freq: 1.32, alpha: 0.72, sMul: 1.22, add: true,  order: 9 }
    ];

    this.flameLayers = defs.map((d) => {
      const w = OW * d.wMul;
      const geo = new THREE.PlaneGeometry(w, Hh, 16, 26);
      geo.translate(0, Hh / 2, 0);
      const pa = geo.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        const px = pa.getX(i);
        const xn = px / (w * 0.5);
        pa.setZ(i, pa.getZ(i) - (xn * xn) * d.curve);
      }
      geo.computeVertexNormals();

      const mat = this._createFlameMaterial(d, w, Hh);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(d.x, 0, d.z);
      mesh.rotation.y = d.rotY;
      mesh.renderOrder = d.order;
      mesh.frustumCulled = false;
      grp.add(mesh);
      return { def: d, mesh, mat };
    });

    this.flameGroup = grp;
    this.rootGroup.add(grp);
  }

  _respawnSpark(p, initial) {
    const halfW = this.dim.OW * 0.42;
    p.x = (Math.random() * 2 - 1) * halfW;
    p.y = 0.06 + Math.random() * 0.14;
    p.z = -0.14 - Math.random() * 0.34;
    p.vy = (0.34 + Math.random() * 0.88) * (1 + this._flare * 0.75);
    p.vx = (Math.random() - 0.5) * 0.18;
    p.vz = (Math.random() - 0.5) * 0.07;
    p.maxLife = 1.0 + Math.random() * 2.4;
    p.life = initial ? Math.random() * p.maxLife : 0;
    if (initial) p.y += p.vy * p.life * 0.7;
    p.size = 0.011 + Math.random() * 0.024;
    p.phase = Math.random() * Math.PI * 2;
    p.sway = 0.06 + Math.random() * 0.22;
  }

  _buildSparks(THREE) {
    const N = 360;
    const pos = new Float32Array(N * 3);
    const size = new Float32Array(N);
    const col = new Float32Array(N * 3);
    const data = [];
    for (let i = 0; i < N; i++) {
      const p = {};
      this._respawnSpark(p, true);
      data.push(p);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: 1.0 },
        uScale: { value: 1.0 },
        uStarMix: { value: 0.0 }
      },
      vertexShader: `
        uniform float uPixelRatio;
        uniform float uScale;
        attribute float aSize;
        attribute vec3 aColor;
        varying vec3 vColor;
        void main() {
          vColor = aColor;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(0.3, -mv.z);
          gl_PointSize = clamp(aSize * uScale * uPixelRatio * (880.0 / dist), 1.5, 46.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uStarMix;
        varying vec3 vColor;
        void main() {
          vec2 p = gl_PointCoord - vec2(0.5);
          float r = length(p) * 2.0;
          if (r > 1.0) discard;
          float core = exp(-r * r * 7.0);
          float halo = exp(-r * r * 2.1) * 0.38;
          float ax = abs(p.x), ay = abs(p.y);
          float star = (1.0 / (1.0 + ax * 22.0)) * (1.0 / (1.0 + ay * 4.2))
                     + (1.0 / (1.0 + ay * 22.0)) * (1.0 / (1.0 + ax * 4.2));
          float shape = mix(core + halo, core * 0.75 + halo * 0.3 + star * 0.65 * smoothstep(1.0, 0.55, r), uStarMix);
          gl_FragColor = vec4(vColor * shape, 1.0);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 10;
    this.rootGroup.add(pts);
    this.sparks = { count: N, pos, size, col, data, geo, mat, points: pts };
  }

  _buildPlasmaArcs(THREE) {
    const arcCount = 10;
    const arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(arcCount * 4 * 3), 3));
    this.arcMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(0.55, 2.2, 2.9),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });
    this.arcLine = new THREE.LineSegments(arcGeo, this.arcMat);
    this.arcLine.frustumCulled = false;
    this.arcLine.renderOrder = 11;
    this.rootGroup.add(this.arcLine);
  }

  _buildLights(THREE) {
    this.lightFront = new THREE.PointLight(0xff7a2a, 2.3, 7.2, 1.5);
    this.lightFront.position.set(0, 0.44, 0.44);
    this.lightInner = new THREE.PointLight(0xff7a2a, 1.6, 3.2, 1.2);
    this.lightInner.position.set(0, 0.40, -0.26);
    this.lightEmber = new THREE.PointLight(0xff3810, 0.85, 2.4, 1.6);
    this.lightEmber.position.set(0, 0.14, -0.28);
    this.rootGroup.add(this.lightFront, this.lightInner, this.lightEmber);
  }

  // ---------------------------------------------------------------------------
  // Pointer Interaction
  // ---------------------------------------------------------------------------
  _installPointerTrigger() {
    const dom = this.options.domElement || this.app?.renderer?.domElement;
    const cam = this.options.camera || this.app?.camera;
    if (!dom || !cam) return;
    const THREE = this.THREE;
    const rc = new THREE.Raycaster();
    let down = null;

    const ndc = (e) => {
      const r = dom.getBoundingClientRect();
      return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };

    const onMove = (e) => {
      if (!this.rootGroup || !this.rootGroup.visible || this._baseButtons.length === 0) return;
      rc.setFromCamera(ndc(e), cam);
      const hits = rc.intersectObjects(this._baseButtons, false);
      const hit = hits.length > 0 ? hits[0].object : null;
      if (hit !== this._hoveredBtn) {
        this._hoveredBtn = hit;
        dom.style.cursor = hit ? 'pointer' : '';
      }
    };

    const onDown = (e) => { if (e.button === 0) down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e) => {
      if (e.button !== 0 || !down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      down = null;
      if (dx * dx + dy * dy > 49 || !this.rootGroup || !this.rootGroup.visible) return;
      this.rootGroup.updateMatrixWorld(true);
      rc.setFromCamera(ndc(e), cam);

      if (this._baseButtons.length > 0) {
        const bHits = rc.intersectObjects(this._baseButtons, false);
        if (bHits.length > 0) {
          const btn = bHits[0].object;
          const act = btn.userData?.hearthAction;
          if (btn.userData?.restY !== undefined) {
            btn.position.y = btn.userData.restY - 0.004;
            setTimeout(() => {
              if (btn && btn.userData?.restY !== undefined) btn.position.y = btn.userData.restY;
            }, 150);
          }
          if (act === 'toggle') this.toggle();
          else if (act === 'nextPreset') this.nextPreset(1);
          else if (act === 'flare') this.flare(1);
          return;
        }
      }

      if (this._hit && rc.intersectObject(this._hit, false).length > 0) {
        this.flare(1);
      }
    };

    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointerup', onUp);
    this._cleanupClick = () => {
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointerup', onUp);
      if (this._hoveredBtn) dom.style.cursor = '';
    };
  }

  // ---------------------------------------------------------------------------
  // Per-frame Update
  // ---------------------------------------------------------------------------
  _updateSparks(dt, T) {
    const sp = this.sparks;
    if (!sp) return;
    const cur = this._cur;
    const N = sp.count;
    const frac = Math.min(1, cur.sparks * 0.34 * cur.power + this._flare * 0.38);
    const active = Math.floor(N * frac);
    const pos = sp.pos, siz = sp.size, col = sp.col, data = sp.data;
    const topY = this.dim.OH - 0.05;
    const halfW = this.dim.OW * 0.44;
    const swirlBoost = 1.0 + cur.turb * 0.8 + cur.contour * 0.6;

    for (let i = 0; i < N; i++) {
      const p = data[i];
      const i3 = i * 3;
      if (i >= active) {
        siz[i] = 0;
        col[i3] = col[i3 + 1] = col[i3 + 2] = 0;
        p.life = p.maxLife;
        continue;
      }
      p.life += dt;
      if (p.life >= p.maxLife || p.y > topY) this._respawnSpark(p, false);
      const k = p.life / p.maxLife;
      p.x += (p.vx + Math.sin(p.phase + p.life * 3.3) * p.sway * swirlBoost) * dt;
      p.z += (p.vz + Math.cos(p.phase + p.life * 2.9) * p.sway * 0.5 * swirlBoost) * dt;
      p.y += p.vy * dt * (1.0 - 0.42 * k) * (0.7 + cur.speed * 0.3);
      p.x = Math.max(-halfW, Math.min(halfW, p.x));

      const bright = Math.pow(Math.max(0, 1 - k), 1.2) * Math.min(1, k * 14) * (0.68 + 0.62 * Math.sin(T * 16 + p.phase * 3));
      this._sparkColor(1.0 - k * 0.85, k * 0.55 + p.phase * 0.025, this._cC);
      pos[i3] = p.x;
      pos[i3 + 1] = p.y;
      pos[i3 + 2] = p.z;
      col[i3] = this._cC.r * bright * 1.9;
      col[i3 + 1] = this._cC.g * bright * 1.9;
      col[i3 + 2] = this._cC.b * bright * 1.9;
      siz[i] = p.size * (0.5 + 0.85 * (1 - k));
    }
    sp.geo.attributes.position.needsUpdate = true;
    sp.geo.attributes.aSize.needsUpdate = true;
    sp.geo.attributes.aColor.needsUpdate = true;

    const renderer = this.options.renderer || this.app?.renderer;
    sp.mat.uniforms.uPixelRatio.value = renderer?.getPixelRatio?.() || 1.0;
    this.rootGroup.getWorldScale(this._tmpS);
    sp.mat.uniforms.uScale.value = this._tmpS.x;
    sp.mat.uniforms.uStarMix.value = Math.min(1.0, cur.scan * 0.9 + cur.contour * 0.9 + cur.rainbow * 0.7);
  }

  update(dtSec = 0.016) {
      if (!this.rootGroup) return;
      const dt = Math.min(0.1, Math.max(0.0001, dtSec));
      this._time += dt;
      const T = this._time;
      const cur = this._cur, tg = this._tgt, p = this.params;

      cur.power += ((this.enabled ? 1 : 0) - cur.power) * Math.min(1, dt * (this.enabled ? 2.1 : 1.5));
      if (!this.enabled && cur.power < 0.004) cur.power = 0;

      const k = 1 - Math.exp(-dt * (this._blendSpeed || 3.4));
      for (const key of HoloFireplace._NUM_KEYS) cur[key] += (tg[key] - cur[key]) * k;
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 3; j++) cur.stops[i][j] += (tg.stops[i][j] - cur.stops[i][j]) * k;
      }

      if (p.autoCycle && this.enabled) {
        this._autoTimer -= dt;
        if (this._autoTimer <= 0) {
          this.setPreset(this._presetIdx + 1, false, true);
        }
      }

      this._flare = Math.max(0, this._flare - dt * 0.65);
      const flare = this._flare;
      const power = cur.power;

      this._flicker += (0.78 + Math.random() * 0.44 - this._flicker) * Math.min(1, dt * 10);
      const fl = this._flicker * (0.94 + 0.06 * Math.sin(T * 7.3) * Math.sin(T * 3.1));

      this._ramp(0.08, this._emberLow);
      this._ramp(0.45, this._cA);
      if (cur.rainbow > 0.01) {
        this._cB.setHSL((((p.hue + T * 0.09) % 1) + 1) % 1, 0.9, 0.56);
        this._cA.lerp(this._cB, cur.rainbow);
      }
      this._lightCol.copy(this._cA);

      if (this._powerBtnLedMat) {
        if (this.enabled) {
          this._powerBtnLedMat.color.copy(this._lightCol);
          this._powerBtnLedMat.emissive.copy(this._lightCol);
          this._powerBtnLedMat.emissiveIntensity = 1.2 + Math.sin(T * 5.0) * 0.25;
        } else {
          this._powerBtnLedMat.color.setHex(0x64748b);
          this._powerBtnLedMat.emissive.setHex(0xd97706);
          this._powerBtnLedMat.emissiveIntensity = 0.25 + 0.25 * Math.sin(T * 2.5);
        }
      }

      const Hh = this.dim.Hh;
      const heightScale = cur.height * (0.12 + 0.88 * power) * (1 + 0.36 * flare);
      const st = cur.stops;
      for (const L of this.flameLayers) {
        const u = L.mat.uniforms;
        L.mesh.visible = power > 0.01;
        u.uTime.value = T;
        u.uHeight.value = Math.max(0.05, heightScale * Hh * L.def.hMul);
        u.uTurb.value = cur.turb;
        u.uSpeed.value = cur.speed * L.def.sMul;
        u.uGain.value = cur.gain * (1 + 0.44 * flare) * (0.9 + 0.2 * fl);
        u.uPower.value = Math.min(1, power * 1.15);
        u.uRainbow.value = cur.rainbow;
        u.uRainbowSpan.value = cur.span;
        u.uHueBase.value = p.hue;
        u.uScan.value = cur.scan;
        u.uGlitch.value = cur.glitch;
        u.uContour.value = cur.contour;
        u.uVeins.value = cur.veins;
        u.uPal0.value.set(st[0][0], st[0][1], st[0][2]);
        u.uPal1.value.set(st[1][0], st[1][1], st[1][2]);
        u.uPal2.value.set(st[2][0], st[2][1], st[2][2]);
        u.uPal3.value.set(st[3][0], st[3][1], st[3][2]);
      }

      if (this.glowMat) {
        this.glowMat.uniforms.uTime.value = T;
        this.glowMat.uniforms.uStrength.value = (0.10 + 0.82 * power) * (0.55 + 0.45 * Math.min(1.5, cur.height / 0.65)) * fl;
      }
      if (this.emberMat) {
        this.emberMat.uniforms.uTime.value = T;
        this.emberMat.uniforms.uGlow.value = cur.logGlow;
        this.emberMat.uniforms.uPower.value = power;
        this.emberMat.uniforms.uFlare.value = flare;
        this.emberMat.uniforms.uScan.value = cur.scan;
      }
      for (const cm of this.coalMats) {
        cm.uniforms.uTime.value = T;
        cm.uniforms.uGlow.value = cur.logGlow;
        cm.uniforms.uPower.value = power;
        cm.uniforms.uFlare.value = flare;
      }
      for (const lm of this.logMats) {
        lm.uniforms.uTime.value = T;
        lm.uniforms.uGlow.value = cur.logGlow;
        lm.uniforms.uPower.value = power;
        lm.uniforms.uFlare.value = flare;
        lm.uniforms.uScan.value = cur.scan;
      }
      this.coilGlowMats.forEach((cm, idx) => {
        cm.emissive.copy(this._lightCol);
        cm.emissiveIntensity = (0.30 + power * 1.35 + flare * 0.7) * (0.85 + 0.15 * Math.sin(T * 7.0 + idx));
      });
      if (this.ledMat) {
        this.ledMat.color.copy(this._lightCol).multiplyScalar((0.05 + 0.95 * cur.ledGlow) * (0.15 + 0.95 * power));
      }

      if (this.arcLine && this.arcMat) {
        const ambientArc = (cur.veins > 0.5 && this.enabled) ? cur.veins * 0.48 * power : 0.0;
        const activeArc = Math.max(this._arcFlash, ambientArc);
        if (activeArc > 0.02 && power > 0.02) {
          this._arcFlash = Math.max(0, this._arcFlash - dt * 1.65);
          const attr = this.arcLine.geometry.getAttribute('position');
          for (let i = 0; i < 10; i++) {
            const idx = i * 4;
            const ax = (Math.random() - 0.5) * 0.74;
            const ay = 0.08 + Math.random() * 0.25;
            const az = -0.32 + (Math.random() - 0.5) * 0.22;
            const bx = ax + (Math.random() - 0.5) * 0.28;
            const by = ay + 0.18 + Math.random() * 0.42;
            const bz = az + (Math.random() - 0.5) * 0.18;
            const mx = (ax + bx) * 0.5 + (Math.random() - 0.5) * 0.11;
            const my = (ay + by) * 0.5 + (Math.random() - 0.5) * 0.09;
            const mz = (az + bz) * 0.5 + (Math.random() - 0.5) * 0.09;
            attr.setXYZ(idx, ax, ay, az);
            attr.setXYZ(idx + 1, mx, my, mz);
            attr.setXYZ(idx + 2, mx, my, mz);
            attr.setXYZ(idx + 3, bx, by, bz);
          }
          attr.needsUpdate = true;
          this.arcMat.color.copy(this._lightCol).multiplyScalar(2.4);
          this.arcMat.opacity = Math.min(1.0, activeArc);
          this.arcLine.visible = true;
        } else {
          this.arcLine.visible = false;
        }
      }

      this.rootGroup.getWorldScale(this._tmpS);
      const ws = this._tmpS.x;
      const lvl = cur.light * (0.14 + 0.86 * power) * fl * (1 + 0.5 * flare);
      this.lightFront.color.copy(this._lightCol);
      this.lightFront.position.x = Math.sin(T * 6.8) * 0.035;
      this.lightFront.intensity = 2.35 * lvl;
      this.lightFront.distance = 7.2 * ws;
      this.lightInner.color.copy(this._lightCol);
      this.lightInner.intensity = 1.65 * lvl;
      this.lightInner.distance = 3.2 * ws;
      this.lightEmber.color.copy(this._emberLow);
      this.lightEmber.intensity = 0.85 * cur.logGlow * (0.2 + 0.8 * power);
      this.lightEmber.distance = 2.4 * ws;

      this._updateSparks(dt, T);
      this._updateSound(dt);
    }
  // ---------------------------------------------------------------------------
  // Web Audio Synthesizer (Organic Fire Crackle / Cyber Plasma Hum)
  // ---------------------------------------------------------------------------
  _ensureAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!this._audio) {
      try {
        const ctx = new AC();
        const master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);

        const len = Math.floor(ctx.sampleRate * 3);
        const white = ctx.createBuffer(1, len, ctx.sampleRate);
        const wd = white.getChannelData(0);
        for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;

        const roarSrc = ctx.createBufferSource();
        roarSrc.buffer = white;
        roarSrc.loop = true;
        const roarLP = ctx.createBiquadFilter();
        roarLP.type = 'lowpass';
        roarLP.frequency.value = 420;
        const roarGain = ctx.createGain();
        roarGain.gain.value = 0;
        roarSrc.connect(roarLP);
        roarLP.connect(roarGain);
        roarGain.connect(master);
        roarSrc.start();

        const hissSrc = ctx.createBufferSource();
        hissSrc.buffer = white;
        hissSrc.loop = true;
        const hissHP = ctx.createBiquadFilter();
        hissHP.type = 'highpass';
        hissHP.frequency.value = 3200;
        const hissGain = ctx.createGain();
        hissGain.gain.value = 0;
        hissSrc.connect(hissHP);
        hissHP.connect(hissGain);
        hissGain.connect(master);
        hissSrc.start();

        const humLP = ctx.createBiquadFilter();
        humLP.type = 'lowpass';
        humLP.frequency.value = 260;
        const humGain = ctx.createGain();
        humGain.gain.value = 0;
        const o1 = ctx.createOscillator();
        o1.type = 'sawtooth';
        o1.frequency.value = 55;
        const o2 = ctx.createOscillator();
        o2.type = 'sawtooth';
        o2.frequency.value = 82.7;
        o1.connect(humLP);
        o2.connect(humLP);
        humLP.connect(humGain);
        humGain.connect(master);
        o1.start();
        o2.start();

        this._audio = { ctx, master, white, roarGain, roarLP, hissGain, humGain };
      } catch (e) {
        this._audio = null;
        return false;
      }
    }
    if (this._audio.ctx.state === 'suspended') this._audio.ctx.resume().catch(() => {});
    return true;
  }

  _applySound() {
    clearTimeout(this._suspendT);
    if (this.params.sound) {
      if (!this._ensureAudio()) {
        this.params.sound = false;
        return;
      }
      const a = this._audio;
      a.master.gain.setTargetAtTime(this.params.volume, a.ctx.currentTime, 0.08);
    } else if (this._audio) {
      const a = this._audio;
      a.master.gain.setTargetAtTime(0, a.ctx.currentTime, 0.08);
      this._suspendT = setTimeout(() => {
        if (!this.params.sound && this._audio && this._audio.ctx.state === 'running') {
          this._audio.ctx.suspend().catch(() => {});
        }
      }, 500);
    }
  }

  _playPop(organic) {
    const a = this._audio;
    if (!a) return;
    const ctx = a.ctx;
    const now = ctx.currentTime;
    const g = ctx.createGain();
    g.connect(a.master);
    if (organic) {
      const src = ctx.createBufferSource();
      src.buffer = a.white;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      const snap = Math.random() < 0.18;
      bp.frequency.value = snap ? 700 + Math.random() * 900 : 1800 + Math.random() * 3200;
      bp.Q.value = 1.2 + Math.random() * 3;
      const vol = (snap ? 0.55 : 0.22) * (0.4 + Math.random() * 0.6);
      const dur = snap ? 0.05 + Math.random() * 0.09 : 0.012 + Math.random() * 0.03;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(bp);
      bp.connect(g);
      src.start(now, Math.random() * 2.5, dur + 0.02);
    } else {
      const osc = ctx.createOscillator();
      osc.type = Math.random() < 0.5 ? 'sine' : 'triangle';
      const f0 = 500 + Math.random() * 2200;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * (Math.random() < 0.5 ? 0.35 : 2.2), now + 0.09);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.10 * (0.4 + Math.random() * 0.6), now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(g);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  }

  _updateSound(dt) {
    const a = this._audio;
    if (!a || !this.params.sound) return;
    const now = a.ctx.currentTime;
    const cur = this._cur;
    const organic = this._preset().sound !== 'synth';
    const lvl = cur.power * (0.35 + 0.65 * Math.min(1.4, cur.height / 0.6)) * (1 + this._flare * 0.8);
    const fl = this._flicker;
    a.master.gain.setTargetAtTime(this.params.volume, now, 0.1);
    a.roarGain.gain.setTargetAtTime(organic ? 0.55 * lvl * (0.8 + 0.4 * fl) : 0, now, 0.15);
    a.roarLP.frequency.setTargetAtTime(320 + 260 * Math.min(1.4, lvl) * fl, now, 0.1);
    a.hissGain.gain.setTargetAtTime((organic ? 0.035 : 0.012) * lvl, now, 0.2);
    a.humGain.gain.setTargetAtTime(organic ? 0 : 0.10 * lvl * (0.85 + 0.3 * fl), now, 0.2);
    const rate = (organic ? 7 : 5) * (0.3 + cur.sparks) * cur.power * (1 + this._flare);
    if (Math.random() < rate * dt) this._playPop(organic);
  }

  // ---------------------------------------------------------------------------
  // Controls Studio UI
  // ---------------------------------------------------------------------------
  _el(tag, attrs = {}, children = []) {
    if (typeof makeElement === 'function') return makeElement(tag, attrs, children);
    const el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (typeof v === 'boolean') { if (v) el.setAttribute(k, ''); }
      else el.setAttribute(k, String(v));
    });
    const list = Array.isArray(children) ? children : [children];
    list.forEach((c) => {
      if (typeof c === 'string') el.appendChild(document.createTextNode(c));
      else if (c instanceof Node) el.appendChild(c);
    });
    return el;
  }

  createControlsElement(opts = {}) {
    const mkBtn = (txt, bg, border, fn) => this._el('button', {
      style: {
        flex: '1', padding: '6px 6px', background: bg, color: '#f8fafc',
        border: `1px solid ${border}`, borderRadius: '5px', fontWeight: 'bold', fontSize: '11px', cursor: 'pointer'
      },
      onclick: fn
    }, txt);

    const btnPower = mkBtn(
      this.enabled ? '🔥 Fire ON (Extinguish)' : '✨ Ignite',
      this.enabled ? '#7c2d12' : '#334155', '#fb923c', () => this.toggle()
    );
    const btnFlare = mkBtn('💥 Flare-Up', '#7c2d12', '#f59e0b', () => this.flare(1));
    const btnArc = mkBtn('⚡ Plasma Arc', '#0c4a6e', '#38bdf8', () => this.triggerArc(1.35));

    const styleSel = this._el('select', {
      style: {
        width: '100%', padding: '5px', background: '#0e141f', color: '#fde68a',
        border: '1px solid #334155', borderRadius: '4px', fontSize: '11px', margin: '6px 0 4px'
      },
      onchange: (e) => this.setPreset(parseInt(e.target.value, 10))
    }, this.getPresetNames().map((n, i) => this._el('option', { value: String(i) }, n)));
    styleSel.value = String(this._presetIdx);

    const fuelSel = this._el('select', {
      style: {
        width: '100%', padding: '5px', background: '#0e141f', color: '#7dd3fc',
        border: '1px solid #334155', borderRadius: '4px', fontSize: '11px', marginBottom: '6px'
      },
      onchange: (e) => this.setFuelStyle(e.target.value)
    }, [
      this._el('option', { value: 'auto' }, 'Hearth Fuel: Auto (Matches Style)'),
      this._el('option', { value: 'logs' }, 'Hearth Fuel: Charred Wood Logs'),
      this._el('option', { value: 'coils' }, 'Hearth Fuel: Cyber Emitter Coils'),
      this._el('option', { value: 'both' }, 'Hearth Fuel: Hybrid Logs + Coils')
    ]);
    fuelSel.value = String(this.params.fuelStyle);

    const sliders = {};
    const mkSlider = (label, key, min, max, step, fmt) => {
      const valEl = this._el('span', { style: { float: 'right', color: '#fdba74', fontWeight: 'bold' } }, fmt(this.params[key]));
      const inp = this._el('input', {
        type: 'range', min: String(min), max: String(max), step: String(step), value: String(this.params[key]),
        style: { width: '100%', accentColor: '#fb923c', marginBottom: '4px' },
        oninput: (e) => {
          const v = parseFloat(e.target.value);
          this.setParams({ [key]: v });
          valEl.textContent = fmt(v);
        }
      });
      sliders[key] = { inp, valEl, fmt };
      return this._el('div', { style: { fontSize: '10.5px', color: '#cbd5e1' } }, [label, valEl, inp]);
    };

    const checks = {};
    const mkCheck = (label, key) => {
      const id = 'fpChk_' + key + '_' + Math.random().toString(36).slice(2, 7);
      const chk = this._el('input', {
        type: 'checkbox', id, checked: Boolean(this.params[key]),
        onchange: () => this.setParams({ [key]: chk.checked })
      });
      checks[key] = chk;
      return this._el('div', { style: { display: 'flex', alignItems: 'center', margin: '3px 0', fontSize: '11px', color: '#fde68a' } }, [
        chk, this._el('label', { htmlFor: id, style: { marginLeft: '5px', cursor: 'pointer' } }, label)
      ]);
    };

    const pct = (v) => `${Math.round(v * 100)}%`;
    const rows = [
      this._el('div', { style: { display: 'flex', gap: '5px' } }, [btnPower, btnFlare, btnArc]),
      styleSel,
      fuelSel,
      mkCheck('Auto-Cycle Fire Styles', 'autoCycle'),
      mkSlider('Cycle Interval (sec)', 'autoCycleSec', 4, 60, 1, (v) => `${Math.round(v)}s`),
      mkSlider('Flame Height', 'height', 0.12, 1.0, 0.01, pct),
      mkSlider('Turbulence', 'turb', 0, 1.5, 0.02, pct),
      mkSlider('Speed', 'speed', 0.3, 2.5, 0.05, (v) => `${v.toFixed(2)}×`),
      mkSlider('Brightness', 'gain', 0.3, 1.8, 0.02, (v) => v.toFixed(2)),
      mkSlider('Hue Shift', 'hue', 0, 1, 0.01, (v) => `${Math.round(v * 360)}°`),
      mkSlider('Sparks & Flurry Motes', 'sparks', 0, 2.5, 0.05, (v) => v.toFixed(2)),
      mkSlider('Coal & Log Glow', 'logGlow', 0, 2, 0.05, (v) => v.toFixed(2)),
      mkSlider('Room Light Cast', 'lightLevel', 0, 2, 0.05, (v) => v.toFixed(2)),
      mkSlider('Contour Ribbons (Flurry)', 'contour', 0, 1, 0.02, pct),
      mkSlider('Plasma Veins', 'veins', 0, 1, 0.02, pct),
      mkSlider('Hologram Scanlines', 'scan', 0, 1, 0.02, pct),
      mkSlider('Hologram Glitch', 'glitch', 0, 1, 0.02, pct),
      mkSlider('Inner Reveal LED', 'ledGlow', 0, 1, 0.02, pct),
      mkCheck('Show 3D Stone Surround', 'showStoneSurround'),
      mkCheck('Fire Sound', 'sound'),
      mkSlider('Volume', 'volume', 0, 1, 0.02, pct),
      this._el('div', { style: { display: 'flex', gap: '5px', marginTop: '6px' } }, [
        mkBtn('↺ Reset Style Defaults', '#1f2937', '#64748b', () => this.setPreset(this._presetIdx, false))
      ])
    ];

    const panel = this._el('div', { style: { fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: '#e2e8f0' } }, rows);
    this._uiBindings.push({ panel, btnPower, styleSel, fuelSel, sliders, checks });
    return panel;
  }

  _syncUI() {
    this._uiBindings = this._uiBindings.filter((b) => document.contains(b.panel) || b.panel.isConnected);
    for (const b of this._uiBindings) {
      if (b.btnPower) {
        b.btnPower.textContent = this.enabled ? '🔥 Fire ON (Extinguish)' : '✨ Ignite';
        b.btnPower.style.background = this.enabled ? '#7c2d12' : '#334155';
      }
      if (b.styleSel) b.styleSel.value = String(this._presetIdx);
      if (b.fuelSel) b.fuelSel.value = String(this.params.fuelStyle);
      Object.entries(b.checks || {}).forEach(([k, chk]) => { chk.checked = Boolean(this.params[k]); });
      Object.entries(b.sliders || {}).forEach(([k, s]) => {
        if (this.params[k] !== undefined) {
          s.inp.value = String(this.params[k]);
          s.valEl.textContent = s.fmt(this.params[k]);
        }
      });
    }
  }

  openControlsDialog(env = null, opts = {}) {
    if (this.dialog && this.dialog.element && document.body.contains(this.dialog.element)) {
      this.dialog.bringToFront();
      this._syncUI();
      return this.dialog;
    }
    if (typeof UITools === 'undefined' || typeof UITools.makeDialog !== 'function') return null;
    const content = this.createControlsElement(opts);
    this.dialog = UITools.makeDialog({
      env: env || this.options.env || null,
      title: opts.title || '🔥 Cyber-Steampunk Stone Fireplace',
      contentElement: content,
      size: opts.size || [315, 'auto'],
      position: opts.position || [Math.max(20, window.innerWidth - 342), 36],
      onClose: () => { this.dialog = null; }
    });
    return this.dialog;
  }

  // ---------------------------------------------------------------------------
  // Cleanup
  // ---------------------------------------------------------------------------
  dispose() {
    if (this._cleanupClick) {
      this._cleanupClick();
      this._cleanupClick = null;
    }
    clearTimeout(this._suspendT);
    if (this._audio && this._audio.ctx && this._audio.ctx.state !== 'closed') {
      try { this._audio.ctx.close(); } catch (e) {}
    }
    this._audio = null;
    if (this.dialog && typeof this.dialog.close === 'function') {
      try { this.dialog.close(); } catch (e) {}
    }
    this.dialog = null;
    this._uiBindings = [];
    this._baseButtons = [];
    this._powerBtnLedMat = null;
    if (this.rootGroup) {
      if (this.rootGroup.parent) this.rootGroup.parent.remove(this.rootGroup);
      this.rootGroup.traverse((c) => {
        c.geometry?.dispose?.();
        if (c.material) {
          if (Array.isArray(c.material)) c.material.forEach((m) => m.dispose());
          else c.material.dispose();
        }
      });
      this.rootGroup = null;
    }
    for (const t of this._textures) t.dispose();
    this._textures = [];
    this.flameLayers = [];
    this.hazeMats = [];
    this.coalMats = [];
    this.logMats = [];
    this.coilGlowMats = [];
    this.sparks = null;
  }
}

globalThis.HoloFireplace = HoloFireplace;
if (typeof module !== 'undefined' && module.exports) module.exports = HoloFireplace;