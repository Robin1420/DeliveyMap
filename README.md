# 🗺️ DeliveyMap - Plugin de WooCommerce

## 📖 Descripción
Plugin para WooCommerce que muestra un mapa de OpenStreetMap en el checkout con funcionalidad de ubicación actual y búsqueda de direcciones. **Funciona perfectamente en dispositivos móviles y escritorio.**

## ✨ Características Principales

### 🗺️ **Mapa Interactivo**
- ✅ Integración con OpenStreetMap usando Leaflet
- ✅ Mapa responsivo que se adapta a dispositivos móviles y escritorio
- ✅ Zoom y navegación táctil optimizada para móviles

### 📍 **Funcionalidades de Ubicación**
- ✅ **Botón de ubicación actual**: Obtiene la ubicación GPS del usuario
- ✅ **Buscador de direcciones**: Búsqueda inteligente con Nominatim API (proxy CORS)
- ✅ **Selección manual**: Clic en el mapa para seleccionar ubicación
- ✅ **Geocodificación inversa**: Convierte coordenadas en direcciones legibles

### 🎨 **Interfaz Mejorada**
- ✅ **Iconos FontAwesome**: Botones con iconos visuales atractivos
- ✅ **Diseño responsivo**: Adaptado para móviles, tablets y escritorio
- ✅ **Notificaciones móviles**: Sistema de alertas visuales para dispositivos táctiles
- ✅ **Efectos visuales**: Transiciones suaves y feedback táctil

### 📱 **Optimizaciones para Móviles**
- ✅ **Búsqueda automática**: Búsqueda automática al escribir (después de 3 caracteres)
- ✅ **Controles táctiles**: Zoom y navegación optimizada para pantallas táctiles
- ✅ **Meta tags móviles**: Configuración específica para dispositivos móviles
- ✅ **Tamaños de fuente**: Evita zoom automático en iOS

## 🚀 Instalación

1. **Sube el plugin** a la carpeta `/wp-content/plugins/` de tu WordPress
2. **Activa el plugin** desde el panel de administración
3. **El mapa aparecerá automáticamente** en el checkout de WooCommerce

## 💻 Uso

### **Para Clientes**
1. **📍 Usar ubicación actual**: Toca el botón "Usar mi ubicación actual"
2. **🔍 Buscar dirección**: Escribe en el campo de búsqueda y presiona "Buscar"
3. **🗺️ Seleccionar manualmente**: Toca cualquier punto en el mapa
4. **✅ Confirmar**: Presiona "Confirmar ubicación" para guardar

### **Para Administradores**
- ✅ **Coordenadas del mapa**: Se guardan automáticamente en los metadatos del pedido
  - `_billing_cordenada_latitud`: Latitud seleccionada en el mapa
  - `_billing_cordenada_longitud`: Longitud seleccionada en el mapa
  - `_billing_direccion_mapa`: Dirección completa obtenida del mapa
- ✅ **Integración con WooCommerce**: Los metadatos aparecen en el array del pedido
- ✅ **Sincronización automática**: La dirección del mapa se sincroniza con el campo de facturación

## 🛠️ Tecnologías Utilizadas

- **Backend**: PHP, WordPress, WooCommerce
- **Frontend**: JavaScript ES6+, CSS3, HTML5
- **Mapas**: OpenStreetMap, Leaflet.js
- **Geocodificación**: Nominatim API (proxy CORS)
- **Iconos**: FontAwesome 6.4.0
- **Responsive**: CSS Media Queries

## 🔧 Compatibilidad

- ✅ **WordPress 5.0+**
- ✅ **WooCommerce 4.0+**
- ✅ **Navegadores modernos** (Chrome, Firefox, Safari, Edge)
- ✅ **Dispositivos móviles** (iOS, Android)
- ✅ **Tablets y escritorio**

## ⚡ Características Técnicas

### **API de Geocodificación**
- **Nominatim**: API oficial de OpenStreetMap
- **Proxy CORS**: Implementado en WordPress para evitar problemas de CORS
- **Límites**: 5 resultados por búsqueda
- **Idioma**: Español (es)
- **Región**: Perú (código de país: pe)

### **Optimizaciones de Rendimiento**
- **Lazy loading**: Scripts cargados solo en checkout
- **CDN**: FontAwesome y Leaflet desde CDNs confiables
- **Caché**: Versiones específicas de librerías para estabilidad

### **Seguridad**
- **Nonces**: Verificación de seguridad en AJAX
- **Sanitización**: Limpieza de datos de entrada
- **Escape**: Salida segura de datos

### **Metadatos del Pedido**
- **Coordenadas**: Se guardan automáticamente al completar el checkout
- **Formato**: Coordenadas decimales con precisión de 6 decimales
- **Claves**: `_billing_cordenada_latitud`, `_billing_cordenada_longitud`
- **Dirección**: `_billing_direccion_mapa` con la dirección completa del mapa

## 🎨 Personalización

### **Colores y Estilos**
Los estilos se pueden personalizar editando el CSS inline en la función `add_map_section()`.

### **Coordenadas por Defecto**
Cambia las coordenadas por defecto en la función `enqueue_scripts()`:
```php
'default_lat' => -12.0464, // Latitud de Lima, Perú
'default_lng' => -77.0428  // Longitud de Lima, Perú
```

### **Región de Búsqueda**
Modifica la ventana de búsqueda en `nominatim_search_proxy()`:
```php
'viewbox=-81.5,-18.5,-68.5,-0.5' // Coordenadas de Perú
```

## 🧪 Solución de Problemas

### **Búsqueda no funciona**
- ✅ **Verificar que el plugin esté activo**
- ✅ **Revisar consola del navegador** para errores
- ✅ **Confirmar que los endpoints AJAX funcionen**

### **Verificar metadatos del pedido**
- ✅ **Revisar logs de WordPress** para confirmar que se guarden las coordenadas
- ✅ **Verificar en el array del pedido** que aparezcan las claves `_billing_cordenada_latitud` y `_billing_cordenada_longitud`
- ✅ **Confirmar que los campos ocultos** se envíen en el checkout

### **Problemas en móviles**
- ✅ **Verificar permisos de ubicación**
- ✅ **Comprobar conexión a internet**
- ✅ **Revisar logs de consola**

## 📋 Changelog

### **Versión 1.0.3** 🆕
- ✅ **Problema de CORS resuelto** completamente
- ✅ **Proxy de Nominatim implementado** en WordPress
- ✅ **Búsqueda de direcciones funcional** en todos los dispositivos
- ✅ **Manejo de errores mejorado** con try-catch
- ✅ **Metadatos del pedido implementados** con coordenadas y dirección del mapa

### **Versión 1.0.0**
- ✅ Funcionalidad básica del mapa
- ✅ Búsqueda de direcciones
- ✅ Ubicación GPS
- ✅ Integración con WooCommerce
- ✅ Iconos FontAwesome
- ✅ Diseño responsivo para móviles

## 📞 Soporte

Para soporte técnico o reportar problemas, contacta al desarrollador.

## 📊 **Ejemplo de Metadatos del Pedido**

Cuando se completa un pedido, el plugin agrega automáticamente estos metadatos:

```json
"meta_data": [
    {
        "key": "_billing_cordenada_latitud",
        "value": "-12.046400"
    },
    {
        "key": "_billing_cordenada_longitud", 
        "value": "-77.042800"
    },
    {
        "key": "_billing_direccion_mapa",
        "value": "Av. Indacochea 1274, Huacho, Lima, Perú"
    }
]
```

**Nota**: Las coordenadas se guardan con precisión de 6 decimales y se pueden usar para:
- 🚚 **Cálculo de costos de envío** basado en distancia
- 📍 **Tracking de entregas** con ubicación exacta
- 🗺️ **Análisis de zonas** de entrega más populares

## 📄 Licencia

Este plugin es propiedad de **Robizon Sanchez**. Todos los derechos reservados.

---

**Estado**: 🟢 **FUNCIONANDO PERFECTAMENTE**  
**Última actualización**: 2024-12-19  
**Versión**: 1.0.3
