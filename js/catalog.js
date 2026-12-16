/* ==========================================================================
   Shared operators, boats and experiences used across admin pages.
   Currently one boat and one experience per operator; helpers already
   support multiple boats/experiences when that data is added.
   ========================================================================== */
(function () {
    'use strict';

    const OPERATORS = {
        'maddalena-sea-tours': {
            id: 'maddalena-sea-tours',
            name: 'Maddalena Sea Tours'
        },
        'gallura-sailing': {
            id: 'gallura-sailing',
            name: 'Gallura Sailing'
        },
        'smeralda-yachts': {
            id: 'smeralda-yachts',
            name: 'Smeralda Yachts'
        }
    };

    const BOAT_DEFS = [
        {
            id: 'maddalena',
            operatorId: 'maddalena-sea-tours',
            boatName: 'Maddalena Katamaran',
            boatType: 'Katamaran',
            boatSize: 'Großes Boot',
            capacity: 300,
            experiences: ['caribbean']
        },
        {
            id: 'gallura',
            operatorId: 'gallura-sailing',
            boatName: 'Gallura Segelboot',
            boatType: 'Segelyacht',
            boatSize: 'Kleines Boot',
            capacity: 12,
            experiences: ['sailing']
        },
        {
            id: 'smeralda',
            operatorId: 'smeralda-yachts',
            boatName: 'Smeralda Motoryacht',
            boatType: 'Motoryacht',
            boatSize: 'Kleines Boot',
            capacity: 12,
            experiences: ['yacht']
        }
    ];

    const EXPERIENCES = {
        caribbean: {
            id: 'caribbean',
            name: 'Entdecken Sie die Karibik Europas',
            short: 'Inseltour',
            operator: 'maddalena-sea-tours',
            boatId: 'maddalena',
            priceAdult: 150,
            priceChild: 130,
            time: '09:00',
            returnTime: '16:30',
            onlineLimit: 40
        },
        sailing: {
            id: 'sailing',
            name: 'Maddalena Segeltag',
            short: 'Küstentour',
            operator: 'gallura-sailing',
            boatId: 'gallura',
            priceAdult: 135,
            priceChild: 95,
            time: '09:30',
            returnTime: '17:00',
            onlineLimit: 12
        },
        yacht: {
            id: 'yacht',
            name: 'Private Motoryacht',
            short: 'Private Yacht',
            operator: 'smeralda-yachts',
            boatId: 'smeralda',
            priceAdult: 240,
            priceChild: 160,
            time: '10:00',
            returnTime: '18:00',
            onlineLimit: 12
        }
    };

    const OPERATOR_EXTRAS = {
        'maddalena-sea-tours': {
            contactName: 'Giulia Serra',
            email: 'ops@maddalenaseatours.it',
            phone: '+39 0789 123456',
            paymentMethods: ['Bar', 'Kartenterminal', 'Überweisung'],
            scanLink: 'https://scan.molofy.com/o/mst-7f3a9c',
            scanPin: '482913'
        },
        'gallura-sailing': {
            contactName: 'Marco Piras',
            email: 'crew@gallurasailing.it',
            phone: '+39 0789 654321',
            paymentMethods: ['Bar', 'Kartenterminal'],
            scanLink: 'https://scan.molofy.com/o/gs-21bd84',
            scanPin: '719045'
        },
        'smeralda-yachts': {
            contactName: 'Elena Contini',
            email: 'desk@smeraldayachts.it',
            phone: '+39 0789 998877',
            paymentMethods: ['Bar', 'Kartenterminal', 'Rechnung'],
            scanLink: 'https://scan.molofy.com/o/sy-90e1c2',
            scanPin: '306278'
        }
    };

    const SEASON_PRICE_DRAFTS = {
        caribbean: {
            year: 2027,
            published: false,
            copiedFrom: 2026,
            closed: 'Januar–Juni, November und Dezember sind nicht buchbar.',
            seasons: [
                { id: 'july', name: 'Juli', tone: 'main', months: 'Juli', adult: 130, child: 110 },
                { id: 'august', name: 'August', tone: 'peak', months: 'August', adult: 150, child: 130 },
                { id: 'october', name: 'Oktober', tone: 'low', months: 'Oktober', adult: 110, child: 90 }
            ]
        },
        sailing: {
            year: 2027,
            published: false,
            copiedFrom: 2026,
            closed: 'Januar–Juni, November und Dezember sind nicht buchbar.',
            seasons: [
                { id: 'july', name: 'Juli', tone: 'main', months: 'Juli', adult: 115, child: 80 },
                { id: 'august', name: 'August', tone: 'peak', months: 'August', adult: 135, child: 95 },
                { id: 'october', name: 'Oktober', tone: 'low', months: 'Oktober', adult: 95, child: 70 }
            ]
        },
        yacht: {
            year: 2027,
            published: false,
            copiedFrom: 2026,
            closed: 'Januar–Juni, November und Dezember sind nicht buchbar.',
            seasons: [
                { id: 'july', name: 'Juli', tone: 'main', months: 'Juli', adult: 210, child: 140 },
                { id: 'august', name: 'August', tone: 'peak', months: 'August', adult: 240, child: 160 },
                { id: 'october', name: 'Oktober', tone: 'low', months: 'Oktober', adult: 180, child: 120 }
            ]
        }
    };

    const EXPERIENCE_SETTINGS_KEY = 'molofy-admin-experience-settings';

    function readStoredExperienceSettings() {
        try {
            const raw = localStorage.getItem(EXPERIENCE_SETTINGS_KEY);
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (error) {
            return {};
        }
    }

    function applyStoredExperienceSettings() {
        const stored = readStoredExperienceSettings();
        Object.entries(stored).forEach(([id, settings]) => {
            const experience = EXPERIENCES[id];
            if (!experience || !settings || typeof settings !== 'object') return;
            if (typeof settings.time === 'string') experience.time = settings.time;
            if (typeof settings.returnTime === 'string') experience.returnTime = settings.returnTime;
            if (Number.isFinite(settings.onlineLimit) && settings.onlineLimit >= 1) {
                experience.onlineLimit = Math.floor(settings.onlineLimit);
            }
            if (Number.isInteger(settings.priceAdult) && settings.priceAdult >= 0) {
                experience.priceAdult = settings.priceAdult;
            }
            if (Number.isInteger(settings.priceChild) && settings.priceChild >= 0) {
                experience.priceChild = settings.priceChild;
            }
        });
    }

    function saveExperienceSettings(experienceId, settings) {
        const experience = EXPERIENCES[experienceId];
        if (!experience) return false;

        if (typeof settings.time === 'string') experience.time = settings.time;
        if (typeof settings.returnTime === 'string') experience.returnTime = settings.returnTime;
        if (Number.isFinite(settings.onlineLimit) && settings.onlineLimit >= 1) {
            experience.onlineLimit = Math.floor(settings.onlineLimit);
        }
        if (Number.isInteger(settings.priceAdult) && settings.priceAdult >= 0) {
            experience.priceAdult = settings.priceAdult;
        }
        if (Number.isInteger(settings.priceChild) && settings.priceChild >= 0) {
            experience.priceChild = settings.priceChild;
        }

        const stored = readStoredExperienceSettings();
        stored[experienceId] = {
            time: experience.time,
            returnTime: experience.returnTime,
            onlineLimit: experience.onlineLimit,
            priceAdult: experience.priceAdult,
            priceChild: experience.priceChild
        };
        localStorage.setItem(EXPERIENCE_SETTINGS_KEY, JSON.stringify(stored));
        return true;
    }

    applyStoredExperienceSettings();

    const BOATS = BOAT_DEFS.map((boat) => {
        const operator = OPERATORS[boat.operatorId];
        return {
            ...boat,
            label: boat.boatType,
            operator: operator.name
        };
    });

    function operatorName(id) {
        return OPERATORS[id]?.name || id;
    }

    function experienceName(id) {
        return EXPERIENCES[id]?.name || id;
    }

    function boatById(id) {
        return BOATS.find((boat) => boat.id === id) || null;
    }

    function boatsForOperator(operatorId) {
        return BOATS.filter((boat) => boat.operatorId === operatorId);
    }

    function experiencesForBoat(boatId) {
        return Object.values(EXPERIENCES).filter((experience) => experience.boatId === boatId);
    }

    function experiencesForOperator(operatorId) {
        return Object.values(EXPERIENCES).filter((experience) => experience.operator === operatorId);
    }

    function operatorExtras(operatorId) {
        return OPERATOR_EXTRAS[operatorId] || null;
    }

    function seasonPriceDraft(experienceId) {
        return SEASON_PRICE_DRAFTS[experienceId] || null;
    }

    function saveSeasonPriceDraft(experienceId, seasons) {
        const draft = SEASON_PRICE_DRAFTS[experienceId];
        if (!draft || !Array.isArray(seasons)) return false;
        draft.seasons = seasons;
        return true;
    }

    function buildProvider(operatorId) {
        const operator = OPERATORS[operatorId];
        const extras = OPERATOR_EXTRAS[operatorId];
        if (!operator || !extras) return null;
        const boats = boatsForOperator(operator.id).map((boat) => ({
            ...boat,
            experiences: experiencesForBoat(boat.id)
        }));
        return {
            id: operator.id,
            name: operator.name,
            boats,
            ...extras
        };
    }

    function allProviders() {
        return Object.keys(OPERATORS).map((id) => buildProvider(id)).filter(Boolean);
    }

    window.MolofyCatalog = {
        OPERATORS,
        EXPERIENCES,
        BOATS,
        operatorName,
        experienceName,
        boatById,
        boatsForOperator,
        experiencesForBoat,
        experiencesForOperator,
        saveExperienceSettings,
        operatorExtras,
        seasonPriceDraft,
        saveSeasonPriceDraft,
        buildProvider,
        allProviders
    };
})();
