import { Routes } from '@angular/router';
import { AuthGuard } from './guards/admin-auth-guard';

export const routes: Routes = [
	{
		path: 'login',
		loadComponent: () => import('./auth/login/login').then(m => m.Login)
	},
	{
		path: '',
		loadComponent: () => import('./admin/home/home').then(m => m.Home),
		canActivate: [AuthGuard],
		canActivateChild: [AuthGuard],
		children: [
			{
				path: 'consulta-usuarios',
				loadComponent: () =>
					import('./admin/modules/usuarios/consultar-usuarios/consultar-usuarios').then(
						m => m.ConsultarUsuarios
					)
			},
			{
				path: 'consulta-areas',
				loadComponent: () =>
					import('./admin/modules/catalogos/areas/consulta-areas/consulta-areas').then(
						m => m.ConsultaAreas
					)
			},
			{
				path: 'consulta-departamentos',
				loadComponent: () =>
					import('./admin/modules/catalogos/departamentos/consulta-departamentos/consulta-departamentos').then(
						m => m.ConsultaDepartamentos
					)
			},
			{
				path: 'consulta-maquinas',
				loadComponent: () =>
					import('./admin/modules/catalogos/maquinas/consulta-maquinas/consulta-maquinas').then(
						m => m.ConsultaMaquinas
					)
			},
			{
				path: 'consulta-catmaquinas',
				loadComponent: () =>
					import('./admin/modules/catalogos/catmaquinas/consultar-catmaquinas/consultar-catmaquinas').then(
						m => m.ConsultarCatmaquinas
					)
			},
			{
				path: 'consulta-monedas',
				loadComponent: () =>
					import('./admin/modules/catalogos/monedas/consulta-monedas/consulta-monedas').then(
						m => m.ConsultaMonedas
					)
			},
			{
				path: 'consulta-tipo-orden',
				loadComponent: () =>
					import('./admin/modules/catalogos/tipo-orden/consulta-tipo-orden/consulta-tipo-orden').then(
						m => m.ConsultaTipoOrden
					)
			},
			{
				path: 'consulta-tipo-mantenimiento',
				loadComponent: () =>
					import('./admin/modules/catalogos/tipo-mantenimiento/consulta-tipo-mantenimiento/consulta-tipo-mantenimiento').then(
						m => m.ConsultaTipoMantenimiento
					)
			},
			{
				path: 'consulta-ordenes',
				loadComponent: () =>
					import('./admin/modules/ordenes/consulta-ordenes/consulta-ordenes').then(
						m => m.ConsultaOrdenes
					)
			},
			{
				path: 'chat-ordenes/:pkOrden',
				loadComponent: () =>
					import('./admin/modules/ordenes/chat-orders/chat-orders').then(
						m => m.ChatOrdenesComponent
					)
			},
			{
				path: 'consultar-empleado',
				loadComponent: () => 
					import ('./admin/modules/catalogos/empleados/consultar-empleado/consultar-empleado').then(
						m => m.ConsultarEmpleado
					)
			}
		]
	}
];