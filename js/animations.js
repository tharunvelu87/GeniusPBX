/**
 * GeniusPBX - Advanced Animations & Interactions
 * Smooth 60fps animations with performance optimization
 */

(function() {
    'use strict';

    // Animation state management
    const AnimationState = {
        scrollTriggers: new Map(),
        intersectionObserver: null,
        tiltElements: new Map(),
        typewriterElements: new Map(),
        countUpElements: new Map(),
        isReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches
    };

    // Utility functions
    const Utils = {
        // Easing functions for smooth animations
        easing: {
            easeOutCubic: t => 1 - Math.pow(1 - t, 3),
            easeInOutCubic: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
            easeOutElastic: t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1
        },

        // Linear interpolation
        lerp: (start, end, factor) => start + (end - start) * factor,

        // Map a value from one range to another
        mapRange: (value, inMin, inMax, outMin, outMax) => {
            return (value - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
        },

        // Clamp a value between min and max
        clamp: (value, min, max) => Math.min(Math.max(value, min), max),

        // Get element's position relative to viewport
        getElementPosition: (element) => {
            const rect = element.getBoundingClientRect();
            return {
                top: rect.top,
                bottom: rect.bottom,
                left: rect.left,
                right: rect.right,
                centerX: rect.left + rect.width / 2,
                centerY: rect.top + rect.height / 2
            };
        }
    };

    // Scroll-triggered animations using Intersection Observer
    const ScrollAnimations = {
        init() {
            if (AnimationState.isReducedMotion) return;
            
            this.setupIntersectionObserver();
            this.observeElements();
        },

        setupIntersectionObserver() {
            const options = {
                root: null,
                rootMargin: '-10% 0px -10% 0px',
                threshold: [0, 0.1, 0.5, 1]
            };

            AnimationState.intersectionObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => this.handleIntersection(entry));
            }, options);
        },

        observeElements() {
            // Observe scroll reveal elements
            document.querySelectorAll('.scroll-reveal, .scroll-reveal-left, .scroll-reveal-right, .scroll-reveal-scale').forEach(element => {
                AnimationState.intersectionObserver.observe(element);
            });

            // Observe staggered elements
            document.querySelectorAll('.features__grid .feature-card').forEach((element, index) => {
                element.style.transitionDelay = `${index * 0.1}s`;
                element.classList.add('scroll-reveal');
                AnimationState.intersectionObserver.observe(element);
            });

            // Observe integration items
            document.querySelectorAll('.integration-item').forEach((element, index) => {
                element.style.transitionDelay = `${index * 0.05}s`;
                element.classList.add('scroll-reveal-scale');
                AnimationState.intersectionObserver.observe(element);
            });
        },

        handleIntersection(entry) {
            if (entry.isIntersecting && entry.intersectionRatio > 0.1) {
                this.animateElement(entry.target);
            }
        },

        animateElement(element) {
            // Add active class for CSS transitions
            element.classList.add('active');

            // Special handling for different animation types
            if (element.classList.contains('feature-card')) {
                this.animateFeatureCard(element);
            } else if (element.classList.contains('stat__value')) {
                this.animateCounter(element);
            }

            // Remove from observer to prevent re-triggering
            AnimationState.intersectionObserver.unobserve(element);
        },

        animateFeatureCard(card) {
            // Animate the stats counters within the card
            const statsValues = card.querySelectorAll('.stat__value[data-count]');
            statsValues.forEach((stat, index) => {
                setTimeout(() => {
                    this.animateCounter(stat);
                }, index * 200);
            });
        },

        animateCounter(element) {
            const targetValue = parseInt(element.dataset.count);
            const duration = 1500;
            const startTime = performance.now();
            
            const animate = (currentTime) => {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const easedProgress = Utils.easing.easeOutCubic(progress);
                
                const currentValue = Math.floor(easedProgress * targetValue);
                element.textContent = currentValue;
                
                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    element.textContent = element.dataset.count; // Ensure final value is exact
                }
            };
            
            requestAnimationFrame(animate);
        }
    };

    // 3D Tilt Effects
    const TiltEffects = {
        init() {
            if (AnimationState.isReducedMotion) return;
            
            document.querySelectorAll('[data-tilt]').forEach(element => {
                this.setupTiltElement(element);
            });
        },

        setupTiltElement(element) {
            const tiltData = {
                maxTilt: 15,
                perspective: 1000,
                scale: 1.05,
                speed: 300,
                glare: false
            };

            // Override defaults with data attributes
            if (element.dataset.tiltMax) tiltData.maxTilt = parseFloat(element.dataset.tiltMax);
            if (element.dataset.tiltPerspective) tiltData.perspective = parseFloat(element.dataset.tiltPerspective);
            if (element.dataset.tiltScale) tiltData.scale = parseFloat(element.dataset.tiltScale);

            AnimationState.tiltElements.set(element, tiltData);

            element.addEventListener('mouseenter', () => this.onTiltStart(element));
            element.addEventListener('mousemove', (e) => this.onTiltMove(e, element));
            element.addEventListener('mouseleave', () => this.onTiltEnd(element));
        },

        onTiltStart(element) {
            element.style.willChange = 'transform';
        },

        onTiltMove(event, element) {
            const tiltData = AnimationState.tiltElements.get(element);
            const rect = element.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            
            const mouseX = event.clientX - centerX;
            const mouseY = event.clientY - centerY;
            
            const rotateX = Utils.mapRange(mouseY, -rect.height / 2, rect.height / 2, tiltData.maxTilt, -tiltData.maxTilt);
            const rotateY = Utils.mapRange(mouseX, -rect.width / 2, rect.width / 2, -tiltData.maxTilt, tiltData.maxTilt);
            
            element.style.transform = `
                perspective(${tiltData.perspective}px)
                rotateX(${rotateX}deg)
                rotateY(${rotateY}deg)
                scale3d(${tiltData.scale}, ${tiltData.scale}, ${tiltData.scale})
            `;
        },

        onTiltEnd(element) {
            element.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
            element.style.willChange = 'auto';
        }
    };

    // Typewriter Effect
    const TypewriterEffect = {
        init() {
            if (AnimationState.isReducedMotion) return;
            
            document.querySelectorAll('.typewriter').forEach(element => {
                this.setupTypewriter(element);
            });
        },

        setupTypewriter(element) {
            const text = element.dataset.text || element.textContent;
            const speed = parseInt(element.dataset.speed) || 50;
            
            AnimationState.typewriterElements.set(element, {
                text,
                speed,
                currentIndex: 0,
                isVisible: false
            });

            element.textContent = '';
            
            // Start animation when element comes into view
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && !AnimationState.typewriterElements.get(element).isVisible) {
                        this.startTypewriting(element);
                        observer.unobserve(element);
                    }
                });
            });
            
            observer.observe(element);
        },

        startTypewriting(element) {
            const data = AnimationState.typewriterElements.get(element);
            data.isVisible = true;
            
            const typeNextCharacter = () => {
                if (data.currentIndex < data.text.length) {
                    element.textContent = data.text.substring(0, data.currentIndex + 1);
                    data.currentIndex++;
                    setTimeout(typeNextCharacter, data.speed);
                } else {
                    element.classList.add('typewriter-complete');
                }
            };
            
            typeNextCharacter();
        }
    };

    // Particle System
    const ParticleSystem = {
        particles: [],
        canvas: null,
        ctx: null,
        animationId: null,

        init() {
            if (AnimationState.isReducedMotion) return;
            
            this.createCanvas();
            this.createParticles();
            this.animate();
        },

        createCanvas() {
            this.canvas = document.createElement('canvas');
            this.canvas.style.position = 'fixed';
            this.canvas.style.top = '0';
            this.canvas.style.left = '0';
            this.canvas.style.width = '100%';
            this.canvas.style.height = '100%';
            this.canvas.style.pointerEvents = 'none';
            this.canvas.style.zIndex = '1';
            this.canvas.style.opacity = '0.6';
            
            document.body.appendChild(this.canvas);
            
            this.ctx = this.canvas.getContext('2d');
            this.resize();
            
            window.addEventListener('resize', () => this.resize());
        },

        resize() {
            const dpr = window.devicePixelRatio || 1;
            this.canvas.width = window.innerWidth * dpr;
            this.canvas.height = window.innerHeight * dpr;
            this.ctx.scale(dpr, dpr);
        },

        createParticles() {
            const particleCount = window.innerWidth < 768 ? 30 : 60;
            
            for (let i = 0; i < particleCount; i++) {
                this.particles.push({
                    x: Math.random() * window.innerWidth,
                    y: Math.random() * window.innerHeight,
                    vx: (Math.random() - 0.5) * 0.5,
                    vy: (Math.random() - 0.5) * 0.5,
                    size: Math.random() * 2 + 1,
                    opacity: Math.random() * 0.5 + 0.2,
                    color: `hsl(${180 + Math.random() * 40}, 70%, 60%)`
                });
            }
        },

        animate() {
            this.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
            
            this.particles.forEach(particle => {
                // Update position
                particle.x += particle.vx;
                particle.y += particle.vy;
                
                // Wrap around screen edges
                if (particle.x < 0) particle.x = window.innerWidth;
                if (particle.x > window.innerWidth) particle.x = 0;
                if (particle.y < 0) particle.y = window.innerHeight;
                if (particle.y > window.innerHeight) particle.y = 0;
                
                // Draw particle
                this.ctx.globalAlpha = particle.opacity;
                this.ctx.fillStyle = particle.color;
                this.ctx.beginPath();
                this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                this.ctx.fill();
            });
            
            this.animationId = requestAnimationFrame(() => this.animate());
        },

        destroy() {
            if (this.animationId) {
                cancelAnimationFrame(this.animationId);
            }
            if (this.canvas) {
                this.canvas.remove();
            }
        }
    };

    // Glitch Effect
    const GlitchEffect = {
        init() {
            if (AnimationState.isReducedMotion) return;
            
            document.querySelectorAll('.glitch').forEach(element => {
                this.setupGlitch(element);
            });
        },

        setupGlitch(element) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        this.startGlitch(element);
                        observer.unobserve(element);
                    }
                });
            });
            
            observer.observe(element);
        },

        startGlitch(element) {
            // Create glitch layers
            const beforeElement = window.getComputedStyle(element, '::before');
            const afterElement = window.getComputedStyle(element, '::after');
            
            // Trigger CSS animation
            element.classList.add('glitch-active');
            
            // Remove class after animation
            setTimeout(() => {
                element.classList.remove('glitch-active');
            }, 2000);
        }
    };

    // Magnetic Buttons
    const MagneticButtons = {
        init() {
            if (AnimationState.isReducedMotion || 'ontouchstart' in window) return;
            
            document.querySelectorAll('.btn--magnetic').forEach(button => {
                this.setupMagneticButton(button);
            });
        },

        setupMagneticButton(button) {
            button.addEventListener('mousemove', (e) => {
                const rect = button.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                
                const deltaX = (e.clientX - centerX) * 0.2;
                const deltaY = (e.clientY - centerY) * 0.2;
                
                button.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
            });

            button.addEventListener('mouseleave', () => {
                button.style.transform = 'translate(0px, 0px)';
            });
        }
    };

    // Text Reveal Animation
    const TextReveal = {
        init() {
            if (AnimationState.isReducedMotion) return;
            
            document.querySelectorAll('.text-reveal').forEach(element => {
                this.setupTextReveal(element);
            });
        },

        setupTextReveal(element) {
            const text = element.textContent;
            const chars = text.split('');
            
            element.innerHTML = chars.map(char => 
                `<span class="char" style="opacity: 0; transform: translateY(20px);">${char === ' ' ? '&nbsp;' : char}</span>`
            ).join('');
            
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        this.animateTextReveal(element);
                        observer.unobserve(element);
                    }
                });
            });
            
            observer.observe(element);
        },

        animateTextReveal(element) {
            const chars = element.querySelectorAll('.char');
            
            chars.forEach((char, index) => {
                setTimeout(() => {
                    char.style.transition = 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
                    char.style.opacity = '1';
                    char.style.transform = 'translateY(0)';
                }, index * 50);
            });
        }
    };

    // Performance Monitor
    const PerformanceOptimizer = {
        init() {
            this.monitorFPS();
            this.setupVisibilityChange();
        },

        monitorFPS() {
            let lastTime = performance.now();
            let frames = 0;

            const measureFPS = (currentTime) => {
                frames++;
                
                if (currentTime - lastTime >= 1000) {
                    const fps = Math.round((frames * 1000) / (currentTime - lastTime));
                    
                    // Disable particle system if FPS is too low
                    if (fps < 30 && ParticleSystem.animationId) {
                        ParticleSystem.destroy();
                        console.log('🔧 Particle system disabled due to low FPS');
                    }
                    
                    frames = 0;
                    lastTime = currentTime;
                }
                
                requestAnimationFrame(measureFPS);
            };

            setTimeout(() => requestAnimationFrame(measureFPS), 3000);
        },

        setupVisibilityChange() {
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    // Pause animations when page is hidden
                    if (ParticleSystem.animationId) {
                        cancelAnimationFrame(ParticleSystem.animationId);
                    }
                } else {
                    // Resume animations when page is visible
                    if (ParticleSystem.canvas && !ParticleSystem.animationId) {
                        ParticleSystem.animate();
                    }
                }
            });
        }
    };

    // Main Animations Manager
    const AnimationsManager = {
        init() {
            // Wait for main app to load
            document.addEventListener('app:loaded', () => {
                this.initializeAnimations();
            });

            // Fallback initialization
            setTimeout(() => {
                if (!document.querySelector('.app-initialized')) {
                    this.initializeAnimations();
                }
            }, 2000);
        },

        initializeAnimations() {
            console.log('🎨 Initializing animations...');

            // Initialize all animation systems
            ScrollAnimations.init();
            TiltEffects.init();
            TypewriterEffect.init();
            GlitchEffect.init();
            MagneticButtons.init();
            TextReveal.init();
            PerformanceOptimizer.init();

            // Initialize particle system only on desktop with good performance
            if (!window.matchMedia('(max-width: 768px)').matches && !AnimationState.isReducedMotion) {
                setTimeout(() => ParticleSystem.init(), 1000);
            }

            console.log('✨ Animations initialized successfully');
        }
    };

    // Start animations
    AnimationsManager.init();

    // Expose for debugging
    window.GeniusPBXAnimations = {
        ScrollAnimations,
        TiltEffects,
        TypewriterEffect,
        ParticleSystem,
        AnimationState
    };

})();