/* ==========================================================================
   Deposit Settings: per boat/experience deposit rules and audit trail
   ========================================================================== */
(function () {
    'use strict';

    const { escapeHtml, showToast } = window.MolofyUI;
    const { BOATS, EXPERIENCES } = window.MolofyCatalog;

    const TARGETS = [
        ...BOATS.map((boat) => ({
            id: `boat-${boat.id}`,
            label: `${boat.boatName} (Boot)`,
            kind: 'boat',
            sampleTotal: EXPERIENCES[boat.experiences[0]].priceAdult
        })),
        ...Object.values(EXPERIENCES).map((experience) => ({
            id: `exp-${experience.id}`,
            label: experience.name,
            kind: 'experience',
            sampleTotal: experience.priceAdult
        }))
    ];

    const DEFAULT_SETTINGS = Object.fromEntries(TARGETS.map((target) => [
        target.id,
        { type: target.kind === 'boat' && target.id.includes('smeralda') ? 'fixed' : 'percentage',
          value: target.kind === 'boat' && target.id.includes('smeralda') ? 50 : (target.id.includes('island') ? 25 : (target.id.includes('yacht') && target.kind === 'experience' ? 60 : 30)) }
    ]));

    const money = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
    const stampFmt = new Intl.DateTimeFormat('de-DE', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const settings = structuredClone(DEFAULT_SETTINGS);
    const audit = {
        [`boat-${BOATS[0].id}`]: { admin: 'Testbenutzer', at: '2026-12-01T10:15:00' }
    };

    const form = document.getElementById('deposit-settings-form');
    const targetSelect = document.getElementById('deposit-target');
    const valueInput = document.getElementById('deposit-value');
    const valueSuffix = document.getElementById('deposit-value-suffix');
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
            '<option value="">Boot oder Erlebnis auswählen</option>',
            ...TARGETS.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.label)}</option>`)
        ].join('');
    }

    function loadTargetSettings() {
        const target = currentTarget();
        if (!target) {
            form.querySelector('input[name="deposit-type"][value="percentage"]').checked = true;
            valueInput.value = '';
            updateSuffix();
            renderPreview();
            renderAudit();
            return;
        }
        const saved = settings[target.id] || { type: 'percentage', value: 30 };
        form.querySelector(`input[name="deposit-type"][value="${saved.type}"]`).checked = true;
        valueInput.value = saved.value;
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
                <div class="deposit-preview-item"><span>Beispiel-Erwachsenenpreis</span><strong>${money.format(target.sampleTotal)}</strong></div>
                <div class="deposit-preview-item"><span>Berechnete Anzahlung</span><strong>—</strong></div>`;
            return;
        }
        const balance = Math.max(target.sampleTotal - deposit, 0);
        previewHost.innerHTML = `
            <div class="deposit-preview-item"><span>Beispiel-Erwachsenenpreis</span><strong>${money.format(target.sampleTotal)}</strong></div>
            <div class="deposit-preview-item"><span>Anzahlung / Restbetrag</span><strong>${money.format(deposit)} / ${money.format(balance)}</strong></div>`;
    }

    function renderAudit() {
        const target = currentTarget();
        if (!target) {
            auditHost.textContent = 'Alle Einstellungsänderungen werden mit Administrator und Zeitstempel protokolliert.';
            return;
        }
        const entry = audit[target.id];
        if (!entry) {
            auditHost.textContent = 'Für dieses Boot oder Erlebnis sind noch keine Änderungen erfasst. Speichervorgänge werden mit Administratorname und Zeitstempel protokolliert.';
            return;
        }
        auditHost.innerHTML = `Zuletzt aktualisiert von <strong>${escapeHtml(entry.admin)}</strong> am ${escapeHtml(stampFmt.format(new Date(entry.at)))}.`;
    }

    function validate() {
        if (!targetSelect.value) {
            showToast('Wählen Sie zuerst ein Boot oder Erlebnis.');
            targetSelect.focus();
            return false;
        }
        const value = Number(valueInput.value);
        const type = currentType();
        if (!Number.isFinite(value) || value <= 0) {
            showToast('Geben Sie einen gültigen Anzahlungswert ein.');
            valueInput.focus();
            return false;
        }
        if (type === 'percentage' && value > 100) {
            showToast('Prozentuale Anzahlung darf 100 % nicht überschreiten.');
            valueInput.focus();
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
                value: Number(valueInput.value)
            };
            audit[target.id] = {
                admin: document.querySelector('[data-user-name]')?.textContent?.trim() || 'Testbenutzer',
                at: new Date().toISOString()
            };
            renderAudit();
            showToast('Anzahlungseinstellungen nur für neue Buchungen gespeichert.');
        });
    }

    fillTargets();
    loadTargetSettings();
    bindEvents();
})();
