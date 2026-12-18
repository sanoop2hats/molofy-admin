/* ==========================================================================
   Booking details page: overview panels and expandable administrator actions
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;
    const { OPERATORS, EXPERIENCES, boatById } = window.MolofyCatalog;
    const DEPOSIT_RATE = 0.2;
    const USER = { name: 'Testbenutzer', email: 'molofy@test.com' };

    const BOOKING_STATUS = {
        confirmed: { label: 'Bestätigt', tone: 'success' },
        pending: { label: 'Ausstehend', tone: 'warning' },
        cancelled: { label: 'Storniert', tone: 'danger' }
    };

    const PAYMENT_STATUS = {
        paid: { label: 'Bezahlt', tone: 'success' },
        pending: { label: 'Ausstehend', tone: 'warning' },
        refunded: { label: 'Erstattet', tone: 'info' },
        'partially-refunded': { label: 'Teilweise erstattet', tone: 'primary' },
        'refund-pending': { label: 'Erstattung ausstehend', tone: 'warning' },
        failed: { label: 'Fehlgeschlagen', tone: 'danger' },
        'needs-review': { label: 'Prüfung erforderlich', tone: 'warning' }
    };

    const BOARDING_STATUS = {
        'checked-in': { label: 'Eingecheckt', tone: 'success' },
        'not-checked-in': { label: 'Nicht eingecheckt', tone: 'muted' }
    };

    const MOVE_REASONS = ['Wetterbedingungen', 'Gastwunsch', 'Betreiberwunsch', 'Terminkonflikt', 'Sonstiges'];
    const UNDO_REASONS = ['Fälschlich eingecheckt', 'Gast hat Boardingbereich verlassen', 'Falsche Buchung gescannt', 'Sonstiges'];

    const DEPARTURES = {
        caribbean: [
            { date: '2026-12-13', time: '09:00', seats: 12 },
            { date: '2026-12-14', time: '09:00', seats: 8 },
            { date: '2026-12-15', time: '09:00', seats: 4 }
        ],
        sailing: [
            { date: '2026-12-13', time: '09:30', seats: 10 },
            { date: '2026-12-14', time: '08:45', seats: 6 },
            { date: '2026-12-16', time: '09:30', seats: 3 }
        ],
        yacht: [
            { date: '2026-12-13', time: '10:00', seats: 9 },
            { date: '2026-12-15', time: '10:00', seats: 7 },
            { date: '2026-12-17', time: '10:00', seats: 2 }
        ]
    };

    const RAW = [
        { ref: 'MLF-2026-00001', firstName: 'Anna', lastName: 'Müller', email: 'anna.mueller@example.com', phoneCode: '+49', phone: '15123456789', experience: 'caribbean', date: '2026-12-12', time: '09:00', adults: 3, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in', checkedInAt: '2026-12-12T08:45:00', stripe: 'pi_3MolofyAnna01', note: 'Gast hat wenn möglich Boarding am Vormittag gewünscht.' },
        { ref: 'MLF-2026-00002', firstName: 'Peter', lastName: 'Weber', email: 'peter.weber@example.com', phoneCode: '+49', phone: '17098765432', experience: 'sailing', date: '2026-12-12', time: '09:30', adults: 2, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofyPeter02', note: '' },
        { ref: 'MLF-2026-00003', firstName: 'Laura', lastName: 'Bianchi', email: 'laura.bianchi@example.com', phoneCode: '+39', phone: '3331234567', experience: 'yacht', date: '2026-12-13', time: '10:00', adults: 4, children: 0, bookingStatus: 'pending', paymentStatus: 'pending', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofyLaura03', note: 'Warten auf Bestätigung der Anzahlung.' },
        { ref: 'MLF-2026-00004', firstName: 'Jonas', lastName: 'Keller', email: 'jonas.keller@example.com', phoneCode: '+49', phone: '15222233445', experience: 'caribbean', date: '2026-12-13', time: '09:00', adults: 2, children: 1, bookingStatus: 'cancelled', paymentStatus: 'refunded', boardingStatus: null, checkedInAt: null, stripe: 'pi_3MolofyJonas04', note: 'Mehr als 24 Stunden vor Abfahrt storniert.' },
        { ref: 'MLF-2026-00005', firstName: 'Sophie', lastName: 'Martin', email: 'sophie.martin@example.com', phoneCode: '+33', phone: '612345678', experience: 'sailing', date: '2026-12-14', time: '08:45', adults: 3, children: 0, bookingStatus: 'confirmed', paymentStatus: 'needs-review', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofySophie05', note: 'Zahlung zur manuellen Prüfung markiert.' },
        { ref: 'MLF-2026-00006', firstName: 'Marco', lastName: 'Rossi', email: 'marco.rossi@example.com', phoneCode: '+39', phone: '3409988776', experience: 'yacht', date: '2026-12-14', time: '10:00', adults: 6, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in', checkedInAt: '2026-12-14T09:40:00', stripe: 'pi_3MolofyMarco06', note: '' },
        { ref: 'MLF-2026-00007', firstName: 'Elena', lastName: 'Fischer', email: 'elena.fischer@example.com', phoneCode: '+49', phone: '17655544332', experience: 'caribbean', date: '2026-12-15', time: '09:00', adults: 1, children: 0, bookingStatus: 'confirmed', paymentStatus: 'failed', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofyElena07', note: '' },
        { ref: 'MLF-2026-00008', firstName: 'Thomas', lastName: 'Braun', email: 'thomas.braun@example.com', phoneCode: '+49', phone: '15111122334', experience: 'sailing', date: '2026-12-15', time: '09:30', adults: 2, children: 2, bookingStatus: 'cancelled', paymentStatus: 'partially-refunded', boardingStatus: null, checkedInAt: null, stripe: 'pi_3MolofyThomas08', note: 'Teilerstattung genehmigt.' },
        { ref: 'MLF-2026-00009', firstName: 'Giulia', lastName: 'Conti', email: 'giulia.conti@example.com', phoneCode: '+39', phone: '3471122334', experience: 'yacht', date: '2026-12-16', time: '10:00', adults: 4, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in', checkedInAt: '2026-12-16T09:50:00', stripe: 'pi_3MolofyGiulia09', note: '' },
        { ref: 'MLF-2026-00010', firstName: 'Hans', lastName: 'Richter', email: 'hans.richter@example.com', phoneCode: '+49', phone: '16044556677', experience: 'caribbean', date: '2026-12-16', time: '09:00', adults: 2, children: 0, bookingStatus: 'pending', paymentStatus: 'refund-pending', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofyHans10', note: '' },
        { ref: 'MLF-2026-00011', firstName: 'Clara', lastName: 'Novak', email: 'clara.novak@example.com', phoneCode: '+49', phone: '17233445566', experience: 'sailing', date: '2026-12-17', time: '08:45', adults: 5, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in', checkedInAt: '2026-12-17T08:20:00', stripe: 'pi_3MolofyClara11', note: '' },
        { ref: 'MLF-2026-00012', firstName: 'Luca', lastName: 'Esposito', email: 'luca.esposito@example.com', phoneCode: '+39', phone: '3387766554', experience: 'yacht', date: '2026-12-17', time: '10:00', adults: 2, children: 0, bookingStatus: 'cancelled', paymentStatus: 'refunded', boardingStatus: null, checkedInAt: null, stripe: 'pi_3MolofyLuca12', note: '' },
        { ref: 'MLF-2026-00013', firstName: 'Mia', lastName: 'Hofmann', email: 'mia.hofmann@example.com', phoneCode: '+49', phone: '15988776655', experience: 'caribbean', date: '2026-12-18', time: '09:00', adults: 3, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofyMia13', note: '' },
        { ref: 'MLF-2026-00014', firstName: 'Paul', lastName: 'Schneider', email: 'paul.schneider@example.com', phoneCode: '+49', phone: '16322110099', experience: 'sailing', date: '2026-12-18', time: '09:30', adults: 2, children: 0, bookingStatus: 'confirmed', paymentStatus: 'needs-review', boardingStatus: 'checked-in', checkedInAt: '2026-12-18T09:05:00', stripe: 'pi_3MolofyPaul14', note: '' },
        { ref: 'MLF-2026-00015', firstName: 'Sara', lastName: 'Greco', email: 'sara.greco@example.com', phoneCode: '+39', phone: '3495544332', experience: 'yacht', date: '2026-12-19', time: '10:00', adults: 4, children: 2, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in', checkedInAt: '2026-12-19T09:35:00', stripe: 'pi_3MolofySara15', note: '' },
        { ref: 'MLF-2026-00016', firstName: 'Felix', lastName: 'Wagner', email: 'felix.wagner@example.com', phoneCode: '+49', phone: '15766554433', experience: 'caribbean', date: '2026-12-19', time: '09:00', adults: 2, children: 0, bookingStatus: 'pending', paymentStatus: 'pending', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofyFelix16', note: '' },
        { ref: 'MLF-2026-00017', firstName: 'Nina', lastName: 'Becker', email: 'nina.becker@example.com', phoneCode: '+49', phone: '17199887766', experience: 'sailing', date: '2026-12-20', time: '08:45', adults: 3, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in', checkedInAt: '2026-12-20T08:15:00', stripe: 'pi_3MolofyNina17', note: '' },
        { ref: 'MLF-2026-00018', firstName: 'Andrea', lastName: 'Colombo', email: 'andrea.colombo@example.com', phoneCode: '+39', phone: '3201122334', experience: 'yacht', date: '2026-12-20', time: '10:00', adults: 6, children: 0, bookingStatus: 'cancelled', paymentStatus: 'failed', boardingStatus: null, checkedInAt: null, stripe: 'pi_3MolofyAndrea18', note: '' },
        { ref: 'MLF-2026-00019', firstName: 'Emma', lastName: 'Schulz', email: 'emma.schulz@example.com', phoneCode: '+49', phone: '15233445566', experience: 'caribbean', date: '2026-12-21', time: '09:00', adults: 2, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in', checkedInAt: '2026-12-21T08:40:00', stripe: 'pi_3MolofyEmma19', note: '' },
        { ref: 'MLF-2026-00020', firstName: 'David', lastName: 'Klein', email: 'david.klein@example.com', phoneCode: '+49', phone: '17622334455', experience: 'sailing', date: '2026-12-21', time: '09:30', adults: 4, children: 0, bookingStatus: 'confirmed', paymentStatus: 'partially-refunded', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofyDavid20', note: 'Ein Erwachsener nach der Buchung storniert.' }
    ];

    /* Dashboard deposit overview uses a separate historical set — include it so dashboard links open. */
    const DASHBOARD_RAW = [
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
    ];

    const DEPARTURE_TIMES = Object.fromEntries(
        Object.values(EXPERIENCES).map((experience) => [experience.id, experience.time])
    );
    const GUEST_POOL = [
        ['Anna', 'Müller', '+49'], ['Peter', 'Weber', '+49'], ['Laura', 'Bianchi', '+39'],
        ['Jonas', 'Keller', '+49'], ['Sophie', 'Martin', '+33'], ['Marco', 'Rossi', '+39'],
        ['Elena', 'Fischer', '+49'], ['Giulia', 'Conti', '+39'], ['Hans', 'Richter', '+49'],
        ['Clara', 'Novak', '+49']
    ];

    function mapDashboardStatus(status) {
        if (status === 'cancelled-late') return { bookingStatus: 'cancelled', paymentStatus: 'refunded', boardingStatus: null };
        if (status.startsWith('refunded')) return { bookingStatus: 'cancelled', paymentStatus: 'refunded', boardingStatus: null };
        if (status === 'completed') return { bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in' };
        return { bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'not-checked-in' };
    }

    function dashboardToRaw(item, index) {
        const [firstName, lastName, phoneCode] = GUEST_POOL[index % GUEST_POOL.length];
        const mapped = mapDashboardStatus(item.status);
        const checkedIn = mapped.boardingStatus === 'checked-in';
        return {
            ref: item.ref,
            firstName,
            lastName,
            email: `${firstName.toLowerCase()}.${lastName.toLowerCase().replace(/[^a-z]/g, '')}@example.com`,
            phoneCode,
            phone: String(15000000000 + index),
            experience: item.experience,
            date: item.date,
            time: DEPARTURE_TIMES[item.experience] || '09:00',
            adults: item.adults,
            children: item.children,
            bookingStatus: mapped.bookingStatus,
            paymentStatus: mapped.paymentStatus,
            boardingStatus: mapped.boardingStatus,
            checkedInAt: checkedIn ? `${item.date}T08:30:00` : null,
            stripe: `pi_3MolofyDash${String(index + 1).padStart(2, '0')}`,
            note: item.status === 'refunded-weather' ? 'Erstattung wegen wetterbedingter Absage.' : ''
        };
    }

    const money = new Intl.NumberFormat('en-IE', {
        style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0
    });
    const moneyExact = new Intl.NumberFormat('en-IE', {
        style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2
    });
    const shortDate = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: 'short', year: 'numeric' });
    const dateTime = new Intl.DateTimeFormat('de-DE', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const BOOKINGS = [...RAW, ...DASHBOARD_RAW.map(dashboardToRaw)].map(enrichBooking);
    let booking = null;

    const root = document.getElementById('booking-details-root');
    let activePanel = null;

    function panelBody() {
        return root.querySelector('.action-item.is-open .action-panel-body');
    }

    function enrichBooking(raw) {
        const experience = EXPERIENCES[raw.experience];
        const operator = OPERATORS[experience.operator];
        const boat = boatById(experience.boatId);
        const total = raw.adults * experience.priceAdult + raw.children * experience.priceChild;
        const deposit = Math.round(total * DEPOSIT_RATE);
        const cancelled = raw.bookingStatus === 'cancelled';
        const refundedFully = raw.paymentStatus === 'refunded';
        return {
            ...raw,
            guest: `${raw.firstName} ${raw.lastName}`,
            experienceName: experience.name,
            experienceShort: experience.short,
            operatorId: experience.operator,
            operatorName: operator.name,
            boatType: boat?.boatType || '',
            boatName: boat?.boatName || '',
            returnTime: experience.returnTime,
            priceAdult: experience.priceAdult,
            priceChild: experience.priceChild,
            guests: raw.adults + raw.children,
            total,
            deposit,
            balance: cancelled || refundedFully ? 0 : total - deposit,
            history: buildHistory(raw, experience, operator, total, deposit)
        };
    }

    function buildHistory(raw, experience, operator, total, deposit) {
        const seatCount = raw.adults + raw.children;
        const seatWord = seatCount === 1 ? 'Platz' : 'Plätze';
        const items = [
            { at: `${raw.date}T07:00:00`, title: 'Buchung erstellt', detail: `${raw.firstName} ${raw.lastName} hat ${seatCount} ${seatWord} für ${experience.name} reserviert.` },
            { at: `${raw.date}T07:01:00`, title: 'Anzahlung', detail: `${money.format(deposit)} über Stripe erfasst (${raw.stripe}).` },
            { at: `${raw.date}T07:02:00`, title: 'Bestätigungs-E-Mail gesendet', detail: `Gastbestätigung an ${raw.email} gesendet.` },
            { at: `${raw.date}T07:03:00`, title: 'Betreiber benachrichtigt', detail: `${operator.name} hat die Buchungsbenachrichtigung erhalten.` }
        ];
        if (raw.boardingStatus === 'checked-in' && raw.checkedInAt) {
            items.push({ at: raw.checkedInAt, title: 'Gast eingecheckt', detail: 'QR-Ticket beim Boarding gescannt.' });
        }
        if (raw.bookingStatus === 'cancelled') {
            items.push({ at: `${raw.date}T12:00:00`, title: 'Buchung storniert', detail: 'Administrator hat die Buchung storniert und die Erstattungsentscheidung verarbeitet.' });
        }
        if (raw.paymentStatus === 'needs-review' || raw.paymentStatus === 'failed') {
            items.push({ at: `${raw.date}T08:30:00`, title: 'Zahlung erfordert Aufmerksamkeit', detail: `Zahlungsstatus auf ${PAYMENT_STATUS[raw.paymentStatus].label} gesetzt.` });
        }
        return items.sort((a, b) => b.at.localeCompare(a.at));
    }

    function badge(map, key) {
        if (!key || !map[key]) return '–';
        const status = map[key];
        return `<span class="badge tone-${status.tone}">${escapeHtml(status.label)}</span>`;
    }

    function formatDay(iso) {
        return shortDate.format(new Date(`${iso}T00:00:00`));
    }

    function hoursUntilDeparture(booking) {
        const departure = new Date(`${booking.date}T${booking.time}:00`);
        return (departure.getTime() - Date.now()) / 36e5;
    }

    function freeCancellationEligible(booking) {
        return hoursUntilDeparture(booking) >= 24 && booking.bookingStatus !== 'cancelled';
    }

    function rows(entries) {
        return `<dl class="detail-rows">${entries.map(([label, value]) => `
            <div><dt>${escapeHtml(label)}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
    }

    function renderPage() {
        const checkedIn = booking.boardingStatus === 'checked-in';
        document.getElementById('breadcrumb-ref').textContent = booking.ref;
        document.title = `${booking.ref} | Buchungsdetails | Molofy Admin`;

        root.innerHTML = `
            <section class="card">
                <div class="card-header details-header border-0">
                    <div>
                        <h4 class="details-ref mb-1">${escapeHtml(booking.ref)}</h4>
                        <p class="text-muted mb-0">${escapeHtml(booking.experienceName)} · ${formatDay(booking.date)}, ${escapeHtml(booking.time)}</p>
                    </div>
                    <div>${badge(BOOKING_STATUS, booking.bookingStatus)}</div>
                </div>
                <div class="card-body">
                    <div class="details-grid">
                        <article class="card detail-card">
                            <div class="card-header">
                                <h5 class="card-title">Gastdaten</h5>
                            </div>
                            <div class="card-body">
                                ${rows([
                                    ['Vorname', escapeHtml(booking.firstName)],
                                    ['Nachname', escapeHtml(booking.lastName)],
                                    ['E-Mail-Adresse', escapeHtml(booking.email)],
                                    ['Mobilnummer', escapeHtml(`${booking.phoneCode} ${booking.phone}`.trim())],
                                    ...(booking.address ? [['Adresse', escapeHtml(booking.address)]] : []),
                                    ...(booking.bookedBy ? [['Gebucht von', booking.bookedBy === 'admin' ? 'Admin' : 'Gast']] : [])
                                ])}
                                <div class="detail-box-actions">
                                    <button type="button" class="btn btn-light btn-sm" data-action="edit-guest">${icon('pencil', 'me-1')}Gastdaten bearbeiten</button>
                                </div>
                            </div>
                        </article>

                        <article class="card detail-card">
                            <div class="card-header">
                                <h5 class="card-title">Erlebnisdetails</h5>
                            </div>
                            <div class="card-body">
                                ${rows([
                                    ['Erlebnis', escapeHtml(booking.experienceName)],
                                    ['Bootstyp / Betreiber', `${escapeHtml(booking.boatType)} · ${escapeHtml(booking.operatorName)}`],
                                    ['Abfahrt', `${formatDay(booking.date)}, ${escapeHtml(booking.time)} – ${escapeHtml(booking.returnTime)}`],
                                    ['Tickets', `${booking.adults} Erwachsene${booking.children ? `, ${booking.children} Kinder` : ''}`]
                                ])}
                            </div>
                        </article>

                        <article class="card detail-card">
                            <div class="card-header">
                                <h5 class="card-title">Zahlungsdetails</h5>
                            </div>
                            <div class="card-body">
                                ${rows([
                                    ['Buchungsbetrag gesamt', money.format(booking.total)],
                                    ['Gezahlte Anzahlung', `<span class="text-success">${money.format(booking.deposit)}</span>`],
                                    ['Restbetrag fällig', booking.balance ? money.format(booking.balance) : '–'],
                                    ['Stripe-Referenz', `<span class="text-overflow">${escapeHtml(booking.stripe)}</span>`],
                                    ['Zahlungsstatus', badge(PAYMENT_STATUS, booking.paymentStatus)]
                                ])}
                            </div>
                        </article>

                        <article class="card detail-card">
                            <div class="card-header">
                                <h5 class="card-title">Boardingdetails</h5>
                            </div>
                            <div class="card-body">
                                ${rows([
                                    ['Boardingstatus', badge(BOARDING_STATUS, booking.boardingStatus)],
                                    ['Check-in-Datum und -Uhrzeit', booking.checkedInAt ? escapeHtml(dateTime.format(new Date(booking.checkedInAt))) : '–']
                                ])}
                                <div class="qr-block">${icon('qr-code')} QR-Ticket ${checkedIn ? 'bereits gescannt' : 'bereit für Boarding'}</div>
                                ${checkedIn ? `<div class="detail-box-actions"><button type="button" class="btn btn-light btn-sm" data-action="undo-checkin">${icon('arrow-go-back', 'me-1')}Check-in rückgängig</button></div>` : ''}
                            </div>
                        </article>
                    </div>

                    <section class="card actions-card">
                        <div class="card-header"><h5 class="card-title">Buchungsaktionen</h5></div>
                        <div class="card-body">
                            <ul class="action-list">
                                ${[
                                    { id: 'edit-guest', label: 'Gastkontaktdaten bearbeiten', icon: 'pencil' },
                                    { id: 'move', label: 'Buchung auf andere Abfahrt verschieben', icon: 'calendar' },
                                    { id: 'resend-guest', label: 'Erste / zweite Bestätigung erneut senden', icon: 'mail', instant: true },
                                    { id: 'resend-operator', label: 'Buchungs-E-Mail an Betreiber erneut senden', icon: 'send-plane', instant: true },
                                    { id: 'note', label: 'Interne Notizen hinzufügen', icon: 'sticky-note' },
                                    { id: 'undo-checkin', label: 'Check-in rückgängig', icon: 'arrow-go-back', disabled: !checkedIn },
                                    { id: 'cancel', label: 'Buchung stornieren und Erstattung bearbeiten', icon: 'close-circle', danger: true, disabled: booking.bookingStatus === 'cancelled' }
                                ].map((item) => `
                                <li class="action-item${activePanel === item.id ? ' is-open' : ''}${item.danger ? ' is-danger' : ''}" data-panel="${item.id}">
                                    <button type="button" class="action-toggle${item.danger ? ' is-danger' : ''}" data-action="${item.id}"
                                        aria-expanded="${activePanel === item.id}" ${item.disabled ? 'disabled' : ''}>
                                        <span class="action-icon">${icon(item.icon)}</span>
                                        <span class="action-label">${item.label}</span>
                                        ${item.instant ? '' : `<span class="action-chevron">${icon('arrow-down')}</span>`}
                                    </button>
                                    ${item.instant ? '' : '<div class="action-panel"></div>'}
                                </li>`).join('')}
                            </ul>
                        </div>
                    </section>

                    <section class="card">
                        <div class="card-header">
                            <div>
                                <h5 class="card-title">Buchungsverlauf</h5>
                                <p class="text-muted mb-0">Chronologischer Verlauf von Buchung, Zahlung, E-Mail, Boarding und Administratoraktionen.</p>
                            </div>
                        </div>
                        <div class="card-body">
                            <ol class="history-list">
                                ${booking.history.map((item) => `
                                    <li class="history-item">
                                        <div class="history-time">${escapeHtml(dateTime.format(new Date(item.at)))}</div>
                                        <div class="history-body">
                                            <strong>${escapeHtml(item.title)}</strong>
                                            <span class="text-muted">${escapeHtml(item.detail)}</span>
                                        </div>
                                    </li>`).join('')}
                            </ol>
                            ${booking.note ? `<div class="alert alert-info">${icon('info')}<div><strong>Interne Notiz</strong><div>${escapeHtml(booking.note)}</div></div></div>` : ''}
                        </div>
                    </section>
                </div>
            </section>`;

        if (activePanel) {
            const openers = {
                'edit-guest': openEditGuest,
                move: openMoveBooking,
                'undo-checkin': openUndoCheckIn,
                cancel: openCancel,
                note: openNotes
            };
            openers[activePanel]?.();
        }
    }

    /* ---------- Expand / collapse panels ---------- */
    function closePanel() {
        activePanel = null;
        root.querySelectorAll('.action-item.is-open').forEach((item) => {
            item.classList.remove('is-open');
            item.querySelector('.action-toggle')?.setAttribute('aria-expanded', 'false');
            const panel = item.querySelector('.action-panel');
            if (panel) panel.innerHTML = '';
        });
    }

    function showPanel(action, { title, subtitle, body, footer }) {
        activePanel = action;
        root.querySelectorAll('.action-item').forEach((item) => {
            const open = item.dataset.panel === action;
            item.classList.toggle('is-open', open);
            item.querySelector('.action-toggle')?.setAttribute('aria-expanded', String(open));
            const panel = item.querySelector('.action-panel');
            if (!panel) return;
            if (!open) {
                panel.innerHTML = '';
                return;
            }
            panel.innerHTML = `
                <div class="action-panel-head">
                    <div>
                        <h5 class="detail-box-title mb-0">${escapeHtml(title)}</h5>
                        ${subtitle ? `<p class="text-muted mb-0">${escapeHtml(subtitle)}</p>` : ''}
                    </div>
                    <button type="button" class="btn btn-light btn-icon" data-panel-action="close" aria-label="Panel schließen">
                        ${icon('close')}
                    </button>
                </div>
                <div class="action-panel-body">${body}</div>
                <div class="action-panel-footer">${footer}</div>`;
        });
        panelBody()?.querySelector('input, select, textarea, button')?.focus();
    }

    function footerButtons(primaryLabel, primaryId) {
        return `
            <button type="button" class="btn btn-light" data-panel-action="reset">Zurücksetzen</button>
            <button type="button" class="btn btn-primary" data-panel-action="${primaryId}">${escapeHtml(primaryLabel)}</button>`;
    }

    function openEditGuest() {
        showPanel('edit-guest', {
            title: 'Gastdaten bearbeiten',
            subtitle: `Buchungsreferenz: ${booking.ref}`,
            body: `
                <form id="edit-guest-form" class="form-stack">
                    <div class="form-row form-row-2">
                        <div class="form-field"><label class="form-label" for="guest-first">Vorname *</label><input class="form-control" id="guest-first" name="firstName" required value="${escapeHtml(booking.firstName)}"></div>
                        <div class="form-field"><label class="form-label" for="guest-last">Nachname *</label><input class="form-control" id="guest-last" name="lastName" required value="${escapeHtml(booking.lastName)}"></div>
                    </div>
                    <div class="form-row form-row-2">
                        <div class="form-field"><label class="form-label" for="guest-email">E-Mail-Adresse *</label><input type="email" class="form-control" id="guest-email" name="email" required value="${escapeHtml(booking.email)}"></div>
                        <div class="form-field">
                            <label class="form-label" for="guest-phone">Telefonnummer</label>
                            <div class="phone-row">
                                <select class="form-control" name="phoneCode" id="guest-code">
                                    ${[['+49', 'DE +49'], ['+39', 'IT +39'], ['+33', 'FR +33']].map(([value, label]) =>
                                        `<option value="${value}"${booking.phoneCode === value ? ' selected' : ''}>${label}</option>`).join('')}
                                </select>
                                <input class="form-control" id="guest-phone" name="phone" value="${escapeHtml(booking.phone)}">
                            </div>
                        </div>
                    </div>
                    <div class="alert alert-info">${icon('info')}<div>Änderungen an den Gastkontaktdaten wirken sich nicht auf Buchung, reservierte Plätze, Anzahlung oder Restbetrag aus.</div></div>
                </form>`,
            footer: footerButtons('Änderungen speichern', 'save-guest')
        });
    }

    function samePriceExperiences(experienceId) {
        const source = EXPERIENCES[experienceId];
        return Object.entries(EXPERIENCES).filter(([, experience]) =>
            experience.priceAdult === source.priceAdult && experience.priceChild === source.priceChild);
    }

    function moveableDepartures(experienceId) {
        return (DEPARTURES[experienceId] || []).filter((item) =>
            !(experienceId === booking.experience && item.date === booking.date && item.time === booking.time));
    }

    function fillMoveDates(experienceId) {
        const dateSelect = document.getElementById('move-date');
        const dates = [...new Set(moveableDepartures(experienceId).map((item) => item.date))];
        dateSelect.innerHTML = dates.length
            ? dates.map((date) => `<option value="${date}">${formatDay(date)}</option>`).join('')
            : '<option value="">Keine Termine verfügbar</option>';
        dateSelect.disabled = !dates.length;
    }

    function openMoveBooking() {
        const experiences = samePriceExperiences(booking.experience);
        showPanel('move', {
            title: 'Buchung verschieben',
            subtitle: `Diese Buchung auf eine andere Abfahrt zum gleichen Preis verschieben · ${booking.ref}`,
            body: `
                <div class="detail-box" style="margin-bottom:16px;">
                    <h5 class="detail-box-title">Aktuelle Buchung</h5>
                    ${rows([
                        ['Hauptgast', escapeHtml(booking.guest)],
                        ['Erlebnis', escapeHtml(booking.experienceName)],
                        ['Abfahrtsdatum', formatDay(booking.date)],
                        ['Abfahrtszeit', escapeHtml(booking.time)],
                        ['Passagiere', `${booking.adults} Erwachsene${booking.children ? `, ${booking.children} Kinder` : ''}`],
                        ['Benötigte Plätze gesamt', String(booking.guests)],
                        ['Ticketpreise', `${money.format(booking.priceAdult)} Erwachsene · ${money.format(booking.priceChild)} Kinder`]
                    ])}
                </div>
                <form id="move-form" class="form-stack">
                    <div class="form-field">
                        <label class="form-label" for="move-experience">Neues Erlebnis *</label>
                        <select class="form-control" id="move-experience" name="experience" required>
                            ${experiences.map(([id, experience]) =>
                                `<option value="${id}"${id === booking.experience ? ' selected' : ''}>${escapeHtml(experience.name)} · Erwachsene ${money.format(experience.priceAdult)} / Kinder ${money.format(experience.priceChild)}</option>`).join('')}
                        </select>
                        <p class="text-muted mb-0" style="margin-top:4px;font-size:12px;">Es werden nur Erlebnisse mit dem gleichen Ticketpreis für Erwachsene und Kinder angezeigt.</p>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="move-date">Neues Abfahrtsdatum *</label>
                        <select class="form-control" id="move-date" name="date" required></select>
                    </div>
                    <div class="departure-options" id="move-slots"></div>
                    <div class="form-field">
                        <label class="form-label" for="move-reason">Grund für die Verschiebung *</label>
                        <select class="form-control" id="move-reason" name="reason" required>
                            <option value="">Grund auswählen</option>
                            ${MOVE_REASONS.map((reason) => `<option value="${escapeHtml(reason)}">${escapeHtml(reason)}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="move-notes">Interne Notizen (optional)</label>
                        <textarea class="form-control" id="move-notes" name="notes" rows="3" placeholder="Zusätzliche Informationen eingeben …"></textarea>
                    </div>
                    <div class="detail-box">
                        <h5 class="detail-box-title">Zahlungsübersicht</h5>
                        ${rows([
                            ['Ursprünglicher Buchungsbetrag', moneyExact.format(booking.total)],
                            ['Bereits gezahlte Anzahlung', `<span class="is-positive">${moneyExact.format(booking.deposit)}</span>`],
                            ['Verbleibender Restbetrag', moneyExact.format(booking.balance)],
                            ['Zusätzliche Zahlung', moneyExact.format(0)]
                        ]).replaceAll('detail-rows', 'summary-rows')}
                        <div class="alert alert-success">${icon('check')}<div>Bestehende Anzahlung und Buchungspreis bleiben erhalten. Eine Verschiebung ist nur zu Erlebnissen mit dem gleichen Ticketpreis möglich und nur bei ausreichend freien Plätzen.</div></div>
                    </div>
                    <label class="form-field" style="display:flex;gap:8px;align-items:center;margin-top:12px;">
                        <input type="checkbox" name="notify" checked> Aktualisierte Buchungsbestätigung und E-Ticket an den Gast senden
                    </label>
                    <div class="change-summary" id="move-summary"></div>
                </form>`,
            footer: footerButtons('Verschieben bestätigen', 'confirm-move')
        });
        fillMoveDates(booking.experience);
        renderMoveSlots();
        document.getElementById('move-experience').addEventListener('change', () => {
            fillMoveDates(document.getElementById('move-experience').value);
            renderMoveSlots();
        });
        document.getElementById('move-date').addEventListener('change', renderMoveSlots);
    }

    function renderMoveSlots() {
        const experienceId = document.getElementById('move-experience').value;
        const date = document.getElementById('move-date').value;
        const experience = EXPERIENCES[experienceId];
        const slots = moveableDepartures(experienceId).filter((item) => item.date === date);
        const host = document.getElementById('move-slots');
        host.innerHTML = slots.length
            ? slots.map((slot, index) => {
                const remaining = slot.seats - booking.guests;
                const enough = remaining >= 0;
                return `
                    <label class="departure-option">
                        <input type="radio" name="slot" value="${experienceId}|${slot.date}|${slot.time}" ${enough ? '' : 'disabled'} ${index === 0 && enough ? 'checked' : ''}>
                        <div>
                            <strong>${escapeHtml(slot.time)} – ${escapeHtml(experience.returnTime)}</strong>
                            <div class="text-muted">${enough ? `${remaining} Plätze nach der Verschiebung frei` : 'Nicht genügend Plätze für diese Buchung'}</div>
                        </div>
                        <span class="badge seat-badge tone-${enough ? 'success' : 'danger'}">${slot.seats} Plätze verfügbar</span>
                    </label>`;
            }).join('')
            : '<div class="text-muted">Für dieses Erlebnis und Datum sind keine Abfahrten verfügbar.</div>';
        updateMoveSummary();
        host.querySelectorAll('input[name=slot]').forEach((input) => input.addEventListener('change', updateMoveSummary));
    }

    function updateMoveSummary() {
        const selected = document.querySelector('#move-slots input[name=slot]:checked');
        const summary = document.getElementById('move-summary');
        if (!selected) {
            summary.innerHTML = '<div class="text-muted">Verfügbare Abfahrt auswählen.</div>';
            return;
        }
        const [experienceId, date, time] = selected.value.split('|');
        const experience = EXPERIENCES[experienceId];
        summary.innerHTML = `
            <div><span class="text-muted">Aktuell</span><strong>${escapeHtml(booking.experienceName)}</strong><span>${formatDay(booking.date)}, ${escapeHtml(booking.time)}</span></div>
            <div aria-hidden="true">→</div>
            <div><span class="text-muted">Neu</span><strong>${escapeHtml(experience.name)}</strong><span>${formatDay(date)}, ${escapeHtml(time)}</span></div>`;
    }

    function openUndoCheckIn() {
        if (booking.boardingStatus !== 'checked-in') {
            showToast('Für diese Buchung liegt kein Check-in vor.');
            return;
        }
        showPanel('undo-checkin', {
            title: 'Check-in rückgängig',
            subtitle: `Buchung #${booking.ref}`,
            body: `
                <p>Möchten Sie den Check-in für diese Buchung wirklich rückgängig machen?</p>
                <div class="detail-box" style="margin-bottom:16px;">
                    ${rows([
                        ['Hauptgast', escapeHtml(booking.guest)],
                        ['Erlebnis', escapeHtml(booking.experienceName)],
                        ['Passagiere', `${booking.adults} Erwachsene${booking.children ? `, ${booking.children} Kinder` : ''}`],
                        ['Passagiere gesamt', String(booking.guests)],
                        ['Eingecheckt am', escapeHtml(dateTime.format(new Date(booking.checkedInAt)))]
                    ])}
                </div>
                <form id="undo-form" class="form-stack">
                    <div class="form-field">
                        <label class="form-label" for="undo-reason">Grund für Rückgängigmachung *</label>
                        <select class="form-control" id="undo-reason" required>
                            <option value="">Grund auswählen</option>
                            ${UNDO_REASONS.map((reason) => `<option value="${escapeHtml(reason)}">${escapeHtml(reason)}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="undo-notes">Interne Notizen (optional)</label>
                        <textarea class="form-control" id="undo-notes" rows="3" placeholder="Zusätzliche Informationen eingeben …"></textarea>
                    </div>
                    <div class="alert alert-warning">${icon('info')}<div><strong>Hinweis</strong><div>Der Check-in wird für alle ${booking.guests} Passagiere rückgängig gemacht. Das QR-Ticket kann wieder gescannt werden. Buchungs- und Zahlungsdetails bleiben unverändert.</div></div></div>
                </form>`,
            footer: footerButtons('Check-in-Rückgängig bestätigen', 'confirm-undo')
        });
    }

    function cancellationImpactHtml(ticketCount, { allTickets = false } = {}) {
        const tickets = Number(ticketCount) || 0;
        const ticketLabel = allTickets
            ? `Alle ${booking.guests} Tickets werden storniert.`
            : (tickets === 1 ? '1 Ticket wird storniert.' : `${tickets} Tickets werden storniert.`);
        const seatLabel = tickets === 1 ? '1 Platz wird freigegeben.' : `${tickets} Plätze werden freigegeben.`;
        return `
            <div class="detail-box cancel-info-box" id="cancel-impact">
                <h5 class="detail-box-title">Auswirkungen der Stornierung</h5>
                <ul class="info-list">
                    <li>${ticketLabel}</li>
                    <li>${seatLabel}</li>
                    <li>Das QR-Ticket wird ungültig.</li>
                    <li>Gast und Betreiber werden benachrichtigt.</li>
                </ul>
            </div>`;
    }

    function openCancel() {
        const eligible = freeCancellationEligible(booking);
        showPanel('cancel', {
            title: 'Buchung stornieren',
            subtitle: `Buchungsreferenz: ${booking.ref}`,
            body: `
                <form id="cancel-form">
                    <div class="form-field">
                        <span class="form-label">Stornierungsart</span>
                        <div class="choice-grid">
                            <label class="choice-card">
                                <input type="radio" name="cancelType" value="full">
                                <span class="choice-card-body">
                                    <strong>Komplettstornierung</strong>
                                    <span class="choice-card-copy">Alle Tickets dieser Buchung stornieren.</span>
                                </span>
                            </label>
                            <label class="choice-card">
                                <input type="radio" name="cancelType" value="partial" checked>
                                <span class="choice-card-body">
                                    <strong>Teilstornierung</strong>
                                    <span class="choice-card-copy">Ausgewählte Ticketmengen stornieren und die übrigen Tickets behalten.</span>
                                </span>
                            </label>
                        </div>
                    </div>
                    <div id="cancel-fields"></div>
                </form>`,
            footer: footerButtons('Stornierung bestätigen', 'confirm-cancel', true)
        });
        const redraw = () => renderCancelFields(eligible);
        panelBody().querySelectorAll('input[name=cancelType]').forEach((input) => input.addEventListener('change', redraw));
        redraw();
    }

    function renderCancelFields(eligible) {
        const type = panelBody().querySelector('input[name=cancelType]:checked').value;
        const host = document.getElementById('cancel-fields');
        if (type === 'full') {
            host.innerHTML = `
                ${rows([
                    ['Abfahrtsdatum und -zeit', `${formatDay(booking.date)}, ${escapeHtml(booking.time)}`],
                    ['Erwachsene', String(booking.adults)],
                    ['Kinder', String(booking.children)],
                    ['Zu stornierende Tickets gesamt', String(booking.guests)],
                    ['Buchungswert gesamt', moneyExact.format(booking.total)],
                    ['Gezahlte Anzahlung', moneyExact.format(booking.deposit)],
                    ['Stornierungsberechtigung', eligible
                        ? '<span class="badge tone-success">Innerhalb der kostenlosen Stornofrist</span>'
                        : '<span class="badge tone-warning">Außerhalb der kostenlosen Stornofrist</span>']
                ])}
                <div class="form-row form-row-2">
                    <div class="form-field">
                        <label class="form-label">Erstattungsart *</label>
                        <select class="form-control" name="refundType" id="refund-type">
                            <option value="full"${eligible ? ' selected' : ''}>Vollerstattung</option>
                            <option value="partial">Teilerstattung</option>
                            <option value="none"${eligible ? '' : ' selected'}>Keine Erstattung</option>
                        </select>
                    </div>
                    <div class="form-field" id="refund-amount-field" hidden>
                        <label class="form-label" for="refund-amount">Erstattungsbetrag *</label>
                        <input type="number" min="0" max="${booking.deposit}" step="1" class="form-control" id="refund-amount" value="${Math.round(booking.deposit / 2)}">
                    </div>
                </div>
                <div class="form-field">
                    <label class="form-label" for="cancel-reason">Begründung der Stornierung *</label>
                    <textarea class="form-control" id="cancel-reason" rows="3" required placeholder="Grund für die Stornierung eingeben …"></textarea>
                </div>
                <div class="form-field">
                    <label class="form-label" for="cancel-internal-note">Interne Notiz</label>
                    <textarea class="form-control" id="cancel-internal-note" rows="3"
                        placeholder="Nur für Administratoren sichtbar">${escapeHtml(booking.note || '')}</textarea>
                </div>
                ${cancellationImpactHtml(booking.guests, { allTickets: true })}`;
            const refundType = document.getElementById('refund-type');
            const amountField = document.getElementById('refund-amount-field');
            const sync = () => { amountField.hidden = refundType.value !== 'partial'; };
            refundType.addEventListener('change', sync);
            sync();
            return;
        }

        host.innerHTML = `
            <p class="text-muted">Beispielpreise und Anzahlungsanteil. Ändern Sie die Mengen, um die Stornierung zu simulieren.</p>
            <table class="ticket-table">
                <thead><tr><th class="text-start">Tickettyp</th><th class="text-center">Ursprünglich</th><th class="text-center">Stornieren</th><th class="text-end">Verbleibend</th></tr></thead>
                <tbody>
                    <tr>
                        <td>Erwachsene (${money.format(booking.priceAdult)})</td>
                        <td class="text-center">${booking.adults}</td>
                        <td class="text-center"><select class="form-control" id="cancel-adults">${optionsUpTo(booking.adults)}</select></td>
                        <td class="text-end" id="remain-adults">${booking.adults}</td>
                    </tr>
                    <tr>
                        <td>Kinder (${money.format(booking.priceChild)})</td>
                        <td class="text-center">${booking.children}</td>
                        <td class="text-center"><select class="form-control" id="cancel-children">${optionsUpTo(booking.children)}</select></td>
                        <td class="text-end" id="remain-children">${booking.children}</td>
                    </tr>
                </tbody>
            </table>
            <div class="form-row form-row-2">
                <div class="form-field"><label class="form-label">Ursprünglicher Anzahlungsanteil</label><input class="form-control" value="${Math.round(DEPOSIT_RATE * 100)}%" readonly></div>
                <div class="form-field"><label class="form-label">Innerhalb der kostenlosen Stornofrist?</label>
                    <div style="display:flex;gap:16px;padding-top:8px;">
                        <label><input type="radio" name="freePeriod" value="yes"${eligible ? ' checked' : ''}> Ja</label>
                        <label><input type="radio" name="freePeriod" value="no"${eligible ? '' : ' checked'}> Nein</label>
                    </div>
                </div>
            </div>
            <div class="detail-box" id="partial-summary"></div>
            <div class="form-field" style="margin-top:12px;">
                <label class="form-label" for="cancel-reason">Begründung der Stornierung *</label>
                <textarea class="form-control" id="cancel-reason" rows="3" required placeholder="Grund für die Stornierung eingeben …"></textarea>
            </div>
            <div class="form-field">
                <label class="form-label" for="cancel-internal-note">Interne Notiz</label>
                <textarea class="form-control" id="cancel-internal-note" rows="3"
                    placeholder="Nur für Administratoren sichtbar">${escapeHtml(booking.note || '')}</textarea>
            </div>
            <div id="partial-impact-host"></div>`;
        ['cancel-adults', 'cancel-children'].forEach((id) => {
            document.getElementById(id).addEventListener('change', updatePartialSummary);
        });
        panelBody().querySelectorAll('input[name=freePeriod]').forEach((input) => input.addEventListener('change', updatePartialSummary));
        updatePartialSummary();
    }

    function optionsUpTo(max) {
        return Array.from({ length: max + 1 }, (_, value) => `<option value="${value}">${value}</option>`).join('');
    }

    function updatePartialSummary() {
        const cancelAdults = Number(document.getElementById('cancel-adults').value);
        const cancelChildren = Number(document.getElementById('cancel-children').value);
        const remainAdults = booking.adults - cancelAdults;
        const remainChildren = booking.children - cancelChildren;
        document.getElementById('remain-adults').textContent = remainAdults;
        document.getElementById('remain-children').textContent = remainChildren;

        const cancelledValue = cancelAdults * booking.priceAdult + cancelChildren * booking.priceChild;
        const revisedValue = remainAdults * booking.priceAdult + remainChildren * booking.priceChild;
        const depositRemaining = Math.round(revisedValue * DEPOSIT_RATE);
        const free = panelBody().querySelector('input[name=freePeriod]:checked').value === 'yes';
        const refund = free ? booking.deposit - depositRemaining : 0;

        const releasedSeats = cancelAdults + cancelChildren;
        const seatsBadge = releasedSeats === 1 ? '1 Platz' : `${releasedSeats} Plätze`;
        document.getElementById('partial-summary').innerHTML = `
            <h5 class="detail-box-title">Stornierungsübersicht</h5>
            ${rows([
                ['Ursprünglicher Buchungswert', moneyExact.format(booking.total)],
                ['Ursprünglich gezahlte Anzahlung', moneyExact.format(booking.deposit)],
                ['Wert stornierter Tickets', moneyExact.format(cancelledValue)],
                ['Angepasster Buchungswert', `<strong>${moneyExact.format(revisedValue)}</strong>`],
                ['Anzahlung für verbleibende Tickets', moneyExact.format(depositRemaining)],
                ['Anzahlungserstattung', `<span class="is-positive">${moneyExact.format(refund)}</span>`],
                ['Angepasster Restbetrag vor Boarding', `<strong>${moneyExact.format(Math.max(revisedValue - depositRemaining, 0))}</strong>`],
                ['Freigegebene Plätze', `<span class="badge tone-success">${seatsBadge}</span>`],
                ['Buchungsstatus', remainAdults + remainChildren > 0 ? badge(BOOKING_STATUS, 'confirmed') : badge(BOOKING_STATUS, 'cancelled')]
            ]).replaceAll('detail-rows', 'summary-rows')}`;

        const impactHost = document.getElementById('partial-impact-host');
        if (impactHost) {
            const seatsToCancel = cancelAdults + cancelChildren;
            impactHost.innerHTML = seatsToCancel > 0 ? cancellationImpactHtml(seatsToCancel) : '';
        }
    }

    function openNotes() {
        showPanel('note', {
            title: 'Interne Notizen hinzufügen',
            subtitle: booking.ref,
            body: `
                <form id="note-form">
                    <div class="form-field">
                        <label class="form-label" for="internal-note">Interne Notiz *</label>
                        <textarea class="form-control" id="internal-note" rows="5" required placeholder="Nur für Administratoren sichtbar">${escapeHtml(booking.note || '')}</textarea>
                    </div>
                </form>`,
            footer: footerButtons('Notiz speichern', 'save-note')
        });
    }

    /* ---------- Actions ---------- */
    function handleAction(action) {
        const instant = {
            'resend-guest': () => showToast(`Bestätigungs-E-Mail erneut an ${booking.email} gesendet.`),
            'resend-operator': () => showToast(`Betreiber-E-Mail erneut an ${booking.operatorName} gesendet.`)
        };
        if (instant[action]) {
            instant[action]();
            return;
        }

        if (activePanel === action) {
            closePanel();
            return;
        }

        const openers = {
            'edit-guest': openEditGuest,
            move: openMoveBooking,
            'undo-checkin': openUndoCheckIn,
            cancel: openCancel,
            note: openNotes
        };
        openers[action]?.();
    }

    function handlePanelAction(action) {
        if (action === 'close') {
            closePanel();
            return;
        }

        if (action === 'reset') {
            const reopen = activePanel;
            closePanel();
            const openers = {
                'edit-guest': openEditGuest,
                move: openMoveBooking,
                'undo-checkin': openUndoCheckIn,
                cancel: openCancel,
                note: openNotes
            };
            openers[reopen]?.();
            return;
        }

        if (action === 'save-guest') {
            const form = document.getElementById('edit-guest-form');
            if (!form.reportValidity()) return;
            booking.firstName = form.firstName.value.trim();
            booking.lastName = form.lastName.value.trim();
            booking.guest = `${booking.firstName} ${booking.lastName}`;
            booking.email = form.email.value.trim();
            booking.phoneCode = form.phoneCode.value;
            booking.phone = form.phone.value.trim();
            booking.history.unshift({
                at: new Date().toISOString(),
                title: 'Gastdaten aktualisiert',
                detail: `Kontaktdaten für ${booking.guest} gespeichert.`
            });
            closePanel();
            renderPage();
            showToast('Gastkontaktdaten aktualisiert.');
            return;
        }

        if (action === 'confirm-move') {
            const form = document.getElementById('move-form');
            const slot = form.querySelector('input[name=slot]:checked');
            if (!form.reason.value) {
                showToast('Bitte einen Grund für die Verschiebung angeben.');
                return;
            }
            if (!slot) {
                showToast('Verfügbare Abfahrt mit genügend Plätzen auswählen.');
                return;
            }
            const [experienceId, date, time] = slot.value.split('|');
            const experience = EXPERIENCES[experienceId];
            const source = EXPERIENCES[booking.experience];
            if (!experience || experience.priceAdult !== source.priceAdult || experience.priceChild !== source.priceChild) {
                showToast('Verschieben ist nur zu einem Erlebnis mit dem gleichen Ticketpreis möglich.');
                return;
            }
            const operator = OPERATORS[experience.operator];
            const boat = boatById(experience.boatId);
            booking.experience = experienceId;
            booking.experienceName = experience.name;
            booking.experienceShort = experience.short;
            booking.operatorId = experience.operator;
            booking.operatorName = operator.name;
            booking.boatType = boat?.boatType || '';
            booking.boatName = boat?.boatName || '';
            booking.returnTime = experience.returnTime;
            booking.date = date;
            booking.time = time;
            booking.history.unshift({
                at: new Date().toISOString(),
                title: 'Buchung verschoben',
                detail: `Verschoben nach ${experience.name} am ${formatDay(date)}, ${time}. Grund: ${form.reason.value}.`
            });
            closePanel();
            renderPage();
            showToast('Buchung auf die neue Abfahrt zum gleichen Preis verschoben.');
            return;
        }

        if (action === 'confirm-undo') {
            const form = document.getElementById('undo-form');
            if (!form.reportValidity()) return;
            booking.boardingStatus = 'not-checked-in';
            booking.checkedInAt = null;
            booking.history.unshift({
                at: new Date().toISOString(),
                title: 'Check-in rückgängig',
                detail: `Grund: ${document.getElementById('undo-reason').value}.`
            });
            closePanel();
            renderPage();
            showToast('Check-in wurde rückgängig gemacht.');
            return;
        }

        if (action === 'confirm-cancel') {
            const type = panelBody().querySelector('input[name=cancelType]:checked').value;
            const reason = document.getElementById('cancel-reason');
            if (!reason.value.trim()) {
                showToast('Begründung der Stornierung ist erforderlich.');
                reason.focus();
                return;
            }

            if (type === 'full') {
                const refundType = document.getElementById('refund-type').value;
                const amount = refundType === 'full' ? booking.deposit
                    : refundType === 'partial' ? Number(document.getElementById('refund-amount').value)
                        : 0;
                const cancelNote = document.getElementById('cancel-internal-note')?.value.trim();
                if (cancelNote) booking.note = cancelNote;
                booking.bookingStatus = 'cancelled';
                booking.boardingStatus = null;
                booking.checkedInAt = null;
                booking.balance = 0;
                booking.paymentStatus = amount >= booking.deposit ? 'refunded' : amount > 0 ? 'partially-refunded' : booking.paymentStatus;
                booking.history.unshift({
                    at: new Date().toISOString(),
                    title: 'Komplettstornierung',
                    detail: `Erstattung ${money.format(amount)}. ${reason.value.trim()}`
                });
                closePanel();
                renderPage();
                showToast('Buchung storniert und Erstattungsentscheidung gespeichert.');
                return;
            }

            const cancelAdults = Number(document.getElementById('cancel-adults').value);
            const cancelChildren = Number(document.getElementById('cancel-children').value);
            if (!cancelAdults && !cancelChildren) {
                showToast('Mindestens ein Ticket zum Stornieren auswählen.');
                return;
            }
            if (cancelAdults + cancelChildren >= booking.guests) {
                showToast('Für alle Tickets die Komplettstornierung verwenden.');
                return;
            }

            booking.adults -= cancelAdults;
            booking.children -= cancelChildren;
            booking.guests = booking.adults + booking.children;
            booking.total = booking.adults * booking.priceAdult + booking.children * booking.priceChild;
            const depositRemaining = Math.round(booking.total * DEPOSIT_RATE);
            const free = panelBody().querySelector('input[name=freePeriod]:checked').value === 'yes';
            const refund = free ? booking.deposit - depositRemaining : 0;
            const cancelNote = document.getElementById('cancel-internal-note')?.value.trim();
            if (cancelNote) booking.note = cancelNote;
            booking.deposit = depositRemaining;
            booking.balance = booking.total - booking.deposit;
            if (refund > 0) booking.paymentStatus = 'partially-refunded';
            booking.history.unshift({
                at: new Date().toISOString(),
                title: 'Teilstornierung',
                detail: `${cancelAdults} Erwachsene / ${cancelChildren} Kinder storniert. Erstattung ${money.format(refund)}. ${reason.value.trim()}`
            });
            closePanel();
            renderPage();
            showToast('Ausgewählte Tickets storniert. Verbleibende Buchung bleibt bestätigt.');
            return;
        }

        if (action === 'save-note') {
            const form = document.getElementById('note-form');
            if (!form.reportValidity()) return;
            booking.note = document.getElementById('internal-note').value.trim();
            booking.history.unshift({
                at: new Date().toISOString(),
                title: 'Interne Notiz hinzugefügt',
                detail: booking.note
            });
            closePanel();
            renderPage();
            showToast('Interne Notiz gespeichert.');
        }
    }

    function bindEvents() {
        root.addEventListener('click', (event) => {
            const panelAction = event.target.closest('[data-panel-action]');
            if (panelAction) {
                handlePanelAction(panelAction.dataset.panelAction);
                return;
            }

            const button = event.target.closest('[data-action]');
            if (button && !button.disabled) handleAction(button.dataset.action);
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && activePanel) {
                event.stopPropagation();
                closePanel();
            }
        });
    }

    function departureBooking(ref) {
        try {
            const raw = JSON.parse(sessionStorage.getItem('molofy-departure-booking-lookup') || '{}')[ref];
            return raw && EXPERIENCES[raw.experience] ? enrichBooking(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function init() {
        document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = USER.name; });
        document.querySelectorAll('[data-user-email]').forEach((el) => { el.textContent = USER.email; });
        document.getElementById('footer-year').textContent = new Date().getFullYear();

        const ref = new URLSearchParams(window.location.search).get('ref') || 'MLF-2026-00001';
        booking = BOOKINGS.find((item) => item.ref === ref) || departureBooking(ref);
        if (!booking) {
            root.innerHTML = `
                <section class="card"><div class="card-body">
                    <h4 class="card-title">Buchung nicht gefunden</h4>
                    <p class="text-muted">Keine Buchung entspricht <strong>${escapeHtml(ref)}</strong>.</p>
                    <a class="btn btn-primary" href="bookings.html">Zur Buchungsliste</a>
                </div></section>`;
            return;
        }

        bindEvents();
        renderPage();
    }

    init();
})();
