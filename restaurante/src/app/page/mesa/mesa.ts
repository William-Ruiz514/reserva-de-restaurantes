import { Component, OnInit, signal } from '@angular/core';
import { Menu } from '../../component/menu/menu';
import { Tabla } from '../../component/tabla/tabla';
import { RestauranteApi } from '../../service/restaurante-api';

@Component({
  selector: 'app-mesa',
  imports: [Menu, Tabla],
  templateUrl: './mesa.html',
})
export class Mesa implements OnInit {
  data = signal<any[]>([]);
  cargando = signal(false);
  mensaje = signal<{ texto: string; tipo: string } | null>(null);

  estados = ['disponible', 'ocupada', 'reservada'];

  columnas = [
    { key: 'id', header: 'ID' },
    { key: 'numero', header: 'Mesa' },
    { key: 'capacidad', header: 'Capacidad (personas)' },
    { key: 'estado', header: 'Estado' },
  ];

  constructor(private api: RestauranteApi) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar() {
    this.cargando.set(true);
    this.api.getMesas().subscribe({
      next: (result) => {
        this.data.set(result);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error(err);
        this.cargando.set(false);
        this.mostrarMensaje('Ocurrió un error al intentar cargar las mesas.', 'alert alert-danger');
      },
    });
  }

  cambiarEstado(mesa: any, estado: string) {
    this.api.cambiarEstadoMesa(mesa.id, estado).subscribe({
      next: () => {
        this.cargar();
        this.mostrarMensaje(`La mesa ${mesa.numero} ahora está ${estado}.`, 'alert alert-success');
      },
      error: (err) => {
        console.error(err);
        this.mostrarMensaje('No se pudo cambiar el estado de la mesa.', 'alert alert-danger');
        this.cargar(); // restablece el select a su valor real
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
