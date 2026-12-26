// The villages on the roads to King's Landing, built from plan.js by the builder of all small towns.
import { createModule as createTown } from '../../builder/town.js';
import { surroundings } from './plan.js';

export const createModule = (THREE, options) => createTown(THREE, { ...options, layout: surroundings(options.layout), seed: 211 });
