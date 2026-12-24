# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-05

### Added

- Zwift rider device read through the Zwift cloud: online, power, heart rate, cadence, speed, altitude, distance and level.
- Settings for the Zwift account, the player id and the refresh interval, with a « Test the Zwift connection » action.
- Scene triggers `ride_started`, `ride_ended` and `level_up`, scene action `refresh_rider` and the `rider_status` dashboard widget.
- Descriptions and texts in English, French, German and Spanish, and a cover image.

### Removed

- The demonstration devices, weather provider and example scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-zwift-sensor/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-zwift-sensor/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-zwift-sensor/releases/tag/v1.1.0
