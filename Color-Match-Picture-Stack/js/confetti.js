    // Lightweight Confetti Particle Canvas System
class ConfettiEngine {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.bgLoop = null;
        // Move canvas inside the ratio-shell so it stays within the 9:16 area
        const shell = document.querySelector('.ratio-shell');
        if (shell && this.canvas.parentNode !== shell) {
            shell.insertBefore(this.canvas, shell.firstChild);
        }
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        if (!this.canvas) return;
        const shell = document.querySelector('.ratio-shell') || document.body;
        const rect = shell.getBoundingClientRect();
        this.canvas.width = rect.width || window.innerWidth;
        this.canvas.height = rect.height || window.innerHeight;
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    explode(count = 120) {
        if (!this.canvas) return;
        this.resize();

        const colors = [
            '#f59e0b', '#d97706', '#10b981', '#ef4444', 
            '#3b82f6', '#8b5cf6', '#ec4899', '#fef08a'
        ];

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 4 + Math.random() * 9;
            this.particles.push({
                x: this.canvas.width / 2 + (Math.random() - 0.5) * 200,
                y: this.canvas.height * 0.45 + (Math.random() - 0.5) * 100,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 3,
                gravity: 0.18 + Math.random() * 0.08,
                drag: 0.98,
                size: 7 + Math.random() * 7,
                rotation: Math.random() * 360,
                vRot: (Math.random() - 0.5) * 12,
                color: colors[Math.floor(Math.random() * colors.length)],
                opacity: 1,
                decay: 0.007 + Math.random() * 0.007,
                shape: Math.random() > 0.4 ? 'rect' : 'circle'
            });
        }

        if (!this.bgLoop) {
            this.bgLoop = new BackgroundRuntime.Loop(
                (dt) => this.step(dt),
                () => this.render(),
                { fps: 60, maxStepDt: 0.05, substepDt: 1 / 60, maxCatchup: 0.5 }
            );
        }
        this.bgLoop.start();
    }

    step(dt) {
        if (!this.ctx) return;
        const scale = dt * 60;

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            const dragPow = Math.pow(p.drag, scale);
            p.vx *= dragPow;
            p.vy *= dragPow;
            p.vy += p.gravity * scale;
            p.x += p.vx * scale;
            p.y += p.vy * scale;
            p.rotation += p.vRot * scale;
            p.opacity -= p.decay * scale;

            if (p.opacity <= 0 || p.y > this.canvas.height) {
                this.particles.splice(i, 1);
            }
        }

        if (this.particles.length === 0 && this.bgLoop) {
            this.bgLoop.stop();
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    render() {
        if (!this.ctx) return;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            this.ctx.save();
            this.ctx.translate(p.x, p.y);
            this.ctx.rotate((p.rotation * Math.PI) / 180);
            this.ctx.globalAlpha = Math.max(0, p.opacity);
            this.ctx.fillStyle = p.color;

            if (p.shape === 'rect') {
                this.ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
            } else {
                this.ctx.beginPath();
                this.ctx.arc(0, 0, p.size / 3, 0, Math.PI * 2);
                this.ctx.fill();
            }

            this.ctx.restore();
        }
    }
}

window.ConfettiEngine = ConfettiEngine;
