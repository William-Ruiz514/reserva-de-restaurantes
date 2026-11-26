import { Component, OnInit, signal } from '@angular/core';
import { Formulario } from '../../component/formulario/formulario';
import { Menu } from '../../component/menu/menu';
import { Tabla } from '../../component/tabla/tabla';
import { RestauranteApi } from '../../service/restaurante-api';

@Component({
  selector: 'app-platillo',
  imports: [Menu, Tabla, Formulario],
  templateUrl: './platillo.html',
})
export class Platillo implements OnInit {
  data = signal<any[]>([]);
  lista = signal(true);
  cargando = signal(false);
  guardando = signal(false);
  mensaje = signal<{ texto: string; tipo: string } | null>(null);

  columnas = [
    { key: 'id', header: 'ID' },
    { key: 'nombre', header: 'Nombre' },
    { key: 'categoria', header: 'Categoría' },
    { key: 'precioTxt', header: 'Precio' },
    { key: 'disponibilidad', header: 'Disponibilidad' },
  ];

  campos = [
    { key: 'nombre', label: 'Nombre del platillo', type: 'text', placeholder: 'Ej. Sopa de res' },
    {
      key: 'categoria',
      label: 'Categoría',
      type: 'select',
      options: [
        { label: 'Entrada', value: 'entrada' },
        { label: 'Plato fuerte', value: 'plato fuerte' },
        { label: 'Postre', value: 'postre' },
        { label: 'Bebida', value: 'bebida' },
      ],
    },
    { key: 'precio', label: 'Precio ($)', type: 'number', placeholder: 'Ej. 5.50', min: 0.01 },
    {
      key: 'disponibilidad',
      label: 'Disponibilidad',
      type: 'select',
      options: [
        { label: 'Disponible', value: 'disponible' },
        { label: 'Agotado', value: 'agotado' },
      ],
    },
  ];

  constructor(private api: RestauranteApi) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar() {
    this.cargando.set(true);
    this.api.getPlatillos().subscribe({
      next: (result) => {
        this.data.set(result.map((p: any) => ({ ...p, precioTxt: '$' + Number(p.precio).toFixed(2) })));
        this.cargando.set(false);
      },
      error: (err) => {
        console.error(err);
        this.cargando.set(false);
        this.mostrarMensaje('Ocurrió un error al intentar cargar los platillos.', 'alert alert-danger');
      },
    });
  }

  mostrar() {
    this.lista.update((v) => !v);
  }

  guardar(datos: any) {
    // El precio llega como texto; se convierte antes de enviarlo
    const platillo = { ...datos, precio: Number(datos.precio) };

    this.guardando.set(true);
    this.api.guardarPlatillo(platillo).subscribe({
      next: () => {
        this.guardando.set(false);
        this.cargar();
        this.mostrarMensaje('¡Platillo guardado con éxito!', 'alert alert-success');
        this.lista.set(true);
      },
      error: (err) => {
        console.error(err);
        this.guardando.set(false);
        this.mostrarMensaje('Ocurrió un error al intentar guardar el platillo.', 'alert alert-danger');
      },
    });
  }

  // Guarda el temporizador para que un mensaje viejo no borre al nuevo antes de tiempo
  private temporizador: any;

  private mostrarMensaje(texto: string, tipo: string) {
    clearTimeout(this.temporizador);
    this.mensaje.set({ texto, tipo });
    this.temporizador = setTimeout(() => this.mensaje.set(null), 4000);
  }
}
