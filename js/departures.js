/* ==========================================================================
   Departures & Availability: boat tabs, calendar and list views
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml } = window.MolofyUI;
    const { BOATS, EXPERIENCES } = window.MolofyCatalog;
    const { STATUS, getDepartures } = window.MolofyDepartures;
    const USER = { name: 'Testbenutzer', email: 'molofy@test.com' };

    const PAGE_SIZE = 10;
    let activeBoatId = BOATS[0].id;
    let viewMode = 'calendar';
    let experienceFilter = '';
    let searchQuery = '';
    let calendarMonth = new Date(2026, 11, 1);
    let selectedDate = '2026-12-13';
    let listPage = 1;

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
        const options = boat.experiences.map((id) =>
            `<option value="${id}"${experienceFilter === id ? ' selected' : ''}>${escapeHtml(EXPERIENCES[id].name)}</option>`).join('');
        select.innerHTML = `<option value="">Alle Erlebnisse auf diesem Boot</option>${options}`;
        if (experienceFilter && !boat.experiences.includes(experienceFilter)) {
            experienceFilter = '';
            select.value = '';
        }
    }

    function dayMeta(dateIso) {
        const items = filteredDepartures().filter((item) => item.date === dateIso);
        if (!items.length) return { status: null, text: '', remaining: 0 };
        if (items.every((item) => item.status === 'closed')) {
            return { status: 'closed', text: 'Geschlossen', remaining: 0 };
        }
        const open = items.filter((item) => item.status !== 'closed');
        const remaining = open.reduce((sum, item) => sum + item.remaining, 0);
        if (remaining === 0) return { status: 'full', text: '0 frei', remaining: 0 };
        if (open.some((item) => item.status === 'limited') || remaining <= 3) {
            return { status: 'few', text: `${remaining} frei`, remaining };
        }
        return { status: 'available', text: `${remaining} frei`, remaining };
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
            const meta = inMonth ? dayMeta(iso) : { status: null, text: '' };
            const isSelected = selectedDate === iso;
            const isToday = iso === todayIso;
            const disabled = !inMonth || !meta.status;
            const eventHtml = meta.status
                ? `<span class="cal-event is-${meta.status}">${escapeHtml(meta.text)}</span>`
                : '';

            cells += `
                <button type="button"
                    class="cal-day${!inMonth ? ' is-other' : ''}${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}"
                    data-date="${iso}" ${disabled ? 'disabled' : ''}
                    aria-pressed="${isSelected}"
                    aria-label="${dayFmt.format(date)}${meta.text ? `, ${meta.text}` : ''}">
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
        renderDayDepartures();
    }

    function renderDayDepartures() {
        const items = filteredDepartures()
            .filter((item) => item.date === selectedDate)
            .sort((a, b) => a.time.localeCompare(b.time));
        document.getElementById('day-departures-title').textContent =
            `Abfahrten · ${dayFmt.format(new Date(`${selectedDate}T00:00:00`))}`;
        const host = document.getElementById('day-departures');
        if (!items.length) {
            host.innerHTML = '<p class="text-muted mb-0">Keine Abfahrten für dieses Boot am ausgewählten Datum.</p>';
            return;
        }
        host.innerHTML = `
            <div class="departure-day-list">
                ${items.map((item) => `
                    <article class="departure-day-card">
                        <div>
                            <strong>${escapeHtml(item.experienceName)}</strong>
                            <div class="text-muted">${escapeHtml(item.time)} – ${escapeHtml(item.returnTime)} · ${escapeHtml(item.boatName)}</div>
                        </div>
                        <div class="departure-day-stats">
                            <span>${item.remaining} verbleibend</span>
                            ${badge(item.status)}
                        </div>
                        <a class="btn btn-view btn-icon" href="${detailsHref(item.id)}" aria-label="Abfahrtsdetails anzeigen">
                            ${icon('eye')}
                        </a>
                    </article>`).join('')}
            </div>`;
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
            renderCalendar();
        });
    }

    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = USER.name; });
    document.querySelectorAll('[data-user-email]').forEach((el) => { el.textContent = USER.email; });
    bindEvents();
    render();
    document.getElementById('footer-year').textContent = new Date().getFullYear();
})();
