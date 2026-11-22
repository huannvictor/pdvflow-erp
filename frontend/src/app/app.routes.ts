import { Routes } from '@angular/router';
import { Pdv } from './pages/pdv/pdv';
import { Products } from './pages/products/products';
import { Dashboard } from './pages/dashboard/dashboard';

export const routes: Routes = [
    { path: '', redirectTo: 'pdv', pathMatch: 'full' },
    { path: 'pdv', component: Pdv },
    { path: 'products', component: Products },
    { path: 'dashboard', component: Dashboard },
    { path: '**', redirectTo: 'pdv' }
];
