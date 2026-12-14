/* ==========================================================================
   Departures & Availability: boat tabs, calendar and list views
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;
    const { BOATS, EXPERIENCES } = window.MolofyCatalog;
    const { STATUS, getDepartures, getDeparture, saveDeparture, refreshStatus } = window.MolofyDepartures;
    const USER = { name: 'Testbenutzer', email: 'molofy@test.com' };

    const PAGE_SIZE = 10;
    let activeBoatId = BOATS[0].id;
    let viewMode = 'calendar';
    let experienceFilter = BOATS[0].experiences[0] || '';
    let searchQuery = '';
    let calendarMonth = new Date(2026, 11, 1);
    let selectedDate = '2026-12-13';
    let listPage = 1;
    /* Open accordion panel in day modal: { id, action } or null. */
    let activePanel = null;

    const dayFmt = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: 'short', year: 'numeric' });
    const monthFmt = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });

    const modal = document.getElementById('day-departure-modal');
    const modalTitle = document.getElementById('day-departure-modal-title');
    const modalSubtitle = document.getElementById('day-departure-modal-subtitle');
    const modalBody = document.getElementById('day-departure-modal-body');

    function activeBoat() {
        return BOATS.find((boat) => boat.id === activeBoatId);
    }

    function detailsHref(id) {
        return `departure-details.html?id=${encodeURIComponent(id)}`;
    }

    function filteredDepartures() {
        return getDepartures().filter((item) => {
            if (item.boatId !== activeBoatId) return false;
            if (experienceFilter && item.experienceId !== experienceFilter) return false;
            if (searchQuery) {
                const statusLabel = (STATUS[item.status] || STATUS.available).label;
                const haystack = [
                    item.experienceName, item.experienceShort, item.boatName, item.operator,
                    item.date, item.time, item.returnTime, item.status, statusLabel
                ].join(' ').toLowerCase();
                if (!haystack.includes(searchQuery)) return false;
            }
            return true;
        });
    }

    function badge(statusKey) {
        const status = STATUS[statusKey] || STATUS.available;
        return `<span class="badge tone-${status.tone}">${escapeHtml(status.label)}</span>`;
    }

    function fillBoatTabs() {
        document.getElementById('boat-tabs').innerHTML = BOATS.map((boat) => `
            <button type="button" class="boat-tab${boat.id === activeBoatId ? ' is-active' : ''}"
                role="tab" aria-selected="${boat.id === activeBoatId}" data-boat="${boat.id}">
                <strong>${escapeHtml(boat.boatName)}</strong>
                <span>${escapeHtml(boat.boatType)} · ${escapeHtml(boat.operator)}</span>
            </button>`).join('');
    }

    function fillExperienceFilter() {
        const boat = activeBoat();
        const select = document.getElementById('filter-experience');
        if (!boat.experiences.includes(experienceFilter)) {
            experienceFilter = boat.experiences[0] || '';
        }
        select.innerHTML = boat.experiences.map((id) =>
            `<option value="${id}"${experienceFilter === id ? ' selected' : ''}>${escapeHtml(EXPERIENCES[id].name)}</option>`
        ).join('');
        select.value = experienceFilter;
    }

    function dayMeta(dateIso) {
        const items = filteredDepartures().filter((item) => item.date === dateIso);
        if (!items.length) return { status: null, text: '', remaining: 0, allocated: 0 };
        const allocated = items.reduce((sum, item) => sum + item.allocated, 0);
        if (items.every((item) => item.status === 'closed')) {
            return { status: 'closed', text: 'Geschlossen', remaining: 0, allocated };
        }
        const open = items.filter((item) => item.status !== 'closed');
        const remaining = open.reduce((sum, item) => sum + item.remaining, 0);
        if (remaining === 0) return { status: 'full', text: '0 frei', remaining: 0, allocated };
        if (open.some((item) => item.status === 'limited') || remaining <= 3) {
            return { status: 'few', text: `${remaining} frei`, remaining, allocated };
        }
        return { status: 'available', text: `${remaining} frei`, remaining, allocated };
    }

    function toIso(date) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }

    function openModal() {
        modal.hidden = false;
        document.body.classList.add('modal-open');
    }

    function closeModal() {
        modal.hidden = true;
        document.body.classList.remove('modal-open');
        activePanel = null;
    }

    function isPanelOpen(itemId, action) {
        return activePanel?.id === itemId && activePanel?.action === action;
    }

    function actionPanelHtml(item, action) {
        if (action === 'adjust') {
            const min = item.sold + item.held;
            const max = item.boatCapacity;
            return `
                <div class="action-panel-body">
                    <p class="text-muted">Die Verfügbarkeit beginnt beim Online-Platzlimit des Erlebnisses (${item.onlineLimit}). Sie dürfen nicht unter verkaufte oder reservierte Plätze (${min}) fallen oder die Bootskapazität (${max}) überschreiten.</p>
                    <div class="form-field mb-0">
                        <label class="form-label" for="adjust-seats-${escapeHtml(item.id)}">Zugewiesene Plätze *</label>
                        <input type="number" class="form-control" id="adjust-seats-${escapeHtml(item.id)}"
                            min="${min}" max="${max}" value="${item.allocated}">
                    </div>
                </div>
                <div class="action-panel-footer">
                    <button type="button" class="btn btn-light" data-panel-action="cancel" data-id="${escapeHtml(item.id)}">Abbrechen</button>
                    <button type="button" class="btn btn-primary" data-panel-action="save-adjust" data-id="${escapeHtml(item.id)}">Zuweisung speichern</button>
                </div>`;
        }

        if (action === 'close') {
            if (item.status === 'closed') {
                return `
                    <div class="action-panel-body">
                        <p class="mb-0">Öffnen Sie diese Abfahrt wieder, damit Gäste verbleibende Plätze erneut buchen können.</p>
                        <div class="form-field mb-0" style="margin-top:12px;">
                            <label class="form-label" for="close-internal-note-${escapeHtml(item.id)}">Interne Notiz</label>
                            <textarea class="form-control" id="close-internal-note-${escapeHtml(item.id)}" rows="4"
                                placeholder="Nur für Administratoren sichtbar">${escapeHtml(item.note || '')}</textarea>
                        </div>
                    </div>
                    <div class="action-panel-footer">
                        <button type="button" class="btn btn-light" data-panel-action="cancel" data-id="${escapeHtml(item.id)}">Abbrechen</button>
                        <button type="button" class="btn btn-primary" data-panel-action="confirm-reopen" data-id="${escapeHtml(item.id)}">Abfahrt wieder öffnen</button>
                    </div>`;
            }
            return `
                <div class="action-panel-body">
                    ${item.sold > 0 ? `
                        <div class="alert alert-warning close-refund-alert">
                            ${icon('info')}
                            <div>
                                <strong>Diese Abfahrt hat ${item.sold} bestätigte Buchungsplatz${item.sold === 1 ? '' : 'e'}.</strong>
                                <div>Beim Schließen kann der Administrator betroffene Buchungen in einem Schritt stornieren und erstatten.</div>
                            </div>
                        </div>
                        <label class="form-field close-refund-option">
                            <input type="checkbox" id="close-refund-${escapeHtml(item.id)}" checked>
                            <span>Betroffene Buchungen beim Schließen dieser Abfahrt stornieren und erstatten</span>
                        </label>
                        <p class="text-muted close-refund-hint mb-0">Wenn Sie dies deaktiviert lassen, können Sie einzelne Buchungen später in der Buchungsliste unten erstatten.</p>` : `
                        <p class="mb-0">Dieser Abfahrt sind derzeit keine bestätigten Buchungen zugewiesen.</p>`}
                    <div class="form-field mb-0" style="margin-top:12px;">
                        <label class="form-label" for="close-internal-note-${escapeHtml(item.id)}">Interne Notiz</label>
                        <textarea class="form-control" id="close-internal-note-${escapeHtml(item.id)}" rows="4"
                            placeholder="Nur für Administratoren sichtbar">${escapeHtml(item.note || '')}</textarea>
                    </div>
                </div>
                <div class="action-panel-footer">
                    <button type="button" class="btn btn-light" data-panel-action="cancel" data-id="${escapeHtml(item.id)}">Abbrechen</button>
                    <button type="button" class="btn btn-danger" data-panel-action="confirm-close" data-id="${escapeHtml(item.id)}">Abfahrt schließen</button>
                </div>`;
        }

        return '';
    }

    function departureBlockHtml(item) {
        const isClosed = item.status === 'closed';
        const actions = [
            { id: 'adjust', label: 'Verfügbare Plätze anpassen', icon: 'equalizer', disabled: isClosed },
            {
                id: 'close',
                label: isClosed ? 'Abfahrt wieder öffnen' : 'Abfahrt schließen',
                icon: isClosed ? 'check' : 'calendar-close',
                danger: !isClosed
            }
        ];

        return `
            <article class="day-departure-block" data-departure-id="${escapeHtml(item.id)}">
                <div class="day-departure-block-head">
                    <div>
                        <strong>${escapeHtml(item.experienceName)}</strong>
                        <div class="text-muted">${escapeHtml(item.time)} – ${escapeHtml(item.returnTime)} · ${escapeHtml(item.boatName)}</div>
                    </div>
                    ${badge(item.status)}
                </div>
                <dl class="day-departure-rows">
                    <div><dt>Online-Platzlimit</dt><dd>${item.onlineLimit}</dd></div>
                    <div><dt>Zugewiesene Plätze</dt><dd>${item.allocated}</dd></div>
                    <div><dt>Verkaufte Plätze</dt><dd>${item.sold}</dd></div>
                    <div><dt>Verbleibende Plätze</dt><dd>${item.remaining}</dd></div>
                </dl>
                ${item.note ? `<div class="alert alert-info close-refund-alert">${icon('info')}<div><strong>Interne Notiz</strong><div>${escapeHtml(item.note)}</div></div></div>` : ''}
                <ul class="action-list">
                    ${actions.map((action) => {
                        const open = isPanelOpen(item.id, action.id);
                        return `
                        <li class="action-item${action.danger ? ' is-danger' : ''}${open ? ' is-open' : ''}${action.disabled ? ' is-disabled' : ''}" data-panel="${action.id}">
                            <button type="button" class="action-toggle${action.danger ? ' is-danger' : ''}"
                                data-toggle-panel="${action.id}" data-id="${escapeHtml(item.id)}"
                                aria-expanded="${open}"${action.disabled ? ' disabled' : ''}>
                                <span class="action-icon">${icon(action.icon)}</span>
                                <span class="action-label">${escapeHtml(action.label)}</span>
                                <span class="action-chevron">${icon('arrow-down')}</span>
                            </button>
                            <div class="action-panel">${open ? actionPanelHtml(item, action.id) : ''}</div>
                        </li>`;
                    }).join('')}
                </ul>
            </article>`;
    }

    function renderModalFooter(items) {
        const footer = document.getElementById('day-departure-modal-footer');
        const detailsId = items.length === 1 ? items[0].id : (activePanel?.id || items[0]?.id || '');
        const detailsPrimary = detailsId
            ? `<a class="btn btn-primary" href="${detailsHref(detailsId)}">${icon('eye')}<span>Details anzeigen</span></a>`
            : '';
        footer.innerHTML = `
            <button type="button" class="btn btn-light" data-modal-close>Schließen</button>
            ${detailsPrimary}`;
    }

    function openDayModal(dateIso) {
        const items = filteredDepartures()
            .filter((item) => item.date === dateIso)
            .sort((a, b) => a.time.localeCompare(b.time));

        modalTitle.textContent = 'Abfahrten';
        modalSubtitle.textContent = `${dayFmt.format(new Date(`${dateIso}T00:00:00`))} · ${activeBoat().boatName}`;

        if (!items.length) {
            modalBody.innerHTML = '<p class="text-muted mb-0">Keine Abfahrten für dieses Boot am ausgewählten Datum.</p>';
        } else {
            modalBody.innerHTML = items.map(departureBlockHtml).join('');
        }
        renderModalFooter(items);
        openModal();
    }

    function refreshOpenModal() {
        if (modal.hidden) return;
        openDayModal(selectedDate);
    }

    function renderCalendar() {
        const year = calendarMonth.getFullYear();
        const month = calendarMonth.getMonth();
        const first = new Date(year, month, 1);
        const startPad = first.getDay(); /* Sunday-first, matching Dhonu */
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const weekdays = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
        const todayIso = toIso(new Date());
        const gridStart = new Date(year, month, 1 - startPad);
        const totalCells = Math.ceil((startPad + daysInMonth) / 7) * 7;

        let cells = '';
        for (let index = 0; index < totalCells; index += 1) {
            const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
            const iso = toIso(date);
            const inMonth = date.getMonth() === month;
            const meta = inMonth ? dayMeta(iso) : { status: null, text: '', allocated: 0 };
            const isSelected = selectedDate === iso;
            const isToday = iso === todayIso;
            const disabled = !inMonth || !meta.status;
            const eventHtml = meta.status
                ? `${meta.allocated
                    ? `<span class="cal-event is-limit">${meta.allocated} zugewiesen</span>`
                    : ''}
                   <span class="cal-event is-${meta.status}">${escapeHtml(meta.text)}</span>`
                : '';

            cells += `
                <button type="button"
                    class="cal-day${!inMonth ? ' is-other' : ''}${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}"
                    data-date="${iso}" ${disabled ? 'disabled' : ''}
                    aria-pressed="${isSelected}"
                    aria-label="${dayFmt.format(date)}${meta.allocated ? `, ${meta.allocated} zugewiesen` : ''}${meta.text ? `, ${meta.text}` : ''}">
                    <span class="cal-day-top"><span class="cal-num">${date.getDate()}</span></span>
                    <span class="cal-events">${eventHtml}</span>
                </button>`;
        }

        document.getElementById('departures-calendar').innerHTML = `
            <div class="cal-toolbar">
                <div class="cal-toolbar-chunk">
                    <div class="cal-nav-group">
                        <button type="button" class="cal-nav" data-cal="prev" aria-label="Vorheriger Monat">${icon('chevron-left')}</button>
                        <button type="button" class="cal-nav" data-cal="next" aria-label="Nächster Monat">${icon('chevron-right')}</button>
                    </div>
                </div>
                <p class="cal-month" aria-live="polite">${monthFmt.format(calendarMonth)}</p>
                <div class="cal-toolbar-chunk" aria-hidden="true"></div>
            </div>
            <div class="cal-scrollgrid">
                <div class="cal-grid">
                    ${weekdays.map((label) => `<span class="cal-wd" aria-hidden="true">${label}</span>`).join('')}
                    ${cells}
                </div>
            </div>
            <ul class="cal-legend">
                <li><span class="dot dot--ok"></span>Verfügbar</li>
                <li><span class="dot dot--few"></span>Begrenzte Plätze</li>
                <li><span class="dot dot--full"></span>Ausverkauft</li>
                <li><span class="dot dot--closed"></span>Geschlossen</li>
            </ul>`;
    }

    function renderListPagination(total, totalPages, start) {
        const host = document.getElementById('departures-list-pagination');
        const meta = document.getElementById('departures-list-pagination-meta');
        const pagesHost = document.getElementById('departures-list-pagination-pages');
        const prevBtn = host.querySelector('[data-page="prev"]');
        const nextBtn = host.querySelector('[data-page="next"]');

        if (!total) {
            host.hidden = true;
            return;
        }

        const end = Math.min(start + PAGE_SIZE, total);
        host.hidden = false;
        meta.textContent = `Zeige ${start + 1}–${end} von ${total}`;
        prevBtn.disabled = listPage <= 1;
        nextBtn.disabled = listPage >= totalPages;

        const pageNumbers = [];
        for (let page = 1; page <= totalPages; page += 1) {
            if (totalPages <= 7 || page === 1 || page === totalPages || Math.abs(page - listPage) <= 1) {
                pageNumbers.push(page);
            } else if (pageNumbers[pageNumbers.length - 1] !== '…') {
                pageNumbers.push('…');
            }
        }

        pagesHost.innerHTML = pageNumbers.map((page) => (
            page === '…'
                ? '<span class="text-muted" aria-hidden="true">…</span>'
                : `<button type="button" class="pagination-page${page === listPage ? ' is-active' : ''}" data-page-number="${page}" aria-label="Seite ${page}"${page === listPage ? ' aria-current="page"' : ''}>${page}</button>`
        )).join('');
    }

    function renderList() {
        const items = filteredDepartures().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
        const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
        if (listPage > totalPages) listPage = totalPages;
        const start = (listPage - 1) * PAGE_SIZE;
        const pageItems = items.slice(start, start + PAGE_SIZE);

        document.getElementById('list-caption').textContent = `${items.length} Abfahrten · ${activeBoat().boatName}`;
        document.getElementById('departures-list-body').innerHTML = pageItems.length
            ? pageItems.map((item) => `
                <tr>
                    <td class="is-sticky-col">
                        <div class="fw-semibold">${escapeHtml(item.experienceName)}</div>
                        <div class="text-muted">${escapeHtml(item.experienceShort)}</div>
                    </td>
                    <td>${escapeHtml(item.boatName)}</td>
                    <td>${escapeHtml(item.operator)}</td>
                    <td>${dayFmt.format(new Date(`${item.date}T00:00:00`))}, ${escapeHtml(item.time)}</td>
                    <td>${escapeHtml(item.returnTime)}</td>
                    <td class="text-end">${item.allocated}</td>
                    <td class="text-end">${item.sold}</td>
                    <td class="text-end">${item.held}</td>
                    <td class="text-end">${item.remaining}</td>
                    <td class="text-end">${item.checkedIn}</td>
                    <td>${badge(item.status)}</td>
                    <td class="text-end">
                        <a class="btn btn-view btn-icon" href="${detailsHref(item.id)}" aria-label="Abfahrtsdetails anzeigen">
                            ${icon('eye')}
                        </a>
                    </td>
                </tr>`).join('')
            : '<tr><td colspan="12" class="table-empty">Keine Abfahrten für dieses Boot und diesen Filter.</td></tr>';
        renderListPagination(items.length, totalPages, start);
    }

    function setView(mode) {
        viewMode = mode;
        document.getElementById('calendar-view').hidden = mode !== 'calendar';
        document.getElementById('list-view').hidden = mode !== 'list';
        document.getElementById('view-calendar').classList.toggle('is-active', mode === 'calendar');
        document.getElementById('view-list').classList.toggle('is-active', mode === 'list');
        if (mode === 'calendar') renderCalendar();
        else renderList();
    }

    function render() {
        fillBoatTabs();
        fillExperienceFilter();
        if (viewMode === 'calendar') renderCalendar();
        else renderList();
    }

    function bindEvents() {
        document.getElementById('boat-tabs').addEventListener('click', (event) => {
            const tab = event.target.closest('[data-boat]');
            if (!tab) return;
            activeBoatId = tab.dataset.boat;
            experienceFilter = activeBoat().experiences[0] || '';
            listPage = 1;
            closeModal();
            render();
        });

        document.getElementById('filter-experience').addEventListener('change', (event) => {
            experienceFilter = event.target.value;
            listPage = 1;
            render();
            if (!modal.hidden) refreshOpenModal();
        });

        document.getElementById('departure-search').addEventListener('input', (event) => {
            searchQuery = event.target.value.trim().toLowerCase();
            listPage = 1;
            render();
        });

        document.getElementById('view-calendar').addEventListener('click', () => setView('calendar'));
        document.getElementById('view-list').addEventListener('click', () => {
            listPage = 1;
            closeModal();
            setView('list');
        });

        document.getElementById('departures-list-pagination').addEventListener('click', (event) => {
            const pageNumber = event.target.closest('[data-page-number]')?.dataset.pageNumber;
            const direction = event.target.closest('[data-page]')?.dataset.page;
            const totalPages = Math.max(1, Math.ceil(filteredDepartures().length / PAGE_SIZE));

            if (pageNumber) listPage = Number(pageNumber);
            else if (direction === 'prev' && listPage > 1) listPage -= 1;
            else if (direction === 'next' && listPage < totalPages) listPage += 1;
            else return;

            renderList();
        });

        document.getElementById('departures-calendar').addEventListener('click', (event) => {
            const nav = event.target.closest('[data-cal]');
            if (nav) {
                const dir = nav.dataset.cal === 'next' ? 1 : -1;
                calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + dir, 1);
                renderCalendar();
                return;
            }
            const day = event.target.closest('[data-date]');
            if (!day || day.disabled) return;
            selectedDate = day.dataset.date;
            activePanel = null;
            renderCalendar();
            openDayModal(selectedDate);
        });

        modal.addEventListener('click', (event) => {
            if (event.target.closest('[data-modal-close]')) {
                closeModal();
                return;
            }

            const toggle = event.target.closest('[data-toggle-panel]');
            if (toggle && !toggle.disabled) {
                const id = toggle.dataset.id;
                const action = toggle.dataset.togglePanel;
                activePanel = isPanelOpen(id, action) ? null : { id, action };
                refreshOpenModal();
                return;
            }

            const panelBtn = event.target.closest('[data-panel-action]');
            if (!panelBtn) return;

            const action = panelBtn.dataset.panelAction;
            const id = panelBtn.dataset.id;

            if (action === 'cancel') {
                activePanel = null;
                refreshOpenModal();
                return;
            }

            if (action === 'save-adjust') {
                const item = getDeparture(id);
                if (!item) return;
                const input = document.getElementById(`adjust-seats-${id}`);
                const value = Number(input?.value);
                const min = item.sold + item.held;
                const max = item.boatCapacity;
                if (!Number.isInteger(value) || value < min || value > max) {
                    showToast(`Zuweisung muss zwischen ${min} und ${max} liegen.`);
                    input?.focus();
                    return;
                }
                item.allocated = value;
                refreshStatus(item);
                saveDeparture(item);
                activePanel = null;
                showToast('Platzzuweisung gespeichert.');
                renderCalendar();
                refreshOpenModal();
                return;
            }

            if (action === 'confirm-close') {
                const item = getDeparture(id);
                if (!item) return;
                const refund = document.getElementById(`close-refund-${id}`);
                const withRefund = Boolean(refund?.checked);
                item.note = document.getElementById(`close-internal-note-${id}`)?.value.trim() || item.note || '';
                item.status = 'closed';
                item.remaining = 0;
                item.closedWithBulkRefund = withRefund;
                saveDeparture(item);
                activePanel = null;
                showToast(withRefund
                    ? 'Abfahrt geschlossen. Betroffene Buchungen zur Stornierung und Erstattung markiert.'
                    : 'Abfahrt geschlossen. Nutzen Sie „Erstatten“ in den Details, wenn Sie bereit sind.');
                renderCalendar();
                refreshOpenModal();
                return;
            }

            if (action === 'confirm-reopen') {
                const item = getDeparture(id);
                if (!item) return;
                item.note = document.getElementById(`close-internal-note-${id}`)?.value.trim() || item.note || '';
                item.status = 'available';
                item.closedWithBulkRefund = false;
                refreshStatus(item);
                saveDeparture(item);
                activePanel = null;
                showToast('Abfahrt wieder geöffnet.');
                renderCalendar();
                refreshOpenModal();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !modal.hidden) closeModal();
        });
    }

    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = USER.name; });
    document.querySelectorAll('[data-user-email]').forEach((el) => { el.textContent = USER.email; });
    bindEvents();
    render();
    document.getElementById('footer-year').textContent = new Date().getFullYear();
})();
