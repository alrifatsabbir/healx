/**
 * HealiiX Progressive Web App (PWA) Controller
 * Handles Service Worker registration, deferred install prompt, and cross-platform installation modal.
 */

(function () {
    let deferredPrompt = null;

    // 1. Register Service Worker
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            const swPath = './sw.js';
            navigator.serviceWorker.register(swPath)
                .then((registration) => {
                    // Check for SW updates periodically
                    registration.onupdatefound = () => {
                        const installingWorker = registration.installing;
                        if (installingWorker) {
                            installingWorker.onstatechange = () => {
                                if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                    console.log('[HealiiX PWA] New update available.');
                                }
                            };
                        }
                    };
                })
                .catch((err) => {
                    console.warn('[HealiiX PWA] SW registration failed:', err);
                });
        });
    }

    // 2. Capture beforeinstallprompt
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        updateInstallButtonsState(true);
    });

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        updateInstallButtonsState(false, true);
        showPwaToast('🎉 HealiiX has been installed on your device!');
    });

    function updateInstallButtonsState(isReady, isInstalled = false) {
        document.querySelectorAll('[data-pwa-install]').forEach((btn) => {
            if (isInstalled) {
                btn.innerHTML = `
                    <svg class="w-4 h-4 text-[#92F07F]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                    <span>App Installed</span>
                `;
                btn.classList.add('pointer-events-none', 'opacity-90');
            } else if (isReady) {
                btn.setAttribute('data-ready', 'true');
            }
        });
    }

    // 3. Global Trigger Handler
    window.triggerPwaInstall = async function () {
        // Case A: App is already running in standalone mode
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
        if (isStandalone) {
            showPwaToast('✓ HealiiX is already installed and running as a Web App.');
            return;
        }

        // Case B: Native browser install prompt is ready
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            if (outcome === 'accepted') {
                deferredPrompt = null;
            }
            return;
        }

        // Case C: Platform instruction modal (iOS Safari or desktop without immediate prompt)
        showPwaInstructionsModal();
    };

    // 4. Instructions Modal
    function showPwaInstructionsModal() {
        let modal = document.getElementById('healiix-pwa-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'healiix-pwa-modal';
            modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#082C2A]/80 backdrop-blur-sm animate-fade-in font-sans';
            
            const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

            modal.innerHTML = `
                <div class="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#D6EAE2] text-[#082C2A] space-y-5 animate-scale-in">
                    <!-- Close Button -->
                    <button type="button" id="close-pwa-modal" class="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#EDF7F4] hover:bg-[#E0EEE9] text-[#082C2A] flex items-center justify-center transition-colors cursor-pointer" aria-label="Close dialog">
                        ✕
                    </button>

                    <!-- Icon & Title -->
                    <div class="flex items-center gap-3.5">
                        <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#082C2A] to-[#0E927F] p-2.5 shadow-md flex items-center justify-center text-white flex-shrink-0">
                            <img src="./assets/icons/icon-192.png" alt="HealiiX" class="w-full h-full object-contain" onerror="this.src='./assets/images/icon.png';">
                        </div>
                        <div>
                            <h3 class="text-lg font-extrabold text-[#082C2A] leading-tight">Install HealiiX App</h3>
                            <p class="text-xs text-[#556E68]">Fast access to verified doctor care from your home screen</p>
                        </div>
                    </div>

                    <!-- Platform Specific Instructions -->
                    <div class="space-y-3 bg-[#F8FBF9] rounded-2xl p-4 border border-[#D6EAE2] text-xs">
                        ${isIOS ? `
                            <div class="flex items-start gap-3">
                                <span class="w-6 h-6 rounded-full bg-[#0E927F] text-white flex items-center justify-center font-bold text-xs flex-shrink-0">1</span>
                                <p class="leading-relaxed">Tap the <strong>Share</strong> button <span class="inline-block px-1.5 py-0.5 rounded bg-gray-200 font-mono text-[11px]">⎙ / ⎋</span> at the bottom of Safari.</p>
                            </div>
                            <div class="flex items-start gap-3">
                                <span class="w-6 h-6 rounded-full bg-[#0E927F] text-white flex items-center justify-center font-bold text-xs flex-shrink-0">2</span>
                                <p class="leading-relaxed">Scroll down and tap <strong>'Add to Home Screen'</strong>.</p>
                            </div>
                            <div class="flex items-start gap-3">
                                <span class="w-6 h-6 rounded-full bg-[#0E927F] text-white flex items-center justify-center font-bold text-xs flex-shrink-0">3</span>
                                <p class="leading-relaxed">Tap <strong>'Add'</strong> at the top right to install HealiiX.</p>
                            </div>
                        ` : `
                            <div class="flex items-start gap-3">
                                <span class="w-6 h-6 rounded-full bg-[#0E927F] text-white flex items-center justify-center font-bold text-xs flex-shrink-0">1</span>
                                <p class="leading-relaxed">Open your browser menu (<strong>⋮</strong> or <strong>⋯</strong> in Chrome/Edge).</p>
                            </div>
                            <div class="flex items-start gap-3">
                                <span class="w-6 h-6 rounded-full bg-[#0E927F] text-white flex items-center justify-center font-bold text-xs flex-shrink-0">2</span>
                                <p class="leading-relaxed">Click <strong>'Install HealiiX'</strong> or <strong>'Add to Home screen'</strong>.</p>
                            </div>
                            <div class="flex items-start gap-3">
                                <span class="w-6 h-6 rounded-full bg-[#0E927F] text-white flex items-center justify-center font-bold text-xs flex-shrink-0">3</span>
                                <p class="leading-relaxed">Confirm installation to launch full-screen without address bars.</p>
                            </div>
                        `}
                    </div>

                    <!-- Features Checklist -->
                    <div class="grid grid-cols-2 gap-2 text-[11px] font-semibold text-[#0E927F]">
                        <div class="flex items-center gap-1.5">
                            <span>✓</span>
                            <span class="text-[#082C2A]">Live Verified Doctors</span>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <span>✓</span>
                            <span class="text-[#082C2A]">Zero App Store Download</span>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <span>✓</span>
                            <span class="text-[#082C2A]">Instant Appointment Alerts</span>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <span>✓</span>
                            <span class="text-[#082C2A]">100% Private &amp; Secure</span>
                        </div>
                    </div>

                    <button type="button" id="pwa-modal-got-it" class="w-full py-3 px-4 rounded-xl bg-[#0E927F] hover:bg-[#087866] text-white text-xs font-extrabold transition-all cursor-pointer shadow-md">
                        Got it, thank you!
                    </button>
                </div>
            `;
            document.body.appendChild(modal);

            modal.querySelector('#close-pwa-modal')?.addEventListener('click', () => modal.remove());
            modal.querySelector('#pwa-modal-got-it')?.addEventListener('click', () => modal.remove());
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.remove();
            });
        }
    }

    function showPwaToast(message) {
        const toast = document.createElement('div');
        toast.className = 'fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[#082C2A] text-white px-5 py-3 rounded-full shadow-2xl border border-white/20 text-xs font-bold flex items-center gap-2 animate-fade-in-up';
        toast.innerHTML = `<span>${message}</span>`;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.4s ease';
            setTimeout(() => toast.remove(), 400);
        }, 3200);
    }

    // 5. Attach event listener to all install buttons automatically
    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('[data-pwa-install]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                window.triggerPwaInstall();
            });
        });
    });
})();
