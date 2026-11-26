import { Component, OnInit, signal } from '@angular/core';
import { Formulario } from '../../component/formulario/formulario';
import { Menu } from '../../component/menu/menu';
import { Tabla } from '../../component/tabla/tabla';
import { RestauranteApi } from '../../service/restaurante-api';

@Component({
  selector: 'app-cliente',
  imports: [Menu, Tabla, Formulario],
  templateUrl: './cliente.html',
})
export class Cliente implements OnInit {
  data = signal<any[]>([]);
  lista = signal(true); // true = ver tabla, false = ver formulario
  cargando = signal(false); // "Cargando..." de la tabla
  guardando = signal(false); // "Guardando..." del botón
  mensaje = signal<{ texto: string; tipo: string } | null>(null);

  columnas = [
    { key: 'id', header: 'ID' },
    { key: 'nombre', header: 'Nombre' },
    { key: 'apellido', header: 'Apellido' },
    { key: 'telefono', header: 'Teléfono' },
  ];

  campos = [
    { key: 'nombre', label: 'Nombre', type: 'text', placeholder: 'Ej. Juan' },
    { key: 'apellido', label: 'Apellido', type: 'text', placeholder: 'Ej. Pérez' },
    {
      key: 'telefono',
      label: 'Teléfono',
      type: 'text',
      placeholder: 'Ej. 7000-0000',
      pattern: '^[0-9]{4}-?[0-9]{4}$', // 8 dígitos, con o sin guion
      patternMsg: 'Escribe 8 dígitos, por ejemplo 7000-0000.',
    },
  ];

  constructor(private api: RestauranteApi) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar() {
    this.cargando.set(true);
    this.api.getClientes().subscribe({
      next: (result) => {
        this.data.set(result);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error(err);
        this.cargando.set(false);
        this.mostrarMensaje('Ocurrió un error al intentar cargar los clientes.', 'alert alert-danger');
      },
    });
  }

  mostrar() {
    this.lista.update((v) => !v);
  }

  guardar(datos: any) {
    this.guardando.set(true);
    this.api.guardarCliente(datos).subscribe({
      next: () => {
        this.guardando.set(false);
        this.cargar();
        this.mostrarMensaje('¡Cliente guardado con éxito!', 'alert alert-success');
        this.lista.set(true);
      },
      error: (err) => {
        console.error(err);
        this.guardando.set(false);
        this.mostrarMensaje('Ocurrió un error al intentar guardar el cliente.', 'alert alert-danger');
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
