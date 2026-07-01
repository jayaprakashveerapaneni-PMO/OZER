import { createBookingApp } from "./app";

const PORT = process.env.PORT ? Number(process.env.PORT) : 4001;

const app = createBookingApp();
app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[booking-service] listening on :${PORT}`);
});
