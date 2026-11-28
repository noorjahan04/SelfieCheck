import { store } from '../db';
import { printSeedSummary, seedDatabase } from './seed';

seedDatabase(store)
  .then(printSeedSummary)
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
