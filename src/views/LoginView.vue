<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api, apiClient } from '../api/client';
import { ShieldCheck, LogIn, AlertCircle, Info, UserPlus } from 'lucide-vue-next';

const email = ref('');
const password = ref('');
const setupNombre = ref('');
const setupConfirmPassword = ref('');
const requiresSetup = ref(false);
const checkingSetup = ref(true);

const error = ref('');
const busy = ref(false);
const demoUsers = ref<Array<{ id: string; nombre: string; email: string; rol: string }>>([]);
const router = useRouter();
const route = useRoute();

async function initAuthScreen() {
  checkingSetup.value = true;
  try {
    const status = await api.getSetupStatus();
    requiresSetup.value = Boolean(status.requiresSetup);
  } catch {
    requiresSetup.value = false;
  } finally {
    checkingSetup.value = false;
  }

  if (!requiresSetup.value) {
    try {
      const res = await apiClient.get('/auth/demo-users');
      demoUsers.value = Array.isArray(res.data) ? res.data : [];
    } catch {
      demoUsers.value = [];
    }
  }
}

onMounted(initAuthScreen);

function persistSession(res: { token: string; user: any }) {
  if (!res?.token) {
    throw new Error('No se recibió un token de sesión válido.');
  }
  localStorage.setItem('kiriku_admin_token', res.token);
  localStorage.setItem('kiriku_user_email', res.user?.email || email.value.trim());
  if (res.user?.rol) {
    localStorage.setItem('kiriku_user_role', res.user.rol);
  }
  if (Array.isArray(res.user?.permisos)) {
    localStorage.setItem('kiriku_user_permissions', JSON.stringify(res.user.permisos));
  }
}

async function login() {
  if (!email.value.trim() || !password.value) {
    error.value = 'Ingresa tu correo y contraseña.';
    return;
  }
  busy.value = true;
  error.value = '';
  try {
    const res = await api.login({
      email: email.value.trim(),
      password: password.value,
    });
    persistSession(res);
    router.replace(String(route.query.redirect || '/admin'));
  } catch (err: any) {
    error.value = err?.response?.data?.error || err?.message || 'Correo o contraseña incorrectos.';
  } finally {
    busy.value = false;
  }
}

async function setupInitialAdmin() {
  if (!setupNombre.value.trim() || !email.value.trim() || !password.value) {
    error.value = 'Completa nombre, correo y contraseña.';
    return;
  }
  if (password.value !== setupConfirmPassword.value) {
    error.value = 'Las contraseñas no coinciden.';
    return;
  }
  busy.value = true;
  error.value = '';
  try {
    const res = await api.setupInitialAdmin({
      nombre: setupNombre.value.trim(),
      email: email.value.trim(),
      password: password.value,
    });
    persistSession(res);
    router.replace(String(route.query.redirect || '/admin'));
  } catch (err: any) {
    error.value = err?.response?.data?.error || err?.message || 'No se pudo configurar el administrador inicial.';
  } finally {
    busy.value = false;
  }
}

function fillEmail(selectedEmail: string) {
  email.value = selectedEmail;
  password.value = '';
  error.value = '';
}
</script>

<template>
  <div class="max-w-md mx-auto px-4 py-16">
    <div class="bg-white rounded-3xl border border-stone-200 p-8 shadow-sm space-y-6">
      <div class="text-center">
        <div class="w-12 h-12 bg-[#E8F6F8] text-[#1E7B85] rounded-2xl flex items-center justify-center mx-auto mb-3">
          <ShieldCheck class="w-6 h-6" />
        </div>
        <p class="text-xs font-bold uppercase tracking-wider text-[#1E7B85]">Kirikú Voluntariado</p>
        <h1 class="text-2xl font-extrabold text-stone-900 mt-1">
          {{ requiresSetup ? 'Configuración inicial' : 'Iniciar sesión' }}
        </h1>
        <p class="text-xs text-stone-500 mt-1">
          {{
            requiresSetup
              ? 'Crea la primera cuenta de Administrador (almacenamiento seguro con BCrypt)'
              : 'Acceso administrativo para revisión, roles y reportes'
          }}
        </p>
      </div>

      <div v-if="checkingSetup" class="text-center py-6 text-xs text-stone-500">
        Verificando estado de autenticación…
      </div>

      <!-- Formulario de primer arranque cuando no existe ningún administrador activo -->
      <form v-else-if="requiresSetup" @submit.prevent="setupInitialAdmin" class="space-y-4">
        <div>
          <label class="block text-xs font-semibold text-stone-700 mb-1">Nombre completo</label>
          <input
            v-model="setupNombre"
            type="text"
            required
            minlength="2"
            placeholder="Administrador Principal"
            class="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-[#289EAB] focus:outline-none"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-stone-700 mb-1">Correo electrónico</label>
          <input
            v-model="email"
            type="email"
            autocomplete="username"
            required
            placeholder="admin@kiriku.org"
            class="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-[#289EAB] focus:outline-none"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-stone-700 mb-1">
            Contraseña (mín. 8 caracteres, letras y números)
          </label>
          <input
            v-model="password"
            type="password"
            autocomplete="new-password"
            required
            minlength="8"
            placeholder="••••••••"
            class="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-[#289EAB] focus:outline-none"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-stone-700 mb-1">Confirmar contraseña</label>
          <input
            v-model="setupConfirmPassword"
            type="password"
            autocomplete="new-password"
            required
            minlength="8"
            placeholder="••••••••"
            class="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-[#289EAB] focus:outline-none"
          />
        </div>

        <p v-if="error" role="alert" class="text-xs font-semibold text-red-700 bg-red-50 p-3 rounded-xl border border-red-200 flex items-center gap-2">
          <AlertCircle class="w-4 h-4 text-red-600 shrink-0" />
          <span>{{ error }}</span>
        </p>

        <button
          type="submit"
          :disabled="busy"
          class="w-full rounded-xl bg-[#289EAB] hover:bg-[#1E7B85] px-4 py-2.5 text-sm font-bold text-white transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <UserPlus class="w-4 h-4" />
          <span>{{ busy ? 'Creando cuenta segura…' : 'Crear Administrador e Ingresar' }}</span>
        </button>
      </form>

      <!-- Formulario estándar de inicio de sesión -->
      <form v-else @submit.prevent="login" class="space-y-4">
        <div>
          <label class="block text-xs font-semibold text-stone-700 mb-1">Correo electrónico</label>
          <input
            v-model="email"
            type="email"
            autocomplete="username"
            required
            placeholder="correo@kiriku.org"
            class="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-[#289EAB] focus:outline-none"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-stone-700 mb-1">Contraseña</label>
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            required
            placeholder="••••••••"
            class="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-[#289EAB] focus:outline-none"
          />
        </div>

        <p v-if="error" role="alert" class="text-xs font-semibold text-red-700 bg-red-50 p-3 rounded-xl border border-red-200 flex items-center gap-2">
          <AlertCircle class="w-4 h-4 text-red-600 shrink-0" />
          <span>{{ error }}</span>
        </p>

        <button
          type="submit"
          :disabled="busy"
          class="w-full rounded-xl bg-[#289EAB] hover:bg-[#1E7B85] px-4 py-2.5 text-sm font-bold text-white transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <LogIn class="w-4 h-4" />
          <span>{{ busy ? 'Validando credenciales…' : 'Ingresar al panel' }}</span>
        </button>
      </form>

      <!-- Lista de cuentas activas (solo disponible en entorno de desarrollo, sin contraseñas embebidas) -->
      <div v-if="!requiresSetup && demoUsers.length" class="pt-4 border-t border-stone-100 space-y-2">
        <div class="flex items-center gap-1.5 text-[11px] font-bold text-stone-500 uppercase tracking-wider">
          <Info class="w-3.5 h-3.5 text-[#289EAB]" />
          <span>Cuentas registradas en desarrollo (clic para rellenar correo):</span>
        </div>

        <div class="grid grid-cols-2 gap-2 text-xs">
          <button
            v-for="u in demoUsers"
            :key="u.email"
            type="button"
            @click="fillEmail(u.email)"
            class="p-2.5 rounded-xl bg-stone-50 hover:bg-[#E8F6F8] hover:text-[#1E7B85] border border-stone-200 text-left cursor-pointer transition-all"
          >
            <span class="font-bold block truncate text-stone-900">{{ u.email }}</span>
            <span class="text-[10px] text-stone-500 block truncate">{{ u.nombre }} ({{ u.rol }})</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
