/* ==========================================================================
   Layout controller: sidebar modes, language picker and navigation
   ========================================================================== */
(function () {
    'use strict';

    const root = document.documentElement;
    const Layout = window.MolofyLayout;
    const { showToast } = window.MolofyUI;

    const TABLET_MAX_WIDTH = 1140;
    const MOBILE_MAX_WIDTH = 992;
    const RESIZE_DEBOUNCE_MS = 200;
    const LANGUAGE_STORAGE_KEY = 'molofy-admin-language';

    let config = Layout.load();
    /* Tablet-only choice made with the hamburger; not persisted, like the reference. */
    let tabletSidenavSize = null;

    /* ---------- Layout state ---------- */
    function applyLayout() {
        Layout.apply(config);
        if (tabletSidenavSize && root.dataset.sidenavSize === 'condensed') {
            root.dataset.sidenavSize = tabletSidenavSize;
        }
        if (root.dataset.sidenavSize !== 'offcanvas') closeMobileMenu();
    }

    function updateLayout(patch) {
        config = { ...config, ...patch };
        sessionStorage.setItem(Layout.STORAGE_KEY, JSON.stringify(config));
        applyLayout();
    }

    /* ---------- Sidebar ---------- */
    function openMobileMenu() {
        root.classList.add('sidebar-enable');
    }

    function closeMobileMenu() {
        root.classList.remove('sidebar-enable');
    }

    function toggleSidenav() {
        const size = root.dataset.sidenavSize;
        if (size === 'offcanvas') {
            root.classList.contains('sidebar-enable') ? closeMobileMenu() : openMobileMenu();
            return;
        }

        const next = size === 'condensed' ? 'default' : 'condensed';
        if (window.innerWidth > TABLET_MAX_WIDTH) {
            updateLayout({ sidenavSize: next });
        } else {
            tabletSidenavSize = next;
            applyLayout();
        }
    }

    function toggleOnHover() {
        updateLayout({ sidenavSize: root.dataset.sidenavSize === 'on-hover-active' ? 'on-hover' : 'on-hover-active' });
    }

    function isPageLink(href) {
        return Boolean(href) && !href.startsWith('#') && !href.startsWith('javascript:');
    }

    function handleNavigation(link) {
        closeMobileMenu();
        const target = link.getAttribute('href') || '';
        if (isPageLink(target)) return;
        if (target === '#dashboard' || target === '#') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            showDemoNotice(link.textContent.trim());
        }
    }

    function showDemoNotice(label) {
        showToast(`“${label}” isn't part of this standalone dashboard.`);
    }

    /* ---------- Language ---------- */
    function setLanguage(button) {
        const flag = document.getElementById('selected-language-flag');
        flag.src = `assets/images/flags/${button.dataset.flag}.svg`;
        document.getElementById('selected-language-code').textContent = button.dataset.lang.toUpperCase();
        document.querySelectorAll('#language-menu [data-lang]').forEach((item) => {
            item.classList.toggle('is-active', item === button);
        });
        root.lang = button.dataset.lang;
        localStorage.setItem(LANGUAGE_STORAGE_KEY, button.dataset.lang);
    }

    function restoreLanguage() {
        const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY) || 'en';
        const button = document.querySelector(`#language-menu [data-lang="${saved}"]`);
        if (button) setLanguage(button);
    }

    /* ---------- Events ---------- */
    const ACTIONS = {
        'toggle-sidenav': toggleSidenav,
        'close-sidenav': closeMobileMenu,
        'toggle-on-hover': toggleOnHover,
        'logout': () => {
            if (window.MolofyAuth) window.MolofyAuth.logout();
            window.location.href = 'index.html';
        }
    };

    function bindEvents() {
        document.addEventListener('click', (event) => {
            const trigger = event.target.closest('[data-action]');
            if (trigger && ACTIONS[trigger.dataset.action]) {
                ACTIONS[trigger.dataset.action]();
                return;
            }

            const navLink = event.target.closest('.side-nav-link');
            if (navLink) {
                const href = navLink.getAttribute('href') || '';
                if (isPageLink(href)) {
                    closeMobileMenu();
                    return;
                }
                event.preventDefault();
                handleNavigation(navLink);
                return;
            }

            const languageItem = event.target.closest('#language-menu [data-lang]');
            if (languageItem) {
                setLanguage(languageItem);
                return;
            }

            const demoItem = event.target.closest('.nav-user a.dropdown-item');
            if (demoItem) {
                event.preventDefault();
                showDemoNotice(demoItem.textContent.trim());
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') closeMobileMenu();
        });

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                const width = window.innerWidth;
                if (width > TABLET_MAX_WIDTH || width <= MOBILE_MAX_WIDTH) tabletSidenavSize = null;
                applyLayout();
            }, RESIZE_DEBOUNCE_MS);
        });
    }

    applyLayout();
    bindEvents();
    restoreLanguage();
})();
