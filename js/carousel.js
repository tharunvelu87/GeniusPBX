/**
 * GeniusPBX - 3D Testimonial Carousel
 * Advanced carousel with 3D perspective and smooth transitions
 */

(function() {
    'use strict';

    // Carousel state management
    const CarouselState = {
        currentIndex: 0,
        totalSlides: 0,
        isAnimating: false,
        autoplayInterval: null,
        autoplayDelay: 5000,
        touchStartX: 0,
        touchStartY: 0,
        touchEndX: 0,
        touchEndY: 0,
        isTouch: false,
        isReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches
    };

    // Carousel configuration
    const CarouselConfig = {
        transitionDuration: 600,
        autoplayEnabled: true,
        touchEnabled: true,
        keyboardEnabled: true,
        pauseOnHover: true,
        swipeThreshold: 50,
        
        // 3D perspective settings
        perspective: {
            distance: 1200,
            rotateY: 25,
            scale: 0.9,
            opacity: 0.5,
            zIndex: 5
        }
    };

    // DOM elements cache
    const Elements = {};

    // Cache DOM elements
    function cacheElements() {
        Elements.carousel = document.getElementById('testimonial-carousel');
        Elements.container = document.querySelector('.testimonial-carousel__container');
        Elements.cards = document.querySelectorAll('.testimonial-card');
        Elements.prevButton = document.getElementById('testimonial-prev');
        Elements.nextButton = document.getElementById('testimonial-next');
        Elements.indicators = document.querySelectorAll('.indicator');
        Elements.controls = document.querySelector('.testimonial-carousel__controls');
        Elements.indicatorsContainer = document.querySelector('.testimonial-carousel__indicators');
    }

    // Utility functions
    const Utils = {
        // Clamp a value between min and max
        clamp: (value, min, max) => Math.min(Math.max(value, min), max),

        // Wrap index around array length
        wrapIndex: (index, length) => ((index % length) + length) % length,

        // Easing functions
        easing: {
            easeOutCubic: t => 1 - Math.pow(1 - t, 3),
            easeInOutCubic: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
        },

        // Check if element is in viewport
        isInViewport: (element) => {
            const rect = element.getBoundingClientRect();
            return rect.top < window.innerHeight && rect.bottom > 0;
        },

        // Announce to screen readers
        announceToScreenReader: (message) => {
            const announcement = document.createElement('div');
            announcement.setAttribute('aria-live', 'polite');
            announcement.setAttribute('aria-atomic', 'true');
            announcement.style.position = 'absolute';
            announcement.style.left = '-10000px';
            announcement.textContent = message;
            
            document.body.appendChild(announcement);
            
            setTimeout(() => {
                if (document.body.contains(announcement)) {
                    document.body.removeChild(announcement);
                }
            }, 1000);
        }
    };

    // Animation controller
    const AnimationController = {
        // Animate to specific slide
        animateToSlide(targetIndex, direction = 'next') {
            if (CarouselState.isAnimating || targetIndex === CarouselState.currentIndex) {
                return Promise.resolve();
            }

            CarouselState.isAnimating = true;

            return new Promise((resolve) => {
                // Update all cards positions
                this.updateAllCards(targetIndex);
                
                // Update indicators
                IndicatorManager.updateIndicators(targetIndex);
                
                // Update state
                CarouselState.currentIndex = targetIndex;
                
                // End animation after transition duration
                setTimeout(() => {
                    CarouselState.isAnimating = false;
                    resolve();
                }, CarouselConfig.transitionDuration);
                
                // Announce to screen readers
                const currentCard = Elements.cards[targetIndex];
                if (currentCard) {
                    const testimonialText = currentCard.querySelector('.testimonial-card__quote')?.textContent;
                    const authorName = currentCard.querySelector('.author__name')?.textContent;
                    if (testimonialText && authorName) {
                        Utils.announceToScreenReader(`Testimonial from ${authorName}: ${testimonialText.substring(0, 100)}...`);
                    }
                }
            });
        },

        // Update all cards with 3D positioning
        updateAllCards(activeIndex) {
            Elements.cards.forEach((card, index) => {
                const position = this.getCardPosition(index, activeIndex);
                this.setCardTransform(card, position);
                this.updateCardClasses(card, position.type, index, activeIndex);
            });
        },

        // Calculate card position relative to active index
        getCardPosition(cardIndex, activeIndex) {
            const diff = cardIndex - activeIndex;
            const totalCards = Elements.cards.length;
            
            if (diff === 0) {
                return { type: 'active', diff: 0 };
            } else if (diff === 1 || (diff === -(totalCards - 1))) {
                return { type: 'next', diff: diff === 1 ? 1 : -(totalCards - 1) };
            } else if (diff === -1 || (diff === totalCards - 1)) {
                return { type: 'prev', diff: diff === -1 ? -1 : totalCards - 1 };
            } else {
                return { type: 'hidden', diff };
            }
        },

        // Apply 3D transform to card
        setCardTransform(card, position) {
            let transform = '';
            let opacity = 1;
            let zIndex = 10;

            switch (position.type) {
                case 'active':
                    transform = 'translate(-50%, -50%) rotateY(0deg) scale(1)';
                    opacity = 1;
                    zIndex = 10;
                    break;
                    
                case 'prev':
                    if (!CarouselState.isReducedMotion) {
                        transform = `translate(-80%, -50%) rotateY(${CarouselConfig.perspective.rotateY}deg) scale(${CarouselConfig.perspective.scale})`;
                        opacity = CarouselConfig.perspective.opacity;
                        zIndex = CarouselConfig.perspective.zIndex;
                    } else {
                        transform = 'translate(-100%, -50%) scale(0.9)';
                        opacity = 0.7;
                        zIndex = 5;
                    }
                    break;
                    
                case 'next':
                    if (!CarouselState.isReducedMotion) {
                        transform = `translate(-20%, -50%) rotateY(-${CarouselConfig.perspective.rotateY}deg) scale(${CarouselConfig.perspective.scale})`;
                        opacity = CarouselConfig.perspective.opacity;
                        zIndex = CarouselConfig.perspective.zIndex;
                    } else {
                        transform = 'translate(0%, -50%) scale(0.9)';
                        opacity = 0.7;
                        zIndex = 5;
                    }
                    break;
                    
                case 'hidden':
                    transform = 'translate(-50%, -50%) scale(0.8)';
                    opacity = 0;
                    zIndex = 1;
                    break;
            }

            card.style.transform = transform;
            card.style.opacity = opacity;
            card.style.zIndex = zIndex;
            card.style.transition = `all ${CarouselConfig.transitionDuration}ms cubic-bezier(0.4, 0, 0.2, 1)`;
        },

        // Update card CSS classes
        updateCardClasses(card, type, cardIndex, activeIndex) {
            // Remove all position classes
            card.classList.remove('testimonial-card--active', 'testimonial-card--prev', 'testimonial-card--next', 'testimonial-card--hidden');
            
            // Add appropriate class
            card.classList.add(`testimonial-card--${type}`);
            
            // Update aria attributes
            card.setAttribute('aria-hidden', type === 'active' ? 'false' : 'true');
            
            if (type === 'active') {
                card.setAttribute('tabindex', '0');
            } else {
                card.setAttribute('tabindex', '-1');
            }
        }
    };

    // Navigation controller
    const NavigationController = {
        init() {
            this.bindEvents();
        },

        bindEvents() {
            // Previous button
            if (Elements.prevButton) {
                Elements.prevButton.addEventListener('click', () => this.goToPrevious());
            }

            // Next button
            if (Elements.nextButton) {
                Elements.nextButton.addEventListener('click', () => this.goToNext());
            }

            // Keyboard navigation
            if (CarouselConfig.keyboardEnabled) {
                document.addEventListener('keydown', (e) => this.handleKeyboard(e));
            }

            // Pause on hover
            if (CarouselConfig.pauseOnHover && Elements.carousel) {
                Elements.carousel.addEventListener('mouseenter', () => AutoplayManager.pause());
                Elements.carousel.addEventListener('mouseleave', () => AutoplayManager.resume());
            }
        },

        goToPrevious() {
            const targetIndex = Utils.wrapIndex(CarouselState.currentIndex - 1, CarouselState.totalSlides);
            return AnimationController.animateToSlide(targetIndex, 'prev');
        },

        goToNext() {
            const targetIndex = Utils.wrapIndex(CarouselState.currentIndex + 1, CarouselState.totalSlides);
            return AnimationController.animateToSlide(targetIndex, 'next');
        },

        goToSlide(index) {
            const targetIndex = Utils.clamp(index, 0, CarouselState.totalSlides - 1);
            const direction = targetIndex > CarouselState.currentIndex ? 'next' : 'prev';
            return AnimationController.animateToSlide(targetIndex, direction);
        },

        handleKeyboard(e) {
            // Only handle keyboard events when carousel is in viewport and focused
            if (!Utils.isInViewport(Elements.carousel) && !Elements.carousel.contains(document.activeElement)) {
                return;
            }

            switch (e.key) {
                case 'ArrowLeft':
                    e.preventDefault();
                    this.goToPrevious();
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.goToNext();
                    break;
                case 'Home':
                    e.preventDefault();
                    this.goToSlide(0);
                    break;
                case 'End':
                    e.preventDefault();
                    this.goToSlide(CarouselState.totalSlides - 1);
                    break;
            }
        }
    };

    // Touch/Swipe controller
    const TouchController = {
        init() {
            if (!CarouselConfig.touchEnabled || !Elements.container) return;
            
            this.bindEvents();
        },

        bindEvents() {
            // Touch events
            Elements.container.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: true });
            Elements.container.addEventListener('touchmove', (e) => this.handleTouchMove(e), { passive: false });
            Elements.container.addEventListener('touchend', (e) => this.handleTouchEnd(e), { passive: true });
            
            // Mouse events for desktop
            Elements.container.addEventListener('mousedown', (e) => this.handleMouseDown(e));
            Elements.container.addEventListener('mousemove', (e) => this.handleMouseMove(e));
            Elements.container.addEventListener('mouseup', (e) => this.handleMouseUp(e));
            Elements.container.addEventListener('mouseleave', (e) => this.handleMouseUp(e));
        },

        handleTouchStart(e) {
            CarouselState.isTouch = true;
            CarouselState.touchStartX = e.touches[0].clientX;
            CarouselState.touchStartY = e.touches[0].clientY;
            
            // Pause autoplay during touch
            AutoplayManager.pause();
        },

        handleTouchMove(e) {
            if (!CarouselState.isTouch) return;
            
            const touchX = e.touches[0].clientX;
            const touchY = e.touches[0].clientY;
            const deltaX = touchX - CarouselState.touchStartX;
            const deltaY = touchY - CarouselState.touchStartY;
            
            // Prevent vertical scrolling if horizontal swipe is detected
            if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
                e.preventDefault();
            }
        },

        handleTouchEnd(e) {
            if (!CarouselState.isTouch) return;
            
            CarouselState.touchEndX = e.changedTouches[0].clientX;
            CarouselState.touchEndY = e.changedTouches[0].clientY;
            
            this.handleSwipe();
            
            CarouselState.isTouch = false;
            
            // Resume autoplay
            AutoplayManager.resume();
        },

        handleMouseDown(e) {
            // Prevent text selection during drag
            e.preventDefault();
            
            CarouselState.isTouch = true;
            CarouselState.touchStartX = e.clientX;
            CarouselState.touchStartY = e.clientY;
        },

        handleMouseMove(e) {
            if (!CarouselState.isTouch) return;
            
            // Add visual feedback for drag (optional)
            const deltaX = e.clientX - CarouselState.touchStartX;
            if (Math.abs(deltaX) > 10) {
                document.body.style.cursor = 'grabbing';
            }
        },

        handleMouseUp(e) {
            if (!CarouselState.isTouch) return;
            
            CarouselState.touchEndX = e.clientX;
            CarouselState.touchEndY = e.clientY;
            
            this.handleSwipe();
            
            CarouselState.isTouch = false;
            document.body.style.cursor = 'auto';
        },

        handleSwipe() {
            const deltaX = CarouselState.touchEndX - CarouselState.touchStartX;
            const deltaY = CarouselState.touchEndY - CarouselState.touchStartY;
            
            // Only trigger swipe if horizontal movement is greater than vertical
            if (Math.abs(deltaX) < Math.abs(deltaY)) return;
            
            // Check if swipe distance meets threshold
            if (Math.abs(deltaX) < CarouselConfig.swipeThreshold) return;
            
            if (deltaX > 0) {
                // Swipe right - go to previous
                NavigationController.goToPrevious();
            } else {
                // Swipe left - go to next
                NavigationController.goToNext();
            }
        }
    };

    // Indicator manager
    const IndicatorManager = {
        init() {
            this.bindEvents();
        },

        bindEvents() {
            Elements.indicators.forEach((indicator, index) => {
                indicator.addEventListener('click', () => {
                    NavigationController.goToSlide(index);
                });
                
                // Keyboard support for indicators
                indicator.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        NavigationController.goToSlide(index);
                    }
                });
            });
        },

        updateIndicators(activeIndex) {
            Elements.indicators.forEach((indicator, index) => {
                const isActive = index === activeIndex;
                
                indicator.classList.toggle('indicator--active', isActive);
                indicator.setAttribute('aria-selected', isActive.toString());
                
                if (isActive) {
                    indicator.setAttribute('tabindex', '0');
                } else {
                    indicator.setAttribute('tabindex', '-1');
                }
            });
        }
    };

    // Autoplay manager
    const AutoplayManager = {
        init() {
            if (CarouselConfig.autoplayEnabled && !CarouselState.isReducedMotion) {
                this.start();
            }
        },

        start() {
            this.stop(); // Clear any existing interval
            
            CarouselState.autoplayInterval = setInterval(() => {
                // Only autoplay if carousel is in viewport
                if (Utils.isInViewport(Elements.carousel)) {
                    NavigationController.goToNext();
                }
            }, CarouselState.autoplayDelay);
        },

        stop() {
            if (CarouselState.autoplayInterval) {
                clearInterval(CarouselState.autoplayInterval);
                CarouselState.autoplayInterval = null;
            }
        },

        pause() {
            this.stop();
        },

        resume() {
            if (CarouselConfig.autoplayEnabled && !CarouselState.isReducedMotion) {
                // Add a small delay before resuming
                setTimeout(() => this.start(), 1000);
            }
        }
    };

    // Accessibility manager
    const AccessibilityManager = {
        init() {
            this.setupAriaLabels();
            this.setupFocusManagement();
            this.setupScreenReaderSupport();
        },

        setupAriaLabels() {
            // Set up carousel container
            if (Elements.carousel) {
                Elements.carousel.setAttribute('role', 'region');
                Elements.carousel.setAttribute('aria-label', 'Customer testimonials carousel');
            }

            // Set up cards
            Elements.cards.forEach((card, index) => {
                card.setAttribute('role', 'tabpanel');
                card.setAttribute('aria-label', `Testimonial ${index + 1} of ${CarouselState.totalSlides}`);
            });

            // Set up controls
            if (Elements.prevButton) {
                Elements.prevButton.setAttribute('aria-label', 'Previous testimonial');
            }
            
            if (Elements.nextButton) {
                Elements.nextButton.setAttribute('aria-label', 'Next testimonial');
            }

            // Set up indicators
            Elements.indicators.forEach((indicator, index) => {
                indicator.setAttribute('role', 'tab');
                indicator.setAttribute('aria-label', `Go to testimonial ${index + 1}`);
            });
        },

        setupFocusManagement() {
            // Ensure focus stays within active card
            Elements.cards.forEach(card => {
                const focusableElements = card.querySelectorAll('a, button, [tabindex]:not([tabindex="-1"])');
                
                focusableElements.forEach(element => {
                    element.addEventListener('focus', () => {
                        // If this card is not active, move focus to active card
                        if (!card.classList.contains('testimonial-card--active')) {
                            const activeCard = document.querySelector('.testimonial-card--active');
                            if (activeCard) {
                                activeCard.focus();
                            }
                        }
                    });
                });
            });
        },

        setupScreenReaderSupport() {
            // Announce when autoplay is paused/resumed
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    AutoplayManager.pause();
                } else {
                    AutoplayManager.resume();
                }
            });
        }
    };

    // Performance manager
    const PerformanceManager = {
        init() {
            this.optimizeForDevice();
            this.setupIntersectionObserver();
        },

        optimizeForDevice() {
            // Reduce animations on low-end devices
            const isLowEndDevice = navigator.hardwareConcurrency < 4 || navigator.deviceMemory < 4;
            
            if (isLowEndDevice) {
                CarouselConfig.transitionDuration = 300;
                CarouselState.autoplayDelay = 6000;
            }
            
            // Disable autoplay on mobile to save battery
            if (window.innerWidth < 768) {
                CarouselConfig.autoplayEnabled = false;
            }
        },

        setupIntersectionObserver() {
            // Pause autoplay when carousel is not visible
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        AutoplayManager.resume();
                    } else {
                        AutoplayManager.pause();
                    }
                });
            }, { threshold: 0.5 });

            if (Elements.carousel) {
                observer.observe(Elements.carousel);
            }
        }
    };

    // Main Carousel Manager
    const CarouselManager = {
        init() {
            // Wait for DOM to be ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.initialize());
            } else {
                this.initialize();
            }
        },

        initialize() {
            console.log('🎠 Initializing testimonial carousel...');
            
            // Cache DOM elements
            cacheElements();
            
            // Check if carousel elements exist
            if (!Elements.carousel || Elements.cards.length === 0) {
                console.warn('Testimonial carousel elements not found');
                return;
            }
            
            // Set initial state
            CarouselState.totalSlides = Elements.cards.length;
            CarouselState.currentIndex = 0;
            
            // Initialize components
            NavigationController.init();
            TouchController.init();
            IndicatorManager.init();
            AccessibilityManager.init();
            PerformanceManager.init();
            
            // Set initial positions
            AnimationController.updateAllCards(0);
            IndicatorManager.updateIndicators(0);
            
            // Start autoplay
            AutoplayManager.init();
            
            console.log('✅ Testimonial carousel initialized successfully');
        }
    };

    // Start the carousel
    CarouselManager.init();

    // Expose for debugging
    window.GeniusPBXCarousel = {
        CarouselState,
        NavigationController,
        AutoplayManager
    };

})();