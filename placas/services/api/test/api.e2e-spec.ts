import { NestExpressApplication } from '@nestjs/platform-express';
import { JwtModule } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { configureApp } from '../src/main';
import { env } from '../src/config/env';
import { UserRole } from '../src/common/types/auth-user';
import { AdminController } from '../src/modules/admin/admin.controller';
import { AuthController } from '../src/modules/auth/auth.controller';
import { AuthService } from '../src/modules/auth/auth.service';
import { User } from '../src/modules/auth/user.entity';
import { HealthController } from '../src/modules/health/health.controller';
import { FilesController } from '../src/modules/history/files.controller';
import { HistoryController } from '../src/modules/history/history.controller';
import { History } from '../src/modules/history/history.entity';
import { HistoryService } from '../src/modules/history/history.service';
import { Report } from '../src/modules/reports/report.entity';
import { ReportsController } from '../src/modules/reports/reports.controller';
import { ReportsService } from '../src/modules/reports/reports.service';
import { OcrService } from '../src/modules/scan/ocr.service';
import { ScanController } from '../src/modules/scan/scan.controller';
import { InMemoryRepository } from './in-memory-repository';

// PNG de 1x1 px
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

describe('GodEye API (e2e, BD en memoria)', () => {
  let app: NestExpressApplication;
  let http: ReturnType<typeof request>;
  let userToken: string;
  let otherToken: string;
  let adminToken: string;
  let reportId: string;
  let ocrText = '';
  let ocrConfidence: number | null = 90;

  beforeAll(async () => {
    const users = new InMemoryRepository({ role: UserRole.USER, isActive: true }, ['password']);
    const reports: InMemoryRepository = new InMemoryRepository();
    const history: InMemoryRepository = new InMemoryRepository({}, [], {
      report: { repo: () => reports, fk: 'reportId' },
    });

    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({ global: true, secret: env.jwt.secret, signOptions: { expiresIn: 3600 } })],
      controllers: [AuthController, ReportsController, HistoryController, FilesController, AdminController, HealthController, ScanController],
      providers: [
        AuthService,
        ReportsService,
        HistoryService,
        { provide: getRepositoryToken(User), useValue: users },
        { provide: getRepositoryToken(Report), useValue: reports },
        { provide: getRepositoryToken(History), useValue: history },
        { provide: DataSource, useValue: { query: async () => [1] } },
        { provide: OcrService, useValue: { read: async () => ({ provider: 'tesseract', readings: [{ text: ocrText, confidence: ocrConfidence }] }) } },
      ],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    http = request(app.getHttpServer());
  });

  afterAll(() => app.close());

  it('GET /health', () => http.get('/health').expect(200).expect((r) => expect(r.body.status).toBe('ok')));

  describe('auth', () => {
    it('registra un usuario y devuelve { user, token }', async () => {
      const res = await http.post('/auth/register').send({ email: 'User@Test.com ', password: '123456' }).expect(201);
      expect(res.body.user).toMatchObject({ email: 'user@test.com', role: 'user' });
      expect(res.body.user.password).toBeUndefined();
      userToken = res.body.token;
    });

    it('409 si el email ya existe', () =>
      http.post('/auth/register').send({ email: 'user@test.com', password: '123456' }).expect(409));

    it('400 con email inválido o contraseña corta', () =>
      http.post('/auth/register').send({ email: 'nope', password: '1' }).expect(400));

    it('ignora campos extra (nombre) en lugar de rechazar', () =>
      http.post('/auth/register').send({ email: 'otro@test.com', password: '123456', nombre: 'X' }).expect(201)
        .expect((r) => (otherToken = r.body.token)));

    it('401 con contraseña incorrecta', () =>
      http.post('/auth/login').send({ email: 'user@test.com', password: 'mala123' }).expect(401));

    it('login correcto => 200 { user, token }', () =>
      http.post('/auth/login').send({ email: 'user@test.com', password: '123456' }).expect(200)
        .expect((r) => expect(r.body.token).toBeTruthy()));

    it('GET /auth/me sin password', () =>
      http.get('/auth/me').set('Authorization', `Bearer ${userToken}`).expect(200)
        .expect((r) => { expect(r.body.email).toBe('user@test.com'); expect(r.body.password).toBeUndefined(); }));

    it('401 sin token o con token falso', async () => {
      await http.get('/auth/me').expect(401);
      await http.get('/auth/me').set('Authorization', 'Bearer x.y.z').expect(401);
    });

    it('register-admin: abierto solo para el primer admin', async () => {
      const res = await http.post('/auth/register-admin').send({ email: 'admin@test.com', password: '123456' }).expect(201);
      expect(res.body.user.role).toBe('admin');
      adminToken = res.body.token;
      await http.post('/auth/register-admin').send({ email: 'hacker@test.com', password: '123456' }).expect(403);
      await http.post('/auth/register-admin').set('Authorization', `Bearer ${userToken}`)
        .send({ email: 'hacker@test.com', password: '123456' }).expect(403);
      await http.post('/auth/register-admin').set('Authorization', `Bearer ${adminToken}`)
        .send({ email: 'admin2@test.com', password: '123456' }).expect(201);
    });
  });

  describe('reports', () => {
    it('401 sin token', () => http.post('/reports').send({}).expect(401));

    it('crea un reporte (placa normalizada, timestamp por defecto)', async () => {
      const res = await http.post('/reports').set('Authorization', `Bearer ${userToken}`)
        .send({ placa: ' abc-123 ', type: 'Sedan', color: 'Rojo' }).expect(201);
      expect(res.body).toMatchObject({ placa: 'ABC123', type: 'Sedan', color: 'Rojo' });
      expect(res.body.timestamp).toBeTruthy();
      reportId = res.body.id;
    });

    it('409 si la placa ya está reportada (aunque se escriba distinto)', () =>
      http.post('/reports').set('Authorization', `Bearer ${otherToken}`)
        .send({ placa: 'abc 123', type: 'X', color: 'Y' }).expect(409));

    it('400 si faltan campos', () =>
      http.post('/reports').set('Authorization', `Bearer ${userToken}`).send({ placa: 'ZZZ' }).expect(400));

    it('GET /reports devuelve un array plano (compatible con Android)', () =>
      http.get('/reports').set('Authorization', `Bearer ${userToken}`).expect(200)
        .expect((r) => { expect(Array.isArray(r.body)).toBe(true); expect(r.body).toHaveLength(1); }));

    it('GET /reports vacío => [] y no 404', () =>
      http.get('/reports').set('Authorization', `Bearer ${otherToken}`).expect(200).expect((r) => expect(r.body).toEqual([])));

    it('GET /reports/check/:placa es público', async () => {
      await http.get('/reports/check/ABC123').expect(200).expect((r) => expect(r.body.exists).toBe(true));
      await http.get('/reports/check/abc-123').expect(200).expect((r) => expect(r.body.exists).toBe(true));
      await http.get('/reports/check/NO-EXISTE').expect(200).expect((r) => expect(r.body.exists).toBe(false));
    });

    it('otro usuario no puede ver/borrar un reporte ajeno; el admin sí puede verlo', async () => {
      await http.get(`/reports/${reportId}`).set('Authorization', `Bearer ${otherToken}`).expect(403);
      await http.delete(`/reports/${reportId}`).set('Authorization', `Bearer ${otherToken}`).expect(403);
      await http.get(`/reports/${reportId}`).set('Authorization', `Bearer ${adminToken}`).expect(200);
    });

    it('400 con id no UUID y 404 con UUID inexistente', async () => {
      await http.get('/reports/123').set('Authorization', `Bearer ${userToken}`).expect(400);
      await http.get('/reports/7d9f1c2e-1111-4222-8333-444455556666').set('Authorization', `Bearer ${userToken}`).expect(404);
    });

    it('PUT actualiza el reporte del dueño', () =>
      http.put(`/reports/${reportId}`).set('Authorization', `Bearer ${userToken}`).send({ color: 'Azul' }).expect(200)
        .expect((r) => expect(r.body).toMatchObject({ color: 'Azul', placa: 'ABC123' })));
  });

  describe('history', () => {
    it('crea un avistamiento con JSON e incluye la placa', () =>
      http.post('/history').set('Authorization', `Bearer ${otherToken}`)
        .send({ reportId, photo: 'http://x/foto.jpg', latitude: 4.6, longitude: -74.08 }).expect(201)
        .expect((r) => expect(r.body).toMatchObject({ placa: 'ABC123', latitude: 4.6 })));

    it('sube foto multipart (campos como texto) => 201 con URL de la foto', () =>
      http.post('/files/upload-history').set('Authorization', `Bearer ${otherToken}`)
        .field('reportId', reportId).field('latitude', '4.61').field('longitude', '-74.07')
        .field('timestamp', '2026-11-30T20:00:00Z')
        .attach('file', PNG, { filename: 'foto.png', contentType: 'image/png' }).expect(201)
        .expect((r) => { expect(r.body.photo).toMatch(/\/uploads\/.+\.png$/); expect(r.body.latitude).toBe(4.61); }));

    it('400 si el archivo no es imagen o falta', async () => {
      await http.post('/files/upload-history').set('Authorization', `Bearer ${otherToken}`)
        .field('reportId', reportId).field('latitude', '4').field('longitude', '-74')
        .attach('file', Buffer.from('hola'), { filename: 'a.txt', contentType: 'text/plain' }).expect(400);
      await http.post('/files/upload-history').set('Authorization', `Bearer ${otherToken}`)
        .field('reportId', reportId).field('latitude', '4').field('longitude', '-74').expect(400);
    });

    it('404 si el reporte no existe', () =>
      http.post('/history').set('Authorization', `Bearer ${userToken}`)
        .send({ reportId: '7d9f1c2e-1111-4222-8333-444455556666', photo: 'x', latitude: 1, longitude: 1 }).expect(404));

    it('GET /history: el dueño del reporte ve los avistamientos de su placa', () =>
      http.get('/history').set('Authorization', `Bearer ${userToken}`).expect(200)
        .expect((r) => expect(r.body).toHaveLength(2)));

    it('GET /history/report/:id devuelve array plano', () =>
      http.get(`/history/report/${reportId}`).set('Authorization', `Bearer ${userToken}`).expect(200)
        .expect((r) => expect(r.body).toHaveLength(2)));

    it('la foto subida se sirve en /uploads', async () => {
      const list = await http.get(`/history/report/${reportId}`).set('Authorization', `Bearer ${userToken}`);
      const uploaded = list.body.find((h: { photo: string }) => h.photo.includes('/uploads/'));
      await http.get(new URL(uploaded.photo).pathname).expect(200).expect('Content-Type', /image\/png/);
    });
  });

  describe('admin', () => {
    it('403 para un usuario normal', () =>
      http.get('/admin/reports').set('Authorization', `Bearer ${userToken}`).expect(403));

    it('listados y estadísticas para admin', async () => {
      await http.get('/admin/reports').set('Authorization', `Bearer ${adminToken}`).expect(200)
        .expect((r) => expect(r.body).toHaveLength(1));
      await http.get('/admin/history').set('Authorization', `Bearer ${adminToken}`).expect(200)
        .expect((r) => expect(r.body).toHaveLength(2));
      await http.get('/admin/reports/stats').set('Authorization', `Bearer ${adminToken}`).expect(200)
        .expect((r) => expect(r.body).toMatchObject({ totalReports: 1, totalHistory: 2 }));
      await http.get('/admin/stats/date-range?startDate=2020-01-01&endDate=2030-01-01')
        .set('Authorization', `Bearer ${adminToken}`).expect(200)
        .expect((r) => expect(r.body).toMatchObject({ reportsCount: 1, historyCount: 2, total: 3 }));
      await http.get('/admin/stats/date-range?startDate=ayer').set('Authorization', `Bearer ${adminToken}`).expect(400);
    });
  });

  describe('scan (app móvil)', () => {
    const scan = (token: string) =>
      http.post('/scan').set('Authorization', `Bearer ${token}`).attach('file', PNG, { filename: 'f.png', contentType: 'image/png' });

    it('placa reportada leída por OCR + GPS => avistamiento con foto', async () => {
      ocrText = 'COLOMBIA\nA8C 1Z3\nBOGOTA';
      const res = await scan(otherToken).field('latitude', '4.7').field('longitude', '-74.05').expect(200);
      expect(res.body).toMatchObject({ found: true, placa: 'ABC123', reported: true });
      expect(res.body.sighting.photo).toMatch(/\/uploads\//);
      expect(res.body.sighting.placa).toBe('ABC123');
    });

    it('placa reportada sin GPS => alerta pero sin avistamiento', async () => {
      ocrText = 'ABC123';
      const res = await scan(otherToken).expect(200);
      expect(res.body).toMatchObject({ reported: true, sighting: null });
    });

    it('placa escrita a mano sin reportes => no se guarda nada', async () => {
      const res = await scan(otherToken).field('placa', 'zzz-999').expect(200);
      expect(res.body).toMatchObject({ found: true, placa: 'ZZZ999', reported: false });
    });

    it('sin placa en la foto => found:false (no es un error)', async () => {
      ocrText = 'HOLA MUNDO';
      const res = await scan(otherToken).expect(200);
      expect(res.body).toMatchObject({ found: false, reported: false });
    });

    it('lectura con poca confianza => se descarta (no inventa placas)', async () => {
      ocrText = 'ABC123';
      ocrConfidence = 30;
      const res = await scan(otherToken).expect(200);
      expect(res.body).toMatchObject({ found: false, reported: false });
      expect(res.body.message).toMatch(/poco fiable/);
      ocrConfidence = 90;
    });

    it('devuelve lo que leyó el OCR para poder comprobarlo', async () => {
      ocrText = 'COLOMBIA ABC 123';
      const res = await scan(otherToken).expect(200);
      expect(res.body.ocr).toMatchObject({ provider: 'tesseract', confidence: 90 });
      expect(res.body.ocr.text).toMatch(/ABC 123/);
    });

    it('401 sin token y 400 sin foto', async () => {
      await http.post('/scan').expect(401);
      await http.post('/scan').set('Authorization', `Bearer ${otherToken}`).field('placa', 'ABC123').expect(400);
    });
  });

  it('DELETE del dueño => 204', () =>
    http.delete(`/reports/${reportId}`).set('Authorization', `Bearer ${userToken}`).expect(204));
});
