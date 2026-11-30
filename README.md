# Tienda Online – Arquitectura de Microservicios

Sistema de comercio electrónico desarrollado mediante una arquitectura de microservicios. El proyecto permite administrar usuarios, productos, inventario, carritos, pedidos, pagos, envíos y reseñas desde una interfaz web desarrollada con Angular.

La infraestructura se ejecuta mediante Docker Compose, utilizando contenedores independientes para cada servicio y bases de datos.

## 1. Tecnologías utilizadas

| Tecnología | Uso |
|---|---|
| Angular | Interfaz web de la tienda y administración |
| PHP / Laravel | API de usuarios y API de productos |
| Python / FastAPI | API de envíos y API de reseñas |
| Go / Gin | API de inventario |
| Node.js / Express | API del carrito |
| PHP | API de pedidos |
| Java / Spring Boot | API de pagos |
| PostgreSQL | Persistencia de usuarios, productos, inventario, pedidos, pagos, envíos y otros datos relacionales |
| MongoDB | Base de datos de reseñas |
| Docker | Ejecución de los servicios en contenedores |
| Docker Compose | Orquestación de contenedores y configuración de la red |

## 2. Arquitectura general

El sistema utiliza una arquitectura distribuida. Cada microservicio tiene una responsabilidad específica y se ejecuta en su propio contenedor.

```text
                       USUARIO
                          |
                          v
                +-------------------+
                |   Angular        |
                |  Frontend        |
                |   Puerto 4200    |
                +-------------------+
                          |
                          v
                +-------------------+
                |    APIs REST      |
                +-------------------+
                          |
       +------------------+-------------------+
       |          |          |         |       |
       v          v          v         v       v
   Usuarios   Productos  Carrito  Inventario Pedidos
    :8001       :8002     :8005     :8004     :8006
       |          |          |         |       |
       +----------+----------+---------+-------+
                          |
                          v
                  Comunicación entre
                   microservicios
                          |
             +------------+------------+
             |                         |
             v                         v
          Pagos                     Envíos
          :8007                      :8003
             |                         |
             +------------+------------+
                          |
                          v
                       Reseñas
                        :8008
```

Las APIs se comunican mediante solicitudes HTTP y endpoints REST. La comunicación interna utiliza los nombres de los servicios definidos en Docker Compose.

## 3. Microservicios y puertos

| Microservicio | Tecnología | Puerto |
|---|---|---:|
| api-usuarios | Laravel / PHP | 8001 |
| api-productos | Laravel / PHP | 8002 |
| api-envios | Python / FastAPI | 8003 |
| api-inventario | Go / Gin | 8004 |
| api-carrito | Node.js / Express | 8005 |
| api-pedidos | PHP | 8006 |
| api-pagos | Java / Spring Boot | 8007 |
| api-resenas | Python / FastAPI | 8008 |
| frontend-tienda | Angular | 4200 |
| postgres | PostgreSQL | 5433 (host) |
| mongodb | MongoDB | 27017 (host) |

Los puertos de las APIs corresponden a los puertos publicados para acceder desde el equipo anfitrión. La comunicación entre contenedores utiliza los puertos internos de cada servicio.

## 4. Bases de datos

El proyecto utiliza PostgreSQL y MongoDB.

### PostgreSQL

Se utilizan bases de datos independientes para separar la información de los distintos dominios:

| Base de datos | Responsabilidad |
|---|---|
| usuarios_db | Usuarios y autenticación |
| productos_db | Productos y catálogo |
| inventario_db | Existencias y reservas |
| carrito_db | Información del carrito |
| pedidos_db | Pedidos y detalles |
| pagos_db | Registro de pagos |
| envios_db | Información y seguimiento de envíos |

### MongoDB

Se utiliza para almacenar las reseñas de los productos en la base de datos correspondiente al servicio de reseñas.

Los datos se conservan mediante volúmenes de Docker, por lo que reiniciar los contenedores no implica eliminar la información persistente.

## 5. Comunicación entre contenedores

### 5.1 Red de Docker

Los contenedores se conectan mediante una red Docker definida en `docker-compose.yml`:

- Nombre lógico: `red-tienda`.
- Docker Compose administra la creación de la red y asigna su configuración de red automáticamente.
- No se establece una subred fija en el archivo `docker-compose.yml` principal.

Esta red permite que los servicios se comuniquen entre sí utilizando el nombre del servicio como nombre de host.

Por ejemplo, desde `api-pagos` se puede acceder a la API de pedidos mediante:

```text
http://api-pedidos:8006
```

Desde `api-envios` también se utiliza el nombre del contenedor de pedidos:

```text
http://api-pedidos:8006
```

No es necesario utilizar `localhost` para comunicarse entre contenedores. Dentro de un contenedor, `localhost` hace referencia al propio contenedor.

### 5.2 Comunicación HTTP

Los microservicios exponen endpoints REST para consultar información y ejecutar operaciones.

Ejemplos de comunicación:

- La API del carrito consulta productos y trabaja con la información de los usuarios.
- La API de pedidos consulta los datos necesarios para registrar una compra y solicita operaciones al servicio de inventario.
- La API de pagos notifica a pedidos cuando un pago se aprueba.
- La API de envíos consulta pedidos y notifica a pedidos cuando un envío cambia a determinados estados.
- La API de reseñas administra las reseñas relacionadas con los productos.

### 5.3 Autenticación entre servicios

Para proteger determinadas operaciones internas se utiliza la variable de entorno:

```env
INTERNAL_SERVICE_KEY=clave_compartida
```

Esta clave se configura de manera compartida entre los servicios que necesitan realizar operaciones internas autorizadas.

Por ejemplo, cuando se aprueba un pago, `api-pagos` notifica a `api-pedidos` utilizando el encabezado:

```http
X-Internal-Service-Key: valor_configurado
```

La API de pedidos valida la clave antes de permitir la actualización interna del estado del pedido.

La clave debe mantenerse privada y no debe publicarse en GitHub.

## 6. Proceso de instalación

### 6.1 Requisitos previos

Antes de ejecutar el proyecto se necesita:

- Git.
- Docker Engine o Docker Desktop.
- Docker Compose.
- Una terminal compatible con Docker.
- Conexión a Internet para descargar las imágenes base y dependencias durante la construcción inicial.

Se recomienda utilizar WSL 2 con Docker Desktop en Windows o Docker Engine directamente en Linux.

Verificar las instalaciones:

```bash
git --version
docker --version
docker compose version
```

### 6.2 Descargar el repositorio

Clonar el repositorio:

```bash
git clone https://github.com/22030338-boop/tienda-microservicios.git
```

Ingresar al proyecto:

```bash
cd tienda-microservicios
```

Si ya se tiene el repositorio clonado:

```bash
git pull origin main
```

### 6.3 Configurar las variables de entorno

Crear el archivo de configuración local a partir de la plantilla:

```bash
cp .env.example .env
```

Editar `.env` y reemplazar los valores de ejemplo por credenciales y claves seguras. Las variables `USUARIOS_APP_KEY` y `PRODUCTOS_APP_KEY` deben ser claves Laravel válidas con formato `base64:`. También se deben configurar `JWT_SECRET` e `INTERNAL_SERVICE_KEY` con valores aleatorios seguros.

Revisar el archivo `docker-compose.yml` y los archivos de configuración de cada servicio.

Configurar las variables necesarias para:

- Conexiones a PostgreSQL.
- Conexiones a MongoDB.
- Autenticación y JWT.
- Comunicación interna entre servicios.
- URLs internas de las APIs.

Como mínimo, las claves compartidas deben tener valores coherentes entre los servicios que las utilizan:

```env
JWT_SECRET=una_clave_segura
INTERNAL_SERVICE_KEY=una_clave_interna_segura
```

Los valores anteriores son ejemplos. Se deben utilizar secretos propios del entorno y nunca publicar credenciales reales.

### 6.4 Construir y ejecutar los contenedores

Desde la raíz del proyecto:

```bash
docker compose build
```

Una vez finalizada la construcción:

```bash
docker compose up -d
```

También se puede construir y levantar todo en un solo comando:

```bash
docker compose up -d --build
```

### 6.5 Verificar los contenedores

Consultar el estado:

```bash
docker compose ps
```

Consultar los registros de todos los servicios:

```bash
docker compose logs -f
```

Consultar los registros de un servicio específico:

```bash
docker compose logs -f api-pedidos
```

Para salir de la visualización de logs:

```text
Ctrl + C
```

Esto no detiene los contenedores.

## 7. Acceso al sistema

Una vez que los contenedores estén ejecutándose, acceder desde el navegador:

| Recurso | Dirección |
|---|---|
| Tienda web | http://localhost:4200 |
| API de usuarios | http://localhost:8001 |
| API de productos | http://localhost:8002 |
| API de envíos | http://localhost:8003 |
| API de inventario | http://localhost:8004 |
| API del carrito | http://localhost:8005 |
| API de pedidos | http://localhost:8006 |
| API de pagos | http://localhost:8007 |
| API de reseñas | http://localhost:8008 |

Los servicios FastAPI pueden proporcionar documentación interactiva en `/docs`, si sus rutas de documentación están habilitadas.

## 8. Flujo general de compra

El proceso de compra involucra diferentes microservicios:

1. El usuario inicia sesión desde Angular.
2. El usuario consulta el catálogo de productos.
3. Agrega productos al carrito.
4. La API de pedidos registra la compra.
5. La API de inventario reserva las existencias correspondientes.
6. La API de pagos procesa el pago.
7. Cuando el pago se aprueba, la API de pedidos actualiza el estado del pedido.
8. Se registra el envío correspondiente.
9. Cuando el envío pasa a tránsito, se confirma la reserva del inventario y el pedido cambia a enviado.
10. El envío puede actualizarse hasta alcanzar el estado entregado.

### Estados de las reservas de inventario

| Estado | Descripción |
|---|---|
| pendiente | Existencias reservadas para un pedido |
| confirmada | Reserva confirmada al pasar el pedido a envío |
| liberada | Reserva cancelada y existencias devueltas |

La liberación de una reserva pendiente devuelve las existencias una sola vez. La confirmación no vuelve a descontar el inventario.

### Estados de los envíos

```text
pendiente
    |
    v
preparando
    |
    v
en_transito
    |
    v
entregado
```

Un envío pendiente o en preparación también puede cancelarse según las reglas de transición del servicio.

## 9. Comandos útiles de Docker Compose

| Comando | Descripción |
|---|---|
| `docker compose ps` | Consultar contenedores |
| `docker compose up -d` | Iniciar los servicios |
| `docker compose up -d --build` | Construir e iniciar |
| `docker compose down` | Detener y eliminar contenedores y red del proyecto |
| `docker compose restart` | Reiniciar servicios |
| `docker compose logs -f` | Consultar registros |
| `docker compose logs -f api-pedidos` | Consultar registros de pedidos |
| `docker compose exec postgres sh` | Abrir una terminal en PostgreSQL |
| `docker compose config` | Validar la configuración de Compose |

**Importante:** no utilizar `docker compose down -v` si se desea conservar la información de las bases de datos, porque elimina los volúmenes asociados.

## 10. Estructura del proyecto

```text
tienda-microservicios/
│
├── api-usuarios/
├── api-productos/
├── api-envios/
├── api-inventario/
├── api-carrito/
├── api-pedidos/
├── api-pagos/
├── api-resenas/
│
├── frontend-tienda/
│
├── docker-compose.yml
└── README.md
```

Cada carpeta de API contiene el código fuente y los archivos necesarios para construir su respectivo contenedor.

## 11. Consideraciones importantes

- Cada microservicio tiene una responsabilidad independiente.
- Los servicios se comunican mediante HTTP y nombres DNS internos de Docker Compose.
- PostgreSQL mantiene bases de datos separadas por dominio.
- MongoDB almacena la información de reseñas.
- Los volúmenes permiten conservar los datos entre reinicios.
- Las credenciales y claves internas deben configurarse mediante variables de entorno.
- Los puertos publicados permiten acceder a los servicios desde el equipo anfitrión.
- Para eliminar contenedores sin perder los datos persistentes se debe evitar eliminar los volúmenes.

## 12. Autoría

Proyecto académico de arquitectura de microservicios.

Repositorio: **Tienda Online – Microservicios**

Rama principal: `main`
