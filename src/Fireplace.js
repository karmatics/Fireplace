class Fireplace {
  constructor() {
    this.app = null;
    this.env = null;
    this.rootElement = null;
    this.fire = null;
    this.stageGroup = null;
    this.hudElement = null;
    this.hudButtons = {};
    this.hudStyleLabel = null;
    this.bloomEnabled = false;
    this.destroyed = false;
    this.cleanupFns = [];
    this.lastAnimTime = 0;
    this._errLogged = false;
  }

  static mountInto(appOrThree, parentGroup, options = {}) {
    return HoloFireplace.mountInto(appOrThree, parentGroup, options);
  }

  async run(env) {
    if (this.rootElement) {
      this.destroy();
    }
    this.destroyed = false;
    this.cleanupFns = [];
    this.env = env;

    if (!env || !env.container) {
      throw new Error('[Fireplace] run() requires an environment object with a valid container.');
    }

    const parentElement = env.container;
    if (parentElement === document.body) {
      document.documentElement.style.height = '100%';
      document.documentElement.style.width = '100%';
      document.documentElement.style.margin = '0';
      document.body.style.height = '100%';
      document.body.style.width = '100%';
      document.body.style.margin = '0';
    }

    parentElement.style.position = 'relative';
    parentElement.style.width = '100%';
    parentElement.style.height = '100%';
    parentElement.style.margin = '0';
    parentElement.style.padding = '0';
    parentElement.style.overflow = 'hidden';
    parentElement.style.background = '#04060b';

    const canvasId = 'fireplace-canvas-' + Math.random().toString(36).slice(2);
    const canvasContainer = makeElement('div', {
      id: canvasId,
      style: {
        position: 'absolute',
        top: '0',
        left: '0',
        right: '0',
        bottom: '0',
        overflow: 'hidden',
        background: '#04060b'
      }
    });
    parentElement.appendChild(canvasContainer);
    this.rootElement = canvasContainer;

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (!this.destroyed) {
            this.onResize(entry.contentRect.width, entry.contentRect.height);
          }
        }
      });
      ro.observe(parentElement);
      this.cleanupFns.push(() => ro.disconnect());
    }

    this.app = new ThreeJSLoader(canvasId, {
      cameraPos: { x: 0.16, y: 0.92, z: 2.95 },
      enableControls: true,
      useRaycaster: true,
      lighting: false,
      environment: false,
      fov: 46
    });

    await this.app.init(canvasContainer);
    if (this.destroyed) return this;

    const THREE = this.app.THREE;
    this.app.scene.background = new THREE.Color(0x04060b);
    if (this.app.controls) {
      const c = this.app.controls;
      c.target.set(0, 0.54, -0.10);
      c.minDistance = 1.15;
      c.maxDistance = 6.2;
      c.minAzimuthAngle = -1.15;
      c.maxAzimuthAngle = 1.15;
      c.maxPolarAngle = Math.PI * 0.53;
      c.update();
    }

    const hemi = new THREE.HemisphereLight(0x7a92c4, 0x160e08, 0.28);
    this.app.scene.add(hemi);
    const rim = new THREE.DirectionalLight(0x52adff, 0.28);
    rim.position.set(-2.8, 2.4, 2.8);
    this.app.scene.add(rim);

    this.fire = HoloFireplace.mountInto(this.app, this.app.scene, {
      position: [0, 0, 0],
      enabled: true,
      interactive: true,
      showStoneSurround: true,
      env: this.env,
      onStateChange: () => this._syncHUD()
    });

    this._buildDemoWorkshop();
    this._buildQuickHUD(canvasContainer);

    const onKey = (e) => {
      const ae = document.activeElement;
      const tag = (ae && ae.tagName ? ae.tagName : '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (ae && ae.isContentEditable)) return;
      if (e.key === 'ArrowRight') this.fire?.nextPreset(1);
      else if (e.key === 'ArrowLeft') this.fire?.nextPreset(-1);
    };
    window.addEventListener('keydown', onKey);
    this.cleanupFns.push(() => window.removeEventListener('keydown', onKey));

    this.lastAnimTime = performance.now();
    this.app.onUpdateCallback = () => {
      const now = performance.now();
      const dtSec = Math.min(0.1, (now - this.lastAnimTime) / 1000);
      this.lastAnimTime = now;
      try {
        if (this.fire) this.fire.update(dtSec);
      } catch (e) {
        if (!this._errLogged) {
          this._errLogged = true;
          console.error('[Fireplace] update error:', e);
        }
      }
    };

    window.basic3d = this;
    return this;
  }

  _buildDemoWorkshop() {
    const THREE = this.app.THREE;
    const group = new THREE.Group();
    group.name = 'DemoWorkshop';

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x171d29, roughness: 0.86, metalness: 0.34, side: THREE.DoubleSide
    });
    group.add(this.fire.createWallWithHole({ width: 9, height: 3.6, floorY: -0.10, material: wallMat }));

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 7),
      new THREE.MeshStandardMaterial({ color: 0x0b1016, roughness: 0.55, metalness: 0.42 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -0.10, 3.5);
    group.add(floor);

    const copper = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.82, roughness: 0.32 });
    const pipeL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 3.5, 16), copper);
    pipeL.position.set(-2.25, 1.65, 0.06);
    const pipeR = pipeL.clone();
    pipeR.position.x = 2.25;
    const pipeH = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 9, 16), copper);
    pipeH.rotation.z = Math.PI / 2;
    pipeH.position.set(0, 2.95, 0.06);
    group.add(pipeL, pipeR, pipeH);

    this.app.scene.add(group);
    this.stageGroup = group;
  }

  _buildQuickHUD(parentContainer) {
    const mkBtn = (label, bg, color, fn) => {
      const b = makeElement('button', {
        style: {
          padding: '6px 10px', background: bg, color, border: '1px solid rgba(255,255,255,0.14)',
          borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11.5px', whiteSpace: 'nowrap'
        }
      }, label);
      b.onclick = fn;
      return b;
    };

    const btnPower = mkBtn('🔥 Fire ON', '#7c2d12', '#fed7aa', () => this.fire?.toggle());
    const btnPrev = mkBtn('◀', '#1f2937', '#e5e7eb', () => this.fire?.nextPreset(-1));
    const label = makeElement('div', {
      style: {
        minWidth: '190px', textAlign: 'center', padding: '6px 8px', fontSize: '12px',
        fontWeight: 'bold', color: '#fde68a', whiteSpace: 'nowrap', alignSelf: 'center'
      }
    }, '');
    const btnNext = mkBtn('▶', '#1f2937', '#e5e7eb', () => this.fire?.nextPreset(1));
    const btnAuto = mkBtn('🔄 Auto', '#1f2937', '#bae6fd', () => {
      if (this.fire) this.fire.setParams({ autoCycle: !this.fire.params.autoCycle });
    });
    const btnFlare = mkBtn('💥 Flare', '#4a1d0a', '#fdba74', () => this.fire?.flare(1));
    const btnArc = mkBtn('⚡ Arc', '#0c4a6e', '#7dd3fc', () => this.fire?.triggerArc(1.35));
    const btnSound = mkBtn('🔇 Sound', '#1f2937', '#a7f3d0', () => {
      if (this.fire) this.fire.setSoundEnabled(!this.fire.params.sound);
    });
    const btnBloom = mkBtn('🌟 Bloom', '#1f2937', '#d8b4fe', () => this.toggleBloom());
    const btnControls = mkBtn('🎛 Controls', '#3b2810', '#fde68a', () => this.openControls());

    const hud = makeElement('div', {
      style: {
        position: 'absolute', bottom: '16px', left: '50%', transform: 'translateX(-50%)',
        zIndex: '100', display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center',
        background: 'rgba(12, 17, 26, 0.88)', backdropFilter: 'blur(8px)',
        border: '1px solid rgba(255,255,255,0.16)', borderRadius: '12px', padding: '8px 12px',
        boxShadow: '0 8px 28px rgba(0,0,0,0.6)', maxWidth: '96%'
      }
    }, [btnPower, btnPrev, label, btnNext, btnAuto, btnFlare, btnArc, btnSound, btnBloom, btnControls]);

    parentContainer.appendChild(hud);
    this.hudElement = hud;
    this.hudStyleLabel = label;
    this.hudButtons = { power: btnPower, auto: btnAuto, sound: btnSound, bloom: btnBloom };
    this._syncHUD();
  }

  _syncHUD() {
    const f = this.fire;
    const b = this.hudButtons;
    if (!f || !b || !b.power) return;
    const prm = f.getParams();
    b.power.textContent = f.enabled ? '🔥 Fire ON' : '✨ Ignite';
    b.power.style.background = f.enabled ? '#7c2d12' : '#334155';
    if (this.hudStyleLabel) this.hudStyleLabel.textContent = f.getPresetName();
    b.auto.textContent = prm.autoCycle ? '🔄 Auto ON' : '🔄 Auto';
    b.auto.style.background = prm.autoCycle ? '#075985' : '#1f2937';
    b.sound.textContent = prm.sound ? '🔊 Sound ON' : '🔇 Sound';
    b.sound.style.background = prm.sound ? '#065f46' : '#1f2937';
    b.bloom.textContent = this.bloomEnabled ? '🌟 Bloom ON' : '🌟 Bloom';
    b.bloom.style.background = this.bloomEnabled ? '#5b21b6' : '#1f2937';
  }

  async toggleBloom() {
    const want = !this.bloomEnabled;
    if (want && this.app && !this.app.composer && this.app.setupBloom) {
      await this.app.setupBloom({ strength: 0.72, radius: 0.52, threshold: 0.68 });
    }
    if (this.destroyed || !this.app) return false;
    this.bloomEnabled = want && Boolean(this.app.composer);
    this.app.setBloom?.(this.bloomEnabled);
    this._syncHUD();
    return this.bloomEnabled;
  }

  openControls() {
    return this.fire ? this.fire.openControlsDialog(this.env) : null;
  }

  createControlsElement(options = {}) {
    return this.fire ? this.fire.createControlsElement(options) : null;
  }

  onResize(width, height) {
    if (this.app && typeof this.app.resize === 'function') {
      this.app.resize(width, height);
    }
    if (this.app?.composer && width > 0 && height > 0) {
      this.app.composer.setSize(width, height);
    }
  }

  destroy() {
    this.destroyed = true;
    if (this.fire) {
      this.fire.dispose();
      this.fire = null;
    }
    if (this.stageGroup) {
      if (this.stageGroup.parent) this.stageGroup.parent.remove(this.stageGroup);
      this.stageGroup.traverse((c) => {
        c.geometry?.dispose?.();
        c.material?.dispose?.();
      });
      this.stageGroup = null;
    }
    if (this.hudElement && this.hudElement.parentElement) {
      this.hudElement.parentElement.removeChild(this.hudElement);
    }
    this.hudElement = null;
    this.hudButtons = {};
    for (const fn of this.cleanupFns.splice(0)) {
      try { fn(); } catch (e) {}
    }
    if (this.app && typeof this.app.destroy === 'function') {
      try { this.app.destroy(); } catch (e) {}
    }
    if (this.rootElement && this.rootElement.parentElement) {
      this.rootElement.parentElement.removeChild(this.rootElement);
    }
    this.rootElement = null;
    this.app = null;
    if (window.basic3d === this) window.basic3d = null;
  }
}

globalThis.Fireplace = Fireplace;
if (typeof module !== 'undefined' && module.exports) module.exports = Fireplace;