# Despliegue de Tienda Microservicios en Kubernetes

## 1. Descripción general

Este directorio contiene los manifiestos necesarios para desplegar la aplicación Tienda Microservicios en Kubernetes mediante Minikube.

La aplicación está organizada como una arquitectura de microservicios. Está compuesta por ocho APIs independientes y un frontend desarrollado con Angular.

Kubernetes administra los contenedores de las APIs, el frontend y las bases de datos mediante Deployments, StatefulSets, Services, ConfigMaps, Secrets y PersistentVolumeClaims.

PostgreSQL y MongoDB se ejecutan dentro del clúster de Kubernetes. Los microservicios se comunican con las bases de datos mediante los Services internos del namespace `tienda`.

El objetivo de esta implementación es contar con un entorno de orquestación que permita administrar los servicios, la comunicación interna, las comprobaciones de salud, el almacenamiento persistente y los recursos asignados.

## 2. Arquitectura implementada

La arquitectura se divide en tres partes:

1. Frontend: aplicación Angular servida mediante Nginx.
2. Microservicios: ocho APIs desplegadas individualmente en Kubernetes.
3. Persistencia: PostgreSQL y MongoDB desplegados mediante StatefulSets y almacenamiento persistente.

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
| PostgreSQL | PostgreSQL 17 | 5432 |
| MongoDB | MongoDB 8.0 | 27017 |

Los microservicios y el frontend utilizan Deployments y Services de tipo ClusterIP.

Las bases de datos utilizan StatefulSets, Services internos y PersistentVolumeClaims para conservar la información.

### 2.2. Bases de datos

PostgreSQL y MongoDB se ejecutan dentro de Kubernetes.

| Motor | Recurso principal | Service | Puerto interno | Almacenamiento |
|---|---|---|---:|---:|
| PostgreSQL 17 | StatefulSet `postgres` | `postgres` | 5432 | PVC de 5 Gi |
| MongoDB 8.0 | StatefulSet `mongodb` | `mongodb` | 27017 | PVC de 5 Gi |

También existen Services headless para los StatefulSets:

- `postgres-headless`
- `mongodb-headless`

Las bases de datos PostgreSQL utilizan los siguientes nombres:

| Microservicio | Base de datos | Usuario |
|---|---|---|
| Usuarios | usuarios_db | usuarios_user |
| Productos | productos_db | productos_user |
| Inventario | inventario_db | inventario_user |
| Carrito | carrito_db | carrito_user |
| Envíos | envios_db | envios_user |
| Pedidos | pedidos_db | pedidos_user |
| Pagos | pagos_db | pagos_user |

MongoDB utiliza:

| Microservicio | Base de datos | Usuario |
|---|---|---|
| Reseñas | resenas_db | resenas_user |

Cada microservicio utiliza sus propias credenciales de acceso.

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
                            v
                    APIs de la aplicación
                            |
             +--------------+--------------+
             |                             |
             v                             v
      SIETE APIs CON                 API DE RESEÑAS
        POSTGRESQL                    api-resenas
             |                           :8008
             |                             |
      +------+------+                       v
      |      |      |                 Service mongodb
      v      v      v                     :27017
   usuarios productos inventario             |
      |      |      |                        v
      v      v      v                 StatefulSet mongodb
   carrito envios pedidos                     |
      |      |      |                        v
      v      v      v                     PVC 5 Gi
    pagos
      |
      v
 Service postgres
     :5432
      |
      v
 StatefulSet postgres
      |
      v
   PVC 5 Gi
```

Las APIs de usuarios, productos, inventario, carrito, envíos, pedidos y pagos utilizan PostgreSQL. La API de reseñas utiliza MongoDB. Cada base de datos cuenta con su propio StatefulSet y almacenamiento persistente mediante un PVC.

### 2.4. Comunicación interna

Los componentes se comunican mediante los nombres DNS de sus Services de Kubernetes.

Ejemplos:

| Servicio | Dirección interna |
|---|---|
| PostgreSQL | postgres:5432 |
| MongoDB | mongodb:27017 |
| API de usuarios | http://api-usuarios:8001 |
| API de productos | http://api-productos:8002 |
| API de envíos | http://api-envios:8003 |
| API de inventario | http://api-inventario:8004 |
| API de carrito | http://api-carrito:8005 |
| API de pedidos | http://api-pedidos:8006 |
| API de pagos | http://api-pagos:8007 |
| API de reseñas | http://api-resenas:8008 |

No es necesario utilizar `host.minikube.internal` para las conexiones entre las APIs y las bases de datos, ya que todos estos componentes se encuentran dentro del mismo clúster.

## 3. Estructura de archivos

```text
kubernetes/
├── README.md
├── 00-namespace.yaml
├── 01-databases.yaml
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

Descripción de los manifiestos:

| Archivo | Recursos principales |
|---|---|
| 00-namespace.yaml | Namespace `tienda` |
| 01-databases.yaml | ConfigMaps de inicialización, Services, StatefulSets y almacenamiento de PostgreSQL y MongoDB |
| 02-api-usuarios.yaml | ConfigMap, Deployment y Service de usuarios |
| 03-api-productos.yaml | ConfigMap, Deployment y Service de productos |
| 04-api-inventario.yaml | ConfigMap, Deployment y Service de inventario |
| 05-api-carrito.yaml | ConfigMap, Deployment y Service de carrito |
| 06-api-envios.yaml | ConfigMap, Deployment y Service de envíos |
| 07-api-pedidos.yaml | ConfigMap, Deployment y Service de pedidos |
| 08-api-pagos.yaml | ConfigMap, Deployment y Service de pagos |
| 09-api-resenas.yaml | ConfigMap, Deployment y Service de reseñas |
| 10-frontend-tienda.yaml | Deployment y Service del frontend |

Los ConfigMaps de las APIs están declarados directamente en sus respectivos manifiestos.

Los ConfigMaps `postgres-init` y `mongodb-init` están incluidos en `01-databases.yaml`.

El Secret `tienda-secretos` se crea por separado porque contiene credenciales y valores sensibles.

## 4. Requisitos previos

Para reproducir el despliegue se requiere:

- Docker y Docker Compose.
- Minikube.
- kubectl.
- El repositorio del proyecto.
- Recursos suficientes de CPU y memoria.
- Las credenciales necesarias para crear el Secret `tienda-secretos`.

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

Los recursos de la aplicación se despliegan en el namespace `tienda`.

Aplicar el manifiesto:

```bash
kubectl apply -f kubernetes/00-namespace.yaml
```

Comprobar su existencia:

```bash
kubectl get namespaces
```

### 5.3. Preparar las bases de datos

PostgreSQL y MongoDB se despliegan mediante el manifiesto:

```text
kubernetes/01-databases.yaml
```

Este archivo contiene:

- ConfigMap `postgres-init`.
- ConfigMap `mongodb-init`.
- Service `postgres`.
- Service `postgres-headless`.
- StatefulSet `postgres`.
- Service `mongodb`.
- Service `mongodb-headless`.
- StatefulSet `mongodb`.

Los StatefulSets utilizan PersistentVolumeClaims de 5 Gi para conservar la información.

Antes de desplegar las bases de datos, debe existir el Secret `tienda-secretos`, ya que los contenedores utilizan sus credenciales mediante referencias a claves del Secret.

Después de crear el Secret, se puede aplicar el manifiesto:

```bash
kubectl apply -f kubernetes/01-databases.yaml
```

Comprobar los recursos:

```bash
kubectl get statefulsets -n tienda
kubectl get pods -n tienda
kubectl get services -n tienda
kubectl get pvc -n tienda
```

Esperar a que los StatefulSets estén disponibles:

```bash
kubectl rollout status statefulset/postgres -n tienda --timeout=180s
kubectl rollout status statefulset/mongodb -n tienda --timeout=180s
```

**Importante:** los scripts de inicialización se ejecutan automáticamente cuando las imágenes oficiales encuentran un directorio de datos vacío. No deben ejecutarse manualmente sobre bases de datos existentes ni debe eliminarse el almacenamiento persistente para volver a inicializarlo.

## 6. ConfigMaps y Secrets

Los microservicios utilizan ConfigMaps para almacenar configuración no sensible y un Secret para almacenar contraseñas, claves y credenciales.

Todos estos recursos deben existir en el namespace `tienda` antes de desplegar los componentes que los utilizan.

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
| postgres-init | PostgreSQL | Creación de bases de datos, roles y tablas |
| mongodb-init | MongoDB | Creación del usuario, colección e índices |

Los ConfigMaps de las APIs están incorporados en los manifiestos correspondientes. Por lo tanto, no es necesario generar archivos `.env` locales para crearlos.

### 6.2. Configuración de PostgreSQL

Todos los microservicios que utilizan PostgreSQL se conectan mediante el Service interno `postgres` y el puerto `5432`.

#### Variables de api-usuarios-config

| Variable | Valor |
|---|---|
| APP_DEBUG | false |
| APP_ENV | local |
| APP_NAME | API Usuarios |
| APP_URL | http://api-usuarios:8001 |
| CACHE_STORE | file |
| DB_CONNECTION | pgsql |
| DB_DATABASE | usuarios_db |
| DB_HOST | postgres |
| DB_PORT | 5432 |
| DB_USERNAME | usuarios_user |
| QUEUE_CONNECTION | sync |
| SESSION_DRIVER | file |

La contraseña se proporciona mediante `USUARIOS_DB_PASSWORD`. Laravel recibe también `USUARIOS_APP_KEY` y `JWT_SECRET` desde el Secret.

#### Variables de api-productos-config

| Variable | Valor |
|---|---|
| APP_DEBUG | false |
| APP_ENV | local |
| APP_NAME | API Productos |
| APP_URL | http://api-productos:8002 |
| CACHE_STORE | file |
| DB_CONNECTION | pgsql |
| DB_DATABASE | productos_db |
| DB_HOST | postgres |
| DB_PORT | 5432 |
| DB_USERNAME | productos_user |
| QUEUE_CONNECTION | sync |
| SESSION_DRIVER | file |

La contraseña se proporciona mediante `PRODUCTOS_DB_PASSWORD`. Laravel recibe también `PRODUCTOS_APP_KEY` desde el Secret.

#### Variables de api-inventario-config

| Variable | Valor |
|---|---|
| DB_HOST | postgres |
| DB_NAME | inventario_db |
| DB_PORT | 5432 |
| DB_SSLMODE | disable |
| DB_USER | inventario_user |

La contraseña se proporciona mediante `INVENTARIO_DB_PASSWORD`.

#### Variables de api-carrito-config

| Variable | Valor |
|---|---|
| DB_HOST | postgres |
| DB_NAME | carrito_db |
| DB_PORT | 5432 |
| DB_USER | carrito_user |

La contraseña se proporciona mediante `CARRITO_DB_PASSWORD`.

#### Variables de api-envios-config

| Variable | Valor |
|---|---|
| API_PEDIDOS_URL | http://api-pedidos:8006 |
| DB_HOST | postgres |
| DB_NAME | envios_db |
| DB_PORT | 5432 |
| DB_USER | envios_user |

La contraseña se proporciona mediante `ENVIOS_DB_PASSWORD`. El servicio también recibe `INTERNAL_SERVICE_KEY` desde el Secret.

#### Variables de api-pedidos-config

| Variable | Valor |
|---|---|
| DB_HOST | postgres |
| DB_NAME | pedidos_db |
| DB_PORT | 5432 |
| DB_USER | pedidos_user |
| USUARIOS_API_URL | http://api-usuarios:8001 |

La contraseña se proporciona mediante `PEDIDOS_DB_PASSWORD`. El servicio también recibe `INTERNAL_SERVICE_KEY` desde el Secret.

#### Variables de api-pagos-config

| Variable | Valor |
|---|---|
| DB_HOST | postgres |
| DB_NAME | pagos_db |
| DB_PORT | 5432 |
| DB_USER | pagos_user |
| PEDIDOS_API_URL | http://api-pedidos:8006 |

La contraseña se proporciona mediante `PAGOS_DB_PASSWORD`. El servicio también recibe `INTERNAL_SERVICE_KEY` desde el Secret.

### 6.3. Configuración de MongoDB

La API de reseñas utiliza el Service interno `mongodb` y el puerto `27017`.

#### Variables de api-resenas-config

| Variable | Valor |
|---|---|
| MONGO_DB | resenas_db |
| MONGO_HOST | mongodb |
| MONGO_PORT | 27017 |
| MONGO_USER | resenas_user |
| PRODUCTOS_API_URL | http://api-productos:8002 |
| USUARIOS_API_URL | http://api-usuarios:8001 |

La contraseña de MongoDB se proporciona mediante `RESENAS_DB_PASSWORD`. El servicio también recibe `INTERNAL_SERVICE_KEY` desde el Secret.

### 6.4. Configuración de comunicación entre microservicios

Las comunicaciones internas utilizan los nombres DNS de los Services de Kubernetes:

| Variable | Valor |
|---|---|
| API_PEDIDOS_URL | http://api-pedidos:8006 |
| PEDIDOS_API_URL | http://api-pedidos:8006 |
| USUARIOS_API_URL | http://api-usuarios:8001 |
| PRODUCTOS_API_URL | http://api-productos:8002 |

### 6.5. Secret requerido

El Secret utilizado por los manifiestos se llama `tienda-secretos`.

Contiene las siguientes claves:

| Clave | Uso |
|---|---|
| CARRITO_DB_PASSWORD | Contraseña de PostgreSQL para carrito |
| ENVIOS_DB_PASSWORD | Contraseña de PostgreSQL para envíos |
| INTERNAL_SERVICE_KEY | Autenticación de comunicación interna |
| INVENTARIO_DB_PASSWORD | Contraseña de PostgreSQL para inventario |
| JWT_SECRET | Firma y validación de tokens JWT |
| MONGO_INITDB_DATABASE | Base de datos inicial de MongoDB |
| MONGO_INITDB_ROOT_PASSWORD | Contraseña del usuario administrador de MongoDB |
| MONGO_INITDB_ROOT_USERNAME | Usuario administrador de MongoDB |
| PAGOS_DB_PASSWORD | Contraseña de PostgreSQL para pagos |
| PEDIDOS_DB_PASSWORD | Contraseña de PostgreSQL para pedidos |
| POSTGRES_DB | Base de datos inicial de PostgreSQL |
| POSTGRES_PASSWORD | Contraseña del usuario administrador de PostgreSQL |
| POSTGRES_USER | Usuario administrador de PostgreSQL |
| PRODUCTOS_APP_KEY | Clave de aplicación Laravel para productos |
| PRODUCTOS_DB_PASSWORD | Contraseña de PostgreSQL para productos |
| RESENAS_DB_PASSWORD | Contraseña de MongoDB para reseñas |
| USUARIOS_APP_KEY | Clave de aplicación Laravel para usuarios |
| USUARIOS_DB_PASSWORD | Contraseña de PostgreSQL para usuarios |

Las contraseñas de las bases de datos deben coincidir con las credenciales configuradas para los usuarios correspondientes en PostgreSQL y MongoDB.

Las claves de Laravel deben conservar el formato esperado por el framework, por ejemplo `base64:...`. `JWT_SECRET` debe ser una clave segura y consistente entre las operaciones que generan y validan los tokens.

No se deben almacenar contraseñas ni claves reales directamente en los manifiestos YAML ni subir archivos de credenciales al repositorio.

### 6.6. Crear el Secret

Para crear el Secret se puede utilizar un archivo local excluido del control de versiones.

La carpeta local puede tener la siguiente estructura:

```text
configuracion-local/
└── tienda-secretos.env
```

Este archivo debe contener las 18 claves indicadas en la sección anterior, con los valores reales correspondientes al entorno.

Después de completarlo, crear el Secret:

```bash
kubectl create secret generic tienda-secretos \
  --from-env-file=configuracion-local/tienda-secretos.env \
  -n tienda \
  --dry-run=client -o yaml | kubectl apply -f -
```

Los valores del archivo son credenciales sensibles. No deben compartirse ni incluirse en commits.

Si el Secret ya existe y contiene las credenciales correctas, no es necesario volver a crearlo.

### 6.7. Verificar los recursos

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

Docker Compose se utiliza en este procedimiento para construir las imágenes, no para ejecutar las bases de datos del entorno Kubernetes.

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

Una vez preparados el namespace, el Secret y las imágenes, se pueden aplicar los manifiestos de Kubernetes.

El orden de despliegue es importante:

1. Namespace.
2. Secret con las credenciales.
3. Bases de datos y sus ConfigMaps.
4. APIs.
5. Frontend.

### 8.1. Aplicar el namespace

```bash
kubectl apply -f kubernetes/00-namespace.yaml
```

### 8.2. Comprobar el Secret

Antes de desplegar las bases de datos, comprobar que el Secret existe:

```bash
kubectl get secret tienda-secretos -n tienda
```

Si no existe, crearlo siguiendo el procedimiento de la sección 6.6.

### 8.3. Aplicar las bases de datos

Aplicar el manifiesto que contiene los ConfigMaps, Services y StatefulSets de PostgreSQL y MongoDB:

```bash
kubectl apply -f kubernetes/01-databases.yaml
```

**Importante:** los scripts de inicialización se ejecutan automáticamente cuando las imágenes oficiales encuentran un directorio de datos vacío. Aplicar nuevamente este manifiesto crea o actualiza los recursos declarados, pero no vuelve a ejecutar los scripts si los directorios de datos ya contienen información.

Se deben conservar los PVC existentes, ya que almacenan los datos persistentes de las bases de datos. Para modificar estructuras o datos de bases de datos ya inicializadas, se deben utilizar migraciones o procedimientos administrativos controlados. No se deben eliminar los PVC ni ejecutar manualmente los scripts de inicialización sobre bases de datos existentes.

Esperar a que ambos StatefulSets estén disponibles:

```bash
kubectl rollout status statefulset/postgres -n tienda --timeout=180s
kubectl rollout status statefulset/mongodb -n tienda --timeout=180s
```

### 8.4. Aplicar los manifiestos de las APIs y el frontend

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

### 8.5. Esperar a que los Deployments estén disponibles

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

### 8.6. Consultar los recursos desplegados

```bash
kubectl get statefulsets -n tienda
kubectl get deployments -n tienda
kubectl get pods -n tienda
kubectl get services -n tienda
kubectl get pvc -n tienda
```

Los nueve Deployments de aplicación deben mostrar una réplica disponible cada uno. Los Pods deben alcanzar el estado `Running` y estar disponibles (`1/1`).

Los dos StatefulSets de bases de datos deben mostrar una réplica disponible cada uno. Los PVC deben permanecer en estado `Bound`.

## 9. Verificación y monitoreo

Después de desplegar los recursos, es necesario comprobar que los Pods, Deployments, Services y bases de datos funcionen correctamente.

### 9.1. Consultar los Pods

```bash
kubectl get pods -n tienda -o wide
```

Todos los Pods de la aplicación deben estar en estado `Running` y mostrar sus contenedores listos.

Para consultar los Pods continuamente:

```bash
kubectl get pods -n tienda -w
```

### 9.2. Consultar los Deployments

```bash
kubectl get deployments -n tienda
```

Los nueve Deployments de aplicación deben mostrar una réplica disponible:

- api-usuarios
- api-productos
- api-inventario
- api-carrito
- api-envios
- api-pedidos
- api-pagos
- api-resenas
- frontend-tienda

### 9.3. Consultar los StatefulSets

```bash
kubectl get statefulsets -n tienda
```

Deben aparecer los StatefulSets `postgres` y `mongodb`, cada uno con una réplica disponible.

### 9.4. Consultar los Services

```bash
kubectl get services -n tienda
```

Los Services permiten la comunicación interna entre los componentes del sistema.

Las APIs y el frontend utilizan Services de tipo ClusterIP. PostgreSQL y MongoDB también utilizan Services internos para permitir las conexiones desde los microservicios.

### 9.5. Consultar los PersistentVolumeClaims

```bash
kubectl get pvc -n tienda
```

Los PVC de PostgreSQL y MongoDB deben permanecer en estado `Bound`.

El almacenamiento persistente permite conservar los datos aunque se recreen los Pods de las bases de datos.

**Importante:** no eliminar los PVC como parte de las tareas normales de mantenimiento. Su eliminación puede provocar la pérdida de información.

### 9.6. Consultar los logs

Para consultar los logs de una API:

```bash
kubectl logs deployment/api-usuarios -n tienda
```

Para consultar los logs de PostgreSQL:

```bash
kubectl logs statefulset/postgres -n tienda
```

Para consultar los logs de MongoDB:

```bash
kubectl logs statefulset/mongodb -n tienda
```

Para consultar los logs del frontend:

```bash
kubectl logs deployment/frontend-tienda -n tienda
```

También se pueden consultar los logs de un Pod específico:

```bash
kubectl logs NOMBRE_DEL_POD -n tienda
```

Si un contenedor se reinició, se pueden consultar sus logs anteriores:

```bash
kubectl logs NOMBRE_DEL_POD -n tienda --previous
```

### 9.7. Consultar eventos del namespace

Los eventos permiten identificar errores relacionados con la creación, programación y ejecución de los recursos.

```bash
kubectl get events -n tienda --sort-by='.lastTimestamp'
```

### 9.8. Verificar el estado de los recursos

Para consultar los detalles de un Deployment:

```bash
kubectl describe deployment api-usuarios -n tienda
```

Para consultar un StatefulSet:

```bash
kubectl describe statefulset postgres -n tienda
```

Para consultar un Service:

```bash
kubectl describe service postgres -n tienda
```

## 10. Recursos de los contenedores

Kubernetes permite establecer límites y solicitudes de recursos para controlar el consumo de CPU y memoria de los contenedores.

Los manifiestos de esta implementación contienen la configuración de recursos correspondiente a cada componente.

Los principales parámetros son:

| Parámetro | Descripción |
|---|---|
| requests.cpu | CPU solicitada para programar el contenedor |
| requests.memory | Memoria solicitada para programar el contenedor |
| limits.cpu | Límite máximo de CPU permitido |
| limits.memory | Límite máximo de memoria permitido |

Para consultar los recursos definidos en los Pods:

```bash
kubectl describe pods -n tienda
```

Para consultar el consumo actual, si Metrics Server está instalado y disponible:

```bash
kubectl top pods -n tienda
```

Para consultar el consumo de los nodos:

```bash
kubectl top nodes
```

Si los comandos `kubectl top` no muestran información, se debe comprobar que Metrics Server esté habilitado:

```bash
minikube addons list
```

Si no está habilitado, se puede activar con:

```bash
minikube addons enable metrics-server
```

Después de habilitarlo, puede ser necesario esperar unos minutos para que se recopilen las métricas.

## 11. Acceso al frontend

El frontend Angular se ejecuta dentro de Kubernetes mediante el Deployment `frontend-tienda`.

El Service `frontend-tienda` expone el puerto 80 y permite acceder a la aplicación.

Para obtener la URL de acceso mediante Minikube:

```bash
minikube service frontend-tienda -n tienda --url
```

El comando devuelve una dirección local que puede abrirse desde el navegador.

También se puede consultar el Service:

```bash
kubectl get service frontend-tienda -n tienda
```

El frontend utiliza Nginx para servir la aplicación Angular y gestionar las solicitudes HTTP.

## 12. Servidor web del frontend mediante Nginx

El frontend Angular está desplegado mediante una imagen que utiliza Nginx como servidor web.

Nginx se encarga de servir los archivos estáticos generados por Angular y permitir que los usuarios accedan a la aplicación desde el navegador.

La configuración de Nginx forma parte de la imagen del frontend.

El Service `frontend-tienda` permite acceder al servidor mediante el puerto 80.

Para revisar los logs de Nginx:

```bash
kubectl logs deployment/frontend-tienda -n tienda
```

Para comprobar que el Deployment está disponible:

```bash
kubectl rollout status deployment/frontend-tienda -n tienda
```

Para consultar el Service:

```bash
kubectl describe service frontend-tienda -n tienda
```

La comunicación entre los microservicios se realiza mediante los Services internos de Kubernetes. Por ello, las APIs utilizan nombres DNS como `api-usuarios`, `api-productos` y `api-pedidos`, en lugar de direcciones IP de Pods.

## 13. Solución de problemas frecuentes

Esta sección contiene comandos para diagnosticar los problemas más comunes durante el despliegue y la ejecución de la aplicación.

### 13.1. Un Pod permanece en estado Pending

Consultar el estado y los eventos del Pod:

```bash
kubectl get pods -n tienda
kubectl describe pod NOMBRE_DEL_POD -n tienda
kubectl get events -n tienda --sort-by='.lastTimestamp'
```

Algunas causas posibles son:

- Recursos insuficientes de CPU o memoria.
- Problemas con los PersistentVolumeClaims.
- Restricciones de programación del nodo.
- Volúmenes que todavía no están disponibles.

### 13.2. Un Pod permanece en estado CrashLoopBackOff

Consultar los logs:

```bash
kubectl logs NOMBRE_DEL_POD -n tienda
```

Si el contenedor se reinició, consultar los logs anteriores:

```bash
kubectl logs NOMBRE_DEL_POD -n tienda --previous
```

También se pueden revisar los eventos y la configuración del contenedor:

```bash
kubectl describe pod NOMBRE_DEL_POD -n tienda
```

Algunas causas posibles son:

- Variables de entorno incorrectas.
- Credenciales inválidas.
- Problemas de conexión con las bases de datos.
- Errores durante el inicio de la aplicación.
- Dependencias o configuraciones faltantes.

### 13.3. Error al conectarse a PostgreSQL

Comprobar el estado del StatefulSet:

```bash
kubectl get statefulset postgres -n tienda
kubectl get pods -n tienda -l app=postgres
```

Comprobar el Service:

```bash
kubectl get service postgres -n tienda
```

Consultar los logs:

```bash
kubectl logs statefulset/postgres -n tienda
```

Las APIs que utilizan PostgreSQL deben conectarse mediante:

```text
DB_HOST=postgres
DB_PORT=5432
```

También se deben comprobar el nombre de la base de datos, el usuario y la contraseña configurados para cada microservicio.

### 13.4. Error al conectarse a MongoDB

Comprobar el estado del StatefulSet:

```bash
kubectl get statefulset mongodb -n tienda
kubectl get pods -n tienda -l app=mongodb
```

Comprobar el Service:

```bash
kubectl get service mongodb -n tienda
```

Consultar los logs:

```bash
kubectl logs statefulset/mongodb -n tienda
```

La API de reseñas debe utilizar:

```text
MONGO_HOST=mongodb
MONGO_PORT=27017
MONGO_DB=resenas_db
MONGO_USER=resenas_user
```

También se deben comprobar las credenciales y la configuración de conexión.

### 13.5. Error por Secret o ConfigMap inexistente

Comprobar los ConfigMaps:

```bash
kubectl get configmaps -n tienda
```

Comprobar el Secret:

```bash
kubectl get secret tienda-secretos -n tienda
```

Si el Secret no existe, crearlo siguiendo las instrucciones de la sección 6.6.

Si falta un ConfigMap, comprobar que se haya aplicado el manifiesto correspondiente:

```bash
kubectl apply -f kubernetes/02-api-usuarios.yaml
```

Se debe aplicar el manifiesto específico del componente que presenta el problema.

No se deben imprimir ni compartir los valores de las credenciales para realizar estas comprobaciones.

### 13.6. El frontend no puede acceder a la aplicación

Comprobar el estado del Deployment:

```bash
kubectl get deployment frontend-tienda -n tienda
```

Comprobar el Service:

```bash
kubectl get service frontend-tienda -n tienda
```

Consultar los logs:

```bash
kubectl logs deployment/frontend-tienda -n tienda
```

Obtener nuevamente la URL de acceso:

```bash
minikube service frontend-tienda -n tienda --url
```

Si el problema está relacionado con una imagen desactualizada, se debe reconstruir la imagen, cargarla en Minikube y actualizar el Deployment de acuerdo con el procedimiento de la sección 7.

## 14. Estado del despliegue y mantenimiento

### 14.1. Estado de la implementación

La implementación utiliza Kubernetes mediante Minikube para administrar los componentes de Tienda Microservicios.

El estado verificado durante el desarrollo incluye:

| Recurso | Cantidad |
|---|---:|
| Namespace | 1 |
| StatefulSets de bases de datos | 2 |
| Deployments de aplicación | 9 |
| APIs | 8 |
| Frontend | 1 |
| Motores de bases de datos | 2 |
| PersistentVolumeClaims | 2 |

Los dos StatefulSets corresponden a PostgreSQL y MongoDB.

Los nueve Deployments corresponden a las ocho APIs y al frontend Angular.

Las bases de datos utilizan almacenamiento persistente y los microservicios se comunican mediante Services internos de Kubernetes.

### 14.2. Actualización de imágenes

Cuando se realizan modificaciones en el código de una API o del frontend, es necesario reconstruir la imagen correspondiente.

Por ejemplo, para actualizar la API de usuarios:

```bash
docker compose build api-usuarios
```

Cargar la nueva imagen en Minikube:

```bash
minikube image load tienda-microservicios-api-usuarios:latest
```

Reiniciar el Deployment para que se creen nuevos Pods:

```bash
kubectl rollout restart deployment/api-usuarios -n tienda
```

Comprobar que la actualización termine correctamente:

```bash
kubectl rollout status deployment/api-usuarios -n tienda
```

Para actualizar otro componente, se debe utilizar el nombre de su servicio y la imagen correspondiente.

**Nota:** los manifiestos utilizan la etiqueta `latest` y una política de descarga de imágenes que permite utilizar las imágenes locales. Se debe cargar la nueva imagen en Minikube antes de reiniciar el Deployment.

### 14.3. Diferencia entre Docker Compose y Kubernetes

En este proyecto, Docker Compose y Kubernetes tienen responsabilidades diferentes.

| Herramienta | Responsabilidad |
|---|---|
| Docker | Construcción y administración de imágenes de contenedores |
| Docker Compose | Construcción de las imágenes mediante `docker compose build` |
| Minikube | Ejecución local del clúster de Kubernetes |
| Kubernetes | Orquestación de APIs, frontend y bases de datos |
| kubectl | Administración y consulta de los recursos del clúster |

Las bases de datos PostgreSQL y MongoDB se ejecutan dentro de Kubernetes mediante StatefulSets.

Las APIs y el frontend se ejecutan mediante Deployments.

Los Services permiten la comunicación interna entre los componentes, mientras que los PersistentVolumeClaims conservan la información de las bases de datos.

Por lo tanto, Docker Compose no se utiliza para ejecutar las bases de datos del entorno Kubernetes.

### 14.4. Consideraciones para el mantenimiento

Para mantener el entorno en funcionamiento se recomienda:

- Comprobar periódicamente el estado de los Pods y Deployments.
- Revisar los logs cuando algún componente presente errores.
- Verificar que los PersistentVolumeClaims permanezcan en estado `Bound`.
- Mantener actualizadas las imágenes de las APIs y del frontend.
- No compartir ni subir credenciales al repositorio.
- Realizar respaldos de las bases de datos antes de efectuar cambios importantes.
- Evitar eliminar los PVC durante las tareas habituales de mantenimiento.

**Advertencia sobre los datos:** eliminar un Pod de PostgreSQL o MongoDB no equivale a eliminar su almacenamiento persistente. Sin embargo, eliminar los PVC o el namespace completo puede provocar la pérdida de los datos, dependiendo de la configuración de almacenamiento. Antes de realizar una eliminación, se deben generar y verificar respaldos.

---

## 15. Conclusión

La implementación permite ejecutar Tienda Microservicios en un entorno Kubernetes local mediante Minikube.

La arquitectura separa las ocho APIs, el frontend y los motores de bases de datos en recursos independientes. Esto permite administrar cada componente de manera individual y facilita las tareas de monitoreo, actualización y mantenimiento.

El uso de Services proporciona comunicación interna mediante DNS, los ConfigMaps permiten administrar la configuración de los componentes y los Secrets protegen las credenciales. Finalmente, los StatefulSets y PersistentVolumeClaims permiten mantener el almacenamiento de PostgreSQL y MongoDB de forma persistente.
