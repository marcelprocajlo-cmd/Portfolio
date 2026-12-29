import { test as base, expect } from '@playwright/test';
import { BookingClient } from '../api/BookingClient';
import { requireEnv } from '../config/env';
import { buildBooking, type Booking } from '../data/booking';

type ApiFixtures = {
  api: BookingClient;
  /** Auth token for write operations; credentials come from the environment. */
  token: string;
  /** A booking created for the test and deleted afterwards (if the test did not delete it). */
  booking: { id: number; data: Booking };
};

export const test = base.extend<ApiFixtures>({
  api: async ({ request }, use) => {
    await use(new BookingClient(request));
  },

  token: async ({ api }, use) => {
    const response = await api.createToken(
      requireEnv('RESTFUL_BOOKER_USERNAME'),
      requireEnv('RESTFUL_BOOKER_PASSWORD'),
    );
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.token, 'auth should return a token for valid credentials').toEqual(expect.any(String));
    await use(body.token);
  },

  booking: async ({ api, token }, use) => {
    const data = buildBooking();
    const response = await api.create(data);
    expect(response.status()).toBe(200);
    const { bookingid } = await response.json();

    await use({ id: bookingid, data });

    // Teardown: keep the shared demo API clean, unless the test already deleted the booking.
    if ((await api.get(bookingid)).status() === 200) {
      expect((await api.delete(bookingid, token)).status()).toBe(201);
    }
  },
});

export { expect };
