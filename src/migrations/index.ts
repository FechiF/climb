import * as migration_20261221_101448_initial from './20261221_101448_initial';

export const migrations = [
  {
    up: migration_20261221_101448_initial.up,
    down: migration_20261221_101448_initial.down,
    name: '20261221_101448_initial'
  },
];
