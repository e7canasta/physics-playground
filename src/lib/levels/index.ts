import { level00 } from './level-00-tutorial';
import { level01 } from './level-01-bridge';
import { level02 } from './level-02-push';
import { level03 } from './level-03-bounce';
import { level04 } from './level-04-protect';
import { level05 } from './level-05-timing';
import { level06 } from './level-06-catapult';
import { level07 } from './level-07-newtons-cradle';
import { levelSandbox } from './level-sandbox';
import type { Level } from '@/types';

export const LEVELS: Level[] = [
  level00,
  level01,
  level02,
  level03,
  level04,
  level05,
  level06,
  level07,
  levelSandbox, // Sandbox level for testing delayed dynamic bodies
];

export { level00, level01, level02, level03, level04, level05, level06, level07, levelSandbox };
