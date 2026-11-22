// Global Search & Quick Filter functions accessible from inline HTML event handlers
window.applySearch = function() {
    const term = (document.querySelector('#search-specialty')?.value || document.querySelector('#search-input')?.value || '').trim();
    const loc = (document.querySelector('#search-location')?.value || document.querySelector('#location-input')?.value || '').trim();
    const params = new URLSearchParams();
    if (term) params.set('q', term);
    if (loc) params.set('location', loc);
    const queryStr = params.toString();
    const targetPage = (typeof window !== 'undefined' && window.getAppPath) 
        ? window.getAppPath('find-doctors.html') 
        : 'find-doctors.html';
    window.location.href = queryStr ? `${targetPage}?${queryStr}` : targetPage;
};

window.quickFilter = function(term) {
    const targetPage = (typeof window !== 'undefined' && window.getAppPath) 
        ? window.getAppPath('find-doctors.html') 
        : 'find-doctors.html';
    if (term) {
        window.location.href = `${targetPage}?category=${encodeURIComponent(term)}`;
    } else {
        window.location.href = targetPage;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // --- Auto-Changing Hero Carousel (Images Only, Text Stays Static) ---
    const imageSlides = document.querySelectorAll('.hero-image-slide');
    const heroDots = document.querySelectorAll('[data-hero-dot]');
    const heroSection = document.querySelector('#hero-carousel');
    let heroCurrentIndex = 0;
    let heroTimer = null;
    const TOTAL_HERO_IMAGES = imageSlides.length;

    function goToHeroSlide(index) {
        if (!TOTAL_HERO_IMAGES) return;
        heroCurrentIndex = (index + TOTAL_HERO_IMAGES) % TOTAL_HERO_IMAGES;

        // Cross-fade images smoothly
        imageSlides.forEach((img, i) => {
            if (i === heroCurrentIndex) {
                img.classList.remove('opacity-0', 'pointer-events-none');
                img.classList.add('opacity-100', 'pointer-events-auto');
            } else {
                img.classList.remove('opacity-100', 'pointer-events-auto');
                img.classList.add('opacity-0', 'pointer-events-none');
            }
        });

        // Update pagination dots
        heroDots.forEach((dot, i) => {
            if (i === heroCurrentIndex) {
                dot.className = 'hero-dot w-2.5 h-2.5 rounded-full bg-[#0E927F] transition-all cursor-pointer border-0 p-0 shadow-sm';
            } else {
                dot.className = 'hero-dot w-2.5 h-2.5 rounded-full bg-white/50 hover:bg-[#0E927F] transition-all cursor-pointer border-0 p-0';
            }
        });
    }

    if (TOTAL_HERO_IMAGES > 0) {
        // Dot click handlers
        heroDots.forEach((dot, idx) => {
            dot.addEventListener('click', () => {
                goToHeroSlide(idx);
                resetHeroTimer();
            });
        });

        function startHeroTimer() {
            heroTimer = setInterval(() => {
                goToHeroSlide(heroCurrentIndex + 1);
            }, 4500); 
        }

        function resetHeroTimer() {
            clearInterval(heroTimer);
            startHeroTimer();
        }

        heroSection?.addEventListener('mouseenter', () => clearInterval(heroTimer));
        heroSection?.addEventListener('mouseleave', startHeroTimer);

        startHeroTimer();
    }

    // --- Hero 24/7 AI Bot Trigger Launcher ---
    const heroAiBotTrigger = document.getElementById('hero-ai-bot-trigger');
    if (heroAiBotTrigger) {
        heroAiBotTrigger.addEventListener('click', () => {
            const botToggle = document.getElementById('ai-bot-toggle-btn') || document.querySelector('.ai-bot-toggle');
            if (botToggle) {
                botToggle.click();
            }
        });
    }

    // --- Search & Find Doctors Navigation Form ---
    const searchForm = document.querySelector('#doctor-search');
    const searchInput = document.querySelector('#search-input') || document.querySelector('#search-specialty');
    const locationInput = document.querySelector('#location-input') || document.querySelector('#search-location');

    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const term = (searchInput?.value || '').trim();
            const loc = (locationInput?.value || '').trim();
            const params = new URLSearchParams();
            if (term) params.set('q', term);
            if (loc) params.set('location', loc);
            const queryStr = params.toString();
            const targetPage = (typeof window !== 'undefined' && window.getAppPath) 
                ? window.getAppPath('find-doctors.html') 
                : 'find-doctors.html';
            window.location.href = queryStr ? `${targetPage}?${queryStr}` : targetPage;
        });
    }

    // Quick filter chips & Specialty buttons -> Seamlessly navigate to Directory with Filter
    document.querySelectorAll('[data-search]').forEach((button) => {
        button.addEventListener('click', (e) => {
            e.preventDefault();
            const term = (button.dataset.search || '').trim();
            const targetPage = (typeof window !== 'undefined' && window.getAppPath) 
                ? window.getAppPath('find-doctors.html') 
                : 'find-doctors.html';
            if (term) {
                window.location.href = `${targetPage}?category=${encodeURIComponent(term)}`;
            } else {
                window.location.href = targetPage;
            }
        });
    });

    // --- Scroll Reveal Animations ---
    const revealElements = document.querySelectorAll('section:not(.hero), .doctor-card, .step, .faq-list details');
    revealElements.forEach((el) => el.classList.add('scroll-reveal'));

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });

        revealElements.forEach((el) => observer.observe(el));
    } else {
        revealElements.forEach((el) => el.classList.add('is-visible'));
    }
});
