<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { api } from '../../api/client';
import type { DashboardMetrics } from '../../types';
import { useRouter } from 'vue-router';
import { supabaseAuth } from '../../auth';
import {
  LayoutDashboard,
  ArrowRight,
  CheckSquare,
  Users,
  ShieldCheck,
  FolderKanban,
  UserCheck,
  Heart,
  TrendingUp,
  RefreshCw,
  ExternalLink,
  FileCode,
  KeyRound,
  UserPlus,
  LogOut,
  Globe,
  Wrench,
  Brain,
  MessageCircle,
  HeartPulse,
  FileSpreadsheet,
} from 'lucide-vue-next';

const router = useRouter();

async function logout() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('kiriku_admin_token');
    localStorage.removeItem('kiriku_user_email');
    localStorage.removeItem('kiriku_user_role');
    localStorage.removeItem('kiriku_user_permissions');
  }
  try {
    if (supabaseAuth) {
      await supabaseAuth.auth.signOut();
    }
  } catch {}
  router.push('/login');
}

const metrics = ref<DashboardMetrics | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);

async function loadMetrics() {
  loading.value = true;
  error.value = null;
  try {
    metrics.value = await api.getMetrics();
  } catch (err: any) {
    error.value = err?.response?.data?.error || 'Error al cargar métricas del panel';
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadMetrics();
});
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
    <!-- Header Banner -->
    <div class="relative bg-white border border-stone-200 rounded-3xl p-6 sm:p-10 shadow-xs overflow-hidden">
      <div class="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#289EAB] via-[#F58F38] to-[#EB455F]"></div>

      <div class="flex flex-col sm:row sm:items-center justify-between gap-4">
        <div>
          <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F6F8] text-[#1E7B85] text-xs font-semibold mb-2">
            <ShieldCheck class="w-3.5 h-3.5 text-[#289EAB]" />
            <span>Panel de Control & Reportes</span>
          </div>

          <h1 class="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
            Reportes y Administración
          </h1>
          <p class="text-stone-600 text-xs sm:text-sm mt-1">
            Supervisión integral de proyectos, postulaciones comunitarias, donaciones y gestión de roles.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <router-link
            to="/admin/logs"
            class="px-4 py-2 bg-[#289EAB] hover:bg-[#1E7B85] text-white text-xs font-semibold rounded-xl transition-all inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet class="w-3.5 h-3.5" />
            <span>Logs y Caché</span>
          </router-link>

          <router-link
            to="/admin/roles"
            class="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl transition-all inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0"
          >
            <KeyRound class="w-3.5 h-3.5" />
            <span>Roles y Usuarios</span>
          </router-link>

          <button
            @click="loadMetrics"
            :disabled="loading"
            class="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw :class="['w-3.5 h-3.5', loading ? 'animate-spin' : '']" />
            <span>Actualizar</span>
          </button>

          <button
            @click="logout"
            class="px-3.5 py-2 bg-stone-100 hover:bg-red-50 hover:text-red-700 text-stone-700 text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer border border-stone-200"
            title="Cerrar sesión"
          >
            <LogOut class="w-3.5 h-3.5 text-red-500" />
            <span>Salir</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Error state -->
    <div v-if="error" role="alert" class="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm flex items-center justify-between">
      <span>{{ error }}</span>
      <button @click="loadMetrics" class="underline font-semibold ml-4">Reintentar</button>
    </div>

    <!-- Metrics Cards Grid -->
    <div v-if="loading && !metrics" class="py-16 text-center text-xs text-stone-500">
      Cargando indicadores desde Supabase...
    </div>

    <div v-else-if="metrics" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <!-- Total Proyectos -->
      <div class="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
        <div class="flex items-center justify-between text-xs text-stone-500 mb-2">
          <span>Proyectos Totales</span>
          <FolderKanban class="w-4 h-4 text-[#289EAB]" />
        </div>
        <div class="text-2xl font-extrabold text-stone-900 font-mono">
          {{ metrics.totalProyectos }}
        </div>
        <div class="text-[11px] text-stone-500 mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span class="text-emerald-700 font-semibold">{{ metrics.proyectosPublicados ?? metrics.proyectosAprobados }} publicados</span>
          <span>·</span>
          <span class="text-stone-700 font-semibold">{{ metrics.proyectosAprobados }} aprobados</span>
          <span>·</span>
          <span class="text-amber-700 font-semibold">{{ metrics.proyectosPendientes }} pendientes</span>
        </div>
      </div>

      <!-- Postulantes Registrados -->
      <div class="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
        <div class="flex items-center justify-between text-xs text-stone-500 mb-2">
          <span>Banco de Postulantes</span>
          <Users class="w-4 h-4 text-[#F58F38]" />
        </div>
        <div class="text-2xl font-extrabold text-stone-900 font-mono">
          {{ metrics.totalPostulantes }}
        </div>
        <div class="text-[11px] text-stone-500 mt-2">
          Voluntarios únicos en la base de datos
        </div>
      </div>

      <!-- Postulaciones Activas -->
      <div class="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
        <div class="flex items-center justify-between text-xs text-stone-500 mb-2">
          <span>Postulaciones en Proceso</span>
          <UserCheck class="w-4 h-4 text-emerald-600" />
        </div>
        <div class="text-2xl font-extrabold text-stone-900 font-mono">
          {{ metrics.postulacionesEnProceso }}
        </div>
        <div class="text-[11px] text-stone-500 mt-2">
          En evaluación de 5 etapas
        </div>
      </div>

      <!-- Donaciones -->
      <div class="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
        <div class="flex items-center justify-between text-xs text-stone-500 mb-2">
          <span>Fondos Recaudados</span>
          <Heart class="w-4 h-4 text-[#EB455F]" />
        </div>
        <div class="text-2xl font-extrabold text-stone-900 font-mono">
          {{ Number(metrics.totalDonacionesBob).toLocaleString('es-BO', { minimumFractionDigits: 2 }) }} Bs.
        </div>
        <div class="text-[11px] text-stone-500 mt-2">
          + {{ metrics.totalDonacionesEspecie }} donaciones en especie
        </div>
      </div>
    </div>

    <!-- Quick Navigation to Admin Modules -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <router-link
        to="/admin/evaluacion-inicial"
        class="bg-white rounded-2xl border border-stone-200 hover:border-[#0D9488] p-5 shadow-xs transition-all flex items-center justify-between group"
      >
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 bg-teal-50 text-teal-600 rounded-xl flex items-center justify-center shrink-0">
            <UserCheck class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-stone-900 group-hover:text-teal-700 transition-colors">
              Evaluación Inicial
            </h3>
            <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
              Validar mayoría de edad (+18) y requisitos para etapa técnica (KIR-24).
            </p>
          </div>
        </div>
        <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-teal-600 group-hover:translate-x-1 transition-all shrink-0" />
      </router-link>

      <router-link
        to="/admin/evaluacion-tecnica"
        class="bg-white rounded-2xl border border-stone-200 hover:border-[#F58F38] p-5 shadow-xs transition-all flex items-center justify-between group"
      >
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 bg-amber-50 text-[#F58F38] rounded-xl flex items-center justify-center shrink-0">
            <Wrench class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-stone-900 group-hover:text-[#F58F38] transition-colors">
              Evaluación Técnica
            </h3>
            <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
              Valoración técnica por Socio Territorial y paso a entrevista (KIR-25).
            </p>
          </div>
        </div>
        <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-[#F58F38] group-hover:translate-x-1 transition-all shrink-0" />
      </router-link>

      <router-link
        to="/admin/evaluacion-personal"
        class="bg-white rounded-2xl border border-stone-200 hover:border-sky-600 p-5 shadow-xs transition-all flex items-center justify-between group"
      >
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 bg-sky-50 text-sky-700 rounded-xl flex items-center justify-center shrink-0">
            <MessageCircle class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-stone-900 group-hover:text-sky-700 transition-colors">
              Evaluación Personal
            </h3>
            <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
              Registrar entrevistas, motivación y compromiso social (KIR-26).
            </p>
          </div>
        </div>
        <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-sky-600 group-hover:translate-x-1 transition-all shrink-0" />
      </router-link>

      <router-link
        to="/admin/evaluacion-competencias"
        class="bg-white rounded-2xl border border-stone-200 hover:border-violet-500 p-5 shadow-xs transition-all flex items-center justify-between group"
      >
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 bg-violet-50 text-violet-600 rounded-xl flex items-center justify-center shrink-0">
            <Brain class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-stone-900 group-hover:text-violet-700 transition-colors">
              Evaluación por Competencias
            </h3>
            <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
              Valorar trabajo en equipo, comunicación, liderazgo y adaptación (KIR-27).
            </p>
          </div>
        </div>
        <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-violet-600 group-hover:translate-x-1 transition-all shrink-0" />
      </router-link>

      <router-link
        to="/admin/evaluacion-salud"
        class="bg-white rounded-2xl border border-stone-200 hover:border-[#EB455F] p-5 shadow-xs transition-all flex items-center justify-between group"
      >
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 bg-rose-50 text-[#EB455F] rounded-xl flex items-center justify-center shrink-0">
            <HeartPulse class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-stone-900 group-hover:text-[#EB455F] transition-colors">
              Evaluación Salud
            </h3>
            <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
              Evaluación física y psicológica con control de acceso RBAC (KIR-28).
            </p>
          </div>
        </div>
        <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-[#EB455F] group-hover:translate-x-1 transition-all shrink-0" />
      </router-link>

      <router-link
        to="/admin/revision"
        class="bg-white rounded-2xl border border-stone-200 hover:border-[#289EAB] p-5 shadow-xs transition-all flex items-center justify-between group"
      >
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 bg-[#E8F6F8] text-[#289EAB] rounded-xl flex items-center justify-center shrink-0">
            <CheckSquare class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-stone-900 group-hover:text-[#289EAB] transition-colors">
              Revisión Proyectos
            </h3>
            <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
              Aprobar o rechazar propuestas con motivo formal (KIR-21).
            </p>
          </div>
        </div>
        <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-[#289EAB] group-hover:translate-x-1 transition-all shrink-0" />
      </router-link>

      <router-link
        to="/admin/publicacion"
        class="bg-white rounded-2xl border border-stone-200 hover:border-emerald-600 p-5 shadow-xs transition-all flex items-center justify-between group"
      >
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
            <Globe class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-stone-900 group-hover:text-emerald-700 transition-colors">
              Publicar Proyectos
            </h3>
            <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
              Controlar publicación y visibilidad de proyectos aprobados (KIR-22).
            </p>
          </div>
        </div>
        <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all shrink-0" />
      </router-link>

      <router-link
        to="/admin/postulantes"
        class="bg-white rounded-2xl border border-stone-200 hover:border-[#F58F38] p-5 shadow-xs transition-all flex items-center justify-between group"
      >
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 bg-[#FEF4EC] text-[#F58F38] rounded-xl flex items-center justify-center shrink-0">
            <Users class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-stone-900 group-hover:text-[#F58F38] transition-colors">
              Banco Postulantes
            </h3>
            <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
              Seguimiento por perfil y avance de 5 etapas (KIR-18).
            </p>
          </div>
        </div>
        <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-[#F58F38] group-hover:translate-x-1 transition-all shrink-0" />
      </router-link>

      <router-link
        to="/admin/roles"
        class="bg-white rounded-2xl border border-stone-200 hover:border-stone-800 p-5 shadow-xs transition-all flex items-center justify-between group"
      >
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 bg-stone-100 text-stone-800 rounded-xl flex items-center justify-center shrink-0">
            <KeyRound class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-stone-900 group-hover:text-stone-800 transition-colors">
              Roles y Permisos
            </h3>
            <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
              Gestión de roles RBAC y usuarios del sistema (RF-01).
            </p>
          </div>
        </div>
        <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-stone-800 group-hover:translate-x-1 transition-all shrink-0" />
      </router-link>

      <router-link
        to="/admin/donaciones"
        class="bg-white rounded-2xl border border-stone-200 hover:border-[#EB455F] p-5 shadow-xs transition-all flex items-center justify-between group"
      >
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 bg-[#FDECEF] text-[#EB455F] rounded-xl flex items-center justify-center shrink-0">
            <Heart class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-stone-900 group-hover:text-[#EB455F] transition-colors">
              Donaciones y Trazabilidad
            </h3>
            <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
              Registrar entregas y vínculo donante → donación → receptor (KIR-32).
            </p>
          </div>
        </div>
        <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-[#EB455F] group-hover:translate-x-1 transition-all shrink-0" />
      </router-link>

      <router-link
        to="/admin/logs"
        class="bg-white rounded-2xl border border-stone-200 hover:border-[#289EAB] p-5 shadow-xs transition-all flex items-center justify-between group"
      >
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 bg-[#E8F6F8] text-[#1E7B85] rounded-xl flex items-center justify-center shrink-0">
            <FileSpreadsheet class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-stone-900 group-hover:text-[#1E7B85] transition-colors">
              Logs y Caché del Sistema
            </h3>
            <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
              Bitácora de exportaciones CSV (tamaño, duración), accesos RBAC y estado de caché.
            </p>
          </div>
        </div>
        <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-[#1E7B85] group-hover:translate-x-1 transition-all shrink-0" />
      </router-link>


      <!-- Swagger Documentation Card -->
      <a
        href="/api-docs"
        target="_blank"
        rel="noopener noreferrer"
        class="bg-white rounded-2xl border border-stone-200 hover:border-[#289EAB] p-6 shadow-xs transition-all flex items-center justify-between group sm:col-span-2 lg:col-span-3"
      >
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 bg-[#E8F6F8] text-[#1E7B85] rounded-xl flex items-center justify-center">
            <FileCode class="w-6 h-6" />
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-base font-bold text-stone-900 group-hover:text-[#1E7B85] transition-colors">
                Documentación Swagger UI (Colección de Endpoints REST)
              </h3>
              <span class="bg-[#E8F6F8] text-[#1E7B85] text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#289EAB]/30">
                OpenAPI 3.0
              </span>
            </div>
            <p class="text-xs text-stone-500 mt-0.5">
              Colección completa e interactiva de endpoints para probar: Proyectos, Postulaciones, Validación de Mayoría de Edad, Evaluaciones en 5 etapas, Donaciones, Roles y Métricas.
            </p>
          </div>
        </div>
        <ExternalLink class="w-5 h-5 text-stone-400 group-hover:text-[#1E7B85] transition-all" />
      </a>
    </div>
  </div>
</template>
