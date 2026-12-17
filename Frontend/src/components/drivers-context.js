import { createContext } from 'react';

/** Pilotes de /api/v1/pilotes indexés par driverKey. */
export const DriversContext = createContext(new Map());
