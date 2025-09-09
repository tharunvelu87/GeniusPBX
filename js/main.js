/**
 * GeniusPBX - Main JavaScript
 * Tesla-level performance and user experience
 */

(function() {
    'use strict';

    // Performance optimization: Debounce function
    function debounce(func, wait, immediate) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                timeout = null;
                if (!immediate) func(...args);
            };
            const callNow = immediate && !timeout;
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
            if (callNow) func(...args);
        };
    }

    // Throttle function for scroll events
    function throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    // DOM Ready utility
    function ready(callback) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', callback);
        } else {
            callback();
        }
    }

    // Global app state
    const App = {
        isLoaded: false,
        theme: 'dark',
        scrollPosition: 0,
        viewportHeight: window.innerHeight,
        viewportWidth: window.innerWidth,
        isMobile: window.innerWidth < 768,
        supportsTouch: 'ontouchstart' in window,
        preferReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches
    };

    // DOM Elements cache
    const Elements = {};

    // Initialize DOM elements cache
    function cacheElements() {
        Elements.loader = document.getElementById('loader');
        Elements.loaderProgress = document.getElementById('loaderProgress');
        Elements.navbar = document.getElementById('navbar');
        Elements.navbarMenu = document.getElementById('navbarMenu');
        Elements.mobileMenuToggle = document.getElementById('mobileMenuToggle');
        Elements.themeToggle = document.getElementById('themeToggle');
        Elements.backToTop = document.getElementById('backToTop');
        Elements.scrollProgress = document.querySelector('.scroll-progress');
        Elements.cursor = document.querySelector('.cursor');
        Elements.cursorFollower = document.querySelector('.cursor-follower');
        Elements.dataStreams = document.getElementById('dataStreams');
        Elements.particles = document.getElementById('particles');
        Elements.heroScrollIndicator = document.querySelector('.hero__scroll-indicator');
        Elements.body = document.body;
        Elements.html = document.documentElement;
    }

    // Loading Screen Management
    const LoaderManager = {
        init() {
            if (!Elements.loader) return;
            
            this.showLoader();
            this.simulateLoading();
        },

        showLoader() {
            Elements.loader.classList.remove('hidden');
        },

        hideLoader() {
            Elements.loader.classList.add('hidden');
            App.isLoaded = true;
            document.dispatchEvent(new CustomEvent('app:loaded'));
        },

        simulateLoading() {
            let progress = 0;
            const increment = Math.random() * 15 + 5;
            const timer = setInterval(() => {
                progress += increment;
                if (progress > 100) {
                    progress = 100;
                    clearInterval(timer);
                    setTimeout(() => this.hideLoader(), 500);
                }
                if (Elements.loaderProgress) {
                    Elements.loaderProgress.style.width = `${progress}%`;
                }
            }, 200);

            // Fallback: hide loader after 3 seconds maximum
            setTimeout(() => {
                if (!App.isLoaded) {
                    clearInterval(timer);
                    this.hideLoader();
                }
            }, 3000);
        }
    };

    // Theme Manager
    const ThemeManager = {
        init() {
            this.loadTheme();
            this.bindEvents();
        },

        loadTheme() {
            const savedTheme = localStorage.getItem('genius-pbx-theme') || 'dark';
            this.setTheme(savedTheme);
        },

        setTheme(theme) {
            App.theme = theme;
            Elements.html.setAttribute('data-theme', theme);
            localStorage.setItem('genius-pbx-theme', theme);
            
            // Update theme toggle button
            if (Elements.themeToggle) {
                Elements.themeToggle.setAttribute('aria-label', 
                    theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
                );
            }
        },

        toggleTheme() {
            const newTheme = App.theme === 'dark' ? 'light' : 'dark';
            this.setTheme(newTheme);
        },

        bindEvents() {
            if (Elements.themeToggle) {
                Elements.themeToggle.addEventListener('click', () => this.toggleTheme());
            }
        }
    };

    // Navigation Manager
    const NavigationManager = {
        init() {
            this.bindEvents();
            this.handleScroll();
        },

        bindEvents() {
            // Mobile menu toggle
            if (Elements.mobileMenuToggle) {
                Elements.mobileMenuToggle.addEventListener('click', () => this.toggleMobileMenu());
            }

            // Smooth scroll for navigation links
            document.querySelectorAll('a[href^="#"]').forEach(anchor => {
                anchor.addEventListener('click', (e) => this.handleAnchorClick(e));
            });

            // Scroll events
            window.addEventListener('scroll', throttle(() => this.handleScroll(), 16));

            // Resize events
            window.addEventListener('resize', debounce(() => this.handleResize(), 250));
        },

        toggleMobileMenu() {
            const isExpanded = Elements.mobileMenuToggle.getAttribute('aria-expanded') === 'true';
            Elements.mobileMenuToggle.setAttribute('aria-expanded', !isExpanded);
            Elements.navbarMenu.classList.toggle('active');
        },

        handleAnchorClick(e) {
            e.preventDefault();
            const targetId = e.currentTarget.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            
            if (targetElement) {
                const offsetTop = targetElement.offsetTop - 80; // Account for fixed navbar
                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });
                
                // Close mobile menu if open
                if (Elements.navbarMenu.classList.contains('active')) {
                    this.toggleMobileMenu();
                }
            }
        },

        handleScroll() {
            const scrollY = window.pageYOffset;
            App.scrollPosition = scrollY;

            // Update navbar
            if (Elements.navbar) {
                if (scrollY > 50) {
                    Elements.navbar.classList.add('scrolled');
                } else {
                    Elements.navbar.classList.remove('scrolled');
                }
            }

            // Update scroll progress
            if (Elements.scrollProgress) {
                const documentHeight = document.documentElement.scrollHeight - window.innerHeight;
                const scrollProgress = (scrollY / documentHeight) * 100;
                Elements.scrollProgress.style.width = `${Math.min(scrollProgress, 100)}%`;
            }

            // Show/hide back to top button
            if (Elements.backToTop) {
                if (scrollY > 300) {
                    Elements.backToTop.classList.add('visible');
                } else {
                    Elements.backToTop.classList.remove('visible');
                }
            }

            // Parallax effects (only if motion is not reduced)
            if (!App.preferReducedMotion) {
                this.updateParallax(scrollY);
            }
        },

        updateParallax(scrollY) {
            const parallaxElements = document.querySelectorAll('[data-parallax]');
            parallaxElements.forEach(element => {
                const speed = parseFloat(element.dataset.parallax) || 0.5;
                const yPos = -(scrollY * speed);
                element.style.transform = `translateY(${yPos}px)`;
            });
        },

        handleResize() {
            App.viewportHeight = window.innerHeight;
            App.viewportWidth = window.innerWidth;
            App.isMobile = window.innerWidth < 768;
            
            // Update viewport height for mobile browsers
            document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);
        }
    };

    // Custom Cursor Manager
    const CursorManager = {
        init() {
            if (App.supportsTouch || !Elements.cursor || !Elements.cursorFollower) return;
            
            this.bindEvents();
        },

        bindEvents() {
            let mouseX = 0, mouseY = 0;
            let followerX = 0, followerY = 0;

            // Mouse move handler
            document.addEventListener('mousemove', (e) => {
                mouseX = e.clientX;
                mouseY = e.clientY;
                
                Elements.cursor.style.left = `${mouseX}px`;
                Elements.cursor.style.top = `${mouseY}px`;
            });

            // Smooth follower animation
            const animateFollower = () => {
                const dx = mouseX - followerX;
                const dy = mouseY - followerY;
                
                followerX += dx * 0.1;
                followerY += dy * 0.1;
                
                Elements.cursorFollower.style.left = `${followerX}px`;
                Elements.cursorFollower.style.top = `${followerY}px`;
                
                requestAnimationFrame(animateFollower);
            };
            animateFollower();

            // Interactive elements
            document.querySelectorAll('a, button, [data-cursor="pointer"]').forEach(element => {
                element.addEventListener('mouseenter', () => {
                    Elements.cursor.classList.add('active');
                    Elements.cursorFollower.style.transform = 'scale(1.5)';
                });

                element.addEventListener('mouseleave', () => {
                    Elements.cursor.classList.remove('active');
                    Elements.cursorFollower.style.transform = 'scale(1)';
                });
            });

            // Click effect
            document.addEventListener('mousedown', () => {
                Elements.cursor.classList.add('active');
            });

            document.addEventListener('mouseup', () => {
                Elements.cursor.classList.remove('active');
            });
        }
    };

    // Background Effects Manager
    const EffectsManager = {
        init() {
            this.createDataStreams();
            this.createParticles();
            
            if (!App.preferReducedMotion) {
                this.startAnimations();
            }
        },

        createDataStreams() {
            if (!Elements.dataStreams) return;

            const streamCount = App.isMobile ? 15 : 25;
            
            for (let i = 0; i < streamCount; i++) {
                const stream = document.createElement('div');
                stream.className = 'data-stream';
                stream.style.left = `${Math.random() * 100}%`;
                stream.style.animationDelay = `${Math.random() * 3}s`;
                stream.style.animationDuration = `${Math.random() * 2 + 2}s`;
                stream.style.height = `${Math.random() * 100 + 50}px`;
                Elements.dataStreams.appendChild(stream);
            }
        },

        createParticles() {
            if (!Elements.particles) return;

            const particleCount = App.isMobile ? 20 : 40;
            
            for (let i = 0; i < particleCount; i++) {
                const particle = document.createElement('div');
                particle.className = 'particle';
                particle.style.left = `${Math.random() * 100}%`;
                particle.style.animationDelay = `${Math.random() * 10}s`;
                particle.style.animationDuration = `${Math.random() * 6 + 4}s`;
                Elements.particles.appendChild(particle);
            }
        },

        startAnimations() {
            // Any additional animation startup logic
        }
    };

    // Button Effects Manager
    const ButtonEffects = {
        init() {
            this.bindRippleEffects();
        },

        bindRippleEffects() {
            document.querySelectorAll('.btn--ripple').forEach(button => {
                button.addEventListener('click', (e) => this.createRipple(e));
            });
        },

        createRipple(e) {
            const button = e.currentTarget;
            const ripple = button.querySelector('.btn__ripple');
            
            if (!ripple) return;

            const rect = button.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;

            ripple.style.width = ripple.style.height = `${size}px`;
            ripple.style.left = `${x}px`;
            ripple.style.top = `${y}px`;
            
            ripple.classList.remove('ripple-animation');
            void ripple.offsetWidth; // Force reflow
            ripple.classList.add('ripple-animation');
        }
    };

    // Back to Top functionality
    const BackToTop = {
        init() {
            if (!Elements.backToTop) return;
            
            Elements.backToTop.addEventListener('click', () => {
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            });
        }
    };

    // Hero Scroll Indicator
    const HeroScrollIndicator = {
        init() {
            if (!Elements.heroScrollIndicator) return;
            
            Elements.heroScrollIndicator.addEventListener('click', () => {
                const featuresSection = document.getElementById('features');
                if (featuresSection) {
                    featuresSection.scrollIntoView({
                        behavior: 'smooth'
                    });
                }
            });
        }
    };

    // Performance Monitor
    const PerformanceMonitor = {
        init() {
            this.measurePerformance();
            this.optimizeForDevice();
        },

        measurePerformance() {
            // Monitor frame rate
            let frames = 0;
            let lastTime = performance.now();

            const countFrames = () => {
                frames++;
                const currentTime = performance.now();
                
                if (currentTime - lastTime >= 1000) {
                    const fps = Math.round((frames * 1000) / (currentTime - lastTime));
                    
                    // Reduce animations if FPS is too low
                    if (fps < 30) {
                        document.documentElement.classList.add('performance-mode');
                    }
                    
                    frames = 0;
                    lastTime = currentTime;
                }
                
                requestAnimationFrame(countFrames);
            };

            // Start monitoring after page load
            setTimeout(() => requestAnimationFrame(countFrames), 2000);
        },

        optimizeForDevice() {
            // Reduce animations on lower-end devices
            const hardwareConcurrency = navigator.hardwareConcurrency || 4;
            const memoryInfo = navigator.deviceMemory || 4;

            if (hardwareConcurrency < 4 || memoryInfo < 4) {
                document.documentElement.classList.add('low-performance');
            }

            // Battery API optimization
            if ('getBattery' in navigator) {
                navigator.getBattery().then(battery => {
                    if (battery.level < 0.2) {
                        document.documentElement.classList.add('battery-save');
                    }
                });
            }
        }
    };

    // Error Handler
    const ErrorHandler = {
        init() {
            window.addEventListener('error', (e) => this.handleError(e));
            window.addEventListener('unhandledrejection', (e) => this.handlePromiseRejection(e));
        },

        handleError(error) {
            console.error('Application Error:', error);
            // In production, you might want to send this to an error tracking service
        },

        handlePromiseRejection(error) {
            console.error('Unhandled Promise Rejection:', error);
            // In production, you might want to send this to an error tracking service
        }
    };

    // Accessibility Manager
    const AccessibilityManager = {
        init() {
            this.setupKeyboardNavigation();
            this.setupFocusManagement();
            this.setupScreenReaderSupport();
        },

        setupKeyboardNavigation() {
            // ESC key handler
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    // Close mobile menu if open
                    if (Elements.navbarMenu.classList.contains('active')) {
                        NavigationManager.toggleMobileMenu();
                    }
                }
            });
        },

        setupFocusManagement() {
            // Ensure focus is visible when navigating with keyboard
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Tab') {
                    document.body.classList.add('using-keyboard');
                }
            });

            document.addEventListener('mousedown', () => {
                document.body.classList.remove('using-keyboard');
            });
        },

        setupScreenReaderSupport() {
            // Announce page changes
            document.addEventListener('app:loaded', () => {
                this.announceToScreenReader('Page loaded successfully');
            });
        },

        announceToScreenReader(message) {
            const announcement = document.createElement('div');
            announcement.setAttribute('aria-live', 'polite');
            announcement.setAttribute('aria-atomic', 'true');
            announcement.style.position = 'absolute';
            announcement.style.left = '-10000px';
            announcement.textContent = message;
            
            document.body.appendChild(announcement);
            
            setTimeout(() => {
                document.body.removeChild(announcement);
            }, 1000);
        }
    };

    // Signup Modal Manager
    const SignupModalManager = {
        modal: null,
        form: null,
        closeButton: null,
        backdrop: null,
        successSection: null,

        init() {
            this.cacheElements();
            this.bindEvents();
        },

        cacheElements() {
            this.modal = document.getElementById('signup-modal');
            this.form = document.getElementById('signup-form');
            this.closeButton = document.getElementById('signup-modal-close');
            this.backdrop = document.getElementById('signup-modal-backdrop');
            this.successSection = document.getElementById('signup-success');
            this.signupCTA = document.getElementById('signup-cta');
            this.successClose = document.getElementById('success-close');
        },

        bindEvents() {
            // Open modal for all signup triggers
            if (this.signupCTA) {
                this.signupCTA.addEventListener('click', () => this.openModal());
            }

            // Handle all signup trigger elements
            const signupTriggers = document.querySelectorAll('.signup-trigger');
            signupTriggers.forEach(trigger => {
                trigger.addEventListener('click', () => this.openModal());
            });

            // Close modal events
            if (this.closeButton) {
                this.closeButton.addEventListener('click', () => this.closeModal());
            }

            if (this.backdrop) {
                this.backdrop.addEventListener('click', () => this.closeModal());
            }

            if (this.successClose) {
                this.successClose.addEventListener('click', () => this.closeModal());
            }

            // ESC key to close
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && this.modal && this.modal.classList.contains('active')) {
                    this.closeModal();
                }
            });

            // Form submission
            if (this.form) {
                this.form.addEventListener('submit', (e) => this.handleSubmit(e));
            }

            // Real-time validation
            if (this.form) {
                const inputs = this.form.querySelectorAll('.form-input, .form-select, .form-checkbox-input');
                inputs.forEach(input => {
                    input.addEventListener('blur', () => this.validateField(input));
                    input.addEventListener('input', () => this.clearFieldError(input));
                });
            }
        },

        openModal() {
            if (!this.modal) return;

            this.modal.classList.add('active');
            this.modal.setAttribute('aria-hidden', 'false');
            
            // Focus first input
            const firstInput = this.modal.querySelector('.form-input');
            if (firstInput) {
                setTimeout(() => firstInput.focus(), 300);
            }

            // Prevent body scroll
            document.body.style.overflow = 'hidden';

            // Trap focus within modal
            this.trapFocus();
        },

        closeModal() {
            if (!this.modal) return;

            this.modal.classList.remove('active');
            this.modal.setAttribute('aria-hidden', 'true');
            
            // Restore body scroll
            document.body.style.overflow = '';

            // Reset form if needed
            this.resetForm();
        },

        handleSubmit(e) {
            e.preventDefault();

            // Validate all fields
            const isValid = this.validateForm();
            
            if (!isValid) {
                return;
            }

            // Show loading state
            const submitButton = this.form.querySelector('#signup-submit');
            const originalText = submitButton.querySelector('.btn__text').textContent;
            
            submitButton.querySelector('.btn__text').textContent = 'Creating Account...';
            submitButton.disabled = true;

            // Submit form data to PHP handler
            const formData = new FormData(this.form);
            
            fetch('php/send-email.php', {
                method: 'POST',
                body: formData
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.showSuccess();
                } else {
                    this.showError(data.message || 'An error occurred. Please try again.');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                this.showError('An error occurred. Please try again.');
            })
            .finally(() => {
                submitButton.querySelector('.btn__text').textContent = originalText;
                submitButton.disabled = false;
            });
        },

        validateForm() {
            const requiredFields = this.form.querySelectorAll('[required]');
            let isValid = true;

            requiredFields.forEach(field => {
                if (!this.validateField(field)) {
                    isValid = false;
                }
            });

            return isValid;
        },

        validateField(field) {
            const fieldName = field.name;
            const value = field.value.trim();
            const errorElement = document.getElementById(`${field.id}-error`);

            // Clear previous errors
            field.classList.remove('error');
            if (errorElement) {
                errorElement.textContent = '';
            }

            // Required field validation
            if (field.hasAttribute('required') && !value) {
                this.showFieldError(field, 'This field is required');
                return false;
            }

            // Email validation
            if (field.type === 'email' && value) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(value)) {
                    this.showFieldError(field, 'Please enter a valid email address');
                    return false;
                }
            }

            // Terms checkbox validation
            if (field.name === 'terms' && field.hasAttribute('required') && !field.checked) {
                this.showFieldError(field, 'You must agree to the terms and conditions');
                return false;
            }

            return true;
        },

        showFieldError(field, message) {
            field.classList.add('error');
            const errorElement = document.getElementById(`${field.id}-error`);
            if (errorElement) {
                errorElement.textContent = message;
                errorElement.setAttribute('aria-live', 'polite');
            }
        },

        clearFieldError(field) {
            field.classList.remove('error');
            const errorElement = document.getElementById(`${field.id}-error`);
            if (errorElement) {
                errorElement.textContent = '';
            }
        },

        showSuccess() {
            // Hide form, show success message
            this.form.style.display = 'none';
            this.successSection.style.display = 'block';

            // Announce success to screen readers
            AccessibilityManager.announceToScreenReader('Account created successfully! Welcome to GeniusPBX.');
        },

        showError(message) {
            // Display error message to user
            alert(message); // Simple alert for now, can be enhanced with a proper error UI
            
            // Announce error to screen readers
            AccessibilityManager.announceToScreenReader(`Error: ${message}`);
        },

        resetForm() {
            if (!this.form) return;

            // Reset form fields
            this.form.reset();

            // Clear errors
            const errorElements = this.form.querySelectorAll('.form-error');
            errorElements.forEach(error => {
                error.textContent = '';
            });

            const inputFields = this.form.querySelectorAll('.form-input, .form-select');
            inputFields.forEach(input => {
                input.classList.remove('error');
            });

            // Show form, hide success
            this.form.style.display = 'block';
            this.successSection.style.display = 'none';
        },

        trapFocus() {
            if (!this.modal) return;

            const focusableElements = this.modal.querySelectorAll(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
            );

            if (focusableElements.length === 0) return;

            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];

            const handleTabKey = (e) => {
                if (e.key !== 'Tab') return;

                if (e.shiftKey) {
                    if (document.activeElement === firstElement) {
                        e.preventDefault();
                        lastElement.focus();
                    }
                } else {
                    if (document.activeElement === lastElement) {
                        e.preventDefault();
                        firstElement.focus();
                    }
                }
            };

            this.modal.addEventListener('keydown', handleTabKey);
        }
    };

    // Compliance Popup Manager
    const ComplianceManager = {
        init() {
            console.log('Initializing ComplianceManager');
            this.popup = document.getElementById('compliancePopup');
            this.cookieModal = document.getElementById('cookieSettingsModal');
            
            console.log('Compliance elements found:', {
                popup: !!this.popup,
                cookieModal: !!this.cookieModal
            });
            
            if (!this.popup) {
                console.error('Compliance popup not found in DOM');
                return;
            }
            
            this.bindEvents();
            this.showPopupIfNeeded();
        },

        bindEvents() {
            // Close popup buttons
            const closeBtn = document.getElementById('complianceClose');
            const acceptBtn = document.getElementById('complianceAccept');
            const necessaryBtn = document.getElementById('complianceNecessary');
            const cookieSettingsBtn = document.getElementById('cookieSettings');

            console.log('Binding compliance events:', {
                closeBtn: !!closeBtn,
                acceptBtn: !!acceptBtn,
                necessaryBtn: !!necessaryBtn,
                cookieSettingsBtn: !!cookieSettingsBtn
            });

            if (closeBtn) {
                closeBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Close button clicked');
                    this.hidePopup();
                });
            }

            if (acceptBtn) {
                acceptBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Accept all button clicked');
                    this.acceptAll();
                });
            }

            if (necessaryBtn) {
                necessaryBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Necessary only button clicked');
                    this.acceptNecessary();
                });
            }

            if (cookieSettingsBtn) {
                cookieSettingsBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Cookie settings button clicked');
                    this.showCookieSettings();
                });
            }

            // Cookie settings modal events
            if (this.cookieModal) {
                const closeModalBtn = document.getElementById('cookieSettingsClose');
                const cancelBtn = document.getElementById('cookieSettingsCancel');
                const saveBtn = document.getElementById('cookieSettingsSave');

                closeModalBtn?.addEventListener('click', () => this.hideCookieSettings());
                cancelBtn?.addEventListener('click', () => this.hideCookieSettings());
                saveBtn?.addEventListener('click', () => this.saveCookiePreferences());

                // Close on backdrop click
                this.cookieModal.addEventListener('click', (e) => {
                    if (e.target === this.cookieModal) {
                        this.hideCookieSettings();
                    }
                });
            }

            // ESC key handling
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    if (this.cookieModal?.classList.contains('show')) {
                        this.hideCookieSettings();
                    } else if (this.popup?.classList.contains('show')) {
                        this.hidePopup();
                    }
                }
            });
        },

        showPopupIfNeeded() {
            // Check if user has already made a choice
            const cookieConsent = localStorage.getItem('geniuspbx_cookie_consent');
            
            console.log('Checking compliance popup need:', cookieConsent ? 'Already consented' : 'Need to show popup');
            
            // For testing, always show popup (remove this line in production)
            //localStorage.removeItem('geniuspbx_cookie_consent');
            
            if (!cookieConsent) {
                // Show popup after 1 second delay
                setTimeout(() => {
                    console.log('Showing compliance popup');
                    this.showPopup();
                }, 1000);
            }
        },

        showPopup() {
            if (!this.popup) {
                console.error('Compliance popup element not found');
                return;
            }
            
            console.log('Adding show class to popup');
            this.popup.classList.add('show');
            
            // Focus management
            const firstFocusable = this.popup.querySelector('button, [tabindex]:not([tabindex="-1"])');
            if (firstFocusable) {
                firstFocusable.focus();
            }
        },

        hidePopup() {
            if (!this.popup) return;
            
            this.popup.classList.remove('show');
        },

        acceptAll() {
            this.savePreferences({
                necessary: true,
                analytics: true,
                marketing: true
            });
            this.hidePopup();
            this.showNotification('All cookies accepted. Thank you!', 'success');
        },

        acceptNecessary() {
            this.savePreferences({
                necessary: true,
                analytics: false,
                marketing: false
            });
            this.hidePopup();
            this.showNotification('Essential cookies only. Your choice has been saved.', 'info');
        },

        showCookieSettings() {
            if (!this.cookieModal) return;
            
            // Load current preferences
            this.loadCurrentPreferences();
            
            this.cookieModal.classList.add('show');
            document.body.style.overflow = 'hidden';
            
            // Focus management
            const firstFocusable = this.cookieModal.querySelector('button, input, [tabindex]:not([tabindex="-1"])');
            if (firstFocusable) {
                firstFocusable.focus();
            }
        },

        hideCookieSettings() {
            if (!this.cookieModal) return;
            
            this.cookieModal.classList.remove('show');
            document.body.style.overflow = '';
        },

        loadCurrentPreferences() {
            const preferences = this.getStoredPreferences();
            
            const analyticsCheckbox = document.getElementById('analyticsCookies');
            const marketingCheckbox = document.getElementById('marketingCookies');
            
            if (analyticsCheckbox) analyticsCheckbox.checked = preferences.analytics;
            if (marketingCheckbox) marketingCheckbox.checked = preferences.marketing;
        },

        saveCookiePreferences() {
            const analyticsCheckbox = document.getElementById('analyticsCookies');
            const marketingCheckbox = document.getElementById('marketingCookies');
            
            const preferences = {
                necessary: true, // Always true
                analytics: analyticsCheckbox?.checked || false,
                marketing: marketingCheckbox?.checked || false
            };
            
            this.savePreferences(preferences);
            this.hideCookieSettings();
            this.hidePopup();
            this.showNotification('Cookie preferences saved successfully!', 'success');
        },

        getStoredPreferences() {
            try {
                const stored = localStorage.getItem('geniuspbx_cookie_consent');
                return stored ? JSON.parse(stored).preferences : {
                    necessary: true,
                    analytics: false,
                    marketing: false
                };
            } catch {
                return {
                    necessary: true,
                    analytics: false,
                    marketing: false
                };
            }
        },

        savePreferences(preferences) {
            localStorage.setItem('geniuspbx_cookie_consent', JSON.stringify({
                preferences,
                timestamp: Date.now(),
                version: '1.0'
            }));
            
            // Apply preferences immediately
            this.applyCookiePreferences(preferences);
        },

        applyCookiePreferences(preferences) {
            // Analytics cookies
            if (preferences.analytics) {
                console.log('📊 Analytics cookies enabled');
            } else {
                console.log('📊 Analytics cookies disabled');
            }
            
            // Marketing cookies
            if (preferences.marketing) {
                console.log('🎯 Marketing cookies enabled');
            } else {
                console.log('🎯 Marketing cookies disabled');
            }
        },

        showNotification(message, type = 'info') {
            // Create notification element
            const notification = document.createElement('div');
            notification.className = `compliance-notification compliance-notification--${type}`;
            notification.innerHTML = `
                <div class="compliance-notification__content">
                    <span class="compliance-notification__icon">
                        ${type === 'success' ? '✅' : type === 'warning' ? '⚠️' : 'ℹ️'}
                    </span>
                    <span class="compliance-notification__message">${message}</span>
                </div>
            `;
            
            // Style the notification
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background: var(--glass);
                backdrop-filter: blur(20px);
                border: 1px solid var(--glass-border);
                border-radius: var(--radius-xl);
                padding: var(--space-4);
                color: var(--white);
                font-size: var(--text-sm);
                z-index: 10002;
                transform: translateX(400px);
                opacity: 0;
                transition: all 0.3s ease;
                max-width: 300px;
            `;
            
            document.body.appendChild(notification);
            
            // Animate in
            setTimeout(() => {
                notification.style.transform = 'translateX(0)';
                notification.style.opacity = '1';
            }, 100);
            
            // Remove after 4 seconds
            setTimeout(() => {
                notification.style.transform = 'translateX(400px)';
                notification.style.opacity = '0';
                setTimeout(() => notification.remove(), 300);
            }, 4000);
        }
    };

    // Main App Initialization
    function initializeApp() {
        // Cache DOM elements
        cacheElements();

        // Initialize all managers
        LoaderManager.init();
        // ThemeManager.init(); // Disabled - site stays in dark mode
        NavigationManager.init();
        // CursorManager.init(); // Disabled - using normal cursor
        EffectsManager.init();
        ButtonEffects.init();
        BackToTop.init();
        HeroScrollIndicator.init();
        SignupModalManager.init();
        PerformanceMonitor.init();
        ErrorHandler.init();
        AccessibilityManager.init();
        ComplianceManager.init();

        // Set initial viewport height
        document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);

        // Mark app as initialized
        document.documentElement.classList.add('app-initialized');
        
        console.log('🚀 GeniusPBX application initialized successfully');
    }

    // Start the application
    ready(initializeApp);

    // Expose App object globally for debugging
    window.GeniusPBXApp = App;

})();