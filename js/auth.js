/* ==========================================================================
   Demo auth: session gate, login, and forgot-password handlers
   ========================================================================== */
(function () {
    'use strict';

    var SESSION_KEY = 'molofy-admin-auth';
    var DEMO_EMAIL = 'molofy@test.com';
    var DEMO_PASSWORD = 'password';
    var GUEST_PAGES = {
        'index.html': true,
        'login.html': true,
        'forgot-password.html': true
    };
    var HOME_PAGE = 'dashboard.html';
    var LOGIN_PAGE = 'index.html';

    function currentPage() {
        var path = window.location.pathname;
        var file = path.substring(path.lastIndexOf('/') + 1);
        return (file || 'index.html').toLowerCase();
    }

    function readSession() {
        try {
            var raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function isAuthenticated() {
        var session = readSession();
        return Boolean(session && session.email);
    }

    function login(email, password, remember) {
        var normalized = String(email || '').trim().toLowerCase();
        if (normalized !== DEMO_EMAIL || password !== DEMO_PASSWORD) {
            return { ok: false, message: 'Diese Anmeldedaten stimmen nicht mit unseren Daten überein.' };
        }

        var payload = JSON.stringify({
            email: DEMO_EMAIL,
            loggedInAt: new Date().toISOString()
        });

        sessionStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(SESSION_KEY);
        (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, payload);
        return { ok: true };
    }

    function logout() {
        sessionStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(SESSION_KEY);
    }

    function guard() {
        var page = currentPage();
        var guest = Boolean(GUEST_PAGES[page]);
        var signedIn = isAuthenticated();

        if (guest && signedIn) {
            window.location.replace(HOME_PAGE);
            return;
        }
        if (!guest && !signedIn) {
            window.location.replace(LOGIN_PAGE);
        }
    }

    function showAlert(el, type, message) {
        if (!el) return;
        el.className = 'auth-alert auth-alert-' + type + ' is-visible';
        el.textContent = message;
        el.hidden = false;
    }

    function clearAlert(el) {
        if (!el) return;
        el.className = 'auth-alert';
        el.textContent = '';
        el.hidden = true;
    }

    function clearFieldErrors(form) {
        form.querySelectorAll('.form-control.is-invalid').forEach(function (input) {
            input.classList.remove('is-invalid');
        });
        form.querySelectorAll('.invalid-feedback').forEach(function (feedback) {
            feedback.textContent = '';
        });
    }

    function setFieldError(input, message) {
        if (!input) return;
        input.classList.add('is-invalid');
        var feedback = input.parentElement && input.parentElement.querySelector('.invalid-feedback');
        if (feedback) feedback.textContent = message;
    }

    function bindLoginForm() {
        var form = document.getElementById('login-form');
        if (!form) return;

        var alertEl = document.getElementById('auth-alert');
        var emailInput = form.querySelector('#email');
        var passwordInput = form.querySelector('#password');
        var rememberInput = form.querySelector('#remember');

        form.addEventListener('submit', function (event) {
            event.preventDefault();
            clearAlert(alertEl);
            clearFieldErrors(form);

            var email = emailInput.value.trim();
            var password = passwordInput.value;
            var valid = true;

            if (!email) {
                setFieldError(emailInput, 'E-Mail-Adresse ist erforderlich.');
                valid = false;
            }
            if (!password) {
                setFieldError(passwordInput, 'Passwort ist erforderlich.');
                valid = false;
            }
            if (!valid) return;

            var result = login(email, password, Boolean(rememberInput && rememberInput.checked));
            if (!result.ok) {
                showAlert(alertEl, 'danger', result.message);
                passwordInput.value = '';
                passwordInput.focus();
                return;
            }

            window.location.href = HOME_PAGE;
        });
    }

    function bindForgotForm() {
        var form = document.getElementById('forgot-form');
        if (!form) return;

        var alertEl = document.getElementById('auth-alert');
        var emailInput = form.querySelector('#email');

        form.addEventListener('submit', function (event) {
            event.preventDefault();
            clearAlert(alertEl);
            clearFieldErrors(form);

            var email = emailInput.value.trim();
            if (!email) {
                setFieldError(emailInput, 'E-Mail-Adresse ist erforderlich.');
                return;
            }

            showAlert(
                alertEl,
                'success',
                'Wir haben Ihnen den Link zum Zurücksetzen des Passworts per E-Mail gesendet.'
            );
            form.reset();
        });
    }

    window.MolofyAuth = {
        DEMO_EMAIL: DEMO_EMAIL,
        DEMO_PASSWORD: DEMO_PASSWORD,
        isAuthenticated: isAuthenticated,
        login: login,
        logout: logout,
        guard: guard
    };

    guard();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            bindLoginForm();
            bindForgotForm();
        });
    } else {
        bindLoginForm();
        bindForgotForm();
    }
})();
