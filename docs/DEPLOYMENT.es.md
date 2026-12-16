# Despliegue

[English](DEPLOYMENT.md) | **Español**

Cómo se despliega la demo pública en un servidor gratuito de Oracle Cloud, y cómo se actualiza. Los mismos pasos sirven en cualquier servidor Ubuntu 24.04 con Docker, ARM o x86, si las imágenes se construyen para su arquitectura.

## Cómo se despliega

GitHub Actions construye dos imágenes de Docker para arm64 y las publica en el GitHub Container Registry. El servidor las descarga y ejecuta tres contenedores con Docker Compose (`deploy/docker-compose.prod.yml`):

| Contenedor | Qué es | Accesible desde |
|------------|--------|-----------------|
| `db` | PostgreSQL 16, con un volumen persistente | Solo el backend |
| `backend` | La aplicación Spring Boot, en modo demostración | Solo el servidor web |
| `web` | Caddy: sirve el frontend compilado, redirige `/api`, `/swagger-ui` y `/v3/api-docs` al backend y obtiene solo el certificado HTTPS | Internet, por los puertos 80 y 443 |

Los datos son desechables: la demo se restablece cada día y se crea de nuevo desde cero. Si se pierde el servidor, se vuelve a desplegar y la demo regresa, sin ninguna copia de seguridad que restaurar.

## Qué necesitas

- Una cuenta de Oracle Cloud con los recursos Always Free y un par de claves SSH.
- Un nombre de host que puedas apuntar al servidor: un dominio propio, o un subdominio gratuito de un servicio como DuckDNS.
- Las imágenes publicadas: fusiona la pull request en `main` y deja que termine el workflow `images`. Después, en GitHub, abre cada paquete (`incident-tracker-backend` e `incident-tracker-web`) y cambia su visibilidad a pública: no contienen secretos, y así el servidor no necesita identificarse para descargarlas.

## 1. Crear el servidor

En la consola de Oracle Cloud, abre *Compute → Instances → Create instance* (los nombres de los menús pueden variar) y elige:

- **Image**: Canonical Ubuntu 24.04, la versión para Arm (aarch64).
- **Shape**: Ampere, `VM.Standard.A1.Flex`, con 1 OCPU y 6 GB de memoria.
- **Networking**: crea una red virtual nueva con una subred pública y asigna una dirección IPv4 pública.
- **SSH keys**: pega tu clave pública.
- **Boot volume**: un tamaño personalizado. 50 GB sobra para este proyecto. Los 200 GB de almacenamiento Always Free se reparten entre todos los volúmenes de la cuenta, y un volumen se puede ampliar después pero nunca reducir.

La asignación Always Free de Ampere A1 es de 2 OCPU y 12 GB de memoria en total, así que cabe una segunda instancia del mismo tamaño. Si crearla falla con "out of host capacity", inténtalo más tarde o en otro dominio de disponibilidad.

Conéctate con el usuario por defecto de la imagen de Ubuntu:

```bash
ssh -i ~/.ssh/<tu-clave> ubuntu@<ip-publica>
```

## 2. Abrir la red

Oracle bloquea todo lo que no se permita. En *Networking → Virtual cloud networks → tu red → Security → Security lists → Default*, añade estas reglas de entrada con origen `0.0.0.0/0`: TCP puerto 80, TCP puerto 443 y UDP puerto 443 (HTTP/3). La regla de SSH ya está: si tu dirección no cambia, puedes limitarla a ella.

## 3. Apuntar un dominio al servidor

Esta guía usa un subdominio gratuito de DuckDNS. Con un dominio propio la idea es la misma: un registro `A` que apunta el nombre a la IP pública de la instancia.

1. Entra en duckdns.org con una cuenta que ya tengas (GitHub, Google...) y crea un subdominio, por ejemplo `incident-tracker-demo`. Tu nombre de host será `incident-tracker-demo.duckdns.org`.
2. En el campo *current ip* de ese subdominio, escribe la IP pública de la instancia y pulsa *update ip*.
3. Mantén en privado el token que te muestra DuckDNS: quien lo tenga puede cambiar adónde apunta tu nombre. Solo lo necesitas de nuevo si cambia la IP.

Comprueba que el nombre resuelve antes del primer arranque, porque Caddy lo necesita para obtener el certificado:

```bash
dig +short <tu-nombre-de-host>
```

La IP pública de una instancia no debería cambiar mientras la instancia exista, así que no hay nada que mantener actualizado. Compruébalo en la consola tras un reinicio, y si algún día creas la instancia de nuevo, actualiza la IP en DuckDNS.

DuckDNS está en la Public Suffix List, así que Let's Encrypt cuenta aparte los certificados de cada subdominio y no compartes el límite semanal con otros usuarios. Es un servicio gratuito mantenido por voluntarios, y la demo depende de él: si está caído cuando hay que renovar el certificado, Caddy sigue intentándolo, y las renovaciones empiezan semanas antes de que caduque.

## 4. Preparar el servidor

En el servidor, descarga y ejecuta el script de preparación. Instala Docker, Compose y Git, descarga el proyecto en `/opt/incident-tracker` y crea `deploy/.env` con secretos aleatorios:

```bash
curl -fsSLO https://raw.githubusercontent.com/joselfv1979/incident-tracker/main/deploy/setup-server.sh
bash setup-server.sh
```

Cierra la sesión y ábrela de nuevo, para que se aplique el grupo `docker`, y escribe tu nombre de host en la configuración:

```bash
nano /opt/incident-tracker/deploy/.env
```

## 5. Primer arranque

```bash
cd /opt/incident-tracker/deploy
./deploy.sh
```

El backend tarda un minuto en arrancar con un solo núcleo. Sigue al servidor web mientras obtiene el certificado con `docker compose -f docker-compose.prod.yml logs -f web`. Cuando esté listo:

1. `https://<tu-nombre-de-host>` muestra la página de acceso, con el aviso de la demo y los tres botones.
2. Entrar con cada rol funciona, y la lista de incidencias tiene datos.
3. `https://<tu-nombre-de-host>/swagger-ui.html` muestra la documentación de la API.
4. El límite de peticiones es por cliente: tras 20 accesos incorrectos desde tu conexión recibes `429`, pero un móvil con datos no se ve afectado.

## 6. Actualizar y volver atrás

Cada fusión en `main` que cambie el backend o el frontend publica imágenes nuevas. Para aplicarlas en el servidor:

```bash
cd /opt/incident-tracker/deploy && ./deploy.sh
```

Cada imagen tiene además una etiqueta con el commit, como `sha-1a2b3c4`, que se ve en la página del paquete en GitHub. Para volver a una versión anterior:

```bash
IMAGE_TAG=sha-1a2b3c4 ./deploy.sh
```

## 7. Operación y límites

Comandos útiles, desde `/opt/incident-tracker/deploy`:

```bash
docker compose -f docker-compose.prod.yml ps                       # estado y salud
docker compose -f docker-compose.prod.yml logs -f backend          # logs
docker compose -f docker-compose.prod.yml restart backend          # reiniciar un servicio
docker stats --no-stream                                           # memoria y CPU
```

- **Las instancias ociosas se pueden recuperar.** Oracle puede parar una instancia Always Free que permanezca ociosa: durante 7 días, la CPU, la red y (en Ampere) la memoria por debajo del 20 %. Una demo con poco tráfico puede cumplirlo. Pasar la cuenta a Pay As You Go lo evita y no cuesta nada mientras te quedes dentro de los límites Always Free. Si lo haces, crea un presupuesto con una alerta en *Billing* para que te avisen de cualquier cargo.
- **Quédate dentro de la asignación gratuita**: 2 OCPU y 12 GB de memoria para Ampere en total, y 200 GB de almacenamiento. Oracle ya ha cambiado estas cifras antes: consulta de vez en cuando la página *Always Free Resources*.
- **Las actualizaciones de seguridad** se instalan solas. No actives UFW: Docker gestiona las reglas del cortafuegos de los contenedores que publica.
- El restablecimiento diario lo hace la propia aplicación, a la hora de `DEMO_RESET_TIME` en `DEMO_ZONE`.

## Solución de problemas

- **La página no carga.** Comprueba, por este orden: que el nombre resuelve a la IP de la instancia, que las tres reglas de entrada existen en la lista de seguridad, y `docker compose -f docker-compose.prod.yml ps`. Si todo eso está bien, puede que el cortafuegos del servidor bloquee los puertos. Las imágenes de Ubuntu de Oracle traen reglas restrictivas, y los puertos que publica Docker suelen saltárselas, pero si necesitas abrir los puertos a mano, estas reglas duran hasta el próximo reinicio:

  ```bash
  sudo iptables -I INPUT 1 -p tcp --dport 80 -j ACCEPT
  sudo iptables -I INPUT 1 -p tcp --dport 443 -j ACCEPT
  ```

- **No hay certificado.** Lee los logs de `web`. Lo habitual es que el nombre aún no resuelva, o que los puertos 80 y 443 no sean accesibles. Let's Encrypt limita cuántos certificados emite por nombre cada semana, así que no borres el volumen `caddy-data`.
- **`denied` o `unauthorized` al descargar las imágenes.** Los paquetes siguen siendo privados: cámbialos a públicos en GitHub.
- **El backend aparece `unhealthy`.** Lee `logs backend`. Las causas más comunes son una variable que falta en `deploy/.env` o una base de datos que todavía no está lista.
