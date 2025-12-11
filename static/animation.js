// Verificar se é a página da dashboard
if (window.location.pathname.includes('/dashboard')) {
    console.log("Dashboard detectada - efeitos reduzidos");
} else {
   console.log("JavaScript carregado! ");

document.addEventListener('DOMContentLoaded', function() {
    console.log("DOM carregado, iniciando animações de BOLINHAS COLORIDAS...");
    
    // Criar canvas
    const canvas = document.createElement('canvas');
    canvas.id = 'background-canvas';
    canvas.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: -1;
    `;
    
    document.body.insertBefore(canvas, document.body.firstChild);
    
    const ctx = canvas.getContext('2d');
    let particles = [];
    let mouse = { x: null, y: null, radius: 200 };
    let hue = 0; // Para mudança de cor
    
    // Configurar tamanho do canvas
    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        initParticles();
    }
    
    // Classe Partícula - Bolinhas Coloridas
    class Particle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 4 + 2; // Bolinhas maiores
            this.baseSize = this.size;
            this.speedX = (Math.random() - 0.5) * 1.5;
            this.speedY = (Math.random() - 0.5) * 1.5;
            this.color = `hsl(${Math.random() * 360}, 70%, 60%)`;
            this.baseHue = Math.random() * 360;
            this.pulseSpeed = Math.random() * 0.02 + 0.01;
            this.pulseOffset = Math.random() * Math.PI * 2;
        }
        
        update(time) {
            // Mudança de cor gradual
            const hueShift = (time * 50 + this.baseHue) % 360;
            this.color = `hsl(${hueShift}, 80%, 65%)`;
            
            // Movimento com pulso
            const pulse = Math.sin(time * this.pulseSpeed + this.pulseOffset) * 0.5 + 1;
            this.size = this.baseSize * pulse;
            
            // Movimento básico
            this.x += this.speedX * pulse;
            this.y += this.speedY * pulse;
            
            // Interação com mouse
            if (mouse.x !== null && mouse.y !== null) {
                const dx = mouse.x - this.x;
                const dy = mouse.y - this.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance < mouse.radius) {
                    const force = (mouse.radius - distance) / mouse.radius;
                    const angle = Math.atan2(dy, dx);
                    
                    // Fugir do mouse
                    this.x -= Math.cos(angle) * force * 8;
                    this.y -= Math.sin(angle) * force * 8;
                    
                    // Brilhar mais perto do mouse
                    this.size = this.baseSize * (1 + force * 2);
                }
            }
            
            // Rebater nas bordas com efeito
            if (this.x <= 0 || this.x >= canvas.width) {
                this.speedX *= -1;
                // Efeito de partícula nova na borda
                this.color = `hsl(${Math.random() * 360}, 80%, 70%)`;
            }
            if (this.y <= 0 || this.y >= canvas.height) {
                this.speedY *= -1;
                this.color = `hsl(${Math.random() * 360}, 80%, 70%)`;
            }
            
            // Manter dentro dos limites
            this.x = Math.max(0, Math.min(canvas.width, this.x));
            this.y = Math.max(0, Math.min(canvas.height, this.y));
        }
        
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            
            // Gradiente brilhante para as bolinhas
            const gradient = ctx.createRadialGradient(
                this.x, this.y, 0,
                this.x, this.y, this.size
            );
            gradient.addColorStop(0, this.color);
            gradient.addColorStop(0.7, this.color);
            gradient.addColorStop(1, 'transparent');
            
            ctx.fillStyle = gradient;
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 15;
            ctx.globalAlpha = 0.8;
            ctx.fill();
            
            // Reset shadow
            ctx.shadowBlur = 0;
        }
    }
    
    function initParticles() {
        particles = [];
        // Mais partículas para efeito mais denso
        const particleCount = Math.min(150, Math.floor((canvas.width * canvas.height) / 2000));
        
        for (let i = 0; i < particleCount; i++) {
            particles.push(new Particle());
        }
        console.log(`${particles.length} bolinhas coloridas criadas!`);
    }
    
    function animate() {
        const time = Date.now() * 0.001;
        
        // Fundo com gradiente que muda de cor
        hue = (hue + 0.3) % 360;
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, `hsla(${hue}, 40%, 8%, 0.8)`);
        gradient.addColorStop(0.5, `hsla(${(hue + 60) % 360}, 40%, 6%, 0.9)`);
        gradient.addColorStop(1, `hsla(${(hue + 120) % 360}, 40%, 8%, 0.8)`);
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Desenhar conexões coloridas entre bolinhas próximas
        ctx.lineWidth = 1.5;
        
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance < 120) {
                    // Cor da linha baseada nas cores das partículas
                    const alpha = 0.4 * (1 - distance / 120);
                    ctx.strokeStyle = `hsla(${(hue + 180) % 360}, 70%, 60%, ${alpha})`;
                    ctx.globalAlpha = alpha;
                    
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                }
            }
        }
        
        // Atualizar e desenhar bolinhas
        particles.forEach(particle => {
            particle.update(time);
            particle.draw();
        });
        
        // Efeitos especiais para formulários
        if (document.querySelector('.form-login') || document.querySelector('.form-cadastro')) {
            drawFormEffects();
        }
        
        requestAnimationFrame(animate);
    }
    
    // Efeitos especiais para formulários
    function drawFormEffects() {
        const form = document.querySelector('.form-login') || document.querySelector('.form-cadastro');
        if (!form) return;
        
        const rect = form.getBoundingClientRect();
        const time = Date.now() * 0.002;
        
        ctx.save();
        
        // Arco-íris pulsante ao redor do formulário
        for (let i = 0; i < 6; i++) {
            const offset = time + i * 0.3;
            const pulse = Math.sin(offset) * 8 + 15;
            const rainbowHue = (hue + i * 60) % 360;
            
            ctx.strokeStyle = `hsla(${rainbowHue}, 80%, 60%, 0.3)`;
            ctx.lineWidth = 2 + Math.sin(offset) * 1;
            ctx.setLineDash([5, 5]);
            
            ctx.beginPath();
            ctx.roundRect(
                rect.left - pulse, 
                rect.top - pulse, 
                rect.width + pulse * 2, 
                rect.height + pulse * 2, 
                20
            );
            ctx.stroke();
        }
        
        ctx.restore();
    }
    
    // Rastrear posição do mouse
    window.addEventListener('mousemove', function(e) {
        mouse.x = e.x;
        mouse.y = e.y;
        
        // Criar partículas extras ao mover o mouse rapidamente
        if (Math.abs(e.movementX) > 5 || Math.abs(e.movementY) > 5) {
            createMouseParticles(e.x, e.y);
        }
    });
    
    window.addEventListener('mouseout', function() {
        mouse.x = null;
        mouse.y = null;
    });
    
    // Criar partículas no rastro do mouse
    function createMouseParticles(x, y) {
        for (let i = 0; i < 3; i++) {
            const particle = new Particle();
            particle.x = x + (Math.random() - 0.5) * 50;
            particle.y = y + (Math.random() - 0.5) * 50;
            particle.size = Math.random() * 2 + 1;
            particle.speedX = (Math.random() - 0.5) * 3;
            particle.speedY = (Math.random() - 0.5) * 3;
            particle.baseHue = hue;
            particles.push(particle);
            
            // Remover após um tempo
            setTimeout(() => {
                const index = particles.indexOf(particle);
                if (index > -1) particles.splice(index, 1);
            }, 2000);
        }
    }
    
    // Efeitos interativos nos inputs
    function addInputEffects() {
        const inputs = document.querySelectorAll('input, textarea');
        inputs.forEach(input => {
            input.addEventListener('focus', function() {
                this.style.borderColor = `hsl(${hue % 360}, 80%, 60%)`;
                this.style.boxShadow = `0 0 25px hsl(${hue % 360}, 80%, 60%, 0.4)`;
                createInputParticles(this);
            });
            
            input.addEventListener('blur', function() {
                this.style.borderColor = '';
                this.style.boxShadow = '';
            });
        });
    }
    
    function createInputParticles(input) {
        const rect = input.getBoundingClientRect();
        for (let i = 0; i < 8; i++) {
            setTimeout(() => {
                const particle = new Particle();
                particle.x = rect.left + Math.random() * rect.width;
                particle.y = rect.bottom;
                particle.speedY = -Math.random() * 3 - 1;
                particle.speedX = (Math.random() - 0.5) * 2;
                particle.size = Math.random() * 3 + 1;
                particle.baseHue = (hue + Math.random() * 60) % 360;
                particles.push(particle);
                
                setTimeout(() => {
                    const index = particles.indexOf(particle);
                    if (index > -1) particles.splice(index, 1);
                }, 1500);
            }, i * 80);
        }
    }
    
    // Iniciar tudo
    resizeCanvas();
    animate();
    addInputEffects();
    window.addEventListener('resize', resizeCanvas);
    
    console.log("🌈 Bolinhas coloridas ativadas! Movimente o mouse para ver efeitos!");
});

// Efeito de digitação colorido
function typeWriterEffect() {
    const title = document.querySelector('.form-login h2, .form-cadastro h2');
    if (title && !title.dataset.typed) {
        title.dataset.typed = 'true';
        const text = title.textContent;
        title.textContent = '';
        title.style.background = 'linear-gradient(45deg, #405DE6, #E1306C, #4CB5F9)';
        title.style.webkitBackgroundClip = 'text';
        title.style.webkitTextFillColor = 'transparent';
        title.style.backgroundSize = '200% 200%';
        title.style.animation = 'gradientShift 3s ease infinite';
        
        let i = 0;
        function type() {
            if (i < text.length) {
                title.textContent += text.charAt(i);
                i++;
                setTimeout(type, 80);
            }
        }
        type();
    }
}

// Iniciar efeitos
setTimeout(typeWriterEffect, 500);

// Adicionar keyframes para animação de gradiente
const style = document.createElement('style');
style.textContent = `
    @keyframes gradientShift {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
    }
`;
document.head.appendChild(style);
}