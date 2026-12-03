import { PASSWORD } from "../support/env";

export interface DemoUser {
  name: string;
  email: string;
  password: string;
}

const user = (name: string, email: string): DemoUser => ({
  name,
  email,
  password: PASSWORD,
});

export const MARTA = user("Marta Ruiz", "marta.ruiz@example.com"); // administrator
export const CARLOS = user("Carlos Vega", "carlos.vega@example.com"); // agent
export const LUCIA = user("Lucía Gómez", "lucia.gomez@example.com");
export const PABLO = user("Pablo Díaz", "pablo.diaz@example.com");
export const SOFIA = user("Sofía Marín", "sofia.marin@example.com");
export const ANDRES = user("Andrés Lara", "andres.lara@example.com");

export const FEATURED_TITLE = "Printer on the third floor keeps jamming";

export type Status =
  | "OPEN"
  | "IN_PROGRESS"
  | "IN_REVIEW"
  | "RESOLVED"
  | "CLOSED";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface DemoIncident {
  title: string;
  description: string;
  category: string;
  reporter: DemoUser;
  priority: Priority;
  assignee: DemoUser | null;
  status: Status;
  // How many days ago it was reported. The incident with 0 keeps its real dates
  ageDays: number;
  // For resolved and closed incidents: how long it took, in hours
  hoursToResolve?: number;
}

export const INCIDENTS: DemoIncident[] = [
  {
    title: "Conference phone has no sound",
    description: "Nobody can hear us in the main conference room.",
    category: "Hardware",
    reporter: LUCIA,
    priority: "MEDIUM",
    assignee: CARLOS,
    status: "RESOLVED",
    ageDays: 27,
    hoursToResolve: 2,
  },
  {
    title: "Shared mailbox is missing from Outlook",
    description: "The support mailbox disappeared after the last update.",
    category: "Email",
    reporter: ANDRES,
    priority: "MEDIUM",
    assignee: MARTA,
    status: "CLOSED",
    ageDays: 25,
    hoursToResolve: 19,
  },
  {
    title: "Backup job failed last night",
    description: "The nightly backup of the file server reported an error.",
    category: "Software",
    reporter: SOFIA,
    priority: "HIGH",
    assignee: CARLOS,
    status: "RESOLVED",
    ageDays: 21,
    hoursToResolve: 8,
  },
  {
    title: "Request: dark mode in the intranet",
    description: "It would be easier on the eyes when working late.",
    category: "Software",
    reporter: PABLO,
    priority: "LOW",
    assignee: null,
    status: "OPEN",
    ageDays: 18,
  },
  {
    title: "Badge reader at the entrance does not respond",
    description: "Several people could not enter the building this morning.",
    category: "Hardware",
    reporter: ANDRES,
    priority: "CRITICAL",
    assignee: CARLOS,
    status: "CLOSED",
    ageDays: 16,
    hoursToResolve: 4,
  },
  {
    title: "Calendar invitations are not synced to the phone",
    description: "Meetings created on the laptop never show up on my phone.",
    category: "Email",
    reporter: SOFIA,
    priority: "MEDIUM",
    assignee: MARTA,
    status: "RESOLVED",
    ageDays: 13,
    hoursToResolve: 26,
  },
  {
    title: "Monitor flickers when connected to the dock",
    description: "It happens only with the second monitor.",
    category: "Hardware",
    reporter: LUCIA,
    priority: "LOW",
    assignee: null,
    status: "OPEN",
    ageDays: 11,
  },
  {
    title: "Reports page is very slow",
    description: "The monthly report takes more than a minute to load.",
    category: "Software",
    reporter: PABLO,
    priority: "HIGH",
    assignee: CARLOS,
    status: "IN_PROGRESS",
    ageDays: 9,
  },
  {
    title: "Password reset email never arrives",
    description: "I asked for a new password three times and received nothing.",
    category: "Email",
    reporter: ANDRES,
    priority: "HIGH",
    assignee: MARTA,
    status: "RESOLVED",
    ageDays: 8,
    hoursToResolve: 3,
  },
  {
    title: "Laptop battery lasts less than an hour",
    description: "It was fine a month ago. It now shuts down at 40 %.",
    category: "Hardware",
    reporter: SOFIA,
    priority: "LOW",
    assignee: CARLOS,
    status: "CLOSED",
    ageDays: 6,
    hoursToResolve: 30,
  },
  {
    title: "Meeting room B Wi-Fi is unstable",
    description: "The connection drops every few minutes during calls.",
    category: "Network",
    reporter: LUCIA,
    priority: "MEDIUM",
    assignee: null,
    status: "OPEN",
    ageDays: 4,
  },
  {
    title: "New hire needs access to the CRM",
    description:
      "Starting on Monday, same permissions as the rest of the team.",
    category: "Access",
    reporter: PABLO,
    priority: "MEDIUM",
    assignee: MARTA,
    status: "RESOLVED",
    ageDays: 3,
    hoursToResolve: 5,
  },
  {
    title: "Cannot open the shared finance drive",
    description: "It says that I do not have permission.",
    category: "Access",
    reporter: LUCIA,
    priority: "MEDIUM",
    assignee: null,
    status: "OPEN",
    ageDays: 2,
  },
  {
    title: "VPN disconnects every 30 minutes",
    description:
      "Working from home is impossible: every disconnect loses my session.",
    category: "Network",
    reporter: PABLO,
    priority: "CRITICAL",
    assignee: MARTA,
    status: "IN_REVIEW",
    ageDays: 1,
  },
  {
    title: FEATURED_TITLE,
    description:
      "The printer next to the kitchen stops with a paper jam every few pages. Restarting it helps for a while.",
    category: "Hardware",
    reporter: LUCIA,
    priority: "HIGH",
    assignee: CARLOS,
    status: "IN_PROGRESS",
    ageDays: 0,
  },
];
