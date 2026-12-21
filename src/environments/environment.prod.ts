// Demo build (GitHub Pages) — no backend; all /api calls are served by the in-browser mock backend
export const environment = {
  production: true,
  demoMode: true,
  apiUrl: '/api',
  devBypassAuth: true,
  googleClientId: '',
  googleClientSecret: '',
};
