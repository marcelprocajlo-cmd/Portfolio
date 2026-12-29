import { buildBooking } from '../../src/data/booking';
import { expect, test } from '../../src/fixtures/api';

test.describe('Restful Booker API @demo @api', () => {
  test('health check responds', async ({ api }) => {
    const response = await api.ping();
    expect(response.status()).toBe(201);
  });

  test('POST /booking returns the id and echoes the stored booking', async ({ api, token }) => {
    const data = buildBooking({ totalprice: 321, depositpaid: false, additionalneeds: 'Late checkout' });

    const response = await api.create(data);

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');
    const body = await response.json();
    expect(body).toEqual({ bookingid: expect.any(Number), booking: data });

    await api.delete(body.bookingid, token);
  });

  test('GET /booking/:id returns exactly what was created', async ({ api, booking }) => {
    const response = await api.get(booking.id);

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(booking.data);
  });

  test('GET /booking filters by guest name', async ({ api, booking }) => {
    const response = await api.search({ firstname: booking.data.firstname, lastname: booking.data.lastname });

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual([{ bookingid: booking.id }]);
  });

  test('PUT /booking/:id with a token replaces the booking', async ({ api, booking, token }) => {
    const updated = buildBooking({ firstname: 'Updated', totalprice: 999 });

    const response = await api.update(booking.id, updated, token);

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(updated);
    expect(await (await api.get(booking.id)).json()).toEqual(updated);
  });

  test('PATCH /booking/:id changes only the given fields', async ({ api, booking, token }) => {
    const response = await api.patch(booking.id, { totalprice: 42 }, token);

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ ...booking.data, totalprice: 42 });
  });

  test('write operations without a token are forbidden and change nothing', async ({ api, booking }) => {
    const update = await api.update(booking.id, buildBooking({ firstname: 'Intruder' }));
    const remove = await api.delete(booking.id);

    expect(update.status()).toBe(403);
    expect(remove.status()).toBe(403);
    expect(await (await api.get(booking.id)).json()).toEqual(booking.data);
  });

  test('DELETE /booking/:id removes the booking', async ({ api, booking, token }) => {
    const response = await api.delete(booking.id, token);

    expect(response.status()).toBe(201);
    expect((await api.get(booking.id)).status()).toBe(404);
  });

  test('unknown and non-numeric ids return 404', async ({ api }) => {
    expect((await api.get(999_999_999)).status()).toBe(404);
    expect((await api.get('not-a-number')).status()).toBe(404);
  });
});

test.describe('Restful Booker auth @demo @api', () => {
  test('invalid credentials do not issue a token', async ({ api }) => {
    test.info().annotations.push({
      type: 'observation',
      description: 'The API answers 200 with {"reason":"Bad credentials"} instead of 401.',
    });

    const response = await api.createToken('not-a-user', `wrong-${Date.now()}`);

    expect(await response.json()).toEqual({ reason: 'Bad credentials' });
  });

  test('malformed JSON body is rejected with 400', async ({ request }) => {
    // Automated version of manual case API-TC-01 (manual-testing/api-testing).
    const response = await request.post('/auth', {
      headers: { 'Content-Type': 'application/json' },
      data: '{"username": "admin" "password": "x"}',
    });

    expect(response.status()).toBe(400);
  });

  test('booking with missing required fields is rejected with 400', async ({ api }) => {
    test.fail(true, 'Known defect in the demo API: it returns 500 Internal Server Error instead of 400.');

    const response = await api.create({ firstname: 'OnlyName' });

    expect(response.status()).toBe(400);
  });
});
