// Background Runtime — Keeps game simulation, rendering, timers, and audio
// running smoothly even when switching tabs, minimizing, or using other windows/apps.
(function (global) {
    'use strict';

    class BackgroundKeepAlive {
        constructor() {
            this.audioCtx = null;
            this.started = false;
            this.lockHeld = false;
            this._bindAutoUnlock();
            this._acquireWebLock();
        }

        _acquireWebLock() {
            if (this.lockHeld) return;
            try {
                if (navigator && navigator.locks && typeof navigator.locks.request === 'function') {
                    this.lockHeld = true;
                    navigator.locks.request('devdas_game_bg_runtime_lock', () => new Promise(() => {}))
                        .catch(() => { this.lockHeld = false; });
                }
            } catch (e) {
                this.lockHeld = false;
            }
        }

        _bindAutoUnlock() {
            const kick = () => this.ensureAudioKeepAlive();
            window.addEventListener('pointerdown', kick, { passive: true });
            window.addEventListener('keydown', kick, { passive: true });
            window.addEventListener('touchstart', kick, { passive: true });
            document.addEventListener('visibilitychange', () => {
                if (this.audioCtx && this.audioCtx.state === 'suspended') {
                    this.audioCtx.resume().catch(() => {});
                }
            });
        }

        ensureAudioKeepAlive() {
            if (this.started) {
                if (this.audioCtx && this.audioCtx.state === 'suspended') {
                    this.audioCtx.resume().catch(() => {});
                }
                return;
            }
            try {
                const Ctx = global.AudioContext || global.webkitAudioContext;
                if (!Ctx) return;
                const ctx = new Ctx();
                // Sub-audible infrasonic keepalive (~ -90 dBFS at 18 Hz): inaudible while
                // preventing Chromium from throttling timers or freezing background/occluded tabs.
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.value = 18;
                gain.gain.value = 0.00003;
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                if (ctx.state === 'suspended') {
                    ctx.resume().catch(() => {});
                }
                this.audioCtx = ctx;
                this.started = true;
            } catch (e) {
                // Ignore if audio is blocked prior to user interaction
            }
        }
    }

    function createWorkerTicker(intervalMs, onTick) {
        let worker = null;
        let blobUrl = null;
        let fallbackId = null;
        let stopped = false;

        const startFallback = () => {
            if (stopped || fallbackId !== null) return;
            fallbackId = setInterval(onTick, intervalMs);
        };

        const cleanupWorker = () => {
            if (worker) {
                try {
                    worker.postMessage({ cmd: 'stop' });
                    worker.terminate();
                } catch (e) { /* ignore */ }
                worker = null;
            }
            if (blobUrl) {
                try { URL.revokeObjectURL(blobUrl); } catch (e) { /* ignore */ }
                blobUrl = null;
            }
        };

        try {
            if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
                const code = `
                    let timer = null;
                    self.onmessage = function(e) {
                        const d = e.data || {};
                        if (d.cmd === 'start') {
                            if (timer) clearInterval(timer);
                            const ms = Math.max(8, Number(d.ms) || 16);
                            timer = setInterval(function() { self.postMessage(1); }, ms);
                        } else if (d.cmd === 'stop') {
                            if (timer) { clearInterval(timer); timer = null; }
                        }
                    };
                `;
                const blob = new Blob([code], { type: 'application/javascript' });
                blobUrl = URL.createObjectURL(blob);
                worker = new Worker(blobUrl);
                worker.onmessage = () => {
                    if (!stopped) onTick();
                };
                worker.onerror = () => {
                    cleanupWorker();
                    startFallback();
                };
                worker.postMessage({ cmd: 'start', ms: intervalMs });
            } else {
                startFallback();
            }
        } catch (e) {
            // Expected on file:// in Chromium (opaque origin); seamlessly fall back to interval
            cleanupWorker();
            startFallback();
        }

        return {
            get usingWorker() { return Boolean(worker); },
            stop() {
                stopped = true;
                cleanupWorker();
                if (fallbackId !== null) {
                    clearInterval(fallbackId);
                    fallbackId = null;
                }
            }
        };
    }

    class BackgroundLoop {
        /**
         * Dual-clock game loop: uses requestAnimationFrame while foreground/visible
         * and seamlessly hands off to an unthrottled Web Worker ticker whenever
         * the tab is hidden or the window is behind another application.
         */
        constructor(stepFn, renderFn, options = {}) {
            this.stepFn = stepFn;
            this.renderFn = typeof renderFn === 'function' ? renderFn : null;
            this.fps = options.fps || 60;
            this.intervalMs = Math.max(8, Math.round(1000 / this.fps));
            this.maxStepDt = options.maxStepDt || 0.05;
            this.substepDt = options.substepDt || (1 / 60);
            this.maxCatchup = options.maxCatchup || 1.25;
            this.rafStallMs = options.rafStallMs || 28;

            this.running = false;
            this.inTick = false;
            this.lastSimTime = 0;
            this.lastRafTime = 0;
            this.rafId = null;
            this.ticker = null;

            this._boundRaf = this._onRaf.bind(this);
            this._boundWorkerTick = this._onWorkerTick.bind(this);
            this._boundVisibility = this._onVisibilityChange.bind(this);
        }

        start() {
            if (this.running) return;
            this.running = true;
            const now = performance.now();
            this.lastSimTime = now;
            this.lastRafTime = now;

            this.rafId = requestAnimationFrame(this._boundRaf);
            this.ticker = createWorkerTicker(this.intervalMs, this._boundWorkerTick);
            document.addEventListener('visibilitychange', this._boundVisibility);
        }

        stop() {
            if (!this.running) return;
            this.running = false;
            if (this.rafId !== null) {
                cancelAnimationFrame(this.rafId);
                this.rafId = null;
            }
            if (this.ticker) {
                this.ticker.stop();
                this.ticker = null;
            }
            document.removeEventListener('visibilitychange', this._boundVisibility);
        }

        _onRaf() {
            if (!this.running) return;
            const now = performance.now();
            this.lastRafTime = now;
            this._tick(now);
            if (this.running) {
                this.rafId = requestAnimationFrame(this._boundRaf);
            }
        }

        _onWorkerTick() {
            if (!this.running) return;
            const now = performance.now();
            // Take over whenever tab is hidden OR window is occluded/covered and rAF stalled
            if (document.hidden || (now - this.lastRafTime) >= this.rafStallMs) {
                this._tick(now);
            }
        }

        _onVisibilityChange() {
            if (!this.running) return;
            const now = performance.now();
            this._tick(now);
            if (!document.hidden && this.rafId === null) {
                this.rafId = requestAnimationFrame(this._boundRaf);
            }
        }

        _tick(now) {
            if (this.inTick || !this.running) return;
            this.inTick = true;
            try {
                let elapsed = (now - this.lastSimTime) / 1000;
                if (elapsed <= 0.0005) return;
                this.lastSimTime = now;

                elapsed = Math.min(elapsed, this.maxCatchup);

                if (elapsed <= this.maxStepDt) {
                    this.stepFn(elapsed);
                } else {
                    let remaining = elapsed;
                    while (remaining > 0.0001 && this.running) {
                        const dt = Math.min(this.substepDt, remaining);
                        this.stepFn(dt);
                        remaining -= dt;
                    }
                }

                if (this.running && this.renderFn) {
                    this.renderFn();
                }
            } finally {
                this.inTick = false;
            }
        }
    }

    class BackgroundInterval {
        constructor(callback, intervalMs = 1000) {
            this.callback = callback;
            this.intervalMs = Math.max(16, intervalMs);
            this.ticker = null;
        }

        start() {
            this.stop();
            this.ticker = createWorkerTicker(this.intervalMs, () => {
                this.callback();
            });
        }

        stop() {
            if (this.ticker) {
                this.ticker.stop();
                this.ticker = null;
            }
        }
    }

    const keepAlive = new BackgroundKeepAlive();

    global.BackgroundRuntime = {
        Loop: BackgroundLoop,
        Interval: BackgroundInterval,
        keepAlive,
        unlock() {
            keepAlive.ensureAudioKeepAlive();
        }
    };
})(window);
