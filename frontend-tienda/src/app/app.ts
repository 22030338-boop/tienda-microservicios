import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  ApiService,
  Producto,
  Usuario,
  Carrito,
  ArticuloCarrito,
  Inventario,
  Resena,
  ResenasRespuesta,
  CotizacionEnvio,
  Categoria,
  DatosProducto,
  Pedido,
  Envio,
  EstadoEnvio
} from './core/services/api.service';

interface ProductoTienda extends Producto {
  stock: number;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {

  vista: 'login' | 'registro' = 'login';

  email = '';
  password = '';
  nombre = '';
  confirmarPassword = '';

  mensaje = '';
  error = '';
  cargando = false;

  productos: ProductoTienda[] = [];
  autenticado = false;
  usuario: Usuario | null = null;

  // ADMINISTRACIÓN DE PRODUCTOS
  mostrarPanelAdmin = false;
  vistaAdmin: 'productos' | 'usuarios' | 'categorias' | 'pedidos' | 'envios' = 'productos';
  pedidosAdmin: Pedido[] = [];
  cargandoPedidos = false;
  errorPedidos = '';
  pedidoSeleccionadoAdmin: Pedido | null = null;

  // ADMINISTRACIÓN DE ENVÍOS
  enviosAdmin: Envio[] = [];
  cargandoEnvios = false;
  envioActualizandoId: number | null = null;
  errorEnvios = '';
  mensajeEnvios = '';

  usuariosAdmin: Usuario[] = [];
  cargandoUsuarios = false;
  errorUsuarios = '';
  mensajeUsuarios = '';
  categorias: Categoria[] = [];
  cargandoCategorias = false;
  errorCategorias = '';
  mensajeCategorias = '';
  categoriaEditandoId: number | null = null;

  formularioCategoria = {
    nombre: '',
    descripcion: ''
  };

  cargandoAdmin = false;
  errorAdmin = '';
  mensajeAdmin = '';
  productoEditandoId: number | null = null;

  formularioProducto: DatosProducto = {
    nombre: '',
    descripcion: '',
    precio: 0,
    categoria_id: null
  };

  existenciasProducto = 0;

  carrito: Carrito | null = null;
  mostrarCarrito = false;
  procesandoCarrito = false;
  errorCarrito = '';

  // COTIZACIÓN DE ENVÍO Y PAGO
  zonaEnvio: 'local' | 'regional' | 'nacional' = 'local';
  pesoPaquete = 1;
  cotizacionEnvio: CotizacionEnvio | null = null;
  cotizandoEnvio = false;
  errorEnvio = '';
  metodoPago: 'tarjeta' | 'paypal' | 'transferencia' | 'oxxo' = 'tarjeta';

  // DATOS DE ENTREGA
  destinatarioEnvio = '';
  direccionEnvio = '';
  ciudadEnvio = '';

  // PROCESO DE COMPRA
  procesandoCompra = false;
  errorCompra = '';
  mensajeCompra = '';
  numeroSeguimiento = '';
  fechaEntregaEstimada = '';

  pedidoPendientePagoId: number | null = null;
  pedidoPagadoPendienteEnvioId: number | null = null;
  montoPedidoPendiente = 0;

  // DETALLE Y RESEÑAS
  productoSeleccionado: ProductoTienda | null = null;
  resenas: Resena[] = [];
  promedioResenas = 0;
  totalResenas = 0;
  cargandoResenas = false;
  enviandoResena = false;
  calificacionNueva = 5;
  comentarioNuevo = '';
  mensajeResena = '';
  errorResena = '';

  constructor(
    private api: ApiService,
    private cdr: ChangeDetectorRef
  ) {}

  actualizarVista(): void {
    this.cdr.markForCheck();
  }

  get esAdministrador(): boolean {
    return this.usuario?.rol === 'administrador';
  }

  private clavePedidoPagadoPendienteEnvio(): string | null {
    if (!this.usuario) return null;

    return `tienda_pedido_pagado_pendiente_envio_${this.usuario.id}`;
  }

  private guardarPedidoPagadoPendienteEnvio(): void {
    const clave = this.clavePedidoPagadoPendienteEnvio();

    if (!clave || !this.pedidoPagadoPendienteEnvioId) return;

    const datosPendientes = {
      pedidoId: this.pedidoPagadoPendienteEnvioId,
      destinatario: this.destinatarioEnvio.trim(),
      direccion: this.direccionEnvio.trim(),
      ciudad: this.ciudadEnvio.trim(),
      zona: this.zonaEnvio,
      peso: this.pesoPaquete
    };

    localStorage.setItem(
      clave,
      JSON.stringify(datosPendientes)
    );
  }

  private restaurarPedidoPagadoPendienteEnvio(): void {
    const clave = this.clavePedidoPagadoPendienteEnvio();

    this.pedidoPagadoPendienteEnvioId = null;

    if (!clave) return;

    const guardado = localStorage.getItem(clave);

    if (!guardado) return;

    let registro: any;

    try {
      registro = JSON.parse(guardado);
    } catch {
      // Compatibilidad con el formato anterior: solo guardaba el ID.
      registro = Number(guardado);
    }

    const pedidoId = Number(
      typeof registro === 'number'
        ? registro
        : registro?.pedidoId
    );

    if (!Number.isSafeInteger(pedidoId) || pedidoId <= 0) {
      localStorage.removeItem(clave);
      return;
    }

    this.pedidoPagadoPendienteEnvioId = pedidoId;

    // Restaurar los datos de entrega guardados junto al pedido.
    if (registro && typeof registro === 'object') {
      this.destinatarioEnvio =
        typeof registro.destinatario === 'string'
          ? registro.destinatario
          : '';

      this.direccionEnvio =
        typeof registro.direccion === 'string'
          ? registro.direccion
          : '';

      this.ciudadEnvio =
        typeof registro.ciudad === 'string'
          ? registro.ciudad
          : '';

      if (
        registro.zona === 'local' ||
        registro.zona === 'regional' ||
        registro.zona === 'nacional'
      ) {
        this.zonaEnvio = registro.zona;
      }

      const peso = Number(registro.peso);

      if (Number.isFinite(peso) && peso > 0 && peso <= 100) {
        this.pesoPaquete = peso;
      }
    }

    this.mensajeCompra =
      `El pedido #${pedidoId} ya está pagado. ` +
      'Vamos a verificar su envío antes de realizar otra operación.';
  }

  private limpiarPedidoPagadoPendienteEnvio(): void {
    const clave = this.clavePedidoPagadoPendienteEnvio();

    if (clave) {
      localStorage.removeItem(clave);
    }

    this.pedidoPagadoPendienteEnvioId = null;
  }

  ngOnInit(): void {
    const token = localStorage.getItem('token');
    const usuarioGuardado = localStorage.getItem('usuario');

    if (token && usuarioGuardado) {
      try {
        this.usuario = JSON.parse(usuarioGuardado);
        this.autenticado = true;
        this.restaurarPedidoPagadoPendienteEnvio();

        this.cargarProductos();
        this.cargarCarrito();
      } catch {
        this.cerrarSesion();
      }
    }

    this.actualizarVista();
  }

  iniciarSesion(): void {
    this.error = '';
    this.mensaje = '';
    this.cargando = true;
    this.actualizarVista();

    this.api.login(this.email, this.password).subscribe({
      next: (respuesta) => {
        localStorage.setItem('token', respuesta.token);
        localStorage.setItem(
          'usuario',
          JSON.stringify(respuesta.usuario)
        );

        this.usuario = respuesta.usuario;
        this.autenticado = true;
        this.cargando = false;
        this.restaurarPedidoPagadoPendienteEnvio();

        this.cargarProductos();
        this.cargarCarrito();

        this.actualizarVista();
      },
      error: (err) => {
        this.error =
          err.error?.error || 'No se pudo iniciar sesión.';

        this.cargando = false;
        this.actualizarVista();
      }
    });
  }

  crearCuenta(): void {
    this.error = '';
    this.mensaje = '';

    if (this.password !== this.confirmarPassword) {
      this.error = 'Las contraseñas no coinciden.';
      this.actualizarVista();
      return;
    }

    if (this.password.length < 8) {
      this.error = 'La contraseña debe tener al menos 8 caracteres.';
      this.actualizarVista();
      return;
    }

    this.cargando = true;
    this.actualizarVista();

    this.api.registrar(
      this.nombre,
      this.email,
      this.password
    ).subscribe({
      next: () => {
        this.cargando = false;
        this.mensaje = '¡Cuenta creada! Ahora puedes iniciar sesión.';

        this.vista = 'login';
        this.nombre = '';
        this.password = '';
        this.confirmarPassword = '';

        this.actualizarVista();
      },
      error: (err) => {
        this.error =
          err.error?.errores
            ? Object.values(err.error.errores).flat().join(' ')
            : err.error?.message || 'No se pudo crear la cuenta.';

        this.cargando = false;
        this.actualizarVista();
      }
    });
  }

  cargarProductos(): void {
    this.api.obtenerProductos().subscribe({
      next: (respuesta) => {
        this.api.obtenerInventario().subscribe({
          next: (inventarioRespuesta) => {
            this.productos = respuesta.productos.map((producto) => {
              const existencia = inventarioRespuesta.inventario.find(
                (item: Inventario) =>
                  item.producto_id === producto.id
              );

              return {
                ...producto,
                stock: existencia?.existencias ?? 0
              };
            });

            this.actualizarVista();
          },
          error: () => {
            this.productos = respuesta.productos.map(producto => ({
              ...producto,
              stock: 0
            }));

            this.error = 'No se pudo consultar el inventario.';
            this.actualizarVista();
          }
        });
      },
      error: () => {
        this.error = 'No se pudieron cargar los productos.';
        this.actualizarVista();
      }
    });
  }

  cargarCarrito(): void {
    if (!this.usuario) return;

    this.api.obtenerCarrito(this.usuario.id).subscribe({
      next: (respuesta) => {
        this.carrito = respuesta;
        this.actualizarVista();
      },
      error: () => {
        this.errorCarrito = 'No se pudo cargar el carrito.';
        this.actualizarVista();
      }
    });
  }

  agregarAlCarrito(producto: ProductoTienda): void {
    if (!this.usuario || this.procesandoCarrito) return;

    const cantidadActual = this.cantidadEnCarrito(producto.id);

    if (cantidadActual >= producto.stock) {
      this.errorCarrito = 'No hay más existencias disponibles.';
      this.actualizarVista();
      return;
    }

    this.procesandoCarrito = true;
    this.errorCarrito = '';
    this.actualizarVista();

    this.api.agregarAlCarrito(
      this.usuario.id,
      producto.id,
      1
    ).subscribe({
      next: (respuesta) => {
        // Actualizar directamente con la respuesta del servidor.
        this.carrito = respuesta.carrito;
        this.procesandoCarrito = false;
        this.actualizarVista();
      },
      error: (err) => {
        this.errorCarrito =
          err.error?.error || 'No se pudo agregar el producto.';

        this.procesandoCarrito = false;
        this.actualizarVista();
      }
    });
  }

  cambiarCantidad(item: ArticuloCarrito, cantidad: number): void {
    if (!this.usuario || this.procesandoCarrito) return;
    if (cantidad < 1) return;

    const producto = this.productos.find(
      p => p.id === item.producto_id
    );

    if (producto && cantidad > producto.stock) {
      this.errorCarrito =
        'La cantidad supera las existencias disponibles.';

      this.actualizarVista();
      return;
    }

    this.procesandoCarrito = true;
    this.errorCarrito = '';
    this.actualizarVista();

    this.api.actualizarCantidadCarrito(
      this.usuario.id,
      item.producto_id,
      cantidad
    ).subscribe({
      next: () => {
        this.cargarCarrito();
        this.procesandoCarrito = false;
        this.actualizarVista();
      },
      error: (err) => {
        this.errorCarrito =
          err.error?.error || 'No se pudo actualizar la cantidad.';

        this.procesandoCarrito = false;
        this.actualizarVista();
      }
    });
  }

  eliminarDelCarrito(productoId: number): void {
    if (!this.usuario || this.procesandoCarrito) return;

    this.procesandoCarrito = true;
    this.errorCarrito = '';
    this.actualizarVista();

    this.api.eliminarDelCarrito(
      this.usuario.id,
      productoId
    ).subscribe({
      next: () => {
        this.cargarCarrito();
        this.procesandoCarrito = false;
        this.actualizarVista();
      },
      error: (err) => {
        this.errorCarrito =
          err.error?.error || 'No se pudo eliminar el producto.';

        this.procesandoCarrito = false;
        this.actualizarVista();
      }
    });
  }

  vaciarCarrito(): void {
    if (!this.usuario || this.procesandoCarrito) return;

    this.procesandoCarrito = true;
    this.errorCarrito = '';
    this.actualizarVista();

    this.api.vaciarCarrito(this.usuario.id).subscribe({
      next: () => {
        this.cargarCarrito();
        this.procesandoCarrito = false;
        this.actualizarVista();
      },
      error: (err) => {
        this.errorCarrito =
          err.error?.error || 'No se pudo vaciar el carrito.';

        this.procesandoCarrito = false;
        this.actualizarVista();
      }
    });
  }

  cotizarEnvio(): void {
    if (!this.carrito || this.carrito.productos.length === 0 || this.cotizandoEnvio) {
      return;
    }

    if (!Number.isFinite(this.pesoPaquete) || this.pesoPaquete <= 0 || this.pesoPaquete > 100) {
      this.errorEnvio = 'El peso debe ser mayor que 0 y no superar los 100 kg.';
      this.cotizacionEnvio = null;
      this.actualizarVista();
      return;
    }

    this.cotizandoEnvio = true;
    this.errorEnvio = '';
    this.cotizacionEnvio = null;
    this.actualizarVista();

    this.api.cotizarEnvio(this.zonaEnvio, this.pesoPaquete).subscribe({
      next: (respuesta) => {
        this.cotizacionEnvio = respuesta.cotizacion;
        this.cotizandoEnvio = false;
        this.actualizarVista();
      },
      error: (err) => {
        this.errorEnvio =
          err.error?.detail || err.error?.error ||
          'No se pudo calcular el costo del envío.';
        this.cotizandoEnvio = false;
        this.actualizarVista();
      }
    });
  }

  // ==========================================
  // PROCESAR COMPRA
  // ==========================================

  procesarCompra(): void {
    if (this.procesandoCompra) return;

    this.errorCompra = '';
    this.mensajeCompra = '';

    if (!this.usuario) {
      this.errorCompra = 'Debes iniciar sesión para comprar.';
      this.actualizarVista();
      return;
    }

    // Un pedido pagado pendiente se recupera antes de validar
    // carrito, cotización o datos de entrega.
    if (this.pedidoPagadoPendienteEnvioId) {
      this.procesandoCompra = true;
      this.actualizarVista();
      this.registrarEnvioPendiente();
      return;
    }

    if (!this.carrito || this.carrito.productos.length === 0) {
      this.errorCompra = 'Tu carrito está vacío.';
      this.actualizarVista();
      return;
    }

    if (!this.cotizacionEnvio) {
      this.errorCompra = 'Primero debes calcular el costo del envío.';
      this.actualizarVista();
      return;
    }

    if (
      this.destinatarioEnvio.trim().length < 2 ||
      this.direccionEnvio.trim().length < 5 ||
      this.ciudadEnvio.trim().length < 2
    ) {
      this.errorCompra = 'Completa correctamente los datos de entrega.';
      this.actualizarVista();
      return;
    }

    this.procesandoCompra = true;
    this.actualizarVista();

    // Si existe un pedido pendiente de pago, no crear otro pedido.
    if (this.pedidoPendientePagoId) {
      this.pagarPedidoPendiente();
      return;
    }

    // Crear un pedido nuevo solamente si no hay uno pendiente.
    this.api.crearPedido(
      this.usuario.id,
      this.direccionEnvio.trim(),
      this.cotizacionEnvio.costo
    ).subscribe({
      next: (respuesta) => {
        const pedidoId = Number(
          respuesta?.id ??
          respuesta?.pedido?.id ??
          respuesta?.pedido_id
        );

        if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
          this.procesandoCompra = false;
          this.errorCompra =
            'El servidor creó una respuesta inesperada para el pedido. ' +
            'No vuelvas a comprar hasta verificarlo.';
          this.actualizarVista();
          return;
        }

        this.pedidoPendientePagoId = pedidoId;
        this.montoPedidoPendiente =
          this.totalCarrito + this.cotizacionEnvio!.costo;

        this.pagarPedidoPendiente();
      },
      error: (err) => {
        this.procesandoCompra = false;
        this.errorCompra =
          err.error?.error ||
          'No se pudo crear el pedido. Revisa tu carrito e inténtalo nuevamente.';
        this.actualizarVista();
      }
    });
  }

  private pagarPedidoPendiente(): void {
    const pedidoId = this.pedidoPendientePagoId;

    if (!pedidoId) {
      this.procesandoCompra = false;
      this.actualizarVista();
      return;
    }

    this.api.procesarPago(
      pedidoId,
      this.montoPedidoPendiente,
      this.metodoPago
    ).subscribe({
      next: (pago) => {
        if (pago.estado !== 'aprobado') {
          this.procesandoCompra = false;
          this.errorCompra =
            pago.motivo || 'El pago fue rechazado. Puedes intentar nuevamente.';
          this.actualizarVista();
          return;
        }

        this.pedidoPendientePagoId = null;
        this.pedidoPagadoPendienteEnvioId = pedidoId;
        this.guardarPedidoPagadoPendienteEnvio();

        this.registrarEnvioPendiente();
      },
      error: (err) => {
        this.procesandoCompra = false;
        this.errorCompra =
          err.error?.error ||
          'No se pudo confirmar el pago. Revisa el estado del pedido antes de volver a intentarlo.';
        this.actualizarVista();
      }
    });
  }

  private registrarEnvioPendiente(): void {
    const pedidoId = this.pedidoPagadoPendienteEnvioId;

    if (!pedidoId) {
      this.procesandoCompra = false;
      this.actualizarVista();
      return;
    }

    // Primero verificar si el envío ya fue creado anteriormente.
    this.api.obtenerEnvioPorPedido(pedidoId).subscribe({
      next: (respuesta) => {
        if (!respuesta?.envio) {
          this.procesandoCompra = false;
          this.errorCompra =
            'La consulta no devolvió información del envío. ' +
            'No se intentó crear otro registro.';
          this.actualizarVista();
          return;
        }

        this.finalizarEnvioPedido(respuesta.envio, pedidoId);
      },
      error: (err) => {
        if (err.status === 404) {
          // Solo un 404 permite continuar al intento de registro.
          this.crearEnvioPendiente(pedidoId);
          return;
        }

        this.procesandoCompra = false;
        this.errorCompra =
          err.error?.detail ||
          err.error?.error ||
          'No se pudo verificar si el envío ya existe. ' +
          'No se intentó crear otro registro.';
        this.actualizarVista();
      }
    });
  }

  private crearEnvioPendiente(pedidoId: number): void {
    if (
      this.destinatarioEnvio.trim().length < 2 ||
      this.direccionEnvio.trim().length < 5 ||
      this.ciudadEnvio.trim().length < 2
    ) {
      this.procesandoCompra = false;
      this.errorCompra =
        'El pedido ya está pagado, pero no existe un envío registrado. ' +
        'Completa nuevamente el destinatario, la dirección y la ciudad ' +
        'para poder registrar el envío. No necesitas volver a pagar.';
      this.actualizarVista();
      return;
    }

    if (
      !Number.isFinite(this.pesoPaquete) ||
      this.pesoPaquete <= 0 ||
      this.pesoPaquete > 100
    ) {
      this.procesandoCompra = false;
      this.errorCompra =
        'Indica un peso válido, mayor que 0 y no superior a 100 kg.';
      this.actualizarVista();
      return;
    }

    this.api.crearEnvio({
      pedido_id: pedidoId,
      destinatario: this.destinatarioEnvio.trim(),
      direccion: this.direccionEnvio.trim(),
      ciudad: this.ciudadEnvio.trim(),
      zona: this.zonaEnvio,
      peso_kg: this.pesoPaquete
    }).subscribe({
      next: (respuesta) => {
        if (!respuesta?.envio) {
          this.procesandoCompra = false;
          this.errorCompra =
            'El servidor respondió sin los datos del envío. ' +
            'Verifica el pedido antes de volver a intentarlo.';
          this.actualizarVista();
          return;
        }

        this.finalizarEnvioPedido(respuesta.envio, pedidoId);
      },
      error: (err) => {
        if (err.status === 409) {
          // Puede existir un envío creado por una petición anterior.
          // Consultar una vez; nunca repetir el POST automáticamente.
          this.api.obtenerEnvioPorPedido(pedidoId).subscribe({
            next: (respuesta) => {
              if (respuesta?.envio) {
                this.finalizarEnvioPedido(respuesta.envio, pedidoId);
                return;
              }

              this.procesandoCompra = false;
              this.errorCompra =
                'El servidor indicó un conflicto, pero no devolvió el envío. ' +
                'El pedido sigue marcado para revisión; no se repitió el registro.';
              this.actualizarVista();
            },
            error: () => {
              this.procesandoCompra = false;
              this.errorCompra =
                'El servidor indicó que el envío podría existir, pero no fue ' +
                'posible recuperarlo. No se repitió el registro.';
              this.actualizarVista();
            }
          });
          return;
        }

        this.procesandoCompra = false;
        this.errorCompra =
          err.error?.detail ||
          err.error?.error ||
          'El pedido está pagado, pero no se pudo registrar el envío. ' +
          'Puedes verificarlo nuevamente sin volver a pagar.';
        this.actualizarVista();
      }
    });
  }

  private finalizarEnvioPedido(envio: Envio, pedidoId: number): void {
    this.numeroSeguimiento = envio.numero_seguimiento || '';
    this.fechaEntregaEstimada = envio.fecha_estimada_entrega || '';

    this.limpiarPedidoPagadoPendienteEnvio();
    this.procesandoCompra = false;

    this.mensajeCompra =
      `¡Compra completada! Pedido #${pedidoId}. ` +
      `Número de seguimiento: ${this.numeroSeguimiento || 'registrado'}.`;

    // Mantener el comportamiento anterior: vaciar el carrito
    // únicamente después de confirmar que el envío existe.
    if (this.usuario) {
      const usuarioId = this.usuario.id;

      this.api.vaciarCarrito(usuarioId).subscribe({
        next: () => {
          if (this.usuario?.id === usuarioId) {
            this.carrito = {
              usuario_id: usuarioId,
              productos: [],
              total: 0
            };
          }

          this.cotizacionEnvio = null;
          this.actualizarVista();
        },
        error: () => {
          this.errorCompra =
            'El pedido y el envío están registrados, pero no se pudo vaciar el carrito.';
          this.actualizarVista();
        }
      });
    }

    this.actualizarVista();
  }

  cantidadEnCarrito(productoId: number): number {
    return this.carrito?.productos.find(
      item => item.producto_id === productoId
    )?.cantidad ?? 0;
  }

  nombreProducto(productoId: number): string {
    return this.productos.find(
      producto => producto.id === productoId
    )?.nombre ?? `Producto #${productoId}`;
  }

  stockProducto(productoId: number): number {
    return this.productos.find(
      producto => producto.id === productoId
    )?.stock ?? 0;
  }

  get totalArticulos(): number {
    return this.carrito?.productos.reduce(
      (total, item) => total + item.cantidad,
      0
    ) ?? 0;
  }

  get totalCarrito(): number {
    return Number(this.carrito?.total ?? 0);
  }

  get totalConEnvio(): number {
    return this.totalCarrito + (this.cotizacionEnvio?.costo ?? 0);
  }

  // DETALLE DEL PRODUCTO Y RESEÑAS

  abrirDetalle(producto: ProductoTienda): void {
    this.productoSeleccionado = producto;
    this.resenas = [];
    this.promedioResenas = 0;
    this.totalResenas = 0;
    this.comentarioNuevo = '';
    this.calificacionNueva = 5;
    this.mensajeResena = '';
    this.errorResena = '';
    this.cargarResenas(producto.id);
  }

  cerrarDetalle(): void {
    this.productoSeleccionado = null;
    this.resenas = [];
    this.errorResena = '';
    this.mensajeResena = '';
  }

  cargarResenas(productoId: number): void {
    this.cargandoResenas = true;
    this.errorResena = '';
    this.actualizarVista();

    this.api.obtenerResenas(productoId).subscribe({
      next: (respuesta: ResenasRespuesta) => {
        this.resenas = respuesta.resenas;
        this.promedioResenas = respuesta.promedio;
        this.totalResenas = respuesta.total;
        this.cargandoResenas = false;
        this.actualizarVista();
      },
      error: () => {
        this.errorResena = 'No se pudieron cargar las reseñas.';
        this.cargandoResenas = false;
        this.actualizarVista();
      }
    });
  }

  publicarResena(): void {
    if (!this.productoSeleccionado || this.enviandoResena) return;

    const comentario = this.comentarioNuevo.trim();

    if (!comentario) {
      this.errorResena = 'Escribe un comentario antes de publicar.';
      return;
    }

    if (this.calificacionNueva < 1 || this.calificacionNueva > 5) {
      this.errorResena = 'Selecciona una calificación entre 1 y 5.';
      return;
    }

    this.enviandoResena = true;
    this.errorResena = '';
    this.mensajeResena = '';
    this.actualizarVista();

    this.api.crearResena(
      this.productoSeleccionado.id,
      this.calificacionNueva,
      comentario
    ).subscribe({
      next: () => {
        this.mensajeResena = '¡Tu reseña se publicó correctamente!';
        this.comentarioNuevo = '';
        this.calificacionNueva = 5;
        this.enviandoResena = false;
        this.cargarResenas(this.productoSeleccionado!.id);
        this.actualizarVista();
      },
      error: (err) => {
        this.errorResena =
          err.error?.error || 'No se pudo publicar la reseña.';

        this.enviandoResena = false;
        this.actualizarVista();
      }
    });
  }

  // ==========================================
  // ADMINISTRACIÓN DEL CATÁLOGO
  // ==========================================

  abrirPanelAdmin(): void {
    if (!this.esAdministrador) return;

    this.mostrarPanelAdmin = true;
    this.vistaAdmin = 'productos';
    this.mostrarCarrito = false;
    this.errorAdmin = '';
    this.mensajeAdmin = '';

    this.cargarCategorias();
    this.cargarProductos();
    this.actualizarVista();
  }

  volverAlCatalogo(): void {
    this.mostrarPanelAdmin = false;
    this.cancelarEdicionProducto();
    this.actualizarVista();
  }

  abrirGestionUsuarios(): void {
    if (!this.esAdministrador) return;

    this.vistaAdmin = 'usuarios';
    this.errorUsuarios = '';
    this.mensajeUsuarios = '';
    this.cargarUsuarios();
    this.actualizarVista();
  }

  cargarUsuarios(): void {
    if (!this.esAdministrador || this.cargandoUsuarios) return;

    this.cargandoUsuarios = true;
    this.errorUsuarios = '';
    this.api.obtenerUsuarios().subscribe({
      next: (respuesta) => {
        this.usuariosAdmin = (respuesta.usuarios ?? [])
          .filter(usuario => usuario.id !== this.usuario?.id);
        this.cargandoUsuarios = false;
        this.actualizarVista();
      },
      error: (err) => {
        this.cargandoUsuarios = false;
        this.errorUsuarios =
          err.error?.error || 'No se pudieron cargar los usuarios.';
        this.actualizarVista();
      }
    });
  }

  cambiarRolUsuario(usuario: Usuario): void {
    if (!this.esAdministrador || this.cargandoUsuarios) return;
    if (usuario.id === this.usuario?.id) return;

    const nuevoRol: 'cliente' | 'administrador' =
      usuario.rol === 'administrador' ? 'cliente' : 'administrador';

    const confirmar = window.confirm(
      `¿Cambiar el rol de ${usuario.nombre} a "${nuevoRol}"?`
    );

    if (!confirmar) return;

    this.cargandoUsuarios = true;
    this.errorUsuarios = '';
    this.mensajeUsuarios = '';
    this.api.actualizarRolUsuario(usuario.id, nuevoRol).subscribe({
      next: (respuesta) => {
        const indice = this.usuariosAdmin.findIndex(
          elemento => elemento.id === usuario.id
        );

        if (indice !== -1) {
          this.usuariosAdmin[indice] = respuesta.usuario;
        }

        this.mensajeUsuarios =
          respuesta.mensaje || 'Rol actualizado correctamente.';
        this.cargandoUsuarios = false;
        this.actualizarVista();
      },
      error: (err) => {
        this.cargandoUsuarios = false;
        this.errorUsuarios =
          err.error?.error ||
          err.error?.message ||
          'No se pudo actualizar el rol.';
        this.actualizarVista();
      }
    });
  }

  abrirGestionCategorias(): void {
    if (!this.esAdministrador) return;

    this.vistaAdmin = 'categorias';
    this.errorCategorias = '';
    this.mensajeCategorias = '';
    this.cargarCategorias();
    this.actualizarVista();
  }

  abrirGestionPedidos(): void {
    if (!this.esAdministrador) return;

    this.vistaAdmin = 'pedidos';
    this.pedidoSeleccionadoAdmin = null;
    this.errorPedidos = '';
    this.errorEnvios = '';
    this.mensajeEnvios = '';
    this.cargarPedidosAdmin();
    this.cargarEnviosAdmin();
    this.actualizarVista();
  }

  cargarPedidosAdmin(): void {
    if (!this.esAdministrador || this.cargandoPedidos) return;

    this.cargandoPedidos = true;
    this.errorPedidos = '';

    this.api.obtenerPedidosAdmin().subscribe({
      next: (pedidos) => {
        this.pedidosAdmin = pedidos ?? [];
        this.cargandoPedidos = false;

        if (this.pedidoSeleccionadoAdmin) {
          this.pedidoSeleccionadoAdmin =
            this.pedidosAdmin.find(
              pedido => pedido.id === this.pedidoSeleccionadoAdmin?.id
            ) ?? null;
        }

        this.actualizarVista();
      },
      error: (err) => {
        this.cargandoPedidos = false;
        this.errorPedidos =
          err.error?.error ||
          err.error?.message ||
          'No se pudieron cargar los pedidos.';
        this.actualizarVista();
      }
    });
  }

  abrirGestionEnvios(): void {
    if (!this.esAdministrador) return;

    this.vistaAdmin = 'envios';
    this.errorEnvios = '';
    this.mensajeEnvios = '';
    this.cargarEnviosAdmin();
    this.actualizarVista();
  }

  cargarEnviosAdmin(): void {
    if (!this.esAdministrador || this.cargandoEnvios) return;

    this.cargandoEnvios = true;
    this.errorEnvios = '';
    this.mensajeEnvios = '';

    this.api.obtenerEnviosAdmin().subscribe({
      next: (respuesta) => {
        this.enviosAdmin = respuesta.envios ?? [];
        this.cargandoEnvios = false;
        this.actualizarVista();
      },
      error: (err) => {
        this.cargandoEnvios = false;
        this.errorEnvios =
          err.error?.detail ||
          err.error?.error ||
          err.error?.message ||
          'No se pudieron cargar los envíos.';
        this.actualizarVista();
      }
    });
  }

  obtenerEnvioPedido(pedidoId: number): Envio | undefined {
    return this.enviosAdmin.find(
      envio => envio.pedido_id === pedidoId
    );
  }

  estadosSiguientesEnvio(estado: EstadoEnvio): EstadoEnvio[] {
    const transiciones: Record<EstadoEnvio, EstadoEnvio[]> = {
      pendiente: ['preparando', 'cancelado'],
      preparando: ['en_transito', 'cancelado'],
      en_transito: ['entregado'],
      entregado: [],
      cancelado: []
    };

    return transiciones[estado] ?? [];
  }

  actualizarEstadoEnvio(envio: Envio, nuevoEstado: EstadoEnvio): void {
    if (!this.esAdministrador) return;
    if (this.envioActualizandoId !== null) return;
    if (!this.estadosSiguientesEnvio(envio.estado).includes(nuevoEstado)) {
      return;
    }

    const confirmar = window.confirm(
      `¿Cambiar el estado del envío del pedido #${envio.pedido_id} ` +
      `de "${envio.estado}" a "${nuevoEstado}"?`
    );

    if (!confirmar) {
      this.actualizarVista();
      return;
    }

    this.envioActualizandoId = envio.id;
    this.errorEnvios = '';
    this.mensajeEnvios = '';

    this.api.actualizarEstadoEnvio(envio.id, nuevoEstado).subscribe({
      next: (respuesta) => {
        const indice = this.enviosAdmin.findIndex(
          elemento => elemento.id === envio.id
        );

        if (indice !== -1) {
          this.enviosAdmin[indice] = respuesta.envio;
        }

        this.envioActualizandoId = null;

        // Refrescar pedidos y envíos para mostrar la sincronización.
        this.cargarPedidosAdmin();
        this.cargarEnviosAdmin();

        this.mensajeEnvios =
          respuesta.mensaje || 'Estado del envío actualizado correctamente.';
        this.actualizarVista();
      },
      error: (err) => {
        this.errorEnvios =
          err.error?.detail ||
          err.error?.error ||
          err.error?.message ||
          'No se pudo actualizar el estado del envío.';

        this.envioActualizandoId = null;
        this.actualizarVista();
      }
    });
  }

  verDetallePedidoAdmin(pedido: Pedido): void {
    this.pedidoSeleccionadoAdmin =
      this.pedidoSeleccionadoAdmin?.id === pedido.id ? null : pedido;

    this.actualizarVista();
  }

  cargarCategorias(): void {
    if (this.cargandoCategorias) return;

    this.cargandoCategorias = true;
    this.errorCategorias = '';

    this.api.obtenerCategorias().subscribe({
      next: (respuesta) => {
        this.categorias = respuesta.categorias ?? [];
        this.cargandoCategorias = false;
        this.actualizarVista();
      },
      error: (err) => {
        this.cargandoCategorias = false;
        this.errorCategorias =
          err.error?.error || 'No se pudieron cargar las categorías.';
        this.actualizarVista();
      }
    });
  }

  nuevaCategoria(): void {
    this.categoriaEditandoId = null;
    this.formularioCategoria = {
      nombre: '',
      descripcion: ''
    };
    this.errorCategorias = '';
    this.mensajeCategorias = '';
    this.actualizarVista();
  }

  editarCategoria(categoria: Categoria): void {
    if (!this.esAdministrador) return;

    this.categoriaEditandoId = categoria.id;
    this.formularioCategoria = {
      nombre: categoria.nombre,
      descripcion: categoria.descripcion ?? ''
    };
    this.errorCategorias = '';
    this.mensajeCategorias = '';
    this.actualizarVista();
  }

  cancelarEdicionCategoria(): void {
    this.nuevaCategoria();
  }

  guardarCategoria(): void {
    if (!this.esAdministrador || this.cargandoCategorias) return;

    const nombre = this.formularioCategoria.nombre.trim();
    const descripcion = this.formularioCategoria.descripcion.trim();

    if (nombre.length < 2) {
      this.errorCategorias = 'El nombre debe tener al menos 2 caracteres.';
      this.actualizarVista();
      return;
    }

    const datos = {
      nombre,
      descripcion: descripcion || null
    };

    this.cargandoCategorias = true;
    this.errorCategorias = '';
    this.mensajeCategorias = '';

    const operacion = this.categoriaEditandoId
      ? this.api.actualizarCategoria(this.categoriaEditandoId, datos)
      : this.api.crearCategoria(datos);

    operacion.subscribe({
      next: (respuesta) => {
        this.cargandoCategorias = false;
        this.mensajeCategorias =
          respuesta.mensaje || 'Categoría guardada correctamente.';
        this.categoriaEditandoId = null;
        this.formularioCategoria = {
          nombre: '',
          descripcion: ''
        };
        this.cargarCategorias();
        this.cargarProductos();
        this.actualizarVista();
      },
      error: (err) => {
        this.cargandoCategorias = false;
        this.errorCategorias =
          err.error?.detalles?.nombre?.[0] ||
          err.error?.error ||
          err.error?.message ||
          'No se pudo guardar la categoría.';
        this.actualizarVista();
      }
    });
  }

  eliminarCategoria(categoria: Categoria): void {
    if (!this.esAdministrador || this.cargandoCategorias) return;

    const confirmar = window.confirm(
      `¿Deseas eliminar la categoría "${categoria.nombre}"?`
    );

    if (!confirmar) return;

    this.cargandoCategorias = true;
    this.errorCategorias = '';
    this.mensajeCategorias = '';

    this.api.eliminarCategoria(categoria.id).subscribe({
      next: (respuesta) => {
        this.cargandoCategorias = false;
        this.mensajeCategorias =
          respuesta.mensaje || 'Categoría eliminada correctamente.';

        if (this.categoriaEditandoId === categoria.id) {
          this.nuevaCategoria();
        }

        this.cargarCategorias();
        this.cargarProductos();
        this.actualizarVista();
      },
      error: (err) => {
        this.cargandoCategorias = false;
        this.errorCategorias =
          err.error?.error ||
          err.error?.message ||
          'No se pudo eliminar la categoría.';
        this.actualizarVista();
      }
    });
  }

  nuevoProducto(): void {
    this.productoEditandoId = null;
    this.formularioProducto = {
      nombre: '',
      descripcion: '',
      precio: 0,
      categoria_id: null
    };
    this.existenciasProducto = 0;
    this.errorAdmin = '';
    this.mensajeAdmin = '';
    this.actualizarVista();
  }

  editarProducto(producto: ProductoTienda): void {
    if (!this.esAdministrador) return;

    this.productoEditandoId = producto.id;
    this.formularioProducto = {
      nombre: producto.nombre,
      descripcion: producto.descripcion ?? '',
      precio: Number(producto.precio),
      categoria_id: producto.categoria_id
    };
    this.existenciasProducto = producto.stock;

    this.errorAdmin = '';
    this.mensajeAdmin = '';
    this.actualizarVista();
  }

  cancelarEdicionProducto(): void {
    this.nuevoProducto();
  }

  guardarProducto(): void {
    if (!this.esAdministrador || this.cargandoAdmin) return;

    const nombre = this.formularioProducto.nombre.trim();
    const descripcion = this.formularioProducto.descripcion?.trim() ?? '';
    const precio = Number(this.formularioProducto.precio);
    const existencias = Number(this.existenciasProducto);
    const idEditando = this.productoEditandoId;

    if (nombre.length < 2) {
      this.errorAdmin = 'El nombre debe tener al menos 2 caracteres.';
      this.actualizarVista();
      return;
    }

    if (!Number.isFinite(precio) || precio < 0) {
      this.errorAdmin = 'Introduce un precio válido.';
      this.actualizarVista();
      return;
    }

    if (!Number.isSafeInteger(existencias) || existencias < 0) {
      this.errorAdmin = 'Las existencias deben ser un número entero mayor o igual a cero.';
      this.actualizarVista();
      return;
    }

    const datos: DatosProducto = {
      nombre,
      descripcion,
      precio,
      categoria_id: this.formularioProducto.categoria_id
        ? Number(this.formularioProducto.categoria_id)
        : null
    };

    this.cargandoAdmin = true;
    this.errorAdmin = '';
    this.mensajeAdmin = '';
    this.actualizarVista();

    const finalizar = (mensaje: string) => {
      this.cargandoAdmin = false;
      this.nuevoProducto();
      this.mensajeAdmin = mensaje;
      this.cargarProductos();
      this.actualizarVista();
    };

    const mostrarError = (err: any, mensaje: string) => {
      this.cargandoAdmin = false;
      this.errorAdmin = err.error?.message || err.error?.error || mensaje;
      this.actualizarVista();
    };

    if (idEditando !== null) {
      this.api.actualizarProducto(idEditando, datos).subscribe({
        next: () => {
          this.api.actualizarInventario(idEditando, existencias).subscribe({
            next: () => finalizar('Producto y existencias actualizados correctamente.'),
            error: (err) => {
              if (err.status === 404) {
                this.api.registrarInventario(idEditando, existencias).subscribe({
                  next: () => finalizar('Producto actualizado e inventario registrado correctamente.'),
                  error: (errorRegistro) => mostrarError(
                    errorRegistro,
                    'El producto se actualizó, pero no se pudo registrar su inventario.'
                  )
                });
                return;
              }

              mostrarError(
                err,
                'El producto se actualizó, pero no se pudieron actualizar sus existencias.'
              );
            }
          });
        },
        error: (err) => mostrarError(err, 'No se pudo actualizar el producto.')
      });
      return;
    }

    this.api.crearProducto(datos).subscribe({
      next: (respuesta) => {
        if (!respuesta.id) {
          this.cargandoAdmin = false;
          this.errorAdmin = 'El producto se creó, pero no se recibió su identificador.';
          this.actualizarVista();
          return;
        }

        this.api.registrarInventario(respuesta.id, existencias).subscribe({
          next: () => finalizar('Producto y existencias registrados correctamente.'),
          error: (err) => mostrarError(
            err,
            'El producto se creó, pero no se pudieron registrar sus existencias. Revisa el inventario antes de volver a registrar el producto.'
          )
        });
      },
      error: (err) => mostrarError(err, 'No se pudo registrar el producto.')
    });
  }

  eliminarProducto(producto: ProductoTienda): void {
    if (!this.esAdministrador || this.cargandoAdmin) return;

    const confirmar = window.confirm(
      `¿Deseas retirar "${producto.nombre}" del catálogo?`
    );

    if (!confirmar) return;

    this.cargandoAdmin = true;
    this.errorAdmin = '';
    this.mensajeAdmin = '';
    this.actualizarVista();

    this.api.eliminarProducto(producto.id).subscribe({
      next: (respuesta) => {
        this.cargandoAdmin = false;
        this.mensajeAdmin =
          respuesta.mensaje || 'Producto retirado del catálogo.';

        if (this.productoEditandoId === producto.id) {
          this.nuevoProducto();
        }

        this.cargarProductos();
        this.actualizarVista();
      },
      error: (err) => {
        this.cargandoAdmin = false;
        this.errorAdmin =
          err.error?.message ||
          err.error?.error ||
          'No se pudo retirar el producto.';

        this.actualizarVista();
      }
    });
  }

  cerrarSesion(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');

    this.autenticado = false;
    this.usuario = null;
    this.mostrarPanelAdmin = false;
    this.vistaAdmin = 'productos';
    this.usuariosAdmin = [];
    this.cargandoUsuarios = false;
    this.errorUsuarios = '';
    this.mensajeUsuarios = '';
    this.productos = [];
    this.carrito = null;
    this.mostrarCarrito = false;
    this.procesandoCarrito = false;
    this.cerrarDetalle();

    this.email = '';
    this.password = '';
    this.nombre = '';
    this.confirmarPassword = '';

    this.vista = 'login';
    this.error = '';
    this.errorCarrito = '';
    this.cotizacionEnvio = null;
    this.errorEnvio = '';
    this.cotizandoEnvio = false;
    this.mensaje = '';

    this.destinatarioEnvio = '';
    this.direccionEnvio = '';
    this.ciudadEnvio = '';
    this.errorCompra = '';
    this.mensajeCompra = '';
    this.numeroSeguimiento = '';
    this.fechaEntregaEstimada = '';
    this.pedidoPendientePagoId = null;
    this.pedidoPagadoPendienteEnvioId = null;
    this.montoPedidoPendiente = 0;

    this.actualizarVista();
  }
}
