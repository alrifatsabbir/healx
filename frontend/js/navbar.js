/**
 * HealiiX Unified Capsule Navbar, Global Page Loader & Scroll Reveal Controller
 * Provides smooth scroll morphing, global branded page loader, and automatic
 * scroll reveal animations across all public pages.
 */
(() => {
    const WELCOME_LOCAL_KEY = 'healiix_welcome_seen_v1';
    const WELCOME_SESSION_KEY = 'healiix_welcome_active_tab_v1';
    const TAB_ID_KEY = 'healiix_tab_id_v1';
    const TAB_CHANNEL_NAME = 'healiix_tab_presence_v1';

    let currentTabId = null;
    try {
        currentTabId = sessionStorage.getItem(TAB_ID_KEY);
        if (!currentTabId) {
            currentTabId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
            sessionStorage.setItem(TAB_ID_KEY, currentTabId);
        }
    } catch (_) {
        currentTabId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }

    let peerHasActiveSession = false;
    let tabChannel = null;
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            tabChannel = new BroadcastChannel(TAB_CHANNEL_NAME);
            tabChannel.onmessage = (event) => {
                const msg = event?.data;
                if (!msg || msg.tabId === currentTabId) return;
                if (msg.type === 'PING') {
                    let seen = false;
                    try {
                        seen = sessionStorage.getItem(WELCOME_SESSION_KEY) === 'active';
                    } catch (_) {}
                    if (seen) {
                        tabChannel.postMessage({ type: 'PONG', tabId: currentTabId, seen: true });
                    }
                } else if ((msg.type === 'PONG' || msg.type === 'DISMISSED') && msg.seen) {
                    peerHasActiveSession = true;
                }
            };
            tabChannel.postMessage({ type: 'PING', tabId: currentTabId });
        }
    } catch (_) {}

    // -------------------------------------------------------------------------
    // 1. GLOBAL BRANDED PAGE LOADER
    // -------------------------------------------------------------------------
    function initGlobalLoader() {
        if (window.__healiixLoaderActive) return;
        window.__healiixLoaderActive = true;

        // Skip loader if inside an iframe or if explicitly disabled
        if (window.self !== window.top) return;

        let loader = document.getElementById('healiix-page-loader');
        if (!loader) {
            loader = document.createElement('div');
            loader.id = 'healiix-page-loader';
            loader.setAttribute('aria-hidden', 'true');
            loader.innerHTML = `
                <div class="relative flex flex-col items-center justify-center text-center px-6 select-none">
                    <!-- Ambient Glow -->
                    <div class="absolute -inset-10 bg-[#0E927F]/20 rounded-full blur-2xl pointer-events-none"></div>
                    
                    <!-- Icon Box with Heartbeat Pulse -->
                    <div class="relative mb-5 flex items-center justify-center">
                        <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-[#082C2A] to-[#0E927F] p-0.5 shadow-2xl border border-white/20 flex items-center justify-center">
                            <div class="w-full h-full rounded-[14px] bg-[#082C2A] flex items-center justify-center overflow-hidden">
                                <img src="./assets/images/icon.png" alt="HealiiX" class="w-10 h-10 object-contain animate-heartbeat" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';">
                                <span class="hidden text-2xl font-bold text-[#92F07F]">HX</span>
                            </div>
                        </div>
                        <div class="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#92F07F] animate-ping opacity-75"></div>
                        <div class="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#92F07F] border-2 border-[#082C2A]"></div>
                    </div>

                    <!-- Brand Wordmark -->
                    <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-1.5 flex items-center gap-1">
                        <span>Healii</span><span class="text-[#92F07F]">X</span>
                    </h2>

                    <!-- ECG Pulse Wave Trace Line -->
                    <div class="w-44 sm:w-52 h-7 my-1 flex items-center justify-center opacity-90">
                        <svg class="w-full h-full" viewBox="0 0 160 36" fill="none">
                            <path class="ecg-line" d="M 0 18 L 45 18 L 55 5 L 68 32 L 80 10 L 92 24 L 100 18 L 160 18" stroke="#92F07F" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </div>

                    <!-- Modern Progress Indicator -->
                    <div class="w-40 sm:w-48 h-1 bg-white/10 rounded-full overflow-hidden mt-2.5 mb-2.5 relative">
                        <div class="loader-progress-bar h-full bg-gradient-to-r from-[#0E927F] to-[#92F07F] rounded-full"></div>
                    </div>

                    <p class="text-[10px] font-bold text-[#89AAA1] uppercase tracking-widest">Connecting Care</p>
                </div>
            `;
            if (document.body) {
                document.body.prepend(loader);
            } else {
                document.addEventListener('DOMContentLoaded', () => {
                    document.body.prepend(loader);
                });
            }
        }

        const hideLoader = () => {
            const el = document.getElementById('healiix-page-loader');
            if (el && !el.classList.contains('loader-hidden')) {
                el.classList.add('loader-hidden');
                setTimeout(() => {
                    el.remove();
                }, 500);
            }
        };

        // Dismiss smoothly when page finishes loading
        if (document.readyState === 'complete') {
            setTimeout(hideLoader, 350);
        } else {
            window.addEventListener('load', () => setTimeout(hideLoader, 350));
        }

        // Safety fallback: maximum 1000ms delay to never block user on slow network
        setTimeout(hideLoader, 1000);
    }

    // Run loader initialization immediately
    initGlobalLoader();

    // 2. SCROLL REVEAL OBSERVER
    function initScrollReveal() {
        if (!('IntersectionObserver' in window)) {
            // Fallback for ancient browsers: reveal all
            document.querySelectorAll('.reveal, .reveal-on-scroll, .reveal-left, .reveal-right, .reveal-scale').forEach(el => {
                el.classList.add('is-revealed');
            });
            return;
        }

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-revealed');
                    obs.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -40px 0px'
        });

        // Query all reveal elements and auto-enhance doctor and service cards
        const revealTargets = document.querySelectorAll(
            '.reveal, .reveal-on-scroll, .reveal-left, .reveal-right, .reveal-scale, .doctor-card, .category-card'
        );

        revealTargets.forEach(el => {
            if (!el.classList.contains('reveal') &&
                !el.classList.contains('reveal-on-scroll') &&
                !el.classList.contains('reveal-left') &&
                !el.classList.contains('reveal-right') &&
                !el.classList.contains('reveal-scale')) {
                el.classList.add('reveal-on-scroll');
            }
            observer.observe(el);
        });
    }

    // 3. UNIFIED CAPSULE NAVBAR CONTROLLER
    function initNavbar() {
        const siteHeader = document.getElementById('site-header');
        const capsuleNav = document.getElementById('capsule-nav');
        const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
        const mobileMenuPanel = document.getElementById('mobile-menu-panel');
        const menuIconOpen = document.getElementById('menu-icon-open');
        const menuIconClose = document.getElementById('menu-icon-close');

        if (!siteHeader || !capsuleNav) return;

        // Prevent attaching multiple times if script is loaded or called twice
        if (window.__healiixNavbarActive) return;
        window.__healiixNavbarActive = true;

        const updateNavbarScroll = () => {
            const scrollY = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
            const isMenuOpen = mobileMenuPanel && !mobileMenuPanel.classList.contains('hidden');
            const isScrolled = scrollY > 20;

            if (isScrolled || isMenuOpen) {
                siteHeader.classList.remove('header-unscrolled');
                siteHeader.classList.add('header-scrolled');
                capsuleNav.classList.remove('nav-unscrolled');
                capsuleNav.classList.add('nav-scrolled');
            } else {
                siteHeader.classList.remove('header-scrolled');
                siteHeader.classList.add('header-unscrolled');
                capsuleNav.classList.remove('nav-scrolled');
                capsuleNav.classList.add('nav-unscrolled');
            }
        };

        // Attach scroll and resize listeners
        window.addEventListener('scroll', updateNavbarScroll, { passive: true });
        window.addEventListener('resize', updateNavbarScroll, { passive: true });
        
        // Immediate initial check
        updateNavbarScroll();

        // Mobile Menu Drawer Handler
        if (mobileMenuToggle && mobileMenuPanel) {
            const toggleMenu = (e) => {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                const isCurrentlyHidden = mobileMenuPanel.classList.contains('hidden');
                if (isCurrentlyHidden) {
                    mobileMenuPanel.classList.remove('hidden');
                    menuIconOpen?.classList.add('hidden');
                    menuIconClose?.classList.remove('hidden');
                } else {
                    mobileMenuPanel.classList.add('hidden');
                    menuIconOpen?.classList.remove('hidden');
                    menuIconClose?.classList.add('hidden');
                }
                updateNavbarScroll();
            };

            // Bind explicitly to prevent duplicate event collisions
            mobileMenuToggle.onclick = toggleMenu;

            // Close when clicking outside of the mobile menu
            document.addEventListener('click', (e) => {
                if (!mobileMenuPanel.classList.contains('hidden') &&
                    !mobileMenuPanel.contains(e.target) &&
                    !mobileMenuToggle.contains(e.target)) {
                    mobileMenuPanel.classList.add('hidden');
                    menuIconOpen?.classList.remove('hidden');
                    menuIconClose?.classList.add('hidden');
                    updateNavbarScroll();
                }
            });

            // Close when any link inside the mobile menu is tapped
            mobileMenuPanel.querySelectorAll('a').forEach((link) => {
                link.addEventListener('click', () => {
                    mobileMenuPanel.classList.add('hidden');
                    menuIconOpen?.classList.remove('hidden');
                    menuIconClose?.classList.add('hidden');
                    updateNavbarScroll();
                });
            });
        }
    }

    // 4. SESSION-SCOPED WELCOME POP-UP (HEALIIX × RIFAT)
    function initWelcomePopup() {
        // Do not block embeds/iframes or if already mounted
        if (window.self !== window.top) return;
        if (document.getElementById('healiix-welcome-modal')) return;

        const LOCAL_KEY = WELCOME_LOCAL_KEY;
        const SESSION_KEY = WELCOME_SESSION_KEY;

        try {
            const hasTabSession = sessionStorage.getItem(SESSION_KEY) === 'active';
            if (hasTabSession && localStorage.getItem(LOCAL_KEY)) {
                return;
            }
            if (peerHasActiveSession && localStorage.getItem(LOCAL_KEY)) {
                // Another HealiiX tab is currently open in this session; sync this tab too
                sessionStorage.setItem(SESSION_KEY, 'active');
                return;
            }
            // No active HealiiX tab has dismissed the popup -> treat as a fresh session
            localStorage.removeItem(LOCAL_KEY);
            localStorage.removeItem('healiix_welcome_popup_last_seen_v1');
        } catch (_) {
            // If storage is disabled, show once per page load
        }

        // Inject scoped modal styles cleanly
        if (!document.getElementById('healiix-welcome-popup-styles')) {
            const style = document.createElement('style');
            style.id = 'healiix-welcome-popup-styles';
            style.textContent = `
                @keyframes hxModalFadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes hxModalCardPop {
                    from { opacity: 0; transform: translateY(14px) scale(0.96); }
                    to { opacity: 1; transform: translateY(0) scale(1); }
                }
                #healiix-welcome-modal {
                    position: fixed;
                    inset: 0;
                    z-index: 9999;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 16px;
                    background: rgba(4, 24, 22, 0.78);
                    backdrop-filter: blur(10px);
                    -webkit-backdrop-filter: blur(10px);
                    animation: hxModalFadeIn 0.25s ease-out forwards;
                }
                #healiix-welcome-card {
                    width: 100%;
                    max-width: 500px;
                    background: #ffffff;
                    border-radius: 26px;
                    overflow: hidden;
                    border: 1px solid rgba(14, 146, 127, 0.28);
                    box-shadow: 0 28px 75px rgba(4, 24, 22, 0.45);
                    animation: hxModalCardPop 0.32s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                }
            `;
            document.head.appendChild(style);
        }
        const popupTitle = '<b>❗DISCLAIMER❗</b>';
        const popupDescription =
            'This project is made as a project submission at World University of Bangladesh. This website is not for any commercial purposes and is only meant for educational purposes. Commercial use of this website without written permission from the developer is strictly prohibited. For commercial use, please contact the developer - Al Rifat Sabbir - <a href="mailto:alrifatsabbir@gmail.com" style="color: green;">alrifatsabbir@gmail.com</a>';
        const modal = document.createElement('div');
        modal.id = 'healiix-welcome-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'hx-welcome-title');

        const assetBase = (typeof window !== 'undefined' && (window.location.pathname || '').includes('/frontend/'))
            ? '/frontend/assets/images'
            : ((typeof window !== 'undefined' && /^\/(d|u)\//.test(window.location.pathname || '')) ? '/assets/images' : './assets/images');

        modal.innerHTML = `
            <div id="healiix-welcome-card">
                <!-- Dark Emerald Collab Header: HealiiX Logo × Rifat Logo -->
                <div style="background: linear-gradient(135deg, #082C2A 0%, #0D3F3B 60%, #0E6B5E 100%); padding: 28px 24px 24px; position: relative; text-align: center;">
                    <button
                        type="button"
                        id="hx-welcome-close-x"
                        aria-label="Close welcome notice"
                        style="position: absolute; top: 14px; right: 14px; width: 34px; height: 34px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.1); color: #ffffff; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 18px; line-height: 1; transition: background 0.15s;"
                    >&times;</button>
                    </br>
                    <div style="display: flex; align-items: center; justify-content: center; gap: 16px; flex-wrap: wrap;">
                        <img
                            src="${assetBase}/healx-logo-bg-white.png"
                            alt="HealiiX Logo"
                            style="height: 38px; width: auto; object-fit: contain; display: block;"
                        />
                        <span style='color:#ffffff; font-size: 2rem; font-family: Helvatica;' >&times;</span>
                        <img
                            src="${assetBase}/rifat.png"
                            alt="Al Rifat Sabbir Logo"
                            style="height: 36px; width: auto; object-fit: contain; display: block;"
                        />
                    </div>
                    <img
                        src="${assetBase}/wub-logo.png"
                        alt="Al Rifat Sabbir Logo"
                        style="height: 46px; justify-self: center; width: auto; object-fit: contain; display: block; background: #fff; border-radius: 10px;"
                    />
                </div>

                <!-- Body Content -->
                <div style="padding: 24px 26px 26px; text-align: center;">
                    <h2 id="hx-welcome-title" style="margin: 0 0 10px; font-size: 22px; font-weight: 800; color: #082C2A; letter-spacing: -0.02em;">
                        ${popupTitle}
                    </h2>
                    <p id="hx-welcome-desc" style="margin: 0 0 20px; font-size: 13.5px; line-height: 1.65; color: #49635D;">
                        ${popupDescription}
                    </p>

                    <button
                        type="button"
                        id="hx-welcome-enter-btn"
                        style="width: 100%; padding: 13px 20px; border-radius: 14px; border: none; background: linear-gradient(135deg, #082C2A 0%, #0E927F 100%); color: #ffffff; font-size: 14px; font-weight: 800; cursor: pointer; box-shadow: 0 10px 24px rgba(14, 146, 127, 0.28); transition: transform 0.15s, opacity 0.15s;"
                    >
                        Continue to HealiiX &rarr;
                    </button>

                    <p style="margin: 14px 0 0; font-size: 11px; color: #6B9187;">
                        Crafted by <a href="https://alrifatsabbir.me" target="_blank" rel="noopener noreferrer" style="color: #0E927F; font-weight: 700; text-decoration: none;">Al Rifat Sabbir</a> &bull; Session Welcome Notice
                    </p>
                </div>
            </div>
        `;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.body.appendChild(modal);

        const dismissPopup = () => {
            try {
                sessionStorage.setItem(SESSION_KEY, 'active');
                localStorage.setItem(LOCAL_KEY, String(Date.now()));
                const sec = window.location.protocol === 'https:' ? '; Secure' : '';
                document.cookie = `healiix_visit_session=active; path=/; SameSite=Lax${sec}`;
                if (tabChannel) {
                    tabChannel.postMessage({ type: 'DISMISSED', tabId: currentTabId, seen: true });
                }
            } catch (_) {}
            document.body.style.overflow = prevOverflow;
            modal.style.opacity = '0';
            modal.style.transition = 'opacity 0.2s ease';
            setTimeout(() => {
                modal.remove();
                initCookieConsent();
            }, 200);
        };

        document.getElementById('hx-welcome-close-x')?.addEventListener('click', dismissPopup);
        document.getElementById('hx-welcome-enter-btn')?.addEventListener('click', dismissPopup);
        modal.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') dismissPopup();
        });
    }
    // 5. ONLINE-ONLY GUARD (BLOCKS SITE WHEN OFFLINE)
    function initOnlineGuard() {
        const showOfflineOverlay = () => {
            if (document.getElementById('healiix-offline-blocker')) return;

            const blocker = document.createElement('div');
            blocker.id = 'healiix-offline-blocker';
            blocker.setAttribute('role', 'alertdialog');
            blocker.setAttribute('aria-modal', 'true');
            blocker.style.cssText = [
                'position:fixed',
                'inset:0',
                'z-index:99999',
                'display:flex',
                'align-items:center',
                'justify-content:center',
                'padding:20px',
                'background:rgba(4,24,22,0.92)',
                'backdrop-filter:blur(12px)',
                '-webkit-backdrop-filter:blur(12px)',
                'font-family:Manrope,Segoe UI,system-ui,sans-serif',
            ].join(';');

            blocker.innerHTML = `
                <div style="width:100%;max-width:440px;background:#ffffff;border-radius:24px;padding:34px 28px;text-align:center;box-shadow:0 28px 75px rgba(0,0,0,0.45);border:1px solid #fecaca;">
                    <div style="width:66px;height:66px;margin:0 auto 16px;border-radius:18px;background:#fef2f2;border:1px solid #fecaca;color:#dc2626;display:flex;align-items:center;justify-content:center;">
                        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="1" y1="1" x2="23" y2="23"></line>
                            <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"></path>
                            <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"></path>
                            <path d="M10.71 5.05A16 16 0 0 1 22.58 9"></path>
                            <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"></path>
                            <path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path>
                            <line x1="12" y1="20" x2="12.01" y2="20"></line>
                        </svg>
                    </div>
                    <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:#fef2f2;color:#dc2626;font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:10px;">
                        Connection Lost
                    </div>
                    <h2 style="margin:0 0 10px;font-size:21px;font-weight:800;color:#082c2a;">You Need to Connect With the Internet</h2>
                    <p style="margin:0 0 22px;font-size:13.5px;line-height:1.65;color:#49635d;">
                        HealiiX requires an active internet connection to display verified doctors, live chamber slots, and appointment services. Offline browsing is disabled.
                    </p>
                    <button type="button" id="hx-offline-retry-btn" style="width:100%;padding:13px 20px;border:none;border-radius:14px;background:linear-gradient(135deg,#082c2a 0%,#0e927f 100%);color:#ffffff;font-size:14px;font-weight:800;cursor:pointer;">
                        Retry Connection
                    </button>
                </div>
            `;

            document.body.style.overflow = 'hidden';
            document.body.appendChild(blocker);

            document.getElementById('hx-offline-retry-btn')?.addEventListener('click', () => {
                if (navigator.onLine) {
                    window.location.reload();
                } else {
                    const p = blocker.querySelector('p');
                    if (p) p.textContent = 'Still offline — please turn on Wi-Fi or mobile data and try again.';
                }
            });
        };

        const hideOfflineOverlay = () => {
            const blocker = document.getElementById('healiix-offline-blocker');
            if (blocker) {
                blocker.remove();
                if (!document.getElementById('healiix-welcome-modal')) {
                    document.body.style.overflow = '';
                }
            }
        };

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            showOfflineOverlay();
        }
        window.addEventListener('offline', showOfflineOverlay);
        window.addEventListener('online', hideOfflineOverlay);
    }

    // -------------------------------------------------------------------------
    // 6. COOKIE PREFERENCES & CONSENT CONTROLLER
    // -------------------------------------------------------------------------
    function getBrowserCookie(name) {
        try {
            const match = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)'));
            return match ? decodeURIComponent(match[1]) : null;
        } catch (_) {
            return null;
        }
    }

    function setBrowserCookie(name, value, maxAgeSeconds) {
        try {
            const sec = window.location.protocol === 'https:' ? '; Secure' : '';
            const maxAge = typeof maxAgeSeconds === 'number' ? `; max-age=${maxAgeSeconds}` : '';
            document.cookie = `${name}=${encodeURIComponent(value)}; path=/; SameSite=Lax${maxAge}${sec}`;
        } catch (_) {}
    }

    function initCookieConsent() {
        if (window.self !== window.top) return;
        if (document.getElementById('healiix-cookie-bar')) return;
        if (getBrowserCookie('healiix_cookie_consent')) return;
        if (document.getElementById('healiix-welcome-modal')) return;

        const bar = document.createElement('div');
        bar.id = 'healiix-cookie-bar';
        bar.setAttribute('role', 'region');
        bar.setAttribute('aria-label', 'Cookie preferences');
        bar.style.cssText = [
            'position:fixed',
            'bottom:18px',
            'left:18px',
            'z-index:45',
            'width:min(360px, calc(100vw - 36px))',
            'background:#082c2a',
            'color:#ffffff',
            'border-radius:18px',
            'padding:14px 16px',
            'border:1px solid rgba(127,224,203,0.28)',
            'box-shadow:0 16px 40px rgba(4,24,22,0.38)',
            'font-family:Manrope,Segoe UI,system-ui,sans-serif',
        ].join(';');

        bar.innerHTML = `
            <div style="display:flex;align-items:flex-start;gap:10px;">
                <span style="font-size:16px;line-height:1.2;">🍪</span>
                <div style="flex:1;">
                    <p style="margin:0 0 4px;font-size:12px;font-weight:800;color:#92F07F;">Cookies &amp; Security</p>
                    <p style="margin:0 0 10px;font-size:11.5px;line-height:1.5;color:#cde7df;">
                        HealiiX uses secure authentication cookies and essential session cookies to protect your account.
                    </p>
                    <div style="display:flex;gap:8px;">
                        <button type="button" id="hx-cookie-accept" style="flex:1;padding:7px 12px;border-radius:10px;border:none;background:#0e927f;color:#ffffff;font-size:11.5px;font-weight:800;cursor:pointer;">
                            Accept All
                        </button>
                        <button type="button" id="hx-cookie-essential" style="padding:7px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.22);background:transparent;color:#cde7df;font-size:11.5px;font-weight:700;cursor:pointer;">
                            Essential
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(bar);

        const saveChoice = (choice) => {
            // Browser cookies is set to 180 days 
            setBrowserCookie('healiix_cookie_consent', choice, 60 * 60 * 24 * 180); 
            setBrowserCookie('healiix_visit_session', 'active'); 
            bar.style.opacity = '0';
            bar.style.transition = 'opacity 0.2s ease';
            setTimeout(() => bar.remove(), 200);
        };

        document.getElementById('hx-cookie-accept')?.addEventListener('click', () => saveChoice('all'));
        document.getElementById('hx-cookie-essential')?.addEventListener('click', () => saveChoice('essential'));
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            initNavbar();
            initScrollReveal();
            initOnlineGuard();
            setTimeout(() => {
                initWelcomePopup();
                initCookieConsent();
            }, 420);
        });
    } else {
        initNavbar();
        initScrollReveal();
        initOnlineGuard();
        setTimeout(() => {
            initWelcomePopup();
            initCookieConsent();
        }, 420);
    }
})();
