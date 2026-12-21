import { HttpInterceptorFn } from '@angular/common/http';

// id_token = Google ID token (sent to backend for authentication)
// token    = auth guard token (local auth check; may be dev-bypass-token)
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('id_token');

  if (token) {
    const authReq = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${token}`)
    });
    return next(authReq);
  }

  return next(req);
};
