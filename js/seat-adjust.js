/* ==========================================================================
   Seat adjustment page: available seats and manually added bookings
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;
    const { STATUS, getDeparture, saveDeparture, refreshStatus, getManualBookings, saveManualBookings } = window.MolofyDepartures;

    const USER = { name: 'Testbenutzer', email: 'molofy@test.com' };
    const root = document.getElementById('seat-adjust-root');
    const departureId = new URLSearchParams(window.location.search).get('id') || '';
    const dayFmt = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: 'short', year: 'numeric' });

    function seats(booking) {
        return booking.adults + booking.children;
    }

    function renderNotFound() {
        document.getElementById('page-subtitle').textContent = 'Diese Abfahrt wurde nicht gefunden.';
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

        const status = STATUS[item.status] || STATUS.available;
        const isClosed = item.status === 'closed';
        const bookings = getManualBookings(item.id);
        const dateLabel = dayFmt.format(new Date(`${item.date}T00:00:00`));

        document.getElementById('page-subtitle').textContent =
            `${item.experienceName} · ${dateLabel} · ${item.time} – ${item.returnTime}`;

        root.innerHTML = `
            <section class="card">
                <div class="card-header">
                    <div>
                        <h4 class="card-title">Verfügbare Sitzplätze</h4>
                        <p class="text-muted mb-0">${escapeHtml(item.boatName)} · ${dateLabel} · ${escapeHtml(item.time)} – ${escapeHtml(item.returnTime)}</p>
                    </div>
                    <span class="badge tone-${status.tone}">${escapeHtml(status.label)}</span>
                </div>
                <div class="card-body">
                    <div class="kpi-grid departure-kpi-grid">
                        ${[
                            { label: 'Online-Platzlimit', value: item.onlineLimit, icon: 'ticket', tone: 'primary' },
                            { label: 'Zugewiesene Sitzplätze', value: item.allocated, icon: 'equalizer', tone: 'info' },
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
                </div>
            </section>

            <section class="card">
                <div class="card-header">
                    <div>
                        <h4 class="card-title">Buchung hinzufügen</h4>
                        <p class="text-muted mb-0">Jeder gebuchte Platz reduziert die verfügbaren Plätze.</p>
                    </div>
                </div>
                <div class="card-body">
                    ${isClosed ? `<div class="alert alert-warning close-refund-alert">${icon('info')}<div>Diese Abfahrt ist geschlossen. Öffnen Sie sie wieder, um Buchungen hinzuzufügen.</div></div>` : ''}
                    <form class="seat-booking-form" id="seat-booking-form" novalidate>
                        <fieldset ${isClosed || !item.remaining ? 'disabled' : ''}>
                            <div class="form-field mb-0">
                                <label class="form-label" for="booking-first-name">Vorname *</label>
                                <input type="text" class="form-control" id="booking-first-name" required>
                            </div>
                            <div class="form-field mb-0">
                                <label class="form-label" for="booking-last-name">Nachname *</label>
                                <input type="text" class="form-control" id="booking-last-name" required>
                            </div>
                            <div class="form-field mb-0">
                                <label class="form-label" for="booking-email">E-Mail</label>
                                <input type="email" class="form-control" id="booking-email">
                            </div>
                            <div class="form-field mb-0">
                                <label class="form-label" for="booking-mobile">Telefonnummer</label>
                                <input type="tel" class="form-control" id="booking-mobile">
                            </div>
                            <div class="form-field mb-0">
                                <label class="form-label" for="booking-adults">Erwachsene *</label>
                                <input type="number" class="form-control" id="booking-adults" min="0" max="${item.remaining}" value="1">
                            </div>
                            <div class="form-field mb-0">
                                <label class="form-label" for="booking-children">Kinder</label>
                                <input type="number" class="form-control" id="booking-children" min="0" max="${item.remaining}" value="0">
                            </div>
                            <div class="form-field mb-0">
                                <label class="form-label" for="booking-street">Straße und Hausnummer</label>
                                <input type="text" class="form-control" id="booking-street" placeholder="Beispielstraße 12">
                            </div>
                            <div class="form-field mb-0">
                                <label class="form-label" for="booking-city">PLZ und Ort</label>
                                <input type="text" class="form-control" id="booking-city" placeholder="80331 München">
                            </div>
                            <div class="form-field mb-0">
                                <label class="form-label" for="booking-country">Land</label>
                                <select class="form-control" id="booking-country">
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
                                    <option value="Sonstiges">Sonstiges</option>
                                </select>
                            </div>
                            <div class="form-field mb-0 seat-booking-note">
                                <label class="form-label" for="booking-note">Notiz</label>
                                <textarea class="form-control" id="booking-note" rows="2"></textarea>
                            </div>
                            <div class="seat-booking-submit">
                                <button type="submit" class="btn btn-primary">${icon('check')}<span>Buchung hinzufügen</span></button>
                            </div>
                        </fieldset>
                    </form>
                </div>
            </section>

            <section class="card">
                <div class="card-header">
                    <h4 class="card-title">Hinzugefügte Buchungen</h4>
                    <a class="btn btn-light" href="departures.html">Zurück zu Abfahrten</a>
                </div>
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th scope="col">Buchung</th>
                                <th scope="col">Name</th>
                                <th scope="col">E-Mail</th>
                                <th scope="col">Telefonnummer</th>
                                <th scope="col">Adresse</th>
                                <th scope="col" class="text-end">Erwachsene</th>
                                <th scope="col" class="text-end">Kinder</th>
                                <th scope="col" class="text-end">Plätze</th>
                                <th scope="col">Notiz</th>
                                <th scope="col" class="text-end">Aktionen</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${bookings.length ? bookings.map((booking) => `
                                <tr>
                                    <td>${escapeHtml(booking.ref)}</td>
                                    <td>${escapeHtml(booking.guest)}</td>
                                    <td>${escapeHtml(booking.email || '–')}</td>
                                    <td>${escapeHtml(booking.mobile || booking.contact || '–')}</td>
                                    <td class="seat-address-cell">${escapeHtml(booking.address || '–')}</td>
                                    <td class="text-end">${booking.adults}</td>
                                    <td class="text-end">${booking.children}</td>
                                    <td class="text-end">${seats(booking)}</td>
                                    <td>${escapeHtml(booking.note || '–')}</td>
                                    <td class="text-end">
                                        <button type="button" class="btn btn-view btn-icon" data-remove-booking="${escapeHtml(booking.ref)}"
                                            aria-label="${escapeHtml(booking.ref)} entfernen" title="Entfernen">
                                            ${icon('close-circle')}
                                        </button>
                                    </td>
                                </tr>`).join('') : '<tr><td colspan="10" class="table-empty">Noch keine Buchungen hinzugefügt.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </section>`;
    }

    function addBooking(event) {
        event.preventDefault();
        const item = getDeparture(departureId);
        if (!item) return;

        const firstName = document.getElementById('booking-first-name').value.trim();
        const lastName = document.getElementById('booking-last-name').value.trim();
        const adults = Number(document.getElementById('booking-adults').value);
        const children = Number(document.getElementById('booking-children').value);
        if (!firstName || !lastName) {
            showToast('Bitte Vor- und Nachname eingeben.');
            return;
        }
        const guest = `${firstName} ${lastName}`;
        if (!Number.isInteger(adults) || !Number.isInteger(children) || adults < 0 || children < 0 || adults + children < 1) {
            showToast('Bitte mindestens einen Platz angeben.');
            return;
        }
        if (adults + children > item.remaining) {
            showToast(`Es sind nur noch ${item.remaining} Plätze verfügbar.`);
            return;
        }

        const street = document.getElementById('booking-street').value.trim();
        const city = document.getElementById('booking-city').value.trim();
        const country = document.getElementById('booking-country').value.trim();
        const booking = {
            ref: `MLF-M${Date.now().toString().slice(-6)}`,
            guest,
            email: document.getElementById('booking-email').value.trim(),
            mobile: document.getElementById('booking-mobile').value.trim(),
            address: [street, city, country].filter(Boolean).join(', '),
            adults,
            children,
            note: document.getElementById('booking-note').value.trim()
        };
        saveManualBookings(item.id, [...getManualBookings(item.id), booking]);
        item.sold += seats(booking);
        refreshStatus(item);
        saveDeparture(item);
        showToast(`Buchung ${booking.ref} für ${booking.guest} erstellt. ${seats(booking)} ${seats(booking) === 1 ? 'Platz' : 'Plätze'} gebucht, verfügbar: ${item.remaining}.`);
        render();
    }

    function removeBooking(ref) {
        const item = getDeparture(departureId);
        if (!item) return;
        const bookings = getManualBookings(item.id);
        const booking = bookings.find((row) => row.ref === ref);
        if (!booking) return;

        saveManualBookings(item.id, bookings.filter((row) => row.ref !== ref));
        item.sold = Math.max(item.sold - seats(booking), 0);
        refreshStatus(item);
        saveDeparture(item);
        showToast(`${booking.ref} entfernt.`);
        render();
    }

    root.addEventListener('submit', addBooking);
    root.addEventListener('click', (event) => {
        const removeBtn = event.target.closest('[data-remove-booking]');
        if (removeBtn) removeBooking(removeBtn.dataset.removeBooking);
    });

    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = USER.name; });
    document.querySelectorAll('[data-user-email]').forEach((el) => { el.textContent = USER.email; });
    render();
    document.getElementById('footer-year').textContent = new Date().getFullYear();
})();
