/* ==========================================================================
   Departure details page: seats summary, actions and booking list
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;
    const { EXPERIENCES, operatorName } = window.MolofyCatalog;
    const { STATUS, getDeparture, saveDeparture, refreshStatus } = window.MolofyDepartures;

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
    const dayFmt = new Intl.DateTimeFormat('de-DE', {
        day: '2-digit', month: 'short', year: 'numeric'
    });
    const money = new Intl.NumberFormat('de-DE', {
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
                    <p class="text-muted">Die Verfügbarkeit beginnt beim Online-Platzlimit des Erlebnisses (${item.onlineLimit}). Sie dürfen nicht unter verkaufte oder reservierte Plätze (${min}) fallen oder die Bootskapazität (${max}) überschreiten.</p>
                    <div class="form-field mb-0">
                        <label class="form-label" for="adjust-seats">Zugewiesene Plätze *</label>
                        <input type="number" class="form-control" id="adjust-seats" min="${min}" max="${max}" value="${item.allocated}">
                    </div>
                </div>
                <div class="action-panel-footer">
                    <button type="button" class="btn btn-light" data-panel-action="cancel">Abbrechen</button>
                    <button type="button" class="btn btn-primary" data-panel-action="save-adjust">Zuweisung speichern</button>
                </div>`;
        }

        if (activeAction === 'close') {
            if (item.status === 'closed') {
                return `
                    <div class="action-panel-body">
                        <p class="mb-0">Öffnen Sie diese Abfahrt wieder, damit Gäste verbleibende Plätze erneut buchen können.</p>
                        <div class="form-field mb-0" style="margin-top:12px;">
                            <label class="form-label" for="close-internal-note">Interne Notiz</label>
                            <textarea class="form-control" id="close-internal-note" rows="4"
                                placeholder="Nur für Administratoren sichtbar">${escapeHtml(item.note || '')}</textarea>
                        </div>
                    </div>
                    <div class="action-panel-footer">
                        <button type="button" class="btn btn-light" data-panel-action="cancel">Abbrechen</button>
                        <button type="button" class="btn btn-primary" data-panel-action="confirm-reopen">Abfahrt wieder öffnen</button>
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
                            <input type="checkbox" id="close-refund" checked>
                            <span>Betroffene Buchungen beim Schließen dieser Abfahrt stornieren und erstatten</span>
                        </label>
                        <p class="text-muted close-refund-hint mb-0">Wenn Sie dies deaktiviert lassen, können Sie einzelne Buchungen später in der Buchungsliste unten erstatten.</p>` : `
                        <p class="mb-0">Dieser Abfahrt sind derzeit keine bestätigten Buchungen zugewiesen.</p>`}
                    <div class="form-field mb-0" style="margin-top:12px;">
                        <label class="form-label" for="close-internal-note">Interne Notiz</label>
                        <textarea class="form-control" id="close-internal-note" rows="4"
                            placeholder="Nur für Administratoren sichtbar">${escapeHtml(item.note || '')}</textarea>
                    </div>
                </div>
                <div class="action-panel-footer">
                    <button type="button" class="btn btn-light" data-panel-action="cancel">Abbrechen</button>
                    <button type="button" class="btn btn-danger" data-panel-action="confirm-close">Abfahrt schließen</button>
                </div>`;
        }

        return '';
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

        const actions = [
            { id: 'adjust', label: 'Verfügbare Plätze anpassen', icon: 'equalizer' },
            {
                id: 'close',
                label: item.status === 'closed' ? 'Abfahrt wieder öffnen' : 'Abfahrt schließen',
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
                        <h4 class="card-title">Abfahrtsdetails</h4>
                        <p class="text-muted mb-0">${escapeHtml(item.experienceName)} · ${escapeHtml(item.time)} – ${escapeHtml(item.returnTime)}</p>
                    </div>
                    <a class="btn btn-light" href="departures.html">Zurück zur Liste</a>
                </div>
                <div class="card-body">
                    <div class="kpi-grid departure-kpi-grid">
                        ${[
                            { label: 'Online-Platzlimit', value: item.onlineLimit, icon: 'ticket', tone: 'primary' },
                            { label: 'Zugewiesene Plätze', value: item.allocated, icon: 'equalizer', tone: 'info' },
                            { label: 'Verkaufte Plätze', value: item.sold, icon: 'check', tone: 'success' },
                            { label: 'Verbleibende Plätze', value: item.remaining, icon: 'calendar', tone: 'secondary' }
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
                                        ['Verkaufte Plätze', String(item.sold)],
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

                    <section class="departure-actions">
                        <h5 class="section-title">Abfahrtsaktionen</h5>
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
            : `<tr><td colspan="11" class="table-empty">${departureBookings.length
                ? 'Keine Buchungen entsprechen dieser Suche.'
                : 'Dieser Abfahrt sind keine Buchungen zugewiesen.'}</td></tr>`;

        caption.textContent = pluralBookings(bookings.length);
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
                    showToast(`Die Zuweisung darf nicht unter verkaufte und reservierte Plätze (${min}) fallen.`);
                    return;
                }
                if (value > max) {
                    showToast(`Die Zuweisung darf die Bootskapazität (${max}) nicht überschreiten.`);
                    return;
                }
                item.allocated = value;
                refreshStatus(item);
                saveDeparture(item);
                activeAction = null;
                showToast('Platzzuweisung aktualisiert.');
                render();
                return;
            }

            if (action === 'confirm-reopen') {
                item.note = document.getElementById('close-internal-note')?.value.trim() || item.note || '';
                item.status = 'available';
                item.closedWithBulkRefund = false;
                refreshStatus(item);
                saveDeparture(item);
                activeAction = null;
                showToast('Abfahrt wieder geöffnet.');
                render();
                return;
            }

            if (action === 'confirm-close') {
                const refund = document.getElementById('close-refund');
                const withRefund = Boolean(refund && refund.checked);
                item.note = document.getElementById('close-internal-note')?.value.trim() || item.note || '';
                item.status = 'closed';
                item.closedWithBulkRefund = withRefund;
                saveDeparture(item);
                if (withRefund) {
                    refundBookings(buildBookings(item));
                }
                activeAction = null;
                showToast(withRefund
                    ? 'Abfahrt geschlossen. Betroffene Buchungen zur Stornierung und Erstattung markiert.'
                    : 'Abfahrt geschlossen. Nutzen Sie „Erstatten“ in der Buchungsliste unten, wenn Sie bereit sind.');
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
