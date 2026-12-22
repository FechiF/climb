import * as migration_20261221_101448_initial from './20261221_101448_initial';
import * as migration_20261221_125712_users from './20261221_125712_users';
import * as migration_20261222_061430_route_admin_areas from './20261222_061430_route_admin_areas';

export const migrations = [
  {
    up: migration_20261221_101448_initial.up,
    down: migration_20261221_101448_initial.down,
    name: '20261221_101448_initial',
  },
  {
    up: migration_20261221_125712_users.up,
    down: migration_20261221_125712_users.down,
    name: '20261221_125712_users',
  },
  {
    up: migration_20261222_061430_route_admin_areas.up,
    down: migration_20261222_061430_route_admin_areas.down,
    name: '20261222_061430_route_admin_areas'
  },
];
