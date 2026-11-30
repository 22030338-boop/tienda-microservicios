<?php

namespace App\Http\Controllers;

use App\Services\JwtService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    public function registro(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'nombre' => 'required|string|max:100',
            'email' => [
                'required',
                'email',
                'max:150',
                Rule::unique('usuarios', 'correo'),
            ],
            'password' => 'required|string|min:8',
        ], [
            'email.unique' => 'El correo electrónico ya está registrado.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'errores' => $validator->errors(),
            ], 422);
        }

        $datos = $validator->validated();

        $id = DB::table('usuarios')->insertGetId([
            'nombre' => $datos['nombre'],
            'correo' => $datos['email'],
            'password_hash' => Hash::make($datos['password']),
            'rol' => 'cliente',
        ]);

        return response()->json([
            'mensaje' => 'Usuario registrado correctamente.',
            'usuario' => [
                'id' => $id,
                'nombre' => $datos['nombre'],
                'correo' => $datos['email'],
                'rol' => 'cliente',
            ],
        ], 201);
    }

    public function login(Request $request, JwtService $jwtService)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'errores' => $validator->errors(),
            ], 422);
        }

        $datos = $validator->validated();

        $usuario = DB::table('usuarios')
            ->where('correo', $datos['email'])
            ->first();

        if (!$usuario || !Hash::check(
            $datos['password'],
            $usuario->password_hash
        )) {
            return response()->json([
                'error' => 'Credenciales incorrectas.',
            ], 401);
        }

        $token = $jwtService->generar([
            'id' => $usuario->id,
            'email' => $usuario->correo,
        ]);

        return response()->json([
            'mensaje' => 'Inicio de sesión exitoso.',
            'token' => $token,
            'tipo' => 'Bearer',
            'expires_in' => config('jwt.ttl') * 60,
            'usuario' => [
                'id' => $usuario->id,
                'nombre' => $usuario->nombre,
                'correo' => $usuario->correo,
                'rol' => $usuario->rol,
            ],
        ]);
    }

    public function perfil(Request $request)
    {
        $payload = $request->attributes->get('usuario_jwt');

        $usuario = DB::table('usuarios')
            ->select('id', 'nombre', 'correo', 'rol', 'creado_en')
            ->where('id', $payload->sub)
            ->first();

        if (!$usuario) {
            return response()->json([
                'error' => 'El usuario ya no existe.',
            ], 404);
        }

        return response()->json([
            'usuario' => $usuario,
        ]);
    }

    public function listar(Request $request)
    {
        $payload = $request->attributes->get('usuario_jwt');

        $actor = DB::table('usuarios')
            ->select('id', 'rol')
            ->where('id', $payload->sub)
            ->first();

        if (!$actor || $actor->rol !== 'administrador') {
            return response()->json(['error' => 'No autorizado.'], 403);
        }

        $usuarios = DB::table('usuarios')
            ->select('id', 'nombre', 'correo', 'rol', 'creado_en')
            ->where('id', '<>', $actor->id)
            ->orderBy('id')
            ->get();

        return response()->json(['usuarios' => $usuarios]);
    }

    public function actualizarRol(Request $request, int $id)
    {
        $payload = $request->attributes->get('usuario_jwt');

        $actor = DB::table('usuarios')
            ->select('id', 'rol')
            ->where('id', $payload->sub)
            ->first();

        if (!$actor || $actor->rol !== 'administrador') {
            return response()->json(['error' => 'No autorizado.'], 403);
        }

        if ((int) $actor->id === $id) {
            return response()->json([
                'error' => 'No puedes cambiar tu propio rol.'
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'rol' => ['required', 'string', Rule::in(['cliente', 'administrador'])],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'errores' => $validator->errors(),
            ], 422);
        }

        $usuarioExiste = DB::table('usuarios')
            ->where('id', $id)
            ->exists();

        if (!$usuarioExiste) {
            return response()->json([
                'error' => 'Usuario no encontrado.'
            ], 404);
        }

        DB::table('usuarios')
            ->where('id', $id)
            ->update(['rol' => $validator->validated()['rol']]);

        $usuario = DB::table('usuarios')
            ->select('id', 'nombre', 'correo', 'rol')
            ->where('id', $id)
            ->first();

        return response()->json([
            'mensaje' => 'Rol actualizado correctamente.',
            'usuario' => $usuario,
        ]);
    }

    public function existencia(Request $request, int $id)
    {
        $claveConfigurada = (string) config('services.internal.service_key');
        $claveRecibida = (string) $request->header('X-Internal-Service-Key');

        if (
            $claveConfigurada === ''
            || $claveRecibida === ''
            || !hash_equals($claveConfigurada, $claveRecibida)
        ) {
            return response()->json([
                'error' => 'No autorizado.',
            ], 401);
        }

        $existe = DB::table('usuarios')
            ->where('id', $id)
            ->exists();

        if (!$existe) {
            return response()->json([
                'error' => 'Usuario no encontrado.',
                'usuario_id' => $id,
            ], 404);
        }

        return response()->json([
            'existe' => true,
            'usuario_id' => $id,
        ], 200);
    }


    public function nombreInterno(Request $request, int $id)
    {
        $claveConfigurada = (string) config('services.internal.service_key');
        $claveRecibida = (string) $request->header('X-Internal-Service-Key');

        if (
            $claveConfigurada === ''
            || $claveRecibida === ''
            || !hash_equals($claveConfigurada, $claveRecibida)
        ) {
            return response()->json([
                'error' => 'No autorizado.',
            ], 401);
        }

        $usuario = DB::table('usuarios')
            ->select('nombre')
            ->where('id', $id)
            ->first();

        if (!$usuario) {
            return response()->json([
                'error' => 'Usuario no encontrado.',
            ], 404);
        }

        return response()->json([
            'nombre' => $usuario->nombre,
        ]);
    }

}
