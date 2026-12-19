import * as migration_20261217_091759 from './20261217_091759';
import * as migration_20261217_092344 from './20261217_092344';
import * as migration_20261217_110238 from './20261217_110238';
import * as migration_20261217_155811 from './20261217_155811';

export const migrations = [
  {
    up: migration_20261217_091759.up,
    down: migration_20261217_091759.down,
    name: '20261217_091759',
  },
  {
    up: migration_20261217_092344.up,
    down: migration_20261217_092344.down,
    name: '20261217_092344',
  },
  {
    up: migration_20261217_110238.up,
    down: migration_20261217_110238.down,
    name: '20261217_110238',
  },
  {
    up: migration_20261217_155811.up,
    down: migration_20261217_155811.down,
    name: '20261217_155811'
  },
];
