import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/HomeView.vue')
  },
  {
    path: '/SearchCinema',
    name: 'SearchCinema',
    component: () => import('../views/SearchCinema.vue')
  },
  {
    path: '/SearchCinema/detail',
    name: 'CinemaDetail',
    component: () => import('../views/CinemaDetail.vue')
  }
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
});

export default router;
