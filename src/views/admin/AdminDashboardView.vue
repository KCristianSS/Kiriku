<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { api } from '../../api/client';
import type { DashboardMetrics } from '../../types';
import { useRoute, useRouter } from 'vue-router';
import { supabaseAuth } from '../../auth';
import { useAuthAccess } from '../../composables/useAuthAccess';
import {
  ArrowRight,
  CheckSquare,
  Users,
  ShieldCheck,
  FolderKanban,
  UserCheck,
  Heart,
  RefreshCw,
  ExternalLink,
  FileCode,
  KeyRound,
  LogOut,
  Globe,
  Wrench,
  Brain,
  MessageCircle,
  HeartPulse,
  FileSpreadsheet,
  AlertCircle,
} from 'lucide-vue-next';

const route = useRoute();
const router = useRouter();
const { role, hasAnyPermission, canReadAudit, canManageRoles, refreshAccess } = useAuthAccess();

const deniedPath = computed(() => (typeof route.query.denied === 'string' ? route.query.denied : ''));

const canSeeProjectsMetrics = computed(() => hasAnyPermission(['projects.review', 'projects.publish']));
const canSeeApplicantsMetrics = computed(() =>
  hasAnyPermission([
    'applications.read',
    'applications.manage',
    'evaluations.initial',
    'evaluations.technical',
    'evaluations.personal',
    'evaluations.competency',
    'evaluations.health',
  ])
);
const canSeeDonationsMetrics = computed(() => hasAnyPermission(['donations.manage']));

const canProjectsReview = computed(() => hasAnyPermission(['projects.review']));
const canProjectsPublish = computed(() => hasAnyPermission(['projects.publish', 'projects.review']));
const canApplicantsRead = computed(() => hasAnyPermission(['applications.read']));
const hasProjectsSection = computed(
  () => canProjectsReview.value || canProjectsPublish.value || canApplicantsRead.value
);

const canEvalInitial = computed(() => hasAnyPermission(['evaluations.initial', 'applications.manage']));
const canEvalTechnical = computed(() => hasAnyPermission(['evaluations.technical', 'applications.manage']));
const canEvalPersonal = computed(() => hasAnyPermission(['evaluations.personal', 'applications.manage']));
const canEvalCompetency = computed(() => hasAnyPermission(['evaluations.competency', 'applications.manage']));
const canEvalHealth = computed(() => hasAnyPermission(['evaluations.health', 'applications.manage']));
const hasEvaluationsSection = computed(
  () =>
    canEvalInitial.value ||
    canEvalTechnical.value ||
    canEvalPersonal.value ||
    canEvalCompetency.value ||
    canEvalHealth.value
);

const canDonationsManage = computed(() => hasAnyPermission(['donations.manage']));
const canRolesManage = computed(() => hasAnyPermission(['roles.manage', 'users.manage_roles']));
const canAuditRead = computed(() => hasAnyPermission(['audit.read']));
const canSwaggerDocs = computed(() => role.value === 'administrador' || canManageRoles.value || canReadAudit.value);
const hasSystemSection = computed(
  () => canDonationsManage.value || canRolesManage.value || canAuditRead.value || canSwaggerDocs.value
);

const visibleModulesCount = computed(() => {
  const checks = [
    canEvalInitial.value,
    canEvalTechnical.value,
    canEvalPersonal.value,
    canEvalCompetency.value,
    canEvalHealth.value,
    canProjectsReview.value,
    canProjectsPublish.value,
    canApplicantsRead.value,
    canRolesManage.value,
    canDonationsManage.value,
    canAuditRead.value,
  ];
  return checks.filter(Boolean).length;
});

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

onMounted(async () => {
  await Promise.all([refreshAccess(), loadMetrics()]);
});
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
    <!-- Header Banner -->
    <div class="relative bg-white border border-stone-200 rounded-3xl p-6 sm:p-10 shadow-xs overflow-hidden">
      <div class="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#289EAB] via-[#F58F38] to-[#EB455F]"></div>

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-2 mb-2">
            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F6F8] text-[#1E7B85] text-xs font-semibold">
              <ShieldCheck class="w-3.5 h-3.5 text-[#289EAB]" />
              <span>Panel de Control & Reportes</span>
            </div>
            <span v-if="role" class="inline-flex items-center px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 text-[11px] font-bold uppercase tracking-wide">
              Rol: {{ role }}
            </span>
          </div>

          <h1 class="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
            Reportes y Administración
          </h1>
          <p class="text-stone-600 text-xs sm:text-sm mt-1">
            Módulos habilitados según los permisos asignados a tu rol actual.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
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

    <!-- Access denied banner -->
    <div v-if="deniedPath" role="alert" class="bg-red-50 border border-red-200 text-red-800 rounded-2xl p-4 text-sm flex items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <AlertCircle class="w-5 h-5 text-red-600 shrink-0" />
        <span>
          Acceso denegado: tu rol actual no tiene permisos para ingresar a <span class="font-mono font-semibold">{{ deniedPath }}</span>.
        </span>
      </div>
      <router-link to="/admin" class="text-xs font-bold underline shrink-0">Cerrar aviso</router-link>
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

    <div v-else-if="metrics && (canSeeProjectsMetrics || canSeeApplicantsMetrics || canSeeDonationsMetrics)" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <!-- Total Proyectos -->
      <div v-if="canSeeProjectsMetrics" class="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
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
      <div v-if="canSeeApplicantsMetrics" class="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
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
      <div v-if="canSeeApplicantsMetrics" class="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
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
      <div v-if="canSeeDonationsMetrics" class="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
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
    <div v-if="visibleModulesCount === 0" class="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center text-sm text-amber-900">
      Tu rol actual no tiene módulos administrativos asignados. Solicita a un Administrador que configure permisos para tu rol.
    </div>

    <div class="space-y-8">
      <!-- Section 1: Proyectos y Postulantes -->
      <section v-if="hasProjectsSection" class="space-y-3">
        <div class="flex items-center justify-between border-b border-stone-200 pb-2">
          <h2 class="text-xs font-bold uppercase tracking-wider text-stone-500">
            Proyectos y Postulantes
          </h2>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <router-link
            v-if="canProjectsReview"
            to="/admin/revision"
            class="bg-white rounded-2xl border border-stone-200 hover:border-[#289EAB] p-5 shadow-xs transition-all flex items-center justify-between group"
          >
            <div class="flex items-center gap-3.5">
              <div class="w-11 h-11 bg-[#E8F6F8] text-[#289EAB] rounded-xl flex items-center justify-center shrink-0">
                <CheckSquare class="w-5 h-5" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-stone-900 group-hover:text-[#289EAB] transition-colors">
                  Revisión de Proyectos
                </h3>
                <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
                  Aprobar o rechazar propuestas recibidas con motivo formal.
                </p>
              </div>
            </div>
            <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-[#289EAB] group-hover:translate-x-1 transition-all shrink-0" />
          </router-link>

          <router-link
            v-if="canProjectsPublish"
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
                  Controlar publicación y visibilidad de proyectos aprobados.
                </p>
              </div>
            </div>
            <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all shrink-0" />
          </router-link>

          <router-link
            v-if="canApplicantsRead"
            to="/admin/postulantes"
            class="bg-white rounded-2xl border border-stone-200 hover:border-[#F58F38] p-5 shadow-xs transition-all flex items-center justify-between group"
          >
            <div class="flex items-center gap-3.5">
              <div class="w-11 h-11 bg-[#FEF4EC] text-[#F58F38] rounded-xl flex items-center justify-center shrink-0">
                <Users class="w-5 h-5" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-stone-900 group-hover:text-[#F58F38] transition-colors">
                  Banco de Postulantes
                </h3>
                <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
                  Seguimiento por perfil y avance de las 5 etapas de selección.
                </p>
              </div>
            </div>
            <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-[#F58F38] group-hover:translate-x-1 transition-all shrink-0" />
          </router-link>
        </div>
      </section>

      <!-- Section 2: Evaluación de Voluntarios (5 Etapas) -->
      <section v-if="hasEvaluationsSection" class="space-y-3">
        <div class="flex items-center justify-between border-b border-stone-200 pb-2">
          <h2 class="text-xs font-bold uppercase tracking-wider text-stone-500">
            Evaluación de Voluntarios (5 Etapas)
          </h2>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <router-link
            v-if="canEvalInitial"
            to="/admin/evaluacion-inicial"
            class="bg-white rounded-2xl border border-stone-200 hover:border-[#0D9488] p-5 shadow-xs transition-all flex items-center justify-between group"
          >
            <div class="flex items-center gap-3.5">
              <div class="w-11 h-11 bg-teal-50 text-teal-600 rounded-xl flex items-center justify-center shrink-0">
                <UserCheck class="w-5 h-5" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-stone-900 group-hover:text-teal-700 transition-colors">
                  1. Evaluación Inicial
                </h3>
                <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
                  Validar mayoría de edad (+18) y requisitos documentales iniciales.
                </p>
              </div>
            </div>
            <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-teal-600 group-hover:translate-x-1 transition-all shrink-0" />
          </router-link>

          <router-link
            v-if="canEvalTechnical"
            to="/admin/evaluacion-tecnica"
            class="bg-white rounded-2xl border border-stone-200 hover:border-[#F58F38] p-5 shadow-xs transition-all flex items-center justify-between group"
          >
            <div class="flex items-center gap-3.5">
              <div class="w-11 h-11 bg-amber-50 text-[#F58F38] rounded-xl flex items-center justify-center shrink-0">
                <Wrench class="w-5 h-5" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-stone-900 group-hover:text-[#F58F38] transition-colors">
                  2. Evaluación Técnica
                </h3>
                <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
                  Valoración técnica por Socio Territorial y habilitación a entrevista.
                </p>
              </div>
            </div>
            <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-[#F58F38] group-hover:translate-x-1 transition-all shrink-0" />
          </router-link>

          <router-link
            v-if="canEvalPersonal"
            to="/admin/evaluacion-personal"
            class="bg-white rounded-2xl border border-stone-200 hover:border-sky-600 p-5 shadow-xs transition-all flex items-center justify-between group"
          >
            <div class="flex items-center gap-3.5">
              <div class="w-11 h-11 bg-sky-50 text-sky-700 rounded-xl flex items-center justify-center shrink-0">
                <MessageCircle class="w-5 h-5" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-stone-900 group-hover:text-sky-700 transition-colors">
                  3. Evaluación Personal
                </h3>
                <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
                  Registrar entrevistas, motivación y compromiso social del postulante.
                </p>
              </div>
            </div>
            <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-sky-600 group-hover:translate-x-1 transition-all shrink-0" />
          </router-link>

          <router-link
            v-if="canEvalCompetency"
            to="/admin/evaluacion-competencias"
            class="bg-white rounded-2xl border border-stone-200 hover:border-violet-500 p-5 shadow-xs transition-all flex items-center justify-between group"
          >
            <div class="flex items-center gap-3.5">
              <div class="w-11 h-11 bg-violet-50 text-violet-600 rounded-xl flex items-center justify-center shrink-0">
                <Brain class="w-5 h-5" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-stone-900 group-hover:text-violet-700 transition-colors">
                  4. Evaluación por Competencias
                </h3>
                <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
                  Valorar trabajo en equipo, comunicación, liderazgo y adaptación.
                </p>
              </div>
            </div>
            <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-violet-600 group-hover:translate-x-1 transition-all shrink-0" />
          </router-link>

          <router-link
            v-if="canEvalHealth"
            to="/admin/evaluacion-salud"
            class="bg-white rounded-2xl border border-stone-200 hover:border-[#EB455F] p-5 shadow-xs transition-all flex items-center justify-between group"
          >
            <div class="flex items-center gap-3.5">
              <div class="w-11 h-11 bg-rose-50 text-[#EB455F] rounded-xl flex items-center justify-center shrink-0">
                <HeartPulse class="w-5 h-5" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-stone-900 group-hover:text-[#EB455F] transition-colors">
                  5. Evaluación de Salud
                </h3>
                <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
                  Valoración física y psicológica confidencial previa a la admisión final.
                </p>
              </div>
            </div>
            <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-[#EB455F] group-hover:translate-x-1 transition-all shrink-0" />
          </router-link>
        </div>
      </section>

      <!-- Section 3: Donaciones, Accesos y Sistema -->
      <section v-if="hasSystemSection" class="space-y-3">
        <div class="flex items-center justify-between border-b border-stone-200 pb-2">
          <h2 class="text-xs font-bold uppercase tracking-wider text-stone-500">
            Donaciones, Accesos y Sistema
          </h2>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <router-link
            v-if="canDonationsManage"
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
                  Registrar entregas y seguimiento de donante a proyecto receptor.
                </p>
              </div>
            </div>
            <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-[#EB455F] group-hover:translate-x-1 transition-all shrink-0" />
          </router-link>

          <router-link
            v-if="canRolesManage"
            to="/admin/roles"
            class="bg-white rounded-2xl border border-stone-200 hover:border-stone-800 p-5 shadow-xs transition-all flex items-center justify-between group"
          >
            <div class="flex items-center gap-3.5">
              <div class="w-11 h-11 bg-stone-100 text-stone-800 rounded-xl flex items-center justify-center shrink-0">
                <KeyRound class="w-5 h-5" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-stone-900 group-hover:text-stone-800 transition-colors">
                  Roles, Permisos y Usuarios
                </h3>
                <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
                  Cuentas internas, asignación de roles, permisos y contraseñas.
                </p>
              </div>
            </div>
            <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-stone-800 group-hover:translate-x-1 transition-all shrink-0" />
          </router-link>

          <router-link
            v-if="canAuditRead"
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
                  Bitácora de exportaciones CSV, accesos RBAC y estado de caché.
                </p>
              </div>
            </div>
            <ArrowRight class="w-4 h-4 text-stone-400 group-hover:text-[#1E7B85] group-hover:translate-x-1 transition-all shrink-0" />
          </router-link>

          <a
            v-if="canSwaggerDocs"
            href="/api-docs"
            target="_blank"
            rel="noopener noreferrer"
            class="bg-white rounded-2xl border border-stone-200 hover:border-[#289EAB] p-5 shadow-xs transition-all flex items-center justify-between group"
          >
            <div class="flex items-center gap-3.5">
              <div class="w-11 h-11 bg-[#E8F6F8] text-[#1E7B85] rounded-xl flex items-center justify-center shrink-0">
                <FileCode class="w-5 h-5" />
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="text-sm font-bold text-stone-900 group-hover:text-[#1E7B85] transition-colors">
                    Documentación API (Swagger)
                  </h3>
                  <span class="bg-[#E8F6F8] text-[#1E7B85] text-[10px] font-bold px-1.5 py-0.5 rounded border border-[#289EAB]/30">
                    OpenAPI
                  </span>
                </div>
                <p class="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
                  Colección interactiva de endpoints REST del sistema.
                </p>
              </div>
            </div>
            <ExternalLink class="w-4 h-4 text-stone-400 group-hover:text-[#1E7B85] transition-all shrink-0" />
          </a>
        </div>
      </section>
    </div>
  </div>
</template>
