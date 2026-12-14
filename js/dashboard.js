/* ==========================================================================
   Dashboard: deposit overview (filters, KPIs, operator table, CSV export)
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;
    const { OPERATORS, EXPERIENCES, operatorName } = window.MolofyCatalog;

    /* Same rule as the public site: 20% paid online, the rest on board. */
    const DEPOSIT_RATE = 0.2;

    const USER = { name: 'Testbenutzer', email: 'molofy@test.com' };

    const STATUSES = {
        'confirmed': { label: 'Bestätigt', tone: 'info', kind: 'active' },
        'completed': { label: 'Abgeschlossen', tone: 'success', kind: 'active' },
        'cancelled-late': { label: 'Storniert', tone: 'danger', kind: 'cancelled' },
        'refunded-free': { label: 'Erstattet', tone: 'secondary', kind: 'refunded' },
        'refunded-weather': { label: 'Erstattet (Wetter)', tone: 'primary', kind: 'refunded' }
    };

    const BOOKINGS = [
        { ref: 'MLF-2026-0307', date: '2026-04-27', experience: 'yacht', adults: 6, children: 0, status: 'completed' },
        { ref: 'MLF-2026-0314', date: '2026-04-30', experience: 'yacht', adults: 6, children: 0, status: 'completed' },
        { ref: 'MLF-2026-0321', date: '2026-05-02', experience: 'yacht', adults: 2, children: 0, status: 'completed' },
        { ref: 'MLF-2026-0328', date: '2026-05-03', experience: 'yacht', adults: 6, children: 0, status: 'completed' },
        { ref: 'MLF-2026-0335', date: '2026-05-05', experience: 'sailing', adults: 2, children: 1, status: 'refunded-weather' },
        { ref: 'MLF-2026-0342', date: '2026-05-06', experience: 'sailing', adults: 1, children: 0, status: 'completed' },
        { ref: 'MLF-2026-0349', date: '2026-05-10', experience: 'yacht', adults: 4, children: 0, status: 'completed' },
        { ref: 'MLF-2026-0356', date: '2026-05-11', experience: 'yacht', adults: 4, children: 2, status: 'cancelled-late' },
        { ref: 'MLF-2026-0363', date: '2026-05-12', experience: 'sailing', adults: 5, children: 0, status: 'completed' },
        { ref: 'MLF-2026-0370', date: '2026-05-26', experience: 'caribbean', adults: 3, children: 1, status: 'refunded-free' },
        { ref: 'MLF-2026-0377', date: '2026-06-11', experience: 'yacht', adults: 2, children: 0, status: 'completed' },
        { ref: 'MLF-2026-0384', date: '2026-06-18', experience: 'yacht', adults: 4, children: 2, status: 'completed' },
        { ref: 'MLF-2026-0391', date: '2026-07-09', experience: 'yacht', adults: 6, children: 0, status: 'completed' },
        { ref: 'MLF-2026-0398', date: '2026-07-20', experience: 'yacht', adults: 6, children: 0, status: 'completed' },
        { ref: 'MLF-2026-0405', date: '2026-07-28', experience: 'caribbean', adults: 5, children: 0, status: 'refunded-free' },
        { ref: 'MLF-2026-0412', date: '2026-08-03', experience: 'caribbean', adults: 2, children: 1, status: 'completed' },
        { ref: 'MLF-2026-0419', date: '2026-08-04', experience: 'caribbean', adults: 2, children: 0, status: 'refunded-free' },
        { ref: 'MLF-2026-0426', date: '2026-08-07', experience: 'caribbean', adults: 2, children: 1, status: 'completed' },
        { ref: 'MLF-2026-0433', date: '2026-08-25', experience: 'sailing', adults: 5, children: 0, status: 'refunded-weather' },
        { ref: 'MLF-2026-0440', date: '2026-09-02', experience: 'caribbean', adults: 5, children: 1, status: 'completed' },
        { ref: 'MLF-2026-0447', date: '2026-09-06', experience: 'yacht', adults: 4, children: 0, status: 'cancelled-late' },
        { ref: 'MLF-2026-0454', date: '2026-09-09', experience: 'sailing', adults: 6, children: 0, status: 'completed' },
        { ref: 'MLF-2026-0461', date: '2026-09-14', experience: 'yacht', adults: 6, children: 0, status: 'cancelled-late' },
        { ref: 'MLF-2026-0468', date: '2026-10-01', experience: 'yacht', adults: 6, children: 0, status: 'completed' },
        { ref: 'MLF-2027-0475', date: '2027-04-29', experience: 'caribbean', adults: 2, children: 0, status: 'confirmed' },
        { ref: 'MLF-2027-0482', date: '2027-04-30', experience: 'caribbean', adults: 2, children: 0, status: 'confirmed' },
        { ref: 'MLF-2027-0489', date: '2027-05-01', experience: 'caribbean', adults: 5, children: 2, status: 'confirmed' },
        { ref: 'MLF-2027-0496', date: '2027-05-09', experience: 'caribbean', adults: 3, children: 0, status: 'confirmed' },
        { ref: 'MLF-2027-0503', date: '2027-05-11', experience: 'caribbean', adults: 2, children: 1, status: 'refunded-free' },
        { ref: 'MLF-2027-0510', date: '2027-05-22', experience: 'yacht', adults: 4, children: 2, status: 'confirmed' },
        { ref: 'MLF-2027-0517', date: '2027-05-22', experience: 'yacht', adults: 4, children: 0, status: 'confirmed' },
        { ref: 'MLF-2027-0524', date: '2027-05-31', experience: 'yacht', adults: 2, children: 1, status: 'confirmed' },
        { ref: 'MLF-2027-0531', date: '2027-06-13', experience: 'yacht', adults: 6, children: 1, status: 'confirmed' },
        { ref: 'MLF-2027-0538', date: '2027-06-16', experience: 'sailing', adults: 4, children: 0, status: 'refunded-free' }
    ].map((booking) => {
        const experience = EXPERIENCES[booking.experience];
        const value = booking.adults * experience.priceAdult + booking.children * experience.priceChild;
        const deposit = Math.round(value * DEPOSIT_RATE);
        return {
            ...booking,
            operator: experience.operator,
            experienceName: experience.name,
            guests: booking.adults + booking.children,
            value,
            deposit,
            refund: booking.status.startsWith('refunded') ? deposit : 0
        };
    });

    const money = new Intl.NumberFormat('en-IE', {
        style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0
    });
    const shortDate = new Intl.DateTimeFormat('de-DE', {
        day: '2-digit', month: 'short', year: 'numeric'
    });

    const form = document.getElementById('deposit-filters');
    const fromInput = form.elements.from;
    const toInput = form.elements.to;
    const operatorSelect = form.elements.operator;
    const sortSelect = document.getElementById('booking-table-sort');
    const PAGE_SIZE = 10;
    let currentPage = 1;
    let tableSearch = '';
    const sum = (bookings, key) => bookings.reduce((total, booking) => total + booking[key], 0);
    const formatDate = (iso) => shortDate.format(new Date(`${iso}T00:00:00`));
    const bookingCountLabel = (count) => (count === 1 ? `${count} Buchung` : `${count} Buchungen`);
    const isCancelled = (booking) => STATUSES[booking.status].kind === 'cancelled';
    const isRefunded = (booking) => STATUSES[booking.status].kind === 'refunded';

    function bookingsInPeriod() {
        return BOOKINGS.filter((booking) =>
            booking.date >= fromInput.value &&
            booking.date <= toInput.value &&
            (!operatorSelect.value || booking.operator === operatorSelect.value));
    }

    function providerGuestTotals(bookings) {
        const totals = {};
        bookings.forEach((booking) => {
            const row = totals[booking.operator] || (totals[booking.operator] = {
                guests: 0,
                cancellations: 0
            });
            row.guests += booking.guests;
            if (isCancelled(booking)) row.cancellations += 1;
        });
        return totals;
    }

    function bookingsForTable() {
        let bookings = bookingsInPeriod();
        if (tableSearch) {
            bookings = bookings.filter((booking) => {
                const statusLabel = STATUSES[booking.status].label;
                const haystack = [
                    booking.ref, booking.experienceName, operatorName(booking.operator),
                    booking.status, statusLabel, booking.date
                ].join(' ').toLowerCase();
                return haystack.includes(tableSearch);
            });
        }

        const sort = sortSelect.value;
        if (!sort) return bookings;

        const providerTotals = providerGuestTotals(bookingsInPeriod());
        return bookings.slice().sort((a, b) => {
            const empty = { guests: 0, cancellations: 0 };
            const aStats = providerTotals[a.operator] || empty;
            const bStats = providerTotals[b.operator] || empty;
            let delta = 0;
            if (sort === 'fewest-bookings') delta = aStats.guests - bStats.guests;
            else if (sort === 'most-bookings') delta = bStats.guests - aStats.guests;
            else if (sort === 'most-cancellations') {
                const aCancelled = isCancelled(a) ? 1 : 0;
                const bCancelled = isCancelled(b) ? 1 : 0;
                delta = bCancelled - aCancelled;
                if (delta === 0) delta = bStats.cancellations - aStats.cancellations;
            }
            if (delta === 0 && sort !== 'most-cancellations') {
                delta = sort === 'fewest-bookings' ? a.guests - b.guests : b.guests - a.guests;
            }
            if (delta !== 0) return delta;
            return a.ref.localeCompare(b.ref);
        });
    }

    /* ---------- Rendering ---------- */
    function renderKpis(bookings) {
        const totalValue = sum(bookings, 'value');
        const deposits = sum(bookings, 'deposit');
        const refunds = sum(bookings, 'refund');
        const cancelled = bookings.filter(isCancelled).length;
        const refunded = bookings.filter(isRefunded).length;

        /* Balance due to operators = booking value minus the online deposit. */
        const kpis = [
            { label: 'Buchungen gesamt', value: bookings.length, icon: 'ticket', tone: 'primary' },
            { label: 'Buchungswert gesamt', value: money.format(totalValue), icon: 'bank-card', tone: 'info' },
            { label: 'Erhaltene Anzahlungen', value: money.format(deposits), icon: 'wallet', tone: 'success', emphasize: true },
            { label: 'Erstattungen', value: money.format(refunds), icon: 'arrow-go-back', tone: 'danger',
                caption: refunded === 1 ? `${refunded} erstattete Buchung` : `${refunded} erstattete Buchungen` },
            { label: 'Offener Betrag an Betreiber', value: money.format(totalValue - deposits), icon: 'money-euro', tone: 'secondary' },
            { label: 'Stornierte Buchungen', value: cancelled, icon: 'calendar-close', tone: 'danger',
                caption: (refunded === 1 ? `${refunded} Erstattung` : `${refunded} Erstattungen`) + ' separat ausgewiesen' }
        ];

        document.getElementById('deposit-kpis').innerHTML = kpis.map((kpi) => `
            <div class="kpi">
                <span class="kpi-icon tone-${kpi.tone}">${icon(kpi.icon)}</span>
                <div class="kpi-body">
                    <span class="kpi-label">${escapeHtml(kpi.label)}</span>
                    <p class="kpi-value${kpi.emphasize ? ' is-positive' : ''}">${escapeHtml(kpi.value)}</p>
                    ${kpi.caption ? `<p class="kpi-caption">${escapeHtml(kpi.caption)}</p>` : ''}
                </div>
            </div>`).join('');
    }

    function renderOperatorOverview(bookings) {
        const rows = Object.entries(OPERATORS)
            .map(([id, operator]) => {
                const matches = bookings.filter((booking) => booking.operator === id);
                return { id, name: operator.name, count: matches.length, deposits: sum(matches, 'deposit') };
            })
            .filter((row) => row.count > 0 || !operatorSelect.value);

        document.getElementById('operator-overview').innerHTML = rows.length
            ? rows.map((row) => `
                <tr>
                    <td>
                        <button type="button" class="operator-link" data-operator="${row.id}">
                            ${escapeHtml(row.name)}
                        </button>
                    </td>
                    <td class="text-end">${row.count}</td>
                    <td class="text-end">${money.format(row.deposits)}</td>
                </tr>`).join('')
            : `<tr><td colspan="3" class="table-empty">Keine Betreiber entsprechen diesen Filtern.</td></tr>`;

    }

    function renderBookings(bookings) {
        const totalPages = Math.max(1, Math.ceil(bookings.length / PAGE_SIZE));
        if (currentPage > totalPages) currentPage = totalPages;
        const start = (currentPage - 1) * PAGE_SIZE;
        const pageItems = bookings.slice(start, start + PAGE_SIZE);

        document.getElementById('bookings-body').innerHTML = pageItems.length
            ? pageItems.map((booking) => {
                const status = STATUSES[booking.status];
                const detailsHref = `booking-details.html?ref=${encodeURIComponent(booking.ref)}`;
                return `
                <tr>
                    <td><a class="booking-ref" href="${detailsHref}">${escapeHtml(booking.ref)}</a></td>
                    <td>${formatDate(booking.date)}</td>
                    <td>${escapeHtml(operatorName(booking.operator))}</td>
                    <td class="is-wrap-col">${escapeHtml(booking.experienceName)}</td>
                    <td class="text-end">${booking.adults + booking.children}</td>
                    <td class="text-end">${money.format(booking.value)}</td>
                    <td class="text-end">${money.format(booking.deposit)}</td>
                    <td class="text-end">${booking.refund ? money.format(booking.refund) : '–'}</td>
                    <td><span class="badge tone-${status.tone}">${escapeHtml(status.label)}</span></td>
                    <td class="text-end">
                        <a class="btn btn-view btn-icon" href="${detailsHref}" aria-label="${escapeHtml(booking.ref)} anzeigen">
                            ${icon('eye')}
                        </a>
                    </td>
                </tr>`;
            }).join('')
            : `<tr><td colspan="10" class="table-empty">Keine Buchungen entsprechen diesen Filtern.</td></tr>`;

        document.getElementById('bookings-caption').textContent = bookingCountLabel(bookings.length);
        renderPagination(bookings.length, totalPages, start);
    }

    function renderPagination(total, totalPages, start) {
        const host = document.getElementById('bookings-pagination');
        const meta = document.getElementById('bookings-pagination-meta');
        const pagesHost = document.getElementById('bookings-pagination-pages');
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

    function render(resetPage = false) {
        if (resetPage) currentPage = 1;
        toInput.min = fromInput.value;
        fromInput.max = toInput.value;
        const bookings = bookingsInPeriod();
        renderKpis(bookings);
        renderOperatorOverview(bookings);
        renderBookings(bookingsForTable());
    }

    /* ---------- CSV export ---------- */
    function csvCell(value) {
        const text = String(value);
        return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    }

    function exportCsv() {
        const bookings = bookingsInPeriod();
        if (!bookings.length) {
            showToast('Für diese Filter gibt es keine Buchungen zum Exportieren.');
            return;
        }

        const header = [
            'Buchung', 'Reisedatum', 'Betreiber', 'Erlebnis', 'Erwachsene', 'Kinder',
            'Buchungswert (EUR)', 'Anzahlung (EUR)', 'Erstattung (EUR)', 'Status'
        ];
        const rows = bookings.map((booking) => [
            booking.ref, booking.date, operatorName(booking.operator), booking.experienceName,
            booking.adults, booking.children, booking.value, booking.deposit, booking.refund,
            STATUSES[booking.status].label
        ]);
        const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');

        /* The byte-order mark makes Excel read the file as UTF-8. */
        const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `molofy-deposits-${fromInput.value}-to-${toInput.value}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        showToast(`${bookingCountLabel(bookings.length)} exportiert.`);
    }

    /* ---------- Setup ---------- */
    function initFilters() {
        const dates = BOOKINGS.map((booking) => booking.date).sort();
        fromInput.value = dates[0];
        toInput.value = dates[dates.length - 1];
        operatorSelect.insertAdjacentHTML('beforeend', Object.entries(OPERATORS)
            .map(([id, operator]) => `<option value="${id}">${escapeHtml(operator.name)}</option>`).join(''));

        form.addEventListener('change', (event) => {
            if (!event.target.value && event.target.type === 'date') {
                event.target.value = event.target === fromInput ? dates[0] : dates[dates.length - 1];
            }
            toInput.min = fromInput.value;
            fromInput.max = toInput.value;
        });
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            render(true);
        });

        document.getElementById('export-deposits').addEventListener('click', exportCsv);
        document.getElementById('operator-overview').addEventListener('click', (event) => {
            const button = event.target.closest('[data-operator]');
            if (!button) return;
            operatorSelect.value = button.dataset.operator;
            render(true);
            document.getElementById('underlying-bookings').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });

        document.getElementById('booking-table-search').addEventListener('input', (event) => {
            tableSearch = event.target.value.trim().toLowerCase();
            render(true);
        });

        sortSelect.addEventListener('change', () => {
            currentPage = 1;
            renderBookings(bookingsForTable());
        });

        document.getElementById('bookings-pagination').addEventListener('click', (event) => {
            const pageNumber = event.target.closest('[data-page-number]')?.dataset.pageNumber;
            const direction = event.target.closest('[data-page]')?.dataset.page;
            const totalPages = Math.max(1, Math.ceil(bookingsForTable().length / PAGE_SIZE));

            if (pageNumber) currentPage = Number(pageNumber);
            else if (direction === 'prev' && currentPage > 1) currentPage -= 1;
            else if (direction === 'next' && currentPage < totalPages) currentPage += 1;
            else return;

            renderBookings(bookingsForTable());
        });
    }

    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = USER.name; });
    document.querySelectorAll('[data-user-email]').forEach((el) => { el.textContent = USER.email; });
    initFilters();
    render();
    document.getElementById('footer-year').textContent = new Date().getFullYear();
})();
