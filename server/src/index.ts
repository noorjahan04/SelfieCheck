import { createApp } from './app';
import { config } from './config';
import { store } from './db';
import { printSeedSummary, seedDatabase } from './seed/seed';

async function main() {
  // First run: there is no data file yet, so fill it with demo accounts and applicants.
  if (store.read((db) => db.users.length) === 0) {
    console.log('No data found. Creating demo data (this takes a few seconds)...');
    printSeedSummary(await seedDatabase(store));
  }
  createApp().listen(config.port, () => {
    console.log(`SelfieCheck API listening on http://localhost:${config.port}`);
  });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
