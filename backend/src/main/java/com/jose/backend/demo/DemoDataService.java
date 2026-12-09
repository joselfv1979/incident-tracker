package com.jose.backend.demo;

import com.jose.backend.comment.CommentService;
import com.jose.backend.comment.CreateCommentRequest;
import com.jose.backend.comment.UpdateCommentRequest;
import com.jose.backend.demo.DemoData.DemoIncident;
import com.jose.backend.demo.DemoData.DemoPerson;
import com.jose.backend.incident.CreateIncidentRequest;
import com.jose.backend.incident.IncidentPriority;
import com.jose.backend.incident.IncidentService;
import com.jose.backend.incident.IncidentStatus;
import com.jose.backend.incident.UpdateIncidentRequest;
import com.jose.backend.user.CurrentUser;
import com.jose.backend.user.User;
import com.jose.backend.user.UserRepository;
import jakarta.persistence.EntityManager;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DemoDataService {

    private static final Logger log = LoggerFactory.getLogger(DemoDataService.class);

    // The steps an incident goes through, in order
    private static final List<IncidentStatus> WORKFLOW = List.of(
            IncidentStatus.IN_PROGRESS,
            IncidentStatus.IN_REVIEW,
            IncidentStatus.RESOLVED,
            IncidentStatus.CLOSED);

    // Spreads the history entries of an incident between its creation and its last change
    private static final String SPREAD_HISTORY = """
            UPDATE incident_history h
            SET created_at = i.created_at
                + ((r.position - 1) * (COALESCE(i.resolved_at, i.updated_at) - i.created_at))
                  / GREATEST(r.total - 1, 1)
            FROM incidents i,
                 (SELECT id,
                         ROW_NUMBER() OVER (ORDER BY id) AS position,
                         COUNT(*) OVER () AS total
                  FROM incident_history
                  WHERE incident_id = ?) r
            WHERE h.id = r.id AND i.id = h.incident_id
            """;

    private static final List<String> DEMO_EMAILS =
            DemoData.PEOPLE.stream().map(DemoPerson::email).toList();

    private static final String NOT_A_DEMO_DATABASE =
            "The demo mode needs a database of its own: it deletes and recreates everything every day, "
                    + "and this one holds data that is not demo data. Use an empty database dedicated to "
                    + "the demo (locally: docker compose -f docker-compose.demo.yml up -d, and run the "
                    + "application with the \"demo\" profile).";

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final IncidentService incidents;
    private final CommentService comments;
    private final JdbcTemplate jdbc;
    private final EntityManager entityManager;

    public DemoDataService(
            UserRepository users,
            PasswordEncoder passwordEncoder,
            IncidentService incidents,
            CommentService comments,
            JdbcTemplate jdbc,
            EntityManager entityManager) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.incidents = incidents;
        this.comments = comments;
        this.jdbc = jdbc;
        this.entityManager = entityManager;
    }

    /** Prepares the database when the application starts. */
    @Transactional
    public void prepare() {
        long total = users.count();
        if (total == 0) {
            seed();
        } else if (hasOnlyDemoUsers(total)) {
            log.info("The demo data is already there: it is kept until the next reset");
        } else {
            // Fail at startup, with a clear message, instead of serving a demo that does not work
            throw new IllegalStateException(NOT_A_DEMO_DATABASE);
        }
    }

    /** Deletes everything and creates the demo data again, with the same ids as the first time. */
    @Transactional
    public void reset() {
        // Never wipe a database that holds anything but the demo
        if (!hasOnlyDemoUsers(users.count())) {
            throw new IllegalStateException(NOT_A_DEMO_DATABASE);
        }
        jdbc.execute("TRUNCATE TABLE comments, incident_history, incidents, "
                + "email_verification_tokens, users RESTART IDENTITY CASCADE");
        seed();
        log.info("The demo data has been reset");
    }

    private boolean hasOnlyDemoUsers(long total) {
        return users.countByEmailIn(DEMO_EMAILS) == total;
    }

    private void seed() {
        // Nobody logs in with a password: the demo accounts use the one-click access
        String passwordHash = passwordEncoder.encode(UUID.randomUUID().toString());

        Map<String, User> byEmail = new HashMap<>();
        for (DemoPerson person : DemoData.PEOPLE) {
            User user = new User();
            user.setName(person.name());
            user.setEmail(person.email());
            user.setPasswordHash(passwordHash);
            user.setRole(person.role());
            user.setEmailVerified(true);
            byEmail.put(person.email(), users.save(user));
        }

        CurrentUser admin = actor(byEmail, DemoData.MARTA);
        CurrentUser agent = actor(byEmail, DemoData.CARLOS);
        for (DemoIncident demo : DemoData.INCIDENTS) {
            seedIncident(demo, byEmail, admin, agent);
        }
        log.info(
                "Demo data created: {} users and {} incidents",
                DemoData.PEOPLE.size(),
                DemoData.INCIDENTS.size());
    }

    private void seedIncident(
            DemoIncident demo, Map<String, User> byEmail, CurrentUser admin, CurrentUser agent) {
        boolean featured = demo.title().equals(DemoData.FEATURED_TITLE);
        CurrentUser reporter = actor(byEmail, demo.reporter());
        // The featured incident is worked on by the agent, the rest by the administrator
        CurrentUser worker = featured ? agent : admin;

        long id = incidents
                .create(new CreateIncidentRequest(demo.title(), demo.description(), demo.category()), reporter)
                .id();

        if (demo.priority() != IncidentPriority.MEDIUM) {
            incidents.update(
                    id,
                    new UpdateIncidentRequest(
                            demo.title(), demo.description(), demo.category(), demo.priority()),
                    admin);
        }
        if (demo.assignee() != null) {
            incidents.assign(id, byEmail.get(demo.assignee().email()).getId(), admin);
        }
        for (IncidentStatus next : stepsTo(demo.status())) {
            incidents.changeStatus(id, next, worker);
        }

        if (featured) {
            addConversation(id, byEmail, agent, admin);
        } else {
            entityManager.flush();
            backdate(id, demo);
        }
        // The dates were changed with SQL: do not keep stale copies of the entities
        entityManager.flush();
        entityManager.clear();
    }

    private void addConversation(long id, Map<String, User> byEmail, CurrentUser agent, CurrentUser admin) {
        CurrentUser reporter = actor(byEmail, DemoData.LUCIA);
        long first = comments
                .create(id, new CreateCommentRequest("It jammed again this morning, the third time this week.", false), reporter)
                .id();
        comments.update(
                id,
                first,
                new UpdateCommentRequest(
                        "It jammed again this morning, the third time this week. Tray 2 looks like the culprit."),
                reporter);
        comments.create(
                id,
                new CreateCommentRequest("Thanks Lucía, I am on my way with a replacement roller.", false),
                agent);
        comments.create(
                id,
                new CreateCommentRequest(
                        "This printer is out of warranty: check the lease before ordering parts.", true),
                admin);
    }

    // The API cannot choose when something was created, so the dates are set directly
    private void backdate(long id, DemoIncident demo) {
        // A different time of day for each incident
        Instant created = Instant.now()
                .minus(Duration.ofDays(demo.ageDays()))
                .minus(Duration.ofHours((id * 7) % 20));
        boolean resolved = demo.hoursToResolve() != null;
        Instant lastChange = created.plus(Duration.ofHours(resolved ? demo.hoursToResolve() : 1));

        jdbc.update(
                "UPDATE incidents SET created_at = ?, updated_at = ? WHERE id = ?",
                Timestamp.from(created),
                Timestamp.from(lastChange),
                id);
        if (resolved) {
            jdbc.update("UPDATE incidents SET resolved_at = ? WHERE id = ?", Timestamp.from(lastChange), id);
        }
        jdbc.update(SPREAD_HISTORY, id);
    }

    private static List<IncidentStatus> stepsTo(IncidentStatus status) {
        return status == IncidentStatus.OPEN ? List.of() : WORKFLOW.subList(0, WORKFLOW.indexOf(status) + 1);
    }

    private static CurrentUser actor(Map<String, User> byEmail, DemoPerson person) {
        User user = byEmail.get(person.email());
        return new CurrentUser(user.getId(), user.getRole());
    }
}
