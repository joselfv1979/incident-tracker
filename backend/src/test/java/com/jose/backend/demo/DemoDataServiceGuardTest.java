package com.jose.backend.demo;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.jose.backend.comment.CommentService;
import com.jose.backend.incident.IncidentService;
import com.jose.backend.user.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

class DemoDataServiceGuardTest {

    private final UserRepository users = mock(UserRepository.class);
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);

    private DemoDataService service() {
        return new DemoDataService(
                users,
                mock(PasswordEncoder.class),
                mock(IncidentService.class),
                mock(CommentService.class),
                jdbc,
                mock(EntityManager.class));
    }

    private void databaseHoldsOtherData() {
        // Three users, only one of them is a demo account
        when(users.count()).thenReturn(3L);
        when(users.countByEmailIn(anyCollection())).thenReturn(1L);
    }

    @Test
    void refusesToStartOnADatabaseWithOtherData() {
        databaseHoldsOtherData();

        assertThatThrownBy(() -> service().prepare())
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("The demo mode needs a database of its own");
        verifyNoInteractions(jdbc);
    }

    @Test
    void theDailyResetRefusesToDeleteOtherData() {
        databaseHoldsOtherData();

        assertThatThrownBy(() -> service().reset()).isInstanceOf(IllegalStateException.class);
        verifyNoInteractions(jdbc);
    }

    @Test
    void keepsTheDemoDataWhenTheApplicationRestarts() {
        when(users.count()).thenReturn(6L);
        when(users.countByEmailIn(anyCollection())).thenReturn(6L);

        service().prepare();

        verifyNoInteractions(jdbc);
        verify(users, never()).save(any());
    }
}
