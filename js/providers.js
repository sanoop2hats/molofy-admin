/* ==========================================================================
   Operators / Providers: list overview, contact popup, boat details link
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;
    const { allProviders } = window.MolofyCatalog;

    let searchQuery = '';
    let pinVisible = {};

    const listHost = document.getElementById('provider-list');
    const modal = document.getElementById('provider-modal');
    const modalBody = document.getElementById('provider-modal-body');
    const modalFooter = document.getElementById('provider-modal-footer');
    const modalTitle = document.getElementById('provider-modal-title');
    const modalSubtitle = document.getElementById('provider-modal-subtitle');

    function boatDetailsHref(boatId) {
        return `boat-details.html?id=${encodeURIComponent(boatId)}`;
    }

    function providers() {
        return allProviders();
    }

    function fleetSummary(provider) {
        const boatCount = provider.boats.length;
        const experienceCount = provider.boats.reduce((sum, boat) => sum + boat.experiences.length, 0);
        const boatLabel = boatCount === 1 ? '1 Boot' : `${boatCount} Boote`;
        const experienceLabel = experienceCount === 1 ? '1 Erlebnis' : `${experienceCount} Erlebnisse`;
        return `${boatLabel} · ${experienceLabel}`;
    }

    function maskPin(pin, visible) {
        return visible ? pin : '••••••';
    }

    function openModal() {
        modal.hidden = false;
        document.body.classList.add('modal-open');
    }

    function closeModal() {
        modal.hidden = true;
        document.body.classList.remove('modal-open');
        modalFooter.innerHTML = '';
        modalBody.innerHTML = '';
    }

    async function copyText(value) {
        try {
            await navigator.clipboard.writeText(value);
            showToast('Privater Scan-Link kopiert.');
        } catch (error) {
            showToast('Link konnte nicht kopiert werden.');
        }
    }

    function openContactDetails(provider) {
        modalTitle.textContent = 'Kontaktdaten';
        modalSubtitle.textContent = provider.name;
        modalBody.innerHTML = `
            <dl class="provider-details-grid">
                ${[
                    ['Betreiber- / Anbietername', escapeHtml(provider.name)],
                    ['Kontaktdaten', escapeHtml(provider.contactName)],
                    ['E-Mail-Adresse', escapeHtml(provider.email)],
                    ['Telefonnummer', escapeHtml(provider.phone)],
                    ['Akzeptierte Zahlungsmethoden', escapeHtml(provider.paymentMethods.join(', '))],
                    ['Privater QR-Scan-Link', escapeHtml(provider.scanLink)],
                    ['Scan-PIN', `<span class="is-mono">${escapeHtml(provider.scanPin)}</span>`]
                ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}
            </dl>
            <div class="provider-meta-chips">
                ${provider.paymentMethods.map((method) => `<span class="provider-chip">${escapeHtml(method)}</span>`).join('')}
            </div>`;
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-light" data-modal-close>Schließen</button>
            <button type="button" class="btn btn-primary" data-action="copy-from-modal" data-provider="${escapeHtml(provider.id)}">Scan-Link kopieren</button>`;
        openModal();
    }

    function renderFleet(provider) {
        return `
            <ul class="provider-fleet">
                ${provider.boats.map((boat) => `
                    <li class="provider-boat">
                        <div class="provider-boat-head">
                            <span class="provider-boat-icon icon-box" aria-hidden="true">${icon('ship')}</span>
                            <div class="provider-boat-copy">
                                <strong>${escapeHtml(boat.boatName)}</strong>
                                <span>${escapeHtml(boat.boatType)} · ${escapeHtml(boat.boatSize)} · Bis zu ${boat.capacity} Gäste</span>
                            </div>
                            <a class="btn btn-light btn-icon" href="${boatDetailsHref(boat.id)}"
                                aria-label="${escapeHtml(boat.boatName)} Details anzeigen">
                                ${icon('eye')}
                            </a>
                        </div>
                    </li>`).join('')}
            </ul>`;
    }

    function filteredProviders() {
        const list = providers();
        if (!searchQuery) return list;
        return list.filter((provider) => {
            const boats = provider.boats.map((boat) => boat.boatName).join(' ');
            const experiences = provider.boats
                .flatMap((boat) => boat.experiences.map((experience) => experience.name))
                .join(' ');
            const haystack = [
                provider.name, provider.contactName, provider.email, provider.phone,
                boats, experiences
            ].join(' ').toLowerCase();
            return haystack.includes(searchQuery);
        });
    }

    function renderList() {
        const list = filteredProviders();
        if (!list.length) {
            listHost.innerHTML = '<p class="table-empty mb-0">Keine Betreiber entsprechen dieser Suche.</p>';
            return;
        }

        listHost.innerHTML = list.map((provider) => `
            <article class="provider-card" data-provider="${escapeHtml(provider.id)}">
                <div class="provider-card-head">
                    <span class="provider-avatar icon-box" aria-hidden="true">${icon('ship')}</span>
                    <div class="provider-card-copy">
                        <h3>${escapeHtml(provider.name)}</h3>
                        <p>${escapeHtml(fleetSummary(provider))}</p>
                    </div>
                </div>
                ${renderFleet(provider)}
                <div class="provider-scan">
                    <div class="provider-scan-item">
                        <span class="provider-cred-icon" aria-hidden="true">${icon('link')}</span>
                        <div class="provider-scan-copy">
                            <span class="provider-cred-label">Privater Scan-Link</span>
                            <button type="button" class="provider-scan-link" data-action="copy">${escapeHtml(provider.scanLink)}</button>
                        </div>
                    </div>
                    <div class="provider-scan-item">
                        <div class="provider-scan-copy">
                            <span class="provider-cred-label">Scan-PIN</span>
                            <span class="provider-scan-pin">
                                <span class="provider-cred-value is-mono">${maskPin(provider.scanPin, !!pinVisible[provider.id])}</span>
                                <button type="button" class="btn btn-light btn-icon" data-action="toggle-pin"
                                    aria-label="${pinVisible[provider.id] ? 'Scan-PIN ausblenden' : 'Scan-PIN anzeigen'}">
                                    ${icon(pinVisible[provider.id] ? 'eye-off' : 'eye')}
                                </button>
                            </span>
                        </div>
                    </div>
                    <button type="button" class="btn btn-light" data-action="view-contact">Kontaktdaten anzeigen</button>
                </div>
            </article>`).join('');
    }

    function bindEvents() {
        document.getElementById('provider-search').addEventListener('input', (event) => {
            searchQuery = event.target.value.trim().toLowerCase();
            renderList();
        });

        listHost.addEventListener('click', (event) => {
            const card = event.target.closest('[data-provider]');
            if (!card) return;
            const provider = providers().find((item) => item.id === card.dataset.provider);
            if (!provider) return;

            const actionBtn = event.target.closest('[data-action]');
            const action = actionBtn?.dataset.action;
            if (action === 'view-contact') openContactDetails(provider);
            else if (action === 'copy') copyText(provider.scanLink);
            else if (action === 'toggle-pin') {
                pinVisible[provider.id] = !pinVisible[provider.id];
                renderList();
            }
        });

        modal.addEventListener('click', (event) => {
            if (event.target.closest('[data-modal-close]')) {
                closeModal();
                return;
            }

            const actionBtn = event.target.closest('[data-action="copy-from-modal"]');
            if (!actionBtn) return;
            const provider = providers().find((item) => item.id === actionBtn.dataset.provider);
            if (provider) copyText(provider.scanLink);
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !modal.hidden) closeModal();
        });
    }

    renderList();
    bindEvents();
})();
