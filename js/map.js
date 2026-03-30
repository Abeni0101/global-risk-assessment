export const MapInterface = {
    map: null,
    layerGroups: {
        conflict: L.layerGroup(),
        natural: L.layerGroup(),
        humanitarian: L.layerGroup()
    },

    init() {
        this.map = L.map('map', {
            center: [20, 0],
            zoom: 2.5,
            minZoom: 2,
            maxZoom: 10,
            zoomControl: false,
            attributionControl: false
        });

        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            subdomains: 'abcd',
            maxZoom: 20
        }).addTo(this.map);

        Object.values(this.layerGroups).forEach(layer => layer.addTo(this.map));
    },

    renderMarkers(events, selectedId = null) {
        Object.values(this.layerGroups).forEach(layer => layer.clearLayers());

        events.forEach(event => {
            const isSelected = event.id === selectedId;
            const marker = L.divIcon({
                className: 'custom-marker',
                html: `<div class="marker-container ${event.type} ${isSelected ? 'selected' : ''}">
                        <div class="pulse-ring"></div>
                        <div class="dot"></div>
                       </div>`,
                iconSize: isSelected ? [30, 30] : [20, 20] // Larger hitbox for selected
            });

            const leafletMarker = L.marker([event.location.lat, event.location.lng], { icon: marker, zIndexOffset: isSelected ? 1000 : 0 })
                .bindTooltip(`${event.title}`, { direction: 'top', className: 'intel-tooltip' });

            leafletMarker.on('click', () => {
                // Dispatch custom event that main.js can listen to, or access store directly
                // For architecture purity, we'll let main.js handle the click via the DOM or we just import store.
                import('./state.js').then(({ store }) => {
                    store.setState('selectedEvent', event);
                });
            });

            const groupKey = this.getLayerGroupKey(event.type);
            this.layerGroups[groupKey].addLayer(leafletMarker);
        });
    },

    getLayerGroupKey(type) {
        if (['earthquake', 'wildfire', 'storm'].includes(type)) return 'natural';
        return type; 
    }
};