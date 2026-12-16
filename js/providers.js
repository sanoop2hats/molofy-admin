/* ==========================================================================
   Operators / Providers: card list, details modal, copy link, renew credentials
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;
    const { OPERATORS, boatsForOperator, experiencesForBoat, saveExperienceSettings } = window.MolofyCatalog;

    const PROVIDER_EXTRAS = {
        'maddalena-sea-tours': {
            contactName: 'Giulia Serra',
            email: 'ops@maddalenaseatours.it',
            phone: '+39 0789 123456',
            paymentMethods: ['Bar', 'Kartenterminal', 'Überweisung'],
            scanLink: 'https://scan.molofy.com/o/mst-7f3a9c',
            scanPin: '482913'
        },
        'gallura-sailing': {
            contactName: 'Marco Piras',
            email: 'crew@gallurasailing.it',
            phone: '+39 0789 654321',
            paymentMethods: ['Bar', 'Kartenterminal'],
            scanLink: 'https://scan.molofy.com/o/gs-21bd84',
            scanPin: '719045'
        },
        'smeralda-yachts': {
            contactName: 'Elena Contini',
            email: 'desk@smeraldayachts.it',
            phone: '+39 0789 998877',
            paymentMethods: ['Bar', 'Kartenterminal', 'Rechnung'],
            scanLink: 'https://scan.molofy.com/o/sy-90e1c2',
            scanPin: '306278'
        }
    };

    const PROVIDERS = Object.values(OPERATORS).map((operator) => {
        const boats = boatsForOperator(operator.id).map((boat) => ({
            ...boat,
            experiences: experiencesForBoat(boat.id)
        }));
        return {
            id: operator.id,
            name: operator.name,
            boats,
            ...PROVIDER_EXTRAS[operator.id]
        };
    });

    const PRICE_DRAFTS = {
        caribbean: {
            year: 2027,
            published: false,
            copiedFrom: 2026,
            closed: 'Januar–Juni, November und Dezember sind nicht buchbar.',
            seasons: [
                { id: 'low', name: 'Nebensaison', tone: 'low', months: 'Oktober', adult: 110, child: 90 },
                { id: 'main', name: 'Hauptsaison', tone: 'main', months: 'Juli, September', adult: 130, child: 110 },
                { id: 'peak', name: 'Hochsaison', tone: 'peak', months: 'August', adult: 150, child: 130 }
            ]
        },
        sailing: {
            year: 2027,
            published: false,
            copiedFrom: 2026,
            closed: 'Januar–Juni, November und Dezember sind nicht buchbar.',
            seasons: [
                { id: 'low', name: 'Nebensaison', tone: 'low', months: 'Oktober', adult: 95, child: 70 },
                { id: 'main', name: 'Hauptsaison', tone: 'main', months: 'Juli, September', adult: 115, child: 80 },
                { id: 'peak', name: 'Hochsaison', tone: 'peak', months: 'August', adult: 135, child: 95 }
            ]
        },
        yacht: {
            year: 2027,
            published: false,
            copiedFrom: 2026,
            closed: 'Januar–Juni, November und Dezember sind nicht buchbar.',
            seasons: [
                { id: 'low', name: 'Nebensaison', tone: 'low', months: 'Oktober', adult: 180, child: 120 },
                { id: 'main', name: 'Hauptsaison', tone: 'main', months: 'Juli, September', adult: 210, child: 140 },
                { id: 'peak', name: 'Hochsaison', tone: 'peak', months: 'August', adult: 240, child: 160 }
            ]
        }
    };

    const money = new Intl.NumberFormat('de-DE', {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 0
    });

    let selectedId = null;
    let searchQuery = '';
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

    function findExperience(provider, experienceId) {
        for (const boat of provider.boats) {
            const experience = boat.experiences.find((item) => item.id === experienceId);
            if (experience) return { boat, experience };
        }
        return null;
    }

    function fleetSummary(provider) {
        const boatCount = provider.boats.length;
        const experienceCount = provider.boats.reduce((sum, boat) => sum + boat.experiences.length, 0);
        const boatLabel = boatCount === 1 ? '1 Boot' : `${boatCount} Boote`;
        const experienceLabel = experienceCount === 1 ? '1 Erlebnis' : `${experienceCount} Erlebnisse`;
        return `${boatLabel} · ${experienceLabel}`;
    }

    function seatLimitFor(experience, boatCapacity) {
        const value = experience.onlineLimit;
        if (Number.isFinite(value)) return value;
        return Math.min(boatCapacity, 12);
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
            showToast('Privater Scan-Link kopiert.');
        } catch (error) {
            showToast('Link konnte nicht kopiert werden. Kopieren Sie ihn manuell aus den Details.');
        }
    }

    function isValidTime(value) {
        return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    }

    function timeToMinutes(value) {
        const [hours, minutes] = value.split(':').map(Number);
        return hours * 60 + minutes;
    }

    function priceDraft(experience) {
        return PRICE_DRAFTS[experience.id] || null;
    }

    function renderSeasonTable(draft) {
        return `
            <div class="table-responsive">
                <table class="table provider-price-table">
                    <thead>
                        <tr>
                            <th scope="col">Monate</th>
                            <th scope="col">Erwachsene (9–99)</th>
                            <th scope="col">Kinder (2–8)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${draft.seasons.map((season) => `
                            <tr>
                                <td>${escapeHtml(season.months)}</td>
                                <td>${escapeHtml(money.format(season.adult))}</td>
                                <td>${escapeHtml(money.format(season.child))}</td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;
    }

    function renderExperience(boat, experience) {
        const draft = priceDraft(experience);
        const prices = draft ? `
            <div class="provider-prices">
                <div class="provider-prices-head">
                    <div class="provider-prices-title">
                        <h4>Saisonpreise ${draft.year}</h4>
                    </div>
                    
                </div>
                ${renderSeasonTable(draft)}
                <p class="provider-prices-closed">${escapeHtml(draft.closed)}</p>
                <p class="provider-prices-note">Entwurf, kopiert aus ${draft.copiedFrom}. Alter in Jahren.</p>
            </div>` : '';

        return `
            <div class="provider-experience">
                <span class="provider-experience-name">${escapeHtml(experience.name)}</span>
                <span class="provider-experience-meta">${escapeHtml(experience.time)}–${escapeHtml(experience.returnTime)} · Online-Limit ${seatLimitFor(experience, boat.capacity)}</span>
            </div>
            ${prices}`;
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
                            <button type="button" class="btn btn-light btn-icon" data-action="edit-boat"
                                data-boat="${escapeHtml(boat.id)}" aria-label="${escapeHtml(boat.boatName)} bearbeiten">
                                ${icon('pencil')}
                            </button>
                        </div>
                        ${boat.experiences.map((experience) => renderExperience(boat, experience)).join('')}
                    </li>`).join('')}
            </ul>`;
    }

    function filteredProviders() {
        if (!searchQuery) return PROVIDERS;
        return PROVIDERS.filter((provider) => {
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
        const providers = filteredProviders();
        if (!providers.length) {
            listHost.innerHTML = '<p class="table-empty mb-0">Keine Betreiber entsprechen dieser Suche.</p>';
            return;
        }

        listHost.innerHTML = providers.map((provider) => `
            <article class="provider-card" data-provider="${escapeHtml(provider.id)}">
                <div class="provider-card-head">
                    <span class="provider-avatar icon-box" aria-hidden="true">${icon('ship')}</span>
                    <div class="provider-card-copy">
                        <h3>${escapeHtml(provider.name)}</h3>
                        <p>${escapeHtml(fleetSummary(provider))}</p>
                    </div>
                    <button type="button" class="btn btn-light btn-icon" data-action="view" aria-label="Betreiberdetails anzeigen">
                        ${icon('eye')}
                    </button>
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
                        <span class="provider-cred-icon" aria-hidden="true">${icon('lock')}</span>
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
                    <button type="button" class="btn btn-light" data-action="renew">${icon('refresh')}<span>Scan-Link und PIN erneuern</span></button>
                </div>
            </article>`).join('');
    }

    function openDetails(provider) {
        selectedId = provider.id;
        modalMode = 'details';
        modalTitle.textContent = 'Betreiberdetails';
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
            <div class="provider-meta-chips" aria-hidden="true">
                ${provider.paymentMethods.map((method) => `<span class="provider-chip">${escapeHtml(method)}</span>`).join('')}
            </div>`;
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-light" data-modal-close>Schließen</button>
            <button type="button" class="btn btn-primary" data-action="copy-from-modal">Scan-Link kopieren</button>`;
        openModal();
    }

    function openBoatEdit(provider, boatId) {
        const boat = provider.boats.find((item) => item.id === boatId);
        if (!boat) {
            showToast('Boot nicht gefunden.');
            return;
        }

        selectedId = provider.id;
        modalMode = 'edit-boat';
        modalTitle.textContent = 'Boot-Erlebnisse bearbeiten';
        modalSubtitle.textContent = `${provider.name} · ${boat.boatName}`;
        modalBody.innerHTML = `
            <section class="provider-experience-editor is-standalone" aria-labelledby="provider-experience-editor-title">
                <h5 class="section-title" id="provider-experience-editor-title">${escapeHtml(boat.boatName)}</h5>
                <p class="provider-seat-help text-muted">
                    ${escapeHtml(boat.boatType)} · Kapazität ${boat.capacity}. Legen Sie für jedes Erlebnis Abfahrts- und Rückkehrzeiten sowie das Online-Platzlimit fest.
                </p>
                <form id="provider-experience-form" autocomplete="off">
                    ${boat.experiences.map((experience) => `
                        <fieldset class="provider-edit-experience" data-experience="${escapeHtml(experience.id)}" data-boat="${escapeHtml(boat.id)}">
                            <legend>${escapeHtml(experience.name)}</legend>
                            <div class="provider-edit-grid">
                                <div class="form-field">
                                    <label class="form-label" for="exp-time-${escapeHtml(experience.id)}">Abfahrt</label>
                                    <input type="time" class="form-control" id="exp-time-${escapeHtml(experience.id)}"
                                        name="time-${escapeHtml(experience.id)}" value="${escapeHtml(experience.time)}" required>
                                </div>
                                <div class="form-field">
                                    <label class="form-label" for="exp-return-${escapeHtml(experience.id)}">Rückkehr</label>
                                    <input type="time" class="form-control" id="exp-return-${escapeHtml(experience.id)}"
                                        name="return-${escapeHtml(experience.id)}" value="${escapeHtml(experience.returnTime)}" required>
                                </div>
                                <div class="form-field">
                                    <label class="form-label" for="exp-seats-${escapeHtml(experience.id)}">Online-Platzlimit</label>
                                    <input type="number" class="form-control" id="exp-seats-${escapeHtml(experience.id)}"
                                        name="seats-${escapeHtml(experience.id)}" min="1" max="${boat.capacity}" step="1"
                                        value="${seatLimitFor(experience, boat.capacity)}" required>
                                </div>
                            </div>
                        </fieldset>`).join('')}
                </form>
            </section>`;
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-light" data-modal-close>Abbrechen</button>
            <button type="submit" class="btn btn-primary" form="provider-experience-form">Erlebnis-Einstellungen speichern</button>`;
        openModal();

        const form = document.getElementById('provider-experience-form');
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const fieldsets = [...form.querySelectorAll('fieldset[data-experience]')];

            for (const fieldset of fieldsets) {
                const match = findExperience(provider, fieldset.dataset.experience);
                if (!match) {
                    showToast('Ein Erlebnis wurde nicht gefunden. Seite neu laden und erneut versuchen.');
                    return;
                }

                const timeInput = fieldset.querySelector('input[type="time"][name^="time-"]');
                const returnInput = fieldset.querySelector('input[type="time"][name^="return-"]');
                const seatsInput = fieldset.querySelector('input[type="number"]');
                const time = timeInput.value;
                const returnTime = returnInput.value;
                const seats = Number(seatsInput.value);

                if (!isValidTime(time) || !isValidTime(returnTime)) {
                    showToast(`Geben Sie gültige Zeiten für ${match.experience.name} ein.`);
                    timeInput.focus();
                    return;
                }
                if (timeToMinutes(returnTime) <= timeToMinutes(time)) {
                    showToast(`Die Rückkehrzeit muss nach der Abfahrt für ${match.experience.name} liegen.`);
                    returnInput.focus();
                    return;
                }
                if (!Number.isFinite(seats) || seats < 1 || !Number.isInteger(seats)) {
                    showToast(`Geben Sie ein ganzzahliges Platzlimit von mindestens 1 für ${match.experience.name} ein.`);
                    seatsInput.focus();
                    return;
                }
                if (seats > match.boat.capacity) {
                    showToast(`Das Platzlimit für ${match.experience.name} darf die Bootskapazität (${match.boat.capacity}) nicht überschreiten.`);
                    seatsInput.focus();
                    return;
                }
            }

            fieldsets.forEach((fieldset) => {
                const match = findExperience(provider, fieldset.dataset.experience);
                const timeInput = fieldset.querySelector('input[type="time"][name^="time-"]');
                const returnInput = fieldset.querySelector('input[type="time"][name^="return-"]');
                const seatsInput = fieldset.querySelector('input[type="number"]');
                saveExperienceSettings(match.experience.id, {
                    time: timeInput.value,
                    returnTime: returnInput.value,
                    onlineLimit: Number(seatsInput.value)
                });
            });

            showToast(`Erlebnis-Einstellungen für ${boat.boatName} gespeichert.`);
            renderList();
            closeModal();
        });
    }

    function openPrices(provider, experienceId) {
        const match = findExperience(provider, experienceId);
        if (!match || !priceDraft(match.experience)) {
            showToast('Saisonpreise für dieses Erlebnis wurden nicht gefunden.');
            return;
        }

        const draft = priceDraft(match.experience);
        selectedId = provider.id;
        modalMode = 'prices';
        modalTitle.textContent = 'Preise verwalten';
        modalSubtitle.textContent = `${match.experience.name} · ${draft.year}`;
        modalBody.innerHTML = `
            <p class="provider-seat-help text-muted">Entwurf für ${draft.year}, kopiert aus ${draft.copiedFrom}.</p>
            <form id="provider-price-form" autocomplete="off">
                ${draft.seasons.map((season) => `
                    <fieldset class="provider-edit-experience" data-season="${escapeHtml(season.id)}">
                        <legend>${escapeHtml(season.name)} · ${escapeHtml(season.months)}</legend>
                        <div class="provider-edit-grid provider-edit-grid-prices">
                            <div class="form-field">
                                <label class="form-label" for="price-adult-${escapeHtml(season.id)}">Erwachsene (9–99)</label>
                                <input type="number" class="form-control" id="price-adult-${escapeHtml(season.id)}"
                                    name="adult-${escapeHtml(season.id)}" min="0" step="1" value="${season.adult}" required>
                            </div>
                            <div class="form-field">
                                <label class="form-label" for="price-child-${escapeHtml(season.id)}">Kinder (2–8)</label>
                                <input type="number" class="form-control" id="price-child-${escapeHtml(season.id)}"
                                    name="child-${escapeHtml(season.id)}" min="0" step="1" value="${season.child}" required>
                            </div>
                        </div>
                    </fieldset>`).join('')}
            </form>`;
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-light" data-modal-close>Abbrechen</button>
            <button type="submit" class="btn btn-primary" form="provider-price-form">Preise speichern</button>`;
        openModal();

        document.getElementById('provider-price-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const fieldsets = [...event.currentTarget.querySelectorAll('fieldset[data-season]')];
            const next = [];

            for (const fieldset of fieldsets) {
                const season = draft.seasons.find((item) => item.id === fieldset.dataset.season);
                const adult = Number(fieldset.querySelector('input[name^="adult-"]').value);
                const child = Number(fieldset.querySelector('input[name^="child-"]').value);
                if (!season || !Number.isInteger(adult) || adult < 0 || !Number.isInteger(child) || child < 0) {
                    showToast('Geben Sie ganzzahlige Preise ab 0 € ein.');
                    return;
                }
                next.push({ ...season, adult, child });
            }

            draft.seasons = next;
            showToast(`Saisonpreise für ${match.experience.name} gespeichert.`);
            renderList();
            closeModal();
        });
    }

    function openRenew(provider) {
        selectedId = provider.id;
        modalMode = 'renew';
        modalTitle.textContent = 'Scan-Zugangsdaten erneuern';
        modalSubtitle.textContent = provider.name;
        modalBody.innerHTML = `
            <div class="alert alert-warning">${icon('info')}
                <div>Bei der Erneuerung werden der aktuelle private Scan-Link und die PIN ungültig. Crewmitglieder mit alten Zugangsdaten benötigen die neuen vor dem nächsten Boarding.</div>
            </div>
            <dl class="provider-details-grid">
                <div><dt>Aktueller Scan-Link</dt><dd>${escapeHtml(provider.scanLink)}</dd></div>
                <div><dt>Aktuelle PIN</dt><dd><span class="is-mono">${maskPin(provider.scanPin, false)}</span></dd></div>
            </dl>`;
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-light" data-modal-close>Abbrechen</button>
            <button type="button" class="btn btn-primary" data-action="confirm-renew">
                ${icon('refresh')}<span>Link und PIN erneuern</span>
            </button>`;
        openModal();
    }

    function bindEvents() {
        document.getElementById('provider-search').addEventListener('input', (event) => {
            searchQuery = event.target.value.trim().toLowerCase();
            renderList();
        });

        listHost.addEventListener('click', (event) => {
            const card = event.target.closest('[data-provider]');
            if (!card) return;
            const provider = findProvider(card.dataset.provider);
            if (!provider) return;

            const actionBtn = event.target.closest('[data-action]');
            const action = actionBtn?.dataset.action;
            if (action === 'view') openDetails(provider);
            else if (action === 'edit-boat') openBoatEdit(provider, actionBtn.dataset.boat);
            else if (action === 'manage-prices') openPrices(provider, actionBtn.dataset.experience);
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

            const actionBtn = event.target.closest('[data-action]');
            const action = actionBtn?.dataset.action;
            if (!action) return;

            if (action === 'edit-boat') {
                const providerId = actionBtn.closest('[data-provider]')?.dataset.provider || selectedId;
                const provider = findProvider(providerId);
                if (provider) openBoatEdit(provider, actionBtn.dataset.boat);
                return;
            }

            if (!selectedId) return;
            const provider = findProvider(selectedId);
            if (!provider) return;

            if (action === 'copy-from-modal') copyText(provider.scanLink);
            if (action === 'confirm-renew') {
                renewCredentials(provider);
                renderList();
                closeModal();
                showToast(`Scan-Zugangsdaten für ${provider.name} erneuert.`);
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !modal.hidden) closeModal();
        });
    }

    renderList();
    bindEvents();
})();
