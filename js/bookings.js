/* ==========================================================================
   Booking list: filters, summary stats and table
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml } = window.MolofyUI;
    const { OPERATORS, EXPERIENCES, operatorName } = window.MolofyCatalog;
    const DEPOSIT_RATE = 0.2;

    const USER = { name: 'Testbenutzer', email: 'molofy@test.com' };

    const BOOKING_STATUS = {
        confirmed: { label: 'Bestätigt', tone: 'success' },
        pending: { label: 'Ausstehend', tone: 'warning' },
        cancelled: { label: 'Storniert', tone: 'danger' }
    };

    const UNRESOLVED_PAYMENTS = new Set(['pending', 'failed', 'needs-review', 'refund-pending']);


    const RAW_BOOKINGS = [
        { ref: 'MLF-2026-00001', guest: 'Anna Müller', email: 'anna.mueller@example.com', phoneCode: '+49', phone: '15123456789', experience: 'caribbean', date: '2026-12-12', time: '09:00', adults: 3, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00002', guest: 'Peter Weber', email: 'peter.weber@example.com', phoneCode: '+49', phone: '17098765432', experience: 'sailing', date: '2026-12-12', time: '09:30', adults: 2, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00003', guest: 'Laura Bianchi', email: 'laura.bianchi@example.com', phoneCode: '+39', phone: '3331234567', experience: 'yacht', date: '2026-12-13', time: '10:00', adults: 4, children: 0, bookingStatus: 'pending', paymentStatus: 'pending', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00004', guest: 'Jonas Keller', email: 'jonas.keller@example.com', phoneCode: '+49', phone: '15222233445', experience: 'caribbean', date: '2026-12-13', time: '09:00', adults: 2, children: 1, bookingStatus: 'cancelled', paymentStatus: 'refunded', boardingStatus: null },
        { ref: 'MLF-2026-00005', guest: 'Sophie Martin', email: 'sophie.martin@example.com', phoneCode: '+33', phone: '612345678', experience: 'sailing', date: '2026-12-14', time: '08:45', adults: 3, children: 0, bookingStatus: 'confirmed', paymentStatus: 'needs-review', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00006', guest: 'Marco Rossi', email: 'marco.rossi@example.com', phoneCode: '+39', phone: '3409988776', experience: 'yacht', date: '2026-12-14', time: '10:00', adults: 6, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00007', guest: 'Elena Fischer', email: 'elena.fischer@example.com', phoneCode: '+49', phone: '17655544332', experience: 'caribbean', date: '2026-12-15', time: '09:00', adults: 1, children: 0, bookingStatus: 'confirmed', paymentStatus: 'failed', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00008', guest: 'Thomas Braun', email: 'thomas.braun@example.com', phoneCode: '+49', phone: '15111122334', experience: 'sailing', date: '2026-12-15', time: '09:30', adults: 2, children: 2, bookingStatus: 'cancelled', paymentStatus: 'partially-refunded', boardingStatus: null },
        { ref: 'MLF-2026-00009', guest: 'Giulia Conti', email: 'giulia.conti@example.com', phoneCode: '+39', phone: '3471122334', experience: 'yacht', date: '2026-12-16', time: '10:00', adults: 4, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00010', guest: 'Hans Richter', email: 'hans.richter@example.com', phoneCode: '+49', phone: '16044556677', experience: 'caribbean', date: '2026-12-16', time: '09:00', adults: 2, children: 0, bookingStatus: 'pending', paymentStatus: 'refund-pending', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00011', guest: 'Clara Novak', email: 'clara.novak@example.com', phoneCode: '+49', phone: '17233445566', experience: 'sailing', date: '2026-12-17', time: '08:45', adults: 5, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00012', guest: 'Luca Esposito', email: 'luca.esposito@example.com', phoneCode: '+39', phone: '3387766554', experience: 'yacht', date: '2026-12-17', time: '10:00', adults: 2, children: 0, bookingStatus: 'cancelled', paymentStatus: 'refunded', boardingStatus: null },
        { ref: 'MLF-2026-00013', guest: 'Mia Hofmann', email: 'mia.hofmann@example.com', phoneCode: '+49', phone: '15988776655', experience: 'caribbean', date: '2026-12-18', time: '09:00', adults: 3, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00014', guest: 'Paul Schneider', email: 'paul.schneider@example.com', phoneCode: '+49', phone: '16322110099', experience: 'sailing', date: '2026-12-18', time: '09:30', adults: 2, children: 0, bookingStatus: 'confirmed', paymentStatus: 'needs-review', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00015', guest: 'Sara Greco', email: 'sara.greco@example.com', phoneCode: '+39', phone: '3495544332', experience: 'yacht', date: '2026-12-19', time: '10:00', adults: 4, children: 2, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00016', guest: 'Felix Wagner', email: 'felix.wagner@example.com', phoneCode: '+49', phone: '15766554433', experience: 'caribbean', date: '2026-12-19', time: '09:00', adults: 2, children: 0, bookingStatus: 'pending', paymentStatus: 'pending', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00017', guest: 'Nina Becker', email: 'nina.becker@example.com', phoneCode: '+49', phone: '17199887766', experience: 'sailing', date: '2026-12-20', time: '08:45', adults: 3, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00018', guest: 'Andrea Colombo', email: 'andrea.colombo@example.com', phoneCode: '+39', phone: '3201122334', experience: 'yacht', date: '2026-12-20', time: '10:00', adults: 6, children: 0, bookingStatus: 'cancelled', paymentStatus: 'failed', boardingStatus: null },
        { ref: 'MLF-2026-00019', guest: 'Emma Schulz', email: 'emma.schulz@example.com', phoneCode: '+49', phone: '15233445566', experience: 'caribbean', date: '2026-12-21', time: '09:00', adults: 2, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00020', guest: 'David Klein', email: 'david.klein@example.com', phoneCode: '+49', phone: '17622334455', experience: 'sailing', date: '2026-12-21', time: '09:30', adults: 4, children: 0, bookingStatus: 'confirmed', paymentStatus: 'partially-refunded', boardingStatus: 'not-checked-in' }
    ];

    const BOOKINGS = RAW_BOOKINGS.map((booking) => {
        const experience = EXPERIENCES[booking.experience];
        const total = booking.adults * experience.priceAdult + booking.children * experience.priceChild;
        const deposit = Math.round(total * DEPOSIT_RATE);
        const cancelled = booking.bookingStatus === 'cancelled';
        const refundedFully = booking.paymentStatus === 'refunded';
        const balance = cancelled || refundedFully ? 0 : total - deposit;
        return {
            ...booking,
            phoneDisplay: `${booking.phoneCode} ${booking.phone}`,
            experienceName: experience.name,
            experienceShort: experience.short,
            operator: experience.operator,
            guests: booking.adults + booking.children,
            total,
            deposit,
            balance,
            unresolved: UNRESOLVED_PAYMENTS.has(booking.paymentStatus),
            note: 'Gast hat wenn möglich Boarding am Vormittag gewünscht.'
        };
    });

    const money = new Intl.NumberFormat('en-IE', {
        style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0
    });
    const shortDate = new Intl.DateTimeFormat('de-DE', {
        day: '2-digit', month: 'short'
    });

    const form = document.getElementById('booking-filters');
    const searchInput = form.elements.q;
    const sortSelect = document.getElementById('booking-sort');
    const PAGE_SIZE = 10;
    let currentPage = 1;
    /* KPI shortcut filter — null until a metric is clicked; syncs Buchungsstatus when set. */
    let kpiFilter = null;
    let applied = readFilters();
    function readFilters() {
        return {
            q: searchInput.value.trim().toLowerCase(),
            departure: form.elements.departure.value,
            operator: form.elements.operator.value,
            bookingStatus: form.elements.bookingStatus.value
        };
    }

    /* Guest / cancellation totals per provider — used for list sorting. */
    function providerGuestTotals() {
        const totals = {};
        BOOKINGS.forEach((booking) => {
            const row = totals[booking.operator] || (totals[booking.operator] = {
                guests: 0,
                cancellations: 0
            });
            row.guests += booking.guests;
            if (booking.bookingStatus === 'cancelled') row.cancellations += 1;
        });
        return totals;
    }

    function formatDeparture(booking) {
        return `${shortDate.format(new Date(`${booking.date}T00:00:00`))}, ${booking.time}`;
    }

    function badge(statusMap, key) {
        if (!key || !statusMap[key]) return '–';
        const status = statusMap[key];
        return `<span class="badge tone-${status.tone}">${escapeHtml(status.label)}</span>`;
    }

    function matchesSharedFilters(booking) {
        if (applied.departure && booking.date !== applied.departure) return false;
        if (applied.operator && booking.operator !== applied.operator) return false;
        if (!applied.q) return true;
        const haystack = [
            booking.ref, booking.guest, booking.email, booking.phoneDisplay,
            booking.experienceName, booking.experienceShort
        ].join(' ').toLowerCase();
        return haystack.includes(applied.q);
    }

    function statusFilters() {
        if (kpiFilter) {
            return {
                bookingStatus: kpiFilter.bookingStatus || '',
                boardingStatus: kpiFilter.boardingStatus || ''
            };
        }
        return {
            bookingStatus: applied.bookingStatus || '',
            boardingStatus: ''
        };
    }

    function filteredBookings() {
        const { bookingStatus, boardingStatus } = statusFilters();
        const sort = sortSelect.value;
        const providerTotals = sort ? providerGuestTotals() : null;
        const items = BOOKINGS.filter((booking) => {
            if (!matchesSharedFilters(booking)) return false;
            if (bookingStatus && booking.bookingStatus !== bookingStatus) return false;
            if (boardingStatus && (booking.boardingStatus || '') !== boardingStatus) return false;
            return true;
        });

        if (!sort) return items;

        return items.slice().sort((a, b) => {
            const empty = { guests: 0, cancellations: 0 };
            const aStats = providerTotals[a.operator] || empty;
            const bStats = providerTotals[b.operator] || empty;
            let delta = 0;
            if (sort === 'fewest-bookings') delta = aStats.guests - bStats.guests;
            else if (sort === 'most-bookings') delta = bStats.guests - aStats.guests;
            else if (sort === 'most-cancellations') {
                /* Cancelled booking status always above confirmed/pending, then by provider cancel count. */
                const aCancelled = a.bookingStatus === 'cancelled' ? 1 : 0;
                const bCancelled = b.bookingStatus === 'cancelled' ? 1 : 0;
                delta = bCancelled - aCancelled;
                if (delta === 0) delta = bStats.cancellations - aStats.cancellations;
            }
            /* Within the same provider: fewest guests first for fewest-bookings, otherwise most first. */
            if (delta === 0 && sort !== 'most-cancellations') {
                delta = sort === 'fewest-bookings' ? a.guests - b.guests : b.guests - a.guests;
            }
            if (delta !== 0) return delta;
            return a.ref.localeCompare(b.ref);
        });
    }

    function bookingsForStats() {
        return BOOKINGS.filter(matchesSharedFilters);
    }

    function renderStats() {
        const bookings = bookingsForStats();
        const stats = [
            {
                id: 'all', label: 'Buchungen gesamt', value: bookings.length,
                icon: 'ticket', tone: 'primary', bookingStatus: '', boardingStatus: ''
            },
            {
                id: 'confirmed', label: 'Bestätigt',
                value: bookings.filter((b) => b.bookingStatus === 'confirmed').length,
                icon: 'check', tone: 'success', emphasize: 'success',
                bookingStatus: 'confirmed', boardingStatus: ''
            },
            {
                id: 'cancelled', label: 'Storniert',
                value: bookings.filter((b) => b.bookingStatus === 'cancelled').length,
                icon: 'calendar-close', tone: 'danger', emphasize: 'danger',
                bookingStatus: 'cancelled', boardingStatus: ''
            },
            {
                id: 'checked-in', label: 'Eingecheckt',
                value: bookings.filter((b) => b.boardingStatus === 'checked-in').length,
                icon: 'qr-code', tone: 'success', emphasize: 'success',
                bookingStatus: '', boardingStatus: 'checked-in'
            }
        ];

        const activeId = kpiFilter?.id || '';

        document.getElementById('booking-stats').innerHTML = stats.map((stat) => `
            <button type="button" class="kpi booking-kpi-link${activeId === stat.id ? ' is-active' : ''}"
                data-booking-kpi="${stat.id}"
                data-booking-status="${escapeHtml(stat.bookingStatus)}"
                data-boarding-status="${escapeHtml(stat.boardingStatus)}">
                <span class="kpi-icon tone-${stat.tone}">${icon(stat.icon)}</span>
                <div class="kpi-body">
                    <span class="kpi-label">${escapeHtml(stat.label)}</span>
                    <p class="kpi-value${stat.emphasize ? ` is-${stat.emphasize}` : ''}">${stat.value}</p>
                </div>
            </button>`).join('');
    }

    function renderTable(bookings) {
        const totalPages = Math.max(1, Math.ceil(bookings.length / PAGE_SIZE));
        if (currentPage > totalPages) currentPage = totalPages;
        const start = (currentPage - 1) * PAGE_SIZE;
        const pageItems = bookings.slice(start, start + PAGE_SIZE);

        document.getElementById('bookings-list-body').innerHTML = pageItems.length
            ? pageItems.map((booking) => `
                <tr class="${booking.unresolved ? 'is-unresolved' : ''}">
                    <td class="is-sticky-col">
                        <a class="booking-ref" href="booking-details.html?ref=${encodeURIComponent(booking.ref)}">${escapeHtml(booking.ref)}</a>
                    </td>
                    <td>
                        <div class="fw-semibold">${escapeHtml(booking.guest)}</div>
                        <div class="text-muted">${escapeHtml(booking.phoneDisplay)}</div>
                    </td>
                    <td>${escapeHtml(formatDeparture(booking))}</td>
                    <td>${escapeHtml(operatorName(booking.operator))}</td>
                    <td class="text-end">${booking.guests}</td>
                    <td class="text-end">${money.format(booking.total)}</td>
                    <td class="text-end">${money.format(booking.deposit)}</td>
                    <td>${badge(BOOKING_STATUS, booking.bookingStatus)}</td>
                    <td>
                        <a class="btn btn-view btn-icon" href="booking-details.html?ref=${encodeURIComponent(booking.ref)}" aria-label="${escapeHtml(booking.ref)} anzeigen">
                            ${icon('eye')}
                        </a>
                    </td>
                </tr>`).join('')
            : `<tr><td colspan="9" class="table-empty">Keine Buchungen entsprechen diesen Filtern.</td></tr>`;

        const unresolved = bookings.filter((booking) => booking.unresolved).length;
        document.getElementById('booking-table-caption').textContent = unresolved
            ? `${bookings.length} Buchungen · ${unresolved} mit offener Zahlung`
            : `${bookings.length} Buchungen`;
        renderPagination(bookings.length, totalPages, start);
    }

    function renderPagination(total, totalPages, start) {
        const host = document.getElementById('bookings-list-pagination');
        const meta = document.getElementById('bookings-list-pagination-meta');
        const pagesHost = document.getElementById('bookings-list-pagination-pages');
        const prevBtn = host.querySelector('[data-page="prev"]');
        const nextBtn = host.querySelector('[data-page="next"]');

        if (!total) {
            host.hidden = true;
            return;
        }

        const end = Math.min(start + PAGE_SIZE, total);
        host.hidden = false;
        meta.textContent = `Zeige ${start + 1}–${end} von ${total}`;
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
                : `<button type="button" class="pagination-page${page === currentPage ? ' is-active' : ''}" data-page-number="${page}" aria-label="Seite ${page}"${page === currentPage ? ' aria-current="page"' : ''}>${page}</button>`
        )).join('');
    }

    function fillSelect(select, entries, selected) {
        const current = selected || '';
        const options = entries.map(([value, label]) =>
            `<option value="${escapeHtml(value)}"${value === current ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('');
        select.innerHTML = `<option value="">Alle</option>${options}`;
    }

    function initFilterOptions() {
        fillSelect(form.elements.operator, Object.entries(OPERATORS).map(([id, operator]) => [id, operator.name]));
        fillSelect(form.elements.bookingStatus, Object.entries(BOOKING_STATUS).map(([id, item]) => [id, item.label]));
    }

    function render(resetPage = false) {
        if (resetPage) currentPage = 1;
        renderStats();
        renderTable(filteredBookings());
    }

    function applyFilters(resetPage = true) {
        kpiFilter = null;
        applied = readFilters();
        render(resetPage);
    }

    function scrollToBookingTable() {
        document.getElementById('booking-table').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function applyKpiFilter(id, bookingStatus, boardingStatus) {
        kpiFilter = {
            id,
            bookingStatus: bookingStatus || '',
            boardingStatus: boardingStatus || ''
        };
        form.elements.bookingStatus.value = kpiFilter.bookingStatus;
        applied = readFilters();
        currentPage = 1;
        render();
        scrollToBookingTable();
    }

    function bindEvents() {
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            applyFilters(true);
        });

        form.addEventListener('input', () => applyFilters(true));
        form.addEventListener('change', () => applyFilters(true));
        searchInput.addEventListener('input', () => applyFilters(true));
        sortSelect.addEventListener('change', () => {
            currentPage = 1;
            render();
        });

        document.getElementById('reset-filters').addEventListener('click', () => {
            form.reset();
            sortSelect.value = '';
            applyFilters(true);
        });

        document.getElementById('booking-stats').addEventListener('click', (event) => {
            const kpi = event.target.closest('[data-booking-kpi]');
            if (!kpi) return;
            applyKpiFilter(kpi.dataset.bookingKpi, kpi.dataset.bookingStatus, kpi.dataset.boardingStatus);
        });

        document.getElementById('bookings-list-pagination').addEventListener('click', (event) => {
            const pageNumber = event.target.closest('[data-page-number]')?.dataset.pageNumber;
            const direction = event.target.closest('[data-page]')?.dataset.page;
            const totalPages = Math.max(1, Math.ceil(filteredBookings().length / PAGE_SIZE));

            if (pageNumber) currentPage = Number(pageNumber);
            else if (direction === 'prev' && currentPage > 1) currentPage -= 1;
            else if (direction === 'next' && currentPage < totalPages) currentPage += 1;
            else return;

            renderTable(filteredBookings());
        });
    }

    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = USER.name; });
    document.querySelectorAll('[data-user-email]').forEach((el) => { el.textContent = USER.email; });
    initFilterOptions();
    bindEvents();
    render();
    document.getElementById('footer-year').textContent = new Date().getFullYear();
})();
