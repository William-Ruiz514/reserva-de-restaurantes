import { NgTemplateOutlet } from '@angular/common';
import { Component, input, TemplateRef } from '@angular/core';

@Component({
  selector: 'app-tabla',
  imports: [NgTemplateOutlet],
  templateUrl: './tabla.html',
})
export class Tabla {
  // Entradas sencillas
  data = input<any[]>([]); // Arreglo con las filas
  columns = input<any[]>([]); // Configuración de columnas: { key, header }
  actionTemplate = input<TemplateRef<any> | null>(null); // Botones de acción opcionales
  cargando = input<boolean>(false); // true = muestra "Cargando..." mientras llegan los datos
}
