package com.jose.backend.demo;

import com.jose.backend.incident.IncidentPriority;
import com.jose.backend.incident.IncidentStatus;
import com.jose.backend.user.Role;
import java.util.List;

/** The sample data of the demo: made-up people and incidents spread over four weeks. */
final class DemoData {

    private DemoData() {}

    record DemoPerson(String name, String email, Role role) {}

    record DemoIncident(
            String title,
            String description,
            String category,
            DemoPerson reporter,
            IncidentPriority priority,
            DemoPerson assignee,
            IncidentStatus status,
            int ageDays,
            Integer hoursToResolve) {}

    static final DemoPerson MARTA = new DemoPerson("Marta Ruiz", "marta.ruiz@example.com", Role.ADMIN);
    static final DemoPerson CARLOS = new DemoPerson("Carlos Vega", "carlos.vega@example.com", Role.AGENT);
    static final DemoPerson LUCIA = new DemoPerson("Lucía Gómez", "lucia.gomez@example.com", Role.USER);
    static final DemoPerson PABLO = new DemoPerson("Pablo Díaz", "pablo.diaz@example.com", Role.USER);
    static final DemoPerson SOFIA = new DemoPerson("Sofía Marín", "sofia.marin@example.com", Role.USER);
    static final DemoPerson ANDRES = new DemoPerson("Andrés Lara", "andres.lara@example.com", Role.USER);

    // The order decides the ids, and an old token must keep working after a reset
    static final List<DemoPerson> PEOPLE = List.of(MARTA, CARLOS, LUCIA, PABLO, SOFIA, ANDRES);

    // The accounts offered by the one-click access, in the order they are shown
    static final List<DemoPerson> ACCOUNTS = List.of(MARTA, CARLOS, LUCIA);

    static final String FEATURED_TITLE = "Printer on the third floor keeps jamming";

    static final List<DemoIncident> INCIDENTS = List.of(
            new DemoIncident(
                    "Conference phone has no sound",
                    "Nobody can hear us in the main conference room.",
                    "Hardware", LUCIA, IncidentPriority.MEDIUM, CARLOS, IncidentStatus.RESOLVED, 27, 2),
            new DemoIncident(
                    "Shared mailbox is missing from Outlook",
                    "The support mailbox disappeared after the last update.",
                    "Email", ANDRES, IncidentPriority.MEDIUM, MARTA, IncidentStatus.CLOSED, 25, 19),
            new DemoIncident(
                    "Backup job failed last night",
                    "The nightly backup of the file server reported an error.",
                    "Software", SOFIA, IncidentPriority.HIGH, CARLOS, IncidentStatus.RESOLVED, 21, 8),
            new DemoIncident(
                    "Request: dark mode in the intranet",
                    "It would be easier on the eyes when working late.",
                    "Software", PABLO, IncidentPriority.LOW, null, IncidentStatus.OPEN, 18, null),
            new DemoIncident(
                    "Badge reader at the entrance does not respond",
                    "Several people could not enter the building this morning.",
                    "Hardware", ANDRES, IncidentPriority.CRITICAL, CARLOS, IncidentStatus.CLOSED, 16, 4),
            new DemoIncident(
                    "Calendar invitations are not synced to the phone",
                    "Meetings created on the laptop never show up on my phone.",
                    "Email", SOFIA, IncidentPriority.MEDIUM, MARTA, IncidentStatus.RESOLVED, 13, 26),
            new DemoIncident(
                    "Monitor flickers when connected to the dock",
                    "It happens only with the second monitor.",
                    "Hardware", LUCIA, IncidentPriority.LOW, null, IncidentStatus.OPEN, 11, null),
            new DemoIncident(
                    "Reports page is very slow",
                    "The monthly report takes more than a minute to load.",
                    "Software", PABLO, IncidentPriority.HIGH, CARLOS, IncidentStatus.IN_PROGRESS, 9, null),
            new DemoIncident(
                    "Password reset email never arrives",
                    "I asked for a new password three times and received nothing.",
                    "Email", ANDRES, IncidentPriority.HIGH, MARTA, IncidentStatus.RESOLVED, 8, 3),
            new DemoIncident(
                    "Laptop battery lasts less than an hour",
                    "It was fine a month ago. It now shuts down at 40 %.",
                    "Hardware", SOFIA, IncidentPriority.LOW, CARLOS, IncidentStatus.CLOSED, 6, 30),
            new DemoIncident(
                    "Meeting room B Wi-Fi is unstable",
                    "The connection drops every few minutes during calls.",
                    "Network", LUCIA, IncidentPriority.MEDIUM, null, IncidentStatus.OPEN, 4, null),
            new DemoIncident(
                    "New hire needs access to the CRM",
                    "Starting on Monday, same permissions as the rest of the team.",
                    "Access", PABLO, IncidentPriority.MEDIUM, MARTA, IncidentStatus.RESOLVED, 3, 5),
            new DemoIncident(
                    "Cannot open the shared finance drive",
                    "It says that I do not have permission.",
                    "Access", LUCIA, IncidentPriority.MEDIUM, null, IncidentStatus.OPEN, 2, null),
            new DemoIncident(
                    "VPN disconnects every 30 minutes",
                    "Working from home is impossible: every disconnect loses my session.",
                    "Network", PABLO, IncidentPriority.CRITICAL, MARTA, IncidentStatus.IN_REVIEW, 1, null),
            // The one with a conversation: it keeps its real dates (age 0)
            new DemoIncident(
                    FEATURED_TITLE,
                    "The printer next to the kitchen stops with a paper jam every few pages. "
                            + "Restarting it helps for a while.",
                    "Hardware", LUCIA, IncidentPriority.HIGH, CARLOS, IncidentStatus.IN_PROGRESS, 0, null));
}
