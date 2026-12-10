/* ==========================================================================
   Departure details page: seats summary, actions and booking list
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;
    const { EXPERIENCES, operatorName } = window.MolofyCatalog;
    const { STATUS, getDeparture, saveDeparture, refreshStatus } = window.MolofyDepartures;

    const USER = { name: 'Test User', email: 'molofy@test.com' };
    const DEPOSIT_RATE = 0.1;
    const PAGE_SIZE = 10;
    const GUEST_NAMES = [
        'Anna Müller', 'Peter Weber', 'Laura Bianchi', 'Jonas Keller', 'Sophie Martin',
        'Marco Rossi', 'Elena Fischer', 'Thomas Braun', 'Giulia Conti', 'Hans Richter',
        'Clara Novak', 'Luca Esposito', 'Mia Hofmann', 'Paul Schneider', 'Sara Greco',
        'Felix Wagner', 'Nina Becker', 'Andrea Colombo', 'Emma Schulz', 'David Klein'
    ];
    const BOOKING_STATUSES = {
        confirmed: { label: 'Confirmed', tone: 'info' },
        completed: { label: 'Completed', tone: 'success' },
        'cancelled-late': { label: 'Cancelled', tone: 'danger' },
        'refunded-free': { label: 'Refunded', tone: 'secondary' },
        'refunded-weather': { label: 'Refunded (weather)', tone: 'primary' }
    };

    const root = document.getElementById('departure-details-root');
    const dayFmt = new Intl.DateTimeFormat('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric'
    });
    const money = new Intl.NumberFormat('en-IE', {
        style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0
    });

    const BOOKING_OVERRIDES_KEY = 'molofy-departure-booking-overrides';

    let activeAction = null;
    let departureId = new URLSearchParams(window.location.search).get('id') || '';
    let tableSearch = '';
    let currentPage = 1;
    let departureBookings = [];
    let activeDeparture = null;

    function badge(statusKey) {
        const status = STATUS[statusKey] || STATUS.available;
        return `<span class="badge tone-${status.tone}">${escapeHtml(status.label)}</span>`;
    }

    function hash(value) {
        let total = 0;
        const text = String(value);
        for (let i = 0; i < text.length; i += 1) total = (total * 31 + text.charCodeAt(i)) >>> 0;
        return total;
    }

    function formatDate(iso) {
        return dayFmt.format(new Date(`${iso}T00:00:00`));
    }

    function plural(count, word) {
        return `${count} ${word}${count === 1 ? '' : 's'}`;
    }

    function isRefundedStatus(status) {
        return String(status || '').startsWith('refunded') || status === 'cancelled-late';
    }

    function canRefundBooking(booking, departure) {
        return Boolean(departure)
            && departure.status === 'closed'
            && !isRefundedStatus(booking.status)
            && Number(booking.refund || 0) <= 0;
    }

    function refundableBookings(departure) {
        if (!departure || departure.status !== 'closed') return [];
        return departureBookings.filter((booking) => canRefundBooking(booking, departure));
    }

    function canRefundAll(departure) {
        return refundableBookings(departure).length > 0;
    }

    function readBookingOverrides() {
        try {
            return JSON.parse(sessionStorage.getItem(BOOKING_OVERRIDES_KEY) || '{}');
        } catch (e) {
            return {};
        }
    }

    function writeBookingOverrides(overrides) {
        sessionStorage.setItem(BOOKING_OVERRIDES_KEY, JSON.stringify(overrides));
    }

    function saveBookingOverride(ref, patch) {
        const overrides = readBookingOverrides();
        overrides[ref] = Object.assign({}, overrides[ref] || {}, patch);
        writeBookingOverrides(overrides);
    }

    function applyBookingOverrides(bookings) {
        const overrides = readBookingOverrides();
        return bookings.map((booking) => (
            overrides[booking.ref] ? Object.assign({}, booking, overrides[booking.ref]) : booking
        ));
    }

    function refundBooking(booking) {
        const patch = {
            status: 'refunded-free',
            refund: booking.deposit
        };
        Object.assign(booking, patch);
        saveBookingOverride(booking.ref, patch);
        return booking;
    }

    function refundBookings(bookings) {
        bookings.forEach((booking) => {
            if (!isRefundedStatus(booking.status)) refundBooking(booking);
        });
    }

    function buildBookings(item) {
        if (!item.sold) return [];

        const experience = EXPERIENCES[item.experienceId];
        const todayIso = new Date().toISOString().slice(0, 10);
        const bookings = [];
        let remainingGuests = item.sold;
        let index = 0;

        while (remainingGuests > 0 && index < 40) {
            const seed = hash(`${item.id}|booking|${index}`);
            const party = Math.min(remainingGuests, 1 + (seed % 4));
            const children = party > 1 && seed % 3 === 0 ? Math.min(party - 1, 1 + (seed % 2)) : 0;
            const adults = party - children;
            const value = adults * experience.priceAdult + children * experience.priceChild;
            const deposit = Math.round(value * DEPOSIT_RATE);
            let status = 'confirmed';
            if (item.date < todayIso) status = seed % 11 === 0 ? 'cancelled-late' : 'completed';
            else if (seed % 13 === 0) status = 'refunded-free';
            else if (seed % 17 === 0) status = 'refunded-weather';

            bookings.push({
                ref: `MLF-${item.date.slice(0, 4)}-${String(1000 + (seed % 9000)).padStart(4, '0')}`,
                guest: GUEST_NAMES[seed % GUEST_NAMES.length],
                date: item.date,
                operator: item.operator,
                experienceName: item.experienceName,
                adults,
                children,
                value,
                deposit,
                refund: status.startsWith('refunded') ? deposit : 0,
                status
            });

            remainingGuests -= party;
            index += 1;
        }

        return applyBookingOverrides(bookings);
    }

    function filteredBookings() {
        if (!tableSearch) return departureBookings;
        return departureBookings.filter((booking) => {
            const statusLabel = BOOKING_STATUSES[booking.status].label;
            const haystack = [
                booking.ref, booking.guest, booking.experienceName, operatorName(booking.operator),
                booking.status, statusLabel, booking.date
            ].join(' ').toLowerCase();
            return haystack.includes(tableSearch);
        });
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
                        <div class="alert alert-warning close-refund-alert">
                            ${icon('info')}
                            <div>
                                <strong>This departure has ${item.sold} confirmed booking seat${item.sold === 1 ? '' : 's'}.</strong>
                                <div>Closing it should allow the administrator to cancel and refund affected bookings in one step.</div>
                            </div>
                        </div>
                        <label class="form-field close-refund-option">
                            <input type="checkbox" id="close-refund" checked>
                            <span>Cancel and refund affected bookings when closing this departure</span>
                        </label>
                        <p class="text-muted close-refund-hint mb-0">If you leave this unchecked, you can refund individual bookings later from the booking list below.</p>` : `
                        <p class="mb-0">No confirmed bookings are currently assigned to this departure.</p>`}
                </div>
                <div class="action-panel-footer">
                    <button type="button" class="btn btn-light" data-panel-action="cancel">Cancel</button>
                    <button type="button" class="btn btn-danger" data-panel-action="confirm-close">Close departure</button>
                </div>`;
        }

        return '';
    }

    function renderNotFound() {
        document.getElementById('page-subtitle').textContent = 'This departure could not be found.';
        document.getElementById('breadcrumb-label').textContent = 'Not found';
        root.innerHTML = `
            <section class="card">
                <div class="card-body">
                    <p class="mb-3">No departure matches this link.</p>
                    <a class="btn btn-primary" href="departures.html">Back to departures</a>
                </div>
            </section>`;
    }

    function render() {
        const item = getDeparture(departureId);
        if (!item) {
            renderNotFound();
            return;
        }

        document.title = `${item.experienceShort} · ${item.date} | Molofy Admin`;
        document.getElementById('page-subtitle').textContent =
            `${item.experienceName} · ${item.time} – ${item.returnTime}`;
        document.getElementById('breadcrumb-label').textContent =
            dayFmt.format(new Date(`${item.date}T00:00:00`));

        const actions = [
            { id: 'adjust', label: 'Adjust available seats', icon: 'equalizer' },
            {
                id: 'close',
                label: item.status === 'closed' ? 'Reopen departure' : 'Close departure',
                icon: item.status === 'closed' ? 'check' : 'calendar-close',
                danger: item.status !== 'closed'
            }
        ];

        const stillToBoard = Math.max(item.sold - item.checkedIn, 0);
        const boardingProgress = item.sold ? Math.round((item.checkedIn / item.sold) * 100) : 0;
        activeDeparture = item;
        departureBookings = buildBookings(item);

        root.innerHTML = `
            <section class="card departure-details-card">
                <div class="card-header">
                    <div>
                        <h4 class="card-title">Departure details</h4>
                        <p class="text-muted mb-0">${escapeHtml(item.experienceName)} · ${escapeHtml(item.time)} – ${escapeHtml(item.returnTime)}</p>
                    </div>
                    <a class="btn btn-light" href="departures.html">Back to list</a>
                </div>
                <div class="card-body">
                    <div class="kpi-grid departure-kpi-grid">
                        ${[
                            { label: 'Online seat limit', value: item.onlineLimit, icon: 'ticket', tone: 'primary' },
                            { label: 'Allocated seats', value: item.allocated, icon: 'equalizer', tone: 'info' },
                            { label: 'Sold seats', value: item.sold, icon: 'check', tone: 'success' },
                            { label: 'Remaining seats', value: item.remaining, icon: 'calendar', tone: 'secondary' }
                        ].map((kpi) => `
                            <div class="kpi">
                                <span class="kpi-icon tone-${kpi.tone}">${icon(kpi.icon)}</span>
                                <div class="kpi-body">
                                    <span class="kpi-label">${escapeHtml(kpi.label)}</span>
                                    <p class="kpi-value">${kpi.value}</p>
                                </div>
                            </div>`).join('')}
                    </div>
                    <div class="seat-chips">
                        <span class="seat-chip is-sold">Sold: ${item.sold}</span>
                        <span class="seat-chip is-held">Held: ${item.held}</span>
                        <span class="seat-chip is-remaining">Remaining: ${item.remaining}</span>
                    </div>

                    <div class="details-grid departure-meta-grid">
                        <article class="card detail-card">
                            <div class="card-header">
                                <h5 class="card-title">Departure info</h5>
                            </div>
                            <div class="card-body">
                                <dl class="detail-rows">
                                    ${[
                                        ['Boat', escapeHtml(item.boatName)],
                                        ['Boat capacity', `${item.boatCapacity} guests`],
                                        ['Online seat limit', `${item.onlineLimit} seats`],
                                        ['Operator / Provider', escapeHtml(operatorName(item.operator))],
                                        ['Departure date', dayFmt.format(new Date(`${item.date}T00:00:00`))],
                                        ['Departure status', badge(item.status)]
                                    ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}
                                </dl>
                            </div>
                        </article>
                        <article class="card detail-card">
                            <div class="card-header">
                                <h5 class="card-title">Boarding status</h5>
                            </div>
                            <div class="card-body">
                                <dl class="detail-rows">
                                    ${[
                                        ['Sold seats', String(item.sold)],
                                        ['Guests checked in', String(item.checkedIn)],
                                        ['Still to board', String(stillToBoard)],
                                        ['Boarding progress', `${boardingProgress}%`]
                                    ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}
                                </dl>
                                <p class="text-muted departure-boarding-note">A separate passenger manifest is not included in this view.</p>
                            </div>
                        </article>
                    </div>

                    <section class="departure-actions">
                        <h5 class="section-title">Departure actions</h5>
                        <ul class="action-list">
                            ${actions.map((action) => `
                                <li class="action-item${action.danger ? ' is-danger' : ''}${activeAction === action.id ? ' is-open' : ''}" data-panel="${action.id}">
                                    <button type="button" class="action-toggle${action.danger ? ' is-danger' : ''}" data-departure-action="${action.id}" aria-expanded="${activeAction === action.id}">
                                        <span class="action-icon">${icon(action.icon)}</span>
                                        <span class="action-label">${escapeHtml(action.label)}</span>
                                        <span class="action-chevron">${icon('arrow-down')}</span>
                                    </button>
                                    <div class="action-panel">${activeAction === action.id ? actionPanelHtml(item) : ''}</div>
                                </li>`).join('')}
                        </ul>
                    </section>
                </div>
            </section>

            <section class="card departure-bookings-card" id="departure-bookings" aria-labelledby="departure-bookings-title">
                <div class="card-header bookings-table-header">
                    <div class="bookings-table-heading">
                        <h4 class="card-title" id="departure-bookings-title">Booking list</h4>
                        <span class="text-muted" id="departure-bookings-caption"></span>
                    </div>
                    <div class="departure-bookings-toolbar">
                        ${canRefundAll(item) ? `
                            <button type="button" class="btn btn-primary" data-refund-all-bookings>
                                ${icon('arrow-go-back')}
                                <span>Refund all</span>
                            </button>` : ''}
                        <div class="form-field table-search mb-0">
                            <label class="visually-hidden" for="departure-booking-search">Search bookings</label>
                            <input type="search" class="form-control" id="departure-booking-search"
                                placeholder="Search booking reference, guest…" autocomplete="off"
                                value="${escapeHtml(tableSearch)}">
                        </div>
                    </div>
                </div>
                <div class="table-responsive bookings-table">
                    <table class="table">
                        <thead>
                            <tr>
                                <th scope="col" class="is-sticky-col">Booking</th>
                                <th scope="col">Guest</th>
                                <th scope="col">Trip date</th>
                                <th scope="col">Operator</th>
                                <th scope="col">Experience</th>
                                <th scope="col" class="text-end">Guests</th>
                                <th scope="col" class="text-end">Booking value</th>
                                <th scope="col" class="text-end">Deposit</th>
                                <th scope="col" class="text-end">Refund</th>
                                <th scope="col">Status</th>
                                <th scope="col" class="text-end">Actions</th>
                            </tr>
                        </thead>
                        <tbody id="departure-bookings-body"></tbody>
                    </table>
                </div>
                <div class="table-pagination" id="departure-bookings-pagination" hidden>
                    <p class="table-pagination-meta text-muted mb-0" id="departure-bookings-pagination-meta"></p>
                    <nav class="pagination" aria-label="Departure bookings pagination">
                        <button type="button" class="btn btn-light btn-icon" data-booking-page="prev"
                            aria-label="Previous page">
                            ${icon('chevron-left')}
                        </button>
                        <div class="pagination-pages" id="departure-bookings-pagination-pages"></div>
                        <button type="button" class="btn btn-light btn-icon" data-booking-page="next"
                            aria-label="Next page">
                            ${icon('chevron-right')}
                        </button>
                    </nav>
                </div>
            </section>`;

        renderBookingsTable();
    }

    function renderBookingsPagination(total, totalPages, start) {
        const host = document.getElementById('departure-bookings-pagination');
        const meta = document.getElementById('departure-bookings-pagination-meta');
        const pagesHost = document.getElementById('departure-bookings-pagination-pages');
        const prevBtn = host.querySelector('[data-booking-page="prev"]');
        const nextBtn = host.querySelector('[data-booking-page="next"]');

        if (!total) {
            host.hidden = true;
            return;
        }

        const end = Math.min(start + PAGE_SIZE, total);
        host.hidden = false;
        meta.textContent = `Showing ${start + 1}–${end} of ${total}`;
        prevBtn.disabled = currentPage <= 1;
        nextBtn.disabled = currentPage >= totalPages;

        const pageNumbers = [];
        for (let page = 1; page <= totalPages; page += 1) {
            if (totalPages <= 7 || page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1) {
                pageNumbers.push(page);
            } else if (pageNumbers[pageNumbers.length - 1] !== '…') {
                pageNumbers.push('…');
            }
        }

        pagesHost.innerHTML = pageNumbers.map((page) => (
            page === '…'
                ? '<span class="text-muted" aria-hidden="true">…</span>'
                : `<button type="button" class="pagination-page${page === currentPage ? ' is-active' : ''}" data-booking-page-number="${page}" aria-label="Page ${page}"${page === currentPage ? ' aria-current="page"' : ''}>${page}</button>`
        )).join('');
    }

    function renderBookingsTable() {
        const body = document.getElementById('departure-bookings-body');
        const caption = document.getElementById('departure-bookings-caption');
        if (!body || !caption) return;

        const bookings = filteredBookings();
        const totalPages = Math.max(1, Math.ceil(bookings.length / PAGE_SIZE));
        if (currentPage > totalPages) currentPage = totalPages;
        const start = (currentPage - 1) * PAGE_SIZE;
        const pageItems = bookings.slice(start, start + PAGE_SIZE);

        body.innerHTML = pageItems.length
            ? pageItems.map((booking) => {
                const status = BOOKING_STATUSES[booking.status];
                const detailsHref = `booking-details.html?ref=${encodeURIComponent(booking.ref)}`;
                const showRefund = canRefundBooking(booking, activeDeparture);
                return `
                <tr>
                    <td class="is-sticky-col"><a class="booking-ref" href="${detailsHref}">${escapeHtml(booking.ref)}</a></td>
                    <td>${escapeHtml(booking.guest)}</td>
                    <td>${formatDate(booking.date)}</td>
                    <td>${escapeHtml(operatorName(booking.operator))}</td>
                    <td>${escapeHtml(booking.experienceName)}</td>
                    <td class="text-end">${booking.adults + booking.children}</td>
                    <td class="text-end">${money.format(booking.value)}</td>
                    <td class="text-end">${money.format(booking.deposit)}</td>
                    <td class="text-end">${booking.refund ? money.format(booking.refund) : '–'}</td>
                    <td><span class="badge tone-${status.tone}">${escapeHtml(status.label)}</span></td>
                    <td class="text-end">
                        <div class="table-row-actions">
                            <a class="btn btn-view btn-icon" href="${detailsHref}" aria-label="View ${escapeHtml(booking.ref)}">
                                ${icon('eye')}
                            </a>
                            ${showRefund ? `
                                <button type="button" class="btn btn-view btn-icon" data-refund-booking="${escapeHtml(booking.ref)}"
                                    aria-label="Refund ${escapeHtml(booking.ref)}" title="Refund">
                                    ${icon('arrow-go-back')}
                                </button>` : ''}
                        </div>
                    </td>
                </tr>`;
            }).join('')
            : `<tr><td colspan="11" class="table-empty">${departureBookings.length
                ? 'No bookings match this search.'
                : 'No bookings are assigned to this departure.'}</td></tr>`;

        caption.textContent = plural(bookings.length, 'booking');
        renderBookingsPagination(bookings.length, totalPages, start);
    }

    function bindEvents() {
        root.addEventListener('click', (event) => {
            const actionBtn = event.target.closest('[data-departure-action]');
            if (actionBtn) {
                const nextAction = actionBtn.dataset.departureAction;
                activeAction = activeAction === nextAction ? null : nextAction;
                render();
                return;
            }

            const pageBtn = event.target.closest('[data-booking-page]');
            if (pageBtn) {
                const bookings = filteredBookings();
                const totalPages = Math.max(1, Math.ceil(bookings.length / PAGE_SIZE));
                if (pageBtn.dataset.bookingPage === 'prev' && currentPage > 1) currentPage -= 1;
                if (pageBtn.dataset.bookingPage === 'next' && currentPage < totalPages) currentPage += 1;
                renderBookingsTable();
                return;
            }

            const pageNumberBtn = event.target.closest('[data-booking-page-number]');
            if (pageNumberBtn) {
                currentPage = Number(pageNumberBtn.dataset.bookingPageNumber);
                renderBookingsTable();
                return;
            }

            const refundAllBtn = event.target.closest('[data-refund-all-bookings]');
            if (refundAllBtn) {
                const item = getDeparture(departureId);
                if (!item || item.status !== 'closed') return;
                const pending = refundableBookings(item);
                if (!pending.length) return;
                refundBookings(pending);
                item.closedWithBulkRefund = true;
                saveDeparture(item);
                showToast(`Refund recorded for ${plural(pending.length, 'booking')}.`);
                render();
                return;
            }

            const refundBtn = event.target.closest('[data-refund-booking]');
            if (refundBtn) {
                const item = getDeparture(departureId);
                if (!item || item.status !== 'closed') return;
                const booking = departureBookings.find((row) => row.ref === refundBtn.dataset.refundBooking);
                if (!booking || !canRefundBooking(booking, item)) return;
                refundBooking(booking);
                if (!refundableBookings(item).length) {
                    item.closedWithBulkRefund = true;
                    saveDeparture(item);
                }
                showToast(`Refund recorded for ${booking.ref}.`);
                render();
                return;
            }

            const panelBtn = event.target.closest('[data-panel-action]');
            if (!panelBtn) return;

            const item = getDeparture(departureId);
            if (!item) return;
            const action = panelBtn.dataset.panelAction;

            if (action === 'cancel') {
                activeAction = null;
                render();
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
                refreshStatus(item);
                saveDeparture(item);
                activeAction = null;
                showToast('Seat allocation updated.');
                render();
                return;
            }

            if (action === 'confirm-reopen') {
                item.status = 'available';
                item.closedWithBulkRefund = false;
                refreshStatus(item);
                saveDeparture(item);
                activeAction = null;
                showToast('Departure reopened.');
                render();
                return;
            }

            if (action === 'confirm-close') {
                const refund = document.getElementById('close-refund');
                const withRefund = Boolean(refund && refund.checked);
                item.status = 'closed';
                item.closedWithBulkRefund = withRefund;
                saveDeparture(item);
                if (withRefund) {
                    refundBookings(buildBookings(item));
                }
                activeAction = null;
                showToast(withRefund
                    ? 'Departure closed. Affected bookings marked for cancel and refund.'
                    : 'Departure closed. Use Refund in the booking list below when you are ready.');
                render();
            }
        });

        root.addEventListener('input', (event) => {
            if (event.target.id !== 'departure-booking-search') return;
            tableSearch = event.target.value.trim().toLowerCase();
            currentPage = 1;
            renderBookingsTable();
        });
    }

    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = USER.name; });
    document.querySelectorAll('[data-user-email]').forEach((el) => { el.textContent = USER.email; });
    bindEvents();
    render();
    document.getElementById('footer-year').textContent = new Date().getFullYear();
})();
