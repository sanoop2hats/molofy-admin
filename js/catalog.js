/* ==========================================================================
   Shared operators, boats and experiences used across admin pages.
   Currently one boat per operator with multiple experiences; helpers already
   support multiple boats per operator when that data is added.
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
            boatName: 'Maddalena Catamaran',
            boatType: 'Catamaran',
            boatSize: 'Large boat',
            capacity: 300,
            experiences: ['caribbean', 'island-hopping']
        },
        {
            id: 'gallura',
            operatorId: 'gallura-sailing',
            boatName: 'Gallura Sail',
            boatType: 'Sailing yacht',
            boatSize: 'Small boat',
            capacity: 12,
            experiences: ['sailing', 'coastal-breeze']
        },
        {
            id: 'smeralda',
            operatorId: 'smeralda-yachts',
            boatName: 'Smeralda Motor Yacht',
            boatType: 'Motor yacht',
            boatSize: 'Small boat',
            capacity: 12,
            experiences: ['yacht', 'yacht-sunset']
        }
    ];

    const EXPERIENCES = {
        caribbean: {
            id: 'caribbean',
            name: 'Discover the Caribbean of Europe',
            short: 'Island Tour',
            operator: 'maddalena-sea-tours',
            boatId: 'maddalena',
            priceAdult: 150,
            priceChild: 130,
            time: '09:00',
            returnTime: '16:30',
            onlineLimit: 40
        },
        'island-hopping': {
            id: 'island-hopping',
            name: 'Maddalena Island Hopping',
            short: 'Island Hopping',
            operator: 'maddalena-sea-tours',
            boatId: 'maddalena',
            priceAdult: 150,
            priceChild: 130,
            time: '10:30',
            returnTime: '15:30',
            onlineLimit: 35
        },
        sailing: {
            id: 'sailing',
            name: 'Maddalena Sailing Day',
            short: 'Coastal Tour',
            operator: 'gallura-sailing',
            boatId: 'gallura',
            priceAdult: 135,
            priceChild: 95,
            time: '09:30',
            returnTime: '17:00',
            onlineLimit: 12
        },
        'coastal-breeze': {
            id: 'coastal-breeze',
            name: 'Coastal Breeze Sail',
            short: 'Coastal Breeze',
            operator: 'gallura-sailing',
            boatId: 'gallura',
            priceAdult: 135,
            priceChild: 95,
            time: '11:00',
            returnTime: '16:15',
            onlineLimit: 10
        },
        yacht: {
            id: 'yacht',
            name: 'Private Motor Yacht',
            short: 'Private Yacht',
            operator: 'smeralda-yachts',
            boatId: 'smeralda',
            priceAdult: 240,
            priceChild: 160,
            time: '10:00',
            returnTime: '18:00',
            onlineLimit: 12
        },
        'yacht-sunset': {
            id: 'yacht-sunset',
            name: 'Sunset Motor Yacht',
            short: 'Sunset Yacht',
            operator: 'smeralda-yachts',
            boatId: 'smeralda',
            priceAdult: 240,
            priceChild: 160,
            time: '16:00',
            returnTime: '19:00',
            onlineLimit: 10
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

        const stored = readStoredExperienceSettings();
        stored[experienceId] = {
            time: experience.time,
            returnTime: experience.returnTime,
            onlineLimit: experience.onlineLimit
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
        saveExperienceSettings
    };
})();
