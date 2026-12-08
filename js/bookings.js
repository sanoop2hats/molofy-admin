/* ==========================================================================
   Booking list: filters, summary stats and table
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml } = window.MolofyUI;
    const DEPOSIT_RATE = 0.1;

    const USER = { name: 'Test User', email: 'test@example.com' };

    const OPERATORS = {
        'maddalena-sea-tours': 'Maddalena Sea Tours',
        'gallura-sailing': 'Gallura Sailing',
        'smeralda-yachts': 'Smeralda Yachts'
    };

    const EXPERIENCES = {
        caribbean: { name: 'Discover the Caribbean of Europe', short: 'Island Tour', operator: 'maddalena-sea-tours', priceAdult: 150, priceChild: 130 },
        sailing: { name: 'Maddalena Sailing Day', short: 'Coastal Tour', operator: 'gallura-sailing', priceAdult: 135, priceChild: 95 },
        yacht: { name: 'Private Motor Yacht', short: 'Private Yacht', operator: 'smeralda-yachts', priceAdult: 240, priceChild: 160 }
    };

    const BOOKING_STATUS = {
        confirmed: { label: 'Confirmed', tone: 'success' },
        pending: { label: 'Pending', tone: 'warning' },
        cancelled: { label: 'Cancelled', tone: 'danger' }
    };

    const PAYMENT_STATUS = {
        paid: { label: 'Paid', tone: 'success' },
        pending: { label: 'Pending', tone: 'warning' },
        refunded: { label: 'Refunded', tone: 'info' },
        'partially-refunded': { label: 'Partially refunded', tone: 'primary' },
        'refund-pending': { label: 'Refund pending', tone: 'warning' },
        failed: { label: 'Failed', tone: 'danger' },
        'needs-review': { label: 'Needs review', tone: 'warning' }
    };

    const BOARDING_STATUS = {
        'checked-in': { label: 'Checked in', tone: 'success' },
        'not-checked-in': { label: 'Not checked in', tone: 'muted' }
    };

    const UNRESOLVED_PAYMENTS = new Set(['pending', 'failed', 'needs-review', 'refund-pending']);


    const RAW_BOOKINGS = [
        { ref: 'MLF-2026-00001', guest: 'Anna Müller', email: 'anna.mueller@example.com', experience: 'caribbean', date: '2026-12-12', time: '09:00', adults: 3, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00002', guest: 'Peter Weber', email: 'peter.weber@example.com', experience: 'sailing', date: '2026-12-12', time: '09:30', adults: 2, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00003', guest: 'Laura Bianchi', email: 'laura.bianchi@example.com', experience: 'yacht', date: '2026-12-13', time: '10:00', adults: 4, children: 0, bookingStatus: 'pending', paymentStatus: 'pending', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00004', guest: 'Jonas Keller', email: 'jonas.keller@example.com', experience: 'caribbean', date: '2026-12-13', time: '09:00', adults: 2, children: 1, bookingStatus: 'cancelled', paymentStatus: 'refunded', boardingStatus: null },
        { ref: 'MLF-2026-00005', guest: 'Sophie Martin', email: 'sophie.martin@example.com', experience: 'sailing', date: '2026-12-14', time: '08:45', adults: 3, children: 0, bookingStatus: 'confirmed', paymentStatus: 'needs-review', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00006', guest: 'Marco Rossi', email: 'marco.rossi@example.com', experience: 'yacht', date: '2026-12-14', time: '10:00', adults: 6, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00007', guest: 'Elena Fischer', email: 'elena.fischer@example.com', experience: 'caribbean', date: '2026-12-15', time: '09:00', adults: 1, children: 0, bookingStatus: 'confirmed', paymentStatus: 'failed', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00008', guest: 'Thomas Braun', email: 'thomas.braun@example.com', experience: 'sailing', date: '2026-12-15', time: '09:30', adults: 2, children: 2, bookingStatus: 'cancelled', paymentStatus: 'partially-refunded', boardingStatus: null },
        { ref: 'MLF-2026-00009', guest: 'Giulia Conti', email: 'giulia.conti@example.com', experience: 'yacht', date: '2026-12-16', time: '10:00', adults: 4, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00010', guest: 'Hans Richter', email: 'hans.richter@example.com', experience: 'caribbean', date: '2026-12-16', time: '09:00', adults: 2, children: 0, bookingStatus: 'pending', paymentStatus: 'refund-pending', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00011', guest: 'Clara Novak', email: 'clara.novak@example.com', experience: 'sailing', date: '2026-12-17', time: '08:45', adults: 5, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00012', guest: 'Luca Esposito', email: 'luca.esposito@example.com', experience: 'yacht', date: '2026-12-17', time: '10:00', adults: 2, children: 0, bookingStatus: 'cancelled', paymentStatus: 'refunded', boardingStatus: null },
        { ref: 'MLF-2026-00013', guest: 'Mia Hofmann', email: 'mia.hofmann@example.com', experience: 'caribbean', date: '2026-12-18', time: '09:00', adults: 3, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00014', guest: 'Paul Schneider', email: 'paul.schneider@example.com', experience: 'sailing', date: '2026-12-18', time: '09:30', adults: 2, children: 0, bookingStatus: 'confirmed', paymentStatus: 'needs-review', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00015', guest: 'Sara Greco', email: 'sara.greco@example.com', experience: 'yacht', date: '2026-12-19', time: '10:00', adults: 4, children: 2, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00016', guest: 'Felix Wagner', email: 'felix.wagner@example.com', experience: 'caribbean', date: '2026-12-19', time: '09:00', adults: 2, children: 0, bookingStatus: 'pending', paymentStatus: 'pending', boardingStatus: 'not-checked-in' },
        { ref: 'MLF-2026-00017', guest: 'Nina Becker', email: 'nina.becker@example.com', experience: 'sailing', date: '2026-12-20', time: '08:45', adults: 3, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00018', guest: 'Andrea Colombo', email: 'andrea.colombo@example.com', experience: 'yacht', date: '2026-12-20', time: '10:00', adults: 6, children: 0, bookingStatus: 'cancelled', paymentStatus: 'failed', boardingStatus: null },
        { ref: 'MLF-2026-00019', guest: 'Emma Schulz', email: 'emma.schulz@example.com', experience: 'caribbean', date: '2026-12-21', time: '09:00', adults: 2, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' },
        { ref: 'MLF-2026-00020', guest: 'David Klein', email: 'david.klein@example.com', experience: 'sailing', date: '2026-12-21', time: '09:30', adults: 4, children: 0, bookingStatus: 'confirmed', paymentStatus: 'partially-refunded', boardingStatus: 'not-checked-in' }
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
            experienceName: experience.name,
            experienceShort: experience.short,
            operator: experience.operator,
            guests: booking.adults + booking.children,
            total,
            deposit,
            balance,
            unresolved: UNRESOLVED_PAYMENTS.has(booking.paymentStatus),
            note: 'Guest requested morning boarding if possible.'
        };
    });

    const money = new Intl.NumberFormat('en-IE', {
        style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0
    });
    const shortDate = new Intl.DateTimeFormat('en-GB', {
        day: '2-digit', month: 'short'
    });

    const form = document.getElementById('booking-filters');
    const searchInput = form.elements.q;
    const PAGE_SIZE = 10;
    let currentPage = 1;
    let applied = readFilters();
    function readFilters() {
        return {
            q: searchInput.value.trim().toLowerCase(),
            experience: form.elements.experience.value,
            departure: form.elements.departure.value,
            operator: form.elements.operator.value,
            bookingStatus: form.elements.bookingStatus.value,
            paymentStatus: form.elements.paymentStatus.value,
            boardingStatus: form.elements.boardingStatus.value
        };
    }

    function formatDeparture(booking) {
        return `${shortDate.format(new Date(`${booking.date}T00:00:00`))}, ${booking.time}`;
    }

    function badge(statusMap, key) {
        if (!key || !statusMap[key]) return '–';
        const status = statusMap[key];
        return `<span class="badge tone-${status.tone}">${escapeHtml(status.label)}</span>`;
    }

    function filteredBookings() {
        return BOOKINGS.filter((booking) => {
            if (applied.experience && booking.experience !== applied.experience) return false;
            if (applied.departure && booking.date !== applied.departure) return false;
            if (applied.operator && booking.operator !== applied.operator) return false;
            if (applied.bookingStatus && booking.bookingStatus !== applied.bookingStatus) return false;
            if (applied.paymentStatus && booking.paymentStatus !== applied.paymentStatus) return false;
            if (applied.boardingStatus) {
                if ((booking.boardingStatus || '') !== applied.boardingStatus) return false;
            }
            if (!applied.q) return true;
            const haystack = `${booking.ref} ${booking.guest} ${booking.email}`.toLowerCase();
            return haystack.includes(applied.q);
        });
    }

    function renderStats(bookings) {
        const stats = [
            { label: 'Total bookings', value: bookings.length, icon: 'ticket', tone: 'primary' },
            { label: 'Confirmed', value: bookings.filter((b) => b.bookingStatus === 'confirmed').length, icon: 'check', tone: 'success', emphasize: 'success' },
            { label: 'Cancelled', value: bookings.filter((b) => b.bookingStatus === 'cancelled').length, icon: 'calendar-close', tone: 'danger', emphasize: 'danger' },
            { label: 'Checked in', value: bookings.filter((b) => b.boardingStatus === 'checked-in').length, icon: 'qr-code', tone: 'success', emphasize: 'success' }
        ];

        document.getElementById('booking-stats').innerHTML = `${stats.map((stat) => `
            <div class="kpi">
                <span class="kpi-icon tone-${stat.tone}">${icon(stat.icon)}</span>
                <div class="kpi-body">
                    <span class="kpi-label">${escapeHtml(stat.label)}</span>
                    <p class="kpi-value${stat.emphasize ? ` is-${stat.emphasize}` : ''}">${stat.value}</p>
                </div>
            </div>`).join('')}
            <a href="#booking-table" class="kpi booking-kpi-link" id="all-bookings-link">
                <span class="kpi-label">Browse list</span>
                <p class="kpi-value">All bookings</p>
            </a>`;
    }

    function renderTable(bookings) {
        const totalPages = Math.max(1, Math.ceil(bookings.length / PAGE_SIZE));
        if (currentPage > totalPages) currentPage = totalPages;
        const start = (currentPage - 1) * PAGE_SIZE;
        const pageItems = bookings.slice(start, start + PAGE_SIZE);

        document.getElementById('bookings-list-body').innerHTML = pageItems.length
            ? pageItems.map((booking) => `
                <tr class="${booking.unresolved ? 'is-unresolved' : ''}">
                    <td><a class="booking-ref" href="booking-details.html?ref=${encodeURIComponent(booking.ref)}">${escapeHtml(booking.ref)}</a></td>
                    <td>
                        <div class="fw-semibold">${escapeHtml(booking.guest)}</div>
                        <div class="text-muted">${escapeHtml(booking.email)}</div>
                    </td>
                    <td>${escapeHtml(booking.experienceShort)}</td>
                    <td>${escapeHtml(formatDeparture(booking))}</td>
                    <td>${escapeHtml(OPERATORS[booking.operator])}</td>
                    <td class="text-end">${booking.guests}</td>
                    <td class="text-end">${money.format(booking.total)}</td>
                    <td class="text-end">${money.format(booking.deposit)}</td>
                    <td class="text-end">${booking.balance ? money.format(booking.balance) : '–'}</td>
                    <td>${badge(BOOKING_STATUS, booking.bookingStatus)}</td>
                    <td>${badge(PAYMENT_STATUS, booking.paymentStatus)}</td>
                    <td>${badge(BOARDING_STATUS, booking.boardingStatus)}</td>
                    <td>
                        <a class="btn btn-view btn-icon" href="booking-details.html?ref=${encodeURIComponent(booking.ref)}" aria-label="View ${escapeHtml(booking.ref)}">
                            ${icon('eye')}
                        </a>
                    </td>
                </tr>`).join('')
            : `<tr><td colspan="13" class="table-empty">No bookings match these filters.</td></tr>`;

        const unresolved = bookings.filter((booking) => booking.unresolved).length;
        document.getElementById('booking-table-caption').textContent = unresolved
            ? `${bookings.length} bookings · ${unresolved} need payment attention`
            : `${bookings.length} bookings`;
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
                : `<button type="button" class="pagination-page${page === currentPage ? ' is-active' : ''}" data-page-number="${page}" aria-label="Page ${page}"${page === currentPage ? ' aria-current="page"' : ''}>${page}</button>`
        )).join('');
    }

    function fillSelect(select, entries, selected) {
        const current = selected || '';
        const options = entries.map(([value, label]) =>
            `<option value="${escapeHtml(value)}"${value === current ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('');
        select.innerHTML = `<option value="">All</option>${options}`;
    }

    function initFilterOptions() {
        fillSelect(form.elements.experience, Object.entries(EXPERIENCES).map(([id, item]) => [id, item.name]));
        fillSelect(form.elements.operator, Object.entries(OPERATORS));
        fillSelect(form.elements.bookingStatus, Object.entries(BOOKING_STATUS).map(([id, item]) => [id, item.label]));
        fillSelect(form.elements.paymentStatus, Object.entries(PAYMENT_STATUS).map(([id, item]) => [id, item.label]));
        fillSelect(form.elements.boardingStatus, Object.entries(BOARDING_STATUS).map(([id, item]) => [id, item.label]));

        const dates = [...new Set(BOOKINGS.map((booking) => booking.date))].sort();
        fillSelect(form.elements.departure, dates.map((date) => {
            const label = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                .format(new Date(`${date}T00:00:00`));
            return [date, label];
        }));
    }

    function render(resetPage = false) {
        if (resetPage) currentPage = 1;
        const bookings = filteredBookings();
        renderStats(bookings);
        renderTable(bookings);
    }

    function bindEvents() {
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            applied = readFilters();
            render(true);
        });

        document.getElementById('reset-filters').addEventListener('click', () => {
            form.reset();
            applied = readFilters();
            render(true);
        });

        document.getElementById('booking-stats').addEventListener('click', (event) => {
            const link = event.target.closest('#all-bookings-link');
            if (!link) return;
            event.preventDefault();
            form.reset();
            applied = readFilters();
            render(true);
            document.getElementById('booking-table').scrollIntoView({ behavior: 'smooth', block: 'start' });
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
