'use client';

import { useCallback } from 'react';
import { ExcursionsPanel } from '@/components/panels/itinerary/excursions-panel';
import { type ItineraryTab, ItineraryTabs } from '@/components/panels/itinerary/itinerary-tabs';
import { PanelMap } from '@/components/panels/map/panel-map';
import { ShipDetailsPanel } from '@/components/panels/ship/ship-details-panel';
import { useFrontendIntent } from '@/hooks/use-frontend-intent';
import type { ShipExperienceId } from '@/lib/agent-ui/commands';
import { useSetItineraryTabFromUser, useSetViewFromUser } from '@/lib/agent-ui/hooks';
import type { UiView } from '@/lib/agent-ui/ui-view-types';
import { cn } from '@/lib/shadcn/utils';

type ItineraryPanelProps = {
  view: Extract<UiView, { type: 'itinerary' }>;
};

export function ItineraryPanel({ view }: ItineraryPanelProps) {
  const setItineraryTab = useSetItineraryTabFromUser();
  const setViewFromUser = useSetViewFromUser();
  const sendIntent = useFrontendIntent();
  const { itinerary, detailCityId, detailExperienceId, detailShipExperienceId } = view;
  const activeTab = view.activeTab ?? 'overview';

  // Leaving Overview with a city detail open silently collapses it — this is
  // tab-switch cleanup, not a user action on the itinerary, so it sends no
  // explore/close intent of its own.
  //
  // The intent below is edge-triggered here, on a real user tab change. It must
  // never move to an effect on `activeTab`: an agent-driven switch would echo
  // back, and every intent occupies one of the backend's three
  // conversation-history slots.
  const handleTabChange = useCallback(
    (tab: ItineraryTab) => {
      if (tab === activeTab) return;
      if (tab !== 'overview' && detailCityId) {
        // Full-view replace, so every field we mean to keep is named. The open
        // experience detail carries over deliberately — the user was reading it
        // on the map and the grid can show the same one. The ship details
        // document only carries over when landing on that tab, matching what
        // applyCommand('show_itinerary_tab') does for the agent path.
        setViewFromUser({
          ...view,
          activeTab: tab,
          detailCityId: undefined,
          detailShipExperienceId: tab === 'ship_details' ? detailShipExperienceId : undefined,
        });
      } else {
        setItineraryTab(tab);
      }
      const INTENT_BY_TAB = {
        overview: 'view_itinerary',
        excursions: 'view_excursions',
        ship_details: 'view_ship_details',
      } as const;
      const MESSAGE_BY_TAB = {
        overview: 'User returned to the itinerary tab',
        excursions: 'User switched to the excursions tab',
        ship_details: 'User switched to the ship details tab',
      } as const;
      // `view_itinerary` is also what PanelMap sends when the user closes a city
      // card, so the payload matches that one — both mean "the user is looking at
      // the itinerary again", and the backend should treat them the same.
      void sendIntent(INTENT_BY_TAB[tab], {
        entities: { itinerary_name: itinerary?.name },
        userMessage: MESSAGE_BY_TAB[tab],
      });
    },
    [
      activeTab,
      detailCityId,
      detailShipExperienceId,
      itinerary,
      setItineraryTab,
      setViewFromUser,
      sendIntent,
      view,
    ]
  );

  // Local open/close over data already in the view — the exception
  // conventions/frontend-intents.md grants. The intent is context for the agent,
  // not a request: the panel does not wait for a command to move.
  const handleOpenShipExperience = useCallback(
    (id: ShipExperienceId) => {
      setViewFromUser({ ...view, activeTab: 'ship_details', detailShipExperienceId: id });
      void sendIntent('explore_ship_experience', {
        entities: { experience_id: id },
        userMessage: `User opened the ${id} document`,
      });
    },
    [view, setViewFromUser, sendIntent]
  );

  const handleCloseShipExperience = useCallback(() => {
    setViewFromUser({ ...view, detailShipExperienceId: undefined });
    void sendIntent('view_ship_details', {
      entities: { itinerary_name: itinerary?.name },
      userMessage: 'User closed the ship experience document',
    });
  }, [view, itinerary, setViewFromUser, sendIntent]);

  return (
    <div className="absolute inset-0">
      <div
        className={cn('absolute inset-0', activeTab !== 'overview' && 'pointer-events-none')}
        inert={activeTab !== 'overview'}
      >
        <PanelMap view={view} interactive={activeTab === 'overview'} />
      </div>
      <div
        className={cn(
          'absolute inset-0',
          activeTab !== 'excursions' && 'pointer-events-none opacity-0'
        )}
        inert={activeTab !== 'excursions'}
      >
        <ExcursionsPanel itinerary={itinerary} detailExperienceId={detailExperienceId} />
      </div>
      <div
        className={cn(
          'absolute inset-0',
          activeTab !== 'ship_details' && 'pointer-events-none opacity-0'
        )}
        inert={activeTab !== 'ship_details'}
      >
        <ShipDetailsPanel
          openExperienceId={detailShipExperienceId}
          onOpenExperience={handleOpenShipExperience}
          onCloseExperience={handleCloseShipExperience}
        />
      </div>
      <div className="absolute top-6 left-6 z-20">
        <ItineraryTabs value={activeTab} onChange={handleTabChange} />
      </div>
    </div>
  );
}
