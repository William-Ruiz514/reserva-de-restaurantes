import { Component, computed, OnInit, signal } from '@angular/core';
import { switchMap } from 'rxjs';
import { Formulario } from '../../component/formulario/formulario';
import { Menu } from '../../component/menu/menu';
import { Tabla } from '../../component/tabla/tabla';
import { RestauranteApi } from '../../service/restaurante-api';

@Component({
  selector: 'app-orden',
  imports: [Menu, Tabla, Formulario],
  templateUrl: './orden.html',
})
export class Orden implements OnInit {
  // Tres vistas en la misma página: lista de órdenes, nueva orden y detalle
  vista = signal<'lista' | 'nuevo' | 'detalle'>('lista');

  data = signal<any[]>([]);
  cargando = signal(false);
  guardando = signal(false);
  mensaje = signal<{ texto: string; tipo: string } | null>(null);

  // Catálogos que se usan en el formulario
  mesas = signal<any[]>([]);
  clientes = signal<any[]>([]);
  platillos = signal<any[]>([]);

  // Platillos agregados a la orden que se está creando
  lineas = signal<{ id_platillo: number; nombre: string; cantidad: number; precio: number }[]>([]);
  platilloSel = signal(''); // platillo elegido en la lista
  cantidadSel = signal(1);
  errorLinea = signal('');

  // Orden que se está viendo en la pantalla de detalle
  ordenVista = signal<any>(null);
  detalle = signal<any[]>([]);
  cargandoDetalle = signal(false);

  estados = ['abierta', 'servida', 'pagada', 'cancelada'];

  columnas = [
    { key: 'id', header: 'ID' },
    { key: 'cliente', header: 'Cliente' },
    { key: 'mesa', header: 'Mesa' },
    { key: 'fecha', header: 'Fecha' },
    { key: 'totalTxt', header: 'Total' },
    { key: 'estado', header: 'Estado' },
  ];

  columnasDetalle = [
    { key: 'platillo', header: 'Platillo' },
    { key: 'cantidad', header: 'Cantidad' },
    { key: 'precioTxt', header: 'Precio' },
    { key: 'subtotalTxt', header: 'Subtotal' },
  ];

  // Opciones de los select, calculadas a partir de lo que llega de la API
  opcionesClientes = computed(() =>
    this.clientes().map((c: any) => ({ label: `${c.nombre} ${c.apellido}`, value: c.id })),
  );

  // Solo se pueden usar mesas disponibles
  opcionesMesas = computed(() =>
    this.mesas()
      .filter((m: any) => m.estado === 'disponible')
      .map((m: any) => ({ label: `Mesa ${m.numero} · ${m.capacidad} personas`, value: m.id })),
  );

  // Solo se pueden pedir platillos disponibles (no agotados)
  platillosDisponibles = computed(() => this.platillos().filter((p: any) => p.disponibilidad === 'disponible'));

  campos = computed(() => [
    { key: 'id_mesa', label: 'Mesa', type: 'select', options: this.opcionesMesas() },
    { key: 'id_cliente', label: 'Cliente', type: 'select', options: this.opcionesClientes() },
  ]);

  // Total de la orden: suma de cantidad × precio de cada platillo agregado
  total = computed(() => this.redondear(this.lineas().reduce((s, l) => s + l.cantidad * l.precio, 0)));

  constructor(private api: RestauranteApi) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar() {
    this.cargando.set(true);
    this.api.getOrdenes().subscribe({
      next: (result) => {
        this.data.set(result.map((o: any) => ({ ...o, totalTxt: this.dinero(o.total) })));
        this.cargando.set(false);
      },
      error: (err) => {
        console.error(err);
        this.cargando.set(false);
        this.mostrarMensaje('Ocurrió un error al intentar cargar las órdenes.', 'alert alert-danger');
      },
    });
  }

  // Carga mesas, clientes y platillos (se vuelve a llamar cada vez que se abre "Nueva orden")
  cargarCatalogos() {
    this.api.getMesas().subscribe({ next: (r) => this.mesas.set(r), error: (e) => console.error(e) });
    this.api.getClientes().subscribe({ next: (r) => this.clientes.set(r), error: (e) => console.error(e) });
    this.api.getPlatillos().subscribe({ next: (r) => this.platillos.set(r), error: (e) => console.error(e) });
  }

  nuevaOrden() {
    this.limpiarLineas();
    this.cargarCatalogos();
    this.vista.set('nuevo');
  }

  regresar() {
    this.limpiarLineas();
    this.vista.set('lista');
  }

  // ───────────── Platillos de la orden ─────────────
  agregarLinea() {
    const platillo = this.platillos().find((p: any) => p.id === Number(this.platilloSel()));
    const cantidad = Number(this.cantidadSel());

    if (!platillo) {
      this.errorLinea.set('Selecciona un platillo.');
      return;
    }
    if (!Number.isInteger(cantidad) || cantidad < 1) {
      this.errorLinea.set('La cantidad debe ser un número entero mayor que 0.');
      return;
    }

    this.errorLinea.set('');
    this.lineas.update((lista) => {
      const existente = lista.find((l) => l.id_platillo === platillo.id);
      if (existente) {
        // si el platillo ya estaba, solo se suma la cantidad
        return lista.map((l) => (l === existente ? { ...l, cantidad: l.cantidad + cantidad } : l));
      }
      return [...lista, { id_platillo: platillo.id, nombre: platillo.nombre, cantidad, precio: Number(platillo.precio) }];
    });
    this.platilloSel.set('');
    this.cantidadSel.set(1);
  }

  quitarLinea(indice: number) {
    this.lineas.update((lista) => lista.filter((_, i) => i !== indice));
  }

  private limpiarLineas() {
    this.lineas.set([]);
    this.platilloSel.set('');
    this.cantidadSel.set(1);
    this.errorLinea.set('');
  }

  // ───────────── Guardar la orden ─────────────
  guardar(datos: any) {
    // Regla del proyecto: una orden necesita al menos un platillo
    if (this.lineas().length === 0) {
      this.mostrarMensaje('Agrega al menos un platillo a la orden.', 'alert alert-danger');
      return; // se queda en el formulario para que corrija
    }

    const idMesa = Number(datos.id_mesa);
    const orden = {
      id_mesa: idMesa,
      id_cliente: Number(datos.id_cliente),
      fecha: this.ahora(),
      total: this.total(),
      estado: 'abierta',
      detalles: this.lineas().map((l) => ({ id_platillo: l.id_platillo, cantidad: l.cantidad, precio: l.precio })),
    };

    this.guardando.set(true);
    // Primero se guarda la orden y después la mesa pasa a "ocupada"
    this.api
      .guardarOrden(orden)
      .pipe(switchMap(() => this.api.cambiarEstadoMesa(idMesa, 'ocupada')))
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.cargar();
          this.mostrarMensaje(`¡Orden guardada! Total a pagar: ${this.dinero(orden.total)}`, 'alert alert-success');
          this.limpiarLineas();
          this.vista.set('lista');
        },
        error: (err) => {
          console.error(err);
          this.guardando.set(false);
          this.mostrarMensaje('Ocurrió un error al intentar guardar la orden.', 'alert alert-danger');
        },
      });
  }

  // ───────────── Detalle de una orden ─────────────
  verDetalle(orden: any) {
    this.ordenVista.set(orden);
    this.detalle.set([]);
    this.cargandoDetalle.set(true);
    this.vista.set('detalle');

    this.api.getDetalleOrden(orden.id).subscribe({
      next: (filas) => {
        this.detalle.set(
          filas.map((f: any) => ({
            ...f,
            precioTxt: this.dinero(f.precio),
            subtotalTxt: this.dinero(f.cantidad * f.precio),
          })),
        );
        this.cargandoDetalle.set(false);
      },
      error: (err) => {
        console.error(err);
        this.cargandoDetalle.set(false);
        this.vista.set('lista');
        this.mostrarMensaje('Ocurrió un error al intentar cargar el detalle de la orden.', 'alert alert-danger');
      },
    });
  }

  // ───────────── Cambiar el estado de la orden ─────────────
  cambiarEstado(orden: any, estado: string) {
    // Si la orden se paga o se cancela, la mesa queda disponible; si sigue abierta, la mesa está ocupada
    const estadoMesa = estado === 'pagada' || estado === 'cancelada' ? 'disponible' : 'ocupada';

    this.api
      .cambiarEstadoOrden(orden.id, estado)
      .pipe(switchMap(() => this.api.cambiarEstadoMesa(orden.id_mesa, estadoMesa)))
      .subscribe({
        next: () => {
          this.cargar();
          this.mostrarMensaje(`La orden ${orden.id} ahora está ${estado}.`, 'alert alert-success');
        },
        error: (err) => {
          console.error(err);
          this.mostrarMensaje('No se pudo cambiar el estado de la orden.', 'alert alert-danger');
          this.cargar(); // restablece el select a su valor real
        },
      });
  }

  // ───────────── Utilidades ─────────────
  private redondear(n: number): number {
    return Math.round(n * 100) / 100;
  }

  dinero(n: number): string {
    return '$' + Number(n).toFixed(2);
  }

  private ahora(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  // Guarda el temporizador para que un mensaje viejo no borre al nuevo antes de tiempo
  private temporizador: any;

  private mostrarMensaje(texto: string, tipo: string) {
    clearTimeout(this.temporizador);
    this.mensaje.set({ texto, tipo });
    this.temporizador = setTimeout(() => this.mensaje.set(null), 4000);
  }
}
