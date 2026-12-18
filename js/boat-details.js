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
        seasonPriceDraft,
        saveSeasonPriceDraft
    } = window.MolofyCatalog;

    const MONTHS = [
        { id: 'january', name: 'Januar', short: 'Jan' },
        { id: 'february', name: 'Februar', short: 'Feb' },
        { id: 'march', name: 'März', short: 'Mär' },
        { id: 'april', name: 'April', short: 'Apr' },
        { id: 'may', name: 'Mai', short: 'Mai' },
        { id: 'june', name: 'Juni', short: 'Jun' },
        { id: 'july', name: 'Juli', short: 'Jul' },
        { id: 'august', name: 'August', short: 'Aug' },
        { id: 'september', name: 'September', short: 'Sep' },
        { id: 'october', name: 'Oktober', short: 'Okt' },
        { id: 'november', name: 'November', short: 'Nov' },
        { id: 'december', name: 'Dezember', short: 'Dez' }
    ];

    const ADD_SEASON_SELECTION_KEY = 'molofy-season-add-selection';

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

    function readAddSeasonSelections() {
        try {
            const parsed = JSON.parse(sessionStorage.getItem(ADD_SEASON_SELECTION_KEY) || '{}');
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    function saveAddSeasonSelection(experienceId, monthIds) {
        const validIds = new Set(MONTHS.map((month) => month.id));
        const all = readAddSeasonSelections();
        all[experienceId] = MONTHS
            .map((month) => month.id)
            .filter((id) => monthIds.includes(id) && validIds.has(id));
        try {
            sessionStorage.setItem(ADD_SEASON_SELECTION_KEY, JSON.stringify(all));
        } catch (e) {}
    }

    function initialAddSeasonSelection(draft) {
        const validIds = new Set(MONTHS.map((month) => month.id));
        const stored = readAddSeasonSelections()[experience.id];
        if (Array.isArray(stored)) {
            return new Set(stored.filter((id) => validIds.has(id)));
        }
        if (draft.seasons.length) {
            return new Set(draft.seasons.map((season) => season.id).filter((id) => validIds.has(id)));
        }
        return new Set(MONTHS.slice(3, 10).map((month) => month.id));
    }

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

        const hasSeasons = draft.seasons.length > 0;

        return `
            <section class="card">
                <div class="card-header season-card-header">
                    <h4 class="card-title mb-0">Saisonpreise</h4>
                    ${hasSeasons ? `<button type="button" class="btn btn-primary" data-action="add-season">Saisonpreis hinzufügen</button>` : ''}
                </div>
                <div class="card-body">
                    ${hasSeasons ? `
                        <div class="table-responsive">
                            <table class="table provider-price-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Monate</th>
                                        <th scope="col">Erwachsene (9–99)</th>
                                        <th scope="col">Kinder (2–8)</th>
                                        <th scope="col" class="text-end">Aktion</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${draft.seasons.map((season) => `
                                        <tr>
                                            <td>${escapeHtml(season.months)}</td>
                                            <td>${escapeHtml(money.format(season.adult))}</td>
                                            <td>${escapeHtml(money.format(season.child))}</td>
                                            <td class="text-end">
                                                <button type="button" class="btn btn-light btn-icon" data-action="edit-season-row"
                                                    data-season="${escapeHtml(season.id)}" aria-label="${escapeHtml(season.months)} bearbeiten">
                                                    ${icon('pencil')}
                                                </button>
                                            </td>
                                        </tr>`).join('')}
                                </tbody>
                            </table>
                        </div>
                    ` : `
                        <div class="season-empty-state">
                            <p class="text-muted mb-0">Noch keine Saisonpreise angelegt.</p>
                            <button type="button" class="btn btn-primary" data-action="add-season">Saisonpreis hinzufügen</button>
                        </div>
                    `}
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

    function openAddSeason() {
        const draft = seasonPriceDraft(experience.id);
        if (!draft) return;

        modalMode = 'add-season';
        modalTitle.textContent = 'Saisonpreis hinzufügen';
        modalSubtitle.textContent = `${boat.boatName} · Saisonpreise`;

        const checkedIds = initialAddSeasonSelection(draft);
        modalBody.innerHTML = `
            <form id="boat-edit-form" data-form="add-season" autocomplete="off">
                <div class="form-field mb-3">
                    <label class="form-label">Monate (Januar – Dezember)</label>
                    <div class="season-month-grid" id="season-month-grid">
                        ${MONTHS.map((m, i) => `
                            <label class="season-month-chip">
                                <input type="checkbox" name="months" value="${escapeHtml(m.id)}" data-month-index="${i}"${checkedIds.has(m.id) ? ' checked' : ''}>
                                <span>${escapeHtml(m.name)}</span>
                            </label>`).join('')}
                    </div>
                </div>

                <div class="provider-edit-grid provider-edit-grid-prices">
                    <div class="form-field">
                        <label class="form-label" for="add-season-adult">Erwachsene (9–99)</label>
                        <input type="number" class="form-control" id="add-season-adult"
                            name="adult" min="0" step="1" value="${experience.priceAdult ?? 0}" required>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="add-season-child">Kinder (2–8)</label>
                        <input type="number" class="form-control" id="add-season-child"
                            name="child" min="0" step="1" value="${experience.priceChild ?? 0}" required>
                    </div>
                </div>
            </form>`;
        modalFooter.innerHTML = `
            <button type="button" class="btn btn-light" data-modal-close>Abbrechen</button>
            <button type="submit" class="btn btn-primary" form="boat-edit-form">Speichern</button>`;

        const monthInputs = [...modalBody.querySelectorAll('input[name="months"]')];
        monthInputs.forEach((input) => {
            input.addEventListener('change', () => {
                saveAddSeasonSelection(
                    experience.id,
                    monthInputs.filter((item) => item.checked).map((item) => item.value)
                );
            });
        });

        openModal();
        bindFormSubmit();
    }

    function openSeasonEdit(seasonId) {
        const draft = seasonPriceDraft(experience.id);
        const season = draft?.seasons.find((item) => item.id === seasonId);
        if (!draft || !season) {
            showToast('Saisonpreis nicht gefunden.');
            return;
        }

        modalMode = 'season';
        modalTitle.textContent = `${season.months} bearbeiten`;
        modalSubtitle.textContent = `${boat.boatName} · Saisonpreise`;
        modalBody.innerHTML = `
            <form id="boat-edit-form" data-form="season" data-season="${escapeHtml(season.id)}" autocomplete="off">
                <div class="provider-edit-grid provider-edit-grid-prices">
                    <div class="form-field">
                        <label class="form-label" for="season-adult">Erwachsene (9–99)</label>
                        <input type="number" class="form-control" id="season-adult"
                            name="adult" min="0" step="1" value="${season.adult}" required>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="season-child">Kinder (2–8)</label>
                        <input type="number" class="form-control" id="season-child"
                            name="child" min="0" step="1" value="${season.child}" required>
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

    function saveAddSeasonForm(form) {
        const draft = seasonPriceDraft(experience.id);
        if (!draft) return;

        const selectedIds = new Set(
            [...form.querySelectorAll('input[name="months"]:checked')].map((cb) => cb.value)
        );
        if (!selectedIds.size) {
            showToast('Wählen Sie mindestens einen Monat aus.');
            return;
        }

        const adult = Number(form.querySelector('input[name="adult"]').value);
        const child = Number(form.querySelector('input[name="child"]').value);
        if (!Number.isInteger(adult) || adult < 0 || !Number.isInteger(child) || child < 0) {
            showToast('Geben Sie ganzzahlige Preise ab 0 € ein.');
            return;
        }

        saveAddSeasonSelection(experience.id, [...selectedIds]);

        const next = MONTHS
            .filter((month) => selectedIds.has(month.id))
            .map((month) => ({
                id: month.id,
                name: month.name,
                months: month.name,
                adult,
                child
            }));
        saveSeasonPriceDraft(experience.id, next);
        closeModal();
        showToast(`Saisonpreise für ${selectedIds.size} ${selectedIds.size === 1 ? 'Monat' : 'Monate'} gespeichert.`);
        render();
    }

    function saveSeasonForm(form) {
        const draft = seasonPriceDraft(experience.id);
        const seasonId = form.dataset.season;
        const target = draft?.seasons.find((item) => item.id === seasonId);
        if (!draft || !target) return;

        const adult = Number(form.querySelector('input[name="adult"]').value);
        const child = Number(form.querySelector('input[name="child"]').value);
        if (!Number.isInteger(adult) || adult < 0 || !Number.isInteger(child) || child < 0) {
            showToast('Geben Sie ganzzahlige Preise ab 0 € ein.');
            return;
        }

        const next = draft.seasons.map((season) => (
            season.id === seasonId ? { ...season, adult, child } : season
        ));
        saveSeasonPriceDraft(experience.id, next);
        closeModal();
        showToast(`Preise für ${target.months} gespeichert.`);
        render();
    }

    function bindFormSubmit() {
        const form = document.getElementById('boat-edit-form');
        if (!form) return;
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            if (form.dataset.form === 'base') saveBaseForm(form);
            else if (form.dataset.form === 'times') saveTimesForm(form);
            else if (form.dataset.form === 'add-season') saveAddSeasonForm(form);
            else if (form.dataset.form === 'season') saveSeasonForm(form);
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
            else if (action === 'add-season') openAddSeason();
            else if (action === 'edit-season-row') openSeasonEdit(actionBtn.dataset.season);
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
