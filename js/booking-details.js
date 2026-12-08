/* ==========================================================================
   Booking details page: overview panels and expandable administrator actions
   ========================================================================== */
(function () {
    'use strict';

    const { icon, escapeHtml, showToast } = window.MolofyUI;
    const DEPOSIT_RATE = 0.1;
    const USER = { name: 'Test User', email: 'test@example.com' };

    const OPERATORS = {
        'maddalena-sea-tours': { name: 'Maddalena Sea Tours', boatType: 'Catamaran' },
        'gallura-sailing': { name: 'Gallura Sailing', boatType: 'Sailing yacht' },
        'smeralda-yachts': { name: 'Smeralda Yachts', boatType: 'Motor yacht' }
    };

    const EXPERIENCES = {
        caribbean: { name: 'Discover the Caribbean of Europe', short: 'Island Tour', operator: 'maddalena-sea-tours', priceAdult: 150, priceChild: 130, returnTime: '16:30' },
        'island-hopping': { name: 'Maddalena Island Hopping', short: 'Island Hopping', operator: 'maddalena-sea-tours', priceAdult: 150, priceChild: 130, returnTime: '15:30' },
        sailing: { name: 'Maddalena Sailing Day', short: 'Coastal Tour', operator: 'gallura-sailing', priceAdult: 135, priceChild: 95, returnTime: '17:00' },
        'coastal-breeze': { name: 'Coastal Breeze Sail', short: 'Coastal Breeze', operator: 'gallura-sailing', priceAdult: 135, priceChild: 95, returnTime: '16:15' },
        yacht: { name: 'Private Motor Yacht', short: 'Private Yacht', operator: 'smeralda-yachts', priceAdult: 240, priceChild: 160, returnTime: '18:00' },
        'yacht-sunset': { name: 'Sunset Motor Yacht', short: 'Sunset Yacht', operator: 'smeralda-yachts', priceAdult: 240, priceChild: 160, returnTime: '19:00' }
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

    const MOVE_REASONS = ['Weather conditions', 'Guest request', 'Operator request', 'Schedule conflict', 'Other'];
    const UNDO_REASONS = ['Checked in by mistake', 'Guest left the boarding area', 'Wrong booking scanned', 'Other'];

    const DEPARTURES = {
        caribbean: [
            { date: '2026-12-13', time: '09:00', seats: 12 },
            { date: '2026-12-14', time: '09:00', seats: 8 },
            { date: '2026-12-15', time: '09:00', seats: 4 }
        ],
        'island-hopping': [
            { date: '2026-12-13', time: '10:30', seats: 11 },
            { date: '2026-12-14', time: '10:30', seats: 5 },
            { date: '2026-12-16', time: '10:30', seats: 9 }
        ],
        sailing: [
            { date: '2026-12-13', time: '09:30', seats: 10 },
            { date: '2026-12-14', time: '08:45', seats: 6 },
            { date: '2026-12-16', time: '09:30', seats: 3 }
        ],
        'coastal-breeze': [
            { date: '2026-12-13', time: '11:00', seats: 8 },
            { date: '2026-12-15', time: '11:00', seats: 7 },
            { date: '2026-12-17', time: '11:00', seats: 4 }
        ],
        yacht: [
            { date: '2026-12-13', time: '10:00', seats: 9 },
            { date: '2026-12-15', time: '10:00', seats: 7 },
            { date: '2026-12-17', time: '10:00', seats: 2 }
        ],
        'yacht-sunset': [
            { date: '2026-12-14', time: '16:00', seats: 6 },
            { date: '2026-12-16', time: '16:00', seats: 5 },
            { date: '2026-12-18', time: '16:00', seats: 3 }
        ]
    };

    const RAW = [
        { ref: 'MLF-2026-00001', firstName: 'Anna', lastName: 'Müller', email: 'anna.mueller@example.com', phoneCode: '+49', phone: '15123456789', experience: 'caribbean', date: '2026-12-12', time: '09:00', adults: 3, children: 1, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in', checkedInAt: '2026-12-12T08:45:00', stripe: 'pi_3MolofyAnna01', note: 'Guest requested morning boarding if possible.' },
        { ref: 'MLF-2026-00002', firstName: 'Peter', lastName: 'Weber', email: 'peter.weber@example.com', phoneCode: '+49', phone: '17098765432', experience: 'sailing', date: '2026-12-12', time: '09:30', adults: 2, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofyPeter02', note: '' },
        { ref: 'MLF-2026-00003', firstName: 'Laura', lastName: 'Bianchi', email: 'laura.bianchi@example.com', phoneCode: '+39', phone: '3331234567', experience: 'yacht', date: '2026-12-13', time: '10:00', adults: 4, children: 0, bookingStatus: 'pending', paymentStatus: 'pending', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofyLaura03', note: 'Awaiting deposit confirmation.' },
        { ref: 'MLF-2026-00004', firstName: 'Jonas', lastName: 'Keller', email: 'jonas.keller@example.com', phoneCode: '+49', phone: '15222233445', experience: 'caribbean', date: '2026-12-13', time: '09:00', adults: 2, children: 1, bookingStatus: 'cancelled', paymentStatus: 'refunded', boardingStatus: null, checkedInAt: null, stripe: 'pi_3MolofyJonas04', note: 'Cancelled more than 24 hours before departure.' },
        { ref: 'MLF-2026-00005', firstName: 'Sophie', lastName: 'Martin', email: 'sophie.martin@example.com', phoneCode: '+33', phone: '612345678', experience: 'sailing', date: '2026-12-14', time: '08:45', adults: 3, children: 0, bookingStatus: 'confirmed', paymentStatus: 'needs-review', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofySophie05', note: 'Payment flagged for manual review.' },
        { ref: 'MLF-2026-00006', firstName: 'Marco', lastName: 'Rossi', email: 'marco.rossi@example.com', phoneCode: '+39', phone: '3409988776', experience: 'yacht', date: '2026-12-14', time: '10:00', adults: 6, children: 0, bookingStatus: 'confirmed', paymentStatus: 'paid', boardingStatus: 'checked-in', checkedInAt: '2026-12-14T09:40:00', stripe: 'pi_3MolofyMarco06', note: '' },
        { ref: 'MLF-2026-00007', firstName: 'Elena', lastName: 'Fischer', email: 'elena.fischer@example.com', phoneCode: '+49', phone: '17655544332', experience: 'caribbean', date: '2026-12-15', time: '09:00', adults: 1, children: 0, bookingStatus: 'confirmed', paymentStatus: 'failed', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofyElena07', note: '' },
        { ref: 'MLF-2026-00008', firstName: 'Thomas', lastName: 'Braun', email: 'thomas.braun@example.com', phoneCode: '+49', phone: '15111122334', experience: 'sailing', date: '2026-12-15', time: '09:30', adults: 2, children: 2, bookingStatus: 'cancelled', paymentStatus: 'partially-refunded', boardingStatus: null, checkedInAt: null, stripe: 'pi_3MolofyThomas08', note: 'Partial refund approved.' },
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
        { ref: 'MLF-2026-00020', firstName: 'David', lastName: 'Klein', email: 'david.klein@example.com', phoneCode: '+49', phone: '17622334455', experience: 'sailing', date: '2026-12-21', time: '09:30', adults: 4, children: 0, bookingStatus: 'confirmed', paymentStatus: 'partially-refunded', boardingStatus: 'not-checked-in', checkedInAt: null, stripe: 'pi_3MolofyDavid20', note: 'One adult cancelled after booking.' }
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

    const DEPARTURE_TIMES = { caribbean: '09:00', sailing: '09:30', yacht: '10:00' };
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
            note: item.status === 'refunded-weather' ? 'Refunded due to weather cancellation.' : ''
        };
    }

    const money = new Intl.NumberFormat('en-IE', {
        style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0
    });
    const moneyExact = new Intl.NumberFormat('en-IE', {
        style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2
    });
    const shortDate = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const dateTime = new Intl.DateTimeFormat('en-GB', {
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
            boatType: operator.boatType,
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
        const items = [
            { at: `${raw.date}T07:00:00`, title: 'Booking created', detail: `${raw.firstName} ${raw.lastName} reserved ${raw.adults + raw.children} seats on ${experience.name}.` },
            { at: `${raw.date}T07:01:00`, title: 'Deposit payment', detail: `${money.format(deposit)} captured via Stripe (${raw.stripe}).` },
            { at: `${raw.date}T07:02:00`, title: 'Confirmation email sent', detail: `Guest confirmation sent to ${raw.email}.` },
            { at: `${raw.date}T07:03:00`, title: 'Operator notified', detail: `${operator.name} received the booking notification.` }
        ];
        if (raw.boardingStatus === 'checked-in' && raw.checkedInAt) {
            items.push({ at: raw.checkedInAt, title: 'Guest checked in', detail: 'QR ticket scanned at boarding.' });
        }
        if (raw.bookingStatus === 'cancelled') {
            items.push({ at: `${raw.date}T12:00:00`, title: 'Booking cancelled', detail: 'Administrator cancelled the booking and processed the refund decision.' });
        }
        if (raw.paymentStatus === 'needs-review' || raw.paymentStatus === 'failed') {
            items.push({ at: `${raw.date}T08:30:00`, title: 'Payment needs attention', detail: `Payment status set to ${PAYMENT_STATUS[raw.paymentStatus].label}.` });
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
        document.title = `${booking.ref} | Booking details | Molofy Admin`;

        root.innerHTML = `
            <section class="card">
                <div class="card-header details-header">
                    <div>
                        <p class="details-ref">${escapeHtml(booking.ref)}</p>
                        <p class="text-muted mb-0">${escapeHtml(booking.experienceName)} · ${formatDay(booking.date)}, ${escapeHtml(booking.time)}</p>
                    </div>
                    <div>${badge(BOOKING_STATUS, booking.bookingStatus)}</div>
                </div>
                <div class="card-body">
                    <div class="details-grid">
                        <article class="detail-box">
                            <h5 class="detail-box-title">Guest details</h5>
                            ${rows([
                                ['First name', escapeHtml(booking.firstName)],
                                ['Last name', escapeHtml(booking.lastName)],
                                ['Email address', escapeHtml(booking.email)],
                                ['Mobile number', escapeHtml(`${booking.phoneCode} ${booking.phone}`)]
                            ])}
                            <div class="detail-box-actions">
                                <button type="button" class="btn btn-light" data-action="edit-guest">${icon('pencil', 'me-1')}Edit guest details</button>
                            </div>
                        </article>

                        <article class="detail-box">
                            <h5 class="detail-box-title">Experience details</h5>
                            ${rows([
                                ['Experience', escapeHtml(booking.experienceName)],
                                ['Boat type / Operator', `${escapeHtml(booking.boatType)} · ${escapeHtml(booking.operatorName)}`],
                                ['Departure', `${formatDay(booking.date)}, ${escapeHtml(booking.time)} – ${escapeHtml(booking.returnTime)}`],
                                ['Tickets', `${booking.adults} adults${booking.children ? `, ${booking.children} children` : ''}`]
                            ])}
                        </article>

                        <article class="detail-box">
                            <h5 class="detail-box-title">Payment details</h5>
                            ${rows([
                                ['Total booking amount', money.format(booking.total)],
                                ['Deposit paid', `<span class="text-success">${money.format(booking.deposit)}</span>`],
                                ['Balance payable', booking.balance ? money.format(booking.balance) : '–'],
                                ['Stripe reference', `<span class="text-overflow">${escapeHtml(booking.stripe)}</span>`],
                                ['Payment status', badge(PAYMENT_STATUS, booking.paymentStatus)]
                            ])}
                        </article>

                        <article class="detail-box">
                            <h5 class="detail-box-title">Boarding details</h5>
                            ${rows([
                                ['Boarding status', badge(BOARDING_STATUS, booking.boardingStatus)],
                                ['Check-in date and time', booking.checkedInAt ? escapeHtml(dateTime.format(new Date(booking.checkedInAt))) : '–']
                            ])}
                            <div class="qr-block">${icon('qr-code')} QR ticket ${checkedIn ? 'already scanned' : 'ready for boarding'}</div>
                            ${checkedIn ? `<div class="detail-box-actions"><button type="button" class="btn btn-light" data-action="undo-checkin">${icon('arrow-go-back', 'me-1')}Undo check-in</button></div>` : ''}
                        </article>
                    </div>

                    <section class="card actions-card" style="margin:0 0 var(--spacer); box-shadow:none;">
                        <div class="card-header"><h4 class="card-title">Booking actions</h4></div>
                        <div class="card-body">
                            <ul class="action-list">
                                ${[
                                    { id: 'edit-guest', label: 'Edit guest contact details', icon: 'pencil' },
                                    { id: 'move', label: 'Move booking to another departure', icon: 'calendar' },
                                    { id: 'resend-guest', label: 'Resend first / second confirmation', icon: 'mail', instant: true },
                                    { id: 'resend-operator', label: 'Resend operator booking email', icon: 'send-plane', instant: true },
                                    { id: 'note', label: 'Add internal notes', icon: 'sticky-note' },
                                    { id: 'undo-checkin', label: 'Undo check-in', icon: 'arrow-go-back', disabled: !checkedIn },
                                    { id: 'cancel', label: 'Cancel booking and process refund', icon: 'close-circle', danger: true, disabled: booking.bookingStatus === 'cancelled' }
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

                    <section class="card" style="margin:0; box-shadow:none;">
                        <div class="card-header">
                            <div>
                                <h4 class="card-title">Booking activity history</h4>
                                <p class="text-muted mb-0">Chronological history of booking, payment, email, boarding and administrator actions.</p>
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
                            ${booking.note ? `<div class="alert alert-info">${icon('info')}<div><strong>Internal note</strong><div>${escapeHtml(booking.note)}</div></div></div>` : ''}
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
                    <button type="button" class="btn btn-light btn-icon" data-panel-action="close" aria-label="Collapse panel">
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
            <button type="button" class="btn btn-light" data-panel-action="reset">Reset</button>
            <button type="button" class="btn btn-primary" data-panel-action="${primaryId}">${escapeHtml(primaryLabel)}</button>`;
    }

    function openEditGuest() {
        showPanel('edit-guest', {
            title: 'Edit guest details',
            subtitle: `Booking reference: ${booking.ref}`,
            body: `
                <form id="edit-guest-form" class="form-stack">
                    <div class="form-row form-row-2">
                        <div class="form-field"><label class="form-label" for="guest-first">First name *</label><input class="form-control" id="guest-first" name="firstName" required value="${escapeHtml(booking.firstName)}"></div>
                        <div class="form-field"><label class="form-label" for="guest-last">Last name *</label><input class="form-control" id="guest-last" name="lastName" required value="${escapeHtml(booking.lastName)}"></div>
                    </div>
                    <div class="form-row form-row-2">
                        <div class="form-field"><label class="form-label" for="guest-email">Email address *</label><input type="email" class="form-control" id="guest-email" name="email" required value="${escapeHtml(booking.email)}"></div>
                        <div class="form-field">
                            <label class="form-label" for="guest-phone">Phone number</label>
                            <div class="phone-row">
                                <select class="form-control" name="phoneCode" id="guest-code">
                                    ${[['+49', 'DE +49'], ['+39', 'IT +39'], ['+33', 'FR +33']].map(([value, label]) =>
                                        `<option value="${value}"${booking.phoneCode === value ? ' selected' : ''}>${label}</option>`).join('')}
                                </select>
                                <input class="form-control" id="guest-phone" name="phone" value="${escapeHtml(booking.phone)}">
                            </div>
                        </div>
                    </div>
                    <div class="alert alert-info">${icon('info')}<div>Updating guest contact details will not affect the booking, reserved seats, deposit or remaining balance.</div></div>
                </form>`,
            footer: footerButtons('Save changes', 'save-guest')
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
            : '<option value="">No dates available</option>';
        dateSelect.disabled = !dates.length;
    }

    function openMoveBooking() {
        const experiences = samePriceExperiences(booking.experience);
        showPanel('move', {
            title: 'Move booking',
            subtitle: `Move this booking to another same-price departure · ${booking.ref}`,
            body: `
                <div class="detail-box" style="margin-bottom:16px;">
                    <h5 class="detail-box-title">Current booking</h5>
                    ${rows([
                        ['Lead guest', escapeHtml(booking.guest)],
                        ['Experience', escapeHtml(booking.experienceName)],
                        ['Departure date', formatDay(booking.date)],
                        ['Departure time', escapeHtml(booking.time)],
                        ['Passengers', `${booking.adults} adults${booking.children ? `, ${booking.children} children` : ''}`],
                        ['Total seats required', String(booking.guests)],
                        ['Ticket prices', `${money.format(booking.priceAdult)} adult · ${money.format(booking.priceChild)} child`]
                    ])}
                </div>
                <form id="move-form" class="form-stack">
                    <div class="form-field">
                        <label class="form-label" for="move-experience">New experience *</label>
                        <select class="form-control" id="move-experience" name="experience" required>
                            ${experiences.map(([id, experience]) =>
                                `<option value="${id}"${id === booking.experience ? ' selected' : ''}>${escapeHtml(experience.name)} · adult ${money.format(experience.priceAdult)} / child ${money.format(experience.priceChild)}</option>`).join('')}
                        </select>
                        <p class="text-muted mb-0" style="margin-top:4px;font-size:12px;">Only experiences with the same adult and child ticket price are listed.</p>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="move-date">New departure date *</label>
                        <select class="form-control" id="move-date" name="date" required></select>
                    </div>
                    <div class="departure-options" id="move-slots"></div>
                    <div class="form-field">
                        <label class="form-label" for="move-reason">Reason for moving *</label>
                        <select class="form-control" id="move-reason" name="reason" required>
                            <option value="">Select a reason</option>
                            ${MOVE_REASONS.map((reason) => `<option value="${escapeHtml(reason)}">${escapeHtml(reason)}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="move-notes">Internal notes (optional)</label>
                        <textarea class="form-control" id="move-notes" name="notes" rows="3" placeholder="Enter additional information..."></textarea>
                    </div>
                    <div class="detail-box">
                        <h5 class="detail-box-title">Payment summary</h5>
                        ${rows([
                            ['Original booking total', moneyExact.format(booking.total)],
                            ['Deposit already paid', `<span class="is-positive">${moneyExact.format(booking.deposit)}</span>`],
                            ['Remaining balance', moneyExact.format(booking.balance)],
                            ['Additional payment', moneyExact.format(0)]
                        ]).replaceAll('detail-rows', 'summary-rows')}
                        <div class="alert alert-success">${icon('check')}<div>Existing deposit and booking price will be retained. Moving is only allowed to experiences with the same adult and child ticket price, and only when enough seats are available.</div></div>
                    </div>
                    <label class="form-field" style="display:flex;gap:8px;align-items:center;margin-top:12px;">
                        <input type="checkbox" name="notify" checked> Send updated booking confirmation and e-ticket to the guest
                    </label>
                    <div class="change-summary" id="move-summary"></div>
                </form>`,
            footer: footerButtons('Confirm & move booking', 'confirm-move')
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
                            <div class="text-muted">${enough ? `${remaining} seats remaining after moving` : 'Insufficient seats for this booking'}</div>
                        </div>
                        <span class="badge seat-badge tone-${enough ? 'success' : 'danger'}">${slot.seats} seats available</span>
                    </label>`;
            }).join('')
            : '<div class="text-muted">No departures available for this experience and date.</div>';
        updateMoveSummary();
        host.querySelectorAll('input[name=slot]').forEach((input) => input.addEventListener('change', updateMoveSummary));
    }

    function updateMoveSummary() {
        const selected = document.querySelector('#move-slots input[name=slot]:checked');
        const summary = document.getElementById('move-summary');
        if (!selected) {
            summary.innerHTML = '<div class="text-muted">Select an available departure.</div>';
            return;
        }
        const [experienceId, date, time] = selected.value.split('|');
        const experience = EXPERIENCES[experienceId];
        summary.innerHTML = `
            <div><span class="text-muted">Current</span><strong>${escapeHtml(booking.experienceName)}</strong><span>${formatDay(booking.date)}, ${escapeHtml(booking.time)}</span></div>
            <div aria-hidden="true">→</div>
            <div><span class="text-muted">New</span><strong>${escapeHtml(experience.name)}</strong><span>${formatDay(date)}, ${escapeHtml(time)}</span></div>`;
    }

    function openUndoCheckIn() {
        if (booking.boardingStatus !== 'checked-in') {
            showToast('This booking is not checked in.');
            return;
        }
        showPanel('undo-checkin', {
            title: 'Undo check-in',
            subtitle: `Booking #${booking.ref}`,
            body: `
                <p>Are you sure you want to undo the check-in for this booking?</p>
                <div class="detail-box" style="margin-bottom:16px;">
                    ${rows([
                        ['Lead guest', escapeHtml(booking.guest)],
                        ['Experience', escapeHtml(booking.experienceName)],
                        ['Passengers', `${booking.adults} adults${booking.children ? `, ${booking.children} children` : ''}`],
                        ['Total passengers', String(booking.guests)],
                        ['Checked in at', escapeHtml(dateTime.format(new Date(booking.checkedInAt)))]
                    ])}
                </div>
                <form id="undo-form" class="form-stack">
                    <div class="form-field">
                        <label class="form-label" for="undo-reason">Reason for undoing check-in *</label>
                        <select class="form-control" id="undo-reason" required>
                            <option value="">Select a reason</option>
                            ${UNDO_REASONS.map((reason) => `<option value="${escapeHtml(reason)}">${escapeHtml(reason)}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="undo-notes">Internal notes (optional)</label>
                        <textarea class="form-control" id="undo-notes" rows="3" placeholder="Enter additional information..."></textarea>
                    </div>
                    <div class="alert alert-warning">${icon('info')}<div><strong>Please note</strong><div>This will reverse the check-in for all ${booking.guests} passengers. The QR ticket will become eligible for scanning again. The booking and payment details will remain unchanged.</div></div></div>
                </form>`,
            footer: footerButtons('Confirm undo check-in', 'confirm-undo')
        });
    }

    function cancellationPolicyHtml() {
        const rowsHtml = [
            ['Cancellation at least 24 hours before departure', 'Full refund of the deposit'],
            ['Cancellation less than 24 hours before departure', 'No refund by default'],
            ['Guest does not show up', 'No refund by default'],
            ['Exceptional circumstances', 'Administrator can approve a justified refund'],
            ['Operator cancels due to bad weather or other reasons', 'Administrator handles cancellations and refunds under the approved procedure']
        ].map(([scenario, policy]) => `
            <tr>
                <td>${escapeHtml(scenario)}</td>
                <td>${escapeHtml(policy)}</td>
            </tr>`).join('');

        return `
            <div class="detail-box cancel-info-box">
                <h5 class="detail-box-title">Cancellation policy</h5>
                <div class="table-responsive">
                    <table class="policy-table">
                        <thead><tr><th>Scenario</th><th>Policy</th></tr></thead>
                        <tbody>${rowsHtml}</tbody>
                    </table>
                </div>
                <p class="text-muted mb-0" style="margin-top:10px;font-size:12px;">MOLOFY bears the Stripe fees.</p>
            </div>`;
    }

    function cancellationProcessHtml() {
        const steps = [
            'Guests must contact MOLOFY to request a cancellation.',
            'Guests cannot cancel bookings themselves through the website.',
            'Operators cannot directly cancel confirmed bookings.',
            'Only the administrator can process cancellations.',
            'A cancellation justification is mandatory.',
            'The administrator can process a full, partial or no refund, subject to the applicable policy.',
            'Cancelled seats are released back into availability.',
            'The guest and operator receive cancellation notifications.',
            'The cancelled booking’s QR ticket becomes invalid for cancelled tickets.'
        ];
        return `
            <div class="detail-box cancel-info-box">
                <h5 class="detail-box-title">Cancellation process</h5>
                <ul class="info-list">${steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ul>
            </div>`;
    }

    function fullCancellationImpactHtml() {
        return `
            <div class="detail-box cancel-info-box" id="cancel-impact">
                <h5 class="detail-box-title">Cancellation impact</h5>
                <ul class="info-list">
                    <li>All ${booking.guests} tickets will be cancelled.</li>
                    <li>${booking.guests} seats will be released.</li>
                    <li>QR ticket will become invalid.</li>
                    <li>Guest and operator will be notified.</li>
                </ul>
            </div>`;
    }

    function partialCancellationImpactHtml(cancelAdults, cancelChildren, remainAdults, remainChildren) {
        const seats = cancelAdults + cancelChildren;
        return `
            <div class="detail-box cancel-info-box" id="cancel-impact">
                <h5 class="detail-box-title">Cancellation impact</h5>
                <ul class="info-list">
                    <li>The original booking reference remains unchanged.</li>
                    <li>Only the selected tickets are cancelled (${cancelAdults} adult${cancelAdults === 1 ? '' : 's'}, ${cancelChildren} child${cancelChildren === 1 ? '' : 'ren'}).</li>
                    <li>The remaining ${remainAdults} adult${remainAdults === 1 ? '' : 's'} and ${remainChildren} child${remainChildren === 1 ? '' : 'ren'} retain their confirmed booking.</li>
                    <li>${seats} seat${seats === 1 ? '' : 's'} will be released back into availability.</li>
                    <li>The deposit refund is calculated using the original booking prices and deposit percentage.</li>
                    <li>The balance payable before boarding is recalculated.</li>
                    <li>The secure booking page and PDF ticket are updated.</li>
                    <li>The original QR code remains valid for the remaining tickets.</li>
                    <li>Updated confirmation emails are sent to the guest and operator.</li>
                    <li>The cancellation reason and changes are recorded in the booking history.</li>
                </ul>
            </div>`;
    }

    function openCancel() {
        const eligible = freeCancellationEligible(booking);
        showPanel('cancel', {
            title: 'Cancel booking',
            subtitle: `Booking reference: ${booking.ref}`,
            body: `
                <form id="cancel-form">
                    <div class="form-field">
                        <span class="form-label">Cancellation type</span>
                        <div class="choice-grid">
                            <label class="choice-card">
                                <input type="radio" name="cancelType" value="full">
                                <span class="choice-card-body">
                                    <strong>Full cancellation</strong>
                                    <span class="choice-card-copy">Cancel all tickets in this booking.</span>
                                </span>
                            </label>
                            <label class="choice-card">
                                <input type="radio" name="cancelType" value="partial" checked>
                                <span class="choice-card-body">
                                    <strong>Partial cancellation</strong>
                                    <span class="choice-card-copy">Cancel selected ticket quantities and retain the remaining tickets.</span>
                                </span>
                            </label>
                        </div>
                    </div>
                    <div id="cancel-fields"></div>
                    ${cancellationPolicyHtml()}
                    ${cancellationProcessHtml()}
                </form>`,
            footer: footerButtons('Confirm cancellation', 'confirm-cancel', true)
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
                    ['Departure date and time', `${formatDay(booking.date)}, ${escapeHtml(booking.time)}`],
                    ['Adults', String(booking.adults)],
                    ['Children', String(booking.children)],
                    ['Total tickets to cancel', String(booking.guests)],
                    ['Total booking value', moneyExact.format(booking.total)],
                    ['Deposit paid', moneyExact.format(booking.deposit)],
                    ['Cancellation eligibility', eligible
                        ? '<span class="badge tone-success">Within free cancellation period</span>'
                        : '<span class="badge tone-warning">Outside free cancellation period</span>']
                ])}
                <div class="form-row form-row-2">
                    <div class="form-field">
                        <label class="form-label">Refund type *</label>
                        <select class="form-control" name="refundType" id="refund-type">
                            <option value="full"${eligible ? ' selected' : ''}>Full refund</option>
                            <option value="partial">Partial refund</option>
                            <option value="none"${eligible ? '' : ' selected'}>No refund</option>
                        </select>
                    </div>
                    <div class="form-field" id="refund-amount-field" hidden>
                        <label class="form-label" for="refund-amount">Refund amount *</label>
                        <input type="number" min="0" max="${booking.deposit}" step="1" class="form-control" id="refund-amount" value="${Math.round(booking.deposit / 2)}">
                    </div>
                </div>
                <div class="form-field">
                    <label class="form-label" for="cancel-reason">Cancellation justification *</label>
                    <textarea class="form-control" id="cancel-reason" rows="3" required placeholder="Enter the reason for cancellation..."></textarea>
                </div>
                ${fullCancellationImpactHtml()}`;
            const refundType = document.getElementById('refund-type');
            const amountField = document.getElementById('refund-amount-field');
            const sync = () => { amountField.hidden = refundType.value !== 'partial'; };
            refundType.addEventListener('change', sync);
            sync();
            return;
        }

        host.innerHTML = `
            <p class="text-muted">Illustrative prices and deposit percentage. Change the quantities to see how the cancellation works.</p>
            <table class="ticket-table">
                <thead><tr><th class="text-start">Ticket type</th><th class="text-center">Original</th><th class="text-center">Cancel</th><th class="text-end">Remaining</th></tr></thead>
                <tbody>
                    <tr>
                        <td>Adults (${money.format(booking.priceAdult)})</td>
                        <td class="text-center">${booking.adults}</td>
                        <td class="text-center"><select class="form-control" id="cancel-adults">${optionsUpTo(booking.adults)}</select></td>
                        <td class="text-end" id="remain-adults">${booking.adults}</td>
                    </tr>
                    <tr>
                        <td>Children (${money.format(booking.priceChild)})</td>
                        <td class="text-center">${booking.children}</td>
                        <td class="text-center"><select class="form-control" id="cancel-children">${optionsUpTo(booking.children)}</select></td>
                        <td class="text-end" id="remain-children">${booking.children}</td>
                    </tr>
                </tbody>
            </table>
            <div class="form-row form-row-2">
                <div class="form-field"><label class="form-label">Original deposit percentage</label><input class="form-control" value="${Math.round(DEPOSIT_RATE * 100)}%" readonly></div>
                <div class="form-field"><label class="form-label">Within free cancellation period?</label>
                    <div style="display:flex;gap:16px;padding-top:8px;">
                        <label><input type="radio" name="freePeriod" value="yes"${eligible ? ' checked' : ''}> Yes</label>
                        <label><input type="radio" name="freePeriod" value="no"${eligible ? '' : ' checked'}> No</label>
                    </div>
                </div>
            </div>
            <div class="detail-box" id="partial-summary"></div>
            <div class="form-field" style="margin-top:12px;">
                <label class="form-label" for="cancel-reason">Cancellation justification *</label>
                <textarea class="form-control" id="cancel-reason" rows="3" required placeholder="Enter the reason for cancellation..."></textarea>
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

        document.getElementById('partial-summary').innerHTML = `
            <h5 class="detail-box-title">Cancellation summary</h5>
            ${rows([
                ['Original booking value', moneyExact.format(booking.total)],
                ['Original deposit paid', moneyExact.format(booking.deposit)],
                ['Cancelled ticket value', moneyExact.format(cancelledValue)],
                ['Revised booking value', `<strong>${moneyExact.format(revisedValue)}</strong>`],
                ['Deposit allocated to remaining tickets', moneyExact.format(depositRemaining)],
                ['Deposit refund', `<span class="is-positive">${moneyExact.format(refund)}</span>`],
                ['Revised balance payable before boarding', `<strong>${moneyExact.format(Math.max(revisedValue - depositRemaining, 0))}</strong>`],
                ['Seats released', `<span class="badge tone-success">${cancelAdults + cancelChildren} seats</span>`],
                ['Booking status', remainAdults + remainChildren > 0 ? badge(BOOKING_STATUS, 'confirmed') : badge(BOOKING_STATUS, 'cancelled')]
            ]).replaceAll('detail-rows', 'summary-rows')}`;

        const impactHost = document.getElementById('partial-impact-host');
        if (impactHost) {
            impactHost.innerHTML = cancelAdults + cancelChildren > 0
                ? partialCancellationImpactHtml(cancelAdults, cancelChildren, remainAdults, remainChildren)
                : `<div class="detail-box cancel-info-box" id="cancel-impact">
                    <h5 class="detail-box-title">Cancellation impact</h5>
                    <p class="text-muted mb-0">Select ticket quantities to cancel to see the impact.</p>
                   </div>`;
        }
    }

    function openNotes() {
        showPanel('note', {
            title: 'Add internal notes',
            subtitle: booking.ref,
            body: `
                <form id="note-form">
                    <div class="form-field">
                        <label class="form-label" for="internal-note">Internal note *</label>
                        <textarea class="form-control" id="internal-note" rows="5" required placeholder="Visible only to administrators">${escapeHtml(booking.note || '')}</textarea>
                    </div>
                </form>`,
            footer: footerButtons('Save note', 'save-note')
        });
    }

    /* ---------- Actions ---------- */
    function handleAction(action) {
        const instant = {
            'resend-guest': () => showToast(`Confirmation email resent to ${booking.email}.`),
            'resend-operator': () => showToast(`Operator email resent to ${booking.operatorName}.`)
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
                title: 'Guest details updated',
                detail: `Contact details saved for ${booking.guest}.`
            });
            closePanel();
            renderPage();
            showToast('Guest contact details updated.');
            return;
        }

        if (action === 'confirm-move') {
            const form = document.getElementById('move-form');
            const slot = form.querySelector('input[name=slot]:checked');
            if (!form.reason.value) {
                showToast('Choose a reason for moving the booking.');
                return;
            }
            if (!slot) {
                showToast('Select an available departure with enough seats.');
                return;
            }
            const [experienceId, date, time] = slot.value.split('|');
            const experience = EXPERIENCES[experienceId];
            const source = EXPERIENCES[booking.experience];
            if (!experience || experience.priceAdult !== source.priceAdult || experience.priceChild !== source.priceChild) {
                showToast('You can only move to an experience with the same ticket price.');
                return;
            }
            const operator = OPERATORS[experience.operator];
            booking.experience = experienceId;
            booking.experienceName = experience.name;
            booking.experienceShort = experience.short;
            booking.operatorId = experience.operator;
            booking.operatorName = operator.name;
            booking.boatType = operator.boatType;
            booking.returnTime = experience.returnTime;
            booking.date = date;
            booking.time = time;
            booking.history.unshift({
                at: new Date().toISOString(),
                title: 'Booking moved',
                detail: `Moved to ${experience.name} on ${formatDay(date)}, ${time}. Reason: ${form.reason.value}.`
            });
            closePanel();
            renderPage();
            showToast('Booking moved to the new same-price departure.');
            return;
        }

        if (action === 'confirm-undo') {
            const form = document.getElementById('undo-form');
            if (!form.reportValidity()) return;
            booking.boardingStatus = 'not-checked-in';
            booking.checkedInAt = null;
            booking.history.unshift({
                at: new Date().toISOString(),
                title: 'Check-in undone',
                detail: `Reason: ${document.getElementById('undo-reason').value}.`
            });
            closePanel();
            renderPage();
            showToast('Check-in has been undone.');
            return;
        }

        if (action === 'confirm-cancel') {
            const type = panelBody().querySelector('input[name=cancelType]:checked').value;
            const reason = document.getElementById('cancel-reason');
            if (!reason.value.trim()) {
                showToast('Cancellation justification is required.');
                reason.focus();
                return;
            }

            if (type === 'full') {
                const refundType = document.getElementById('refund-type').value;
                const amount = refundType === 'full' ? booking.deposit
                    : refundType === 'partial' ? Number(document.getElementById('refund-amount').value)
                        : 0;
                booking.bookingStatus = 'cancelled';
                booking.boardingStatus = null;
                booking.checkedInAt = null;
                booking.balance = 0;
                booking.paymentStatus = amount >= booking.deposit ? 'refunded' : amount > 0 ? 'partially-refunded' : booking.paymentStatus;
                booking.history.unshift({
                    at: new Date().toISOString(),
                    title: 'Full cancellation',
                    detail: `Refund ${money.format(amount)}. ${reason.value.trim()}`
                });
                closePanel();
                renderPage();
                showToast('Booking cancelled and refund decision recorded.');
                return;
            }

            const cancelAdults = Number(document.getElementById('cancel-adults').value);
            const cancelChildren = Number(document.getElementById('cancel-children').value);
            if (!cancelAdults && !cancelChildren) {
                showToast('Select at least one ticket to cancel.');
                return;
            }
            if (cancelAdults + cancelChildren >= booking.guests) {
                showToast('Use full cancellation to cancel every ticket.');
                return;
            }

            booking.adults -= cancelAdults;
            booking.children -= cancelChildren;
            booking.guests = booking.adults + booking.children;
            booking.total = booking.adults * booking.priceAdult + booking.children * booking.priceChild;
            const depositRemaining = Math.round(booking.total * DEPOSIT_RATE);
            const free = panelBody().querySelector('input[name=freePeriod]:checked').value === 'yes';
            const refund = free ? booking.deposit - depositRemaining : 0;
            booking.deposit = depositRemaining;
            booking.balance = booking.total - booking.deposit;
            if (refund > 0) booking.paymentStatus = 'partially-refunded';
            booking.history.unshift({
                at: new Date().toISOString(),
                title: 'Partial cancellation',
                detail: `Cancelled ${cancelAdults} adult / ${cancelChildren} child tickets. Refund ${money.format(refund)}. ${reason.value.trim()}`
            });
            closePanel();
            renderPage();
            showToast('Selected tickets cancelled. Remaining booking stays confirmed.');
            return;
        }

        if (action === 'save-note') {
            const form = document.getElementById('note-form');
            if (!form.reportValidity()) return;
            booking.note = document.getElementById('internal-note').value.trim();
            booking.history.unshift({
                at: new Date().toISOString(),
                title: 'Internal note added',
                detail: booking.note
            });
            closePanel();
            renderPage();
            showToast('Internal note saved.');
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

    function init() {
        document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = USER.name; });
        document.querySelectorAll('[data-user-email]').forEach((el) => { el.textContent = USER.email; });
        document.getElementById('footer-year').textContent = new Date().getFullYear();

        const ref = new URLSearchParams(window.location.search).get('ref') || 'MLF-2026-00001';
        booking = BOOKINGS.find((item) => item.ref === ref) || null;
        if (!booking) {
            root.innerHTML = `
                <section class="card"><div class="card-body">
                    <h4 class="card-title">Booking not found</h4>
                    <p class="text-muted">No booking matches <strong>${escapeHtml(ref)}</strong>.</p>
                    <a class="btn btn-primary" href="bookings.html">Back to booking list</a>
                </div></section>`;
            return;
        }

        bindEvents();
        renderPage();
    }

    init();
})();
