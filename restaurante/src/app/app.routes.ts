import { Routes } from '@angular/router';
import { Inicio } from './page/inicio/inicio';
import { Mesa } from './page/mesa/mesa';
import { Platillo } from './page/platillo/platillo';
import { Cliente } from './page/cliente/cliente';
import { Orden } from './page/orden/orden';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'mesa', component: Mesa },
  { path: 'platillo', component: Platillo },
  { path: 'cliente', component: Cliente },
  { path: 'orden', component: Orden },
];
