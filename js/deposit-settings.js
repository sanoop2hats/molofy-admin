/* ==========================================================================
   Deposit Settings: per boat/experience deposit rules and audit trail
   ========================================================================== */
(function () {
    'use strict';

    const { escapeHtml, showToast } = window.MolofyUI;

    const TARGETS = [
        { id: 'boat-maddalena', label: 'Maddalena Catamaran (boat)', kind: 'boat', sampleTotal: 150 },
        { id: 'boat-gallura', label: 'Gallura Sail (boat)', kind: 'boat', sampleTotal: 135 },
        { id: 'boat-smeralda', label: 'Smeralda Motor Yacht (boat)', kind: 'boat', sampleTotal: 240 },
        { id: 'exp-caribbean', label: 'Discover the Caribbean of Europe', kind: 'experience', sampleTotal: 150 },
        { id: 'exp-island-hopping', label: 'Maddalena Island Hopping', kind: 'experience', sampleTotal: 150 },
        { id: 'exp-sailing', label: 'Maddalena Sailing Day', kind: 'experience', sampleTotal: 135 },
        { id: 'exp-yacht', label: 'Private Motor Yacht', kind: 'experience', sampleTotal: 240 }
    ];

    const DEFAULT_SETTINGS = {
        'boat-maddalena': { type: 'percentage', value: 30, maxSeats: 40 },
        'boat-gallura': { type: 'percentage', value: 30, maxSeats: 12 },
        'boat-smeralda': { type: 'fixed', value: 50, maxSeats: 12 },
        'exp-caribbean': { type: 'percentage', value: 30, maxSeats: 40 },
        'exp-island-hopping': { type: 'percentage', value: 25, maxSeats: 40 },
        'exp-sailing': { type: 'percentage', value: 30, maxSeats: 12 },
        'exp-yacht': { type: 'fixed', value: 60, maxSeats: 12 }
    };

    const money = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
    const stampFmt = new Intl.DateTimeFormat('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const settings = structuredClone(DEFAULT_SETTINGS);
    const audit = {
        'boat-maddalena': { admin: 'Test User', at: '2026-12-01T10:15:00' }
    };

    const form = document.getElementById('deposit-settings-form');
    const targetSelect = document.getElementById('deposit-target');
    const valueInput = document.getElementById('deposit-value');
    const valueSuffix = document.getElementById('deposit-value-suffix');
    const maxSeatsInput = document.getElementById('deposit-max-seats');
    const previewHost = document.getElementById('deposit-preview');
    const auditHost = document.getElementById('deposit-audit');

    function currentTarget() {
        return TARGETS.find((item) => item.id === targetSelect.value) || null;
    }

    function currentType() {
        return form.querySelector('input[name="deposit-type"]:checked')?.value || 'percentage';
    }

    function fillTargets() {
        targetSelect.innerHTML = [
            '<option value="">Select boat or experience</option>',
            ...TARGETS.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.label)}</option>`)
        ].join('');
    }

    function loadTargetSettings() {
        const target = currentTarget();
        if (!target) {
            form.querySelector('input[name="deposit-type"][value="percentage"]').checked = true;
            valueInput.value = '';
            maxSeatsInput.value = '';
            updateSuffix();
            renderPreview();
            renderAudit();
            return;
        }
        const saved = settings[target.id] || { type: 'percentage', value: 30, maxSeats: 12 };
        form.querySelector(`input[name="deposit-type"][value="${saved.type}"]`).checked = true;
        valueInput.value = saved.value;
        maxSeatsInput.value = saved.maxSeats;
        updateSuffix();
        renderPreview();
        renderAudit();
    }

    function updateSuffix() {
        valueSuffix.textContent = currentType() === 'percentage' ? '%' : '€';
        valueInput.setAttribute('aria-describedby', 'deposit-value-suffix');
    }

    function calcDeposit(sampleTotal, type, value) {
        if (!Number.isFinite(value) || value < 0) return null;
        if (type === 'percentage') return Math.round(sampleTotal * (value / 100));
        return Math.round(value);
    }

    function renderPreview() {
        const target = currentTarget();
        if (!target) {
            previewHost.hidden = true;
            return;
        }
        const type = currentType();
        const value = Number(valueInput.value);
        const deposit = calcDeposit(target.sampleTotal, type, value);
        previewHost.hidden = false;
        if (deposit === null) {
            previewHost.innerHTML = `
                <div class="deposit-preview-item"><span>Sample adult fare</span><strong>${money.format(target.sampleTotal)}</strong></div>
                <div class="deposit-preview-item"><span>Calculated deposit</span><strong>—</strong></div>`;
            return;
        }
        const balance = Math.max(target.sampleTotal - deposit, 0);
        previewHost.innerHTML = `
            <div class="deposit-preview-item"><span>Sample adult fare</span><strong>${money.format(target.sampleTotal)}</strong></div>
            <div class="deposit-preview-item"><span>Deposit / remaining</span><strong>${money.format(deposit)} / ${money.format(balance)}</strong></div>`;
    }

    function renderAudit() {
        const target = currentTarget();
        if (!target) {
            auditHost.textContent = 'All settings changes must be recorded with the administrator and timestamp.';
            return;
        }
        const entry = audit[target.id];
        if (!entry) {
            auditHost.textContent = 'No changes recorded yet for this boat or experience. Saves are logged with administrator name and timestamp.';
            return;
        }
        auditHost.innerHTML = `Last updated by <strong>${escapeHtml(entry.admin)}</strong> on ${escapeHtml(stampFmt.format(new Date(entry.at)))}.`;
    }

    function validate() {
        if (!targetSelect.value) {
            showToast('Select a boat or experience first.');
            targetSelect.focus();
            return false;
        }
        const value = Number(valueInput.value);
        const maxSeats = Number(maxSeatsInput.value);
        const type = currentType();
        if (!Number.isFinite(value) || value <= 0) {
            showToast('Enter a valid deposit value.');
            valueInput.focus();
            return false;
        }
        if (type === 'percentage' && value > 100) {
            showToast('Percentage deposit cannot exceed 100%.');
            valueInput.focus();
            return false;
        }
        if (!Number.isFinite(maxSeats) || maxSeats < 1 || !Number.isInteger(maxSeats)) {
            showToast('Enter a whole-number seat limit of at least 1.');
            maxSeatsInput.focus();
            return false;
        }
        return true;
    }

    function bindEvents() {
        targetSelect.addEventListener('change', loadTargetSettings);

        form.querySelectorAll('input[name="deposit-type"]').forEach((input) => {
            input.addEventListener('change', () => {
                updateSuffix();
                renderPreview();
            });
        });

        valueInput.addEventListener('input', renderPreview);

        form.addEventListener('submit', (event) => {
            event.preventDefault();
            if (!validate()) return;
            const target = currentTarget();
            settings[target.id] = {
                type: currentType(),
                value: Number(valueInput.value),
                maxSeats: Number(maxSeatsInput.value)
            };
            audit[target.id] = {
                admin: document.querySelector('[data-user-name]')?.textContent?.trim() || 'Test User',
                at: new Date().toISOString()
            };
            renderAudit();
            showToast('Deposit settings saved for new bookings only.');
        });
    }

    fillTargets();
    loadTargetSettings();
    bindEvents();
})();
