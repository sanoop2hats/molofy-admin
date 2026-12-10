/* ==========================================================================
   Departures & Availability: boat tabs, calendar/list and departure details
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;
    const { BOATS, EXPERIENCES } = window.MolofyCatalog;
    const USER = { name: 'Test User', email: 'molofy@test.com' };

    const STATUS = {
        available: { label: 'Available', tone: 'success' },
        limited: { label: 'Limited seats', tone: 'warning' },
        soldout: { label: 'Sold out', tone: 'danger' },
        closed: { label: 'Closed', tone: 'muted' }
    };

    /* Deterministic mock seed so refreshes stay stable. */
    function hash(value) {
        let total = 0;
        const text = String(value);
        for (let i = 0; i < text.length; i += 1) total = (total * 31 + text.charCodeAt(i)) >>> 0;
        return total;
    }

    function buildDepartures() {
        const start = new Date('2026-12-01T00:00:00');
        const items = [];
        BOATS.forEach((boat) => {
            for (let day = 0; day < 45; day += 1) {
                const date = new Date(start);
                date.setDate(start.getDate() + day);
                const iso = date.toISOString().slice(0, 10);
                const weekday = date.getDay();
                boat.experiences.forEach((experienceId) => {
                    const experience = EXPERIENCES[experienceId];
                    const seed = hash(`${boat.id}|${iso}|${experienceId}`);
                    const closed = weekday === 0 || (seed % 17 === 0);
                    /* Calendar availability uses the experience online seat limit, not full boat capacity. */
                    const allocated = Math.min(experience.onlineLimit || boat.capacity, boat.capacity);
                    const sold = closed ? 0 : seed % (allocated + 1);
                    const held = closed || sold === allocated ? 0 : Math.min(seed % 3, allocated - sold);
                    const remaining = Math.max(allocated - sold - held, 0);
                    const limitedThreshold = Math.max(1, Math.min(3, Math.ceil(allocated * 0.15)));
                    let status = 'available';
                    if (closed) status = 'closed';
                    else if (remaining === 0) status = 'soldout';
                    else if (remaining <= limitedThreshold) status = 'limited';
                    items.push({
                        id: `${boat.id}-${iso}-${experienceId}`,
                        boatId: boat.id,
                        boatName: boat.boatName,
                        boatType: boat.boatType,
                        boatCapacity: boat.capacity,
                        onlineLimit: allocated,
                        operator: boat.operator,
                        experienceId,
                        experienceName: experience.name,
                        experienceShort: experience.short,
                        date: iso,
                        time: experience.time,
                        returnTime: experience.returnTime,
                        allocated,
                        sold,
                        held,
                        remaining,
                        checkedIn: Math.min(sold, seed % (sold + 1)),
                        status
                    });
                });
            }
        });
        return items;
    }

    const DEPARTURES = buildDepartures();
    const PAGE_SIZE = 10;
    let activeBoatId = BOATS[0].id;
    let viewMode = 'calendar';
    let experienceFilter = '';
    let searchQuery = '';
    let calendarMonth = new Date(2026, 11, 1);
    let selectedDate = '2026-12-13';
    let selectedDepartureId = null;
    let activeAction = null;
    let listPage = 1;
    const modal = document.getElementById('departure-modal');
    const modalBody = document.getElementById('departure-modal-body');

    const dayFmt = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });

    function activeBoat() {
        return BOATS.find((boat) => boat.id === activeBoatId);
    }

    function filteredDepartures() {
        return DEPARTURES.filter((item) => {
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
        select.innerHTML = `<option value="">All experiences on this boat</option>${options}`;
        if (experienceFilter && !boat.experiences.includes(experienceFilter)) {
            experienceFilter = '';
            select.value = '';
        }
    }

    function dayMeta(dateIso) {
        const items = filteredDepartures().filter((item) => item.date === dateIso);
        if (!items.length) return { status: null, text: '', remaining: 0 };
        if (items.every((item) => item.status === 'closed')) {
            return { status: 'closed', text: 'Closed', remaining: 0 };
        }
        const open = items.filter((item) => item.status !== 'closed');
        const remaining = open.reduce((sum, item) => sum + item.remaining, 0);
        if (remaining === 0) return { status: 'full', text: '0 free', remaining: 0 };
        if (open.some((item) => item.status === 'limited') || remaining <= 3) {
            return { status: 'few', text: `${remaining} free`, remaining };
        }
        return { status: 'available', text: `${remaining} free`, remaining };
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
        const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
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
                        <button type="button" class="cal-nav" data-cal="prev" aria-label="Previous month">${icon('chevron-left')}</button>
                        <button type="button" class="cal-nav" data-cal="next" aria-label="Next month">${icon('chevron-right')}</button>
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
                <li><span class="dot dot--ok"></span>Available</li>
                <li><span class="dot dot--few"></span>Limited seats</li>
                <li><span class="dot dot--full"></span>Sold out</li>
                <li><span class="dot dot--closed"></span>Closed</li>
            </ul>`;
        renderDayDepartures();
    }

    function renderDayDepartures() {
        const items = filteredDepartures()
            .filter((item) => item.date === selectedDate)
            .sort((a, b) => a.time.localeCompare(b.time));
        document.getElementById('day-departures-title').textContent =
            `Departures · ${dayFmt.format(new Date(`${selectedDate}T00:00:00`))}`;
        const host = document.getElementById('day-departures');
        if (!items.length) {
            host.innerHTML = '<p class="text-muted mb-0">No departures for this boat on the selected date.</p>';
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
                            <span>${item.remaining} remaining</span>
                            ${badge(item.status)}
                        </div>
                        <button type="button" class="btn btn-light" data-open-departure="${item.id}">View details</button>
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
        meta.textContent = `Showing ${start + 1}–${end} of ${total}`;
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
                : `<button type="button" class="pagination-page${page === listPage ? ' is-active' : ''}" data-page-number="${page}" aria-label="Page ${page}"${page === listPage ? ' aria-current="page"' : ''}>${page}</button>`
        )).join('');
    }

    function renderList() {
        const items = filteredDepartures().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
        const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
        if (listPage > totalPages) listPage = totalPages;
        const start = (listPage - 1) * PAGE_SIZE;
        const pageItems = items.slice(start, start + PAGE_SIZE);

        document.getElementById('list-caption').textContent = `${items.length} departures · ${activeBoat().boatName}`;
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
                        <button type="button" class="btn btn-view btn-icon" data-open-departure="${item.id}" aria-label="View departure details">
                            ${icon('eye')}
                        </button>
                    </td>
                </tr>`).join('')
            : '<tr><td colspan="12" class="table-empty">No departures for this boat and filter.</td></tr>';
        renderListPagination(items.length, totalPages, start);
    }

    function closeModal() {
        selectedDepartureId = null;
        activeAction = null;
        modal.hidden = true;
        document.body.classList.remove('modal-open');
    }

    function openModal() {
        modal.hidden = false;
        document.body.classList.add('modal-open');
    }

    function actionPanelHtml(item) {
        if (activeAction === 'adjust') {
            const min = item.sold + item.held;
            const max = item.boatCapacity;
            return `
                <div class="action-panel-body">
                    <p class="text-muted">Availability starts from the experience online seat limit (${item.onlineLimit}). You cannot go below sold or held seats (${min}) or above boat capacity (${max}).</p>
                    <div class="form-field mb-0">
                        <label class="form-label" for="adjust-seats">Allocated seats *</label>
                        <input type="number" class="form-control" id="adjust-seats" min="${min}" max="${max}" value="${item.allocated}">
                    </div>
                </div>
                <div class="action-panel-footer">
                    <button type="button" class="btn btn-light" data-panel-action="cancel">Cancel</button>
                    <button type="button" class="btn btn-primary" data-panel-action="save-adjust">Save allocation</button>
                </div>`;
        }

        if (activeAction === 'boarding') {
            return `
                <div class="action-panel-body">
                    <div class="detail-box" style="margin:0;">
                        <dl class="summary-rows">
                            <div><dt>Sold seats</dt><dd>${item.sold}</dd></div>
                            <div><dt>Checked in</dt><dd>${item.checkedIn}</dd></div>
                            <div><dt>Still to board</dt><dd>${Math.max(item.sold - item.checkedIn, 0)}</dd></div>
                            <div><dt>Boarding progress</dt><dd>${item.sold ? Math.round((item.checkedIn / item.sold) * 100) : 0}%</dd></div>
                        </dl>
                    </div>
                    <p class="text-muted mb-0" style="margin-top:12px;">A separate passenger manifest is not included. Use View bookings for ticket quantities.</p>
                </div>
                <div class="action-panel-footer">
                    <button type="button" class="btn btn-light" data-panel-action="cancel">Close</button>
                    <a class="btn btn-primary" href="bookings.html">Open bookings</a>
                </div>`;
        }

        if (activeAction === 'close') {
            if (item.status === 'closed') {
                return `
                    <div class="action-panel-body">
                        <p class="mb-0">Reopen this departure so guests can book remaining seats again.</p>
                    </div>
                    <div class="action-panel-footer">
                        <button type="button" class="btn btn-light" data-panel-action="cancel">Cancel</button>
                        <button type="button" class="btn btn-primary" data-panel-action="confirm-reopen">Reopen departure</button>
                    </div>`;
            }
            return `
                <div class="action-panel-body">
                    ${item.sold > 0 ? `
                        <div class="alert alert-warning" style="margin-top:0;">
                            ${icon('info')}
                            <div>
                                <strong>This departure has ${item.sold} confirmed booking seat${item.sold === 1 ? '' : 's'}.</strong>
                                <div>Closing it should allow the administrator to cancel and refund affected bookings in one step.</div>
                            </div>
                        </div>
                        <label class="form-field" style="display:flex;gap:8px;align-items:flex-start;">
                            <input type="checkbox" id="close-refund" checked>
                            <span>Cancel and refund affected bookings when closing this departure</span>
                        </label>` : `
                        <p class="mb-0">No confirmed bookings are currently assigned to this departure.</p>`}
                </div>
                <div class="action-panel-footer">
                    <button type="button" class="btn btn-light" data-panel-action="cancel">Cancel</button>
                    <button type="button" class="btn btn-danger" data-panel-action="confirm-close">Close departure</button>
                </div>`;
        }

        return '';
    }

    function renderDepartureDetails(id, keepAction) {
        const item = DEPARTURES.find((departure) => departure.id === id);
        if (!item) {
            closeModal();
            return;
        }
        selectedDepartureId = id;
        if (!keepAction) activeAction = null;

        document.getElementById('departure-modal-title').textContent = 'Departure details';
        document.getElementById('departure-modal-subtitle').textContent =
            `${item.experienceName} · ${item.time} – ${item.returnTime}`;

        const actions = [
            { id: 'adjust', label: 'Adjust available seats', icon: 'equalizer' },
            { id: 'bookings', label: 'View bookings', icon: 'ticket', href: 'bookings.html' },
            { id: 'boarding', label: 'View boarding status', icon: 'qr-code' },
            { id: 'close', label: item.status === 'closed' ? 'Reopen departure' : 'Close departure', icon: item.status === 'closed' ? 'check' : 'calendar-close', danger: item.status !== 'closed' }
        ];

        modalBody.innerHTML = `
            <div class="kpi-grid departure-kpi-grid">
                <div class="kpi"><div class="kpi-body"><span class="kpi-label">Online seat limit</span><p class="kpi-value">${item.onlineLimit}</p></div></div>
                <div class="kpi"><div class="kpi-body"><span class="kpi-label">Allocated seats</span><p class="kpi-value">${item.allocated}</p></div></div>
                <div class="kpi"><div class="kpi-body"><span class="kpi-label">Sold seats</span><p class="kpi-value">${item.sold}</p></div></div>
                <div class="kpi"><div class="kpi-body"><span class="kpi-label">Remaining seats</span><p class="kpi-value">${item.remaining}</p></div></div>
            </div>
            <div class="seat-chips">
                <span class="seat-chip is-sold">Sold: ${item.sold}</span>
                <span class="seat-chip is-held">Held: ${item.held}</span>
                <span class="seat-chip is-remaining">Remaining: ${item.remaining}</span>
            </div>

            <div class="departure-meta">
                <dl class="summary-rows">
                    ${[
                        ['Boat', escapeHtml(item.boatName)],
                        ['Boat capacity', `${item.boatCapacity} guests`],
                        ['Online seat limit', `${item.onlineLimit} seats`],
                        ['Operator / Provider', escapeHtml(item.operator)],
                        ['Departure date', dayFmt.format(new Date(`${item.date}T00:00:00`))],
                        ['Departure status', badge(item.status)],
                        ['Guests checked in', String(item.checkedIn)]
                    ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}
                </dl>
            </div>

            <section class="departure-actions">
                <h5 class="section-title">Departure actions</h5>
                <ul class="action-list">
                    ${actions.map((action) => `
                        <li class="action-item${action.danger ? ' is-danger' : ''}${activeAction === action.id ? ' is-open' : ''}" data-panel="${action.id}">
                            ${action.href ? `
                                <a class="action-toggle" href="${action.href}">
                                    <span class="action-icon">${icon(action.icon)}</span>
                                    <span class="action-label">${escapeHtml(action.label)}</span>
                                </a>` : `
                                <button type="button" class="action-toggle${action.danger ? ' is-danger' : ''}" data-departure-action="${action.id}" aria-expanded="${activeAction === action.id}">
                                    <span class="action-icon">${icon(action.icon)}</span>
                                    <span class="action-label">${escapeHtml(action.label)}</span>
                                    <span class="action-chevron">${icon('arrow-down')}</span>
                                </button>
                                <div class="action-panel">${activeAction === action.id ? actionPanelHtml(item) : ''}</div>`}
                        </li>`).join('')}
                </ul>
            </section>`;
        openModal();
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
        if (selectedDepartureId) {
            const stillVisible = DEPARTURES.find((item) => item.id === selectedDepartureId && item.boatId === activeBoatId);
            if (stillVisible) renderDepartureDetails(selectedDepartureId, true);
            else closeModal();
        }
    }

    function bindEvents() {
        document.getElementById('boat-tabs').addEventListener('click', (event) => {
            const tab = event.target.closest('[data-boat]');
            if (!tab) return;
            activeBoatId = tab.dataset.boat;
            listPage = 1;
            closeModal();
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

        document.body.addEventListener('click', (event) => {
            const openBtn = event.target.closest('[data-open-departure]');
            if (openBtn) {
                renderDepartureDetails(openBtn.dataset.openDeparture);
                return;
            }

            if (event.target.closest('[data-modal-close]')) {
                closeModal();
                return;
            }

            const actionBtn = event.target.closest('[data-departure-action]');
            if (actionBtn && selectedDepartureId) {
                const nextAction = actionBtn.dataset.departureAction;
                activeAction = activeAction === nextAction ? null : nextAction;
                renderDepartureDetails(selectedDepartureId, true);
                return;
            }

            const panelBtn = event.target.closest('[data-panel-action]');
            if (!panelBtn || !selectedDepartureId) return;
            const item = DEPARTURES.find((departure) => departure.id === selectedDepartureId);
            if (!item) return;
            const action = panelBtn.dataset.panelAction;

            if (action === 'cancel') {
                activeAction = null;
                renderDepartureDetails(item.id, true);
                return;
            }

            if (action === 'save-adjust') {
                const value = Number(document.getElementById('adjust-seats').value);
                const min = item.sold + item.held;
                const max = item.boatCapacity;
                if (!Number.isFinite(value) || value < min) {
                    showToast(`Allocation cannot go below sold and held seats (${min}).`);
                    return;
                }
                if (value > max) {
                    showToast(`Allocation cannot exceed boat capacity (${max}).`);
                    return;
                }
                item.allocated = value;
                item.remaining = Math.max(item.allocated - item.sold - item.held, 0);
                const limitedThreshold = Math.max(1, Math.min(3, Math.ceil(item.allocated * 0.15)));
                if (item.status !== 'closed') {
                    item.status = item.remaining === 0 ? 'soldout' : item.remaining <= limitedThreshold ? 'limited' : 'available';
                }
                activeAction = null;
                showToast('Seat allocation updated.');
                render();
                renderDepartureDetails(item.id, true);
                return;
            }

            if (action === 'confirm-reopen') {
                item.status = item.remaining === 0 ? 'soldout' : item.remaining <= 3 ? 'limited' : 'available';
                activeAction = null;
                showToast('Departure reopened.');
                render();
                renderDepartureDetails(item.id, true);
                return;
            }

            if (action === 'confirm-close') {
                const refund = document.getElementById('close-refund');
                item.status = 'closed';
                activeAction = null;
                showToast(refund && refund.checked
                    ? 'Departure closed. Affected bookings marked for cancel and refund.'
                    : 'Departure closed.');
                render();
                renderDepartureDetails(item.id, true);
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
