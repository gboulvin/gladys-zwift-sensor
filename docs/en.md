# Zwift Sensor

Zwift activity: online, power, heart rate, speed, altitude and progress.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Zwift Sensor** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Zwift has no public API. Like the Home Assistant integration [zwift_hass](https://github.com/snicker/zwift_hass), this integration signs in with a Zwift account and reads the live state of one rider through the Zwift cloud (internet access required, no local channel). A dedicated Zwift account is recommended.

Fill in the **Configuration** tab:

- **Zwift e-mail** and **Zwift password**: the Zwift account (the password is stored as a secret by Gladys).
- **Player id**: the id of the rider to follow, the number in the Zwift profile URL.
- **Refresh interval**: how often Zwift is read (60 seconds minimum).

Use **Test the Zwift connection** to check the settings, then open the **Discovery** tab and add the rider.

## Usage

The rider device has these features: online, power (W), heart rate, cadence, speed (km/h), altitude (m), distance (km) and Zwift level. When the rider is not in the game, online is 0 and the live values are 0.

## Scenes and dashboards

- **Triggers**: _Rider is on Zwift_, _Rider left Zwift_ (variable `distance`) and _Rider gained a level_ (variable `level`). Each fires once per change, never on the first read after a start.
- **Action**: _Read the rider now_ reads Zwift immediately and returns `online`, `power`, `heart_rate` and `speed` to the next actions.
- **Widget**: _Zwift rider_ shows live power, heart rate and speed, the online status, level and distance, and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-zwift-sensor/issues).
