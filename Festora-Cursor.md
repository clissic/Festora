# Festora · Instrucciones maestras para Cursor

Versión 1 · Plataforma de invitaciones digitales · Github: clissic/florynacho

## 1\. Encargo y forma de trabajo

Transformá la base actual en una plataforma para múltiples organizadores y eventos. Empezá por bodas y cumpleaños. Dejá extensible el esquema para aniversarios y eventos empresariales futuros. Usá español rioplatense, textos breves y diseño pensado primero para celular.

Inspeccioná la rama de trabajo, las instrucciones locales, los componentes, las rutas, los modelos y los recursos gráficos antes de editar. El README describe una invitación individual con Node, Express, MongoDB, panel, borrador, publicación, archivos y enlaces personales. Comprobá qué existe realmente. Reutilizá las piezas útiles. Trabajá en una rama independiente con datos ficticios y almacenamiento separado. Preservá el evento original, sus enlaces, archivos y respuestas. Evitá trasladar datos personales, valores predeterminados de acceso o textos de esa boda a nuevos eventos.

Las reglas comerciales y de edición son decisiones del producto. Los nombres de diseños, fuentes, colores concretos, orden interno y soluciones técnicas son propuestas iniciales ajustables por el equipo de Festora.

## 2\. Reglas comerciales y acceso

* Un pago inicial de USD 25 por evento incluye todas las funcionalidades, el álbum colaborativo y la totalidad de diseños. Sin abono ni costo por invitado. Ofrecé “Pedir un diseño a medida” mediante contacto para presupuestar trabajo especial fuera del catálogo.
* La página comercial explica el precio y la vigencia. Permite filtrar por tipo, ver ejemplos con datos ficticios, alternar paletas y elegir “Crear mi invitación”. Propuesta de registro progresivo: permitir probar sin cuenta y pedir identificación para conservar el proyecto entre dispositivos.
* Antes de pagar, habilitá el diseño completo y la vista previa privada, incluida la apertura, música, animaciones, formularios y simulación de invitado. Las respuestas de prueba no se guardan como confirmaciones reales. Mostrá “Solo vos podés ver este borrador” y “Pagar USD 25 para publicar”.
* Antes del pago, impedí en el servidor publicar, enviar, emitir enlaces o QR utilizables, acceder públicamente a archivos privados, confirmar asistencia real o cargar fotos como invitado. Copiar la dirección de la vista previa no concede acceso. El catálogo público usa ejemplos independientes.
* Cobro con tarjeta a través de un proveedor conectado a la cuenta comercial configurada por el administrador de Festora. Usá el formulario seguro del proveedor. Nunca guardes datos completos de tarjeta. La cuenta para recibir regalos del organizador es independiente.
* Calculá el importe en servidor y asociá la orden al evento. Verificá la confirmación autenticada del proveedor, el destinatario, el estado, la moneda y el importe. Procesá avisos duplicados una sola vez. Una redirección del navegador no acredita el pago. Si queda pendiente o falla, conservá el borrador y permití retomar la operación.
* Al acreditarse el pago, habilitá “Publicar y compartir”. Se propone una publicación explícita a cargo del organizador. No enviar automáticamente. Permitir cambios ilimitados sin recargo, con borrador y actualización voluntaria de la versión pública. Mantener enlaces, QR, fotos y respuestas.
* URL elegida por el cliente. Por ejemplo, /flor-y-nacho. Comprobá disponibilidad al escribir y al reservar. Normalizá mayúsculas, espacios y tildes, excluí rutas del sistema y evitá colisiones mediante un índice único. Propuesta: reserva temporal durante el pago y permanente al acreditarse. Los nombres de eventos anteriores, incluso vencidos, nunca quedan disponibles para otro evento. Si cambia la URL, conservá la anterior como alias del mismo evento, sujeto a las mismas restricciones.
* Vigencia hasta finalizar el día 90 posterior a la fecha del evento en su zona horaria. El día siguiente es el día 1. Mostrá la fecha exacta antes del pago y en el panel. Al reprogramar, recalculá desde la nueva fecha publicada. Al vencer, cerrá acceso público, confirmaciones, pases y álbum compartido, incluidos enlaces antiguos. No borrar automáticamente archivos ni respuestas hasta definir la política de conservación.

## 3\. Editor y contenido

En escritorio, panel de edición a la izquierda y vista previa interactiva a la derecha con modos celular y escritorio. En celular, alterná “Editar” y “Vista previa” conservando la sección activa. Usá el mismo componente de presentación en catálogo, editor y publicación. Guardá automáticamente el borrador con indicador de estado y recuperación de errores.

El cliente elige la categoría, el estilo, la paleta y si en la portada aparecen nombres o iniciales. Edita textos, títulos, datos, etiquetas de botones y contenido multimedia interior. No puede arrastrar secciones, elegir fuentes, mover adornos, cambiar tamaños ni personalizar animaciones. La portada contiene solo nombres o iniciales, decoración propia del estilo y botón de ingreso. Sin fotos, edad, fecha ni información adicional. La música comienza tras la interacción si está habilitada.

Cada sección opcional tiene una casilla. Al marcarla, desplegá sus campos y desplazá la vista previa a esa sección. Al desmarcarla, ocultala y conservá sus datos privados. Omití también el contenido desactivado de la respuesta pública de la API. Validá solo campos activos al publicar. Cambiar plantilla o paleta conserva el contenido.

### Formularios según el evento

* Boda. Pedí ambos nombres e iniciales editables, fecha principal y zona horaria. Permití configurar por separado civil, ceremonia religiosa y fiesta, cada una con nombre del lugar, fecha, hora, dirección, enlace al mapa e indicaciones. Incluí historia de la pareja.
* Cumpleaños. Elegí infantil, 15, 18, adulto o edad especial. Pedí nombre, iniciales, edad, visibilidad de la edad, fecha, horario, lugar, temática y presentación. Para infantiles ofrecé contacto del adulto responsable y confirmación de adultos y niños. Para 15 y 18 sugerí la edad correspondiente. Si se oculta la edad, omitila también de títulos automáticos y metadatos públicos.
* Comunes. Configurá bienvenida, música, calendario, cuenta regresiva, fotos, video, cronograma, vestimenta, transporte, alojamiento, regalos, sugerencias musicales, mensajes, asistencia, álbum y despedida. En regalos permití texto, varias cuentas con banco, titular, tipo, moneda, número y botón para copiar, además de enlaces a listas externas.

### Orden fijo propuesto

Portada → bienvenida y música → fecha, cuenta regresiva y calendario → historia → lugares y mapas → cronograma → vestimenta → galería y video → transporte y alojamiento → regalos → asistencia y alimentación → canciones y mensajes → álbum colaborativo → despedida.

El motor filtra por tipo y visibilidad, conserva el orden y calcula las secciones vecinas antes de colocar adornos. Si la fecha ya pasó, retirá la cuenta regresiva sin mostrar valores negativos. Mantené el álbum accesible durante la vigencia.

## 4\. Composición automática

Definí cada plantilla con identificador estable, categoría, versión, fuentes fijas, biblioteca de SVG, reglas de portada, tratamiento de números, marcos, separadores, iconos, animación y variantes por contenido. Separá estos datos de la información del evento y de la paleta. Guardá la versión usada al publicar.

* Un nombre largo pasa a dos o más líneas antes de reducir el tamaño. Reservá espacio para el botón. Las iniciales usan una composición propia del estilo. Verificá tildes, nombres compuestos y legibilidad a 320 px.
* El número de cumpleaños aparece tras abrir la portada. Componé de una a tres cifras con el estilo seleccionado. Si se oculta, reemplazá la zona numérica por el motivo principal y recentrá el nombre. En bodas, trasladá el tratamiento numérico a la fecha o al contador.
* Un lugar ocupa el centro. Dos usan una pareja de bloques y tres forman una secuencia cronológica. En pantallas angostas apilalos. Una foto interior usa marco individual, dos forman díptico y tres o más permiten galería táctil. Sin imágenes, eliminá marco y espacio.
* Dibujá un único separador entre secciones visibles. Si se ocultan regalos, trasladá el adorno de transición a la próxima sección activa. Si solo queda una sección, usá un remate de cierre. Evitá adornos sobre texto o acciones.
* Ejemplo Toscana. Con iniciales, cerrá las ramas en óvalo. Con nombres largos, abrí el óvalo en dos esquinas. Si hay dos sedes, usá una rama entre ambas. Con una sola, ubicá las hojas debajo del mapa. Al quitar el mapa, trasladalas al pie del lugar.
* Animaciones breves y sutiles, sin obstaculizar la lectura. Respetá la preferencia de movimiento reducido. Los adornos no capturan toques. Usá recursos propios o licenciados, tipografías con caracteres en español y alternativas locales.

## 5\. Catálogo inicial de 30 plantillas

Cada fila define una dirección de arte distinta. La primera fuente corresponde a títulos y la segunda a lectura. La paleta se elige por separado. Los números siempre van en el interior.

|N.º y estilo|Portada|Composición interior y números|Fuentes fijas|Movimiento|
|-|-|-|-|-|
|01 Toscana|Óvalo de olivo|Ramas en esquinas, fecha serif espaciada|Cormorant Garamond / Lato|Hojas que se inclinan|
|02 Imperial|Escudo con filigranas|Cartelas simétricas y cifras grabadas|Cinzel / Source Sans 3|Brillo sobre el borde|
|03 Mediterránea|Arco con azulejos|Mosaico en zócalos y día en baldosa|Marcellus / Nunito Sans|Aparecen teselas|
|04 Editorial|Título asimétrico con filete|Columnas alternas, día de gran tamaño|Bodoni Moda / Inter|Filete que se extiende|
|05 Bohemia|Arcos y espigas|Marcos ovales y cifras de trazo fino|Prata / Manrope|Espigas que oscilan|
|06 Vintage|Sobre impreso con sello|Postales, matasellos y fecha mecanografiada|Libre Baskerville / IBM Plex Mono|Sello que se revela|
|07 Éter|Dos líneas y amplio espacio|Bloques abiertos, cifras ligeras alineadas|Italiana / Work Sans|Fundido de líneas|
|08 Amore|Trazo continuo de corazón|Ilustraciones a mano y fecha manuscrita|Allura / Lora|Trazo progresivo|
|09 Riviera|Ondas y conchas|Franjas curvas y fecha sobre abanico|DM Serif Display / DM Sans|Onda breve|
|10 Jardín|Flores en diagonal|Pétalos alternos y números entre tallos|Playfair Display / Karla|Apertura de pétalos|
|11 Safari|Dosel de hojas y animales|Huellas entre escenas, edad moteada|Baloo 2 / Nunito|Asoma una hoja|
|12 Órbita|Planetas en elipse|Trayectoria vertical y edad con anillos|Fredoka / Rubik|Desplazamiento orbital corto|
|13 Circo|Carpa y banderines|Entradas perforadas y edad de marquesina|Rye / Nunito Sans|Luces por turnos|
|14 Arcoíris|Bandas curvas sobre nubes|Islas de contenido y cifra acolchada|Chewy / Quicksand|Nubes flotantes|
|15 Océano|Ventana de submarino|Burbujas, corales y edad de espuma|Bubblegum Sans / Nunito|Burbujas ascendentes|
|16 Constelación|Media luna con estrellas|Línea estelar y 15 de puntos unidos|Cinzel Decorative / Raleway|Destellos aislados|
|17 Ballet|Lazos cruzados|Cintas sinuosas y 15 caligráfico|Great Vibes / Lora|Lazo que se dibuja|
|18 Cristal|Prisma facetado|Paneles diagonales y 15 tallado|Bodoni Moda / Montserrat|Reflejo suave|
|19 Mariposas|Alas enmarcando el nombre|Vuelo diagonal y 15 con alas|Parisienne / Mulish|Aleteo breve|
|20 Aurora|Velos translúcidos|Fondos en capas y 15 degradado|Italiana / Outfit|Cambio de luminosidad|
|21 Neón|Cartel tubular|Contornos luminosos y 18 de tubo|Space Grotesk / Inter|Encendido gradual|
|22 Backstage|Pase de concierto|Programa por horarios y 18 de esténcil|Barlow Condensed / Barlow|Entrada del pase|
|23 Club|Surcos concéntricos|Discos alternados y 18 radial|Archivo Black / DM Sans|Giro corto|
|24 Urbano|Papel rasgado|Collage escalonado y 18 recortado|Anton / Work Sans|Capas que aparecen|
|25 Golden|Abanico art déco|Escalones geométricos y edad metalizada|Poiret One / Manrope|Luz sobre aristas|
|26 Brindis|Copas de línea fina|Composición de menú y edad en medallón|Bodoni Moda / Lato|Choque leve de copas|
|27 Retro|Ondas setenteras|Franjas sinuosas y edad con sombra desplazada|Shrikhand / Rubik|Deslizamiento corto|
|28 Tropical|Palmas enfrentadas|Hojas laterales y edad con trama vegetal|Bree Serif / Nunito Sans|Balanceo leve|
|29 Disco|Esfera espejada|Pista cuadriculada y edad de mosaico|Monoton / Montserrat|Reflejo puntual|
|30 Instantes|Marco de diapositiva vacío con nombre|Tira fotográfica interior y edad de película|Oswald / Source Sans 3|Revelado gradual|

Distribución del catálogo. Del 01 al 10 son bodas, del 11 al 15 infantiles, del 16 al 20 fiestas de 15, del 21 al 24 fiestas de 18 y del 25 al 30 adultos y edades especiales. La decoración de la portada del diseño 30 es un marco gráfico sin fotografía. Generá miniaturas con el mismo diseño real y datos de muestra.

## 6\. Doce paletas independientes

Cada fila contiene fondo, tinta, acento y ornamento. Derivá el color de texto de los botones según contraste. Los adornos claros solo cumplen función decorativa. Permití las 360 combinaciones y conservá el estilo de números y tipografía. En estilos luminosos usá superficies locales oscuras derivadas de la paleta si hace falta.

|Paleta|Fondo|Tinta|Acento|Ornamento|
|-|-|-|-|-|
|Oliva|#FAF8EE|#253426|#536641|#A5B38C|
|Terracota|#FFF5EA|#492A23|#A44730|#E4AA84|
|Champagne|#FFFBF2|#392F21|#806025|#DAC18D|
|Borgoña|#FCF1F3|#381825|#812A45|#DFA7B6|
|Océano|#F1FAFF|#102B46|#155A83|#83C4D8|
|Lavanda|#F9F6FF|#312347|#694593|#C7B2DE|
|Sakura|#FFF4F7|#4C2031|#AC375A|#F0ADC3|
|Esmeralda|#0D342E|#F9F6E9|#E4C785|#67AE97|
|Midnight|#141520|#F7F7FC|#C8CBE0|#767D9D|
|Sunset|#FFF4DF|#472123|#AA392E|#F9A34B|
|Chocolate|#FAF1E8|#321F18|#78442A|#C69F82|
|Pastel|#FFFCF5|#34304E|#66528F|#A9DAD9|

## 7\. Gestión incluida

* Invitación abierta con enlace general y formulario de inscripción. Invitación personalizada con enlace individual aleatorio, saludo, cupos configurables, acompañantes y edición de respuesta. Permitir revocar un enlace sin borrar la respuesta. La URL general en modo personalizado no permite eludir los cupos ni consultar la lista.
* El organizador puede importar Excel y CSV con revisión de duplicados, editar el padrón y exportar respuestas, acompañantes, restricciones por persona, canciones y mensajes. Mostrar confirmados, pendientes y rechazos por grupo y por persona. En modo abierto evitá calcular pendientes sin padrón.
* Incluir distribución de mesas, plano editable y acreditación con pase QR individual después de confirmar. Separá los permisos de personal de puerta. Señalá el segundo escaneo y evitá contar doble. Diferenciá el QR del pase, el del evento abierto y el del álbum.
* Álbum colaborativo incluido en los USD 25. Permitir compartir QR descargable para mesas y subir fotos y videos desde el celular sin crear cuenta. Acceso mediante enlace específico revocable. Propuesta inicial de privacidad: solo el organizador ve el material recibido hasta que lo habilite para invitados. Permitir moderar, eliminar y descargar en lote. Mostrar progreso, errores y reintentos. Validá formato y tamaño en servidor. Almacená los originales en almacenamiento persistente privado y generá miniaturas. No anunciar capacidad ilimitada.
* Administrador de Festora. Gestionar clientes, eventos, pagos, precio futuro, catálogo, solicitudes especiales y configuración de la cuenta de cobro. Los cambios de precio conservan compras anteriores. El organizador solo gestiona sus propios eventos.

## 8\. Implementación por etapas

1. **Inventario y aislamiento.** Identificá dónde está fijada la boda original, sus dos cupos máximos y los interruptores globales. Definí las entidades de usuario, evento, borrador, versión publicada, reserva de URL, orden, grupo, asistente, mesa, pase y archivo. Asociá cada recurso al evento y verificá permisos en cada operación. Conservá la versión previa de la boda por una ruta compatible.
2. **Primer recorrido completo.** Implementá editor, portada, formularios diferenciados, vista privada y renderizado compartido con Toscana, Órbita y Neón. Incluí las doce paletas. Este hito permite revisar tres composiciones antes de extender el catálogo.
3. **Catálogo completo.** Desarrollá las 27 plantillas restantes con motivos y composiciones propias. Incorporá filtros, demostraciones y contacto a medida. Cada plantilla debe funcionar aun sin imágenes del cliente.
4. **Cobro y publicación.** Implementá la reserva de URL, integración de pagos en entorno de prueba, verificación en servidor, publicación, actualizaciones y vencimiento. Separá las credenciales de producción. Si falta proveedor, implementá la interfaz y mantené deshabilitados los cobros reales.
5. **Operación del evento.** Conectá los dos modos de acceso, respuestas, importación, exportación, mesas, planos, pases, álbum y administración general. Adaptá las funciones existentes al evento de cada cliente.
6. **Entrega.** Informá los archivos modificados, decisiones pendientes, configuración necesaria, migraciones reversibles y alcance real de cada etapa. Conservá la separación entre desarrollo y producción.

## 9\. Criterios de aceptación

* Una pareja diseña gratis toda la invitación. Otra persona que recibe la dirección copiada del editor no puede verla. Un pago pendiente tampoco habilita el envío.
* Una vez acreditados USD 25 y publicada la invitación, se puede compartir. Una corrección de dirección actualiza los enlaces ya enviados sin volver a cobrar ni perder confirmaciones.
* Si dos clientes eligen la misma URL, solo uno la obtiene. Una URL histórica sigue ocupada después del vencimiento. Un enlace viejo nunca identifica a un nuevo cliente.
* Cambiar de Toscana a Imperial y de Oliva a Midnight conserva todo el contenido. Ocultar regalos elimina del sitio público tanto la sección como sus datos bancarios y no deja separadores dobles.
* La portada de cumpleaños muestra solo nombre o iniciales, ornamentos y botón. Al abrir, la edad 5, 15 o 100 se adapta al espacio. Al ocultarla desaparece sin dejar huecos.
* Un evento activo permite descargar el QR del álbum y recibir material sin pago adicional. El día 90 posterior al evento sigue activo. Al comenzar el día 91 se cierran los accesos públicos.
* El organizador de un evento no puede ver las fotos, pagos, listas ni respuestas de otro.

## 10\. Decisiones operativas pendientes

Antes de habilitar cobros reales, elegir proveedor y configurar la cuenta receptora. Antes de ofrecer el álbum públicamente, definir capacidad incluida, tamaños de archivo y conservación privada tras el vencimiento. Mantener estos parámetros configurables. La vigencia pública de 90 días no determina por sí sola la fecha de eliminación de los archivos.

