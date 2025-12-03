// Red: test que falla antes de implementar
const { getReservasPorUsuario } = require('./reservas.service');

test('devuelve lista vacía si usuario no tiene reservas', async () => {
  // usar mock repository que devuelva []
  const repoMock = { findByUserId: jest.fn().mockResolvedValue([]) };
  const service = makeReservasService({ repo: repoMock });
  const resultado = await service.obtenerPorUsuario('user-123', { page:1, size:10 });
  expect(resultado.items).toEqual([]);
  expect(repoMock.findByUserId).toHaveBeenCalledWith('user-123', { limit:10, offset:0 });
});










const request = require('supertest');
const app = require('../app'); // Express app configured for test
const db = require('../db'); // test DB in-memory

beforeEach(async () => {
  await db.clear();
  await db.seedReservas([
    { id: 'r1', userId: 'user-1', datetime: '2025-11-25T20:00:00Z', mesa: 'M1', pax: 4, estado: 'confirmed' },
  ]);
});

test('401 si no autenticado', async () => {
  const res = await request(app).get('/reservas');
  expect(res.status).toBe(401);
});

test('devuelve reservas del usuario autenticado', async () => {
  // Simular login: obtener token (o setear cabecera de prueba)
  const token = await loginAs('user-1'); // helper de test
  const res = await request(app).get('/reservas').set('Authorization', `Bearer ${token}`);
  expect(res.status).toBe(200);
  expect(Array.isArray(res.body.items)).toBe(true);
  expect(res.body.items[0]).toMatchObject({ id: 'r1', mesa: 'M1', pax: 4, estado: 'confirmed' });
});
