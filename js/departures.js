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
    let closingId = null;
    let adjustingId = null;
    let pendingClose = null;

    const modal = document.getElementById('day-departure-modal');
    const modalSubtitle = document.getElementById('day-departure-modal-subtitle');
    const modalBody = document.getElementById('day-departure-modal-body');
    const modalFooter = document.getElementById('day-departure-modal-footer');
    const confirmModal = document.getElementById('confirm-close-modal');
    const confirmTitle = document.getElementById('confirm-close-title');
    const confirmText = document.getElementById('confirm-close-text');
    const confirmSubmit = document.getElementById('confirm-close-submit');
    let sortKey = 'departure';
    let sortDir = 'asc';

    const NUMERIC_SORTS = new Set(['allocated', 'sold', 'held', 'remaining', 'checkedIn']);

    const dayFmt = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: 'short', year: 'numeric' });
    const monthFmt = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });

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

    function closeFormHtml(item) {
        return `
            <div class="day-departure-adjust">
                ${item.sold > 0 ? `
                    <div class="alert alert-warning close-refund-alert mb-0">
                        ${icon('info')}
                        <div>
                            <strong>Diese Abfahrt hat ${item.sold} bestätigte ${item.sold === 1 ? 'Buchungsplatz' : 'Buchungsplätze'}.</strong>
                            <div>Beim Schließen kann der Administrator betroffene Buchungen in einem Schritt stornieren und erstatten.</div>
                        </div>
                    </div>
                    <label class="form-field close-refund-option mb-0">
                        <input type="checkbox" id="close-refund-${escapeHtml(item.id)}" checked>
                        <span>Betroffene Buchungen beim Schließen dieser Abfahrt stornieren und erstatten</span>
                    </label>
                    <p class="text-muted close-refund-hint mb-0">Wenn Sie dies deaktiviert lassen, können Sie einzelne Buchungen später in der Buchungsliste unten erstatten.</p>` : `
                    <p class="mb-0 text-muted">Dieser Abfahrt sind derzeit keine bestätigten Buchungen zugewiesen.</p>`}
                <div class="form-field mb-0">
                    <label class="form-label" for="close-note-${escapeHtml(item.id)}">Interne Notiz</label>
                    <textarea class="form-control" id="close-note-${escapeHtml(item.id)}" rows="3"
                        placeholder="Nur für Administratoren sichtbar">${escapeHtml(item.note || '')}</textarea>
                </div>
                <div class="day-departure-actions">
                    <button type="button" class="btn btn-light" data-day-action="cancel-close" data-id="${escapeHtml(item.id)}">Abbrechen</button>
                    <button type="button" class="btn btn-danger" data-day-action="confirm-close" data-id="${escapeHtml(item.id)}">${icon('calendar-close')}<span>Schließen bestätigen</span></button>
                </div>
            </div>`;
    }

    function adjustSeatsFormHtml(item) {
        const id = escapeHtml(item.id);
        const maxRemaining = Math.max(0, item.boatCapacity - item.sold - item.held);
        return `
            <div class="day-departure-adjust">
                <div class="form-field mb-0">
                    <label class="form-label" for="adjust-remaining-${id}">Verbleibende Plätze</label>
                    <input type="number" class="form-control" id="adjust-remaining-${id}"
                        min="0" max="${maxRemaining}" step="1" value="${item.remaining}">
                    <p class="text-muted close-refund-hint mb-0">Maximal ${maxRemaining} verbleibende Plätze (Bootkapazität: ${item.boatCapacity}, verkauft: ${item.sold}).</p>
                </div>
                <div class="day-departure-actions">
                    <button type="button" class="btn btn-light" data-day-action="cancel-adjust" data-id="${id}">Abbrechen</button>
                    <button type="button" class="btn btn-primary" data-day-action="save-adjust" data-id="${id}">${icon('check')}<span>Speichern</span></button>
                </div>
            </div>`;
    }

    function departureBlockHtml(item) {
        return `
            <article class="day-departure-block">
                <div class="day-departure-block-head">
                    <div>
                        <strong>${escapeHtml(item.experienceName)}</strong>
                        <div class="text-muted">${escapeHtml(item.time)} – ${escapeHtml(item.returnTime)} · ${escapeHtml(item.boatName)}</div>
                    </div>
                    ${badge(item.status)}
                </div>
                <dl class="day-departure-rows">
                    <div><dt>Zugewiesene Plätze</dt><dd>${item.allocated}</dd></div>
                    <div><dt>Verkaufte Plätze</dt><dd>${item.sold}</dd></div>
                    <div><dt>Verbleibende Plätze</dt><dd>${item.remaining}</dd></div>
                </dl>
                ${adjustingId === item.id ? adjustSeatsFormHtml(item) : ''}
                ${closingId === item.id ? closeFormHtml(item) : ''}
            </article>`;
    }

    function openDayModal(dateIso) {
        const items = filteredDepartures()
            .filter((item) => item.date === dateIso)
            .sort((a, b) => a.time.localeCompare(b.time));
        if (!items.length) return;

        const first = items[0];
        const firstId = escapeHtml(first.id);
        const isClosed = first.status === 'closed';
        const adjustBtn = !isClosed && adjustingId !== first.id
            ? `<button type="button" class="btn btn-light" data-day-action="adjust" data-id="${firstId}">${icon('equalizer')}<span>Plätze anpassen</span></button>`
            : '';
        const closeBtn = closingId === first.id ? '' : isClosed
            ? `<button type="button" class="btn btn-primary" data-day-action="reopen" data-id="${firstId}">${icon('check')}<span>Wieder öffnen</span></button>`
            : `<button type="button" class="btn btn-danger" data-day-action="close" data-id="${firstId}">${icon('calendar-close')}<span>Abfahrt schließen</span></button>`;

        modalSubtitle.textContent = `${dayFmt.format(new Date(`${dateIso}T00:00:00`))} · ${activeBoat().boatName}`;
        modalBody.innerHTML = items.map(departureBlockHtml).join('');
        modalFooter.innerHTML = `
            ${adjustBtn}
            ${closeBtn}
            <a class="btn btn-primary" href="${detailsHref(first.id)}">${icon('pencil')}<span>Buchung verwalten</span></a>`;
        modal.hidden = false;
        document.body.classList.add('modal-open');
    }

    function closeDayModal() {
        modal.hidden = true;
        document.body.classList.remove('modal-open');
        closingId = null;
        adjustingId = null;
    }

    function closeConfirmModal() {
        confirmModal.hidden = true;
        document.body.classList.remove('modal-open');
        pendingClose = null;
    }

    function executeConfirmAction() {
        if (!pendingClose) return;
        const { type, id, note, withRefund } = pendingClose;
        const item = getDeparture(id);
        closeConfirmModal();
        if (!item) return;

        if (type === 'reopen') {
            item.status = 'available';
            item.closedWithBulkRefund = false;
            refreshStatus(item);
            saveDeparture(item);
            renderCalendar();
            showToast('Abfahrt wieder geöffnet.');
            return;
        }

        item.note = note;
        item.closedWithBulkRefund = withRefund;
        item.status = 'closed';
        item.remaining = 0;
        saveDeparture(item);
        renderCalendar();
        showToast('Abfahrt für diesen Tag geschlossen.', 'danger');
    }

    function openConfirmModal(config) {
        pendingClose = config;
        closeDayModal();
        confirmTitle.textContent = config.title;
        confirmText.textContent = config.text;
        confirmSubmit.textContent = config.submitLabel;
        confirmSubmit.className = `btn ${config.type === 'reopen' ? 'btn-primary' : 'btn-danger'}`;
        confirmModal.hidden = false;
        document.body.classList.add('modal-open');
    }

    function handleDayAction(action, id) {
        const item = getDeparture(id);
        if (!item) return;

        if (action === 'adjust') {
            adjustingId = id;
            closingId = null;
            openDayModal(selectedDate);
        } else if (action === 'cancel-adjust') {
            adjustingId = null;
            openDayModal(selectedDate);
        } else if (action === 'save-adjust') {
            const input = document.getElementById(`adjust-remaining-${id}`);
            const maxRemaining = Math.max(0, item.boatCapacity - item.sold - item.held);
            const value = Number(input?.value);
            if (!Number.isInteger(value) || value < 0 || value > maxRemaining) {
                showToast(`Verbleibende Plätze müssen zwischen 0 und ${maxRemaining} liegen.`, 'danger');
                return;
            }
            item.allocated = item.sold + item.held + value;
            refreshStatus(item);
            saveDeparture(item);
            adjustingId = null;
            renderCalendar();
            openDayModal(selectedDate);
            showToast('Plätze aktualisiert.');
        } else if (action === 'close') {
            closingId = id;
            adjustingId = null;
            openDayModal(selectedDate);
        } else if (action === 'cancel-close') {
            closingId = null;
            openDayModal(selectedDate);
        } else if (action === 'confirm-close') {
            const withRefund = Boolean(document.getElementById(`close-refund-${id}`)?.checked);
            const note = document.getElementById(`close-note-${id}`)?.value.trim() || '';
            openConfirmModal({
                type: 'close',
                id,
                note,
                withRefund,
                title: 'Abfahrt schließen',
                text: item.sold > 0 && withRefund
                    ? `Möchten Sie diese Abfahrt wirklich schließen und ${item.sold} gebuchte ${item.sold === 1 ? 'Platz' : 'Plätze'} stornieren und erstatten?`
                    : 'Möchten Sie diese Abfahrt für diesen Tag wirklich schließen?',
                submitLabel: 'Abfahrt schließen'
            });
        } else if (action === 'reopen') {
            openConfirmModal({
                type: 'reopen',
                id,
                title: 'Abfahrt wirklich wieder öffnen?',
                text: 'Möchten Sie diese Abfahrt wieder für Buchungen öffnen?',
                submitLabel: 'wieder öffnen'
            });
        }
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

    function sortValue(item, key) {
        if (key === 'departure') return `${item.date}T${item.time}`;
        if (key === 'returnTime') return item.returnTime;
        if (key === 'operator') return item.operator;
        if (key === 'experience') return item.experienceName;
        if (key === 'boat') return item.boatName;
        if (key === 'status') return (STATUS[item.status] || STATUS.available).label;
        return Number(item[key] ?? 0);
    }

    function compareDepartures(a, b) {
        const av = sortValue(a, sortKey);
        const bv = sortValue(b, sortKey);
        let diff = typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv), 'de');
        if (diff === 0) diff = `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`);
        return sortDir === 'asc' ? diff : -diff;
    }

    function syncSortHeaders() {
        document.querySelectorAll('#list-view [data-sort]').forEach((btn) => {
            const th = btn.closest('th');
            const active = btn.dataset.sort === sortKey;
            btn.classList.toggle('is-sorted', active);
            btn.dataset.dir = active ? sortDir : '';
            if (th) th.setAttribute('aria-sort', active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
        });
    }

    function renderList() {
        const items = filteredDepartures().sort(compareDepartures);
        const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
        if (listPage > totalPages) listPage = totalPages;
        const start = (listPage - 1) * PAGE_SIZE;
        const pageItems = items.slice(start, start + PAGE_SIZE);

        syncSortHeaders();
        document.getElementById('list-caption').textContent = `${items.length} Abfahrten · ${activeBoat().boatName}`;
        document.getElementById('departures-list-body').innerHTML = pageItems.length
            ? pageItems.map((item) => `
                <tr>
                    <td>${escapeHtml(item.operator)}</td>
                    <td>${dayFmt.format(new Date(`${item.date}T00:00:00`))}, ${escapeHtml(item.time)}</td>
                    <td>${escapeHtml(item.returnTime)}</td>
                    <td class="text-end">${item.allocated}</td>
                    <td class="text-end">${item.sold}</td>
                    <td class="text-end">${item.held}</td>
                    <td class="text-end">${item.remaining}</td>
                    <td class="text-end">${item.checkedIn}</td>
                    <td>${badge(item.status)}</td>
                    <td>
                        <div class="fw-semibold">${escapeHtml(item.experienceName)}</div>
                        <div class="text-muted">${escapeHtml(item.experienceShort)}</div>
                    </td>
                    <td>${escapeHtml(item.boatName)}</td>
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
            render();
        });

        document.getElementById('filter-experience').addEventListener('change', (event) => {
            experienceFilter = event.target.value;
            listPage = 1;
            render();
        });

        document.getElementById('departure-search').addEventListener('input', (event) => {
            searchQuery = event.target.value.trim().toLowerCase();
            listPage = 1;
            render();
        });

        document.getElementById('view-calendar').addEventListener('click', () => setView('calendar'));
        document.getElementById('view-list').addEventListener('click', () => {
            listPage = 1;
            setView('list');
        });

        document.getElementById('list-view').addEventListener('click', (event) => {
            const sortBtn = event.target.closest('[data-sort]');
            if (!sortBtn) return;
            const key = sortBtn.dataset.sort;
            if (sortKey === key) {
                sortDir = sortDir === 'asc' ? 'desc' : 'asc';
            } else {
                sortKey = key;
                sortDir = NUMERIC_SORTS.has(key) ? 'desc' : 'asc';
            }
            listPage = 1;
            renderList();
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
            closingId = null;
            adjustingId = null;
            renderCalendar();
            openDayModal(selectedDate);
        });

        modal.addEventListener('click', (event) => {
            if (event.target.closest('[data-modal-close]')) {
                closeDayModal();
                return;
            }
            const btn = event.target.closest('[data-day-action]');
            if (btn && !btn.disabled) handleDayAction(btn.dataset.dayAction, btn.dataset.id);
        });

        confirmModal.addEventListener('click', (event) => {
            if (event.target.closest('[data-confirm-cancel]')) {
                closeConfirmModal();
                return;
            }
            if (event.target.closest('#confirm-close-submit')) {
                executeConfirmAction();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape') return;
            if (!confirmModal.hidden) closeConfirmModal();
            else if (!modal.hidden) closeDayModal();
        });

    }

    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = USER.name; });
    document.querySelectorAll('[data-user-email]').forEach((el) => { el.textContent = USER.email; });
    bindEvents();
    render();
    document.getElementById('footer-year').textContent = new Date().getFullYear();
})();
