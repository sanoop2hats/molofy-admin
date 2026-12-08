/* ==========================================================================
   Operators / Providers: card list, details modal, copy link, renew credentials
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;

    const PROVIDERS = [
        {
            id: 'maddalena-sea-tours',
            name: 'Maddalena Sea Tours',
            contactName: 'Giulia Serra',
            email: 'ops@maddalenaseatours.it',
            phone: '+39 0789 123456',
            boatName: 'Maddalena Catamaran',
            boatSize: 'Large boat',
            capacity: 300,
            maxOnlineSeats: 40,
            paymentMethods: ['Cash', 'Card terminal', 'Bank transfer'],
            scanLink: 'https://scan.molofy.com/o/mst-7f3a9c',
            scanPin: '482913'
        },
        {
            id: 'gallura-sailing',
            name: 'Gallura Sailing',
            contactName: 'Marco Piras',
            email: 'crew@gallurasailing.it',
            phone: '+39 0789 654321',
            boatName: 'Gallura Sail',
            boatSize: 'Small boat',
            capacity: 12,
            maxOnlineSeats: 12,
            paymentMethods: ['Cash', 'Card terminal'],
            scanLink: 'https://scan.molofy.com/o/gs-21bd84',
            scanPin: '719045'
        },
        {
            id: 'smeralda-yachts',
            name: 'Smeralda Yachts',
            contactName: 'Elena Contini',
            email: 'desk@smeraldayachts.it',
            phone: '+39 0789 998877',
            boatName: 'Smeralda Motor Yacht',
            boatSize: 'Small boat',
            capacity: 12,
            maxOnlineSeats: 12,
            paymentMethods: ['Cash', 'Card terminal', 'Invoice'],
            scanLink: 'https://scan.molofy.com/o/sy-90e1c2',
            scanPin: '306278'
        }
    ];

    let selectedId = null;
    let modalMode = null;
    let pinVisible = {};

    const listHost = document.getElementById('provider-list');
    const modal = document.getElementById('provider-modal');
    const modalBody = document.getElementById('provider-modal-body');
    const modalFooter = document.getElementById('provider-modal-footer');
    const modalTitle = document.getElementById('provider-modal-title');
    const modalSubtitle = document.getElementById('provider-modal-subtitle');

    function findProvider(id) {
        return PROVIDERS.find((item) => item.id === id);
    }

    function openModal() {
        modal.hidden = false;
        document.body.classList.add('modal-open');
    }

    function closeModal() {
        modal.hidden = true;
        document.body.classList.remove('modal-open');
        selectedId = null;
        modalMode = null;
        modalFooter.innerHTML = '';
    }

    function maskPin(pin, visible) {
        return visible ? pin : '••••••';
    }

    function randomToken(length) {
        const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
        let out = '';
        for (let i = 0; i < length; i += 1) {
            out += alphabet[Math.floor(Math.random() * alphabet.length)];
        }
        return out;
    }

    function renewCredentials(provider) {
        const slug = provider.id.split('-').map((part) => part[0]).join('');
        provider.scanLink = `https://scan.molofy.com/o/${slug}-${randomToken(6)}`;
        provider.scanPin = String(Math.floor(100000 + Math.random() * 900000));
        pinVisible[provider.id] = false;
    }

    async function copyText(value) {
        try {
            await navigator.clipboard.writeText(value);
            showToast('Private scan link copied.');
        } catch (error) {
            showToast('Could not copy link. Copy it manually from details.');
        }
    }

    function renderList() {
        listHost.innerHTML = PROVIDERS.map((provider) => `
            <article class="provider-card" data-provider="${escapeHtml(provider.id)}">
                <div class="provider-card-head">
                    <span class="provider-avatar" aria-hidden="true">${icon('ship')}</span>
                    <div class="provider-card-copy">
                        <h3>${escapeHtml(provider.name)}</h3>
                        <p>${escapeHtml(provider.boatSize)} · Up to ${provider.capacity} guests</p>
                    </div>
                    <button type="button" class="btn btn-light btn-icon" data-action="view" aria-label="View operator details">
                        ${icon('eye')}
                    </button>
                </div>
                <ul class="provider-cred-list">
                    <li class="provider-cred">
                        <span class="provider-cred-icon">${icon('link')}</span>
                        <div class="provider-cred-body">
                            <span class="provider-cred-label">Private scan link</span>
                            <span class="provider-cred-value">${escapeHtml(provider.scanLink)}</span>
                        </div>
                        <button type="button" class="btn btn-light btn-icon" data-action="copy" aria-label="Copy private scan link">
                            ${icon('file-copy')}
                        </button>
                    </li>
                    <li class="provider-cred">
                        <span class="provider-cred-icon">${icon('lock')}</span>
                        <div class="provider-cred-body">
                            <span class="provider-cred-label">Scan PIN</span>
                            <span class="provider-cred-value is-mono">${maskPin(provider.scanPin, !!pinVisible[provider.id])}</span>
                        </div>
                        <button type="button" class="btn btn-light btn-icon" data-action="toggle-pin"
                            aria-label="${pinVisible[provider.id] ? 'Hide scan PIN' : 'Show scan PIN'}">
                            ${icon(pinVisible[provider.id] ? 'eye-off' : 'eye')}
                        </button>
                    </li>
                </ul>
                <button type="button" class="btn btn-light btn-renew" data-action="renew">
                    ${icon('refresh')}
                    <span>Renew scan link and PIN</span>
                </button>
            </article>`).join('');
    }

    function openDetails(provider) {
        selectedId = provider.id;
        modalMode = 'details';
        modalTitle.textContent = 'Operator details';
        modalSubtitle.textContent = provider.name;
        modalBody.innerHTML = `
            <dl class="provider-details-grid">
                ${[
                    ['Operator / Provider name', escapeHtml(provider.name)],
                    ['Contact details', escapeHtml(provider.contactName)],
                    ['Email address', escapeHtml(provider.email)],
                    ['Contact number', escapeHtml(provider.phone)],
                    ['Associated boat', escapeHtml(provider.boatName)],
                    ['Boat size / capacity', `${escapeHtml(provider.boatSize)} · Up to ${provider.capacity} guests`],
                    ['Accepted payment methods', escapeHtml(provider.paymentMethods.join(', '))],
                    ['Private QR scan link', escapeHtml(provider.scanLink)],
                    ['Scan PIN', `<span class="is-mono">${escapeHtml(provider.scanPin)}</span>`]
                ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}
            </dl>
            <div class="provider-meta-chips" aria-hidden="true">
                ${provider.paymentMethods.map((method) => `<span class="provider-chip">${escapeHtml(method)}</span>`).join('')}
            </div>
            <section class="provider-seat-limit" aria-labelledby="provider-seat-limit-title">
                <h5 class="section-title" id="provider-seat-limit-title">Online seat limit</h5>
                <form id="provider-seat-limit-form" autocomplete="off">
                    <div class="form-field">
                        <label class="form-label" for="provider-max-seats">Maximum seats bookable online per boat</label>
                        <input type="number" class="form-control" id="provider-max-seats" name="maxOnlineSeats"
                            min="1" max="${provider.capacity}" step="1" value="${provider.maxOnlineSeats}"
                            placeholder="Enter seat limit" required>
                    </div>
                    <button type="submit" class="btn btn-primary">Save seat limit</button>
                </form>
            </section>`;
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-light" data-modal-close>Close</button>
            <button type="button" class="btn btn-primary" data-action="copy-from-modal">Copy scan link</button>`;
        openModal();

        const seatForm = document.getElementById('provider-seat-limit-form');
        seatForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const value = Number(seatForm.elements.maxOnlineSeats.value);
            if (!Number.isFinite(value) || value < 1 || !Number.isInteger(value)) {
                showToast('Enter a whole-number seat limit of at least 1.');
                seatForm.elements.maxOnlineSeats.focus();
                return;
            }
            if (value > provider.capacity) {
                showToast(`Seat limit cannot exceed boat capacity (${provider.capacity}).`);
                seatForm.elements.maxOnlineSeats.focus();
                return;
            }
            provider.maxOnlineSeats = value;
            showToast(`Online seat limit saved for ${provider.boatName}.`);
        });
    }

    function openRenew(provider) {
        selectedId = provider.id;
        modalMode = 'renew';
        modalTitle.textContent = 'Renew scan credentials';
        modalSubtitle.textContent = provider.name;
        modalBody.innerHTML = `
            <div class="alert alert-warning">${icon('info')}
                <div>Renewing will invalidate the current private scan link and PIN. Crew using the old credentials will need the new ones before the next boarding.</div>
            </div>
            <dl class="provider-details-grid">
                <div><dt>Current scan link</dt><dd>${escapeHtml(provider.scanLink)}</dd></div>
                <div><dt>Current PIN</dt><dd><span class="is-mono">${maskPin(provider.scanPin, false)}</span></dd></div>
            </dl>`;
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-light" data-modal-close>Cancel</button>
            <button type="button" class="btn btn-primary" data-action="confirm-renew">
                ${icon('refresh')}<span>Renew link and PIN</span>
            </button>`;
        openModal();
    }

    function bindEvents() {
        listHost.addEventListener('click', (event) => {
            const card = event.target.closest('[data-provider]');
            if (!card) return;
            const provider = findProvider(card.dataset.provider);
            if (!provider) return;

            const action = event.target.closest('[data-action]')?.dataset.action;
            if (action === 'view') openDetails(provider);
            else if (action === 'copy') copyText(provider.scanLink);
            else if (action === 'toggle-pin') {
                pinVisible[provider.id] = !pinVisible[provider.id];
                renderList();
            } else if (action === 'renew') openRenew(provider);
        });

        modal.addEventListener('click', (event) => {
            if (event.target.closest('[data-modal-close]')) {
                closeModal();
                return;
            }
            const action = event.target.closest('[data-action]')?.dataset.action;
            if (!action || !selectedId) return;
            const provider = findProvider(selectedId);
            if (!provider) return;

            if (action === 'copy-from-modal') copyText(provider.scanLink);
            if (action === 'confirm-renew') {
                renewCredentials(provider);
                renderList();
                closeModal();
                showToast(`Scan credentials renewed for ${provider.name}.`);
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !modal.hidden) closeModal();
        });
    }

    renderList();
    bindEvents();
})();
