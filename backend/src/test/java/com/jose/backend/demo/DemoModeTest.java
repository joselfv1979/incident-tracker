package com.jose.backend.demo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.jose.backend.support.AbstractIntegrationTest;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {"app.demo.enabled=true"})
class DemoModeTest extends AbstractIntegrationTest {

    private static final String FEATURED = "Printer on the third floor keeps jamming";

    @Autowired MockMvc mockMvc;
    @Autowired DemoDataService demoData;
    @Autowired JdbcTemplate jdbc;

    @BeforeEach
    void startFromTheDemoData() {
        emptyTheDatabase();
        demoData.reset();
    }

    // The demo data is committed, so it must not stay in the database shared by the other tests
    @AfterEach
    void removeTheDemoData() {
        emptyTheDatabase();
    }

    private void emptyTheDatabase() {
        jdbc.execute("TRUNCATE TABLE comments, incident_history, incidents, "
                + "email_verification_tokens, users RESTART IDENTITY CASCADE");
    }

    private int count(String sql) {
        return jdbc.queryForObject(sql, Integer.class);
    }

    private String tokenOf(String role) throws Exception {
        String response = mockMvc.perform(post("/api/demo/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"" + role + "\"}"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return "Bearer " + JsonPath.<String>read(response, "$.accessToken");
    }

    @Test
    void theStatusListsTheThreeAccounts() throws Exception {
        mockMvc.perform(get("/api/demo/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(true))
                .andExpect(jsonPath("$.resetTime").value("04:00"))
                .andExpect(jsonPath("$.timeZone").value("Europe/Madrid"))
                .andExpect(jsonPath("$.accounts.length()").value(3))
                .andExpect(jsonPath("$.accounts[0].role").value("ADMIN"))
                .andExpect(jsonPath("$.accounts[0].name").value("Marta Ruiz"))
                .andExpect(jsonPath("$.accounts[1].role").value("AGENT"))
                .andExpect(jsonPath("$.accounts[2].role").value("USER"));
    }

    @Test
    void createsUsersIncidentsHistoryAndComments() {
        assertThat(count("SELECT COUNT(*) FROM users")).isEqualTo(6);
        assertThat(count("SELECT COUNT(*) FROM incidents")).isEqualTo(15);
        assertThat(count("SELECT COUNT(*) FROM incidents i WHERE NOT EXISTS "
                        + "(SELECT 1 FROM incident_history h WHERE h.incident_id = i.id)"))
                .isZero();
        assertThat(count("SELECT COUNT(*) FROM comments")).isEqualTo(3);
        assertThat(count("SELECT COUNT(*) FROM comments WHERE internal")).isEqualTo(1);
        assertThat(count("SELECT COUNT(*) FROM comments WHERE edited_at IS NOT NULL")).isEqualTo(1);
    }

    @Test
    void eachOneClickAccountHasTheRightPermissions() throws Exception {
        String admin = tokenOf("ADMIN");
        String agent = tokenOf("AGENT");
        String user = tokenOf("USER");

        mockMvc.perform(get("/api/auth/me").header("Authorization", admin))
                .andExpect(jsonPath("$.email").value("marta.ruiz@example.com"))
                .andExpect(jsonPath("$.role").value("ADMIN"));
        mockMvc.perform(get("/api/users").header("Authorization", admin)).andExpect(status().isOk());

        mockMvc.perform(get("/api/stats/summary").header("Authorization", agent)).andExpect(status().isOk());
        mockMvc.perform(get("/api/users").header("Authorization", agent)).andExpect(status().isForbidden());

        mockMvc.perform(get("/api/stats/summary").header("Authorization", user))
                .andExpect(status().isForbidden());
        // Lucía reported five incidents, and sees only those
        mockMvc.perform(get("/api/incidents").header("Authorization", user))
                .andExpect(jsonPath("$.totalElements").value(5));
        mockMvc.perform(get("/api/incidents").header("Authorization", agent))
                .andExpect(jsonPath("$.totalElements").value(15));
    }

    @Test
    void theStatisticsHaveContent() throws Exception {
        String admin = tokenOf("ADMIN");

        mockMvc.perform(get("/api/stats/summary").header("Authorization", admin))
                .andExpect(jsonPath("$.total").value(15))
                .andExpect(jsonPath("$.active").value(7))
                .andExpect(jsonPath("$.unassigned").value(4))
                .andExpect(jsonPath("$.byStatus.OPEN").value(4))
                .andExpect(jsonPath("$.byStatus.IN_PROGRESS").value(2))
                .andExpect(jsonPath("$.byStatus.IN_REVIEW").value(1))
                .andExpect(jsonPath("$.byStatus.RESOLVED").value(5))
                .andExpect(jsonPath("$.byStatus.CLOSED").value(3))
                .andExpect(jsonPath("$.byPriority.LOW").value(3))
                .andExpect(jsonPath("$.byPriority.MEDIUM").value(6))
                .andExpect(jsonPath("$.byPriority.HIGH").value(4))
                .andExpect(jsonPath("$.byPriority.CRITICAL").value(2));

        String resolution = mockMvc.perform(get("/api/stats/resolution-time?days=90").header("Authorization", admin))
                .andExpect(jsonPath("$.resolvedCount").value(8))
                .andReturn()
                .getResponse()
                .getContentAsString();
        // 97 hours over 8 incidents
        assertThat(JsonPath.<Number>read(resolution, "$.averageHours").doubleValue())
                .isCloseTo(12.1, within(0.05));

        String trend = mockMvc.perform(get("/api/stats/trend?days=30").header("Authorization", admin))
                .andExpect(jsonPath("$.points.length()").value(30))
                .andReturn()
                .getResponse()
                .getContentAsString();
        List<Number> created = JsonPath.read(trend, "$.points[*].created");
        assertThat(created.stream().mapToInt(Number::intValue).sum()).isEqualTo(15);
    }

    @Test
    void theDatesAreSpreadOverTheLastWeeks() {
        Boolean spread = jdbc.queryForObject(
                "SELECT MIN(created_at) < now() - interval '25 days' FROM incidents", Boolean.class);
        Double hours = jdbc.queryForObject(
                "SELECT EXTRACT(EPOCH FROM (resolved_at - created_at)) / 3600 FROM incidents WHERE title = ?",
                Double.class,
                "Conference phone has no sound");

        assertThat(spread).isTrue();
        assertThat(hours).isCloseTo(2.0, within(0.001));
    }

    @Test
    void theHistoryOfAnIncidentFitsBetweenItsCreationAndItsResolution() {
        Boolean fits = jdbc.queryForObject(
                """
                SELECT MIN(h.created_at) >= i.created_at AND MAX(h.created_at) <= i.resolved_at
                FROM incident_history h JOIN incidents i ON i.id = h.incident_id
                WHERE i.title = ?
                GROUP BY i.created_at, i.resolved_at
                """,
                Boolean.class,
                "Backup job failed last night");

        assertThat(fits).isTrue();
    }

    @Test
    void theFeaturedIncidentKeepsItsRealDatesAndItsConversation() {
        Boolean recent = jdbc.queryForObject(
                "SELECT created_at > now() - interval '10 minutes' FROM incidents WHERE title = ?",
                Boolean.class,
                FEATURED);
        Integer comments = jdbc.queryForObject(
                "SELECT COUNT(*) FROM comments c JOIN incidents i ON i.id = c.incident_id WHERE i.title = ?",
                Integer.class,
                FEATURED);

        assertThat(recent).isTrue();
        assertThat(comments).isEqualTo(3);
    }

    @Test
    void aResetRestoresTheOriginalDataAndKeepsOpenSessionsValid() throws Exception {
        String admin = tokenOf("ADMIN");
        String user = tokenOf("USER");

        mockMvc.perform(post("/api/incidents")
                        .header("Authorization", user)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Something added by a visitor\",\"description\":\"Junk\"}"))
                .andExpect(status().isCreated());
        assertThat(count("SELECT COUNT(*) FROM incidents")).isEqualTo(16);

        demoData.reset();

        assertThat(count("SELECT COUNT(*) FROM incidents")).isEqualTo(15);
        assertThat(count("SELECT COUNT(*) FROM incidents WHERE title = 'Something added by a visitor'"))
                .isZero();
        // The same people get the same ids, so a token issued before the reset still works
        mockMvc.perform(get("/api/auth/me").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("marta.ruiz@example.com"));
    }

    @Test
    void registrationIsDisabled() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Someone\",\"email\":\"someone@example.com\","
                                + "\"password\":\"secret-password\"}"))
                .andExpect(status().isForbidden());
        assertThat(count("SELECT COUNT(*) FROM users WHERE email = 'someone@example.com'")).isZero();
    }

    @Test
    void itRefusesToDeleteADatabaseThatHoldsOtherData() {
        jdbc.update("INSERT INTO users (name, email, password_hash, role, email_verified) "
                + "VALUES ('Visitor', 'visitor@example.org', 'hash', 'USER', true)");

        assertThatThrownBy(() -> demoData.reset()).isInstanceOf(IllegalStateException.class);

        // Nothing was deleted or created
        assertThat(count("SELECT COUNT(*) FROM users")).isEqualTo(7);
        assertThat(count("SELECT COUNT(*) FROM incidents")).isEqualTo(15);
        assertThat(count("SELECT COUNT(*) FROM users WHERE email = 'visitor@example.org'")).isEqualTo(1);
    }
}
