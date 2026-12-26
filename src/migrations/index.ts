import * as migration_20261221_101448_initial from './20261221_101448_initial';
import * as migration_20261221_125712_users from './20261221_125712_users';
import * as migration_20261222_061430_route_admin_areas from './20261222_061430_route_admin_areas';
import * as migration_20261222_081216_gpx_processor from './20261222_081216_gpx_processor';
import * as migration_20261222_113024_provenance_from_gpx from './20261222_113024_provenance_from_gpx';
import * as migration_20261222_155030_photo_metadata from './20261222_155030_photo_metadata';
import * as migration_20261222_173016_main_photo from './20261222_173016_main_photo';
import * as migration_20261223_180941_climb_objectives from './20261223_180941_climb_objectives';
import * as migration_20261223_183732_stop_rules from './20261223_183732_stop_rules';
import * as migration_20261223_204612_itinerary from './20261223_204612_itinerary';
import * as migration_20261223_205135_itinerary_collection from './20261223_205135_itinerary_collection';
import * as migration_20261224_050822_redirect from './20261224_050822_redirect';
import * as migration_20261224_051252_redirect_no_media from './20261224_051252_redirect_no_media';
import * as migration_20261224_054120_phase4_backfill from './20261224_054120_phase4_backfill';
import * as migration_20261224_075238_itinerary_v2 from './20261224_075238_itinerary_v2';
import * as migration_20261224_094953_itinerary_backfill from './20261224_094953_itinerary_backfill';
import * as migration_20261224_152001_estimator from './20261224_152001_estimator';
import * as migration_20261225_075535_remove_admin_area_from_mountain from './20261225_075535_remove_admin_area_from_mountain';
import * as migration_20261225_200444_remove_waypoint_mountain from './20261225_200444_remove_waypoint_mountain';
import * as migration_20261226_082430_central_hiking_formula from './20261226_082430_central_hiking_formula';
import * as migration_20261226_082807_central_hiking_formula from './20261226_082807_central_hiking_formula';
import * as migration_20261226_143725_updated_itinerary_entries from './20261226_143725_updated_itinerary_entries';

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
    name: '20261222_061430_route_admin_areas',
  },
  {
    up: migration_20261222_081216_gpx_processor.up,
    down: migration_20261222_081216_gpx_processor.down,
    name: '20261222_081216_gpx_processor',
  },
  {
    up: migration_20261222_113024_provenance_from_gpx.up,
    down: migration_20261222_113024_provenance_from_gpx.down,
    name: '20261222_113024_provenance_from_gpx',
  },
  {
    up: migration_20261222_155030_photo_metadata.up,
    down: migration_20261222_155030_photo_metadata.down,
    name: '20261222_155030_photo_metadata',
  },
  {
    up: migration_20261222_173016_main_photo.up,
    down: migration_20261222_173016_main_photo.down,
    name: '20261222_173016_main_photo',
  },
  {
    up: migration_20261223_180941_climb_objectives.up,
    down: migration_20261223_180941_climb_objectives.down,
    name: '20261223_180941_climb_objectives',
  },
  {
    up: migration_20261223_183732_stop_rules.up,
    down: migration_20261223_183732_stop_rules.down,
    name: '20261223_183732_stop_rules',
  },
  {
    up: migration_20261223_204612_itinerary.up,
    down: migration_20261223_204612_itinerary.down,
    name: '20261223_204612_itinerary',
  },
  {
    up: migration_20261223_205135_itinerary_collection.up,
    down: migration_20261223_205135_itinerary_collection.down,
    name: '20261223_205135_itinerary_collection',
  },
  {
    up: migration_20261224_050822_redirect.up,
    down: migration_20261224_050822_redirect.down,
    name: '20261224_050822_redirect',
  },
  {
    up: migration_20261224_051252_redirect_no_media.up,
    down: migration_20261224_051252_redirect_no_media.down,
    name: '20261224_051252_redirect_no_media',
  },
  {
    up: migration_20261224_054120_phase4_backfill.up,
    down: migration_20261224_054120_phase4_backfill.down,
    name: '20261224_054120_phase4_backfill',
  },
  {
    up: migration_20261224_075238_itinerary_v2.up,
    down: migration_20261224_075238_itinerary_v2.down,
    name: '20261224_075238_itinerary_v2',
  },
  {
    up: migration_20261224_094953_itinerary_backfill.up,
    down: migration_20261224_094953_itinerary_backfill.down,
    name: '20261224_094953_itinerary_backfill',
  },
  {
    up: migration_20261224_152001_estimator.up,
    down: migration_20261224_152001_estimator.down,
    name: '20261224_152001_estimator',
  },
  {
    up: migration_20261225_075535_remove_admin_area_from_mountain.up,
    down: migration_20261225_075535_remove_admin_area_from_mountain.down,
    name: '20261225_075535_remove_admin_area_from_mountain',
  },
  {
    up: migration_20261225_200444_remove_waypoint_mountain.up,
    down: migration_20261225_200444_remove_waypoint_mountain.down,
    name: '20261225_200444_remove_waypoint_mountain',
  },
  {
    up: migration_20261226_082430_central_hiking_formula.up,
    down: migration_20261226_082430_central_hiking_formula.down,
    name: '20261226_082430_central_hiking_formula',
  },
  {
    up: migration_20261226_082807_central_hiking_formula.up,
    down: migration_20261226_082807_central_hiking_formula.down,
    name: '20261226_082807_central_hiking_formula',
  },
  {
    up: migration_20261226_143725_updated_itinerary_entries.up,
    down: migration_20261226_143725_updated_itinerary_entries.down,
    name: '20261226_143725_updated_itinerary_entries'
  },
];
