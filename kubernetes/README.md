
# Despliegue de Tienda Microservicios en Kubernetes

## 1. Descripción general

Este directorio contiene los manifiestos necesarios para desplegar la aplicación Tienda Microservicios en Kubernetes mediante Minikube.

La aplicación está organizada como una arquitectura de microservicios. Está compuesta por ocho APIs independientes y un frontend desarrollado con Angular.

Kubernetes administra los contenedores de las APIs y del frontend mediante Deployments y Services. PostgreSQL y MongoDB se mantienen en contenedores administrados por Docker Compose y son utilizados por los microservicios desplegados en Kubernetes.

El objetivo de esta implementación es contar con un entorno de orquestación que permita administrar los servicios, sus réplicas, la comunicación interna, las comprobaciones de salud y los recursos asignados.

## 2. Arquitectura implementada

La arquitectura se divide en tres partes:

1. Frontend: aplicación Angular servida mediante Nginx.
2. Microservicios: ocho APIs desplegadas individualmente en Kubernetes.
3. Persistencia: PostgreSQL y MongoDB ejecutándose mediante Docker Compose.

### 2.1. Componentes desplegados en Kubernetes

| Componente | Tecnología | Puerto |
|---|---|---:|
| API de usuarios | Laravel / PHP | 8001 |
| API de productos | Laravel / PHP | 8002 |
| API de envíos | Python / FastAPI | 8003 |
| API de inventario | Go / Gin | 8004 |
| API de carrito | Node.js / Express | 8005 |
| API de pedidos | PHP | 8006 |
| API de pagos | Java / Spring Boot | 8007 |
| API de reseñas | Python / FastAPI | 8008 |
| Frontend | Angular / Nginx | 80 |

Cada componente tiene su propio Deployment y Service de tipo ClusterIP.

### 2.2. Bases de datos

Las bases de datos no se despliegan dentro de Minikube. Se ejecutan mediante Docker Compose:

| Motor | Contenedor | Puerto del host |
|---|---|---:|
| PostgreSQL 17 | postgres | 5433 |
| MongoDB 8.0 | mongodb | 27017 |

Los microservicios de Kubernetes se conectan a estas bases de datos mediante el nombre `host.minikube.internal`.

Las bases de datos utilizan nombres independientes para el entorno Kubernetes, con el prefijo `tienda_k8s_`.

Esto permite separar la información de este entorno de la utilizada por otras instancias de la aplicación.

### 2.3. Diagrama lógico

```text
                    CLIENTE / NAVEGADOR
                            |
                            v
                  Service frontend-tienda
                            |
                            v
                    Nginx / Angular
                            |
            +---------------+---------------+
            |               |               |
            v               v               v
       api-usuarios   api-productos    api-inventario
          :8001          :8002            :8004
            |               |               |
            +---------------+---------------+
                            |
              Otros servicios de Kubernetes
                            |
       +--------------------+--------------------+
       |                    |                    |
       v                    v                    v
   api-carrito          api-pedidos          api-envios
     :8005                :8006                :8003
       |                    |                    |
       +--------------------+--------------------+
                            |
                   api-pagos :8007
                            |
                   api-resenas :8008

                            |
                            v
                 host.minikube.internal
                            |
              +-------------+-------------+
              |                           |
              v                           v
         PostgreSQL                   MongoDB
           :5433                       :27017
              |                           |
              +---------------------------+
                  Docker Compose / Host
```

## 3. Estructura de archivos

```text
kubernetes/
├── README.md
├── 02-api-usuarios.yaml
├── 03-api-productos.yaml
├── 04-api-inventario.yaml
├── 05-api-carrito.yaml
├── 06-api-envios.yaml
├── 07-api-pedidos.yaml
├── 08-api-pagos.yaml
├── 09-api-resenas.yaml
└── 10-frontend-tienda.yaml
```

Cada manifiesto define un Deployment y un Service de tipo ClusterIP.

## 4. Requisitos previos

Para reproducir el despliegue se requiere:

- Docker y Docker Compose.
- Minikube.
- kubectl.
- El repositorio del proyecto.
- ConfigMaps y Secrets con las variables necesarias.
- Recursos suficientes de CPU y memoria.

Versiones utilizadas durante la implementación:

| Herramienta | Versión |
|---|---:|
| Minikube | 1.39.0 |
| Kubernetes | 1.37.0 |
| kubectl | 1.37.3 |
| Docker | 29.8.2 |
| Docker Compose | 5.6.0 |

## 5. Preparación del entorno

### 5.1. Iniciar Minikube

Iniciar el clúster utilizando Docker como controlador:

```bash
minikube start --driver=docker
```

Comprobar el estado del clúster:

```bash
minikube status
kubectl get nodes
```

### 5.2. Crear el namespace

Los recursos de la aplicación se despliegan en el namespace `tienda`:

```bash
kubectl create namespace tienda --dry-run=client -o yaml | kubectl apply -f -
```

Comprobar su existencia:

```bash
kubectl get namespaces
```

### 5.3. Iniciar las bases de datos

PostgreSQL y MongoDB se ejecutan mediante Docker Compose:

```bash
docker compose up -d postgres mongodb
```

Comprobar los contenedores:

```bash
docker compose ps
```

PostgreSQL se expone en el puerto 5433 del host y MongoDB en el puerto 27017.

Los Pods de Kubernetes acceden a estas bases de datos mediante `host.minikube.internal`.

## 6. ConfigMaps y Secrets

Los microservicios utilizan ConfigMaps para almacenar configuración no sensible y un Secret para almacenar contraseñas, claves y credenciales.

Todos estos recursos deben existir en el namespace `tienda` antes de desplegar los manifiestos.

### 6.1. ConfigMaps requeridos

| ConfigMap | Microservicio | Configuración principal |
|---|---|---|
| api-usuarios-config | Usuarios | Laravel y PostgreSQL |
| api-productos-config | Productos | Laravel y PostgreSQL |
| api-inventario-config | Inventario | Go y PostgreSQL |
| api-carrito-config | Carrito | Node.js y PostgreSQL |
| api-envios-config | Envíos | FastAPI, PostgreSQL y pedidos |
| api-pedidos-config | Pedidos | Laravel, PostgreSQL y usuarios |
| api-pagos-config | Pagos | Spring Boot, PostgreSQL y pedidos |
| api-resenas-config | Reseñas | FastAPI, MongoDB, productos y usuarios |

Las conexiones a PostgreSQL utilizan `host.minikube.internal` y el puerto `5433`. La conexión a MongoDB utiliza `host.minikube.internal` y el puerto `27017`.

Las comunicaciones internas entre microservicios utilizan los nombres DNS de sus Services de Kubernetes:

| Variable | Valor |
|---|---|
| API_PEDIDOS_URL | http://api-pedidos:8006 |
| PEDIDOS_API_URL | http://api-pedidos:8006 |
| USUARIOS_API_URL | http://api-usuarios:8001 |
| PRODUCTOS_API_URL | http://api-productos:8002 |

#### Variables de api-usuarios-config

| Variable | Valor |
|---|---|
| APP_DEBUG | false |
| APP_ENV | local |
| APP_NAME | API Usuarios |
| APP_URL | http://api-usuarios:8001 |
| CACHE_STORE | file |
| DB_CONNECTION | pgsql |
| DB_DATABASE | tienda_k8s_usuarios |
| DB_HOST | host.minikube.internal |
| DB_PORT | 5433 |
| DB_USERNAME | tienda_k8s_usuarios_user |
| QUEUE_CONNECTION | sync |
| SESSION_DRIVER | file |

La contraseña de la base de datos se proporciona mediante `USUARIOS_DB_PASSWORD`. Laravel recibe también `USUARIOS_APP_KEY` y `JWT_SECRET` desde el Secret.

#### Variables de api-productos-config

| Variable | Valor |
|---|---|
| APP_DEBUG | false |
| APP_ENV | local |
| APP_NAME | API Productos |
| APP_URL | http://api-productos:8002 |
| CACHE_STORE | file |
| DB_CONNECTION | pgsql |
| DB_DATABASE | tienda_k8s_productos |
| DB_HOST | host.minikube.internal |
| DB_PORT | 5433 |
| DB_USERNAME | tienda_k8s_productos_user |
| QUEUE_CONNECTION | sync |
| SESSION_DRIVER | file |

La contraseña de la base de datos se proporciona mediante `PRODUCTOS_DB_PASSWORD`. Laravel recibe también `PRODUCTOS_APP_KEY` desde el Secret.

#### Variables de api-inventario-config

| Variable | Valor |
|---|---|
| DB_HOST | host.minikube.internal |
| DB_NAME | tienda_k8s_inventario |
| DB_PORT | 5433 |
| DB_SSLMODE | disable |
| DB_USER | tienda_k8s_inventario_user |

La contraseña se proporciona mediante `INVENTARIO_DB_PASSWORD`.

#### Variables de api-carrito-config

| Variable | Valor |
|---|---|
| DB_HOST | host.minikube.internal |
| DB_NAME | tienda_k8s_carrito |
| DB_PORT | 5433 |
| DB_USER | tienda_k8s_carrito_user |

La contraseña se proporciona mediante `CARRITO_DB_PASSWORD`.

#### Variables de api-envios-config

| Variable | Valor |
|---|---|
| API_PEDIDOS_URL | http://api-pedidos:8006 |
| DB_HOST | host.minikube.internal |
| DB_NAME | tienda_k8s_envios |
| DB_PORT | 5433 |
| DB_USER | tienda_k8s_envios_user |

La contraseña se proporciona mediante `ENVIOS_DB_PASSWORD`. El servicio también recibe `INTERNAL_SERVICE_KEY` desde el Secret.

#### Variables de api-pedidos-config

| Variable | Valor |
|---|---|
| DB_HOST | host.minikube.internal |
| DB_NAME | tienda_k8s_pedidos |
| DB_PORT | 5433 |
| DB_USER | tienda_k8s_pedidos_user |
| USUARIOS_API_URL | http://api-usuarios:8001 |

La contraseña se proporciona mediante `PEDIDOS_DB_PASSWORD`. El servicio también recibe `INTERNAL_SERVICE_KEY` desde el Secret.

#### Variables de api-pagos-config

| Variable | Valor |
|---|---|
| DB_HOST | host.minikube.internal |
| DB_NAME | tienda_k8s_pagos |
| DB_PORT | 5433 |
| DB_USER | tienda_k8s_pagos_user |
| PEDIDOS_API_URL | http://api-pedidos:8006 |

La contraseña se proporciona mediante `PAGOS_DB_PASSWORD`. El servicio también recibe `INTERNAL_SERVICE_KEY` desde el Secret.

#### Variables de api-resenas-config

| Variable | Valor |
|---|---|
| MONGO_DB | tienda_k8s_resenas |
| MONGO_HOST | host.minikube.internal |
| MONGO_PORT | 27017 |
| MONGO_USER | tienda_k8s_resenas_user |
| PRODUCTOS_API_URL | http://api-productos:8002 |
| USUARIOS_API_URL | http://api-usuarios:8001 |

La contraseña de MongoDB se proporciona mediante `RESENAS_DB_PASSWORD`. El servicio también recibe `INTERNAL_SERVICE_KEY` desde el Secret.

### 6.2. Secret requerido

El Secret utilizado por los manifiestos se llama `tienda-secretos`.

Contiene las siguientes claves:

| Clave | Uso |
|---|---|
| CARRITO_DB_PASSWORD | Contraseña de PostgreSQL para carrito |
| ENVIOS_DB_PASSWORD | Contraseña de PostgreSQL para envíos |
| INTERNAL_SERVICE_KEY | Autenticación de comunicación interna |
| INVENTARIO_DB_PASSWORD | Contraseña de PostgreSQL para inventario |
| JWT_SECRET | Firma y validación de tokens JWT |
| PAGOS_DB_PASSWORD | Contraseña de PostgreSQL para pagos |
| PEDIDOS_DB_PASSWORD | Contraseña de PostgreSQL para pedidos |
| PRODUCTOS_APP_KEY | Clave de aplicación Laravel para productos |
| PRODUCTOS_DB_PASSWORD | Contraseña de PostgreSQL para productos |
| RESENAS_DB_PASSWORD | Contraseña de MongoDB para reseñas |
| USUARIOS_APP_KEY | Clave de aplicación Laravel para usuarios |
| USUARIOS_DB_PASSWORD | Contraseña de PostgreSQL para usuarios |

Las contraseñas de las bases de datos deben coincidir con las credenciales configuradas para los usuarios correspondientes en PostgreSQL y MongoDB. `INTERNAL_SERVICE_KEY` debe tener el mismo valor en los servicios que se autentican entre sí.

Las claves de Laravel deben conservar el formato esperado por el framework, por ejemplo `base64:...`. `JWT_SECRET` debe ser una clave segura y consistente entre las operaciones que generan y validan los tokens.

No se deben almacenar contraseñas ni claves reales directamente en los manifiestos YAML ni subir archivos de credenciales al repositorio.

### 6.3. Archivos locales de configuración

Se recomienda mantener los archivos de variables en un directorio local excluido del control de versiones:

```text
configuracion-local/
├── api-usuarios.env
├── api-productos.env
├── api-inventario.env
├── api-carrito.env
├── api-envios.env
├── api-pedidos.env
├── api-pagos.env
├── api-resenas.env
└── tienda-secretos.env
```

La carpeta `configuracion-local/` está agregada al `.gitignore` para evitar que estos archivos se incluyan accidentalmente en los commits.

Cada archivo debe contener únicamente las variables correspondientes al ConfigMap o Secret que se va a crear. Los siguientes ejemplos muestran la estructura; deben sustituirse los valores sensibles por las credenciales reales del entorno antes de crear los recursos.

Ejemplo de `configuracion-local/api-usuarios.env`:

```dotenv
APP_DEBUG=false
APP_ENV=local
APP_NAME=API Usuarios
APP_URL=http://api-usuarios:8001
CACHE_STORE=file
DB_CONNECTION=pgsql
DB_DATABASE=tienda_k8s_usuarios
DB_HOST=host.minikube.internal
DB_PORT=5433
DB_USERNAME=tienda_k8s_usuarios_user
QUEUE_CONNECTION=sync
SESSION_DRIVER=file
```

Ejemplo de `configuracion-local/api-productos.env`:

```dotenv
APP_DEBUG=false
APP_ENV=local
APP_NAME=API Productos
APP_URL=http://api-productos:8002
CACHE_STORE=file
DB_CONNECTION=pgsql
DB_DATABASE=tienda_k8s_productos
DB_HOST=host.minikube.internal
DB_PORT=5433
DB_USERNAME=tienda_k8s_productos_user
QUEUE_CONNECTION=sync
SESSION_DRIVER=file
```

Ejemplo de `configuracion-local/api-inventario.env`:

```dotenv
DB_HOST=host.minikube.internal
DB_NAME=tienda_k8s_inventario
DB_PORT=5433
DB_SSLMODE=disable
DB_USER=tienda_k8s_inventario_user
```

Ejemplo de `configuracion-local/api-carrito.env`:

```dotenv
DB_HOST=host.minikube.internal
DB_NAME=tienda_k8s_carrito
DB_PORT=5433
DB_USER=tienda_k8s_carrito_user
```

Ejemplo de `configuracion-local/api-envios.env`:

```dotenv
API_PEDIDOS_URL=http://api-pedidos:8006
DB_HOST=host.minikube.internal
DB_NAME=tienda_k8s_envios
DB_PORT=5433
DB_USER=tienda_k8s_envios_user
```

Ejemplo de `configuracion-local/api-pedidos.env`:

```dotenv
DB_HOST=host.minikube.internal
DB_NAME=tienda_k8s_pedidos
DB_PORT=5433
DB_USER=tienda_k8s_pedidos_user
USUARIOS_API_URL=http://api-usuarios:8001
```

Ejemplo de `configuracion-local/api-pagos.env`:

```dotenv
DB_HOST=host.minikube.internal
DB_NAME=tienda_k8s_pagos
DB_PORT=5433
DB_USER=tienda_k8s_pagos_user
PEDIDOS_API_URL=http://api-pedidos:8006
```

Ejemplo de `configuracion-local/api-resenas.env`:

```dotenv
MONGO_DB=tienda_k8s_resenas
MONGO_HOST=host.minikube.internal
MONGO_PORT=27017
MONGO_USER=tienda_k8s_resenas_user
PRODUCTOS_API_URL=http://api-productos:8002
USUARIOS_API_URL=http://api-usuarios:8001
```

Ejemplo de estructura de `configuracion-local/tienda-secretos.env`:

```dotenv
CARRITO_DB_PASSWORD=REEMPLAZAR_CON_LA_CREDENCIAL_REAL
ENVIOS_DB_PASSWORD=REEMPLAZAR_CON_LA_CREDENCIAL_REAL
INTERNAL_SERVICE_KEY=REEMPLAZAR_CON_LA_CLAVE_COMPARTIDA
INVENTARIO_DB_PASSWORD=REEMPLAZAR_CON_LA_CREDENCIAL_REAL
JWT_SECRET=REEMPLAZAR_CON_UN_SECRETO_SEGURO
PAGOS_DB_PASSWORD=REEMPLAZAR_CON_LA_CREDENCIAL_REAL
PEDIDOS_DB_PASSWORD=REEMPLAZAR_CON_LA_CREDENCIAL_REAL
PRODUCTOS_APP_KEY=base64:REEMPLAZAR_CON_LA_CLAVE_GENERADA
PRODUCTOS_DB_PASSWORD=REEMPLAZAR_CON_LA_CREDENCIAL_REAL
RESENAS_DB_PASSWORD=REEMPLAZAR_CON_LA_CREDENCIAL_REAL
USUARIOS_APP_KEY=base64:REEMPLAZAR_CON_LA_CLAVE_GENERADA
USUARIOS_DB_PASSWORD=REEMPLAZAR_CON_LA_CREDENCIAL_REAL
```

Los textos `REEMPLAZAR_...` son marcadores de ejemplo, no credenciales válidas. No deben utilizarse para desplegar la aplicación.

### 6.4. Crear o actualizar ConfigMaps

Ejecutar desde la raíz del repositorio, después de completar los ocho archivos locales:

```bash
for servicio in usuarios productos inventario carrito envios pedidos pagos resenas; do
  kubectl create configmap "api-${servicio}-config" \
    --from-env-file="configuracion-local/api-${servicio}.env" \
    -n tienda --dry-run=client -o yaml | kubectl apply -f -
done
```

### 6.5. Crear o actualizar el Secret

Después de completar `tienda-secretos.env` con las credenciales correctas:

```bash
kubectl create secret generic tienda-secretos \
  --from-env-file=configuracion-local/tienda-secretos.env \
  -n tienda --dry-run=client -o yaml | kubectl apply -f -
```

### 6.6. Verificar los recursos

Para comprobar que los recursos existen en el namespace:

```bash
kubectl get configmaps -n tienda
kubectl get secret tienda-secretos -n tienda
```

Para revisar los nombres de las claves del Secret sin mostrar sus valores:

```bash
kubectl get secret tienda-secretos -n tienda \
  -o go-template='{{range $k, $v := .data}}{{printf "%s\n" $k}}{{end}}'
```

## 7. Construcción y carga de imágenes

Los manifiestos utilizan imágenes locales con la etiqueta `latest`. Estas imágenes deben estar disponibles dentro del entorno de Minikube antes de crear los Deployments.

### 7.1. Construir las imágenes

Desde la raíz del repositorio, construir las imágenes de los nueve componentes desplegados en Kubernetes:

```bash
docker compose build api-usuarios api-productos api-inventario api-carrito api-envios api-pedidos api-pagos api-resenas frontend-tienda
```

### 7.2. Cargar las imágenes en Minikube

Después de construirlas, cargarlas en el clúster. El siguiente ciclo detiene el procedimiento si alguna imagen no puede cargarse:

```bash
for servicio in api-usuarios api-productos api-inventario api-carrito api-envios api-pedidos api-pagos api-resenas frontend-tienda; do
  minikube image load "tienda-microservicios-${servicio}:latest" || exit 1
done
```

### 7.3. Verificar las imágenes

Consultar las imágenes disponibles dentro de Minikube:

```bash
minikube image ls | grep 'tienda-microservicios' | sort
```

Comprobar que aparezcan las nueve imágenes utilizadas por los manifiestos:

- `tienda-microservicios-api-usuarios:latest`
- `tienda-microservicios-api-productos:latest`
- `tienda-microservicios-api-inventario:latest`
- `tienda-microservicios-api-carrito:latest`
- `tienda-microservicios-api-envios:latest`
- `tienda-microservicios-api-pedidos:latest`
- `tienda-microservicios-api-pagos:latest`
- `tienda-microservicios-api-resenas:latest`
- `tienda-microservicios-frontend-tienda:latest`

## 8. Despliegue de los microservicios

Una vez preparados el namespace, las bases de datos, los ConfigMaps, el Secret y las imágenes, se pueden aplicar los manifiestos de Kubernetes.

### 8.1. Aplicar los manifiestos

Ejecutar desde la raíz del repositorio. Se conserva el orden de despliegue de los servicios y se detiene el procedimiento si algún manifiesto falla:

```bash
for manifiesto in \
  02-api-usuarios.yaml \
  03-api-productos.yaml \
  04-api-inventario.yaml \
  05-api-carrito.yaml \
  06-api-envios.yaml \
  07-api-pedidos.yaml \
  08-api-pagos.yaml \
  09-api-resenas.yaml \
  10-frontend-tienda.yaml; do
  kubectl apply -f "kubernetes/${manifiesto}" || exit 1
done
```

### 8.2. Esperar a que los Deployments estén disponibles

Esperar a que cada Deployment complete su despliegue. Se establece un tiempo máximo de 180 segundos por servicio:

```bash
for deployment in \
  api-usuarios \
  api-productos \
  api-inventario \
  api-carrito \
  api-envios \
  api-pedidos \
  api-pagos \
  api-resenas \
  frontend-tienda; do
  kubectl rollout status "deployment/${deployment}" -n tienda --timeout=180s || exit 1
done
```

### 8.3. Consultar los recursos desplegados

```bash
kubectl get deployments -n tienda
kubectl get pods -n tienda
kubectl get services -n tienda
```

Los nueve Deployments deben mostrar una réplica disponible cada uno y los nueve Pods deben alcanzar el estado `Running`.

## 9. Verificación y monitoreo

### 9.1. Comprobar los Pods

```bash
kubectl get pods -n tienda -o wide
```

Para consultar los detalles de un Pod:

```bash
kubectl describe pod NOMBRE_DEL_POD -n tienda
```

### 9.2. Comprobar los Deployments

```bash
kubectl get deployments -n tienda
```

Consultar el estado de un Deployment:

```bash
kubectl describe deployment NOMBRE_DEL_DEPLOYMENT -n tienda
```

### 9.3. Comprobar los Services

```bash
kubectl get services -n tienda
```

Los microservicios utilizan Services de tipo ClusterIP para permitir la comunicación interna dentro del clúster.

### 9.4. Consultar los logs

Ejemplo para consultar los logs de un microservicio:

```bash
kubectl logs deployment/api-usuarios -n tienda
```

Para seguir los logs en tiempo real:

```bash
kubectl logs -f deployment/api-usuarios -n tienda
```

Se puede sustituir `api-usuarios` por el nombre de cualquier otro Deployment.

### 9.5. Consultar eventos

```bash
kubectl get events -n tienda --sort-by=.metadata.creationTimestamp
```

Los eventos permiten identificar problemas de programación, descarga de imágenes, configuración o ejecución de contenedores.

### 9.6. Comprobaciones de salud

Los manifiestos utilizan las siguientes rutas para las sondas de salud:

| Componente | Ruta |
|---|---|
| api-usuarios | /up |
| api-productos | /up |
| api-inventario | /api/salud |
| api-carrito | /api/salud |
| api-envios | /api/salud |
| api-pedidos | /health |
| api-pagos | /health |
| api-resenas | /health |
| frontend-tienda | / |

Kubernetes utiliza estas sondas para comprobar el estado de los contenedores y determinar cuándo están disponibles para recibir tráfico.

## 10. Recursos de los contenedores

Los manifiestos establecen solicitudes (`requests`) y límites (`limits`) de CPU y memoria para controlar el consumo de recursos.

| Componente | CPU request | Memoria request | CPU limit | Memoria limit |
|---|---:|---:|---:|---:|
| api-usuarios | 50m | 64Mi | 500m | 256Mi |
| api-productos | 50m | 64Mi | 500m | 256Mi |
| api-inventario | 25m | 32Mi | 300m | 128Mi |
| api-carrito | 25m | 48Mi | 300m | 192Mi |
| api-envios | 25m | 48Mi | 300m | 192Mi |
| api-pedidos | 50m | 64Mi | 500m | 256Mi |
| api-pagos | 100m | 256Mi | 700m | 512Mi |
| api-resenas | 25m | 48Mi | 300m | 192Mi |
| frontend-tienda | 25m | 32Mi | 200m | 128Mi |

Para consultar el consumo de recursos, si Metrics Server está disponible:

```bash
kubectl top pods -n tienda
kubectl top nodes
```

## 11. Acceso al frontend

El frontend se publica mediante un Service de tipo ClusterIP en el puerto 80.

Para obtener una URL de acceso desde Minikube:

```bash
minikube service frontend-tienda -n tienda --url
```

El comando puede mantener abierto un túnel mientras se utiliza. Por ello, en algunos entornos es necesario dejar abierta la terminal donde se ejecuta.

El servidor Nginx del frontend sirve la aplicación Angular y funciona como proxy inverso para las APIs.

## 12. Enrutamiento mediante Nginx

El frontend utiliza Nginx como proxy inverso para dirigir las solicitudes HTTP hacia los Services internos de Kubernetes.

Las rutas configuradas son:

| Ruta | Servicio destino | Puerto |
|---|---|---:|
| /api/usuarios | api-usuarios | 8001 |
| /api/productos | api-productos | 8002 |
| /api/categorias | api-productos | 8002 |
| /api/inventario | api-inventario | 8004 |
| /api/carrito | api-carrito | 8005 |
| /api/resenas | api-resenas | 8008 |
| /api/envios | api-envios | 8003 |
| /api/pedidos | api-pedidos | 8006 |
| /api/pagos | api-pagos | 8007 |

Nginx también utiliza la ruta raíz para servir Angular:

```text
/
```

La configuración permite que las solicitudes del navegador lleguen a los microservicios sin que el frontend tenga que utilizar directamente las direcciones internas de cada Pod.

## 13. Solución de problemas frecuentes

### 13.1. Pod en estado ImagePullBackOff

Verificar que la imagen exista en Minikube:

```bash
minikube image ls
```

Si la imagen no aparece, construirla y cargarla nuevamente:

```bash
docker compose build NOMBRE_DEL_SERVICIO
minikube image load NOMBRE_DE_LA_IMAGEN:latest
```

### 13.2. Pod en estado CrashLoopBackOff

Consultar los logs del contenedor:

```bash
kubectl logs NOMBRE_DEL_POD -n tienda
```

Consultar también los eventos y la descripción del Pod:

```bash
kubectl describe pod NOMBRE_DEL_POD -n tienda
kubectl get events -n tienda --sort-by=.metadata.creationTimestamp
```

### 13.3. Error de conexión con PostgreSQL

Comprobar que el contenedor de PostgreSQL esté activo:

```bash
docker compose ps postgres
```

Verificar la configuración de conexión:

- `DB_HOST`: host.minikube.internal
- `DB_PORT`: 5433
- `DB_DATABASE`: nombre de la base de datos correspondiente.
- `DB_USERNAME`: usuario de la base de datos.

### 13.4. Error de conexión con MongoDB

Comprobar el contenedor:

```bash
docker compose ps mongodb
```

Verificar:

- `MONGO_HOST`: host.minikube.internal
- `MONGO_PORT`: 27017
- `MONGO_DB`: tienda_k8s_resenas.

### 13.5. ConfigMap o Secret no encontrado

Comprobar que los recursos existan en el namespace correcto:

```bash
kubectl get configmaps -n tienda
kubectl get secrets -n tienda
```

Los nombres deben coincidir con las referencias de los manifiestos.

### 13.6. Frontend sin acceso a una API

Comprobar el estado de los Services:

```bash
kubectl get services -n tienda
```

Consultar los logs del frontend:

```bash
kubectl logs deployment/frontend-tienda -n tienda
```

Revisar también la configuración del proxy inverso en:

```text
frontend-tienda/nginx.conf
```

## 14. Estado del despliegue y mantenimiento

### 14.1. Estado verificado

Durante la implementación se comprobó el siguiente estado:

| Recurso | Resultado |
|---|---:|
| Namespace tienda | Active |
| Deployments disponibles | 9 de 9 |
| Pods en ejecución | 9 de 9 |
| Services | 9 |
| Reinicios de contenedores | 0 |

Cada Deployment utiliza una réplica.

Estos resultados corresponden a la verificación realizada durante el desarrollo y pueden cambiar después de nuevas modificaciones.

### 14.2. Eliminar los recursos de Kubernetes

Para eliminar los Deployments y Services aplicados mediante los manifiestos:

```bash
kubectl delete -f kubernetes/10-frontend-tienda.yaml
kubectl delete -f kubernetes/09-api-resenas.yaml
kubectl delete -f kubernetes/08-api-pagos.yaml
kubectl delete -f kubernetes/07-api-pedidos.yaml
kubectl delete -f kubernetes/06-api-envios.yaml
kubectl delete -f kubernetes/05-api-carrito.yaml
kubectl delete -f kubernetes/04-api-inventario.yaml
kubectl delete -f kubernetes/03-api-productos.yaml
kubectl delete -f kubernetes/02-api-usuarios.yaml
```

Para eliminar también los ConfigMaps y el Secret:

```bash
kubectl delete configmaps --all -n tienda
kubectl delete secret tienda-secretos -n tienda
```

Para eliminar el namespace completo:

```bash
kubectl delete namespace tienda
```

Estos comandos son operaciones destructivas. No deben ejecutarse si se desea conservar el despliegue.

### 14.3. Diferencia entre Docker Compose y Kubernetes

Docker Compose se utiliza para construir las imágenes y ejecutar los contenedores de las bases de datos en el entorno local.

Minikube ejecuta los nueve componentes de la aplicación mediante Deployments y Services de Kubernetes.

Las bases de datos PostgreSQL y MongoDB permanecen en Docker Compose, mientras que los Pods de Kubernetes se conectan a ellas a través del host.

Por lo tanto, los contenedores de las APIs iniciados mediante Compose son independientes de los Pods desplegados en Kubernetes.
