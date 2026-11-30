import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import ProjectsCatalogView from '../views/ProjectsCatalogView.vue';
import ApplyView from '../views/ApplyView.vue';
import ApplicationStatusView from '../views/ApplicationStatusView.vue';
import ProjectStatusView from '../views/ProjectStatusView.vue';
import ProposeProjectView from '../views/ProposeProjectView.vue';
import DonationsView from '../views/DonationsView.vue';
import DonateOfferView from '../views/DonateOfferView.vue';
import AdminDashboardView from '../views/admin/AdminDashboardView.vue';
import ProjectReviewView from '../views/admin/ProjectReviewView.vue';
import ApplicantsPoolView from '../views/admin/ApplicantsPoolView.vue';
import RolesManagementView from '../views/admin/RolesManagementView.vue';
import InitialEvaluationView from '../views/admin/InitialEvaluationView.vue';
import TechnicalEvaluationView from '../views/admin/TechnicalEvaluationView.vue';
import CompetencyEvaluationView from '../views/admin/CompetencyEvaluationView.vue';
import PersonalEvaluationView from '../views/admin/PersonalEvaluationView.vue';
import HealthEvaluationView from '../views/admin/HealthEvaluationView.vue';
import PublishedProjectsView from '../views/admin/PublishedProjectsView.vue';
import AuditLogsView from '../views/admin/AuditLogsView.vue';
import LoginView from '../views/LoginView.vue';
import { supabaseAuth } from '../auth';


const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
  },
  {
    path: '/',
    name: 'catalog',
    component: ProjectsCatalogView,
  },
  {
    path: '/postular/:id?',
    name: 'apply',
    component: ApplyView,
  },
  {
    path: '/seguimiento',
    name: 'status',
    component: ApplicationStatusView,
  },
  {
    path: '/seguimiento-proyecto',
    name: 'project-status',
    component: ProjectStatusView,
  },
  {
    path: '/proponer',
    name: 'propose',
    component: ProposeProjectView,
  },
  {
    path: '/donaciones',
    name: 'donations',
    component: DonationsView,
  },
  {
    path: '/ofrecer-donacion',
    name: 'donate-offer',
    component: DonateOfferView,
  },
  {
    path: '/necesidades-donacion',
    redirect: { path: '/donaciones', query: { tab: 'necesidades' } },
  },
  {
    path: '/historial-donaciones',
    redirect: { path: '/donaciones', query: { tab: 'historial' } },
  },
  {
    path: '/admin',
    name: 'admin-dashboard',
    component: AdminDashboardView,
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/revision',
    name: 'admin-review',
    component: ProjectReviewView,
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/postulantes',
    name: 'admin-applicants',
    component: ApplicantsPoolView,
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/roles',
    name: 'admin-roles',
    component: RolesManagementView,
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/evaluacion-inicial',
    name: 'admin-initial-evaluation',
    component: InitialEvaluationView,
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/evaluacion-tecnica',
    name: 'admin-technical-evaluation',
    component: TechnicalEvaluationView,
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/evaluacion-competencias',
    name: 'admin-competency-evaluation',
    component: CompetencyEvaluationView,
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/evaluacion-personal',
    name: 'admin-personal-evaluation',
    component: PersonalEvaluationView,
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/evaluacion-salud',
    name: 'admin-health-evaluation',
    component: HealthEvaluationView,
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/publicacion',
    name: 'admin-publish',
    component: PublishedProjectsView,
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/logs',
    name: 'admin-logs',
    component: AuditLogsView,
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/donaciones',
    name: 'admin-donations',
    component: DonationsView,
    meta: { requiresAuth: true },
  },

  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});

router.beforeEach(async (to) => {
  if (to.meta.requiresAuth) {
    if (typeof window !== 'undefined' && localStorage.getItem('kiriku_admin_token')) {
      return true;
    }
    const { data } = (await supabaseAuth?.auth.getSession()) ?? { data: { session: null } };
    if (!data.session) {
      return { name: 'login', query: { redirect: to.fullPath } };
    }
  }
  return true;
});

export default router;
