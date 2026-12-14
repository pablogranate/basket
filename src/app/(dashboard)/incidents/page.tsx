import { IncidentsWorkspace } from "@/components/incidents/incidents-workspace";
import { TeamLogoResolutionProvider } from "@/components/team-logo-resolution-context";
import { requireDashboardPage } from "@/lib/auth";
import { INCIDENT_DIRECTORY } from "@/lib/incidents";
import { matchLabelLogoPairs } from "@/lib/match-label";
import { resolveTeamLogoMap } from "@/lib/team-logos";

export default async function IncidentsPage() {
  await requireDashboardPage("/incidents");
  const teamLogoMap = resolveTeamLogoMap(
    INCIDENT_DIRECTORY.flatMap((incident) =>
      matchLabelLogoPairs(incident.matchLabel, incident.competition),
    ),
  );

  return (
    <TeamLogoResolutionProvider value={teamLogoMap}>
      <IncidentsWorkspace
        incidents={INCIDENT_DIRECTORY}
      />
    </TeamLogoResolutionProvider>
  );
}
