document.addEventListener('DOMContentLoaded', function() {
    let map, marker;
    let currentLocation = null;

    // Inicializar mapa
    function initMap() {
        // Crear mapa
        map = L.map('delivery-map').setView([-12.0464, -77.0428], 13);
        
        // Agregar capa de OpenStreetMap
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(map);

        // Agregar controles de zoom
        L.control.zoom({
            position: 'topright'
        }).addTo(map);

        // Evento de clic en el mapa
        map.on('click', function(e) {
            const lat = e.latlng.lat;
            const lng = e.latlng.lng;
            
            // Geocodificación inversa para obtener la dirección
            reverseGeocode(lat, lng);
        });
    }

    // Actualizar marcador en el mapa
    function updateMarker(lat, lng, address) {
        if (marker) {
            map.removeLayer(marker);
        }
        
        marker = L.marker([lat, lng], {
            icon: L.divIcon({
                className: 'custom-marker',
                html: '<div style="background: #333; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>',
                iconSize: [20, 20],
                iconAnchor: [10, 10]
            })
        }).addTo(map);

        marker.bindPopup(address).openPopup();
        map.setView([lat, lng], 16);
    }

    // Geocodificación inversa mejorada usando proxy de WordPress
    function reverseGeocode(lat, lng) {
        // Usar el endpoint proxy de WordPress para evitar problemas de CORS
        const formData = new FormData();
        formData.append('action', 'nominatim_reverse');
        formData.append('nonce', deliveryMapAjax.nonce);
        formData.append('lat', lat);
        formData.append('lng', lng);
        
        fetch(deliveryMapAjax.ajaxurl, {
            method: 'POST',
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            if (data.success && data.data) {
                let address;
                if (data.data.display_name) {
                    address = data.data.display_name;
                } else if (data.data.address) {
                    // Construir dirección a partir de los componentes
                    const addr = data.data.address;
                    const parts = [];
                    if (addr.road) parts.push(addr.road);
                    if (addr.house_number) parts.push(addr.house_number);
                    if (addr.suburb) parts.push(addr.suburb);
                    if (addr.city) parts.push(addr.city);
                    if (addr.state) parts.push(addr.state);
                    if (addr.country) parts.push(addr.country);
                    
                    address = parts.length > 0 ? parts.join(', ') : `Ubicación en ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
                } else {
                    address = `Ubicación en ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
                }
                
                updateMarker(lat, lng, address);
                updateLocationInfo(lat, lng, address);
                updateFormFields(lat, lng, address);
                
                // Mostrar notificación en móviles
                if (typeof showMobileNotification === 'function') {
                    showMobileNotification('Ubicación seleccionada en el mapa');
                }
            } else {
                // Si falla, crear una dirección legible
                const address = `Ubicación en ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
                updateMarker(lat, lng, address);
                updateLocationInfo(lat, lng, address);
                updateFormFields(lat, lng, address);
                
                console.warn('Respuesta inesperada del proxy:', data);
            }
        })
        .catch(error => {
            console.error('Error en geocodificación inversa:', error);
            // Si falla, crear una dirección legible
            const address = `Ubicación en ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
            updateMarker(lat, lng, address);
            updateLocationInfo(lat, lng, address);
            updateFormFields(lat, lng, address);
            
            // Mostrar notificación en móviles
            if (typeof showMobileNotification === 'function') {
                showMobileNotification('Ubicación seleccionada en el mapa');
            }
        });
    }

    // Función para buscar dirección usando proxy de WordPress
    function searchAddress(searchTerm) {
        // Usar el endpoint proxy de WordPress para evitar problemas de CORS
        const formData = new FormData();
        formData.append('action', 'nominatim_search');
        formData.append('nonce', deliveryMapAjax.nonce);
        formData.append('search_term', searchTerm);
        
        return fetch(deliveryMapAjax.ajaxurl, {
            method: 'POST',
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            try {
                if (data.success && data.data && data.data.length > 0) {
                    // Tomar el primer resultado (más relevante)
                    const result = data.data[0];
                    const lat = parseFloat(result.lat);
                    const lng = parseFloat(result.lon);
                    
                    let address;
                    if (result.display_name) {
                        address = result.display_name;
                    } else if (result.address) {
                        // Construir dirección a partir de los componentes
                        const addr = result.address;
                        const parts = [];
                        if (addr.road) parts.push(addr.road);
                        if (addr.house_number) parts.push(addr.house_number);
                        if (addr.suburb) parts.push(addr.suburb);
                        if (addr.city) parts.push(addr.city);
                        if (addr.state) parts.push(addr.state);
                        if (addr.country) parts.push(addr.country);
                        
                        address = parts.length > 0 ? parts.join(', ') : `${searchTerm}, ubicación en ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
                    } else {
                        address = `${searchTerm}, ubicación en ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
                    }
                    
                    updateMarker(lat, lng, address);
                    updateLocationInfo(lat, lng, address);
                    updateFormFields(lat, lng, address);
                    
                    // Centrar el mapa en la ubicación encontrada
                    map.setView([lat, lng], 16);
                    
                    // Mostrar mensaje de éxito
                    console.log('Dirección encontrada:', address);
                    
                    // Mostrar notificación visual en móviles
                    if (typeof showMobileNotification === 'function') {
                        showMobileNotification('Dirección encontrada: ' + address.substring(0, 50) + '...');
                    }
                } else {
                    // Mostrar notificación de error en móviles
                    if (typeof showMobileNotification === 'function') {
                        showMobileNotification('No se encontró la dirección: ' + searchTerm);
                    } else {
                        alert('No se encontró la dirección: ' + searchTerm);
                    }
                }
            } catch (error) {
                console.error('Error procesando respuesta:', error);
                if (typeof showMobileNotification === 'function') {
                    showMobileNotification('Error procesando la respuesta. Por favor, intenta de nuevo.');
                } else {
                    alert('Error procesando la respuesta. Por favor, intenta de nuevo.');
                }
            }
        })
        .catch(error => {
            console.error('Error en búsqueda de dirección:', error);
            if (typeof showMobileNotification === 'function') {
                showMobileNotification('Error al buscar la dirección. Por favor, intenta de nuevo.');
            } else {
                alert('Error al buscar la dirección. Por favor, intenta de nuevo.');
            }
        });
    }

    // Actualizar información de ubicación
    function updateLocationInfo(lat, lng, address) {
        document.getElementById('latitude-display').textContent = lat.toFixed(6);
        document.getElementById('longitude-display').textContent = lng.toFixed(6);
        document.getElementById('full-address-display').textContent = address;
        document.getElementById('location-info').style.display = 'block';
    }

    // Actualizar campos del formulario
    function updateFormFields(lat, lng, address) {
        const latField = document.getElementById('delivery_latitude');
        const lngField = document.getElementById('delivery_longitude');
        const addressField = document.getElementById('delivery_full_address');
        
        if (latField) latField.value = lat;
        if (lngField) lngField.value = lng;
        if (addressField) addressField.value = address;
        
        // Log para debugging
        console.log('DeliveyMap: Actualizando campos - Lat:', lat, 'Lng:', lng, 'Address:', address);
        console.log('DeliveyMap: Campos encontrados - Lat field:', !!latField, 'Lng field:', !!lngField, 'Address field:', !!addressField);
        
        // Actualizar el campo billing_address_1 de WooCommerce
        const billingAddressField = document.getElementById('billing_address_1');
        if (billingAddressField) {
            billingAddressField.value = address;
            console.log('DeliveyMap: Campo billing_address_1 actualizado con:', address);
        } else {
            console.warn('DeliveyMap: No se encontró el campo billing_address_1');
        }
    }

    // Usar ubicación actual con mejor precisión
    document.getElementById('use-current-location').addEventListener('click', function(e) {
        e.preventDefault();
        
        if (navigator.geolocation) {
            // Configurar opciones para mayor precisión
            const options = {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000
            };
            
            navigator.geolocation.getCurrentPosition(
                function(position) {
                    const lat = position.coords.latitude;
                    const lng = position.coords.longitude;
                    const accuracy = position.coords.accuracy;
                    currentLocation = { lat, lng, accuracy };
                    
                    console.log('Ubicación obtenida con precisión de:', accuracy, 'metros');
                    
                    // Mostrar notificación en móviles
                    if (typeof showMobileNotification === 'function') {
                        showMobileNotification(`Ubicación obtenida (precisión: ${Math.round(accuracy)}m)`);
                    }
                    
                    // Geocodificación inversa para obtener la dirección
                    reverseGeocode(lat, lng);
                },
                function(error) {
                    console.error('Error obteniendo ubicación:', error);
                    let errorMessage = 'No se pudo obtener tu ubicación actual. ';
                    
                    switch(error.code) {
                        case error.PERMISSION_DENIED:
                            errorMessage += 'Permiso denegado. Por favor, permite el acceso a la ubicación.';
                            break;
                        case error.POSITION_UNAVAILABLE:
                            errorMessage += 'Información de ubicación no disponible.';
                            break;
                        case error.TIMEOUT:
                            errorMessage += 'Tiempo de espera agotado.';
                            break;
                        default:
                            errorMessage += 'Error desconocido.';
                    }
                    
                    if (typeof showMobileNotification === 'function') {
                        showMobileNotification(errorMessage + ' Selecciona una ubicación en el mapa.');
                    } else {
                        alert(errorMessage + ' Por favor, selecciona una ubicación en el mapa.');
                    }
                },
                options
            );
        } else {
            if (typeof showMobileNotification === 'function') {
                showMobileNotification('Tu navegador no soporta geolocalización. Selecciona una ubicación en el mapa.');
            } else {
                alert('Tu navegador no soporta geolocalización. Por favor, selecciona una ubicación en el mapa.');
            }
        }
    });

    // Buscar dirección
    document.getElementById('search_button').addEventListener('click', function() {
        const searchTerm = document.getElementById('address_search').value.trim();
        if (searchTerm) {
            // Mostrar indicador de carga
            const searchButton = document.getElementById('search_button');
            const originalContent = searchButton.innerHTML;
            searchButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Buscando...</span>';
            searchButton.disabled = true;
            
            searchAddress(searchTerm).finally(() => {
                // Restaurar botón correctamente
                searchButton.innerHTML = originalContent;
                searchButton.disabled = false;
            });
        } else {
            if (typeof showMobileNotification === 'function') {
                showMobileNotification('Por favor, ingresa una dirección para buscar');
            } else {
                alert('Por favor, ingresa una dirección para buscar');
            }
        }
    });

    // Enter en el campo de búsqueda
    document.getElementById('address_search').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            document.getElementById('search_button').click();
        }
    });

    // Confirmar ubicación
    document.getElementById('confirm-location').addEventListener('click', function() {
        const lat = document.getElementById('delivery_latitude').value;
        const lng = document.getElementById('delivery_longitude').value;
        const address = document.getElementById('delivery_full_address').value;
        
        console.log('DeliveyMap: Confirmando ubicación - Lat:', lat, 'Lng:', lng, 'Address:', address);
        
        if (lat && lng && address) {
            // Actualizar el campo billing_address_1 de WooCommerce
            const billingAddressField = document.getElementById('billing_address_1');
            if (billingAddressField) {
                billingAddressField.value = address;
                billingAddressField.style.backgroundColor = '#f0f0f0';
                billingAddressField.style.borderColor = '#333';
                
                // Remover el estilo después de 2 segundos
                setTimeout(() => {
                    billingAddressField.style.backgroundColor = '';
                    billingAddressField.style.borderColor = '';
                }, 2000);
            }
            
            // Verificar que los campos ocultos estén presentes y tengan valores
            console.log('DeliveyMap: Verificando campos ocultos:');
            console.log('- delivery_latitude:', document.getElementById('delivery_latitude')?.value);
            console.log('- delivery_longitude:', document.getElementById('delivery_longitude')?.value);
            console.log('- delivery_full_address:', document.getElementById('delivery_full_address')?.value);
            
            if (typeof showMobileNotification === 'function') {
                showMobileNotification('Ubicación confirmada y guardada en la dirección de facturación');
            } else {
                alert('Ubicación confirmada y guardada en la dirección de facturación');
            }
        } else {
            console.warn('DeliveyMap: Faltan datos para confirmar ubicación');
            if (typeof showMobileNotification === 'function') {
                showMobileNotification('Por favor, selecciona una ubicación en el mapa primero');
            } else {
                alert('Por favor, selecciona una ubicación en el mapa primero');
            }
        }
    });

    // Función para mostrar notificaciones en dispositivos móviles
    function showMobileNotification(message) {
        // Crear notificación personalizada para móviles
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: #333;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            font-size: 14px;
            max-width: 90%;
            text-align: center;
            animation: slideDown 0.3s ease;
        `;
        
        notification.textContent = message;
        document.body.appendChild(notification);
        
        // Remover después de 3 segundos
        setTimeout(() => {
            notification.style.animation = 'slideUp 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
    
    // Agregar estilos CSS para animaciones
    if (!document.getElementById('mobile-notification-styles')) {
        const style = document.createElement('style');
        style.id = 'mobile-notification-styles';
        style.textContent = `
            @keyframes slideDown {
                from { transform: translateX(-50%) translateY(-100%); opacity: 0; }
                to { transform: translateX(-50%) translateY(0); opacity: 1; }
            }
            @keyframes slideUp {
                from { transform: translateX(-50%) translateY(0); opacity: 1; }
                to { transform: translateX(-50%) translateY(-100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Mejorar la funcionalidad de búsqueda para dispositivos móviles
    function enhanceMobileSearch() {
        const searchInput = document.getElementById('address_search');
        const searchButton = document.getElementById('search_button');
        
        if (searchInput && searchButton) {
            // Guardar el contenido original del botón
            const originalButtonContent = searchButton.innerHTML;
            
            // Agregar evento de búsqueda automática al escribir
            let searchTimeout;
            searchInput.addEventListener('input', function() {
                clearTimeout(searchTimeout);
                const searchTerm = this.value.trim();
                
                if (searchTerm.length >= 3) {
                    searchTimeout = setTimeout(() => {
                        // Mostrar indicador de carga automática
                        searchButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Buscando...</span>';
                        searchButton.disabled = true;
                        
                        searchAddress(searchTerm).finally(() => {
                            // Restaurar el botón correctamente
                            searchButton.innerHTML = originalButtonContent;
                            searchButton.disabled = false;
                        }).catch(error => {
                            console.error('Error en búsqueda automática:', error);
                            // Restaurar el botón en caso de error
                            searchButton.innerHTML = originalButtonContent;
                            searchButton.disabled = false;
                        });
                    }, 1000); // Esperar 1 segundo después de dejar de escribir
                }
            });
            
            // Agregar evento de búsqueda al presionar Enter
            searchInput.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    searchButton.click();
                }
            });
            
            // Mejorar la experiencia táctil en móviles
            if ('ontouchstart' in window) {
                searchButton.addEventListener('touchstart', function() {
                    this.style.transform = 'scale(0.95)';
                });
                
                searchButton.addEventListener('touchend', function() {
                    this.style.transform = 'scale(1)';
                });
                
                // Agregar evento de toque para búsqueda manual
                searchButton.addEventListener('touchend', function(e) {
                    // Prevenir doble ejecución
                    e.preventDefault();
                    const searchTerm = searchInput.value.trim();
                    if (searchTerm) {
                        this.click();
                    }
                });
            }
        }
    }
    
    // Mejorar la funcionalidad del mapa para dispositivos móviles
    function enhanceMobileMap() {
        if ('ontouchstart' in window) {
            // Agregar controles táctiles mejorados
            const mapContainer = document.getElementById('delivery-map');
            if (mapContainer) {
                // Agregar indicador de zoom táctil
                const zoomIndicator = document.createElement('div');
                zoomIndicator.style.cssText = `
                    position: absolute;
                    top: 10px;
                    right: 10px;
                    background: rgba(255,255,255,0.9);
                    padding: 8px;
                    border-radius: 4px;
                    font-size: 12px;
                    color: #333;
                    z-index: 1000;
                    pointer-events: none;
                    opacity: 0.8;
                `;
                zoomIndicator.innerHTML = '<i class="fas fa-hand-pointer"></i> Toca para zoom';
                mapContainer.style.position = 'relative';
                mapContainer.appendChild(zoomIndicator);
                
                // Ocultar indicador después de 3 segundos
                setTimeout(() => {
                    zoomIndicator.style.opacity = '0';
                    setTimeout(() => {
                        if (zoomIndicator.parentNode) {
                            zoomIndicator.parentNode.removeChild(zoomIndicator);
                        }
                    }, 500);
                }, 3000);
                
                // Agregar indicador de estado para móviles
                const mobileStatusIndicator = document.createElement('div');
                mobileStatusIndicator.id = 'mobile-status-indicator';
                mobileStatusIndicator.style.cssText = `
                    position: absolute;
                    bottom: 10px;
                    left: 10px;
                    background: rgba(0,0,0,0.8);
                    color: white;
                    padding: 8px 12px;
                    border-radius: 20px;
                    font-size: 11px;
                    z-index: 1000;
                    opacity: 0.9;
                    display: none;
                `;
                mobileStatusIndicator.innerHTML = '<i class="fas fa-mobile-alt"></i> Móvil';
                mapContainer.appendChild(mobileStatusIndicator);
                
                // Mostrar indicador cuando se detecte actividad táctil
                mapContainer.addEventListener('touchstart', function() {
                    mobileStatusIndicator.style.display = 'block';
                    setTimeout(() => {
                        mobileStatusIndicator.style.display = 'none';
                    }, 2000);
                });
            }
        }
    }
    
    // Función de depuración para dispositivos móviles
    function debugMobileIssues() {
        if ('ontouchstart' in window) {
            console.log('🔍 Dispositivo móvil detectado');
            console.log('📱 Touch events disponibles:', 'ontouchstart' in window);
            console.log('🗺️ Mapa disponible:', !!document.getElementById('delivery-map'));
            console.log('🔍 Campo de búsqueda:', !!document.getElementById('address_search'));
            console.log('🔘 Botón de búsqueda:', !!document.getElementById('search_button'));
            
            // Verificar si Leaflet está disponible
            if (typeof L !== 'undefined') {
                console.log('✅ Leaflet disponible');
            } else {
                console.log('❌ Leaflet NO disponible');
            }
            
            // Verificar si fetch está disponible
            if (typeof fetch !== 'undefined') {
                console.log('✅ Fetch API disponible');
            } else {
                console.log('❌ Fetch API NO disponible');
            }
            
            // Probar la API de Nominatim
            testNominatimAPI();
        }
    }
    
    // Función para probar la API de Nominatim a través del proxy
    function testNominatimAPI() {
        console.log('🔍 Probando API Nominatim a través del proxy...');
        
        const formData = new FormData();
        formData.append('action', 'nominatim_search');
        formData.append('nonce', deliveryMapAjax.nonce);
        formData.append('search_term', 'lima');
        
        fetch(deliveryMapAjax.ajaxurl, {
            method: 'POST',
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            if (data.success && data.data && data.data.length > 0) {
                console.log('✅ API Nominatim funciona correctamente a través del proxy');
                console.log('📍 Resultado de prueba:', data.data[0].display_name);
            } else {
                console.log('⚠️ API Nominatim responde pero sin resultados');
                console.log('Respuesta del proxy:', data);
            }
        })
        .catch(error => {
            console.error('❌ Error en API Nominatim a través del proxy:', error);
        });
    }
    
    // Inicializar mapa cuando la página esté lista
    if (document.getElementById('delivery-map')) {
        try {
            initMap();
            console.log('✅ Mapa inicializado correctamente');
            
            // Mejorar funcionalidad para móviles
            enhanceMobileSearch();
            enhanceMobileMap();
            
            // Depurar problemas en móviles
            debugMobileIssues();
            
        } catch (error) {
            console.error('❌ Error al inicializar el mapa:', error);
            
            // Mostrar mensaje de error al usuario
            const errorDiv = document.createElement('div');
            errorDiv.style.cssText = `
                background: #ffebee;
                color: #c62828;
                padding: 15px;
                border: 1px solid #ffcdd2;
                border-radius: 8px;
                margin: 10px 0;
                text-align: center;
            `;
            errorDiv.innerHTML = '<strong>Error al cargar el mapa:</strong> ' + error.message;
            
            const mapContainer = document.getElementById('delivery-map');
            if (mapContainer) {
                mapContainer.parentNode.insertBefore(errorDiv, mapContainer);
            }
        }
    }
});
