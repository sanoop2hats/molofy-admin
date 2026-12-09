/* ==========================================================================
   Cancellation Settings: free-cancellation window and audit trail
   ========================================================================== */
(function () {
    'use strict';

    const { escapeHtml, showToast } = window.MolofyUI;
    const STORAGE_KEY = 'molofy-cancellation-settings';

    const stampFmt = new Intl.DateTimeFormat('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const defaults = {
        freeHours: 24,
        audit: { admin: 'Test User', at: '2026-12-01T10:15:00' }
    };

    function loadState() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
            if (!saved || typeof saved !== 'object') return structuredClone(defaults);
            return {
                freeHours: Number(saved.freeHours) > 0 ? Number(saved.freeHours) : defaults.freeHours,
                audit: saved.audit || defaults.audit
            };
        } catch (error) {
            return structuredClone(defaults);
        }
    }

    const form = document.getElementById('cancellation-settings-form');
    const hoursInput = document.getElementById('free-cancellation-hours');
    const auditHost = document.getElementById('cancellation-audit');
    let state = loadState();

    function renderAudit() {
        if (!state.audit) {
            auditHost.textContent = 'All settings changes must be recorded with the administrator and timestamp.';
            return;
        }
        auditHost.innerHTML = `Last updated by <strong>${escapeHtml(state.audit.admin)}</strong> on ${escapeHtml(stampFmt.format(new Date(state.audit.at)))}.`;
    }

    function validate() {
        const hours = Number(hoursInput.value);
        if (!Number.isFinite(hours) || hours < 1 || !Number.isInteger(hours)) {
            showToast('Enter a whole number of hours (at least 1).');
            hoursInput.focus();
            return false;
        }
        if (hours > 720) {
            showToast('Free cancellation period cannot exceed 720 hours (30 days).');
            hoursInput.focus();
            return false;
        }
        return true;
    }

    hoursInput.value = state.freeHours;
    renderAudit();

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!validate()) return;
        state = {
            freeHours: Number(hoursInput.value),
            audit: {
                admin: document.querySelector('[data-user-name]')?.textContent?.trim() || 'Test User',
                at: new Date().toISOString()
            }
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        renderAudit();
        showToast('Cancellation settings saved for new bookings only.');
    });
})();
