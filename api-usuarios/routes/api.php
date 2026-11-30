<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;

Route::prefix('usuarios')->group(function () {
    Route::post('/registro', [AuthController::class, 'registro']);
    Route::post('/login', [AuthController::class, 'login']);

    Route::get('/', [AuthController::class, 'listar'])
        ->middleware('jwt');

    Route::put('/{id}/rol', [AuthController::class, 'actualizarRol'])
        ->whereNumber('id')
        ->middleware('jwt');
    Route::get('/perfil', [AuthController::class, 'perfil'])
        ->middleware('jwt');

    Route::get('/{id}/nombre', [AuthController::class, 'nombreInterno'])
        ->whereNumber('id');

    Route::get('/{id}/existencia', [AuthController::class, 'existencia'])
        ->whereNumber('id');
});
