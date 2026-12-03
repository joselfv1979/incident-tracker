import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  addComment,
  assignIncident,
  changeStatus,
  createIncidentWith,
  editComment,
  listUsers,
  login,
  register,
  setRole,
  updateIncident,
  verifyEmail,
} from "../support/api";
import { ADMIN_EMAIL, ADMIN_PASSWORD } from "../support/env";
import { waitForVerificationToken } from "../support/mailpit";
import {
  ANDRES,
  CARLOS,
  FEATURED_TITLE,
  INCIDENTS,
  LUCIA,
  MARTA,
  PABLO,
  SOFIA,
  type DemoIncident,
  type DemoUser,
  type Status,
} from "./demo";

const E2E_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

// The steps an incident goes through to reach each status
const PATH_TO: Record<Status, string[]> = {
  OPEN: [],
  IN_PROGRESS: ["IN_PROGRESS"],
  IN_REVIEW: ["IN_PROGRESS", "IN_REVIEW"],
  RESOLVED: ["IN_PROGRESS", "IN_REVIEW", "RESOLVED"],
  CLOSED: ["IN_PROGRESS", "IN_REVIEW", "RESOLVED", "CLOSED"],
};

/** Runs SQL in the database of the end-to-end environment. */
function sql(statement: string) {
  // E2E_DB_CONTAINER is for Compose providers where "compose exec" is not available
  const container = process.env.E2E_DB_CONTAINER;
  const psql = [
    "psql",
    "-U",
    "e2e",
    "-d",
    "e2e",
    "-v",
    "ON_ERROR_STOP=1",
    "-c",
    statement,
  ];
  const args = container
    ? ["exec", "-i", container, ...psql]
    : ["compose", "exec", "-T", "db", ...psql];
  execFileSync("docker", args, { cwd: E2E_DIR, stdio: "pipe" });
}

// The API cannot choose when an incident was created, so the dates are set directly.
// Only numbers from demo.ts are put in the statements.
function backdate(id: number, incident: DemoIncident) {
  const hour = (id * 7) % 20; // a different time of day for each incident
  const created = `now() - interval '${incident.ageDays} days' - interval '${hour} hours'`;
  const resolved =
    incident.hoursToResolve === undefined
      ? "NULL"
      : `(${created}) + interval '${incident.hoursToResolve} hours'`;
  const updated = incident.hoursToResolve === undefined ? created : resolved;
  sql(
    `UPDATE incidents SET created_at = ${created}, updated_at = ${updated}, resolved_at = ${resolved} WHERE id = ${id}`,
  );
}

export default async function seed() {
  const adminToken = await login(ADMIN_EMAIL, ADMIN_PASSWORD);

  const people = [MARTA, CARLOS, LUCIA, PABLO, SOFIA, ANDRES];
  for (const person of people) {
    await register(person.name, person.email, person.password);
    await verifyEmail(await waitForVerificationToken(person.email));
  }

  const users = await listUsers(adminToken);
  const idOf = (person: DemoUser): number => {
    const found = users.find((candidate) => candidate.email === person.email);
    if (!found)
      throw new Error(`The demo user ${person.email} was not created`);
    return found.id;
  };

  await setRole(adminToken, idOf(MARTA), "ADMIN");
  await setRole(adminToken, idOf(CARLOS), "AGENT");

  const tokens = new Map<string, string>();
  for (const person of people) {
    tokens.set(person.email, await login(person.email, person.password));
  }
  const tokenOf = (person: DemoUser) => tokens.get(person.email)!;
  const marta = tokenOf(MARTA);
  const carlos = tokenOf(CARLOS);

  for (const incident of INCIDENTS) {
    const id = await createIncidentWith(tokenOf(incident.reporter), {
      title: incident.title,
      description: incident.description,
      category: incident.category,
    });

    if (incident.priority !== "MEDIUM") {
      await updateIncident(marta, id, {
        title: incident.title,
        description: incident.description,
        category: incident.category,
        priority: incident.priority,
      });
    }
    if (incident.assignee) {
      await assignIncident(marta, id, idOf(incident.assignee));
    }
    // The featured incident is worked on by the agent; the rest by the administrator
    const worker = incident.title === FEATURED_TITLE ? carlos : marta;
    for (const status of PATH_TO[incident.status]) {
      await changeStatus(worker, id, status);
    }

    if (incident.title === FEATURED_TITLE) {
      // The one shown in the detail screenshot keeps its real dates and gets a conversation
      const first = await addComment(
        tokenOf(LUCIA),
        id,
        "It jammed again this morning, the third time this week.",
      );
      await editComment(
        tokenOf(LUCIA),
        id,
        first,
        "It jammed again this morning, the third time this week. Tray 2 looks like the culprit.",
      );
      await addComment(
        carlos,
        id,
        "Thanks Lucía, I am on my way with a replacement roller.",
      );
      await addComment(
        marta,
        id,
        "This printer is out of warranty: check the lease before ordering parts.",
        true,
      );
    } else {
      backdate(id, incident);
    }
  }
}
