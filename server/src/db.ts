import { JsonStore } from './store/jsonStore';
import { config } from './config';

/** The one store the whole server shares. */
export const store = new JsonStore(config.dataDir);
