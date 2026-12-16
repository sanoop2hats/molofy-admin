/* ==========================================================================
   Boat details for a provider: experience, prices, times (edit via popup)
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;
    const {
        buildProvider,
        boatById,
        saveExperienceSettings,
        seasonPriceDraft
    } = window.MolofyCatalog;

    const money = new Intl.NumberFormat('de-DE', {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 0
    });

    const root = document.getElementById('boat-details-root');
    const breadcrumb = document.getElementById('breadcrumb-boat');
    const modal = document.getElementById('boat-modal');
    const modalBody = document.getElementById('boat-modal-body');
    const modalFooter = document.getElementById('boat-modal-footer');
    const modalTitle = document.getElementById('boat-modal-title');
    const modalSubtitle = document.getElementById('boat-modal-subtitle');

    let provider = null;
    let boat = null;
    let experience = null;
    let modalMode = null;

    function queryId() {
        return new URLSearchParams(window.location.search).get('id') || '';
    }

    function resolveBoatContext(id) {
        const catalogBoat = boatById(id);
        if (catalogBoat) {
            const nextProvider = buildProvider(catalogBoat.operatorId);
            const nextBoat = nextProvider?.boats.find((item) => item.id === catalogBoat.id) || null;
            return {
                provider: nextProvider,
                boat: nextBoat,
                experience: nextBoat?.experiences[0] || null
            };
        }

        const nextProvider = buildProvider(id);
        const nextBoat = nextProvider?.boats[0] || null;
        return {
            provider: nextProvider,
            boat: nextBoat,
            experience: nextBoat?.experiences[0] || null
        };
    }

    function seatLimitFor(item, boatCapacity) {
        const value = item.onlineLimit;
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
        modalMode = null;
        modalFooter.innerHTML = '';
        modalBody.innerHTML = '';
    }

    function isValidTime(value) {
        return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    }

    function timeToMinutes(value) {
        const [hours, minutes] = value.split(':').map(Number);
        return hours * 60 + minutes;
    }

    function reloadContext() {
        const context = resolveBoatContext(boat?.id || queryId());
        provider = context.provider;
        boat = context.boat;
        experience = context.experience;
    }

    function detailRows(rows) {
        return `
            <dl class="detail-rows">
                ${rows.map(([label, value]) => `
                    <div>
                        <dt>${label}</dt>
                        <dd>${value}</dd>
                    </div>`).join('')}
            </dl>`;
    }

    function renderBoatCard() {
        return `
            <section class="card detail-card">
                <div class="card-header">
                    <h4 class="card-title mb-0">Boot &amp; Erlebnis</h4>
                </div>
                <div class="card-body">
                    ${detailRows([
                        ['Erlebnisname', escapeHtml(experience.name)],
                        ['Bootname', escapeHtml(boat.boatName)],
                        ['Boottyp', `${escapeHtml(boat.boatType)} · ${escapeHtml(boat.boatSize)}`],
                        ['Kapazität', `Bis zu ${boat.capacity} Gäste`],
                        ['Betreiber', escapeHtml(provider.name)]
                    ])}
                </div>
            </section>`;
    }

    function renderBaseCard() {
        return `
            <section class="card detail-card">
                <div class="card-header">
                    <h4 class="card-title mb-0">Grundpreis</h4>
                </div>
                <div class="card-body">
                    ${detailRows([
                        ['Erwachsene (9–99)', escapeHtml(money.format(experience.priceAdult))],
                        ['Kinder (2–8)', escapeHtml(money.format(experience.priceChild))]
                    ])}
                    <div class="detail-box-actions">
                        <button type="button" class="btn btn-light" data-action="edit-base">${icon('pencil')}<span>Grundpreis bearbeiten</span></button>
                    </div>
                </div>
            </section>`;
    }

    function renderTimesCard() {
        return `
            <section class="card detail-card">
                <div class="card-header">
                    <h4 class="card-title mb-0">Zeiten &amp; Online-Limit</h4>
                </div>
                <div class="card-body">
                    ${detailRows([
                        ['Abfahrt', escapeHtml(experience.time)],
                        ['Rückkehr', escapeHtml(experience.returnTime)],
                        ['Online-Platzlimit', String(seatLimitFor(experience, boat.capacity))]
                    ])}
                    <div class="detail-box-actions">
                        <button type="button" class="btn btn-light" data-action="edit-times">${icon('pencil')}<span>Zeiten bearbeiten</span></button>
                    </div>
                </div>
            </section>`;
    }

    function renderSeasonCard() {
        const draft = seasonPriceDraft(experience.id);
        if (!draft) return '';

        return `
            <section class="card">
                <div class="card-header">
                    <h4 class="card-title mb-0">Saisonpreise ${draft.year}</h4>
                </div>
                <div class="card-body">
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
                    </div>
                </div>
            </section>`;
    }

    function openBaseEdit() {
        modalMode = 'base';
        modalTitle.textContent = 'Grundpreis bearbeiten';
        modalSubtitle.textContent = `${boat.boatName} · ${experience.name}`;
        modalBody.innerHTML = `
            <form id="boat-edit-form" data-form="base" autocomplete="off">
                <div class="provider-edit-grid provider-edit-grid-prices">
                    <div class="form-field">
                        <label class="form-label" for="price-adult-base">Erwachsene (9–99)</label>
                        <input type="number" class="form-control" id="price-adult-base"
                            name="adult-base" min="0" step="1" value="${experience.priceAdult ?? 0}" required>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="price-child-base">Kinder (2–8)</label>
                        <input type="number" class="form-control" id="price-child-base"
                            name="child-base" min="0" step="1" value="${experience.priceChild ?? 0}" required>
                    </div>
                </div>
            </form>`;
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-light" data-modal-close>Abbrechen</button>
            <button type="submit" class="btn btn-primary" form="boat-edit-form">Speichern</button>`;
        openModal();
        bindFormSubmit();
    }

    function openTimesEdit() {
        modalMode = 'times';
        modalTitle.textContent = 'Zeiten bearbeiten';
        modalSubtitle.textContent = `${boat.boatName} · ${experience.name}`;
        modalBody.innerHTML = `
            <form id="boat-edit-form" data-form="times" autocomplete="off">
                <div class="provider-edit-grid">
                    <div class="form-field">
                        <label class="form-label" for="exp-time">Abfahrt</label>
                        <input type="time" class="form-control" id="exp-time" name="time"
                            value="${escapeHtml(experience.time)}" required>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="exp-return">Rückkehr</label>
                        <input type="time" class="form-control" id="exp-return" name="return"
                            value="${escapeHtml(experience.returnTime)}" required>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="exp-seats">Online-Platzlimit</label>
                        <input type="number" class="form-control" id="exp-seats" name="seats"
                            min="1" max="${boat.capacity}" step="1"
                            value="${seatLimitFor(experience, boat.capacity)}" required>
                    </div>
                </div>
            </form>`;
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-light" data-modal-close>Abbrechen</button>
            <button type="submit" class="btn btn-primary" form="boat-edit-form">Speichern</button>`;
        openModal();
        bindFormSubmit();
    }

    function saveBaseForm(form) {
        const baseAdult = Number(form.querySelector('input[name="adult-base"]').value);
        const baseChild = Number(form.querySelector('input[name="child-base"]').value);
        if (!Number.isInteger(baseAdult) || baseAdult < 0 || !Number.isInteger(baseChild) || baseChild < 0) {
            showToast('Geben Sie ganzzahlige Preise ab 0 € ein.');
            return;
        }

        saveExperienceSettings(experience.id, {
            priceAdult: baseAdult,
            priceChild: baseChild
        });
        reloadContext();
        closeModal();
        showToast('Grundpreis gespeichert.');
        render();
    }

    function saveTimesForm(form) {
        const time = form.querySelector('input[name="time"]').value;
        const returnTime = form.querySelector('input[name="return"]').value;
        const seats = Number(form.querySelector('input[name="seats"]').value);

        if (!isValidTime(time) || !isValidTime(returnTime)) {
            showToast('Geben Sie gültige Zeiten ein.');
            return;
        }
        if (timeToMinutes(returnTime) <= timeToMinutes(time)) {
            showToast('Die Rückkehrzeit muss nach der Abfahrt liegen.');
            return;
        }
        if (!Number.isInteger(seats) || seats < 1) {
            showToast('Geben Sie ein ganzzahliges Platzlimit von mindestens 1 ein.');
            return;
        }
        if (seats > boat.capacity) {
            showToast(`Das Platzlimit darf die Bootskapazität (${boat.capacity}) nicht überschreiten.`);
            return;
        }

        saveExperienceSettings(experience.id, { time, returnTime, onlineLimit: seats });
        reloadContext();
        closeModal();
        showToast('Zeiten und Online-Limit gespeichert.');
        render();
    }

    function bindFormSubmit() {
        const form = document.getElementById('boat-edit-form');
        if (!form) return;
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            if (form.dataset.form === 'base') saveBaseForm(form);
            else if (form.dataset.form === 'times') saveTimesForm(form);
        });
    }

    function renderNotFound() {
        root.innerHTML = `
            <section class="card">
                <div class="card-body">
                    <p class="mb-3">Boot nicht gefunden.</p>
                    <a class="btn btn-light" href="providers.html">Zurück zur Anbieterliste</a>
                </div>
            </section>`;
    }

    function render() {
        if (!provider || !boat || !experience) {
            renderNotFound();
            return;
        }

        if (breadcrumb) breadcrumb.textContent = boat.boatName;
        document.title = `${boat.boatName} | Molofy Admin`;

        root.innerHTML = `
            <div class="provider-details">
                <section class="card">
                    <div class="card-header details-header">
                        <div>
                            <h3 class="details-ref">${escapeHtml(boat.boatName)}</h3>
                            <p class="text-muted mb-0">${escapeHtml(provider.name)} · ${escapeHtml(boat.boatType)} · ${escapeHtml(boat.boatSize)} · Bis zu ${boat.capacity} Gäste</p>
                        </div>
                        <a class="btn btn-light" href="providers.html">Zurück zur Liste</a>
                    </div>
                </section>

                <div class="details-grid">
                    ${renderBoatCard()}
                    ${renderTimesCard()}
                </div>

                ${renderBaseCard()}
                ${renderSeasonCard()}
            </div>`;
    }

    function bindEvents() {
        root.addEventListener('click', (event) => {
            const actionBtn = event.target.closest('[data-action]');
            const action = actionBtn?.dataset.action;
            if (!action || !boat) return;

            if (action === 'edit-base') openBaseEdit();
            else if (action === 'edit-times') openTimesEdit();
        });

        modal.addEventListener('click', (event) => {
            if (event.target.closest('[data-modal-close]')) closeModal();
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !modal.hidden) closeModal();
        });
    }

    const context = resolveBoatContext(queryId());
    provider = context.provider;
    boat = context.boat;
    experience = context.experience;
    render();
    bindEvents();
})();
