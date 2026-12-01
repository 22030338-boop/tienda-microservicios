import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  rol: string;
}

export interface Producto {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  categoria_id: number | null;
  categoria: string | null;
}

export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string | null;
}

export interface DatosProducto {
  nombre: string;
  descripcion: string | null;
  precio: number;
  categoria_id: number | null;
}

export interface Inventario {
  producto_id: number;
  existencias: number;
  actualizado_en?: string;
}

export interface StockProducto {
  producto_id: number;
  stock: number;
}

export interface ArticuloCarrito {
  producto_id: number;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

export interface Carrito {
  usuario_id: number;
  productos: ArticuloCarrito[];
  total: number;
}

export interface ProductoPedido {
  producto_id: number;
  nombre: string;
  cantidad: number;
  precio: number;
}

export interface Pedido {
  id: number;
  usuario_id: number;
  productos: ProductoPedido[];
  direccion: string | null;
  subtotal: number;
  costo_envio: number;
  total: number;
  estado: 'pendiente' | 'pagado' | 'enviado' | 'cancelado';
  guia: string | null;
  fecha: string;
}

export interface LoginResponse {
  mensaje: string;
  token: string;
  tipo: string;
  expires_in: number;
  usuario: Usuario;
}

export interface Resena {
  id: string;
  producto_id: number;
  usuario_id: number;
  nombre_usuario: string;
  calificacion: number;
  comentario: string;
  fecha: string;
}

export interface ResenasRespuesta {
  producto_id: number;
  promedio: number;
  total: number;
  resenas: Resena[];
}

export interface CotizacionEnvio {
  zona: string;
  peso_kg: number;
  costo: number;
  dias_estimados: number;
}

export interface CotizacionEnvioRespuesta {
  mensaje: string;
  cotizacion: CotizacionEnvio;
}

export type EstadoEnvio =
  | 'pendiente'
  | 'preparando'
  | 'en_transito'
  | 'entregado'
  | 'cancelado';

export interface Envio {
  id: number;
  pedido_id: number;
  destinatario: string;
  direccion: string;
  ciudad: string;
  costo: number;
  numero_seguimiento: string | null;
  estado: EstadoEnvio;
  creado_en: string;
  zona: string;
  peso_kg: number;
  dias_estimados: number;
  fecha_estimada_entrega: string | null;
  actualizado_en: string;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private readonly usuariosUrl = '/api';
  private readonly productosUrl = '/api';
  private readonly inventarioUrl = '/api';
  private readonly carritoUrl = '/api';
  private readonly resenasUrl = '/api';
  private readonly enviosUrl = '/api';
  private readonly pedidosUrl = '/api';
  private readonly pagosUrl = '/api';

  constructor(private http: HttpClient) {}

  // USUARIOS

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${this.usuariosUrl}/usuarios/login`,
      { email, password }
    );
  }

  registrar(nombre: string, email: string, password: string): Observable<any> {
    return this.http.post(
      `${this.usuariosUrl}/usuarios/registro`,
      { nombre, email, password }
    );
  }

  obtenerUsuarios(): Observable<{ usuarios: Usuario[] }> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    return this.http.get<{ usuarios: Usuario[] }>(
      `${this.usuariosUrl}/usuarios`,
      { headers }
    );
  }

  actualizarRolUsuario(
    id: number,
    rol: 'cliente' | 'administrador'
  ): Observable<{ mensaje: string; usuario: Usuario }> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    return this.http.put<{ mensaje: string; usuario: Usuario }>(
      `${this.usuariosUrl}/usuarios/${id}/rol`,
      { rol },
      { headers }
    );
  }

  // PRODUCTOS

  obtenerProductos(): Observable<{ productos: Producto[] }> {
    return this.http.get<{ productos: Producto[] }>(
      `${this.productosUrl}/productos`
    );
  }

  obtenerProducto(id: number): Observable<{ producto: Producto }> {
    return this.http.get<{ producto: Producto }>(
      `${this.productosUrl}/productos/${id}`
    );
  }

  crearProducto(datos: DatosProducto): Observable<{ mensaje: string; id: number }> {
    return this.http.post<{ mensaje: string; id: number }>(
      `${this.productosUrl}/productos`,
      datos
    );
  }

  actualizarProducto(
    id: number,
    datos: Partial<DatosProducto>
  ): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(
      `${this.productosUrl}/productos/${id}`,
      datos
    );
  }

  eliminarProducto(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(
      `${this.productosUrl}/productos/${id}`
    );
  }

  obtenerCategorias(): Observable<{ categorias: Categoria[] }> {
    return this.http.get<{ categorias: Categoria[] }>(
      `${this.productosUrl}/categorias`
    );
  }

  crearCategoria(datos: {
    nombre: string;
    descripcion: string | null;
  }): Observable<{ mensaje: string; id: number }> {
    return this.http.post<{ mensaje: string; id: number }>(
      `${this.productosUrl}/categorias`,
      datos
    );
  }

  actualizarCategoria(
    id: number,
    datos: { nombre: string; descripcion: string | null }
  ): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(
      `${this.productosUrl}/categorias/${id}`,
      datos
    );
  }

  eliminarCategoria(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(
      `${this.productosUrl}/categorias/${id}`
    );
  }

  // INVENTARIO

  obtenerInventario(): Observable<{ inventario: Inventario[] }> {
    return this.http.get<{ inventario: Inventario[] }>(
      `${this.inventarioUrl}/inventario`
    );
  }

  obtenerStock(id: number): Observable<StockProducto> {
    return this.http.get<StockProducto>(
      `${this.inventarioUrl}/inventario/${id}`
    );
  }

  registrarInventario(productoId: number, existencias: number): Observable<any> {
    return this.http.post(
      `${this.inventarioUrl}/inventario`,
      { producto_id: productoId, existencias }
    );
  }

  actualizarInventario(productoId: number, existencias: number): Observable<any> {
    return this.http.put(
      `${this.inventarioUrl}/inventario/${productoId}`,
      { existencias }
    );
  }

  // ENVÍOS

  obtenerEnviosAdmin(): Observable<{ envios: Envio[] }> {
    return this.http.get<{ envios: Envio[] }>(
      `${this.enviosUrl}/envios`
    );
  }

  actualizarEstadoEnvio(
    envioId: number,
    estado: EstadoEnvio
  ): Observable<{ mensaje: string; envio: Envio }> {
    return this.http.put<{ mensaje: string; envio: Envio }>(
      `${this.enviosUrl}/envios/${envioId}/estado`,
      { estado }
    );
  }

  cotizarEnvio(
    zona: 'local' | 'regional' | 'nacional',
    pesoKg: number
  ): Observable<CotizacionEnvioRespuesta> {
    return this.http.post<CotizacionEnvioRespuesta>(
      `${this.enviosUrl}/envios/cotizar`,
      { zona, peso_kg: pesoKg }
    );
  }

  // PEDIDOS

  crearPedido(
    usuarioId: number,
    direccion: string,
    costoEnvio: number
  ): Observable<any> {
    return this.http.post(
      `${this.pedidosUrl}/pedidos`,
      {
        usuario_id: usuarioId,
        direccion,
        costo_envio: costoEnvio
      }
    );
  }


  obtenerPedidosAdmin(): Observable<Pedido[]> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    return this.http.get<Pedido[]>(
      `${this.pedidosUrl}/pedidos`,
      { headers }
    );
  }

  // PAGOS

  procesarPago(
    pedidoId: number,
    monto: number,
    metodoPago: string
  ): Observable<any> {
    return this.http.post(
      `${this.pagosUrl}/pagos/procesar`,
      {
        pedido_id: pedidoId,
        monto,
        metodo_pago: metodoPago
      }
    );
  }

  // ENVÍO DEL PEDIDO

  obtenerEnvioPorPedido(
    pedidoId: number
  ): Observable<{ envio: Envio }> {
    return this.http.get<{ envio: Envio }>(
      `${this.enviosUrl}/envios/pedido/${pedidoId}`
    );
  }

  crearEnvio(datos: {
    pedido_id: number;
    destinatario: string;
    direccion: string;
    ciudad: string;
    zona: 'local' | 'regional' | 'nacional';
    peso_kg: number;
  }): Observable<{ mensaje: string; envio: Envio }> {
    return this.http.post<{ mensaje: string; envio: Envio }>(
      `${this.enviosUrl}/envios`,
      datos
    );
  }

  // RESEÑAS

  obtenerResenas(productoId: number): Observable<ResenasRespuesta> {
    return this.http.get<ResenasRespuesta>(
      `${this.resenasUrl}/resenas/producto/${productoId}`
    );
  }

  crearResena(
    productoId: number,
    calificacion: number,
    comentario: string
  ): Observable<Resena> {
    const token = localStorage.getItem('token');

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    return this.http.post<Resena>(
      `${this.resenasUrl}/resenas`,
      {
        producto_id: productoId,
        calificacion,
        comentario
      },
      { headers }
    );
  }

  // CARRITO

  obtenerCarrito(usuarioId: number): Observable<Carrito> {
    return this.http.get<Carrito>(
      `${this.carritoUrl}/carrito/${usuarioId}`
    );
  }

  agregarAlCarrito(
    usuarioId: number,
    productoId: number,
    cantidad: number
  ): Observable<{ mensaje: string; carrito: Carrito }> {
    return this.http.post<{ mensaje: string; carrito: Carrito }>(
      `${this.carritoUrl}/carrito/${usuarioId}/agregar`,
      { producto_id: productoId, cantidad }
    );
  }

  actualizarCantidadCarrito(
    usuarioId: number,
    productoId: number,
    cantidad: number
  ): Observable<{ mensaje: string; carrito: Carrito }> {
    return this.http.put<{ mensaje: string; carrito: Carrito }>(
      `${this.carritoUrl}/carrito/${usuarioId}/items/${productoId}`,
      { cantidad }
    );
  }

  eliminarDelCarrito(usuarioId: number, productoId: number): Observable<any> {
    return this.http.delete(
      `${this.carritoUrl}/carrito/${usuarioId}/items/${productoId}`
    );
  }

  vaciarCarrito(usuarioId: number): Observable<any> {
    return this.http.delete(
      `${this.carritoUrl}/carrito/${usuarioId}`
    );
  }
}
