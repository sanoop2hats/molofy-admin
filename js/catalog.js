/* ==========================================================================
   Shared operators, boats and experiences used across admin pages
   ========================================================================== */
(function () {
    'use strict';

    const OPERATORS = {
        'maddalena-sea-tours': {
            id: 'maddalena-sea-tours',
            name: 'Maddalena Sea Tours',
            boatName: 'Maddalena Catamaran',
            boatType: 'Catamaran',
            boatSize: 'Large boat',
            capacity: 300
        },
        'gallura-sailing': {
            id: 'gallura-sailing',
            name: 'Gallura Sailing',
            boatName: 'Gallura Sail',
            boatType: 'Sailing yacht',
            boatSize: 'Small boat',
            capacity: 12
        },
        'smeralda-yachts': {
            id: 'smeralda-yachts',
            name: 'Smeralda Yachts',
            boatName: 'Smeralda Motor Yacht',
            boatType: 'Motor yacht',
            boatSize: 'Small boat',
            capacity: 12
        }
    };

    const EXPERIENCES = {
        caribbean: {
            id: 'caribbean',
            name: 'Discover the Caribbean of Europe',
            short: 'Island Tour',
            operator: 'maddalena-sea-tours',
            priceAdult: 150,
            priceChild: 130,
            time: '09:00',
            returnTime: '16:30'
        },
        'island-hopping': {
            id: 'island-hopping',
            name: 'Maddalena Island Hopping',
            short: 'Island Hopping',
            operator: 'maddalena-sea-tours',
            priceAdult: 150,
            priceChild: 130,
            time: '10:30',
            returnTime: '15:30'
        },
        sailing: {
            id: 'sailing',
            name: 'Maddalena Sailing Day',
            short: 'Coastal Tour',
            operator: 'gallura-sailing',
            priceAdult: 135,
            priceChild: 95,
            time: '09:30',
            returnTime: '17:00'
        },
        'coastal-breeze': {
            id: 'coastal-breeze',
            name: 'Coastal Breeze Sail',
            short: 'Coastal Breeze',
            operator: 'gallura-sailing',
            priceAdult: 135,
            priceChild: 95,
            time: '11:00',
            returnTime: '16:15'
        },
        yacht: {
            id: 'yacht',
            name: 'Private Motor Yacht',
            short: 'Private Yacht',
            operator: 'smeralda-yachts',
            priceAdult: 240,
            priceChild: 160,
            time: '10:00',
            returnTime: '18:00'
        },
        'yacht-sunset': {
            id: 'yacht-sunset',
            name: 'Sunset Motor Yacht',
            short: 'Sunset Yacht',
            operator: 'smeralda-yachts',
            priceAdult: 240,
            priceChild: 160,
            time: '16:00',
            returnTime: '19:00'
        }
    };

    const BOATS = [
        {
            id: 'maddalena',
            operatorId: 'maddalena-sea-tours',
            label: OPERATORS['maddalena-sea-tours'].boatType,
            experiences: ['caribbean', 'island-hopping']
        },
        {
            id: 'gallura',
            operatorId: 'gallura-sailing',
            label: OPERATORS['gallura-sailing'].boatType,
            experiences: ['sailing', 'coastal-breeze']
        },
        {
            id: 'smeralda',
            operatorId: 'smeralda-yachts',
            label: OPERATORS['smeralda-yachts'].boatType,
            experiences: ['yacht', 'yacht-sunset']
        }
    ].map((boat) => {
        const operator = OPERATORS[boat.operatorId];
        return {
            ...boat,
            boatName: operator.boatName,
            boatType: operator.boatType,
            operator: operator.name,
            capacity: operator.capacity
        };
    });

    function operatorName(id) {
        return OPERATORS[id]?.name || id;
    }

    function experienceName(id) {
        return EXPERIENCES[id]?.name || id;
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
        experiencesForOperator
    };
})();
