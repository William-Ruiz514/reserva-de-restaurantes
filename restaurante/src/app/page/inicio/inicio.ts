import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Menu } from '../../component/menu/menu';
import { RestauranteApi } from '../../service/restaurante-api';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, Menu],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio implements OnInit {
  // Indicadores del dashboard
  indicadores = signal({
    mesas: 0,
    mesasDisponibles: 0,
    platillosDisponibles: 0,
    clientes: 0,
    ordenesAbiertas: 0,
    ventas: 0,
  });
  cargando = signal(true);
  error = signal(false);

  constructor(private api: RestauranteApi) {}

  ngOnInit(): void {
    // forkJoin espera a que lleguen las 4 respuestas para calcular todo junto
    forkJoin({
      mesas: this.api.getMesas(),
      platillos: this.api.getPlatillos(),
      clientes: this.api.getClientes(),
      ordenes: this.api.getOrdenes(),
    }).subscribe({
      next: ({ mesas, platillos, clientes, ordenes }) => {
        const pagadas = ordenes.filter((o: any) => o.estado === 'pagada');
        this.indicadores.set({
          mesas: mesas.length,
          mesasDisponibles: mesas.filter((m: any) => m.estado === 'disponible').length,
          platillosDisponibles: platillos.filter((p: any) => p.disponibilidad === 'disponible').length,
          clientes: clientes.length,
          ordenesAbiertas: ordenes.filter((o: any) => o.estado === 'abierta' || o.estado === 'servida').length,
          ventas: pagadas.reduce((suma: number, o: any) => suma + Number(o.total), 0),
        });
        this.cargando.set(false);
      },
      error: (err) => {
        console.error(err);
        this.cargando.set(false);
        this.error.set(true);
      },
    });
  }
}
