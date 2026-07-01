import { createDispatchApp } from "./app";

const PORT = process.env.PORT ? Number(process.env.PORT) : 4002;

const app = createDispatchApp();
app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[dispatch-service] listening on :${PORT}`);
});
