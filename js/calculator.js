/**
 * GeniusPBX - Cost Calculator
 * Real-time savings calculation with smooth animations
 */

(function() {
    'use strict';

    // Calculator state management
    const CalculatorState = {
        users: 50,
        currentCost: 2000,
        dailyCalls: 100,
        geniusCost: 0,
        monthlySavings: 0,
        isInitialized: false,
        animationId: null
    };

    // Calculator configuration
    const CalculatorConfig = {
        // Pricing tiers (per user per month)
        baseCostPerUser: 15,
        
        // Call costs (per minute)
        callCostPerMinute: 0.02,
        
        // Industry benchmarks for traditional PBX
        traditionalPBXCosts: {
            setupCost: 50000, // Average setup cost
            maintenancePerUser: 25, // Monthly maintenance per user
            callCostPerMinute: 0.05 // Higher call costs
        },
        
        // Animation settings
        animationDuration: 1000,
        counterAnimationDuration: 1500
    };

    // DOM elements cache
    const Elements = {};

    // Cache DOM elements
    function cacheElements() {
        Elements.usersSlider = document.getElementById('users-slider');
        Elements.costSlider = document.getElementById('cost-slider');
        Elements.callsSlider = document.getElementById('calls-slider');
        Elements.usersValue = document.getElementById('users-value');
        Elements.costValue = document.getElementById('cost-value');
        Elements.callsValue = document.getElementById('calls-value');
        Elements.savingsAmount = document.getElementById('savings-amount');
        Elements.currentCostDisplay = document.getElementById('current-cost-display');
        Elements.geniusCostDisplay = document.getElementById('genius-cost-display');
        Elements.totalSavingsDisplay = document.getElementById('total-savings-display');
        Elements.savingsBreakdown = document.getElementById('savings-breakdown');
    }

    // Utility functions
    const Utils = {
        // Format currency
        formatCurrency: (amount, showCents = false) => {
            const formatter = new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: showCents ? 2 : 0,
                maximumFractionDigits: showCents ? 2 : 0
            });
            return formatter.format(amount);
        },

        // Format numbers with commas
        formatNumber: (number) => {
            return new Intl.NumberFormat('en-US').format(number);
        },

        // Animate number changes
        animateNumber: (element, start, end, duration, formatter = (n) => n) => {
            const startTime = performance.now();
            
            const animate = (currentTime) => {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                
                // Use easeOutCubic for smooth animation
                const easedProgress = 1 - Math.pow(1 - progress, 3);
                const currentValue = start + (end - start) * easedProgress;
                
                element.textContent = formatter(Math.round(currentValue));
                
                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    element.textContent = formatter(end);
                }
            };
            
            requestAnimationFrame(animate);
        },

        // Debounce function
        debounce: (func, wait) => {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    clearTimeout(timeout);
                    func(...args);
                };
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
            };
        }
    };

    // Slider management
    const SliderManager = {
        init() {
            this.bindEvents();
            this.setupSliderValues();
        },

        bindEvents() {
            if (Elements.usersSlider) {
                Elements.usersSlider.addEventListener('input', 
                    Utils.debounce(() => this.handleUsersChange(), 100));
            }

            if (Elements.costSlider) {
                Elements.costSlider.addEventListener('input', 
                    Utils.debounce(() => this.handleCostChange(), 100));
            }

            if (Elements.callsSlider) {
                Elements.callsSlider.addEventListener('input', 
                    Utils.debounce(() => this.handleCallsChange(), 100));
            }
        },

        setupSliderValues() {
            // Initialize slider positions and values
            this.updateSliderValue(Elements.usersSlider, Elements.usersValue, (value) => value);
            this.updateSliderValue(Elements.costSlider, Elements.costValue, (value) => Utils.formatCurrency(value));
            this.updateSliderValue(Elements.callsSlider, Elements.callsValue, (value) => value);
        },

        updateSliderValue(slider, valueElement, formatter) {
            if (!slider || !valueElement) return;

            const value = parseInt(slider.value);
            const min = parseInt(slider.min);
            const max = parseInt(slider.max);
            const percentage = ((value - min) / (max - min)) * 100;

            valueElement.textContent = formatter(value);
            valueElement.style.left = `${percentage}%`;
            
            // Add visual feedback
            slider.style.background = `linear-gradient(to right, var(--teal-start) 0%, var(--teal-start) ${percentage}%, rgba(255,255,255,0.1) ${percentage}%, rgba(255,255,255,0.1) 100%)`;
        },

        handleUsersChange() {
            CalculatorState.users = parseInt(Elements.usersSlider.value);
            this.updateSliderValue(Elements.usersSlider, Elements.usersValue, (value) => Utils.formatNumber(value));
            CostCalculator.calculate();
        },

        handleCostChange() {
            CalculatorState.currentCost = parseInt(Elements.costSlider.value);
            this.updateSliderValue(Elements.costSlider, Elements.costValue, (value) => Utils.formatCurrency(value));
            CostCalculator.calculate();
        },

        handleCallsChange() {
            CalculatorState.dailyCalls = parseInt(Elements.callsSlider.value);
            this.updateSliderValue(Elements.callsSlider, Elements.callsValue, (value) => Utils.formatNumber(value));
            CostCalculator.calculate();
        }
    };

    // Cost calculation engine
    const CostCalculator = {
        calculate() {
            const { users, currentCost, dailyCalls } = CalculatorState;
            
            // Calculate GeniusPBX cost
            const monthlyUserCost = users * CalculatorConfig.baseCostPerUser;
            const monthlyCallCost = dailyCalls * 30 * CalculatorConfig.callCostPerMinute; // Assuming 1-minute average call
            const totalGeniusCost = monthlyUserCost + monthlyCallCost;
            
            // Calculate savings
            const monthlySavings = Math.max(0, currentCost - totalGeniusCost);
            const savingsPercentage = currentCost > 0 ? (monthlySavings / currentCost) * 100 : 0;
            
            // Update state
            CalculatorState.geniusCost = totalGeniusCost;
            CalculatorState.monthlySavings = monthlySavings;
            
            // Update UI
            this.updateResults();
            
            // Calculate additional metrics
            this.calculateAdditionalMetrics();
        },

        updateResults() {
            if (!CalculatorState.isInitialized) {
                // Initial load - set values without animation
                this.setInitialValues();
                CalculatorState.isInitialized = true;
            } else {
                // Animate changes
                this.animateResults();
            }
        },

        setInitialValues() {
            if (Elements.savingsAmount) {
                Elements.savingsAmount.textContent = Utils.formatCurrency(CalculatorState.monthlySavings);
            }
            
            if (Elements.currentCostDisplay) {
                Elements.currentCostDisplay.textContent = Utils.formatCurrency(CalculatorState.currentCost);
            }
            
            if (Elements.geniusCostDisplay) {
                Elements.geniusCostDisplay.textContent = Utils.formatCurrency(CalculatorState.geniusCost);
            }
            
            if (Elements.totalSavingsDisplay) {
                Elements.totalSavingsDisplay.textContent = Utils.formatCurrency(CalculatorState.monthlySavings);
            }
        },

        animateResults() {
            // Get current displayed values
            const currentSavingsText = Elements.savingsAmount?.textContent.replace(/[$,]/g, '') || '0';
            const currentSavings = parseInt(currentSavingsText);
            
            const currentGeniusText = Elements.geniusCostDisplay?.textContent.replace(/[$,]/g, '') || '0';
            const currentGeniusCost = parseInt(currentGeniusText);

            // Animate main savings amount with pulsing effect
            if (Elements.savingsAmount) {
                Elements.savingsAmount.style.transform = 'scale(1.1)';
                Elements.savingsAmount.style.transition = 'transform 0.2s ease';
                
                Utils.animateNumber(
                    Elements.savingsAmount,
                    currentSavings,
                    CalculatorState.monthlySavings,
                    CalculatorConfig.counterAnimationDuration,
                    Utils.formatCurrency
                );
                
                setTimeout(() => {
                    Elements.savingsAmount.style.transform = 'scale(1)';
                }, 200);
            }

            // Animate breakdown values
            if (Elements.currentCostDisplay) {
                Utils.animateNumber(
                    Elements.currentCostDisplay,
                    parseInt(Elements.currentCostDisplay.textContent.replace(/[$,]/g, '') || '0'),
                    CalculatorState.currentCost,
                    CalculatorConfig.animationDuration,
                    Utils.formatCurrency
                );
            }

            if (Elements.geniusCostDisplay) {
                Utils.animateNumber(
                    Elements.geniusCostDisplay,
                    currentGeniusCost,
                    CalculatorState.geniusCost,
                    CalculatorConfig.animationDuration,
                    Utils.formatCurrency
                );
            }

            if (Elements.totalSavingsDisplay) {
                Utils.animateNumber(
                    Elements.totalSavingsDisplay,
                    parseInt(Elements.totalSavingsDisplay.textContent.replace(/[$,]/g, '') || '0'),
                    CalculatorState.monthlySavings,
                    CalculatorConfig.animationDuration,
                    Utils.formatCurrency
                );
            }
        },

        calculateAdditionalMetrics() {
            const { users, monthlySavings, currentCost } = CalculatorState;
            
            // Calculate additional insights
            const annualSavings = monthlySavings * 12;
            const savingsPerUser = users > 0 ? monthlySavings / users : 0;
            const roiPercentage = currentCost > 0 ? (monthlySavings / currentCost) * 100 : 0;
            
            // Update insights display
            this.updateInsights({
                annualSavings,
                savingsPerUser,
                roiPercentage
            });
        },

        updateInsights(insights) {
            // This could be used to show additional insights
            // For now, we'll log them for potential future use
            console.log('Calculator insights:', insights);
            
            // Dispatch event for other components
            document.dispatchEvent(new CustomEvent('calculator:updated', {
                detail: {
                    ...CalculatorState,
                    insights
                }
            }));
        }
    };

    // Visual feedback and enhancements
    const VisualFeedback = {
        init() {
            this.setupSavingsIndicators();
            this.setupHoverEffects();
        },

        setupSavingsIndicators() {
            // Add visual indicators based on savings amount
            document.addEventListener('calculator:updated', (e) => {
                const { monthlySavings } = e.detail;
                this.updateSavingsIndicator(monthlySavings);
            });
        },

        updateSavingsIndicator(savings) {
            const savingsDisplay = document.querySelector('.savings-display');
            if (!savingsDisplay) return;

            // Remove existing classes
            savingsDisplay.classList.remove('savings-low', 'savings-medium', 'savings-high');

            // Add appropriate class based on savings amount
            if (savings < 500) {
                savingsDisplay.classList.add('savings-low');
            } else if (savings < 1500) {
                savingsDisplay.classList.add('savings-medium');
            } else {
                savingsDisplay.classList.add('savings-high');
            }
        },

        setupHoverEffects() {
            // Add interactive hover effects to sliders
            document.querySelectorAll('.slider').forEach(slider => {
                slider.addEventListener('mouseenter', () => {
                    slider.style.transform = 'scaleY(1.2)';
                    slider.style.transition = 'transform 0.2s ease';
                });

                slider.addEventListener('mouseleave', () => {
                    slider.style.transform = 'scaleY(1)';
                });
            });
        }
    };

    // Accessibility enhancements
    const AccessibilityManager = {
        init() {
            this.setupAriaLabels();
            this.setupKeyboardNavigation();
        },

        setupAriaLabels() {
            // Update aria labels when values change
            document.addEventListener('calculator:updated', (e) => {
                const { users, currentCost, dailyCalls, monthlySavings } = e.detail;
                
                if (Elements.usersSlider) {
                    Elements.usersSlider.setAttribute('aria-label', 
                        `Number of users: ${users}`);
                }
                
                if (Elements.costSlider) {
                    Elements.costSlider.setAttribute('aria-label', 
                        `Current monthly cost: ${Utils.formatCurrency(currentCost)}`);
                }
                
                if (Elements.callsSlider) {
                    Elements.callsSlider.setAttribute('aria-label', 
                        `Daily calls: ${dailyCalls}`);
                }
                
                // Announce savings to screen readers
                this.announceSavings(monthlySavings);
            });
        },

        setupKeyboardNavigation() {
            // Enhanced keyboard support for sliders
            document.querySelectorAll('.slider').forEach(slider => {
                slider.addEventListener('keydown', (e) => {
                    let step = 1;
                    if (e.shiftKey) step = 10; // Larger steps with Shift key
                    
                    let newValue = parseInt(slider.value);
                    
                    switch (e.key) {
                        case 'ArrowUp':
                        case 'ArrowRight':
                            newValue = Math.min(parseInt(slider.max), newValue + step);
                            break;
                        case 'ArrowDown':
                        case 'ArrowLeft':
                            newValue = Math.max(parseInt(slider.min), newValue - step);
                            break;
                        case 'Home':
                            newValue = parseInt(slider.min);
                            break;
                        case 'End':
                            newValue = parseInt(slider.max);
                            break;
                        default:
                            return;
                    }
                    
                    e.preventDefault();
                    slider.value = newValue;
                    slider.dispatchEvent(new Event('input'));
                });
            });
        },

        announceSavings(savings) {
            const announcement = document.createElement('div');
            announcement.setAttribute('aria-live', 'polite');
            announcement.setAttribute('aria-atomic', 'true');
            announcement.style.position = 'absolute';
            announcement.style.left = '-10000px';
            announcement.textContent = `Estimated monthly savings: ${Utils.formatCurrency(savings)}`;
            
            document.body.appendChild(announcement);
            
            setTimeout(() => {
                document.body.removeChild(announcement);
            }, 1000);
        }
    };

    // Main Calculator Manager
    const CalculatorManager = {
        init() {
            // Wait for DOM to be ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.initialize());
            } else {
                this.initialize();
            }
        },

        initialize() {
            console.log('💰 Initializing cost calculator...');
            
            // Cache DOM elements
            cacheElements();
            
            // Check if calculator elements exist
            if (!Elements.usersSlider || !Elements.costSlider || !Elements.callsSlider) {
                console.warn('Calculator elements not found');
                return;
            }
            
            // Initialize components
            SliderManager.init();
            VisualFeedback.init();
            AccessibilityManager.init();
            
            // Initial calculation
            CalculatorState.users = parseInt(Elements.usersSlider.value);
            CalculatorState.currentCost = parseInt(Elements.costSlider.value);
            CalculatorState.dailyCalls = parseInt(Elements.callsSlider.value);
            
            CostCalculator.calculate();
            
            console.log('✅ Cost calculator initialized successfully');
        }
    };

    // Start the calculator
    CalculatorManager.init();

    // Expose for debugging
    window.GeniusPBXCalculator = {
        CalculatorState,
        CostCalculator,
        Utils
    };

})();