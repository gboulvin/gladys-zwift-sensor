# Zwift Sensor

Actividad de Zwift: en línea, potencia, pulso, velocidad, altitud y progreso.

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **Zwift Sensor** y pulsa **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Zwift no tiene API pública. Como la integración de Home Assistant [zwift_hass](https://github.com/snicker/zwift_hass), esta integración inicia sesión con una cuenta de Zwift y lee el estado en vivo de un ciclista a través de la nube de Zwift (requiere internet, sin canal local). Se recomienda una cuenta de Zwift dedicada.

Rellena la pestaña **Configuración**:

- **Correo de Zwift** y **Contraseña de Zwift**: la cuenta de Zwift (Gladys guarda la contraseña como secreto).
- **Id de jugador**: el id del ciclista a seguir, el número de la URL del perfil de Zwift.
- **Intervalo de actualización**: cada cuánto se lee Zwift (mínimo 60 segundos).

Usa **Probar la conexión con Zwift** para comprobar los ajustes, luego abre la pestaña **Descubrimiento** y añade al ciclista.

## Uso

El dispositivo del ciclista ofrece: en línea, potencia (W), pulso, cadencia, velocidad (km/h), altitud (m), distancia (km) y nivel de Zwift. Si el ciclista no está en el juego, «en línea» y los valores en vivo valen 0.

## Escenas y paneles

- **Disparadores**: _El ciclista está en Zwift_, _El ciclista salió de Zwift_ (variable `distance`) y _El ciclista sube de nivel_ (variable `level`). Cada uno se dispara una vez por cambio, nunca en la primera lectura tras el arranque.
- **Acción**: _Leer al ciclista ahora_ lee Zwift al instante y devuelve `online`, `power`, `heart_rate` y `speed` a las acciones siguientes.
- **Widget**: _Ciclista Zwift_ muestra potencia, pulso y velocidad en vivo, el estado en línea, el nivel, la distancia y un botón para actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abre una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-zwift-sensor/issues).
