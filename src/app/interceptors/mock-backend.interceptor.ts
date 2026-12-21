import { HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { Observable, delay, from, of, switchMap, throwError } from 'rxjs';
import { Employee } from '../services/employee.model';

// In-browser fake of the ASP.NET Core API, used by the demo build (environment.demoMode).
// Data lives in localStorage so changes survive a page refresh.
const STORE_KEY = 'demo_employees';
const LATENCY_MS = 300;

const avatar = (name: string, bg: string) =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${bg}&color=fff&size=128&bold=true&rounded=true`;

const SEED: Employee[] = [
  { id: 1,  name: 'Tamilmani Murugan', email: 'tamilmani@example.com', department: 'Development', role: 'Angular Developer',   experience: '3 Years',  status: 'Active',   performance: 92, salary: 65000, image: avatar('Tamilmani Murugan', '2563eb') },
  { id: 2,  name: 'Rahul Kumar',       email: 'rahul@example.com',     department: 'Backend',     role: '.NET Developer',      experience: '5 Years',  status: 'Active',   performance: 88, salary: 78000, image: avatar('Rahul Kumar', '7c3aed') },
  { id: 3,  name: 'Priya Sharma',      email: 'priya@example.com',     department: 'UI/UX',       role: 'UI Designer',         experience: '4 Years',  status: 'Active',   performance: 90, salary: 62000, image: avatar('Priya Sharma', 'db2777') },
  { id: 4,  name: 'Karthika Raj',      email: 'karthika@example.com',  department: 'Testing',     role: 'QA Engineer',         experience: '2 Years',  status: 'On Leave', performance: 81, salary: 48000, image: avatar('Karthika Raj', '059669') },
  { id: 5,  name: 'Sneha Iyer',        email: 'sneha@example.com',     department: 'HR',          role: 'HR Manager',          experience: '7 Years',  status: 'Active',   performance: 86, salary: 72000, image: avatar('Sneha Iyer', 'ea580c') },
  { id: 6,  name: 'Arun Prakash',      email: 'arun@example.com',      department: 'Support',     role: 'Support Engineer',    experience: '3 Years',  status: 'Active',   performance: 77, salary: 45000, image: avatar('Arun Prakash', '0891b2') },
  { id: 7,  name: 'Divya Lakshmi',     email: 'divya@example.com',     department: 'Development', role: 'Frontend Developer',  experience: '2 Years',  status: 'Active',   performance: 84, salary: 52000, image: avatar('Divya Lakshmi', '4f46e5') },
  { id: 8,  name: 'Vijay Anand',       email: 'vijay@example.com',     department: 'Security',    role: 'Security Analyst',    experience: '6 Years',  status: 'Active',   performance: 89, salary: 81000, image: avatar('Vijay Anand', 'dc2626') },
  { id: 9,  name: 'Meena Ravi',        email: 'meena@example.com',     department: 'Finance',     role: 'Accountant',          experience: '8+ Years', status: 'Active',   performance: 91, salary: 70000, image: avatar('Meena Ravi', '65a30d') },
  { id: 10, name: 'Suresh Babu',       email: 'suresh@example.com',    department: 'Marketing',   role: 'Marketing Lead',      experience: '5 Years',  status: 'On Leave', performance: 79, salary: 66000, image: avatar('Suresh Babu', 'c026d3') },
  { id: 11, name: 'Lavanya Devi',      email: 'lavanya@example.com',   department: 'Testing',     role: 'Automation Engineer', experience: '4 Years',  status: 'Active',   performance: 87, salary: 58000, image: avatar('Lavanya Devi', '0d9488') },
  { id: 12, name: 'Naveen Kumar',      email: 'naveen@example.com',    department: 'Backend',     role: 'DevOps Engineer',     experience: '6 Years',  status: 'Active',   performance: 85, salary: 76000, image: avatar('Naveen Kumar', '9333ea') },
];

// Photos uploaded during an edit; the edit form never sends data: URLs back on PUT,
// so the mock keeps them here like the real server keeps the stored file.
const pendingPhotos = new Map<number, string>();

function load(): Employee[] {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  // Spread join dates over recent months so the monthly reports have variety
  const monthsAgo = [0, 0, 1, 0, 2, 1, 0, 3, 0, 1, 2, 0];
  const seeded = SEED.map((e, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - monthsAgo[i % monthsAgo.length]);
    const joined = d.toISOString();
    return { ...e, createdAtUtc: joined, updatedAtUtc: joined };
  });
  save(seeded);
  return seeded;
}

function save(list: Employee[]): void {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch {}
}

function ok<T>(body: T, status = 200): Observable<HttpResponse<T>> {
  return of(new HttpResponse({ status, body })).pipe(delay(LATENCY_MS));
}

function fail(req: HttpRequest<unknown>, status: number, message: string): Observable<never> {
  return throwError(() => new HttpErrorResponse({ status, url: req.url, error: { message } }));
}

function readAsDataUrl(file: Blob): Observable<string> {
  return from(new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  }));
}

export const mockBackendInterceptor: HttpInterceptorFn = (req, next) => {
  const match = req.url.match(/\/api\/(.+?)\/?$/);
  if (!match) return next(req);

  const path = match[1];
  const segments = path.split('/');

  if (path === 'auth/login') {
    return ok({ token: 'dev-bypass-token' });
  }

  if (segments[0] !== 'employees') {
    return fail(req, 404, `Not found: ${path}`);
  }

  const list = load();
  const id = segments[1] && segments[1] !== 'search' ? Number(segments[1]) : null;

  // GET /employees/search?q=
  if (req.method === 'GET' && segments[1] === 'search') {
    const q = (req.params.get('q') ?? '').toLowerCase();
    return ok(list.filter(e =>
      e.name.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      e.department.toLowerCase().includes(q)
    ));
  }

  // GET /employees
  if (req.method === 'GET' && id === null) {
    return ok(list);
  }

  // POST /employees
  if (req.method === 'POST' && id === null) {
    const now = new Date().toISOString();
    const created: Employee = {
      ...(req.body as Employee),
      id: Math.max(0, ...list.map(e => e.id ?? 0)) + 1,
      createdAtUtc: now,
      updatedAtUtc: now,
    };
    save([created, ...list]);
    return ok(created, 201);
  }

  const index = list.findIndex(e => e.id === id);
  if (index === -1) {
    return fail(req, 404, 'Employee not found');
  }

  // POST /employees/:id/photo
  if (req.method === 'POST' && segments[2] === 'photo') {
    const file = (req.body as FormData).get('photo') as Blob;
    return readAsDataUrl(file).pipe(
      switchMap(imageUrl => {
        pendingPhotos.set(id!, imageUrl);
        list[index] = { ...list[index], image: imageUrl };
        save(list);
        return ok({ imageUrl });
      })
    );
  }

  // GET /employees/:id
  if (req.method === 'GET') {
    return ok(list[index]);
  }

  // PUT /employees/:id
  if (req.method === 'PUT') {
    const body = req.body as Employee;
    const updated: Employee = {
      ...list[index],
      ...body,
      id: id!,
      image: pendingPhotos.get(id!) ?? body.image,
      updatedAtUtc: new Date().toISOString(),
    };
    pendingPhotos.delete(id!);
    list[index] = updated;
    save(list);
    return ok(updated);
  }

  // DELETE /employees/:id
  if (req.method === 'DELETE') {
    list.splice(index, 1);
    save(list);
    return ok(null, 204);
  }

  return fail(req, 405, `Method not allowed: ${req.method}`);
};
