<?php
/**
 * Plugin Name: DeliveyMap
 * Description: Plugin para mostrar un mapa de OpenStreetMap en el checkout con ubicación actual y buscador de direcciones
 * Version: 1.0.3
 * Author: Robizon Sanchez
 * Text Domain: DeliveyMap
 */

// Prevenir acceso directo
if (!defined('ABSPATH')) {
    exit;
}

class DeliveryMapCheckout {
    
    public function __construct() {
        add_action('wp_enqueue_scripts', array($this, 'enqueue_scripts'));
        add_action('woocommerce_after_checkout_billing_form', array($this, 'add_map_section'));
        add_action('woocommerce_checkout_update_order_meta', array($this, 'save_delivery_location'));
        add_action('woocommerce_checkout_process', array($this, 'validate_delivery_location'));
        add_action('woocommerce_checkout_order_processed', array($this, 'save_delivery_location_processed'));
        add_action('wp_ajax_get_current_location', array($this, 'get_current_location'));
        add_action('wp_ajax_nopriv_get_current_location', array($this, 'get_current_location'));
        add_action('wp_ajax_search_address', array($this, 'search_address'));
        add_action('wp_ajax_nopriv_search_address', array($this, 'search_address'));
        
        // Agregar endpoints para Nominatim (proxy CORS)
        add_action('wp_ajax_nominatim_search', array($this, 'nominatim_search_proxy'));
        add_action('wp_ajax_nopriv_nominatim_search', array($this, 'nominatim_search_proxy'));
        add_action('wp_ajax_nominatim_reverse', array($this, 'nominatim_reverse_proxy'));
        add_action('wp_ajax_nopriv_nominatim_reverse', array($this, 'nominatim_reverse_proxy'));
        
        // Agregar script para sincronizar la dirección del mapa con el campo de facturación
        add_action('wp_footer', array($this, 'add_sync_script'));
    }

    public function enqueue_scripts() {
        if (is_checkout()) {
            // Agregar meta tags para dispositivos móviles
            add_action('wp_head', function() {
                echo '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">';
                echo '<meta name="mobile-web-app-capable" content="yes">';
                echo '<meta name="apple-mobile-web-app-capable" content="yes">';
            });
            
            // FontAwesome para iconos
            wp_enqueue_style('fontawesome', 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css');
            
            // Leaflet CSS y JS (OpenStreetMap)
            wp_enqueue_style('leaflet-css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css');
            wp_enqueue_script('leaflet-js', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', array(), null, true);
            
            // Plugin de búsqueda de direcciones
            wp_enqueue_script('leaflet-control-geocoder', 'https://unpkg.com/leaflet-control-geocoder@3.0.0/dist/Control.Geocoder.js', array('leaflet-js'), null, true);
            wp_enqueue_style('leaflet-control-geocoder-css', 'https://unpkg.com/leaflet-control-geocoder@3.0.0/dist/Control.Geocoder.css');
            
            // Nuestro script personalizado
            wp_enqueue_script('delivery-map-checkout', plugin_dir_url(__FILE__) . 'js/delivery-map.js', array('leaflet-js', 'leaflet-control-geocoder'), '1.0.3', true);
            
            // Pasar variables a JavaScript
            wp_localize_script('delivery-map-checkout', 'deliveryMapAjax', array(
                'ajaxurl' => admin_url('admin-ajax.php'),
                'nonce' => wp_create_nonce('delivery_map_nonce'),
                'default_lat' => -12.0464, // Lima, Perú por defecto
                'default_lng' => -77.0428
            ));
        }
    }

    public function add_map_section($checkout) {
        ?>
        <style>
        /* Estilos responsivos para dispositivos móviles */
        @media (max-width: 768px) {
            #delivery-map-section {
                margin: 15px 0 !important;
                padding: 15px !important;
            }
            
            #delivery-map-section h3 {
                font-size: 18px !important;
                margin-bottom: 15px !important;
            }
            
            #delivery-map-section h3 span {
                width: 20px !important;
                height: 20px !important;
                line-height: 20px !important;
                font-size: 12px !important;
            }
            
            #use-current-location {
                width: 100% !important;
                justify-content: center !important;
                margin-bottom: 10px !important;
            }
            
            #address_search {
                min-width: 100% !important;
                margin-bottom: 10px !important;
            }
            
            #search_button {
                width: 100% !important;
                justify-content: center !important;
            }
            
            #delivery-map {
                height: 300px !important;
            }
            
            #location-info {
                padding: 12px !important;
            }
            
            #location-info div {
                grid-template-columns: 1fr !important;
                gap: 8px !important;
            }
        }
        
        /* Efectos hover para botones */
        #use-current-location:hover,
        #search_button:hover,
        #confirm-location:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 8px rgba(0,0,0,0.2) !important;
        }
        
        /* Estilos para el campo de búsqueda */
        #address_search:focus {
            outline: none;
            border-color: #333 !important;
            box-shadow: 0 0 0 2px rgba(51, 51, 51, 0.2);
        }
        
        /* Mejoras para dispositivos móviles */
        @media (max-width: 480px) {
            #delivery-map-section {
                margin: 10px 0 !important;
                padding: 12px !important;
            }
            
            #delivery-map {
                height: 250px !important;
            }
            
            #use-current-location,
            #search_button,
            #confirm-location {
                font-size: 16px !important; /* Evitar zoom en iOS */
                padding: 15px 20px !important;
            }
            
            #address_search {
                font-size: 16px !important; /* Evitar zoom en iOS */
                padding: 15px !important;
            }
        }
        
        /* Mejoras para tablets */
        @media (min-width: 769px) and (max-width: 1024px) {
            #delivery-map {
                height: 350px !important;
            }
        }
        </style>
        
        <div id="delivery-map-section" style="margin: 20px 0; padding: 20px; border: 1px solid #333; border-radius: 8px; background: #f8f8f8;">
            <h3 style="margin-bottom: 20px; color: #000;">
                Seleccionar ubicación de entrega
            </h3>
            
            <div style="margin-bottom: 15px;">
                <button type="button" id="use-current-location" style="padding: 12px 20px; background: #555; color: white; border: none; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; gap: 10px; font-size: 14px; transition: all 0.3s ease; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <i class="fas fa-location-arrow" style="font-size: 16px;"></i>
                    <span>Usar mi ubicación actual</span>
                </button>
            </div>

            <div style="margin-bottom: 15px;">
                <label for="address_search" style="display: block; margin-bottom: 8px; font-weight: bold; color: #000;">
                    <i class="fas fa-search" style="margin-right: 8px; color: #666;"></i>Buscar dirección:
                </label>
                <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                    <input type="text" id="address_search" style="flex: 1; min-width: 200px; padding: 12px; border: 1px solid #666; border-radius: 6px; font-size: 14px;" placeholder="Busca una dirección...">
                    <button type="button" id="search_button" style="padding: 12px 20px; background: #333; color: white; border: none; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; transition: all 0.3s ease; box-shadow: 0 2px 4px rgba(0,0,0,0.1); white-space: nowrap;">
                        <i class="fas fa-search"></i>
                        <span>Buscar</span>
                    </button>
                </div>
            </div>

            <!-- Mapa OpenStreetMap -->
            <div id="delivery-map" style="height: 400px; border-radius: 8px; margin-bottom: 20px; border: 1px solid #666;"></div>

            <!-- Información de coordenadas y dirección -->
            <div id="location-info" style="background: #f0f0f0; padding: 15px; border-radius: 8px; margin-bottom: 20px; display: none; border: 1px solid #ccc;">
                <h4 style="margin: 0 0 10px 0; color: #000;">Información de ubicación:</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                    <div>
                        <strong style="color: #333;">Latitud:</strong> <span id="latitude-display">-</span>
                    </div>
                    <div>
                        <strong style="color: #333;">Longitud:</strong> <span id="longitude-display">-</span>
                    </div>
                </div>
                <div style="margin-top: 10px;">
                    <strong style="color: #333;">Dirección completa:</strong> <span id="full-address-display">-</span>
                </div>
            </div>

            <!-- Campos ocultos para enviar datos -->
            <input type="hidden" id="delivery_latitude" name="delivery_latitude" value="">
            <input type="hidden" id="delivery_longitude" name="delivery_longitude" value="">
            <input type="hidden" id="delivery_full_address" name="delivery_full_address" value="">

            <button type="button" id="confirm-location" style="width: 100%; padding: 15px; background: #000; color: white; border: none; border-radius: 8px; font-size: 16px; cursor: pointer; margin-top: 10px; display: inline-flex; align-items: center; justify-content: center; gap: 10px; transition: all 0.3s ease; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                <i class="fas fa-check-circle" style="font-size: 18px;"></i>
                <span>Confirmar ubicación</span>
            </button>
        </div>
        <?php
    }

    public function get_current_location() {
        check_ajax_referer('delivery_map_nonce', 'nonce');
        
        // En un caso real, aquí podrías usar la API de geolocalización del navegador
        // Por ahora, devolvemos una ubicación por defecto
        $response = array(
            'success' => true,
            'data' => array(
                'lat' => -12.0464,
                'lng' => -77.0428,
                'address' => 'Lima, Perú'
            )
        );
        
        wp_send_json($response);
    }

    public function search_address() {
        check_ajax_referer('delivery_map_nonce', 'nonce');
        
        $search_term = sanitize_text_field($_POST['search_term']);
        
        // Aquí podrías integrar con una API de geocodificación
        // Por ahora, devolvemos un resultado de ejemplo
        $response = array(
            'success' => true,
            'data' => array(
                'lat' => -12.0464,
                'lng' => -77.0428,
                'address' => $search_term . ', Lima, Perú'
            )
        );
        
        wp_send_json($response);
    }

    public function save_delivery_location($order_id) {
        // Verificar que tenemos los datos necesarios
        if (!empty($_POST['delivery_latitude']) && !empty($_POST['delivery_longitude'])) {
            $lat = sanitize_text_field($_POST['delivery_latitude']);
            $lng = sanitize_text_field($_POST['delivery_longitude']);
            $address = !empty($_POST['delivery_full_address']) ? sanitize_text_field($_POST['delivery_full_address']) : '';
            
            // Obtener el objeto WC_Order
            $order = wc_get_order($order_id);
            
            if ($order) {
                // Usar add_meta_data() - API oficial de WooCommerce
                $order->add_meta_data('_billing_cordenada_latitud', $lat, true);
                $order->add_meta_data('_billing_cordenada_longitud', $lng, true);
                
                // Guardar dirección completa si está disponible
                if (!empty($address)) {
                    $order->add_meta_data('_billing_direccion_mapa', $address, true);
                }
                
                // Guardar la orden para persistir los metadatos
                $order->save();
                
                // Log para debugging
                error_log('DeliveyMap: Coordenadas guardadas usando add_meta_data() - Order ID: ' . $order_id . ', Lat: ' . $lat . ', Lng: ' . $lng . ', Address: ' . $address);
                
                // Verificar que se guardaron correctamente
                $saved_lat = $order->get_meta('_billing_cordenada_latitud');
                $saved_lng = $order->get_meta('_billing_cordenada_longitud');
                $saved_address = $order->get_meta('_billing_direccion_mapa');
                
                error_log('DeliveyMap: Verificación - Lat guardada: ' . $saved_lat . ', Lng guardada: ' . $saved_lng . ', Address guardada: ' . $saved_address);
            } else {
                error_log('DeliveyMap: Error - No se pudo obtener el objeto WC_Order para ID: ' . $order_id);
            }
        } else {
            error_log('DeliveyMap: No se encontraron datos de coordenadas en $_POST');
            error_log('DeliveyMap: $_POST keys: ' . print_r(array_keys($_POST), true));
        }
    }

    // Proxy para búsqueda de direcciones en Nominatim
    public function nominatim_search_proxy() {
        check_ajax_referer('delivery_map_nonce', 'nonce');
        
        $search_term = sanitize_text_field($_POST['search_term']);
        
        if (empty($search_term)) {
            wp_send_json_error('Término de búsqueda requerido');
            return;
        }
        
        // Construir URL para Nominatim
        $url = add_query_arg(array(
            'format' => 'json',
            'q' => $search_term,
            'limit' => 5,
            'addressdetails' => 1,
            'accept-language' => 'es',
            'extratags' => 1,
            'countrycodes' => 'pe',
            'bounded' => 1,
            'viewbox' => '-81.5,-18.5,-68.5,-0.5'
        ), 'https://nominatim.openstreetmap.org/search');
        
        // Hacer la petición HTTP
        $response = wp_remote_get($url, array(
            'timeout' => 15,
            'user-agent' => 'DeliveyMap/1.0 (WordPress Plugin)'
        ));
        
        if (is_wp_error($response)) {
            wp_send_json_error('Error en la petición: ' . $response->get_error_message());
            return;
        }
        
        $body = wp_remote_retrieve_body($response);
        $data = json_decode($body, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            wp_send_json_error('Error al decodificar respuesta JSON');
            return;
        }
        
        wp_send_json_success($data);
    }

    // Proxy para geocodificación inversa en Nominatim
    public function nominatim_reverse_proxy() {
        check_ajax_referer('delivery_map_nonce', 'nonce');
        
        $lat = floatval($_POST['lat']);
        $lng = floatval($_POST['lng']);
        
        if ($lat == 0 || $lng == 0) {
            wp_send_json_error('Coordenadas inválidas');
            return;
        }
        
        // Construir URL para Nominatim
        $url = add_query_arg(array(
            'format' => 'json',
            'lat' => $lat,
            'lon' => $lng,
            'zoom' => 18,
            'addressdetails' => 1,
            'accept-language' => 'es',
            'extratags' => 1
        ), 'https://nominatim.openstreetmap.org/reverse');
        
        // Hacer la petición HTTP
        $response = wp_remote_get($url, array(
            'timeout' => 15,
            'user-agent' => 'DeliveyMap/1.0 (WordPress Plugin)'
        ));
        
        if (is_wp_error($response)) {
            wp_send_json_error('Error en la petición: ' . $response->get_error_message());
            return;
        }
        
        $body = wp_remote_retrieve_body($response);
        $data = json_decode($body, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            wp_send_json_error('Error al decodificar respuesta JSON');
            return;
        }
        
        wp_send_json_success($data);
    }

    // Validar datos de ubicación antes del procesamiento
    public function validate_delivery_location() {
        if (!empty($_POST['delivery_latitude']) && !empty($_POST['delivery_longitude'])) {
            $lat = floatval($_POST['delivery_latitude']);
            $lng = floatval($_POST['delivery_longitude']);
            
            // Validar que las coordenadas sean válidas
            if ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
                wc_add_notice('Las coordenadas de ubicación no son válidas.', 'error');
            }
            
            error_log('DeliveyMap: Validando ubicación - Lat: ' . $lat . ', Lng: ' . $lng);
        }
    }

    // Función adicional para guardar datos después del procesamiento
    public function save_delivery_location_processed($order_id) {
        // Esta función se ejecuta después de que la orden ha sido procesada
        if (!empty($_POST['delivery_latitude']) && !empty($_POST['delivery_longitude'])) {
            $lat = sanitize_text_field($_POST['delivery_latitude']);
            $lng = sanitize_text_field($_POST['delivery_longitude']);
            $address = !empty($_POST['delivery_full_address']) ? sanitize_text_field($_POST['delivery_full_address']) : '';
            
            // Obtener el objeto WC_Order
            $order = wc_get_order($order_id);
            
            if ($order) {
                // Verificar si ya existen los metadatos para evitar duplicados
                $existing_lat = $order->get_meta('_billing_cordenada_latitud');
                $existing_lng = $order->get_meta('_billing_cordenada_longitud');
                
                if (empty($existing_lat) || empty($existing_lng)) {
                    // Usar add_meta_data() - API oficial de WooCommerce
                    $order->add_meta_data('_billing_cordenada_latitud', $lat, true);
                    $order->add_meta_data('_billing_cordenada_longitud', $lng, true);
                    
                    // Guardar dirección completa si está disponible
                    if (!empty($address)) {
                        $order->add_meta_data('_billing_direccion_mapa', $address, true);
                    }
                    
                    // Guardar la orden para persistir los metadatos
                    $order->save();
                    
                    // Log para debugging
                    error_log('DeliveyMap: Datos guardados en save_delivery_location_processed usando add_meta_data() - Order ID: ' . $order_id . ', Lat: ' . $lat . ', Lng: ' . $lng . ', Address: ' . $address);
                } else {
                    error_log('DeliveyMap: Metadatos ya existen, omitiendo guardado duplicado - Order ID: ' . $order_id);
                }
                
                // Verificar que se guardaron correctamente
                $saved_lat = $order->get_meta('_billing_cordenada_latitud');
                $saved_lng = $order->get_meta('_billing_cordenada_longitud');
                $saved_address = $order->get_meta('_billing_direccion_mapa');
                
                error_log('DeliveyMap: Verificación final - Lat guardada: ' . $saved_lat . ', Lng guardada: ' . $saved_lng . ', Address guardada: ' . $saved_address);
            } else {
                error_log('DeliveyMap: Error - No se pudo obtener el objeto WC_Order para ID: ' . $order_id);
            }
        } else {
            error_log('DeliveyMap: No se encontraron datos de coordenadas en save_delivery_location_processed');
            error_log('DeliveyMap: $_POST keys disponibles: ' . print_r(array_keys($_POST), true));
        }
    }

    public function add_sync_script() {
        if (is_checkout()) {
            ?>
            <script>
            // Función para sincronizar la dirección del mapa con el campo de facturación
            function syncAddressWithBilling() {
                const addressField = document.getElementById('delivery_full_address');
                const billingField = document.getElementById('billing_address_1');
                
                if (addressField && billingField) {
                    // Observar cambios en el campo de dirección del mapa
                    const observer = new MutationObserver(function(mutations) {
                        mutations.forEach(function(mutation) {
                            if (mutation.type === 'attributes' && mutation.attributeName === 'value') {
                                const newAddress = addressField.value;
                                if (newAddress && newAddress !== billingField.value) {
                                    billingField.value = newAddress;
                                    // Resaltar el campo actualizado
                                    billingField.style.backgroundColor = '#f0f0f0';
                                    billingField.style.borderColor = '#333';
                                    
                                    setTimeout(() => {
                                        billingField.style.backgroundColor = '';
                                        billingField.style.borderColor = '';
                                    }, 2000);
                                }
                            }
                        });
                    });
                    
                    observer.observe(addressField, {
                        attributes: true,
                        attributeFilter: ['value']
                    });
                }
            }
            
            // Ejecutar cuando el DOM esté listo
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', syncAddressWithBilling);
            } else {
                syncAddressWithBilling();
            }
            </script>
            <?php
        }
    }
}

// Inicializar el plugin
new DeliveryMapCheckout();

// El archivo JavaScript se mantiene separado para mejor mantenimiento
