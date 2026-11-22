import { CONFIG, getAppPath } from './config.js';

/**
 * HealiiX Clinical Triage Bot Widget (v3.0 - Expert Minimalist Edition)
 * Clean, distraction-free conversational UI inspired by world-class AI design.
 * Bilingual (English & বাংলা) intelligence, streamlined empty state, and modern message bubbles.
 */
class HealiixAiBotWidget {
    constructor() {
        this.isOpen = false;
        this.isLoading = false;
        this.history = [];
        this.storageKey = 'healiix_chat_history_v1';
        this.botSvgPath = `
            <rect x="3" y="11" width="18" height="10" rx="3"></rect>
            <circle cx="12" cy="5" r="2"></circle>
            <path d="M12 7v4"></path>
            <line x1="8" y1="16" x2="8" y2="16"></line>
            <line x1="16" y1="16" x2="16" y2="16"></line>
        `;
        this.init();
    }

    init() {
        if (document.getElementById('healiix-ai-bot-root')) return;
        this.loadHistory();
        this.renderWidget();
        this.bindEvents();
        this.setupExternalTriggers();
        if (typeof window !== 'undefined' && (window.location.search.includes('bot=open') || window.location.hash === '#ai-bot')) {
            setTimeout(() => this.open(), 250);
        }
    }

    loadHistory() {
        try {
            const saved = sessionStorage.getItem(this.storageKey);
            if (saved) {
                this.history = JSON.parse(saved);
            }
        } catch (_) {
            this.history = [];
        }
    }

    saveHistory() {
        try {
            sessionStorage.setItem(this.storageKey, JSON.stringify(this.history.slice(-20)));
        } catch (_) {}
    }

    renderWidget() {
        const root = document.createElement('div');
        root.id = 'healiix-ai-bot-root';
        root.className = 'fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 font-sans';

        root.innerHTML = `
            <style>
                @keyframes aiBotFadeSlide {
                    0% {
                        opacity: 0;
                        transform: translateY(6px);
                    }
                    100% {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                .ai-msg-enter {
                    animation: aiBotFadeSlide 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                }
                @keyframes aiPulseDot {
                    0%, 100% { opacity: 0.3; transform: scale(0.85); }
                    50% { opacity: 1; transform: scale(1.15); }
                }
                .ai-typing-dot-1 { animation: aiPulseDot 1.1s infinite ease-in-out; }
                .ai-typing-dot-2 { animation: aiPulseDot 1.1s infinite ease-in-out 0.2s; }
                .ai-typing-dot-3 { animation: aiPulseDot 1.1s infinite ease-in-out 0.4s; }

                #ai-bot-label-pill {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.5rem;
                    background: linear-gradient(135deg, rgba(8, 44, 42, 0.96), rgba(5, 28, 26, 0.98));
                    backdrop-filter: blur(12px);
                    -webkit-backdrop-filter: blur(12px);
                    color: #86e2cb;
                    font-size: 0.75rem;
                    font-weight: 700;
                    padding: 0.5rem 0.875rem;
                    border-radius: 9999px;
                    border: 1px solid rgba(14, 146, 127, 0.35);
                    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25);
                    transition: opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1),
                                transform 0.3s cubic-bezier(0.16, 1, 0.3, 1),
                                max-width 0.3s cubic-bezier(0.16, 1, 0.3, 1),
                                padding 0.3s ease,
                                margin 0.3s ease;
                    will-change: opacity, transform, max-width;
                    white-space: nowrap;
                    max-width: 250px;
                    opacity: 1;
                    transform: translateX(0);
                    overflow: hidden;
                    pointer-events: none;
                    user-select: none;
                }
                #ai-bot-label-pill.pill-scrolled {
                    opacity: 0;
                    transform: translateX(12px) scale(0.95);
                    max-width: 0;
                    padding-left: 0 !important;
                    padding-right: 0 !important;
                    margin-left: 0 !important;
                    margin-right: 0 !important;
                    border: none !important;
                    pointer-events: none;
                }

                #ai-bot-messages::-webkit-scrollbar {
                    width: 4px;
                }
                #ai-bot-messages::-webkit-scrollbar-track {
                    background: transparent;
                }
                #ai-bot-messages::-webkit-scrollbar-thumb {
                    background-color: #d1e5dd;
                    border-radius: 9999px;
                }
                #ai-bot-messages::-webkit-scrollbar-thumb:hover {
                    background-color: #0e927f;
                }
            </style>

            <!-- Floating Launcher Button -->
            <div id="ai-bot-launcher" class="flex items-center gap-2.5 group">
                <span id="ai-bot-label-pill">
                    <span class="w-2 h-2 rounded-full bg-[#34d399] animate-pulse flex-shrink-0"></span>
                    <span>HealiiX Triage BOT</span>
                </span>
                <button type="button" id="ai-bot-toggle-btn" class="relative w-14 h-14 rounded-full bg-[#0E927F] hover:bg-[#087866] text-white flex items-center justify-center shadow-[0_10px_30px_rgba(14,146,127,0.45)] hover:scale-105 active:scale-95 transition-all cursor-pointer border-0 flex-shrink-0" aria-label="Open HealiiX Triage BOT">
                    <svg id="bot-icon-open" class="w-6 h-6 transition-transform duration-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        ${this.botSvgPath}
                    </svg>
                    <svg id="bot-icon-close" class="w-5 h-5 hidden transition-transform duration-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>

            <!-- Chat Window Panel (Sleek, Minimal, Non-Cluttered Design) -->
            <div id="ai-bot-panel" class="bot-hidden fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-[calc(100vw-24px)] sm:w-[410px] max-w-[410px] h-[calc(100vh-64px)] sm:h-[600px] max-h-[640px] bg-[#FAFCFB] rounded-[24px] sm:rounded-[28px] shadow-[0_24px_60px_-10px_rgba(4,22,20,0.32),0_0_0_1px_rgba(14,146,127,0.18)] overflow-hidden flex flex-col z-50 origin-bottom-right border border-white/60">
                
                <!-- Custom Confirmation Modal for Clear Conversation -->
                <div id="ai-bot-confirm-modal" class="hidden absolute inset-0 z-50 bg-[#082C2A]/75 backdrop-blur-xs flex items-center justify-center p-5 transition-all">
                    <div class="bg-white rounded-2xl p-6 shadow-2xl border border-[#cbe4db] max-w-[300px] w-full text-center space-y-4 animate-scale-in">
                        <div class="w-11 h-11 rounded-2xl bg-red-50 text-red-500 border border-red-100 flex items-center justify-center mx-auto text-lg shadow-2xs">
                            <svg class="w-5 h-5 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </div>
                        <div class="space-y-1">
                            <h4 class="font-extrabold text-[#082C2A] text-sm">Clear Conversation?</h4>
                            <p class="text-[11px] text-[#526a65] leading-relaxed">
                                This will erase your current symptom triage history and reset the assistant.
                            </p>
                        </div>
                        <div class="grid grid-cols-2 gap-2 pt-1">
                            <button type="button" id="ai-bot-confirm-cancel" class="py-2 px-3 rounded-xl border border-[#d2e2dc] bg-[#f8fbf9] hover:bg-[#eaf4f0] text-[#082C2A] text-xs font-bold transition-all cursor-pointer">
                                Cancel
                            </button>
                            <button type="button" id="ai-bot-confirm-delete" class="py-2 px-3 rounded-xl bg-red-600 hover:bg-red-700 active:scale-95 text-white text-xs font-bold shadow-xs transition-all cursor-pointer">
                                Clear
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Sleek Minimal Header -->
                <div class="bg-[#082C2A] text-white px-4 py-3 flex items-center justify-between border-b border-white/10 flex-shrink-0 relative">
                    <div class="flex items-center gap-2.5">
                        <div class="relative w-8 h-8 rounded-xl bg-gradient-to-tr from-[#082C2A] to-[#0E927F] text-[#34D399] flex items-center justify-center border border-white/15 flex-shrink-0 shadow-2xs">
                            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                ${this.botSvgPath}
                            </svg>
                            <span class="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
                                <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#34D399] border-2 border-[#082C2A]"></span>
                            </span>
                        </div>
                        
                        <div>
                            <div class="flex items-center gap-1.5">
                                <h3 class="font-bold text-[13px] text-white tracking-tight leading-none">HealiiX Assistant</h3>
                                <span class="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/10 text-[#86E2CB]">AI</span>
                            </div>
                            <p class="text-[10px] text-[#89AAA1] font-medium leading-none mt-1">Clinical Triage &bull; 24/7 Active</p>
                        </div>
                    </div>
                    
                    <div class="flex items-center gap-1">
                        <button type="button" id="ai-bot-clear-btn" title="Reset chat" class="p-1.5 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-all cursor-pointer" aria-label="Clear chat">
                            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                        <button type="button" id="ai-bot-close-btn" title="Minimize" class="p-1.5 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-all cursor-pointer" aria-label="Close chat">
                            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    </div>
                </div>

                <!-- Slim Discreet Emergency Notice -->
                <div class="bg-[#FFF8F8] border-b border-[#FEE2E2] px-4 py-1.5 flex items-center justify-between text-[11px] text-[#991B1B] flex-shrink-0">
                    <span class="flex items-center gap-1.5 font-medium">
                        <span class="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                        Emergency? Call <strong>999</strong> immediately
                    </span>
                    <a href="tel:999" class="font-bold text-red-700 hover:underline text-[10.5px]">Dial 999 &rarr;</a>
                </div>

                <!-- Messages Stream Area -->
                <div id="ai-bot-messages" class="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F9FBFA] text-xs sm:text-[13px] leading-relaxed scroll-smooth">
                    <!-- Clean, Minimal Welcome State (No heavy data walls or bulky cards) -->
                    <div id="ai-bot-welcome-card" class="py-6 px-2 flex flex-col items-center text-center space-y-3 select-none">
                        <div class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#082C2A] to-[#0E927F] text-[#34D399] flex items-center justify-center shadow-xs border border-white/40 mb-1">
                            <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                ${this.botSvgPath}
                            </svg>
                        </div>

                        <h4 class="font-extrabold text-[15px] text-[#082C2A] tracking-tight">How can I help you today?</h4>
                        <p class="text-xs text-[#527068] max-w-[270px] leading-relaxed">
                            Describe symptoms or ask clinical questions in <strong>English</strong> or <strong>বাংলা</strong>.
                        </p>

                        <!-- Minimal Prompt Chips -->
                        <div class="w-full pt-3 space-y-2" id="ai-bot-suggestions-chips">
                            <p class="text-[10px] uppercase font-bold tracking-wider text-[#82A299]">Suggested Inquiries</p>
                            <div class="flex flex-wrap justify-center gap-1.5">
                                <button type="button" class="ai-chip text-[11px] font-semibold bg-white hover:bg-[#EDF7F4] hover:text-[#0E927F] text-[#082C2A] px-3 py-1.5 rounded-full border border-[#D5E5DF] hover:border-[#0E927F] transition-all cursor-pointer shadow-2xs active:scale-95" data-text="I have severe migraine and headache, which doctor should I see?">
                                    Migraine &amp; Headache
                                </button>
                                <button type="button" class="ai-chip text-[11px] font-semibold bg-white hover:bg-[#EDF7F4] hover:text-[#0E927F] text-[#082C2A] px-3 py-1.5 rounded-full border border-[#D5E5DF] hover:border-[#0E927F] transition-all cursor-pointer shadow-2xs active:scale-95" data-text="I feel mild chest tightness and discomfort, what should I do?">
                                    Chest Discomfort
                                </button>
                                <button type="button" class="ai-chip text-[11px] font-semibold bg-white hover:bg-[#EDF7F4] hover:text-[#0E927F] text-[#082C2A] px-3 py-1.5 rounded-full border border-[#D5E5DF] hover:border-[#0E927F] transition-all cursor-pointer shadow-2xs active:scale-95" data-text="Looking for guidance on child fever and cold symptoms">
                                    Child Fever &amp; Cold
                                </button>
                                <button type="button" class="ai-chip text-[11px] font-semibold bg-white hover:bg-[#EDF7F4] hover:text-[#0E927F] text-[#082C2A] px-3 py-1.5 rounded-full border border-[#D5E5DF] hover:border-[#0E927F] transition-all cursor-pointer shadow-2xs active:scale-95" data-text="I have severe lower back pain and difficulty sitting">
                                    Back &amp; Joint Pain
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- History Messages Container -->
                    <div id="ai-bot-history-container" class="space-y-3.5"></div>

                    <!-- Sleek Typing Indicator -->
                    <div id="ai-bot-typing" class="hidden items-start gap-2.5 text-xs text-[#526a65] py-1 transition-all">
                        <div class="w-6 h-6 rounded-lg bg-[#082C2A] text-[#34D399] flex items-center justify-center text-xs flex-shrink-0 mt-0.5 shadow-2xs">
                            <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                ${this.botSvgPath}
                            </svg>
                        </div>
                        <div class="bg-white border border-[#DCE8E3] px-3 py-2 rounded-2xl rounded-tl-none shadow-2xs flex items-center gap-2">
                            <div class="flex items-center gap-1">
                                <span class="w-1.5 h-1.5 rounded-full bg-[#0E927F] ai-typing-dot-1"></span>
                                <span class="w-1.5 h-1.5 rounded-full bg-[#0E927F] ai-typing-dot-2"></span>
                                <span class="w-1.5 h-1.5 rounded-full bg-[#0E927F] ai-typing-dot-3"></span>
                            </div>
                            <span class="text-[11px] font-medium text-[#4D6C65]">Reviewing symptoms...</span>
                        </div>
                    </div>
                </div>

                <!-- Input Footer (Floating Pill Dock) -->
                <div class="p-3 bg-white border-t border-[#E5EFEA] flex-shrink-0">
                    <form id="ai-bot-form" class="flex items-center gap-2 bg-[#F1F6F3] border border-[#D5E3DD] focus-within:border-[#0E927F] focus-within:bg-white rounded-full px-3.5 py-1 transition-all shadow-2xs">
                        <input type="text" id="ai-bot-input" placeholder="Ask a health question (English / বাংলা)..." autocomplete="off" class="flex-1 bg-transparent border-0 focus:outline-none text-xs sm:text-[13px] text-[#082C2A] placeholder-[#8BA49C] py-2">
                        <button type="submit" id="ai-bot-send-btn" class="w-8 h-8 rounded-full bg-[#0E927F] hover:bg-[#087866] active:scale-95 text-white flex items-center justify-center shadow-xs transition-all cursor-pointer flex-shrink-0 disabled:opacity-40" aria-label="Send message">
                            <svg class="w-3.5 h-3.5 ml-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                <line x1="22" y1="2" x2="11" y2="13"></line>
                                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                            </svg>
                        </button>
                    </form>
                    <p class="text-[10px] text-[#869E96] text-center mt-1.5 font-normal">
                        Preliminary AI triage guidance &bull; Not a substitute for in-person diagnosis
                    </p>
                </div>
            </div>
        `;

        document.body.appendChild(root);
        this.renderHistory();
    }

    bindEvents() {
        const toggleBtn = document.getElementById('ai-bot-toggle-btn');
        const closeBtn = document.getElementById('ai-bot-close-btn');
        const clearBtn = document.getElementById('ai-bot-clear-btn');
        const form = document.getElementById('ai-bot-form');
        const input = document.getElementById('ai-bot-input');

        toggleBtn?.addEventListener('click', () => this.toggle());
        closeBtn?.addEventListener('click', () => this.close());
        clearBtn?.addEventListener('click', () => this.clearChat());

        // Confirmation Pop-up Events
        const confirmModal = document.getElementById('ai-bot-confirm-modal');
        const confirmCancel = document.getElementById('ai-bot-confirm-cancel');
        const confirmDelete = document.getElementById('ai-bot-confirm-delete');

        confirmCancel?.addEventListener('click', () => {
            confirmModal?.classList.add('hidden');
        });

        confirmDelete?.addEventListener('click', () => {
            this.history = [];
            this.saveHistory();
            this.renderHistory();
            confirmModal?.classList.add('hidden');
        });

        form?.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = (input?.value || '').trim();
            if (text && !this.isLoading) {
                this.sendMessage(text);
                input.value = '';
            }
        });

        this.bindChipEvents();

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen) {
                this.close();
            }
        });

        const labelPill = document.getElementById('ai-bot-label-pill');
        if (labelPill) {
            const handleScroll = () => {
                const scrollY = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
                if (scrollY > 20) {
                    labelPill.classList.add('pill-scrolled');
                } else {
                    labelPill.classList.remove('pill-scrolled');
                }
            };
            window.addEventListener('scroll', handleScroll, { passive: true });
            handleScroll();
        }
    }

    bindChipEvents() {
        document.querySelectorAll('.ai-chip').forEach(btn => {
            btn.onclick = () => {
                const text = btn.dataset.text;
                if (text && !this.isLoading) {
                    this.sendMessage(text);
                }
            };
        });
    }

    setupExternalTriggers() {
        document.querySelectorAll('[data-open-ai-bot], [data-open-assistant]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.open();
            });
        });
    }

    toggle() {
        if (this.isOpen) this.close();
        else this.open();
    }

    open() {
        this.isOpen = true;
        const panel = document.getElementById('ai-bot-panel');
        const launcher = document.getElementById('ai-bot-launcher');
        const iconOpen = document.getElementById('bot-icon-open');
        const iconClose = document.getElementById('bot-icon-close');
        const input = document.getElementById('ai-bot-input');

        panel?.classList.remove('bot-hidden');
        panel?.classList.add('bot-visible');
        launcher?.classList.add('opacity-0', 'pointer-events-none', 'scale-90');
        iconOpen?.classList.add('hidden');
        iconClose?.classList.remove('hidden');

        setTimeout(() => {
            input?.focus();
            this.scrollToBottom();
        }, 120);
    }

    close() {
        this.isOpen = false;
        const panel = document.getElementById('ai-bot-panel');
        const launcher = document.getElementById('ai-bot-launcher');
        const iconOpen = document.getElementById('bot-icon-open');
        const iconClose = document.getElementById('bot-icon-close');
        const confirmModal = document.getElementById('ai-bot-confirm-modal');

        confirmModal?.classList.add('hidden');
        panel?.classList.remove('bot-visible');
        panel?.classList.add('bot-hidden');
        launcher?.classList.remove('opacity-0', 'pointer-events-none', 'scale-90');
        iconOpen?.classList.remove('hidden');
        iconClose?.classList.add('hidden');
    }

    clearChat() {
        const confirmModal = document.getElementById('ai-bot-confirm-modal');
        confirmModal?.classList.remove('hidden');
    }

    renderHistory() {
        const container = document.getElementById('ai-bot-history-container');
        const welcomeCard = document.getElementById('ai-bot-welcome-card');
        if (!container) return;

        if (this.history.length > 0) {
            welcomeCard?.classList.add('hidden');
        } else {
            welcomeCard?.classList.remove('hidden');
            this.bindChipEvents();
        }

        const total = this.history.length;
        container.innerHTML = this.history.map((msg, idx) => {
            const isLatestBot = (msg.sender === 'bot' && idx === total - 1);
            if (msg.sender === 'user') {
                return `
                    <div class="flex justify-end">
                        <div class="max-w-[82%] bg-[#082C2A] text-white px-3.5 py-2.5 rounded-2xl rounded-tr-xs shadow-2xs text-xs sm:text-[13px] leading-relaxed break-words font-medium">
                            ${this.escapeHtml(msg.text)}
                        </div>
                    </div>
                `;
            } else {
                return `
                    <div class="flex items-start gap-2.5 ${isLatestBot ? 'ai-msg-enter' : ''}">
                        <div class="w-6 h-6 rounded-lg bg-[#082C2A] text-[#34D399] flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5 shadow-2xs">
                            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                ${this.botSvgPath}
                            </svg>
                        </div>
                        <div class="max-w-[88%] bg-white border border-[#DCE8E3] text-[#082C2A] p-3 sm:p-3.5 rounded-2xl rounded-tl-xs shadow-2xs text-xs sm:text-[13px] leading-relaxed break-words space-y-2.5">
                            <div class="bot-content leading-relaxed text-[#123B39]">${this.formatMarkdown(msg.text)}</div>
                            ${this.renderFilterCta(msg)}
                            ${this.renderDoctorCards(msg.doctors)}
                        </div>
                    </div>
                `;
            }
        }).join('');

        this.scrollToBottom();
    }

    renderFilterCta(msg) {
        if (!msg || !msg.filterUrl) return '';
        const label = msg.filterLabel || msg.filterLabelBn || 'Find Verified Specialists';
        return `
            <div class="pt-1.5">
                <a href="${getAppPath(msg.filterUrl)}" class="w-full py-2 px-3 rounded-xl bg-[#082C2A] hover:bg-[#0E927F] text-white flex items-center justify-between text-xs font-bold shadow-2xs transition-all group no-underline">
                    <span class="flex items-center gap-1.5 truncate">
                        <span class="text-xs">🩺</span>
                        <span class="truncate">${label}</span>
                    </span>
                    <span class="text-[#34D399] group-hover:text-white transition-colors flex items-center gap-1 text-[11px] font-bold flex-shrink-0">
                        <span>Directory</span>
                        <span>&rarr;</span>
                    </span>
                </a>
            </div>
        `;
    }

    renderDoctorCards(doctors = []) {
        if (!doctors || doctors.length === 0) return '';
        return `
            <div class="pt-2 border-t border-[#EAEFEA] space-y-1.5">
                <span class="text-[10px] uppercase tracking-wider font-extrabold text-[#0E927F] block">
                    Recommended Specialists:
                </span>
                <div class="space-y-1.5">
                    ${doctors.map(d => {
                        const initial = d.name ? d.name.charAt(0) : 'D';
                        const avatarHtml = d.avatar
                            ? `<img src="${d.avatar}" alt="${d.name}" class="w-7 h-7 rounded-full object-cover flex-shrink-0 border border-[#0E927F]/20">`
                            : `<div class="w-7 h-7 rounded-full bg-[#EDF7F4] text-[#0E927F] text-[11px] font-bold flex items-center justify-center flex-shrink-0">${initial}</div>`;

                        return `
                            <div class="bg-[#F8FAF9] border border-[#E1ECE7] rounded-xl p-2 flex items-center justify-between gap-2 hover:border-[#0E927F] transition-all">
                                <div class="flex items-center gap-2 overflow-hidden min-w-0">
                                    ${avatarHtml}
                                    <div class="truncate">
                                        <h5 class="font-bold text-xs text-[#082C2A] truncate leading-tight">${d.name}</h5>
                                        <p class="text-[10px] text-[#556E68] truncate">${d.specialty} &bull; ${d.fee}</p>
                                    </div>
                                </div>
                                <a href="${getAppPath(d.profileUrl || 'find-doctors.html')}" target="_blank" class="px-2.5 py-1 rounded-lg bg-[#0E927F] hover:bg-[#087866] text-white text-[10px] font-bold flex-shrink-0 transition-all flex items-center gap-0.5 whitespace-nowrap shadow-2xs">
                                    <span>Book</span>
                                    <span>&rarr;</span>
                                </a>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }

    async sendMessage(text) {
        if (!text || this.isLoading) return;

        // 1. Add user message
        this.history.push({ sender: 'user', text, timestamp: Date.now() });
        this.saveHistory();
        this.renderHistory();

        // 2. Set loading state
        this.setLoading(true);

        try {
            const res = await this.callBotApi(text);
            const reply = res.reply || 'Thank you for reaching out. Please feel free to ask any health questions.';
            const doctors = res.matchingDoctors || [];

            this.history.push({
                sender: 'bot',
                text: reply,
                suggestedSpecialty: res.suggestedSpecialty,
                filterUrl: res.filterUrl,
                filterLabel: res.filterLabel,
                filterLabelBn: res.filterLabelBn,
                doctors,
                timestamp: Date.now()
            });
            this.saveHistory();
            this.renderHistory();
        } catch (err) {
            console.error('[HealiiX Triage Bot Error]', err);
            this.history.push({
                sender: 'bot',
                text: 'Connection temporarily unavailable. Please visit our [Find Doctors](find-doctors.html) directory directly to schedule an appointment with verified specialists.',
                timestamp: Date.now()
            });
            this.saveHistory();
            this.renderHistory();
        } finally {
            this.setLoading(false);
        }
    }

    async callBotApi(message) {
        const payload = {
            message,
            history: this.history.slice(-6).map(h => ({ sender: h.sender, text: h.text }))
        };

        const microserviceUrl = CONFIG.ENDPOINTS.BOT.CHAT;
        const backendRouteUrl = CONFIG.ENDPOINTS.BOT.BACKEND_CHAT;

        // Try standalone AI-Bot microservice (port 8000) with fast 3.5s timeout
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 3500);

            const res = await fetch(microserviceUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal
            });
            clearTimeout(timeoutId);

            if (res.ok) {
                const data = await res.json();
                return data.data || data;
            }
        } catch (_) {
            // Instantly fall through to primary backend
        }

        // Primary / Fallback Backend Route (port 5000)
        const fallbackRes = await fetch(backendRouteUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!fallbackRes.ok) {
            throw new Error(`HTTP ${fallbackRes.status}`);
        }

        const fallbackData = await fallbackRes.json();
        return fallbackData.data || fallbackData;
    }

    setLoading(loading) {
        this.isLoading = loading;
        const typingEl = document.getElementById('ai-bot-typing');
        const sendBtn = document.getElementById('ai-bot-send-btn');
        if (loading) {
            typingEl?.classList.remove('hidden');
            typingEl?.classList.add('flex');
            sendBtn?.setAttribute('disabled', 'true');
        } else {
            typingEl?.classList.add('hidden');
            typingEl?.classList.remove('flex');
            sendBtn?.removeAttribute('disabled');
        }
        this.scrollToBottom();
    }

    scrollToBottom() {
        const messages = document.getElementById('ai-bot-messages');
        if (messages) {
            messages.scrollTop = messages.scrollHeight;
        }
    }

    escapeHtml(str = '') {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    formatMarkdown(text = '') {
        if (!text) return '';
        let html = this.escapeHtml(text);

        // Bold: **text**
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="text-[#082c2a] font-extrabold">$1</strong>');
        
        // Italic: *text*
        html = html.replace(/\*(.*?)\*/g, '<em class="text-[#405d56]">$1</em>');
        
        // Markdown Links: [text](url)
        html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, p1, p2) => {
            const url = p2.startsWith('http') ? p2 : getAppPath(p2);
            return `<a href="${url}" class="inline-flex items-center gap-1 text-[#0e927f] hover:text-[#087866] underline font-extrabold transition-colors">${p1} &rarr;</a>`;
        });
        
        // Bullet points (• or - or *)
        html = html.replace(/^[•\-\*]\s+(.*?)$/gm, '<li class="ml-4 list-disc text-[#284942] my-0.5">$1</li>');
        
        // Preserves all line breaks cleanly
        html = html.replace(/\n\n/g, '<br><br>').replace(/\n/g, '<br>');

        return html;
    }
}

// Auto-initialize when DOM is ready
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.healiixAiBot = new HealiixAiBotWidget();
        });
    } else {
        window.healiixAiBot = new HealiixAiBotWidget();
    }
}

export default HealiixAiBotWidget;
