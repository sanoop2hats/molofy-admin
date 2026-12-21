/* ==========================================================================
   Shared departure mock data + session overrides for list and details pages
   ========================================================================== */
(function () {
    'use strict';

    const { BOATS, EXPERIENCES } = window.MolofyCatalog;
    const STORAGE_KEY = 'molofy-departures-overrides';
    const MANUAL_BOOKINGS_KEY = 'molofy-departure-manual-bookings';

    const STATUS = {
        available: { label: 'Verfügbar', tone: 'success' },
        limited: { label: 'Begrenzte Sitzplätze', tone: 'warning' },
        soldout: { label: 'Ausverkauft', tone: 'danger' },
        closed: { label: 'Geschlossen', tone: 'muted' }
    };

    function hash(value) {
        let total = 0;
        const text = String(value);
        for (let i = 0; i < text.length; i += 1) total = (total * 31 + text.charCodeAt(i)) >>> 0;
        return total;
    }

    function buildDepartures() {
        const start = new Date('2026-12-01T00:00:00');
        const items = [];
        const todayIso = new Date().toISOString().slice(0, 10);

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
                    const allocated = Math.min(experience.onlineLimit || boat.capacity, boat.capacity);
                    const sold = closed ? 0 : seed % (allocated + 1);
                    const held = closed || sold === allocated ? 0 : Math.min(seed % 3, allocated - sold);
                    const remaining = Math.max(allocated - sold - held, 0);
                    const limitedThreshold = Math.max(1, Math.min(3, Math.ceil(allocated * 0.15)));

                    let status = 'available';
                    if (closed) status = 'closed';
                    else if (remaining === 0) status = 'soldout';
                    else if (remaining <= limitedThreshold) status = 'limited';

                    let checkedIn = 0;
                    if (!closed && sold > 0 && iso <= todayIso) {
                        checkedIn = iso < todayIso
                            ? sold - (seed % Math.min(3, sold + 1))
                            : Math.min(sold, seed % (sold + 1));
                    }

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
                        checkedIn,
                        status,
                        note: ''
                    });
                });
            }
        });

        return items;
    }

    const BASE_DEPARTURES = buildDepartures();

    function readOverrides() {
        try {
            return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
        } catch (e) {
            return {};
        }
    }

    function writeOverrides(overrides) {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
    }

    function getDepartures() {
        const overrides = readOverrides();
        return BASE_DEPARTURES.map((item) => (
            overrides[item.id] ? Object.assign({}, item, overrides[item.id]) : item
        ));
    }

    function getDeparture(id) {
        return getDepartures().find((item) => item.id === id) || null;
    }

    function saveDeparture(item) {
        const overrides = readOverrides();
        overrides[item.id] = {
            allocated: item.allocated,
            remaining: item.remaining,
            status: item.status,
            checkedIn: item.checkedIn,
            held: item.held,
            sold: item.sold,
            closedWithBulkRefund: Boolean(item.closedWithBulkRefund),
            note: item.note || ''
        };
        writeOverrides(overrides);
        return item;
    }

    function readManualBookings() {
        try {
            return JSON.parse(sessionStorage.getItem(MANUAL_BOOKINGS_KEY) || '{}');
        } catch (e) {
            return {};
        }
    }

    function getManualBookings(departureId) {
        return readManualBookings()[departureId] || [];
    }

    function saveManualBookings(departureId, bookings) {
        const all = readManualBookings();
        all[departureId] = bookings;
        sessionStorage.setItem(MANUAL_BOOKINGS_KEY, JSON.stringify(all));
    }

    function refreshStatus(item) {
        if (item.status === 'closed') return item;
        const limitedThreshold = Math.max(1, Math.min(3, Math.ceil(item.allocated * 0.15)));
        item.remaining = Math.max(item.allocated - item.sold - item.held, 0);
        item.status = item.remaining === 0
            ? 'soldout'
            : item.remaining <= limitedThreshold ? 'limited' : 'available';
        return item;
    }

    window.MolofyDepartures = {
        STATUS,
        getDepartures,
        getDeparture,
        saveDeparture,
        refreshStatus,
        getManualBookings,
        saveManualBookings
    };
})();
