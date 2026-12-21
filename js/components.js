/* ==========================================================================
   Shared UI components: icon sprite, dropdowns, toast
   ========================================================================== */
(function () {
    'use strict';

    /* Remix Icon paths (24x24), the same set the reference dashboard renders. */
    const ICON_PATHS = {
        'menu': 'M3 4h18v2H3zm0 7h18v2H3zm0 7h18v2H3z',
        'arrow-down': 'm12 13.171l4.95-4.95l1.414 1.415L12 16L5.636 9.636L7.05 8.222z',
        'chevron-left': 'M10.828 12l4.95 4.95l-1.414 1.415L8 12l6.364-6.364l1.414 1.414z',
        'chevron-right': 'm13.172 12l-4.95-4.95l1.414-1.414L16 12l-6.364 6.364l-1.414-1.414z',
        'user': 'M4 22a8 8 0 1 1 16 0h-2a6 6 0 0 0-12 0zm8-9c-3.315 0-6-2.685-6-6s2.685-6 6-6s6 2.685 6 6s-2.685 6-6 6m0-2c2.21 0 4-1.79 4-4s-1.79-4-4-4s-4 1.79-4 4s1.79 4 4 4',
        'logout': 'M4 18h2v2h12V4H6v2H4V3a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zm2-7h7v2H6v3l-5-4l5-4z',
        'dashboard': 'M14 21a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1zM4 13a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1zm5-2V5H5v6zM4 21a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1zm1-2h4v-2H5zm10 0h4v-6h-4zM13 4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1zm2 1v2h4V5z',
        'shield-keyhole': 'm12 1l8.217 1.826a1 1 0 0 1 .783.976v9.987a6 6 0 0 1-2.672 4.992L12 23l-6.328-4.219A6 6 0 0 1 3 13.79V3.802a1 1 0 0 1 .783-.976zm0 2.049L5 4.604v9.185a4 4 0 0 0 1.781 3.328L12 20.597l5.219-3.48A4 4 0 0 0 19 13.79V4.604zM12 7a2 2 0 0 1 1.001 3.732L13 15h-2v-4.268A2 2 0 0 1 12 7',
        'palette': 'M12 2c5.522 0 10 3.978 10 8.889a5.56 5.56 0 0 1-5.556 5.555h-1.966c-.922 0-1.667.745-1.667 1.667c0 .422.167.811.422 1.1c.267.3.434.689.434 1.122C13.667 21.256 12.9 22 12 22C6.478 22 2 17.522 2 12S6.478 2 12 2m-1.189 16.111a3.664 3.664 0 0 1 3.667-3.667h1.966A3.56 3.56 0 0 0 20 10.89C20 7.139 16.468 4 12 4a8 8 0 0 0-.676 15.972a3.65 3.65 0 0 1-.513-1.86M7.5 12a1.5 1.5 0 1 1 0-3a1.5 1.5 0 0 1 0 3m9 0a1.5 1.5 0 1 1 0-3a1.5 1.5 0 0 1 0 3M12 9a1.5 1.5 0 1 1 0-3a1.5 1.5 0 0 1 0 3',
        'download': 'M4 19h16v-7h2v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-8h2zm9-10h5l-6 6l-6-6h5V3h2z',
        'bank-card': 'M3 3h18a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1m17 8H4v8h16zm0-2V5H4v4zm-6 6h4v2h-4z',
        'wallet': 'M22 7h1v10h-1v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h18a1 1 0 0 1 1 1zm-2 10h-6a5 5 0 0 1 0-10h6V5H4v14h16zm1-2V9h-7a3 3 0 0 0 0 6zm-7-4h3v2h-3z',
        'arrow-go-back': 'M5.828 7l2.536 2.535L6.95 10.95L2 6l4.95-4.95l1.414 1.415L5.828 5H13a8 8 0 1 1 0 16H4v-2h9a6 6 0 0 0 0-12z',
        'ticket': 'M21 3a1 1 0 0 1 1 1v5.5a2.5 2.5 0 0 0 0 5V20a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-5.5a2.5 2.5 0 0 0 0-5V4a1 1 0 0 1 1-1zm-1 2H4v2.968l.15.021A4.5 4.5 0 0 1 6.5 12a4.5 4.5 0 0 1-2.35 3.99L4 16.032V19h16v-2.968l-.15-.021A4.5 4.5 0 0 1 17.5 12c1.38 0 2.598.626 3.35 1.601L20.999 13.5 21 13.532V5z',
        'money-euro': 'M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10s-4.477 10-10 10m0-2a8 8 0 1 0 0-16a8 8 0 0 0 0 16m-1.5-4H8v-2h3.5a.5.5 0 0 0 0-1H10a2.5 2.5 0 1 1 0-5h.5V6h2v2H16v2h-3.5a.5.5 0 0 0 0 1H14a2.5 2.5 0 1 1 0 5h-.5v2h-2z',
        'calendar-close': 'M17 3h4a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4V1h2v2h6V1h2zm-2 2H9v2H7V5H4v4h16V5h-3v2h-2zm6 6H4v8h16zm-4.414 1.535l1.415 1.414L15.414 16l1.587 1.586l-1.415 1.415L14 17.414l-1.586 1.587l-1.414-1.415L12.586 16l-1.586-1.586l1.414-1.414L14 14.586z',
        'file-list': 'M19 22H5a3 3 0 0 1-3-3V3a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v12h4v4a3 3 0 0 1-3 3m-1-5v2a1 1 0 1 0 2 0v-2zm-2 3V4H4v15a1 1 0 0 0 1 1zM6 7h8v2H6zm0 4h8v2H6zm0 4h5v2H6z',
        'search': 'M18.031 16.617l4.283 4.282l-1.415 1.415l-4.282-4.283A8.96 8.96 0 0 1 11 20c-4.968 0-9-4.032-9-9s4.032-9 9-9s9 4.032 9 9a8.96 8.96 0 0 1-1.969 5.617m-2.006-.742A6.98 6.98 0 0 0 18 11c0-3.867-3.133-7-7-7s-7 3.133-7 7s3.133 7 7 7a6.98 6.98 0 0 0 4.025-1.125z',
        'eye': 'M12 3c5.392 0 9.878 3.88 10.819 9c-.94 5.12-5.427 9-10.819 9s-9.878-3.88-10.819-9C2.122 6.88 6.608 3 12 3m0 16a9.005 9.005 0 0 0 8.777-7a9.005 9.005 0 0 0-17.554 0A9.005 9.005 0 0 0 12 19m0-2.5a4.5 4.5 0 1 1 0-9a4.5 4.5 0 0 1 0 9m0-2a2.5 2.5 0 1 0 0-5a2.5 2.5 0 0 0 0 5',
        'close': 'M12 10.586l4.95-4.95l1.414 1.414L13.414 12l4.95 4.95l-1.414 1.414L12 13.414l-4.95 4.95l-1.414-1.414L10.586 12l-4.95-4.95L7.05 5.636z',
        'trash': 'M7 4V2h10v2h5v2h-2v15a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6H2V4h5zM6 6v14h12V6H6zm3 3h2v8H9V9zm4 0h2v8h-2V9z',
        'check': 'm10 15.586l6.293-6.293l1.414 1.414L10 18.414l-4.707-4.707l1.414-1.414z',
        'pencil': 'M15.728 9.686l-1.414-1.414L5 17.586V19h1.414l9.314-9.314zm1.414-1.414l1.414-1.414l-1.414-1.414l-1.414 1.414l1.414 1.414zM7.242 21H3v-4.243L16.435 3.322a1 1 0 0 1 1.414 0l2.829 2.829a1 1 0 0 1 0 1.414L7.243 21z',
        'equalizer': 'M6.17 18a3.001 3.001 0 0 1 5.66 0H22v2H11.83a3.001 3.001 0 0 1-5.66 0H2v-2zm6-7a3.001 3.001 0 0 1 5.66 0H22v2h-4.17a3.001 3.001 0 0 1-5.66 0H2v-2zm-6-7a3.001 3.001 0 0 1 5.66 0H22v2H11.83a3.001 3.001 0 0 1-5.66 0H2V4z',
        'calendar': 'M17 3h4a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4V1h2v2h6V1h2zm-2 2H9v2H7V5H4v4h16V5h-3v2h-2zm6 6H4v8h16z',
        'mail': 'M3 3h18a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1m17 4.238l-7.928 7.1L4 7.216V19h16zM4.511 5l7.55 6.662L19.502 5z',
        'send-plane': 'M1.946 9.315c-.522-.174-.527-.455.01-.634l19.087-6.362c.529-.176.832.12.684.638l-5.454 19.086c-.15.529-.455.547-.679.045L12 14l6-8l-8 6z',
        'sticky-note': 'M21 15l-6 6H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1zm-2-1V4H6v14h8v-4a1 1 0 0 1 1-1z',
        'close-circle': 'M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10s-4.477 10-10 10m0-2a8 8 0 1 0 0-16a8 8 0 0 0 0 16m0-9.414l2.828-2.829l1.415 1.415L13.414 12l2.829 2.828l-1.415 1.415L12 13.414l-2.828 2.829l-1.415-1.415L10.586 12L7.757 9.172l1.415-1.415z',
        'qr-code': 'M16 17v-1h-3v-3h3v2h2v2h-1v2h-2v2h-2v-3h2v-1zm5 4h-4v-2h2v-2h2v4zM5 7V5h2v2zm-2 2V3h6v6zm8-6h4v2h-2v2h-2zm-2 2v4H9V5zm10 2V5h2v2zm-2 2V3h6v6zM5 19v-2h2v2zm-2 2v-6h6v6zm16-2h2v2h-2zm-2 2v2h-2v-4h4v2zM5 12h2v2H5zm3 0h2v2H8zm4 0h2v2h-2zm0-4h2v2h-2zm0-4h2v2h-2z',
        'history': 'M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12h2a8 8 0 1 0 1.385-4.5H8v2H2v-6h2V7a9.98 9.98 0 0 1 8-4m1 5v4.586l3.207 3.207l-1.414 1.414L11 13.414V7z',
        'info': 'M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10s-4.477 10-10 10m0-2a8 8 0 1 0 0-16a8 8 0 0 0 0 16m-1-5h2v2h-2zm0-8h2v6h-2z',
        'link': 'M18.364 15.536L16.95 14.121l1.414-1.414a5 5 0 1 0-7.071-7.071L9.879 7.05L8.464 5.636l1.414-1.414a7 7 0 0 1 9.9 9.9l-1.414 1.414zm-2.828 2.829l-1.414 1.414a7 7 0 0 1-9.9-9.9l1.414-1.414L7.05 9.88l-1.414 1.414a5 5 0 1 0 7.071 7.071l1.414-1.414l1.415 1.414zm-.708-10.607l1.414 1.415l-7.071 7.07l-1.414-1.414l7.071-7.07z',
        'lock': 'M19 10h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1h1V9a7 7 0 0 1 14 0zm-2 0V9A5 5 0 0 0 7 9v1zm-6 4v4h2v-4z',
        'refresh': 'M5.463 4.433A9.96 9.96 0 0 1 12 2c5.523 0 10 4.477 10 10c0 2.136-.67 4.116-1.81 5.74L17 12h3a8 8 0 0 0-6.29-7.81l-.69-1.757zm13.074 15.134A9.96 9.96 0 0 1 12 22C6.477 22 2 17.523 2 12c0-2.136.67-4.116 1.81-5.74L7 12H4a8 8 0 0 0 6.29 7.81l.69 1.757z',
        'file-copy': 'M7 6V3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3v3c0 .552-.45 1-1.007 1H3.007A1 1 0 0 1 2 21l.003-14c0-.552.45-1 1.007-1zM4.003 8L4 20h10V8zM9 6h8v10h2V4H9z',
        /* Same boat mark used on the public Molofy site (stroke icon). */
        'ship': [
            'M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1',
            'M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76',
            'M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6',
            'M12 10v4M12 2v3'
        ],
        'phone': 'M9.366 10.682a10.56 10.56 0 0 0 3.952 3.952l.884-1.238a1 1 0 0 1 1.294-.296l2.865 1.433a1 1 0 0 1 .547.89v3.072a1 1 0 0 1-.912.995A16 16 0 0 1 2.5 5.912a1 1 0 0 1 .995-.912h3.072a1 1 0 0 1 .89.547l1.433 2.865a1 1 0 0 1-.295 1.295z',
        'eye-off': 'M17.882 19.297A10.95 10.95 0 0 1 12 21c-5.392 0-9.878-3.88-10.819-9a10.98 10.98 0 0 1 3.34-6.066L1.392 2.808l1.415-1.415l19.799 19.8l-1.415 1.414zM5.935 7.35A8.97 8.97 0 0 0 3.223 12a9.005 9.005 0 0 0 13.201 5.9l-2.028-2.028A4.5 4.5 0 0 1 8.12 9.604zm8.979 2.121L7.572 16.803l-.002.002l-.002.001zm2.618 2.618a4.5 4.5 0 0 0-5.735-5.735L9.55 9.6A2.5 2.5 0 0 1 14.5 12a2.48 2.48 0 0 1-.23 1.05zm3.5-3.5l1.415-1.414A10.95 10.95 0 0 1 22.819 12c-.94 5.12-5.427 9-10.819 9a10.95 10.95 0 0 1-2.087-.2l1.6-1.6A9.005 9.005 0 0 0 20.777 12a8.97 8.97 0 0 0-2.266-4.41z',
        'percent': 'M17.5 21a3.5 3.5 0 1 1 0-7a3.5 3.5 0 0 1 0 7m0-2a1.5 1.5 0 1 0 0-3a1.5 1.5 0 0 0 0 3m-11-8a3.5 3.5 0 1 1 0-7a3.5 3.5 0 0 1 0 7m0-2a1.5 1.5 0 1 0 0-3a1.5 1.5 0 0 0 0 3m12.071 11.485l-12-12l1.414-1.414l12 12z',
        'settings': 'M12 1l9.5 5.5v11L12 23l-9.5-5.5v-11L12 1zm0 2.311L4.5 7.653v8.694l7.5 4.342l7.5-4.342V7.653L12 3.311zM12 16a4 4 0 1 1 0-8a4 4 0 0 1 0 8zm0-2a2 2 0 1 0 0-4a2 2 0 0 0 0 4z',
    };

    const STROKE_ICONS = new Set(['ship']);
    const VIEWPORT_MARGIN = 8;

    function injectIconSprite() {
        const symbols = Object.entries(ICON_PATHS)
            .map(([name, def]) => {
                if (Array.isArray(def)) {
                    const paths = def.map((path) => `<path d="${path}"/>`).join('');
                    return `<symbol id="ri-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</symbol>`;
                }
                return `<symbol id="ri-${name}" viewBox="0 0 24 24"><path d="${def}"/></symbol>`;
            })
            .join('');
        document.body.insertAdjacentHTML(
            'afterbegin',
            `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">${symbols}</svg>`
        );
    }

    function icon(name, className = '') {
        const strokeClass = STROKE_ICONS.has(name) ? ' is-stroke' : '';
        return `<svg class="icon${strokeClass} ${className}" aria-hidden="true"><use href="#ri-${name}"></use></svg>`;
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /* ---------- Dropdowns ---------- */
    const Dropdown = {
        init() {
            document.addEventListener('click', (event) => {
                const toggle = event.target.closest('[data-toggle="dropdown"]');
                if (toggle) {
                    event.preventDefault();
                    this.toggle(toggle);
                    return;
                }

                const openMenu = document.querySelector('.dropdown-menu.show');
                if (!openMenu) return;

                const clickedItem = event.target.closest('.dropdown-item');
                if (!openMenu.parentElement.contains(event.target) || (clickedItem && openMenu.contains(clickedItem))) {
                    this.closeAll();
                }
            });

            document.addEventListener('keydown', (event) => this.handleKeydown(event));
            window.addEventListener('resize', () => this.closeAll());
        },

        menuFor(toggle) {
            return toggle.parentElement.querySelector(':scope > .dropdown-menu');
        },

        toggle(toggle) {
            const menu = this.menuFor(toggle);
            const wasOpen = menu.classList.contains('show');
            this.closeAll();
            if (!wasOpen) this.open(toggle, menu);
        },

        open(toggle, menu) {
            menu.classList.add('show');
            toggle.setAttribute('aria-expanded', 'true');
            this.keepInViewport(menu);
        },

        closeAll() {
            document.querySelectorAll('.dropdown-menu.show').forEach((menu) => {
                menu.classList.remove('show');
                menu.style.translate = '';
                const toggle = menu.parentElement.querySelector(':scope > [data-toggle="dropdown"]');
                if (toggle) toggle.setAttribute('aria-expanded', 'false');
            });
        },

        keepInViewport(menu) {
            menu.style.translate = '';
            const rect = menu.getBoundingClientRect();
            let shift = 0;
            if (rect.right > window.innerWidth - VIEWPORT_MARGIN) {
                shift = window.innerWidth - VIEWPORT_MARGIN - rect.right;
            }
            if (rect.left + shift < VIEWPORT_MARGIN) {
                shift = VIEWPORT_MARGIN - rect.left;
            }
            if (shift) menu.style.translate = `${Math.round(shift)}px 0`;
        },

        handleKeydown(event) {
            const menu = document.querySelector('.dropdown-menu.show');
            if (!menu) return;

            if (event.key === 'Escape') {
                const toggle = menu.parentElement.querySelector(':scope > [data-toggle="dropdown"]');
                this.closeAll();
                if (toggle) toggle.focus();
                return;
            }

            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            const items = [...menu.querySelectorAll('.dropdown-item')];
            if (!items.length) return;
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            const current = items.indexOf(document.activeElement);
            const next = current === -1 ? (step === 1 ? 0 : items.length - 1) : (current + step + items.length) % items.length;
            items[next].focus();
        }
    };

    /* ---------- Toast ---------- */
    let toastTimer;
    function showToast(message, tone = '') {
        let toast = document.querySelector('.toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.className = 'toast';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            document.body.appendChild(toast);
        }
        toast.classList.toggle('toast-danger', tone === 'danger');
        toast.textContent = message;
        requestAnimationFrame(() => toast.classList.add('show'));
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
    }

    injectIconSprite();
    Dropdown.init();

    window.MolofyUI = { icon, escapeHtml, Dropdown, showToast };
})();
