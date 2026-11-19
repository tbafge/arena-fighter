    // ============================================================================
    // 1. PROCEDURAL WEB AUDIO SYNTH ENGINE (ZERO EXTERNAL ASSETS)
    // ============================================================================
    class SoundEngine {
      constructor() {
        this.ctx = null;
        this.muted = false;
      }
      init() {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
      }
      play(type) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        if (type === 'ui') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(580, now);
          osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.start(now);
          osc.stop(now + 0.06);
        } else if (type === 'swing1' || type === 'swing2' || type === 'swing3') {
          osc.type = 'triangle';
          const baseFreq = type === 'swing1' ? 320 : (type === 'swing2' ? 260 : 190);
          osc.frequency.setValueAtTime(baseFreq, now);
          osc.frequency.exponentialRampToValueAtTime(65, now + 0.14);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc.start(now);
          osc.stop(now + 0.14);
        } else if (type === 'hit') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
          gain.gain.setValueAtTime(0.22, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.start(now);
          osc.stop(now + 0.12);
        } else if (type === 'heavyHit' || type === 'wallSplat') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(125, now);
          osc.frequency.exponentialRampToValueAtTime(28, now + 0.26);
          gain.gain.setValueAtTime(0.28, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
          osc.start(now);
          osc.stop(now + 0.26);
        } else if (type === 'gunshot' || type === 'gunHeavy') {
          const heavy = type === 'gunHeavy';
          osc.type = 'square';
          osc.frequency.setValueAtTime(heavy ? 520 : 900, now);
          osc.frequency.exponentialRampToValueAtTime(heavy ? 45 : 70, now + (heavy ? 0.22 : 0.07));
          gain.gain.setValueAtTime(heavy ? 0.2 : 0.11, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.22 : 0.07));
          osc.start(now);
          osc.stop(now + (heavy ? 0.22 : 0.07));
        } else if (type === 'chase') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(340, now);
          osc.frequency.exponentialRampToValueAtTime(980, now + 0.18);
          gain.gain.setValueAtTime(0.15, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.start(now);
          osc.stop(now + 0.18);
        } else if (type === 'parry' || type === 'justDunk' || type === 'comboBreak') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.setValueAtTime(780, now + 0.05);
          osc.frequency.exponentialRampToValueAtTime(1240, now + 0.28);
          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.start(now);
          osc.stop(now + 0.28);
        } else if (type === 'gong') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(110, now);
          osc.frequency.exponentialRampToValueAtTime(55, now + 0.85);
          gain.gain.setValueAtTime(0.32, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
          osc.start(now);
          osc.stop(now + 0.85);
        }
      }
    }
    const sfx = new SoundEngine();

    function toggleAudioMute() {
      sfx.muted = !sfx.muted;
      document.querySelectorAll('.mute-btn').forEach(btn => { btn.textContent = sfx.muted ? '🔇 SFX: OFF' : '🔊 SFX: ON'; });
    }
