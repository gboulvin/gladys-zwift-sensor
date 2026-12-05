// -----------------------------------------------------------------------------
// Dashboard widgets. The manifest `widgets` field declares the identity of
// each widget; at runtime the integration returns a declarative content that
// the core renders with its own theme and translations.
//
// Each entry of WIDGETS is keyed by the widget `key` and exposes
// `get(gladys, { settings, language, units, config })` and, for the buttons,
// `action(gladys, { actionKey, params, settings, config })`.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { text } from './i18n.js';
import { FEATURE, getRiderSnapshot, refreshRider, rider } from './devices/rider.js';

const logger = createLogger({ name: 'widgets' });

export const RIDER_STATUS_WIDGET = 'rider_status';
const ACTIONS = { REFRESH: 'refresh' };

export const WIDGETS = {
  [RIDER_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${RIDER_STATUS_WIDGET}`);
      if (!isConfigured(config)) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: text(
                'Fill in your Zwift account and player id in the integration settings.',
                "Renseignez votre compte Zwift et l'identifiant du joueur dans la configuration.",
                'Trage Zwift-Konto und Spieler-ID in den Einstellungen der Integration ein.',
                'Indica tu cuenta de Zwift y el id de jugador en la configuración.',
              ),
            },
          ],
        };
      }
      const snapshot = getRiderSnapshot();
      const tile = (key, label, icon) => ({
        type: 'value',
        label,
        icon,
        // Device-bound: LIVE, follows the published states.
        device_feature: rider.featureExternalId(gladys, config, key),
      });
      return {
        ttl_seconds: 60,
        components: [
          tile(FEATURE.POWER, text('Power', 'Puissance', 'Leistung', 'Potencia'), 'zap'),
          tile(
            FEATURE.HEART_RATE,
            text('Heart rate', 'Fréq. cardiaque', 'Herzfrequenz', 'Pulso'),
            'heart',
          ),
          tile(FEATURE.SPEED, text('Speed', 'Vitesse', 'Tempo', 'Velocidad'), 'activity'),
          {
            type: 'status',
            items: [
              {
                label: text('Zwift', 'Zwift', 'Zwift', 'Zwift'),
                icon: 'bike',
                value: snapshot.online
                  ? text('Riding', 'En selle', 'Unterwegs', 'Rodando')
                  : text('Offline', 'Hors ligne', 'Offline', 'Desconectado'),
                color: snapshot.online ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
              },
              ...(snapshot.name
                ? [
                    {
                      label: text('Rider', 'Coureur', 'Fahrer', 'Ciclista'),
                      icon: 'user',
                      value: snapshot.name.slice(0, 40),
                      color: WIDGET_COLORS.NEUTRAL,
                    },
                  ]
                : []),
              {
                label: text('Level', 'Niveau', 'Level', 'Nivel'),
                icon: 'award',
                value: snapshot.level,
                color: WIDGET_COLORS.INFO,
              },
              {
                label: text('Distance (km)', 'Distance (km)', 'Strecke (km)', 'Distancia (km)'),
                icon: 'map-pin',
                value: snapshot.distance,
                color: WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: text('Refresh now', 'Rafraîchir', 'Aktualisieren', 'Actualizar'),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${RIDER_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const { online } = await refreshRider(gladys, config);
        return online
          ? text(
              'Rider is on Zwift.',
              'Le coureur est sur Zwift.',
              'Fahrer ist auf Zwift.',
              'El ciclista está en Zwift.',
            )
          : text(
              'Rider is offline.',
              'Le coureur est hors ligne.',
              'Fahrer ist offline.',
              'El ciclista está desconectado.',
            );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/**
 * Freshness nudge: ask the core to re-pull every widget now instead of waiting
 * for the content TTL (after a config change or a reconnection).
 */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
