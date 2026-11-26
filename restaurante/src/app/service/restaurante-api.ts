import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { delay, Observable, of } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class RestauranteApi {

 
  private usarSimulado = true;

  
  private apiUrl = 'http://vmi3607581.contaboserver.net/restaurante/';


  private http = inject(HttpClient);

  // ───────────── MESAS ─────────────
  getMesas(): Observable<any> {
    if (this.usarSimulado) return this.simular(this.leer('mesas'));
    return this.http.get(this.apiUrl + 'mesas');
  }

  cambiarEstadoMesa(id: number, estado: string): Observable<any> {
    if (this.usarSimulado) return this.simular(this.actualizarEstado('mesas', id, estado));
    return this.http.post(this.apiUrl + 'cambiar_estado_mesa', { id, estado });
  }

  // ───────────── PLATILLOS ─────────────
  getPlatillos(): Observable<any> {
    if (this.usarSimulado) return this.simular(this.leer('platillos'));
    return this.http.get(this.apiUrl + 'platillos');
  }

  guardarPlatillo(datos: any): Observable<any> {
    if (this.usarSimulado) return this.simular(this.insertar('platillos', datos));
    return this.http.post(this.apiUrl + 'nuevo_platillo', datos);
  }

  // ───────────── CLIENTES ─────────────
  getClientes(): Observable<any> {
    if (this.usarSimulado) return this.simular(this.leer('clientes'));
    return this.http.get(this.apiUrl + 'clientes');
  }

  guardarCliente(datos: any): Observable<any> {
    if (this.usarSimulado) return this.simular(this.insertar('clientes', datos));
    return this.http.post(this.apiUrl + 'nuevo_cliente', datos);
  }

  // ───────────── ÓRDENES ─────────────
  // La lista trae también el nombre del cliente y el número de mesa
  // (con una API real, esto lo resolvería el JOIN de la consulta SQL)
  getOrdenes(): Observable<any> {
    if (this.usarSimulado) {
      const bd = this.bd();
      const lista = bd.ordenes.map((o: any) => {
        const m = bd.mesas.find((x: any) => x.id === o.id_mesa);
        const c = bd.clientes.find((x: any) => x.id === o.id_cliente);
        return {
          ...o,
          mesa: m ? m.numero : '?',
          cliente: c ? `${c.nombre} ${c.apellido}` : '?',
        };
      });
      return this.simular(lista);
    }
    return this.http.get(this.apiUrl + 'ordenes');
  }

  // Detalle de una orden: una fila por platillo (con su nombre, cantidad y precio)
  getDetalleOrden(idOrden: number): Observable<any> {
    if (this.usarSimulado) {
      const bd = this.bd();
      const filas = bd.detalles
        .filter((d: any) => d.id_orden === idOrden)
        .map((d: any) => {
          const p = bd.platillos.find((x: any) => x.id === d.id_platillo);
          return { ...d, platillo: p ? p.nombre : '?' };
        });
      return this.simular(filas);
    }
    return this.http.get(this.apiUrl + 'detalle_orden/' + idOrden);
  }

  // Recibe la orden con su arreglo "detalles": [{ id_platillo, cantidad, precio }]
  guardarOrden(orden: any): Observable<any> {
    if (this.usarSimulado) {
      const { detalles, ...cabecera } = orden;
      const nueva = this.insertar('ordenes', cabecera);
      detalles.forEach((d: any) => this.insertar('detalles', { ...d, id_orden: nueva.id }));
      return this.simular(nueva);
    }
    return this.http.post(this.apiUrl + 'nueva_orden', orden);
  }

  cambiarEstadoOrden(id: number, estado: string): Observable<any> {
    if (this.usarSimulado) return this.simular(this.actualizarEstado('ordenes', id, estado));
    return this.http.post(this.apiUrl + 'cambiar_estado_orden', { id, estado });
  }

  // ═════════ Base de datos simulada (solo se usa si usarSimulado = true) ═════════

  // Espera un momento antes de responder, como lo haría un servidor real
  // (así se puede ver el mensaje "Cargando...")
  private simular(valor: any): Observable<any> {
    return of(valor).pipe(delay(350));
  }

  private memoria: any = null;

  private bd(): any {
    if (this.memoria) return this.memoria;
    try {
      const guardado = localStorage.getItem('restaurante_bd');
      if (guardado) {
        this.memoria = JSON.parse(guardado);
        return this.memoria;
      }
    } catch {
      // si el navegador no deja usar localStorage, se trabaja solo en memoria
    }
    this.memoria = {
      mesas: [
        { id: 1, numero: 1, capacidad: 2, estado: 'disponible' },
        { id: 2, numero: 2, capacidad: 4, estado: 'ocupada' },
        { id: 3, numero: 3, capacidad: 4, estado: 'disponible' },
        { id: 4, numero: 4, capacidad: 6, estado: 'reservada' },
        { id: 5, numero: 5, capacidad: 8, estado: 'disponible' },
      ],
      clientes: [
        { id: 1, nombre: 'Ana', apellido: 'Gómez', telefono: '7000-0001' },
        { id: 2, nombre: 'Carlos', apellido: 'Ruiz', telefono: '7000-0002' },
        { id: 3, nombre: 'María', apellido: 'López', telefono: '7000-0003' },
      ],
      platillos: [
        { id: 1, nombre: 'Pupusas revueltas (3)', categoria: 'entrada', precio: 3, disponibilidad: 'disponible' },
        { id: 2, nombre: 'Sopa de gallina india', categoria: 'plato fuerte', precio: 6.5, disponibilidad: 'disponible' },
        { id: 3, nombre: 'Pollo a la plancha', categoria: 'plato fuerte', precio: 8.75, disponibilidad: 'disponible' },
        { id: 4, nombre: 'Pescado frito', categoria: 'plato fuerte', precio: 9.5, disponibilidad: 'agotado' },
        { id: 5, nombre: 'Tres leches', categoria: 'postre', precio: 3.25, disponibilidad: 'disponible' },
        { id: 6, nombre: 'Horchata', categoria: 'bebida', precio: 1.5, disponibilidad: 'disponible' },
        { id: 7, nombre: 'Limonada', categoria: 'bebida', precio: 1.75, disponibilidad: 'disponible' },
      ],
      ordenes: [
        { id: 1, id_mesa: 2, id_cliente: 1, fecha: '2026-11-25 12:40', total: 11.75, estado: 'abierta' },
        { id: 2, id_mesa: 3, id_cliente: 2, fecha: '2026-11-25 13:05', total: 16.25, estado: 'pagada' },
      ],
      detalles: [
        { id: 1, id_orden: 1, id_platillo: 3, cantidad: 1, precio: 8.75 },
        { id: 2, id_orden: 1, id_platillo: 6, cantidad: 2, precio: 1.5 },
        { id: 3, id_orden: 2, id_platillo: 2, cantidad: 2, precio: 6.5 },
        { id: 4, id_orden: 2, id_platillo: 5, cantidad: 1, precio: 3.25 },
      ],
    };
    this.guardarBd();
    return this.memoria;
  }

  private guardarBd() {
    try {
      localStorage.setItem('restaurante_bd', JSON.stringify(this.memoria));
    } catch {
      // ignorar
    }
  }

  private leer(tabla: string): any[] {
    return [...this.bd()[tabla]];
  }

  private insertar(tabla: string, datos: any): any {
    const lista = this.bd()[tabla];
    const siguienteId = lista.length ? Math.max(...lista.map((x: any) => x.id)) + 1 : 1;
    const nuevo = { ...datos, id: siguienteId };
    lista.push(nuevo);
    this.guardarBd();
    return nuevo;
  }

  private actualizarEstado(tabla: string, id: number, estado: string): any {
    const fila = this.bd()[tabla].find((x: any) => x.id === id);
    if (fila) {
      fila.estado = estado;
      this.guardarBd();
    }
    return { ok: true };
  }
}
