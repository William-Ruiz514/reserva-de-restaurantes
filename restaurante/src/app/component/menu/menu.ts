import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-menu',
  imports: [RouterLink],
  templateUrl: './menu.html',
})
export class Menu {
  // Número de la opción que debe verse resaltada (0 = ninguna / inicio)
  activo = input<number>(0);

  // Opciones del menú: para agregar una página nueva, agrega una línea aquí
  opciones = [
    { n: 1, texto: 'Mesas', ruta: '/mesa' },
    { n: 2, texto: 'Platillos', ruta: '/platillo' },
    { n: 3, texto: 'Clientes', ruta: '/cliente' },
    { n: 4, texto: 'Órdenes', ruta: '/orden' },
  ];
}
