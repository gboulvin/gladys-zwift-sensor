// Manifest actions: buttons of the Configuration screen. The message resolved
// by the handler is displayed under the button.
import { isConfigured } from './config.js';
import { text } from './i18n.js';
import { readProfile } from './devices/rider.js';

export const ACTIONS = {
  // Sign in to Zwift and read the profile, to validate the settings.
  async test_connection(gladys, { config }) {
    if (!isConfigured(config)) {
      return text(
        'Fill in the username, password and player id, then save.',
        "Renseignez l'identifiant, le mot de passe et l'id du joueur, puis enregistrez.",
        'Benutzername, Passwort und Spieler-ID eintragen und speichern.',
        'Indica usuario, contraseña e id de jugador y guarda.',
      );
    }
    const { name, level } = await readProfile(config);
    return text(
      `Connected to Zwift: ${name || config.player_id} (level ${level}).`,
      `Connecté à Zwift : ${name || config.player_id} (niveau ${level}).`,
      `Mit Zwift verbunden: ${name || config.player_id} (Level ${level}).`,
      `Conectado a Zwift: ${name || config.player_id} (nivel ${level}).`,
    );
  },
};
