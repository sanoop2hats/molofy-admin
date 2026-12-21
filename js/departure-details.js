/* ==========================================================================
   Departure details page: seats summary, actions and booking list
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;
    const { EXPERIENCES, operatorName } = window.MolofyCatalog;
    const { STATUS, getDeparture, saveDeparture, refreshStatus, getManualBookings, saveManualBookings } = window.MolofyDepartures;

    const USER = { name: 'Testbenutzer', email: 'molofy@test.com' };
    const DEPOSIT_RATE = 0.2;
    const PAGE_SIZE = 10;
    const GUEST_NAMES = [
        'Anna Müller', 'Peter Weber', 'Laura Bianchi', 'Jonas Keller', 'Sophie Martin',
        'Marco Rossi', 'Elena Fischer', 'Thomas Braun', 'Giulia Conti', 'Hans Richter',
        'Clara Novak', 'Luca Esposito', 'Mia Hofmann', 'Paul Schneider', 'Sara Greco',
        'Felix Wagner', 'Nina Becker', 'Andrea Colombo', 'Emma Schulz', 'David Klein'
    ];
    const BOOKING_STATUSES = {
        confirmed: { label: 'Bestätigt', tone: 'info' },
        completed: { label: 'Abgeschlossen', tone: 'success' },
        'cancelled-late': { label: 'Storniert', tone: 'danger' },
        'refunded-free': { label: 'Erstattet', tone: 'secondary' },
        'refunded-weather': { label: 'Erstattet (Wetter)', tone: 'primary' }
    };

    const root = document.getElementById('departure-details-root');
    const closeDepartureModal = document.getElementById('close-departure-modal');
    const createBookingModal = document.getElementById('create-booking-modal');
    const dayFmt = new Intl.DateTimeFormat('de-DE', {
        day: '2-digit', month: 'short', year: 'numeric'
    });
    const money = new Intl.NumberFormat('de-DE', {
        style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0
    });

    const BOOKING_OVERRIDES_KEY = 'molofy-departure-booking-overrides';
    const BOOKING_LOOKUP_KEY = 'molofy-departure-booking-lookup';

    let departureId = new URLSearchParams(window.location.search).get('id') || '';
    let tableSearch = '';
    let currentPage = 1;
    let departureBookings = [];
    let activeDeparture = null;

    function badge(statusKey, prominent = false) {
        const status = STATUS[statusKey] || STATUS.available;
        const tone = statusKey === 'closed' ? 'danger' : status.tone;
        const classes = prominent ? 'badge departure-status-badge' : 'badge';
        return `<span class="${classes} tone-${tone}">${escapeHtml(status.label)}</span>`;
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

    function pluralBookings(count) {
        return count === 1 ? `${count} Buchung` : `${count} Buchungen`;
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
        const experience = EXPERIENCES[item.experienceId];
        const todayIso = new Date().toISOString().slice(0, 10);
        const bookings = getManualBookings(item.id).map((manual) => {
            const value = manual.adults * experience.priceAdult + manual.children * experience.priceChild;
            return {
                ref: manual.ref,
                guest: manual.guest,
                email: manual.email || '',
                mobile: manual.mobile || manual.contact || '',
                address: manual.address || '',
                note: manual.note || '',
                date: item.date,
                operator: item.operator,
                experienceName: item.experienceName,
                adults: manual.adults,
                children: manual.children,
                value,
                deposit: Math.round(value * DEPOSIT_RATE),
                refund: 0,
                status: 'confirmed',
                bookedBy: 'admin'
            };
        });
        let remainingGuests = item.sold - bookings.reduce((sum, row) => sum + row.adults + row.children, 0);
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
                status,
                bookedBy: 'guest'
            });

            remainingGuests -= party;
            index += 1;
        }

        return applyBookingOverrides(bookings);
    }

    function saveBookingLookup(item, bookings) {
        let lookup = {};
        try {
            lookup = JSON.parse(sessionStorage.getItem(BOOKING_LOOKUP_KEY) || '{}');
        } catch (e) {
            lookup = {};
        }
        bookings.forEach((booking, index) => {
            const [firstName, ...rest] = booking.guest.split(' ');
            const lastName = rest.join(' ');
            const cancelled = booking.status === 'cancelled-late' || isRefundedStatus(booking.status);
            lookup[booking.ref] = {
                ref: booking.ref,
                firstName,
                lastName,
                email: booking.email || `${firstName}.${lastName}`.toLowerCase()
                    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
                    .replace(/[^a-z.]/g, '') + '@example.com',
                phoneCode: booking.mobile ? '' : '+49',
                phone: booking.mobile || String(15100000000 + (hash(booking.ref) % 900000000)),
                address: booking.address || '',
                bookedBy: booking.bookedBy,
                experience: item.experienceId,
                date: item.date,
                time: item.time,
                adults: booking.adults,
                children: booking.children,
                bookingStatus: cancelled ? 'cancelled' : 'confirmed',
                paymentStatus: isRefundedStatus(booking.status) && booking.status !== 'cancelled-late' ? 'refunded' : 'paid',
                boardingStatus: cancelled ? null : booking.status === 'completed' ? 'checked-in' : 'not-checked-in',
                checkedInAt: booking.status === 'completed' ? `${item.date}T08:30:00` : null,
                stripe: `pi_3MolofyDep${String(index + 1).padStart(2, '0')}${booking.ref.replace(/\D/g, '').slice(-4)}`,
                note: booking.note || '',
                departureId: item.id
            };
        });
        sessionStorage.setItem(BOOKING_LOOKUP_KEY, JSON.stringify(lookup));
    }

    function filteredBookings() {
        if (!tableSearch) return departureBookings;
        return departureBookings.filter((booking) => {
            const statusLabel = BOOKING_STATUSES[booking.status].label;
            const haystack = [
                booking.ref, booking.guest, booking.experienceName, operatorName(booking.operator),
                booking.status, statusLabel, booking.date, booking.bookedBy === 'admin' ? 'admin' : 'gast'
            ].join(' ').toLowerCase();
            return haystack.includes(tableSearch);
        });
    }

    function renderNotFound() {
        document.getElementById('page-subtitle').textContent = 'Diese Abfahrt wurde nicht gefunden.';
        document.getElementById('breadcrumb-label').textContent = 'Nicht gefunden';
        root.innerHTML = `
            <section class="card">
                <div class="card-body">
                    <p class="mb-3">Keine Abfahrt entspricht diesem Link.</p>
                    <a class="btn btn-primary" href="departures.html">Zurück zu Abfahrten</a>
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

        const isClosed = item.status === 'closed';
        const stillToBoard = Math.max(item.sold - item.checkedIn, 0);
        const boardingProgress = item.sold ? Math.round((item.checkedIn / item.sold) * 100) : 0;
        activeDeparture = item;
        departureBookings = buildBookings(item);
        if (item.status === 'closed' && item.closedWithBulkRefund) refundBookings(departureBookings);
        saveBookingLookup(item, departureBookings);

        root.innerHTML = `
            <section class="card departure-details-card">
                <div class="card-header">
                    <div>
                        <div class="departure-heading-row">
                            <h4 class="card-title mb-0">Abfahrtsdetails</h4>
                            ${isClosed ? badge(item.status, true) : ''}
                        </div>
                        <p class="text-muted mb-0">${escapeHtml(item.experienceName)} · ${escapeHtml(item.time)} – ${escapeHtml(item.returnTime)}</p>
                    </div>
                    <div class="departure-top-actions">
                        <button type="button" class="btn btn-primary-blue" data-open-booking${isClosed || !item.remaining ? ' disabled' : ''}${isClosed ? ' title="Abfahrt ist geschlossen"' : !item.remaining ? ' title="Keine freien Plätze verfügbar"' : ''}>
                            ${icon('ticket')}<span>Buchung erstellen</span>
                        </button>
                        <button type="button" class="btn ${isClosed ? 'btn-primary' : 'btn-danger'}" data-open-close>
                            ${icon(isClosed ? 'check' : 'calendar-close')}<span>${isClosed ? 'Wieder öffnen' : 'Abfahrt schließen'}</span>
                        </button>
                        <a class="btn btn-light" href="departures.html">Zurück zur Liste</a>
                    </div>
                </div>
                <div class="card-body">
                    <div class="kpi-grid departure-kpi-grid">
                        ${[
                            { label: 'Online-Platzlimit', value: item.onlineLimit, icon: 'ticket', tone: 'primary' },
                            { label: 'Verkaufte Sitzplätze', value: item.sold, icon: 'check', tone: 'success' },
                            { label: 'Verbleibende Sitzplätze', value: item.remaining, icon: 'calendar', tone: 'secondary' }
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
                        <span class="seat-chip is-sold">Verkauft: ${item.sold}</span>
                        <span class="seat-chip is-held">Reserviert: ${item.held}</span>
                        <span class="seat-chip is-remaining">Verbleibend: ${item.remaining}</span>
                    </div>

                    <div class="details-grid departure-meta-grid">
                        <article class="card detail-card">
                            <div class="card-header">
                                <h5 class="card-title">Abfahrtsinfos</h5>
                            </div>
                            <div class="card-body">
                                <dl class="detail-rows">
                                    ${[
                                        ['Boot', escapeHtml(item.boatName)],
                                        ['Bootskapazität', `${item.boatCapacity} Gäste`],
                                        ['Online-Platzlimit', `${item.onlineLimit} Plätze`],
                                        ['Betreiber / Anbieter', escapeHtml(operatorName(item.operator))],
                                        ['Abfahrtsdatum', dayFmt.format(new Date(`${item.date}T00:00:00`))],
                                        ['Abfahrtsstatus', badge(item.status)]
                                    ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}
                                </dl>
                            </div>
                        </article>
                        <article class="card detail-card">
                            <div class="card-header">
                                <h5 class="card-title">Boarding-Status</h5>
                            </div>
                            <div class="card-body">
                                <dl class="detail-rows">
                                    ${[
                                        ['Verkaufte Sitzplätze', String(item.sold)],
                                        ['Eingecheckte Gäste', String(item.checkedIn)],
                                        ['Noch nicht geboardet', String(stillToBoard)],
                                        ['Boarding-Fortschritt', `${boardingProgress}%`]
                                    ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}
                                </dl>
                                <p class="text-muted departure-boarding-note">Eine separate Passagierliste ist in dieser Ansicht nicht enthalten.</p>
                            </div>
                        </article>
                    </div>

                    ${item.note ? `<div class="alert alert-info close-refund-alert">${icon('info')}<div><strong>Interne Notiz</strong><div>${escapeHtml(item.note)}</div></div></div>` : ''}

                </div>
            </section>

            <section class="card departure-bookings-card" id="departure-bookings" aria-labelledby="departure-bookings-title">
                <div class="card-header bookings-table-header">
                    <div class="bookings-table-heading">
                        <h4 class="card-title" id="departure-bookings-title">Buchungsliste</h4>
                        <span class="text-muted" id="departure-bookings-caption"></span>
                    </div>
                    <div class="departure-bookings-toolbar">
                        ${canRefundAll(item) ? `
                            <button type="button" class="btn btn-primary" data-refund-all-bookings>
                                ${icon('arrow-go-back')}
                                <span>Alle erstatten</span>
                            </button>` : ''}
                        <div class="form-field table-search mb-0">
                            <label class="visually-hidden" for="departure-booking-search">Buchungen suchen</label>
                            <input type="search" class="form-control" id="departure-booking-search"
                                placeholder="Buchung suchen" autocomplete="off"
                                value="${escapeHtml(tableSearch)}">
                        </div>
                    </div>
                </div>
                <div class="table-responsive bookings-table">
                    <table class="table">
                        <thead>
                            <tr>
                                <th scope="col" class="is-sticky-col">Buchung</th>
                                <th scope="col">Gast</th>
                                <th scope="col">Reisedatum</th>
                                <th scope="col">Betreiber</th>
                                <th scope="col">Erlebnis</th>
                                <th scope="col" class="text-end">Gäste</th>
                                <th scope="col" class="text-end">Buchungswert</th>
                                <th scope="col" class="text-end">Anzahlung</th>
                                <th scope="col" class="text-end">Erstattung</th>
                                <th scope="col">Gebucht von</th>
                                <th scope="col">Status</th>
                                <th scope="col" class="text-end">Aktionen</th>
                            </tr>
                        </thead>
                        <tbody id="departure-bookings-body"></tbody>
                    </table>
                </div>
                <div class="table-pagination" id="departure-bookings-pagination" hidden>
                    <p class="table-pagination-meta text-muted mb-0" id="departure-bookings-pagination-meta"></p>
                    <nav class="pagination" aria-label="Seiten der Buchungsliste">
                        <button type="button" class="btn btn-light btn-icon" data-booking-page="prev"
                            aria-label="Vorherige Seite">
                            ${icon('chevron-left')}
                        </button>
                        <div class="pagination-pages" id="departure-bookings-pagination-pages"></div>
                        <button type="button" class="btn btn-light btn-icon" data-booking-page="next"
                            aria-label="Nächste Seite">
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
                : `<button type="button" class="pagination-page${page === currentPage ? ' is-active' : ''}" data-booking-page-number="${page}" aria-label="Seite ${page}"${page === currentPage ? ' aria-current="page"' : ''}>${page}</button>`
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
                    <td><span class="badge tone-${booking.bookedBy === 'admin' ? 'info' : 'secondary'}">${booking.bookedBy === 'admin' ? 'Admin' : 'Gast'}</span></td>
                    <td><span class="badge tone-${status.tone}">${escapeHtml(status.label)}</span></td>
                    <td class="text-end">
                        <div class="table-row-actions">
                            <a class="btn btn-view btn-icon" href="${detailsHref}" aria-label="${escapeHtml(booking.ref)} anzeigen">
                                ${icon('eye')}
                            </a>
                            ${showRefund ? `
                                <button type="button" class="btn btn-view btn-icon" data-refund-booking="${escapeHtml(booking.ref)}"
                                    aria-label="${escapeHtml(booking.ref)} erstatten" title="Erstatten">
                                    ${icon('arrow-go-back')}
                                </button>` : ''}
                        </div>
                    </td>
                </tr>`;
            }).join('')
            : `<tr><td colspan="12" class="table-empty">${departureBookings.length
                ? 'Keine Buchungen entsprechen dieser Suche.'
                : 'Dieser Abfahrt sind keine Buchungen zugewiesen.'}</td></tr>`;

        caption.textContent = pluralBookings(bookings.length);
        renderBookingsPagination(bookings.length, totalPages, start);
    }

    function showModal(el) {
        el.hidden = false;
        document.body.classList.add('modal-open');
    }

    function hideModal(el) {
        el.hidden = true;
        if (!document.querySelector('.modal-root:not([hidden])')) {
            document.body.classList.remove('modal-open');
        }
    }

    function openCloseModal() {
        const item = getDeparture(departureId);
        if (!item) return;
        const isClosed = item.status === 'closed';
        const noteField = `
            <div class="form-field mb-0" style="margin-top:12px;">
                <label class="form-label" for="close-modal-note">Interne Notiz</label>
                <textarea class="form-control" id="close-modal-note" rows="4"
                    placeholder="Nur für Administratoren sichtbar">${escapeHtml(item.note || '')}</textarea>
            </div>`;

        document.getElementById('close-departure-modal-title').textContent =
            isClosed ? 'Abfahrt wieder öffnen' : 'Abfahrt schließen';
        document.getElementById('close-departure-modal-subtitle').textContent =
            `${item.experienceName} · ${dayFmt.format(new Date(`${item.date}T00:00:00`))} · ${item.time} – ${item.returnTime}`;
        document.getElementById('close-departure-modal-body').innerHTML = isClosed
            ? `
                <p class="mb-0">Öffnen Sie diese Abfahrt wieder, damit Gäste verbleibende Sitzplätze erneut buchen können.</p>
                ${noteField}`
            : `
                ${item.sold > 0 ? `
                    <div class="alert alert-warning close-refund-alert">
                        ${icon('info')}
                        <div>
                            <strong>Diese Abfahrt hat ${item.sold} bestätigte ${item.sold === 1 ? 'Buchungsplatz' : 'Buchungsplätze'}.</strong>
                            <div>Beim Schließen kann der Administrator betroffene Buchungen in einem Schritt stornieren und erstatten.</div>
                        </div>
                    </div>
                    <label class="form-field close-refund-option">
                        <input type="checkbox" id="close-modal-refund" checked>
                        <span>Betroffene Buchungen beim Schließen dieser Abfahrt stornieren und erstatten</span>
                    </label>
                    <p class="text-muted close-refund-hint mb-0">Wenn Sie dies deaktiviert lassen, können Sie einzelne Buchungen später in der Buchungsliste unten erstatten.</p>` : `
                    <p class="mb-0">Dieser Abfahrt sind derzeit keine bestätigten Buchungen zugewiesen.</p>`}
                ${noteField}`;
        document.getElementById('close-departure-modal-footer').innerHTML = `
            <button type="button" class="btn btn-light" data-modal-close>Abbrechen</button>
            <button type="button" class="btn ${isClosed ? 'btn-primary' : 'btn-danger'}" data-confirm-close="${isClosed ? 'reopen' : 'close'}">
                ${icon(isClosed ? 'check' : 'calendar-close')}<span>${isClosed ? 'Wieder öffnen' : 'Abfahrt schließen'}</span>
            </button>`;
        showModal(closeDepartureModal);
    }

    function confirmCloseModal(action) {
        const item = getDeparture(departureId);
        if (!item) return;
        item.note = document.getElementById('close-modal-note')?.value.trim() || item.note || '';

        if (action === 'close') {
            const withRefund = Boolean(document.getElementById('close-modal-refund')?.checked);
            item.status = 'closed';
            item.remaining = 0;
            item.closedWithBulkRefund = withRefund;
            saveDeparture(item);
            if (withRefund) refundBookings(buildBookings(item));
            hideModal(closeDepartureModal);
            showToast(withRefund
                ? 'Abfahrt geschlossen. Betroffene Buchungen zur Stornierung und Erstattung markiert.'
                : 'Abfahrt geschlossen. Nutzen Sie „Erstatten“ in der Buchungsliste unten, wenn Sie bereit sind.');
        } else {
            item.status = 'available';
            item.closedWithBulkRefund = false;
            refreshStatus(item);
            saveDeparture(item);
            hideModal(closeDepartureModal);
            showToast('Abfahrt wieder geöffnet.');
        }
        render();
    }

    function openCreateBookingModal() {
        const item = getDeparture(departureId);
        if (!item || item.status === 'closed') return;

        document.getElementById('create-booking-modal-subtitle').textContent =
            `${item.experienceName} · ${dayFmt.format(new Date(`${item.date}T00:00:00`))} · ${item.time} – ${item.returnTime}`;
        document.getElementById('create-booking-modal-body').innerHTML = `
            <fieldset>
                <div class="form-field mb-0">
                    <label class="form-label" for="cb-first-name">Vorname *</label>
                    <input type="text" class="form-control" id="cb-first-name" required>
                </div>
                <div class="form-field mb-0">
                    <label class="form-label" for="cb-last-name">Nachname *</label>
                    <input type="text" class="form-control" id="cb-last-name" required>
                </div>
                <div class="form-field mb-0">
                    <label class="form-label" for="cb-email">E-Mail</label>
                    <input type="email" class="form-control" id="cb-email">
                </div>
                <div class="form-field mb-0">
                    <label class="form-label" for="cb-mobile">Mobilnummer *</label>
                    <input type="tel" class="form-control" id="cb-mobile" placeholder="+49 151 23456789" required>
                </div>
                <div class="form-field mb-0">
                    <label class="form-label" for="cb-adults">Erwachsene *</label>
                    <input type="number" class="form-control" id="cb-adults" min="0" max="${item.remaining}" value="1">
                </div>
                <div class="form-field mb-0">
                    <label class="form-label" for="cb-children">Kinder</label>
                    <input type="number" class="form-control" id="cb-children" min="0" max="${item.remaining}" value="0">
                </div>
                <div class="form-field mb-0">
                    <label class="form-label" for="cb-street">Straße und Hausnummer</label>
                    <input type="text" class="form-control" id="cb-street" placeholder="Beispielstraße 12">
                </div>
                <div class="form-field mb-0">
                    <label class="form-label" for="cb-city">PLZ und Ort</label>
                    <input type="text" class="form-control" id="cb-city" placeholder="80331 München">
                </div>
                <div class="form-field mb-0">
                    <label class="form-label" for="cb-country">Land</label>
                    <select class="form-control" id="cb-country">
                        <option value="">— Bitte wählen —</option>
                        <option value="Deutschland">Deutschland</option>
                        <option value="Österreich">Österreich</option>
                        <option value="Schweiz">Schweiz</option>
                        <option value="Italien">Italien</option>
                        <option value="Frankreich">Frankreich</option>
                        <option value="Niederlande">Niederlande</option>
                        <option value="Belgien">Belgien</option>
                        <option value="Spanien">Spanien</option>
                        <option value="Vereinigtes Königreich">Vereinigtes Königreich</option>
                        <option value="Luxemburg">Luxemburg</option>
                        <option value="Norwegen">Norwegen</option>
                        <option value="Schweden">Schweden</option>
                        <option value="USA">USA</option>
                        <option value="Australien">Australien</option>
                        <option value="Sonstiges">Sonstiges</option>
                    </select>
                </div>
                <div class="form-field mb-0 seat-booking-note">
                    <label class="form-label" for="cb-note">Notiz</label>
                    <textarea class="form-control" id="cb-note" rows="2"></textarea>
                </div>
            </fieldset>`;
        showModal(createBookingModal);
        document.getElementById('cb-first-name')?.focus();
    }

    function submitCreateBooking(event) {
        event.preventDefault();
        const item = getDeparture(departureId);
        if (!item || item.status === 'closed') return;

        const firstName = document.getElementById('cb-first-name').value.trim();
        const lastName = document.getElementById('cb-last-name').value.trim();
        const mobile = document.getElementById('cb-mobile').value.trim();
        const adults = Number(document.getElementById('cb-adults').value);
        const children = Number(document.getElementById('cb-children').value);
        if (!firstName || !lastName) {
            showToast('Bitte Vor- und Nachname eingeben.');
            return;
        }
        if (!mobile || !/^[+\d][\d\s\-()]{6,}$/.test(mobile)) {
            showToast('Bitte eine gültige Mobilnummer eingeben.');
            return;
        }
        if (!Number.isInteger(adults) || !Number.isInteger(children) || adults < 0 || children < 0 || adults + children < 1) {
            showToast('Bitte mindestens einen Platz angeben.');
            return;
        }
        if (adults + children > item.remaining) {
            showToast(`Es sind nur noch ${item.remaining} Plätze verfügbar.`);
            return;
        }

        const guest = `${firstName} ${lastName}`;
        const address = [
            document.getElementById('cb-street').value.trim(),
            document.getElementById('cb-city').value.trim(),
            document.getElementById('cb-country').value.trim()
        ].filter(Boolean).join(', ');
        const booking = {
            ref: `MLF-M${Date.now().toString().slice(-6)}`,
            guest,
            email: document.getElementById('cb-email').value.trim(),
            mobile,
            address,
            adults,
            children,
            note: document.getElementById('cb-note').value.trim()
        };
        saveManualBookings(item.id, [booking, ...getManualBookings(item.id)]);
        item.sold += adults + children;
        refreshStatus(item);
        saveDeparture(item);
        tableSearch = '';
        currentPage = 1;
        hideModal(createBookingModal);
        showToast(`Buchung ${booking.ref} für ${guest} erstellt. ${adults + children} ${adults + children === 1 ? 'Platz' : 'Plätze'} gebucht, verfügbar: ${item.remaining}.`);
        render();
    }

    function bindEvents() {
        root.addEventListener('click', (event) => {
            const bookingBtn = event.target.closest('[data-open-booking]');
            if (bookingBtn && !bookingBtn.disabled) {
                openCreateBookingModal();
                return;
            }

            const closeBtn = event.target.closest('[data-open-close]');
            if (closeBtn) {
                openCloseModal();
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
                showToast(`Erstattung erfasst für ${pluralBookings(pending.length)}.`);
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
                showToast(`Erstattung erfasst für ${booking.ref}.`);
                render();
                return;
            }

        });

        root.addEventListener('input', (event) => {
            if (event.target.id !== 'departure-booking-search') return;
            tableSearch = event.target.value.trim().toLowerCase();
            currentPage = 1;
            renderBookingsTable();
        });

        closeDepartureModal.addEventListener('click', (event) => {
            if (event.target.closest('[data-modal-close]')) {
                hideModal(closeDepartureModal);
                return;
            }
            const confirmBtn = event.target.closest('[data-confirm-close]');
            if (confirmBtn) confirmCloseModal(confirmBtn.dataset.confirmClose);
        });

        createBookingModal.addEventListener('click', (event) => {
            if (event.target.closest('[data-modal-close]')) hideModal(createBookingModal);
        });
        document.getElementById('create-booking-form').addEventListener('submit', submitCreateBooking);
        document.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape') return;
            hideModal(closeDepartureModal);
            hideModal(createBookingModal);
        });
    }

    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = USER.name; });
    document.querySelectorAll('[data-user-email]').forEach((el) => { el.textContent = USER.email; });
    bindEvents();
    render();
    document.getElementById('footer-year').textContent = new Date().getFullYear();
})();
