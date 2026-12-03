class HoloChristmasTree {

  constructor(appOrThree, options = {}) {
      const isLoader = Boolean(appOrThree && appOrThree.THREE);
      this.app = isLoader ? appOrThree : null;
      this.THREE = isLoader
        ? appOrThree.THREE
        : (appOrThree && appOrThree.Vector3 ? appOrThree : globalThis.THREE);

      if (!this.THREE) {
        throw new Error('[HoloChristmasTree] Requires a ThreeJSLoader instance or THREE namespace.');
      }

      this.options = {
        position: [0, 0, 0],
        rotationY: 0,
        scale: 1.0,
        enabled: true,
        projectorVisible: true,
        floorStandHeight: 0,
        interactive: true,
        domElement: this.app?.renderer?.domElement || null,
        camera: this.app?.camera || null,
        renderer: this.app?.renderer || null,
        env: null,
        onStateChange: null,
        ...options
      };

      this.rootGroup = null;
      this.projectorGroup = null;
      this.treePivot = null;
      this.gyroRings = [];
      this.topperGroup = null;
      this.starSprite = null;
      this.ornaments = [];
      this.garlandMats = [];
      this.boughMats = [];
      this.tubeGlowMats = [];
      this.innerAuraMat = null;
      this.sparkleMesh = null;
      this.sparkleMat = null;
      this.sparkleData = [];
      this.arcLine = null;
      this.arcMat = null;
      this.treeLight = null;
      this.irisCoreMat = null;
      this._starTex = null;

      this._baseButtons = [];
      this._powerBtnMesh = null;
      this._powerBtnLedMat = null;
      this._hoveredBaseBtn = null;
      this._analogAudioCtx = null;

      this.enabled = Boolean(this.options.enabled);
      this.emergeProgress = 0.0;
      this._booting = false;
      this._bootElapsed = 0.0;
      this._flickerVal = 1.0;

      this.params = {
        colorMode: 0,
        hueOffset: 0.0,
        colorSpeed: 0.38,
        holoMix: 0.62,
        analogFlicker: 0.32,
        sparkleIntensity: 1.15,
        ornamentGlow: 1.0,
        spinSpeed: 0.35,
        treeScale: Number(this.options.scale) || 1.0,
        projectorVisible: Boolean(this.options.projectorVisible),
        autoEffects: true,
        autoIntervalSec: 6.5,
        ...(options.params || {})
      };

      this._pulseActive = false;
      this._pulsePos = -0.25;
      this._pulseStrength = 0.0;
      this._pulseMode = 'joySurge';
      this._pulseColor = new this.THREE.Vector3(0.25, 2.2, 0.95);
      this._arcFlash = 0.0;
      this._autoTimer = 2.2;
      this._spinAngle = 0;
      this._fxCycleIdx = 0;

      this._tmpCol = new this.THREE.Color();
      this._tmpWhite = new this.THREE.Color(0xffffff);
      this._tmpWorldScale = new this.THREE.Vector3(1, 1, 1);

      this.dialog = null;
      this._uiBindings = [];
      this._cleanupClick = null;

      this._build();
      this._applyTransform(this.options.position, this.options.rotationY, this.params.treeScale);
      if (this.options.interactive) {
        this._installPointerTrigger();
      }
      if (this.enabled) {
        this._booting = true;
        this._bootElapsed = 0.0;
        this.triggerEffect('joySurge');
      }
    }
  static mountInto(appOrThree, parentGroup, options = {}) {
    const instance = new HoloChristmasTree(appOrThree, options);
    const targetParent = parentGroup || (appOrThree?.scene ? appOrThree.scene : null);
    if (targetParent && instance.rootGroup) {
      targetParent.add(instance.rootGroup);
      instance.rootGroup.updateMatrixWorld(true);
    }
    return instance;
  }

  getObject3D() {
    return this.rootGroup;
  }

  setPosition(x, y, z) {
    if (!this.rootGroup) return;
    if (Array.isArray(x)) this.rootGroup.position.set(x[0] || 0, x[1] || 0, x[2] || 0);
    else if (x && typeof x === 'object') this.rootGroup.position.set(x.x || 0, x.y || 0, x.z || 0);
    else this.rootGroup.position.set(x || 0, y || 0, z || 0);
    this.rootGroup.updateMatrixWorld(true);
  }

  _applyTransform(pos, rotY, scale) {
    if (!this.rootGroup) return;
    this.setPosition(pos || [0, 0, 0]);
    this.rootGroup.rotation.y = Number(rotY) || 0;
    this.rootGroup.scale.setScalar(Number(scale) || 1.0);
    this.rootGroup.updateMatrixWorld(true);
  }

  _notifyState() {
    this._syncUI();
    if (typeof this.options.onStateChange === 'function') {
      try { this.options.onStateChange(this); } catch (e) {}
    }
  }

  _getStarTexture() {
    if (this._starTex) return this._starTex;
    const THREE = this.THREE;
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const h = size / 2;

    const grad = ctx.createRadialGradient(h, h, 0, h, h, h);
    grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    grad.addColorStop(0.22, 'rgba(255,255,255,0.88)');
    grad.addColorStop(0.50, 'rgba(255,255,255,0.22)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.beginPath();
    ctx.moveTo(h, 2);
    ctx.quadraticCurveTo(h + 2.5, h - 2.5, size - 2, h);
    ctx.quadraticCurveTo(h + 2.5, h + 2.5, h, size - 2);
    ctx.quadraticCurveTo(h - 2.5, h + 2.5, 2, h);
    ctx.quadraticCurveTo(h - 2.5, h - 2.5, h, 2);
    ctx.closePath();
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    this._starTex = tex;
    return tex;
  }

  _installPointerTrigger() {
      const dom = this.options.domElement || this.app?.renderer?.domElement;
      const cam = this.options.camera || this.app?.camera;
      if (!dom || !cam || !this.THREE) return;
      const THREE = this.THREE;
      const rc = new THREE.Raycaster();
      let down = null;

      const getNDC = (e) => {
        const rect = dom.getBoundingClientRect();
        return new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
      };

      const onMove = (e) => {
        if (!this.rootGroup || !this.rootGroup.visible || this._baseButtons.length === 0) return;
        rc.setFromCamera(getNDC(e), cam);
        const hits = rc.intersectObjects(this._baseButtons, false);
        const hitMesh = hits.length > 0 ? hits[0].object : null;
        if (hitMesh !== this._hoveredBaseBtn) {
          this._hoveredBaseBtn = hitMesh;
          dom.style.cursor = hitMesh ? 'pointer' : '';
        }
      };

      const onDown = (e) => {
        if (e.button === 0) down = { x: e.clientX, y: e.clientY };
      };

      const onUp = (e) => {
        if (e.button !== 0 || !down) return;
        const dx = e.clientX - down.x;
        const dy = e.clientY - down.y;
        down = null;
        if (dx * dx + dy * dy > 49 || !this.rootGroup || !this.rootGroup.visible) return;

        rc.setFromCamera(getNDC(e), cam);

        if (this._baseButtons.length > 0) {
          const btnHits = rc.intersectObjects(this._baseButtons, false);
          if (btnHits.length > 0) {
            const btnMesh = btnHits[0].object;
            const action = btnMesh.userData?.holoTreeAction;
            if (btnMesh.userData?.restY !== undefined) {
              btnMesh.position.y = btnMesh.userData.restY - 0.008;
              setTimeout(() => {
                if (btnMesh && btnMesh.userData?.restY !== undefined) {
                  btnMesh.position.y = btnMesh.userData.restY;
                }
              }, 170);
            }

            if (action === 'toggle') {
              this.toggle();
            } else if (action === 'cycleFx') {
              if (!this.enabled) {
                this.setEnabled(true);
              } else {
                const modes = ['joySurge', 'cyberArc', 'prismCascade'];
                this.triggerEffect(modes[this._fxCycleIdx % modes.length]);
                this._fxCycleIdx++;
                this._playAnalogSound(true, true);
              }
            } else if (action === 'openControls') {
              this._playAnalogSound(true, true);
              this.openControlsDialog(this.options.env);
            }
            return;
          }
        }

        if (this.treePivot && this.treePivot.visible) {
          const hits = rc.intersectObject(this.treePivot, true);
          if (hits.length > 0) {
            const modes = ['joySurge', 'prismCascade', 'cyberArc'];
            this.triggerEffect(modes[Math.floor(Math.random() * modes.length)]);
          }
        }
      };

      dom.addEventListener('pointermove', onMove);
      dom.addEventListener('pointerdown', onDown);
      dom.addEventListener('pointerup', onUp);
      this._cleanupClick = () => {
        dom.removeEventListener('pointermove', onMove);
        dom.removeEventListener('pointerdown', onDown);
        dom.removeEventListener('pointerup', onUp);
        if (this._hoveredBaseBtn) dom.style.cursor = '';
      };
    }

  _createBoughMaterial(tierFrac) {
      const THREE = this.THREE;
      return new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uEmerge: { value: 1.0 },
          uTierFrac: { value: tierFrac },
          uColorMode: { value: this.params.colorMode },
          uHueOffset: { value: this.params.hueOffset },
          uColorSpeed: { value: this.params.colorSpeed },
          uHoloMix: { value: this.params.holoMix },
          uAnalogFlicker: { value: this.params.analogFlicker },
          uBootFlicker: { value: 0.0 },
          uPulsePos: { value: -0.3 },
          uPulseStrength: { value: 0.0 },
          uPulseColor: { value: this._pulseColor.clone() }
        },
        vertexShader: `
          uniform float uTime;
          uniform float uTierFrac;
          uniform float uBootFlicker;
          uniform float uAnalogFlicker;
          varying vec3 vNormal;
          varying vec3 vWorldPos;
          varying vec2 vUv;
          varying vec3 vLocalPos;
          void main() {
            vUv = uv;
            vec3 pos = position;
            float angle = atan(pos.z, pos.x);
            float rad = length(pos.xz);
            float scallop = sin(angle * 9.0 + uTierFrac * 4.0) * 0.018 * smoothstep(0.04, 0.35, rad);
            float breathe = sin(uTime * 2.2 - uTierFrac * 4.5 + angle * 2.0) * 0.008 * rad;
            float jitterAmt = (uBootFlicker * 0.018 + uAnalogFlicker * 0.0022) * sin(pos.y * 75.0 + uTime * 52.0);
            pos.x += jitterAmt;
            pos.y += scallop + breathe;
            vLocalPos = pos;
            vec4 wp = modelMatrix * vec4(pos, 1.0);
            vWorldPos = wp.xyz;
            vNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uEmerge;
          uniform float uTierFrac;
          uniform float uColorMode;
          uniform float uHueOffset;
          uniform float uColorSpeed;
          uniform float uHoloMix;
          uniform float uAnalogFlicker;
          uniform float uBootFlicker;
          uniform float uPulsePos;
          uniform float uPulseStrength;
          uniform vec3 uPulseColor;
          varying vec3 vNormal;
          varying vec3 vWorldPos;
          varying vec2 vUv;
          varying vec3 vLocalPos;

          vec3 hsv2rgb(vec3 c) {
            vec4 K = vec4(1.0, 2.0/3.0, 1.0/3.0, 3.0);
            vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
            return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
          }

          vec3 getPaletteColor(float phase) {
            if (uColorMode < 0.5) {
              return hsv2rgb(vec3(fract(phase), 0.92, 1.0));
            } else if (uColorMode < 1.5) {
              vec3 emerald = vec3(0.05, 0.95, 0.45);
              vec3 gold = vec3(1.0, 0.80, 0.18);
              vec3 ruby = vec3(1.0, 0.12, 0.24);
              float t = fract(phase * 1.5);
              return t < 0.5 ? mix(emerald, gold, t * 2.0) : mix(gold, ruby, (t - 0.5) * 2.0);
            } else if (uColorMode < 2.5) {
              vec3 cyan = vec3(0.0, 0.96, 1.0);
              vec3 mag = vec3(1.0, 0.12, 0.78);
              vec3 vio = vec3(0.52, 0.22, 1.0);
              float t = fract(phase * 1.4);
              return t < 0.5 ? mix(cyan, mag, t * 2.0) : mix(mag, vio, (t - 0.5) * 2.0);
            } else if (uColorMode < 3.5) {
              vec3 ice = vec3(0.45, 0.92, 1.0);
              vec3 mint = vec3(0.12, 1.0, 0.72);
              vec3 royal = vec3(0.18, 0.46, 1.0);
              float t = fract(phase * 1.3);
              return t < 0.5 ? mix(ice, mint, t * 2.0) : mix(mint, royal, (t - 0.5) * 2.0);
            } else {
              vec3 amber = vec3(1.0, 0.62, 0.12);
              vec3 teal = vec3(0.04, 0.88, 0.84);
              vec3 copper = vec3(0.95, 0.35, 0.18);
              float t = fract(phase * 1.4);
              return t < 0.5 ? mix(amber, teal, t * 2.0) : mix(teal, copper, (t - 0.5) * 2.0);
            }
          }

          void main() {
            vec3 N = normalize(vNormal);
            if (!gl_FrontFacing) N = -N;
            vec3 V = normalize(cameraPosition - vWorldPos);
            float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
            float fresnel = pow(max(0.0001, 1.0 - ndotv), 2.1);

            float ang = atan(vLocalPos.z, vLocalPos.x) / 6.2831853 + 0.5;
            float phase = uHueOffset + uTierFrac * 0.58 + ang * 0.42 - uTime * (0.18 * uColorSpeed);
            vec3 baseCol = getPaletteColor(phase);

            float scanFreq = mix(95.0, 145.0, clamp(uAnalogFlicker + uBootFlicker, 0.0, 1.0));
            float scan = pow(max(0.0001, 0.5 + 0.5 * sin(vLocalPos.y * scanFreq - uTime * 9.5)), 7.0);
            float spiral = pow(max(0.0001, 0.5 + 0.5 * sin(ang * 37.7 + vUv.y * 18.0 - uTime * 4.5)), 6.0);
            float rimLip = smoothstep(0.16, 0.0, vUv.y);

            // Rolling analog CRT sync hum bar + tube voltage flutter
            float humPhase = fract(vLocalPos.y * 0.65 - uTime * 0.85);
            float humBar = exp(-pow((humPhase - 0.5) * 6.5, 2.0)) * (uAnalogFlicker * 0.45 + uBootFlicker * 0.85);
            float voltageDip = 1.0 - (uAnalogFlicker * 0.24 + uBootFlicker * 0.58) * (0.5 + 0.5 * sin(uTime * 37.0) * cos(uTime * 23.0 + uTierFrac * 5.0));

            float distWave = abs(uTierFrac - uPulsePos);
            float waveBand = exp(-distWave * distWave * 36.0) * uPulseStrength;

            vec3 litCol = baseCol * (0.55 + 0.75 * (1.0 - uHoloMix))
                        + baseCol * fresnel * 1.45
                        + baseCol * (scan * (0.42 + uAnalogFlicker * 0.35) + spiral * 0.38 + rimLip * 1.15 + humBar)
                        + uPulseColor * waveBand * 1.35;
            litCol *= clamp(voltageDip, 0.25, 1.25);

            float alpha = mix(0.86, 0.24, uHoloMix)
                        + fresnel * 0.46
                        + rimLip * 0.38
                        + scan * 0.14
                        + humBar * 0.25
                        + waveBand * 0.42;
            alpha = clamp(alpha * clamp(voltageDip, 0.35, 1.0), 0.0, 0.96) * smoothstep(0.0, 0.35, uEmerge);

            gl_FragColor = vec4(litCol, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false
      });
    }
  _createSparkleMaterial() {
    const THREE = this.THREE;
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 1.0 },
        uPixelRatio: { value: 1.0 },
        uScale: { value: 1.0 }
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uScale;
        attribute float aSize;
        attribute float aPhase;
        attribute float aFreq;
        attribute vec3 aColor;
        varying vec3 vColor;
        varying float vSparkle;
        void main() {
          vColor = aColor;
          float tw = 0.5 + 0.5 * sin(uTime * aFreq + aPhase);
          vSparkle = 0.40 + pow(max(0.0001, tw), 2.2) * 2.3;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          float dist = max(0.35, -mvPos.z);
          gl_PointSize = clamp(aSize * uScale * uPixelRatio * (0.85 + 0.45 * vSparkle) * (240.0 / dist), 2.5, 68.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uAlpha;
        varying vec3 vColor;
        varying float vSparkle;
        void main() {
          vec2 p = gl_PointCoord - vec2(0.5);
          float r = length(p) * 2.0;
          if (r > 1.0) discard;
          float ax = abs(p.x);
          float ay = abs(p.y);
          float flare = (1.0 / (1.0 + ax * 26.0)) * (1.0 / (1.0 + ay * 4.2))
                      + (1.0 / (1.0 + ay * 26.0)) * (1.0 / (1.0 + ax * 4.2));
          float core = exp(-r * r * 12.0);
          float shape = (core * 1.1 + flare * 0.72) * smoothstep(1.0, 0.72, r);
          gl_FragColor = vec4(vColor * shape * vSparkle * uAlpha, 1.0);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });
  }

  _buildProjectorIris(THREE, brassMat, copperMat, gunmetalMat) {
      const proj = new THREE.Group();
      proj.name = 'SteampunkHoloProjector';

      const standH = Math.max(0, Number(this.options.floorStandHeight) || 0);
      if (standH > 0.05) {
        // Smooth 64-segment cast-iron & turned-brass floor pedestal column
        const colPts = [
          new THREE.Vector2(0.00, 0.00),
          new THREE.Vector2(0.42, 0.00),
          new THREE.Vector2(0.40, 0.032),
          new THREE.Vector2(0.32, 0.060),
          new THREE.Vector2(0.18, 0.095),
          new THREE.Vector2(0.145, 0.14),
          new THREE.Vector2(0.125, standH * 0.55),
          new THREE.Vector2(0.165, standH - 0.045),
          new THREE.Vector2(0.28, standH),
          new THREE.Vector2(0.00, standH)
        ];
        const colMesh = new THREE.Mesh(new THREE.LatheGeometry(colPts, 64), gunmetalMat);
        proj.add(colMesh);

        const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.018, 18, 64), brassMat);
        footRing.rotation.x = Math.PI * 0.5;
        footRing.position.y = 0.042;
        const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.015, 16, 48), copperMat);
        waistRing.rotation.x = Math.PI * 0.5;
        waistRing.position.y = standH * 0.55;
        proj.add(footRing, waistRing);

        // 3 sweeping copper buttress conduits down to the floor foot ring
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + Math.PI / 3;
          const legCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(Math.cos(a) * 0.34, 0.045, Math.sin(a) * 0.34),
            new THREE.Vector3(Math.cos(a) * 0.25, standH * 0.42, Math.sin(a) * 0.25),
            new THREE.Vector3(Math.cos(a) * 0.21, standH - 0.02, Math.sin(a) * 0.21)
          ]);
          proj.add(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 20, 0.014, 12, false), copperMat));
        }
      }

      const irisHead = new THREE.Group();
      irisHead.position.y = standH;
      proj.add(irisHead);

      const plinthPts = [
        new THREE.Vector2(0.00, 0.00),
        new THREE.Vector2(0.32, 0.00),
        new THREE.Vector2(0.31, 0.022),
        new THREE.Vector2(0.26, 0.044),
        new THREE.Vector2(0.23, 0.068),
        new THREE.Vector2(0.17, 0.086),
        new THREE.Vector2(0.13, 0.072),
        new THREE.Vector2(0.00, 0.072)
      ];
      const plinth = new THREE.Mesh(new THREE.LatheGeometry(plinthPts, 64), gunmetalMat);
      irisHead.add(plinth);

      const brassRim = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.017, 22, 64), brassMat);
      brassRim.rotation.x = Math.PI * 0.5;
      brassRim.position.y = 0.045;
      irisHead.add(brassRim);

      const innerCollar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.013, 20, 64), copperMat);
      innerCollar.rotation.x = Math.PI * 0.5;
      innerCollar.position.y = 0.086;
      irisHead.add(innerCollar);

      const tubeGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0xdff6ff, transparent: true, opacity: 0.34,
        roughness: 0.06, metalness: 0.05, clearcoat: 1.0, depthWrite: false
      });
      const tubeGeo = new THREE.LatheGeometry([
        new THREE.Vector2(0.014, 0.0),
        new THREE.Vector2(0.014, 0.032),
        new THREE.Vector2(0.010, 0.044),
        new THREE.Vector2(0.0, 0.048)
      ], 24);
      const tubeFilGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.026, 12);
      const tubeCapGeo = new THREE.CylinderGeometry(0.016, 0.017, 0.010, 24);

      this.tubeGlowMats = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(a) * 0.285, 0.018, Math.sin(a) * 0.285),
          new THREE.Vector3(Math.cos(a) * 0.270, 0.074, Math.sin(a) * 0.270),
          new THREE.Vector3(Math.cos(a) * 0.175, 0.098, Math.sin(a) * 0.175)
        ]);
        const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.010, 14, false), copperMat);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.016, 18, 14), brassMat);
        cap.position.set(Math.cos(a) * 0.175, 0.098, Math.sin(a) * 0.175);
        irisHead.add(pipe, cap);

        const ta = a + Math.PI / 6;
        const tx = Math.cos(ta) * 0.272;
        const tz = Math.sin(ta) * 0.272;
        const tSock = new THREE.Mesh(tubeCapGeo, brassMat);
        tSock.position.set(tx, 0.048, tz);
        const tGlass = new THREE.Mesh(tubeGeo, tubeGlassMat);
        tGlass.position.set(tx, 0.052, tz);
        const tGlowMat = new THREE.MeshStandardMaterial({
          color: 0xffffff, emissive: 0x00f2fe, emissiveIntensity: 1.5, toneMapped: false
        });
        const tFil = new THREE.Mesh(tubeFilGeo, tGlowMat);
        tFil.position.set(tx, 0.068, tz);
        irisHead.add(tSock, tGlass, tFil);
        this.tubeGlowMats.push(tGlowMat);
      }

      this.irisCoreMat = new THREE.MeshStandardMaterial({
        color: 0x00f2fe,
        emissive: 0x00e5ff,
        emissiveIntensity: 1.6,
        roughness: 0.12,
        metalness: 0.1,
        toneMapped: false
      });
      const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.132, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.45),
        this.irisCoreMat
      );
      lens.scale.y = 0.26;
      lens.position.y = 0.070;
      irisHead.add(lens);

      // Physical 3D Push-Button Switch Pod mounted cleanly on the front of the base
      irisHead.add(this._buildControlConsolePod(THREE, brassMat, copperMat, gunmetalMat, 0.025));

      return proj;
    }

  _build() {
      const THREE = this.THREE;
      const treeH = 1.48;
      const standH = Math.max(0, Number(this.options.floorStandHeight) || 0);
      this.rootGroup = new THREE.Group();
      this.rootGroup.name = 'HoloChristmasTreeRoot';

      const brassMat = new THREE.MeshPhysicalMaterial({
        color: 0xd9a441, metalness: 0.88, roughness: 0.19, clearcoat: 0.45, clearcoatRoughness: 0.12
      });
      const copperMat = new THREE.MeshPhysicalMaterial({
        color: 0xc86d44, metalness: 0.85, roughness: 0.22, clearcoat: 0.35
      });
      const gunmetalMat = new THREE.MeshStandardMaterial({
        color: 0x1c2430, metalness: 0.80, roughness: 0.30
      });

      this.projectorGroup = this._buildProjectorIris(THREE, brassMat, copperMat, gunmetalMat);
      this.projectorGroup.visible = this.params.projectorVisible;
      this.rootGroup.add(this.projectorGroup);

      const pivot = new THREE.Group();
      pivot.position.y = standH + 0.075;
      this.rootGroup.add(pivot);
      this.treePivot = pivot;

      const spinePts = [
        new THREE.Vector2(0.055, 0.00),
        new THREE.Vector2(0.048, 0.18),
        new THREE.Vector2(0.036, 0.55),
        new THREE.Vector2(0.025, 0.98),
        new THREE.Vector2(0.015, 1.32),
        new THREE.Vector2(0.008, treeH - 0.04)
      ];
      const spine = new THREE.Mesh(new THREE.LatheGeometry(spinePts, 48), brassMat);
      pivot.add(spine);

      const auraGeo = new THREE.CylinderGeometry(0.02, 0.34, treeH * 0.88, 48, 1, true);
      this.innerAuraMat = new THREE.MeshBasicMaterial({
        color: 0x22f0c8,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false
      });
      const auraMesh = new THREE.Mesh(auraGeo, this.innerAuraMat);
      auraMesh.position.y = treeH * 0.48;
      auraMesh.renderOrder = 2;
      pivot.add(auraMesh);

      const coilPts = [];
      const coilTurns = 11;
      for (let i = 0; i <= 160; i++) {
        const t = i / 160;
        const r = 0.058 * (1.0 - t * 0.72);
        const a = t * coilTurns * Math.PI * 2;
        coilPts.push(new THREE.Vector3(Math.cos(a) * r, 0.06 + t * (treeH - 0.18), Math.sin(a) * r));
      }
      const coilCurve = new THREE.CatmullRomCurve3(coilPts);
      const coilMesh = new THREE.Mesh(new THREE.TubeGeometry(coilCurve, 160, 0.0065, 12, false), copperMat);
      pivot.add(coilMesh);

      const numTiers = 7;
      this.boughMats = [];
      for (let i = 0; i < numTiers; i++) {
        const t = i / (numTiers - 1);
        const baseY = 0.12 + t * 1.06;
        const radius = 0.56 * Math.pow(1.0 - t * 0.74, 0.88);
        const tierH = 0.34 - t * 0.14;

        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.048 * (1 - t * 0.58), 0.009, 16, 48), brassMat);
        collar.rotation.x = Math.PI * 0.5;
        collar.position.y = baseY + 0.02;
        pivot.add(collar);

        const profile = new THREE.SplineCurve([
          new THREE.Vector2(0.018, tierH),
          new THREE.Vector2(radius * 0.34, tierH * 0.58),
          new THREE.Vector2(radius * 0.72, tierH * 0.16),
          new THREE.Vector2(radius * 0.96, 0.015),
          new THREE.Vector2(radius, 0.042)
        ]);
        const boughGeo = new THREE.LatheGeometry(profile.getPoints(24), 72);
        const boughMat = this._createBoughMaterial(t);
        const boughMesh = new THREE.Mesh(boughGeo, boughMat);
        boughMesh.position.y = baseY;
        boughMesh.renderOrder = 4;
        pivot.add(boughMesh);
        this.boughMats.push(boughMat);
      }

      this.gyroRings = [];
      [
        { r: 0.54, tube: 0.009, y: 0.13, speed: 0.65, tilt: 0.14, mat: brassMat },
        { r: 0.42, tube: 0.0075, y: 0.38, speed: -0.85, tilt: -0.18, mat: copperMat }
      ].forEach((cfg) => {
        const g = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, cfg.tube, 18, 64), cfg.mat);
        g.position.y = cfg.y;
        g.rotation.x = Math.PI * 0.5 + cfg.tilt;
        g.userData.gyroSpeed = cfg.speed;
        pivot.add(g);
        this.gyroRings.push(g);
      });

      this.garlandMats = [];
      for (let strand = 0; strand < 2; strand++) {
        const gPts = [];
        const steps = 160;
        const phaseOffset = strand * Math.PI;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const y = 0.15 + t * 1.18;
          const r = (0.56 * (1.0 - t * 0.78)) + 0.028;
          const a = t * 5.5 * Math.PI * 2 + phaseOffset;
          gPts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
        }
        const gMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0x22d3ee,
          emissiveIntensity: 1.2,
          roughness: 0.18,
          metalness: 0.35,
          toneMapped: false
        });
        const gMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gPts), 160, 0.0085, 12, false), gMat);
        pivot.add(gMesh);
        this.garlandMats.push(gMat);
      }

      this.ornaments = [];
      const ornCount = 28;
      const ornGeo = new THREE.SphereGeometry(0.030, 24, 20);
      const coreGeo = new THREE.SphereGeometry(0.015, 14, 12);
      const capGeo = new THREE.CylinderGeometry(0.008, 0.011, 0.012, 18);
      for (let i = 0; i < ornCount; i++) {
        const t = (i + 0.5) / ornCount;
        const y = 0.17 + t * 1.14;
        const r = 0.53 * (1.0 - t * 0.78) + 0.025;
        const a = i * 2.39996;
        const grp = new THREE.Group();
        grp.position.set(Math.cos(a) * r, y, Math.sin(a) * r);

        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          emissive: 0x00ffaa,
          emissiveIntensity: 0.65,
          roughness: 0.06,
          metalness: 0.12,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.82
        });
        const bulb = new THREE.Mesh(ornGeo, glassMat);
        const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
        const core = new THREE.Mesh(coreGeo, coreMat);
        const cap = new THREE.Mesh(capGeo, brassMat);
        cap.position.y = 0.028;

        grp.add(bulb, core, cap);
        pivot.add(grp);
        this.ornaments.push({
          group: grp,
          glassMat,
          coreMat,
          tierFrac: t,
          angleFrac: ((a % (Math.PI * 2)) / (Math.PI * 2))
        });
      }

      const topGrp = new THREE.Group();
      topGrp.position.y = treeH + 0.055;
      pivot.add(topGrp);
      this.topperGroup = topGrp;

      const gim1 = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.007, 18, 64), brassMat);
      const gim2 = new THREE.Mesh(new THREE.TorusGeometry(0.090, 0.006, 18, 64), copperMat);
      gim2.rotation.y = Math.PI * 0.5;
      topGrp.add(gim1, gim2);

      this.starCoreMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffd700,
        emissiveIntensity: 2.0,
        roughness: 0.08,
        metalness: 0.25,
        toneMapped: false
      });
      const spireGeo = new THREE.LatheGeometry([
        new THREE.Vector2(0.0, -0.095),
        new THREE.Vector2(0.022, -0.020),
        new THREE.Vector2(0.026, 0.0),
        new THREE.Vector2(0.022, 0.020),
        new THREE.Vector2(0.0, 0.095)
      ], 32);
      const spireV = new THREE.Mesh(spireGeo, this.starCoreMat);
      const spireH = new THREE.Mesh(spireGeo, this.starCoreMat);
      spireH.rotation.z = Math.PI * 0.5;
      const spireZ = new THREE.Mesh(spireGeo, this.starCoreMat);
      spireZ.rotation.x = Math.PI * 0.5;
      const starOrb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 18), this.starCoreMat);
      topGrp.add(spireV, spireH, spireZ, starOrb);

      this.starSpriteMat = new THREE.SpriteMaterial({
        map: this._getStarTexture(),
        color: 0xffe680,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.starSprite = new THREE.Sprite(this.starSpriteMat);
      this.starSprite.scale.set(0.42, 0.42, 1);
      topGrp.add(this.starSprite);

      const spCount = 360;
      const spPos = new Float32Array(spCount * 3);
      const spSize = new Float32Array(spCount);
      const spPhase = new Float32Array(spCount);
      const spFreq = new Float32Array(spCount);
      const spCol = new Float32Array(spCount * 3);
      this.sparkleData = [];

      for (let i = 0; i < spCount; i++) {
        const t = Math.random();
        const isOuter = i > spCount * 0.65;
        spSize[i] = isOuter ? (0.16 + Math.random() * 0.16) : (0.20 + Math.random() * 0.22);
        spPhase[i] = Math.random() * Math.PI * 2;
        spFreq[i] = 8.0 + Math.random() * 14.0;
        this.sparkleData.push({
          t,
          ang: Math.random() * Math.PI * 2,
          speedT: 0.05 + Math.random() * 0.09,
          swirlSpd: (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.9),
          radJitter: isOuter ? (0.04 + Math.random() * 0.11) : (-0.06 + Math.random() * 0.10)
        });
      }
      const spGeo = new THREE.BufferGeometry();
      spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
      spGeo.setAttribute('aSize', new THREE.BufferAttribute(spSize, 1));
      spGeo.setAttribute('aPhase', new THREE.BufferAttribute(spPhase, 1));
      spGeo.setAttribute('aFreq', new THREE.BufferAttribute(spFreq, 1));
      spGeo.setAttribute('aColor', new THREE.BufferAttribute(spCol, 3));
      this.sparkleMat = this._createSparkleMaterial();
      this.sparkleMesh = new THREE.Points(spGeo, this.sparkleMat);
      this.sparkleMesh.frustumCulled = false;
      this.sparkleMesh.renderOrder = 8;
      pivot.add(this.sparkleMesh);

      const arcCount = 14;
      const arcGeo = new THREE.BufferGeometry();
      arcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(arcCount * 4 * 3), 3));
      this.arcMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(0.5, 2.4, 2.8),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
      });
      this.arcLine = new THREE.LineSegments(arcGeo, this.arcMat);
      this.arcLine.frustumCulled = false;
      this.arcLine.renderOrder = 9;
      pivot.add(this.arcLine);

      this.treeLight = new THREE.PointLight(0x44ffcc, 1.4, 5.0, 1.4);
      this.treeLight.position.set(0, treeH * 0.58, 0);
      pivot.add(this.treeLight);
    }

  setEnabled(on) {
      const next = Boolean(on);
      const changed = next !== this.enabled;
      this.enabled = next;
      if (changed) {
        this._playAnalogSound(this.enabled, false);
      }
      if (this.enabled) {
        this._booting = true;
        this._bootElapsed = 0.0;
        this._arcFlash = 1.65;
      } else {
        this._booting = false;
      }
      this._notifyState();
      return this.enabled;
    }
  toggle() {
    return this.setEnabled(!this.enabled);
  }

  setProjectorVisible(vis) {
    this.params.projectorVisible = Boolean(vis);
    if (this.projectorGroup) {
      this.projectorGroup.visible = this.params.projectorVisible;
    }
    this._notifyState();
  }

  getParams() {
    return { ...this.params, enabled: this.enabled };
  }

  setParams(partial = {}) {
    if (!partial || typeof partial !== 'object') return this.getParams();
    if (partial.enabled !== undefined) this.enabled = Boolean(partial.enabled);
    Object.assign(this.params, partial);
    if (partial.treeScale !== undefined && this.rootGroup) {
      this.rootGroup.scale.setScalar(Number(partial.treeScale) || 1.0);
    }
    if (partial.projectorVisible !== undefined && this.projectorGroup) {
      this.projectorGroup.visible = Boolean(partial.projectorVisible);
    }
    this._notifyState();
    return this.getParams();
  }

  triggerEffect(mode = 'joySurge') {
    this._pulseActive = true;
    this._pulseMode = mode;
    this._pulsePos = -0.15;
    this._pulseStrength = 1.65;

    if (mode === 'cyberArc') {
      this._pulseColor.set(0.25, 2.35, 3.10);
      this._arcFlash = 1.5;
    } else if (mode === 'prismCascade') {
      this._pulseColor.set(2.45, 0.75, 2.55);
      this._arcFlash = 0.85;
    } else {
      this._pulseColor.set(0.25, 2.45, 0.95);
      this._arcFlash = 0.45;
    }
  }

  handlePluginSignal(action, value = 1, delta = 0) {
    if (action === 'toggle') return this.toggle();
    if (action === 'joySurge' || action === 'cyberArc' || action === 'prismCascade') {
      this.triggerEffect(action);
      return true;
    }
    if (action === 'hue') return this.setParams({ hueOffset: ((Number(value) % 1) + 1) % 1 });
    if (action === 'holoMix') return this.setParams({ holoMix: Math.max(0.1, Math.min(1.0, Number(value))) });
    if (action === 'sparkle') return this.setParams({ sparkleIntensity: Math.max(0, Math.min(2.2, Number(value) * 2.2)) });
    if (action === 'spin') {
      if (delta) { this._spinAngle += delta * 0.5; return true; }
      return this.setParams({ spinSpeed: Math.max(0, Math.min(1.6, Number(value) * 1.6)) });
    }
    return false;
  }

  getPropAdapter(env = null) {
    return {
      id: 'holo_christmas_tree',
      name: '🎄 Steampunk Holo-Tree',
      kind: 'subapp',
      role: 'exhibit',
      getObject3D: () => this.rootGroup,
      onTransformChanged: () => this.rootGroup?.updateMatrixWorld(true),
      onActivate: () => this.openControlsDialog(env || this.options.env),
      onSignal: (a, v, d) => this.handlePluginSignal(a, v, d),
      getCameraFocusPose: () => {
        if (!this.rootGroup) return null;
        const p = new this.THREE.Vector3();
        this.rootGroup.getWorldPosition(p);
        return { camPos: [p.x + 0.9, p.y + 1.15, p.z + 1.45], lookPos: [p.x, p.y + 0.65, p.z] };
      }
    };
  }

  _evalColor(phase, outCol) {
    const mode = this.params.colorMode;
    const fract = (v) => v - Math.floor(v);
    if (mode === 0) {
      outCol.setHSL(fract(phase), 0.92, 0.56);
    } else if (mode === 1) {
      const t = fract(phase * 1.5);
      outCol.setHex(t < 0.33 ? 0x10e860 : (t < 0.66 ? 0xffc824 : 0xff223c));
    } else if (mode === 2) {
      const t = fract(phase * 1.4);
      outCol.setHex(t < 0.5 ? 0x00f2fe : 0xff22cc);
    } else if (mode === 3) {
      const t = fract(phase * 1.3);
      outCol.setHex(t < 0.5 ? 0x5eead4 : 0x3b82f6);
    } else {
      const t = fract(phase * 1.4);
      outCol.setHex(t < 0.5 ? 0xf59e0b : 0x14b8a6);
    }
    return outCol;
  }

  update(dtSec = 0.016) {
      if (!this.rootGroup) return;

      const nowSec = performance.now() * 0.001;
      const tmpCol = this._tmpCol;
      let bootFlicker = 0.0;
      let sputterAlpha = 1.0;

      if (this.enabled) {
        if (this._booting) {
          this._bootElapsed += dtSec;
          if (this._bootElapsed < 0.42) {
            // Stage 1: Tube & capacitor sputter inside the projector iris before pop-out
            this.emergeProgress = 0.0;
            bootFlicker = 1.0;
            sputterAlpha = Math.random() > 0.38 ? (0.3 + Math.random() * 0.9) : 0.05;
          } else if (this._bootElapsed < 2.25) {
            // Stage 2: Flickery analog CRT rise & raster lock-in
            const riseT = Math.min(1.0, (this._bootElapsed - 0.42) / 1.35);
            this.emergeProgress = riseT;
            const decay = 1.0 - (this._bootElapsed - 0.42) / 1.83;
            bootFlicker = Math.max(0, decay);
            const burst = Math.sin(nowSec * 48.0) * Math.cos(nowSec * 31.0);
            sputterAlpha = Math.random() < (0.18 * decay) ? 0.22 : (0.65 + 0.45 * burst);
            if (riseT > 0.72 && !this._bootSurgeFired) {
              this._bootSurgeFired = true;
              this.triggerEffect('joySurge');
            }
          } else {
            this.emergeProgress = 1.0;
            this._booting = false;
            this._bootSurgeFired = false;
          }
        } else {
          this.emergeProgress += (1.0 - this.emergeProgress) * Math.min(1.0, dtSec * 3.0);
        }
      } else {
        this._booting = false;
        this._bootSurgeFired = false;
        this.emergeProgress += (0.0 - this.emergeProgress) * Math.min(1.0, dtSec * 2.8);
        if (this.emergeProgress < 0.002) this.emergeProgress = 0.0;
      }

      const analogAmt = this.params.analogFlicker || 0;
      const steadyHum = 1.0 - analogAmt * (0.14 * (0.5 + 0.5 * Math.sin(nowSec * 39.0) * Math.cos(nowSec * 21.0)));
      this._flickerVal = Math.max(0.15, Math.min(1.25, sputterAlpha * steadyHum));

      // Power button pilot LED: inviting warm amber standby pulse when OFF, bright emerald when ON
      if (this._powerBtnLedMat) {
        if (this.enabled) {
          this._powerBtnLedMat.color.setHex(0x10b981);
          this._powerBtnLedMat.emissive.setHex(0x10ff88);
          this._powerBtnLedMat.emissiveIntensity = 1.35 * this._flickerVal;
        } else {
          this._powerBtnLedMat.color.setHex(0xf59e0b);
          this._powerBtnLedMat.emissive.setHex(0xff8800);
          this._powerBtnLedMat.emissiveIntensity = 0.75 + 0.65 * Math.sin(nowSec * 3.4);
        }
      }

      if (this.irisCoreMat) {
        this._evalColor(this.params.hueOffset - nowSec * 0.15 * this.params.colorSpeed, tmpCol);
        this.irisCoreMat.emissive.copy(tmpCol);
        this.irisCoreMat.emissiveIntensity = this.enabled
          ? (1.55 + Math.sin(nowSec * 5.0) * 0.4) * this._flickerVal
          : 0.22;
      }
      this.tubeGlowMats.forEach((tm, idx) => {
        this._evalColor(this.params.hueOffset + idx * 0.16 - nowSec * 0.18 * this.params.colorSpeed, tmpCol);
        tm.emissive.copy(tmpCol);
        const tubeSputter = this._booting ? (Math.sin(nowSec * 42 + idx * 1.9) > -0.2 ? 1.8 : 0.1) : this._flickerVal;
        tm.emissiveIntensity = this.enabled ? (1.25 + 0.35 * Math.sin(nowSec * 4.5 + idx)) * tubeSputter : 0.18;
      });

      const vis = this.emergeProgress > 0.005;
      if (this.treePivot) {
        this.treePivot.visible = vis;
        const e = this.emergeProgress;
        const easeOut = 1.0 - Math.pow(1.0 - e, 3);
        const radExpand = 0.12 + 0.88 * easeOut;
        this.treePivot.scale.set(radExpand, Math.max(0.01, easeOut), radExpand);
        this._spinAngle += dtSec * this.params.spinSpeed;
        this.treePivot.rotation.y = this._spinAngle + (1.0 - easeOut) * 3.8;
      }

      if (!vis) {
        if (this.treeLight) this.treeLight.intensity = 0;
        return;
      }

      if (this.params.autoEffects && this.enabled && !this._booting) {
        this._autoTimer -= dtSec;
        if (this._autoTimer <= 0) {
          this._autoTimer = Math.max(2.0, this.params.autoIntervalSec);
          const fx = ['joySurge', 'prismCascade', 'cyberArc'];
          this.triggerEffect(fx[Math.floor(Math.random() * fx.length)]);
        }
      }

      if (this._pulseActive) {
        const pSpeed = this._pulseMode === 'prismCascade' ? 1.25 : 0.92;
        this._pulsePos += dtSec * pSpeed;
        if (this._pulsePos > 1.35) {
          this._pulseActive = false;
          this._pulseStrength = 0.0;
        }
      }

      for (const mat of this.boughMats) {
        mat.uniforms.uTime.value = nowSec;
        mat.uniforms.uEmerge.value = this.emergeProgress;
        mat.uniforms.uColorMode.value = this.params.colorMode;
        mat.uniforms.uHueOffset.value = this.params.hueOffset;
        mat.uniforms.uColorSpeed.value = this.params.colorSpeed;
        mat.uniforms.uHoloMix.value = this.params.holoMix;
        mat.uniforms.uAnalogFlicker.value = analogAmt;
        mat.uniforms.uBootFlicker.value = bootFlicker;
        mat.uniforms.uPulsePos.value = this._pulsePos;
        mat.uniforms.uPulseStrength.value = this._pulseStrength;
        mat.uniforms.uPulseColor.value.copy(this._pulseColor);
      }

      if (this.innerAuraMat) {
        this._evalColor(this.params.hueOffset - nowSec * 0.12 * this.params.colorSpeed, tmpCol);
        this.innerAuraMat.color.copy(tmpCol);
        this.innerAuraMat.opacity = (0.09 + (this._pulseActive ? 0.06 : 0)) * this.params.holoMix * this.emergeProgress * this._flickerVal;
      }

      for (const gr of this.gyroRings) {
        gr.rotation.z += dtSec * (gr.userData.gyroSpeed || 0.6) * (0.4 + this.params.spinSpeed * 1.5);
      }

      if (this.topperGroup) {
        this.topperGroup.rotation.y = nowSec * 1.2;
        const pulseBoost = this._pulseActive && this._pulsePos > 0.78 ? 1.4 : 0.0;
        this._evalColor(this.params.hueOffset - nowSec * 0.15 * this.params.colorSpeed, tmpCol);
        if (this.starCoreMat) {
          this.starCoreMat.emissive.copy(tmpCol);
          this.starCoreMat.emissiveIntensity = (1.8 + pulseBoost + 0.45 * Math.sin(nowSec * 5.0)) * this._flickerVal;
        }
        if (this.starSpriteMat && this.starSprite) {
          this.starSpriteMat.color.copy(tmpCol);
          this.starSpriteMat.opacity = Math.min(1.0, 0.92 * this._flickerVal);
          const s = 0.38 + pulseBoost * 0.16 + 0.05 * Math.sin(nowSec * 4.5);
          this.starSprite.scale.set(s, s, 1);
        }
      }

      this.garlandMats.forEach((gm, idx) => {
        this._evalColor(this.params.hueOffset + idx * 0.35 - nowSec * 0.22 * this.params.colorSpeed, tmpCol);
        gm.emissive.copy(tmpCol);
        gm.emissiveIntensity = (0.95 + 0.35 * Math.sin(nowSec * 4.0 + idx)) * this.params.ornamentGlow * this._flickerVal;
      });

      for (let i = 0; i < this.ornaments.length; i++) {
        const orn = this.ornaments[i];
        const phase = this.params.hueOffset + orn.tierFrac * 0.65 + orn.angleFrac * 0.35 - nowSec * 0.18 * this.params.colorSpeed;
        this._evalColor(phase, tmpCol);
        const dw = Math.abs(orn.tierFrac - this._pulsePos);
        const waveBoost = this._pulseActive ? Math.exp(-dw * dw * 28.0) * 2.2 : 0.0;
        const ornFlick = this._booting ? (Math.sin(nowSec * 33 + i * 2.1) > -0.35 ? this._flickerVal : 0.08) : this._flickerVal;
        orn.glassMat.emissive.copy(tmpCol);
        orn.glassMat.emissiveIntensity = (0.55 + waveBoost) * this.params.ornamentGlow * ornFlick;
        orn.coreMat.color.copy(tmpCol).lerp(this._tmpWhite, 0.45);
      }

      if (this.sparkleMesh && this.sparkleMat) {
        const posAttr = this.sparkleMesh.geometry.getAttribute('position');
        const colAttr = this.sparkleMesh.geometry.getAttribute('aColor');
        const spInt = this.params.sparkleIntensity * this._flickerVal;

        for (let i = 0; i < this.sparkleData.length; i++) {
          const sp = this.sparkleData[i];
          sp.t += sp.speedT * dtSec;
          if (sp.t >= 1.0) sp.t -= 1.0;
          sp.ang += sp.swirlSpd * dtSec;

          const r = Math.max(0.04, 0.56 * (1.0 - sp.t * 0.78) + sp.radJitter);
          const y = 0.10 + sp.t * 1.40;
          posAttr.setXYZ(i, Math.cos(sp.ang) * r, y, Math.sin(sp.ang) * r);

          this._evalColor(this.params.hueOffset + sp.t * 0.7 - nowSec * 0.2 * this.params.colorSpeed, tmpCol);
          const fade = Math.sin(sp.t * Math.PI) * spInt;
          colAttr.setXYZ(i, tmpCol.r * 1.8 * fade, tmpCol.g * 1.8 * fade, tmpCol.b * 1.8 * fade);
        }
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;

        this.sparkleMat.uniforms.uTime.value = nowSec;
        this.sparkleMat.uniforms.uAlpha.value = this.emergeProgress;
        const renderer = this.options.renderer || this.app?.renderer;
        this.sparkleMat.uniforms.uPixelRatio.value = renderer?.getPixelRatio?.() || 1.0;
        this.rootGroup.getWorldScale(this._tmpWorldScale);
        this.sparkleMat.uniforms.uScale.value = this._tmpWorldScale.x;
      }

      if (this.arcLine && this.arcMat) {
        if (this._arcFlash > 0.02) {
          this._arcFlash = Math.max(0, this._arcFlash - dtSec * 1.4);
          const attr = this.arcLine.geometry.getAttribute('position');
          for (let i = 0; i < 14; i++) {
            const idx = i * 4;
            const t0 = Math.random() * 0.9;
            const t1 = Math.min(1.0, t0 + 0.14);
            const a0 = Math.random() * Math.PI * 2;
            const a1 = a0 + (Math.random() - 0.5) * 1.2;
            const r0 = 0.54 * (1.0 - t0 * 0.78);
            const r1 = 0.54 * (1.0 - t1 * 0.78);
            const ax = Math.cos(a0) * r0, ay = 0.14 + t0 * 1.28, az = Math.sin(a0) * r0;
            const bx = Math.cos(a1) * r1, by = 0.14 + t1 * 1.28, bz = Math.sin(a1) * r1;
            const mx = (ax + bx) * 0.5 + (Math.random() - 0.5) * 0.09;
            const my = (ay + by) * 0.5 + (Math.random() - 0.5) * 0.06;
            const mz = (az + bz) * 0.5 + (Math.random() - 0.5) * 0.09;
            attr.setXYZ(idx, ax, ay, az);
            attr.setXYZ(idx + 1, mx, my, mz);
            attr.setXYZ(idx + 2, mx, my, mz);
            attr.setXYZ(idx + 3, bx, by, bz);
          }
          attr.needsUpdate = true;
          this.arcMat.opacity = Math.min(1.0, this._arcFlash);
          this.arcLine.visible = true;
        } else {
          this.arcLine.visible = false;
        }
      }

      if (this.treeLight) {
        this._evalColor(this.params.hueOffset - nowSec * 0.15 * this.params.colorSpeed, tmpCol);
        this.treeLight.color.copy(tmpCol);
        this.rootGroup.getWorldScale(this._tmpWorldScale);
        this.treeLight.distance = 4.8 * this._tmpWorldScale.x;
        this.treeLight.intensity = (1.35 + (this._pulseActive ? 0.9 : 0)) * this.emergeProgress * this._flickerVal;
      }
    }
  _el(tag, attrs = {}, children = []) {
    if (typeof makeElement === 'function') {
      return makeElement(tag, attrs, children);
    }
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
        this.enabled ? '🎄 Tree ON (Retract)' : '✨ Tree OFF (Pop Out)',
        this.enabled ? '#065f46' : '#334155',
        '#10b981',
        () => this.toggle()
      );

      const colorSelect = this._el('select', {
        style: {
          width: '100%', padding: '5px', background: '#0e141f', color: '#7dd3fc',
          border: '1px solid #334155', borderRadius: '4px', fontSize: '11px', marginBottom: '6px'
        },
        onchange: (e) => {
          this.params.colorMode = parseInt(e.target.value, 10);
          this._notifyState();
        }
      }, [
        this._el('option', { value: '0' }, 'Colors: Cyber-Prism Full Rainbow'),
        this._el('option', { value: '1' }, 'Colors: Emerald, Ruby & Gold'),
        this._el('option', { value: '2' }, 'Colors: Synthwave Cyan & Magenta'),
        this._el('option', { value: '3' }, 'Colors: Aurora Borealis Ice'),
        this._el('option', { value: '4' }, 'Colors: Steampunk Amber & Teal')
      ]);
      colorSelect.value = String(this.params.colorMode);

      const sliders = {};
      const mkSlider = (label, key, min, max, step, fmt) => {
        const valEl = this._el('span', { style: { float: 'right', color: '#7dd3fc', fontWeight: 'bold' } }, fmt(this.params[key]));
        const inp = this._el('input', {
          type: 'range', min: String(min), max: String(max), step: String(step), value: String(this.params[key]),
          style: { width: '100%', accentColor: '#22d3ee', marginBottom: '4px' },
          oninput: (e) => {
            const v = parseFloat(e.target.value);
            this.setParams({ [key]: v });
            valEl.textContent = fmt(v);
          }
        });
        sliders[key] = { inp, valEl, fmt };
        return this._el('div', { style: { fontSize: '10.5px', color: '#cbd5e1' } }, [label, valEl, inp]);
      };

      const projId = 'holoTreeProj_' + Math.random().toString(36).slice(2, 7);
      const projChk = this._el('input', {
        type: 'checkbox', id: projId, checked: this.params.projectorVisible,
        onchange: () => this.setProjectorVisible(projChk.checked)
      });

      const autoId = 'holoTreeAuto_' + Math.random().toString(36).slice(2, 7);
      const autoChk = this._el('input', {
        type: 'checkbox', id: autoId, checked: this.params.autoEffects,
        onchange: () => { this.params.autoEffects = autoChk.checked; this._notifyState(); }
      });

      const rows = [];
      if (opts.showPower !== false) {
        rows.push(this._el('div', { style: { display: 'flex', gap: '5px', marginBottom: '6px' } }, [btnPower]));
      }
      if (opts.showProjectorToggle !== false) {
        rows.push(this._el('div', { style: { display: 'flex', alignItems: 'center', marginBottom: '6px', fontSize: '11px', color: '#fde68a' } }, [
          projChk, this._el('label', { htmlFor: projId, style: { marginLeft: '5px', cursor: 'pointer' } }, 'Show Steampunk Projector Base')
        ]));
      }
      rows.push(
        colorSelect,
        mkSlider('Hue Shift', 'hueOffset', 0, 1, 0.01, (v) => `${Math.round(v * 360)}°`),
        mkSlider('Color Cycle Speed', 'colorSpeed', 0, 2.0, 0.05, (v) => `${v.toFixed(2)}×`),
        mkSlider('Hologram ↔ Solid Blend', 'holoMix', 0.1, 1.0, 0.02, (v) => `${Math.round(v * 100)}%`),
        mkSlider('Analog CRT Flicker', 'analogFlicker', 0.0, 1.0, 0.02, (v) => `${Math.round(v * 100)}%`),
        mkSlider('Sparkle & Glitter', 'sparkleIntensity', 0.0, 2.2, 0.05, (v) => v.toFixed(2)),
        mkSlider('Ornament & Garland Glow', 'ornamentGlow', 0.2, 2.0, 0.05, (v) => v.toFixed(2)),
        mkSlider('Spin & Gyro Speed', 'spinSpeed', 0.0, 1.6, 0.05, (v) => v.toFixed(2)),
        mkSlider('Tree Scale', 'treeScale', 0.25, 2.0, 0.05, (v) => `${v.toFixed(2)}×`)
      );
      if (opts.showEffects !== false) {
        rows.push(
          this._el('div', { style: { display: 'flex', gap: '4px', margin: '6px 0' } }, [
            mkBtn('✨ Joy Surge', '#064e3b', '#10b981', () => this.triggerEffect('joySurge')),
            mkBtn('⚡ Cyber Arc', '#0c4a6e', '#38bdf8', () => this.triggerEffect('cyberArc')),
            mkBtn('🎆 Cascade', '#4c1d95', '#c084fc', () => this.triggerEffect('prismCascade'))
          ]),
          this._el('div', { style: { display: 'flex', alignItems: 'center', marginBottom: '4px', fontSize: '11px', color: '#fde68a' } }, [
            autoChk, this._el('label', { htmlFor: autoId, style: { marginLeft: '5px', cursor: 'pointer' } }, 'Auto-Trigger Holiday FX')
          ]),
          mkSlider('Auto-FX Interval (sec)', 'autoIntervalSec', 2.0, 15.0, 0.5, (v) => `${v.toFixed(1)}s`)
        );
      }

      const panel = this._el('div', { style: { fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: '#e2e8f0' } }, rows);
      this._uiBindings.push({ panel, btnPower, colorSelect, projChk, autoChk, sliders });
      return panel;
    }
  _syncUI() {
    this._uiBindings = this._uiBindings.filter((b) => document.contains(b.panel) || b.panel.isConnected);
    for (const b of this._uiBindings) {
      if (b.btnPower) {
        b.btnPower.textContent = this.enabled ? '🎄 Tree ON (Retract)' : '✨ Tree OFF (Pop Out)';
        b.btnPower.style.background = this.enabled ? '#065f46' : '#334155';
      }
      if (b.colorSelect) b.colorSelect.value = String(this.params.colorMode);
      if (b.projChk) b.projChk.checked = Boolean(this.params.projectorVisible);
      if (b.autoChk) b.autoChk.checked = Boolean(this.params.autoEffects);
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
    if (typeof UITools === 'undefined' || typeof UITools.makeDialog !== 'function') {
      return null;
    }
    const content = this.createControlsElement(opts);
    this.dialog = UITools.makeDialog({
      env: env || this.options.env || null,
      title: opts.title || '🎄 Steampunk Holo-Tree Studio',
      contentElement: content,
      size: opts.size || [305, 'auto'],
      position: opts.position || [Math.max(20, window.innerWidth - 332), 36],
      onClose: () => { this.dialog = null; }
    });
    return this.dialog;
  }

  dispose() {
      if (this._cleanupClick) {
        this._cleanupClick();
        this._cleanupClick = null;
      }
      if (this._analogAudioCtx && this._analogAudioCtx.state !== 'closed') {
        try { this._analogAudioCtx.close(); } catch (e) {}
      }
      this._analogAudioCtx = null;
      if (this.dialog && typeof this.dialog.close === 'function') {
        try { this.dialog.close(); } catch (e) {}
      }
      this.dialog = null;
      this._uiBindings = [];
      this._baseButtons = [];
      this._powerBtnMesh = null;
      this._powerBtnLedMat = null;
      if (this._starTex) {
        this._starTex.dispose();
        this._starTex = null;
      }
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
      this.boughMats = [];
      this.garlandMats = [];
      this.tubeGlowMats = [];
      this.ornaments = [];
      this.gyroRings = [];
    }
  _playAnalogSound(isOn = true, clickOnly = false) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!this._analogAudioCtx || this._analogAudioCtx.state === 'closed') {
          this._analogAudioCtx = new AudioCtx();
        }
        if (this._analogAudioCtx.state === 'suspended') {
          this._analogAudioCtx.resume().catch(() => {});
        }
        const ctx = this._analogAudioCtx;
        const now = ctx.currentTime;

        // Crisp brass relay click
        const clickOsc = ctx.createOscillator();
        const clickGain = ctx.createGain();
        clickOsc.type = 'square';
        clickOsc.frequency.setValueAtTime(isOn ? 180 : 130, now);
        clickOsc.frequency.exponentialRampToValueAtTime(45, now + 0.045);
        clickGain.gain.setValueAtTime(0.08, now);
        clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        clickOsc.connect(clickGain);
        clickGain.connect(ctx.destination);
        clickOsc.start(now);
        clickOsc.stop(now + 0.055);

        if (clickOnly) return;

        // Warm analog tube warm-up / power-down sweep
        const humOsc = ctx.createOscillator();
        const humGain = ctx.createGain();
        humOsc.type = 'sawtooth';
        humOsc.frequency.setValueAtTime(isOn ? 62 : 220, now + 0.04);
        humOsc.frequency.exponentialRampToValueAtTime(isOn ? 240 : 54, now + (isOn ? 0.65 : 0.35));
        humGain.gain.setValueAtTime(0.001, now + 0.04);
        humGain.gain.linearRampToValueAtTime(0.045, now + 0.14);
        humGain.gain.exponentialRampToValueAtTime(0.001, now + (isOn ? 0.72 : 0.38));
        humOsc.connect(humGain);
        humGain.connect(ctx.destination);
        humOsc.start(now + 0.04);
        humOsc.stop(now + (isOn ? 0.74 : 0.40));
      } catch (e) {}
    }

  _buildControlConsolePod(THREE, brassMat, copperMat, gunmetalMat, podY) {
      const pod = new THREE.Group();
      pod.position.set(0, podY, 0.295);
      pod.rotation.x = 0.44;

      const walnutMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.58, metalness: 0.08 });
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.048, 0.115), walnutMat);
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.012, 0.092), gunmetalMat);
      face.position.y = 0.025;
      const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(0.228, 0.010, 0.104), brassMat);
      brassTrim.position.y = 0.021;
      pod.add(housing, brassTrim, face);

      const registerBtn = (mesh, action, label) => {
        mesh.userData.holoTreeAction = action;
        mesh.userData.holoTreeLabel = label;
        this._baseButtons.push(mesh);
        return mesh;
      };

      // 1. Main Power Dome Button (left/prominent)
      const pwrBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.034, 0.014, 28), brassMat);
      pwrBezel.position.set(-0.062, 0.034, 0.004);
      registerBtn(pwrBezel, 'toggle', 'Power Tree ON/OFF');
      pod.add(pwrBezel);

      const pwrMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.95,
        roughness: 0.18,
        metalness: 0.12
      });
      const pwrDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
        pwrMat
      );
      pwrDome.position.set(-0.062, 0.038, 0.004);
      pwrDome.userData.restY = 0.038;
      registerBtn(pwrDome, 'toggle', 'Power Tree ON/OFF');
      pod.add(pwrDome);
      this._powerBtnMesh = pwrDome;
      this._powerBtnLedMat = pwrMat;

      // 2. FX Surge Button (center)
      const fxBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.024, 0.012, 24), copperMat);
      fxBezel.position.set(0.006, 0.033, 0.004);
      registerBtn(fxBezel, 'cycleFx', 'Trigger Holiday FX');
      pod.add(fxBezel);

      const fxDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.016, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.75,
          roughness: 0.20
        })
      );
      fxDome.position.set(0.006, 0.037, 0.004);
      fxDome.userData.restY = 0.037;
      registerBtn(fxDome, 'cycleFx', 'Trigger Holiday FX');
      pod.add(fxDome);

      // 3. Studio Sliders Switch Plate (right)
      const uiBezel = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.012, 0.044), brassMat);
      uiBezel.position.set(0.068, 0.032, 0.004);
      registerBtn(uiBezel, 'openControls', 'Open Tree Sliders');
      pod.add(uiBezel);

      const uiKey = new THREE.Mesh(
        new THREE.BoxGeometry(0.044, 0.010, 0.032),
        new THREE.MeshStandardMaterial({
          color: 0xfde68a,
          emissive: 0xd97706,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.55
        })
      );
      uiKey.position.set(0.068, 0.039, 0.004);
      uiKey.userData.restY = 0.039;
      registerBtn(uiKey, 'openControls', 'Open Tree Sliders');
      pod.add(uiKey);

      return pod;
    }
}

globalThis.HoloChristmasTree = HoloChristmasTree;
if (typeof module !== 'undefined' && module.exports) module.exports = HoloChristmasTree;